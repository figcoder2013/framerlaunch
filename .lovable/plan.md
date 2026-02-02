

## Phase 5: Hardening + Admin Delete

This phase adds production stability features and admin delete capability without modifying any AI/OpenAI logic.

---

## Overview

| Component | Description |
|-----------|-------------|
| **5A-1: Structured Logging** | Add consistent logging + JSON error responses to Edge Functions |
| **5A-2: Rate Limiting** | Protect OpenAI endpoints with simple counter-based rate limits |
| **5A-3: Preview Data** | Update `/preview` page to display real `preview_output` from DB |
| **5B-1: Admin Delete** | New `admin-delete-lead` Edge Function with cascade delete |
| **5B-2: Admin UI** | Add delete buttons + confirmation modal to Dashboard & Lead Detail |

---

## Phase 5A-1: Structured Logging + Error Responses

### Scope
Update these Edge Functions for consistent error handling (no AI logic changes):
- `get-plan` - Already has good logging
- `generate-plan` - Already has good logging
- `submit-refinement` - Already has good logging
- `verify-email` - Already has good logging
- `request-verification` - Already has good logging

All functions already implement structured JSON logging with the `LogEntry` interface. However, we can enhance them with:
1. **Duration tracking** - Add `duration_ms` to completion logs
2. **Consistent error codes** - Ensure all error responses follow the pattern

### Enhanced Log Entry Interface
```typescript
interface LogEntry {
  fn: string;
  ts: string;
  lead_id?: string;
  plan_id?: string;
  step: string;
  status: "info" | "error";
  message: string;
  code?: number;
  duration_ms?: number;
}
```

### Duration Tracking Pattern
```typescript
const startTime = Date.now();

// ... function logic ...

log({
  fn: "generate-plan",
  ts: new Date().toISOString(),
  lead_id: leadId,
  step: "complete",
  status: "info",
  message: "Plan generated successfully",
  duration_ms: Date.now() - startTime
});
```

### Files to Update
- `supabase/functions/get-plan/index.ts` - Add duration_ms, plan_id to logs
- `supabase/functions/generate-plan/index.ts` - Add duration_ms, plan_id to logs
- `supabase/functions/submit-refinement/index.ts` - Add duration_ms, plan_id to logs

---

## Phase 5A-2: Rate Limiting

### New Table: `rate_limits`
```sql
CREATE TABLE public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NULL,
  action text NOT NULL,
  window_start timestamptz NOT NULL,
  count int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for efficient lookups
CREATE INDEX idx_rate_limits_lookup 
ON public.rate_limits(lead_id, action, window_start);

-- RLS enabled, no policies (server-only via service role)
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
```

### Rate Limit Logic (Shared Helper)
Create a reusable rate limit helper for Edge Functions:

```typescript
interface RateLimitConfig {
  action: string;
  leadId: string;
  windowMinutes: number;
  maxAttempts: number;
}

async function checkRateLimit(
  supabase: SupabaseClient,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number }> {
  const windowStart = new Date(
    Date.now() - config.windowMinutes * 60 * 1000
  ).toISOString();

  // Count recent attempts
  const { data: existing } = await supabase
    .from("rate_limits")
    .select("id, count")
    .eq("lead_id", config.leadId)
    .eq("action", config.action)
    .gte("window_start", windowStart)
    .order("window_start", { ascending: false })
    .limit(1)
    .single();

  const currentCount = existing?.count || 0;

  if (currentCount >= config.maxAttempts) {
    return { allowed: false, remaining: 0 };
  }

  // Upsert counter
  if (existing) {
    await supabase
      .from("rate_limits")
      .update({ count: currentCount + 1 })
      .eq("id", existing.id);
  } else {
    await supabase.from("rate_limits").insert({
      lead_id: config.leadId,
      action: config.action,
      window_start: new Date().toISOString(),
      count: 1,
    });
  }

  return { allowed: true, remaining: config.maxAttempts - currentCount - 1 };
}
```

### Rate Limit Integration

