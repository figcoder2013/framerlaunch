-- Deny anon SELECT
DROP POLICY IF EXISTS "app_refinements_select_anon" ON public.refinements;
CREATE POLICY "app_refinements_deny_anon_select"
  ON public.refinements
  FOR SELECT TO anon
  USING (false);

-- Restrict authenticated SELECT to admin only
DROP POLICY IF EXISTS "app_refinements_select_auth" ON public.refinements;
CREATE POLICY "app_refinements_select_auth"
  ON public.refinements
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));