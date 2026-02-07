

## Fix Edge Function Routing - V2 Migration (Safe Deploy)

### Objective

Create new edge functions with `-v2` suffix to work around Lovable Cloud routing 404 issues. Keep old functions and config entries during this deploy for safe rollback.

---

### Summary of Changes

| Step | Action | Files |
|------|--------|-------|
| 1 | Create get-preview-v2 function | `supabase/functions/get-preview-v2/index.ts` |
| 2 | Create generate-plan-v2 function | `supabase/functions/generate-plan-v2/index.ts` |
| 3 | ADD new entries to config.toml (keep old) | `supabase/config.toml` |
| 4 | Update PlanPreview.tsx (ONLY get-preview) | `src/pages/PlanPreview.tsx` |
| 5 | Update FinalPlan.tsx (ONLY generate-plan) | `src/pages/FinalPlan.tsx` |

---

### What We Are NOT Doing

- NOT deleting old folders (`get-preview/`, `generate-plan/`)
- NOT removing old config entries
- NOT changing `generate-plan` calls in PlanPreview.tsx
- NOT changing `get-plan` calls anywhere

---

### Implementation Details

#### Step 1: Create get-preview-v2/index.ts

Copy exact contents from `supabase/functions/get-preview/index.ts` to new folder `supabase/functions/get-preview-v2/index.ts`.

Update log `fn:` field to `"get-preview-v2"` for clarity in debugging.

#### Step 2: Create generate-plan-v2/index.ts

Copy exact contents from `supabase/functions/generate-plan/index.ts` to new folder `supabase/functions/generate-plan-v2/index.ts`.

Update log `fn:` field to `"generate-plan-v2"` for clarity in debugging.

#### Step 3: Update supabase/config.toml

ADD new entries at the end (keep ALL existing entries):

```toml
[functions.get-preview-v2]
verify_jwt = false

[functions.generate-plan-v2]
verify_jwt = false
```

Final config.toml will have:
- `[functions.get-preview]` (keep)
- `[functions.generate-plan]` (keep)
- `[functions.get-preview-v2]` (new)
- `[functions.generate-plan-v2]` (new)

#### Step 4: Update PlanPreview.tsx

ONLY change line 234:

| Before | After |
|--------|-------|
| `/functions/v1/get-preview?lead=${leadId}` | `/functions/v1/get-preview-v2?lead=${leadId}` |

Do NOT touch line 198 (`generate-plan` call stays as-is in PlanPreview.tsx).

#### Step 5: Update FinalPlan.tsx

ONLY change line 91:

| Before | After |
|--------|-------|
| `/functions/v1/generate-plan` | `/functions/v1/generate-plan-v2` |

Do NOT touch `get-plan` calls.

---

### Files Changed Summary

**Created:**
- `supabase/functions/get-preview-v2/index.ts`
- `supabase/functions/generate-plan-v2/index.ts`

**Modified:**
- `supabase/config.toml` (add 2 new entries)
- `src/pages/PlanPreview.tsx` (line 234 only)
- `src/pages/FinalPlan.tsx` (line 91 only)

**NOT Deleted:**
- `supabase/functions/get-preview/` (kept)
- `supabase/functions/generate-plan/` (kept)

---

### Acceptance Criteria (Before Cleanup)

| Check | Expected Result |
|-------|-----------------|
| Browser: `/functions/v1/get-preview-v2` | Returns 405 (Method Not Allowed), NOT 404 |
| Browser: `/functions/v1/generate-plan-v2` | Returns 405 (Method Not Allowed), NOT 404 |
| DevTools on /preview page | Network shows `get-preview-v2` requests returning 200 |
| /final-plan page | `generate-plan-v2` is called successfully |

---

### Next Steps (After Verification)

Once we confirm v2 endpoints work (405/200, not 404), we will:
1. Delete old folders: `get-preview/`, `generate-plan/`
2. Remove old config entries from config.toml