**generate-plan** (after token validation, before OpenAI call):
```typescript
const rateLimit = await checkRateLimit(supabase, {
  action: "generate_plan",
  leadId: leadId,
  windowMinutes: 10,
  maxAttempts: 3,
});

if (!rateLimit.allowed) {
  log({ fn: "generate-plan", ts: new Date().toISOString(), lead_id: leadId, 
        step: "rate_limit", status: "error", message: "Rate limit exceeded", code: 429 });
  return new Response(
    JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
    { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
```

**submit-refinement** (same pattern):
```typescript
const rateLimit = await checkRateLimit(supabase, {
  action: "submit_refinement",
  leadId: leadId,
  windowMinutes: 10,
  maxAttempts: 3,
});
```

### Files to Update
- New migration: Add `rate_limits` table
- `supabase/functions/generate-plan/index.ts` - Add rate limit check
- `supabase/functions/submit-refinement/index.ts` - Add rate limit check

---

## Phase 5A-3: Preview Uses DB Data

### Current State
`/preview` (PlanPreview.tsx) displays hardcoded teaser content with an overlay.

### Required Changes
Update `/preview` to fetch real `preview_output` from DB when available, while keeping the overlay and email unlock UX identical.

### Implementation Approach
Since the preview page is shown BEFORE verification (no token yet), we need a different access pattern:
1. After `request-verification` creates a plan, the frontend could store the `lead_id` temporarily
2. OR we create a minimal `get-preview` endpoint that allows fetching preview_output by lead_id only (no token required for preview)

**Recommended: Create `get-preview` Edge Function**

This is safer since preview_output is intentionally partial/teaser content that's okay to show before verification.

### New Edge Function: `get-preview`
```typescript
// GET /functions/v1/get-preview?lead=<uuid>
// Returns only preview_output (teaser content), no auth required
// Does NOT return full_output

serve(async (req: Request) => {
  // Validate lead UUID
  // Fetch plan.preview_output by lead_id
  // Return { preview_output: "..." } or null if not generated yet
});
```

### Frontend Update (PlanPreview.tsx)
```typescript
// After successful email submission, store lead_id
if (data?.ok && data?.lead_id) {
  setSubmissionState("success");
  localStorage.removeItem("wizard_data");
  // Optionally store lead_id for preview fetch on page load
  localStorage.setItem("preview_lead_id", data.lead_id);
}

// On mount, if lead_id exists, fetch preview_output
useEffect(() => {
  const leadId = localStorage.getItem("preview_lead_id");
  if (leadId) {
    fetchPreviewContent(leadId);
  }
}, []);
```

### Rendering Preview Content
If `preview_output` is available, render it as markdown instead of the hardcoded sections. Keep overlay behavior identical.

**Fallback**: If preview_output is missing (plan not generated yet), show existing placeholder content.

---

## Phase 5B-1: Admin Delete Lead

### New Edge Function: `admin-delete-lead`

**File**: `supabase/functions/admin-delete-lead/index.ts`

**Endpoint**: `DELETE /functions/v1/admin-delete-lead?lead=<uuid>`

### Authentication Flow
```typescript
// 1. Extract Bearer token from Authorization header
// 2. Validate JWT using supabase.auth.getUser()
// 3. Check admin_users table using service role
// 4. If not admin: return 403
```

### Deletion Logic
```typescript
// 1. Validate lead_id UUID format
// 2. Fetch lead to confirm existence
// 3. Delete lead (CASCADE handles related rows automatically)
//    - leads → submissions (CASCADE)
//    - leads → plans (CASCADE) → refinements (CASCADE)
//    - leads → contacts (CASCADE)
// 4. Return { success: true, deleted_lead_id: "<uuid>" }
```

