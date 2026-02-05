-- Drop the incorrectly created PERMISSIVE policies and recreate as RESTRICTIVE
-- RESTRICTIVE policies ensure ALL policies must pass (AND logic)

-- Drop existing permissive policies
DROP POLICY IF EXISTS "Deny all direct access to leads" ON public.leads;
DROP POLICY IF EXISTS "Deny all direct access to contacts" ON public.contacts;
DROP POLICY IF EXISTS "Deny all direct access to plans" ON public.plans;
DROP POLICY IF EXISTS "Deny all direct access to submissions" ON public.submissions;
DROP POLICY IF EXISTS "Deny all direct access to refinements" ON public.refinements;
DROP POLICY IF EXISTS "Deny all direct access to rate_limits" ON public.rate_limits;
DROP POLICY IF EXISTS "Deny all direct access to admin_users" ON public.admin_users;
DROP POLICY IF EXISTS "Deny all direct access to admin_audit_logs" ON public.admin_audit_logs;

-- Recreate as RESTRICTIVE policies that explicitly deny all access
-- LEADS table - contains emails, verification tokens, and PII
CREATE POLICY "Block all direct access to leads"
ON public.leads
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- CONTACTS table - contains customer names, emails, and messages
CREATE POLICY "Block all direct access to contacts"
ON public.contacts
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- PLANS table - contains AI-generated content and access tokens
CREATE POLICY "Block all direct access to plans"
ON public.plans
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- SUBMISSIONS table - contains wizard form data
CREATE POLICY "Block all direct access to submissions"
ON public.submissions
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- REFINEMENTS table - contains user inputs and AI outputs
CREATE POLICY "Block all direct access to refinements"
ON public.refinements
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- RATE_LIMITS table - contains rate limiting counters
CREATE POLICY "Block all direct access to rate_limits"
ON public.rate_limits
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- ADMIN_USERS table - contains admin user mappings
CREATE POLICY "Block all direct access to admin_users"
ON public.admin_users
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- ADMIN_AUDIT_LOGS table - contains admin action logs
CREATE POLICY "Block all direct access to admin_audit_logs"
ON public.admin_audit_logs
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);