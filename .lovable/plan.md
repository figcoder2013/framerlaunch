

## Implement Source Tracking for Contact Forms

This adds a `source` field so you can see in your notification email which form sent the message. No UI changes — completely invisible to visitors.

### Step 1: Database Migration
Add `source` column to `contacts` table:
```sql
ALTER TABLE public.contacts ADD COLUMN source text DEFAULT 'unknown';
```
Safe — existing rows get `'unknown'`, no constraints broken.

### Step 2: `supabase/functions/submit-contact/index.ts`
- Add `source` to the `SubmitContactBody` type
- Extract and sanitize: `const source = (body.source || "unknown").trim().slice(0, 50);`
- Add `source` to the contacts insert: `{ lead_id, name, email, message, source }`

### Step 3: Frontend — pass `source` from each form
- **`src/components/ContactSection.tsx`** (line ~81): add `source: "homepage"` to the body
- **`src/components/ai-tools/AIToolsContact.tsx`** (line ~76): add `source: "ai-custom-tools"` to the body
- **`src/pages/FinalPlan.tsx`** (line ~347): add `source: "final-plan"` to the body

### Step 4: `supabase/functions/notify-contact/index.ts`
- Update the select query (line 169) to include `source`: `"id, lead_id, name, email, message, created_at, source"`
- Add a source display name map and a new line in the email HTML:
  ```html
  <p><strong>Source:</strong> Home Page</p>
  ```
  Map: `homepage` → "Home Page", `ai-custom-tools` → "AI Custom Tools", `final-plan` → "Final Plan", default → raw value

### Why this is safe
- New column has a default value — no existing queries break
- `source` is optional in the body — if somehow missing, defaults to `"unknown"`
- No UI changes — the field is only in the JSON payload
- Existing form validation and submission logic is untouched