### Implementation
```typescript
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, ...",
};

interface LogEntry {
  fn: string;
  ts: string;
  lead_id?: string;
  step: string;
  status: "info" | "error";
  message: string;
  code?: number;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "DELETE") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    // 1. Extract and validate auth token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      log({ fn: "admin-delete-lead", ts: new Date().toISOString(), step: "auth", 
            status: "error", message: "Missing authorization", code: 401 });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Get lead_id from query params
    const url = new URL(req.url);
    const leadId = url.searchParams.get("lead");

    if (!leadId || !uuidRegex.test(leadId)) {
      log({ fn: "admin-delete-lead", ts: new Date().toISOString(), step: "validate_lead", 
            status: "error", message: "Invalid lead ID format", code: 400 });
      return new Response(JSON.stringify({ error: "Invalid lead ID format" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Validate user and check admin status
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();

    if (authError || !user) {
      log({ fn: "admin-delete-lead", ts: new Date().toISOString(), lead_id: leadId, 
            step: "auth_user", status: "error", message: "Invalid token", code: 401 });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { data: adminRecord } = await supabaseAdmin
      .from("admin_users")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!adminRecord) {
      log({ fn: "admin-delete-lead", ts: new Date().toISOString(), lead_id: leadId, 
            step: "admin_check", status: "error", message: "Not an admin", code: 403 });
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. Check lead exists
    const { data: lead, error: leadError } = await supabaseAdmin
      .from("leads")
      .select("id, email")
      .eq("id", leadId)
      .single();

    if (leadError || !lead) {
      log({ fn: "admin-delete-lead", ts: new Date().toISOString(), lead_id: leadId, 
            step: "fetch_lead", status: "error", message: "Lead not found", code: 404 });
      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 5. Delete lead (CASCADE handles related rows)
    const { error: deleteError } = await supabaseAdmin
      .from("leads")
      .delete()
      .eq("id", leadId);

    if (deleteError) {
      log({ fn: "admin-delete-lead", ts: new Date().toISOString(), lead_id: leadId, 
            step: "delete", status: "error", message: "Delete failed", code: 500 });
      return new Response(JSON.stringify({ error: "Failed to delete lead" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    log({ fn: "admin-delete-lead", ts: new Date().toISOString(), lead_id: leadId, 
          step: "complete", status: "info", message: `Lead deleted: ${lead.email}` });

    return new Response(
      JSON.stringify({ success: true, deleted_lead_id: leadId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    log({ fn: "admin-delete-lead", ts: new Date().toISOString(), step: "unhandled", 
          status: "error", message: String(error), code: 500 });
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
```

### Config Update
```toml
[functions.admin-delete-lead]
verify_jwt = false
```

---

## Phase 5B-2: Admin UI Delete

### New Component: DeleteLeadDialog

Create a reusable confirmation dialog component:

```typescript
// src/components/admin/DeleteLeadDialog.tsx

interface DeleteLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId: string;
  leadEmail: string;
  onSuccess: () => void;
}

const DeleteLeadDialog = ({ open, onOpenChange, leadId, leadEmail, onSuccess }: DeleteLeadDialogProps) => {
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsDeleting(true);
    
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast({ title: "Session expired", variant: "destructive" });
      return;
    }

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-delete-lead?lead=${leadId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const data = await response.json();
      toast({ 
        title: "Delete failed", 
        description: data.error || "Please try again",
        variant: "destructive" 
      });
      setIsDeleting(false);
      return;
    }

    toast({ title: "Lead deleted", description: "All related data has been removed" });
    onOpenChange(false);
    onSuccess();
  };

  const isConfirmValid = confirmText === "DELETE" || confirmText === leadEmail;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete lead?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes the lead and all related data (submission, plan, 
            refinements, contacts). This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="py-4">
          <p className="text-sm mb-2">
            Type <strong>DELETE</strong> or the lead email to confirm:
          </p>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={!isConfirmValid || isDeleting}
          >
            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Delete Lead
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
```

### AdminDashboard.tsx Updates

Add delete button to each lead row:

