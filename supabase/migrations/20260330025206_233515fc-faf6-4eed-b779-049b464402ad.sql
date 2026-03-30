-- Drop the open anon SELECT policy
DROP POLICY IF EXISTS "app_leads_select_anon" ON public.leads;

-- Create restrictive policy that blocks direct anon access
CREATE POLICY "app_leads_deny_anon_select"
  ON public.leads
  FOR SELECT
  TO anon
  USING (false);