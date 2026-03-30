

## Fix 3 security findings in one migration

### Problem
Three tables have overly permissive RLS SELECT policies:
1. `admin_users` — readable by all authenticated users (exposes admin IDs)
2. `leads` — finding persists because `admin_users` is open (linked issue)
3. `submissions` — readable by anon AND authenticated (exposes wizard data)

### Safety analysis
- Frontend (`src/`) does NOT query `admin_users` or `submissions` directly
- All Edge Functions use `SERVICE_ROLE_KEY` (bypasses RLS)
- Zero risk to existing functionality

### SQL migration

```sql
-- 1. Restrict admin_users SELECT to admins only
DROP POLICY IF EXISTS "app_admin_users_select_auth" ON public.admin_users;
CREATE POLICY "app_admin_users_select_auth"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- 2. Restrict submissions SELECT (anon → deny, auth → admin only)
DROP POLICY IF EXISTS "app_submissions_select_anon" ON public.submissions;
CREATE POLICY "app_submissions_deny_anon_select"
  ON public.submissions
  FOR SELECT
  TO anon
  USING (false);

DROP POLICY IF EXISTS "app_submissions_select_auth" ON public.submissions;
CREATE POLICY "app_submissions_select_auth"
  ON public.submissions
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));
```

This resolves all 3 findings. The `leads` finding (#1) will also clear because `admin_users` is no longer publicly enumerable.

### Files changed
- One new SQL migration file only
- Zero frontend/edge function changes

