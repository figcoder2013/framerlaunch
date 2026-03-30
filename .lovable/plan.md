

## Fix 2 security errors: admin_audit_logs + plans table exposure

### Problem
1. **admin_audit_logs** — `app_admin_audit_logs_select_auth` koristi `USING (true)`, svaki autentifikovani korisnik može čitati admin akcije
2. **plans** — `app_plans_select_anon` i `app_plans_select_auth` koriste `USING (true)`, svi mogu čitati planove i `plan_access_token_hash`

### Zašto je sigurno
- Frontend (`src/`) ne koristi `supabase.from("plans")` niti `supabase.from("admin_audit_logs")` nigdje
- Sve Edge funkcije (`get-plan`, `admin-plan`, itd.) koriste `SERVICE_ROLE_KEY` koji zaobilazi RLS
- Nula rizika za postojeću funkcionalnost

### SQL migracija (jedna)

```sql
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
```

### Šta se NE mijenja
- Nijedan Edge function
- Nijedan frontend fajl
- Samo jedna SQL migracija

