-- Add explicit deny RLS policies to all tables
-- This ensures data can ONLY be accessed via Edge Functions using service role key

-- LEADS table - contains emails, verification tokens, and PII
CREATE POLICY "Deny all direct access to leads"
ON public.leads
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- CONTACTS table - contains customer names, emails, and messages
CREATE POLICY "Deny all direct access to contacts"
ON public.contacts
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- PLANS table - contains AI-generated content and access tokens
CREATE POLICY "Deny all direct access to plans"
ON public.plans
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- SUBMISSIONS table - contains wizard form data
CREATE POLICY "Deny all direct access to submissions"
ON public.submissions
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- REFINEMENTS table - contains user inputs and AI outputs
CREATE POLICY "Deny all direct access to refinements"
ON public.refinements
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- RATE_LIMITS table - contains rate limiting counters
CREATE POLICY "Deny all direct access to rate_limits"
ON public.rate_limits
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- ADMIN_USERS table - contains admin user mappings
CREATE POLICY "Deny all direct access to admin_users"
ON public.admin_users
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- ADMIN_AUDIT_LOGS table - contains admin action logs
CREATE POLICY "Deny all direct access to admin_audit_logs"
ON public.admin_audit_logs
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);