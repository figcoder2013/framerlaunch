

## Admin Plan View - Final Implementation

Updated plan with your 3 tweaks incorporated.

---

## Tweaks Applied

| # | Tweak | Implementation |
|---|-------|----------------|
| 1 | AdminLeadDetail uses `window.open` | Changed from `navigate()` to `window.open('/admin/plan/${id}', "_blank")` |
| 2 | Full URL for edge function | Use `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-plan?lead=...` |
| 3 | `final_output` column exists | Confirmed in schema - will include it in response and UI |

---

## Files to Create/Modify

| File | Action |
|------|--------|
| `supabase/functions/admin-plan/index.ts` | Create |
| `supabase/config.toml` | Update (add function config) |
| `src/pages/AdminPlanView.tsx` | Create |
| `src/App.tsx` | Update (add route) |
| `src/pages/AdminDashboard.tsx` | Update (button label only) |
| `src/pages/AdminLeadDetail.tsx` | Update (use `window.open`) |

---

## 1. Edge Function: `admin-plan`

**File:** `supabase/functions/admin-plan/index.ts`

```typescript
// Endpoint: GET /admin-plan?lead=<uuid>
// Auth: JWT + admin_users check
// Response: { plan, refinements, lead }
```

**Returns:**
- `plan.preview_output`
- `plan.full_output`
- `plan.final_output` (nullable - column exists in schema)
- `plan.model`, `plan.prompt_version`, timestamps
- `refinements[]` array with user_input, ai_output, created_at
- `lead.id`, `lead.email`

---

## 2. New Page: `AdminPlanView.tsx`

**File:** `src/pages/AdminPlanView.tsx`

**Edge function call pattern:**
```typescript
const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-plan?lead=${leadId}`;
const response = await fetch(functionUrl, {
  method: "GET",
  headers: {
    Authorization: `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
  },
});
```

**Tabs:**
- Preview Output
- Full Output
- Final Output (shown only if `plan.final_output` exists)
- Refinements (chat history)

---

## 3. AdminLeadDetail.tsx Update

**Change:** Use `window.open` for new tab (line ~308-315)

```typescript
// Before
onClick={() => navigate(`/admin/plan/${data.lead.id}`)}

// After
onClick={() => window.open(`/admin/plan/${data.lead.id}`, "_blank")}
```

Button label: **"Open Plan (Admin)"**

---

## 4. AdminDashboard.tsx Update

**Change:** Button title only (openPlan already uses `window.open`)

```typescript
// Update tooltip/title
title="Open Plan (Admin)"
```

---

## 5. Route Addition

**File:** `src/App.tsx`

```typescript
import AdminPlanView from "./pages/AdminPlanView";

// Add route
<Route path="/admin/plan/:leadId" element={<AdminPlanView />} />
```

---

## 6. Config Update

**File:** `supabase/config.toml`

```toml
[functions.admin-plan]
verify_jwt = false
```

---

## Summary

| Component | Key Detail |
|-----------|------------|
| Edge function URL | `${VITE_SUPABASE_URL}/functions/v1/admin-plan?lead=...` |
| AdminLeadDetail button | `window.open(..., "_blank")` |
| AdminDashboard button | Already uses `window.open`, just update label |
| Final output | Included (column confirmed in plans table) |
| Public `/plan` route | Unchanged (still token-protected) |

