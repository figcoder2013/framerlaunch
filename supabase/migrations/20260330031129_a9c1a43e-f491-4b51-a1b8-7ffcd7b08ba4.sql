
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
