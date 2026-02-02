
## Soft Delete + Restore Implementation

This implementation adds "safety delete" functionality where leads are marked as deleted rather than permanently removed, allowing admins to restore accidentally deleted leads.

---

## Database Migration

```sql
ALTER TABLE public.leads
ADD COLUMN deleted_at timestamptz NULL,
ADD COLUMN deleted_by uuid NULL,
ADD COLUMN delete_reason text NULL;

CREATE INDEX idx_leads_deleted_at ON public.leads(deleted_at);
```

---

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `src/types/admin.ts` | Update | Add `deleted_at`, `deleted_by`, `delete_reason` to Lead and LeadDetail interfaces |
| `supabase/functions/admin-leads/index.ts` | Update | CORS hardening + `include_deleted` param + filter + return deleted fields |
| `supabase/functions/admin-lead-detail/index.ts` | Update | CORS hardening only (uses `*` select, deleted fields auto-included) |
| `supabase/functions/admin-plan/index.ts` | Update | CORS hardening + include deleted fields in lead select |
| `supabase/functions/admin-check/index.ts` | Update | CORS hardening only |
| `supabase/functions/admin-delete-lead/index.ts` | Update | Convert DELETE to UPDATE (soft delete) + idempotent |
| `supabase/functions/admin-restore-lead/index.ts` | Create | New restore endpoint mirroring admin-delete-lead auth pattern |
| `supabase/functions/get-plan/index.ts` | Update | CORS hardening + block deleted leads (403) |
| `supabase/functions/get-preview/index.ts` | Update | CORS hardening + block deleted leads (403) |
| `supabase/functions/request-verification/index.ts` | Update | CORS hardening only |
| `supabase/functions/verify-email/index.ts` | Update | CORS hardening only |
| `supabase/functions/submit-contact/index.ts` | Update | CORS hardening only |
| `supabase/functions/notify-contact/index.ts` | Update | CORS hardening only |
| `supabase/functions/submit-refinement/index.ts` | Update | CORS hardening only |
| `supabase/functions/generate-plan/index.ts` | Update | CORS hardening only |
| `supabase/config.toml` | Update | Add admin-restore-lead config |
| `src/components/admin/RestoreLeadDialog.tsx` | Create | Restore confirmation dialog (mirrors DeleteLeadDialog) |
| `src/pages/AdminDashboard.tsx` | Update | Show deleted toggle, muted rows, restore action, reset selection on toggle |
| `src/pages/AdminLeadDetail.tsx` | Update | Deleted banner + restore button, hide delete when already deleted |
| `src/pages/AdminPlanView.tsx` | Update | Deleted banner + HIDE "Open Plan" public link for deleted leads |

---

## Technical Details

### 1. CORS Hardening Pattern (Applied to all browser-called functions)

Standard CORS pattern:

```typescript
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Vary": "Origin",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
};

// OPTIONS handler - MUST return 204 with null body
if (req.method === "OPTIONS") {
  return new Response(null, { status: 204, headers: corsHeaders });
}

// Every non-OPTIONS response MUST use responseHeaders
const responseHeaders = {
  ...corsHeaders,
  "Content-Type": "application/json",
};
```

---

### 2. admin-delete-lead (Soft Delete + Idempotent)

Changes to apply:
1. Update lead select to include `deleted_at`: `.select("id, email, deleted_at")`
2. Add idempotent check - if already deleted, return 200:
```typescript
if (lead.deleted_at) {
  return new Response(JSON.stringify({
    success: true,
    lead_id: leadId,
    deleted_at: lead.deleted_at,
    already_deleted: true,
  }), { status: 200, headers: responseHeaders });
}
```
3. Replace `.delete()` with `.update()`:
```typescript
const { data: updatedLead, error: updateError } = await supabaseAdmin
  .from("leads")
  .update({
    deleted_at: new Date().toISOString(),
    deleted_by: user.id,
  })
  .eq("id", leadId)
  .select("id, deleted_at")
  .single();
```
4. Update audit log action from `delete_lead` to `soft_delete_lead`
5. Return `{ success: true, lead_id, deleted_at }`

---

### 3. admin-restore-lead (New Function)

Mirrors admin-delete-lead auth pattern exactly:
- POST method only (otherwise 405)
- Body: `{ "lead_id": "<uuid>" }` (validate UUID)
- JWT validation via `supabase.auth.getUser()` + admin_users check
- Idempotent: if `deleted_at` is NULL, return 200 with `already_restored: true`
- Restore by setting `deleted_at`, `deleted_by`, `delete_reason` to null
- Insert audit log: `action: "restore_lead"`
- Same CORS pattern (OPTIONS returns 204 null)
- All response paths include responseHeaders

---

### 4. admin-leads (Include Deleted Filter)

- Apply CORS hardening pattern
- Parse new query param `include_deleted` (default: false)
- Filter `deleted_at IS NULL` when `include_deleted !== "true"`
- Include `deleted_at`, `deleted_by`, `delete_reason` in response mapping

---

### 5. admin-plan (Deleted Info for Admin View)

- Apply CORS hardening pattern
- Update lead select to include deleted fields: `.select("id, email, deleted_at, deleted_by, delete_reason")`
- Return these fields in the response so AdminPlanView can show deleted badge

---

### 6. get-plan + get-preview (Public Access Block)

After fetching lead, check if deleted:
```typescript
// Update lead select to include deleted_at
.select("id, email, verified, stage, deleted_at")

// After fetching lead, block if deleted
if (lead.deleted_at) {
  return new Response(JSON.stringify({ error: "Plan not available" }), {
    status: 403,
    headers: responseHeaders,
  });
}
```

---

### 7. Frontend: RestoreLeadDialog Component

Similar structure to DeleteLeadDialog:
- Confirm by typing "RESTORE" or lead email
- Calls POST to admin-restore-lead with `{ lead_id }`
- On success: toast + close + call onSuccess()

---

### 8. Frontend: AdminDashboard Updates

- Add state: `showDeleted`, `restoreDialogOpen`, `leadToRestore`
- Add imports: Switch, Label, RotateCcw, RestoreLeadDialog
- Add effect: reset page to 1 and clear selection when `showDeleted` changes
- Update fetch: add `include_deleted=true` param when toggle is ON
- Add Switch toggle in filters card: "Show deleted"
- Table row styling: `opacity-50` class for deleted leads + "Deleted" badge
- Actions column: show Restore button (RotateCcw) instead of Delete for deleted leads

---

### 9. Frontend: AdminLeadDetail Updates

- Add deleted banner with timestamp + Restore button when `data.lead.deleted_at` exists
- Hide Delete button when already deleted
- Add RestoreLeadDialog

---

### 10. Frontend: AdminPlanView Updates

- Update AdminPlanResponse interface to include deleted fields in lead
- Add deleted banner with timestamp when lead is deleted
- **HIDE** the "Open Plan" public link for deleted leads (not just show warning text)

---

## Acceptance Tests

1. Soft delete hides lead from default list
2. "Show deleted" toggle shows deleted leads with muted styling + badge
3. Restore returns lead to normal list
4. Public `/plan` and `/preview` for deleted lead return 403
5. Delete is idempotent (already deleted returns 200 with already_deleted: true)
6. Restore is idempotent (non-deleted returns 200 with already_restored: true)
7. Selection resets when toggling "Show deleted"
8. AdminPlanView shows "Deleted" badge and hides public link for deleted leads
9. All edge functions return CORS headers on all response paths (200/400/401/403/404/500)
