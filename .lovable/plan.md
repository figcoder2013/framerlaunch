

## Analiza sigurnosnog nalaza: "Lead email addresses are publicly readable"

### Problem

Tabela `leads` ima RLS politiku `app_leads_select_anon` koja dozvoljava anonimnim korisnicima da čitaju **sve** redove (`USING (true)`). To znači da bilo ko može direktno preko PostgREST API-ja pročitati email adrese i verification token hasheve svih leadova.

### Rizik od promjene — NULA

Nakon detaljne analize, **ova promjena je potpuno sigurna**:

1. **Frontend nikada ne čita `leads` tabelu direktno** — nema nijednog `supabase.from("leads")` poziva u `src/` kodu
2. **Sve Edge funkcije koriste `SERVICE_ROLE_KEY`** — service role key zaobilazi RLS u potpunosti, tako da promjena RLS politika ne utiče na njihov rad
3. Jedini razlog zašto anon SELECT politika postoji je vjerovatno greška iz početnog setup-a

### Plan

Jedna SQL migracija koja zamjenjuje otvorenu SELECT politiku restriktivnom:

```sql
-- Ukloni trenutnu otvorenu politiku
DROP POLICY IF EXISTS "app_leads_select_anon" ON public.leads;

-- Kreiraj restriktivnu politiku koja blokira direktan pristup
CREATE POLICY "app_leads_deny_anon_select"
  ON public.leads
  FOR SELECT
  TO anon
  USING (false);
```

Ovo blokira direktan pristup preko PostgREST-a za anonimne korisnike, dok sve Edge funkcije (koje koriste service_role) nastavljaju raditi normalno.

### Šta se NE mijenja
- Nijedan Edge function
- Nijedan frontend fajl
- `authenticated` SELECT politika ostaje (koristi se za admin panel)

