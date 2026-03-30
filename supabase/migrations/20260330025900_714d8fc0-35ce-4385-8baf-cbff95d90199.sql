DROP POLICY IF EXISTS "app_leads_select_auth" ON public.leads;

CREATE POLICY "app_leads_select_auth"
  ON public.leads
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));