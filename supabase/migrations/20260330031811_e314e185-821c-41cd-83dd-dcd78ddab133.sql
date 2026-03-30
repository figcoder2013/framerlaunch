-- 1. admin_audit_logs: restrict to admin only
DROP POLICY IF EXISTS "app_admin_audit_logs_select_auth" ON public.admin_audit_logs;
CREATE POLICY "app_admin_audit_logs_select_auth"
  ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- 2. plans: deny anon, restrict auth to admin
DROP POLICY IF EXISTS "app_plans_select_anon" ON public.plans;
CREATE POLICY "app_plans_deny_anon_select"
  ON public.plans
  FOR SELECT TO anon
  USING (false);

DROP POLICY IF EXISTS "app_plans_select_auth" ON public.plans;
CREATE POLICY "app_plans_select_auth"
  ON public.plans
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));