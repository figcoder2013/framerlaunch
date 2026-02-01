

## RLS Security Lockdown Migration

This migration will enable Row Level Security (RLS) on all 5 tables with a strict deny-by-default policy, and fix the function search path warning.

---

## Current Issues

| Issue | Severity | Description |
|-------|----------|-------------|
| RLS Disabled | ERROR | 5 tables exposed to PostgREST without RLS |
| Function Search Path Mutable | WARN | `update_updated_at_column()` has no fixed search_path |

---

## Security Model

Since this is an MVP without user authentication (leads are identified by email/verification token, not auth.users), the security model is:

```text
+------------------+     +------------------+     +------------------+
|   Frontend       | --> |  Edge Functions  | --> |   Database       |
|   (Anon Key)     |     |  (Service Role)  |     |   (RLS Enabled)  |
+------------------+     +------------------+     +------------------+
                              ^
                              |
                         Bypasses RLS
                         (Service Role Key)
```

- **Frontend**: Uses anon key, cannot directly access tables
- **Edge Functions**: Use service role key, bypasses RLS
- **Database**: RLS enabled with NO permissive policies = deny all direct access

---

## Migration Details

### 1. Enable RLS on All Tables

```sql
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refinements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
```

With RLS enabled and NO policies defined, all direct access via PostgREST (anon/authenticated) is blocked.

### 2. Fix Function Search Path

The trigger function needs a fixed search_path to prevent SQL injection attacks:

```sql
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
```

Adding `SET search_path = public` makes the function secure by preventing malicious search_path manipulation.

---

## What This Achieves

| Before | After |
|--------|-------|
| Tables exposed to direct queries | All tables protected by RLS |
| Mutable search_path in function | Fixed search_path = public |
| 6 linter errors/warnings | 0 linter errors/warnings |

---

## Verification

After applying the migration:

1. Frontend cannot read/write tables directly (403 Forbidden)
2. Edge Functions continue to work (service role bypasses RLS)
3. Supabase linter shows no errors

---

## File Changes

| File | Action |
|------|--------|
| `supabase/migrations/[timestamp]_rls_security_lockdown.sql` | Create |

