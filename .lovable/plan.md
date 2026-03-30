

## Restrict leads SELECT to admin-only for authenticated users

### Problem
Politika `app_leads_select_auth` koristi `USING (true)` — svaki autentifikovani korisnik može čitati sve leadove.

### Zašto je sigurno
- Frontend ne čita `leads` tabelu direktno
- Edge funkcije koriste `SERVICE_ROLE_KEY` (zaobilazi RLS)
- Admin dashboard koristi `admin-leads` Edge funkciju (service role), ne direktan query
- Funkcija `public.is_admin()` već postoji u bazi

### SQL migracija

```sql
DROP POLICY IF EXISTS "app_leads_select_auth" ON public.leads;

CREATE POLICY "app_leads_select_auth"
  ON public.leads
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));
```

Jedna migracija, nula promjena u kodu.