```typescript
// Add state for delete dialog
const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
const [leadToDelete, setLeadToDelete] = useState<{ id: string; email: string } | null>(null);

// Add delete button in actions column
<Button
  variant="ghost"
  size="icon"
  onClick={() => {
    setLeadToDelete({ id: lead.id, email: lead.email });
    setDeleteDialogOpen(true);
  }}
  title="Delete Lead"
  className="text-destructive hover:text-destructive"
>
  <Trash2 className="h-4 w-4" />
</Button>

// Add dialog at end of component
{leadToDelete && (
  <DeleteLeadDialog
    open={deleteDialogOpen}
    onOpenChange={setDeleteDialogOpen}
    leadId={leadToDelete.id}
    leadEmail={leadToDelete.email}
    onSuccess={() => {
      setLeadToDelete(null);
      fetchLeads(); // Refresh list
    }}
  />
)}
```

### AdminLeadDetail.tsx Updates

Add delete button in header:

```typescript
// Add state
const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

// Add button in header after "Back to Leads"
<Button
  variant="destructive"
  size="sm"
  onClick={() => setDeleteDialogOpen(true)}
>
  <Trash2 className="h-4 w-4 mr-2" />
  Delete Lead
</Button>

// Add dialog
{data && (
  <DeleteLeadDialog
    open={deleteDialogOpen}
    onOpenChange={setDeleteDialogOpen}
    leadId={data.lead.id}
    leadEmail={data.lead.email}
    onSuccess={() => {
      toast({ title: "Lead deleted" });
      navigate("/admin/dashboard");
    }}
  />
)}
```

---

## File Changes Summary

| File | Action | Description |
|------|--------|-------------|
| **DB Migration** | Create | Add `rate_limits` table |
| `supabase/functions/get-plan/index.ts` | Update | Add duration_ms + plan_id to logs |
| `supabase/functions/generate-plan/index.ts` | Update | Add rate limiting + duration_ms |
| `supabase/functions/submit-refinement/index.ts` | Update | Add rate limiting + duration_ms |
| `supabase/functions/get-preview/index.ts` | Create | New endpoint for preview content |
| `supabase/functions/admin-delete-lead/index.ts` | Create | Admin delete with cascade |
| `supabase/config.toml` | Update | Add get-preview + admin-delete-lead |
| `src/pages/PlanPreview.tsx` | Update | Fetch and display real preview_output |
| `src/components/admin/DeleteLeadDialog.tsx` | Create | Reusable delete confirmation dialog |
| `src/pages/AdminDashboard.tsx` | Update | Add delete button + dialog |
| `src/pages/AdminLeadDetail.tsx` | Update | Add delete button + dialog |

---

## Security Checklist

| Check | Implementation |
|-------|----------------|
| Admin-only delete | JWT + admin_users check in Edge Function |
| Cascade delete works | FK constraints with ON DELETE CASCADE |
| Rate limits server-side | Counter table with RLS, no policies |
| No token logging | Logs only include safe identifiers |
| No RLS changes | All new tables use RLS with no policies |
| Confirmation required | Type DELETE or email to confirm |

---

## Testing Plan

1. **Rate Limit Test**
   - Call `generate-plan` 4 times in 10 minutes
   - Verify 4th call returns 429
   - Wait 10 minutes, verify 5th call succeeds

2. **Preview Data Test**
   - Complete wizard → submit email
   - Stay on `/preview` page
   - Verify real preview_output displays (not placeholder)

3. **Admin Delete Test**
   - Login to admin
   - Navigate to lead detail
   - Click Delete Lead
   - Type DELETE to confirm
   - Verify redirect to dashboard
   - Verify lead no longer in list
   - Verify all related rows deleted (check DB)

4. **Cascade Verification**
   - Before delete: note submission_id, plan_id, refinement_id, contact_id
   - After delete: verify all those IDs return empty from DB

5. **Non-Admin Delete Attempt**
   - Try calling admin-delete-lead without auth → 401
   - Try calling with non-admin user → 403

---

## Error Responses Summary

| Endpoint | Status | Condition |
|----------|--------|-----------|
| generate-plan | 429 | Rate limit exceeded |
| submit-refinement | 429 | Rate limit exceeded |
| admin-delete-lead | 401 | Missing/invalid auth |
| admin-delete-lead | 403 | User not admin |
| admin-delete-lead | 404 | Lead not found |
| admin-delete-lead | 400 | Invalid UUID format |

