

## Fix: refinements table publicly readable

### Problem
Tabela `refinements` ima RLS politike `app_refinements_select_anon` i `app_refinements_select_auth` sa `USING (true)` — bilo ko može čitati AI razgovore i korisničke inpute.

### Zašto je sigurno
- Frontend (`src/`) ne koristi `supabase.from("refinements")` nigdje
- Edge funkcije (`get-plan`, `submit-refinement`) koriste `SERVICE_ROLE_KEY` — zaobilaze RLS
- Nula rizika za postojeću funkcionalnost

### SQL migracija

```sql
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
```

Jedna migracija, nula promjena u kodu.

