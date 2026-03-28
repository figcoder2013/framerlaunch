

## Replace request-verification Edge Function — email template update

### What changes
**File: `supabase/functions/request-verification/index.ts`** — full file replacement

**Differences from current version:**
1. **BUILD_TAG** updated: `"FIGCODER-REQUEST-VERIFICATION-2026-03-04-01"` → `"FIGCODER-REQUEST-VERIFICATION-2026-03-28-01"`
2. **Email subject** changed: `"Your FigCoder access link"` → `"Your FigCoder website plan is complete"`
3. **HTML email template** completely redesigned — new branded layout with FigCoder logo header, updated copy ("Your AI website plan is ready"), styled CTA button, and security footer

**No changes to:** CORS handling, origin validation, Supabase calls, token generation, email validation, lead logic, error handling, or any other Edge Function files.

### Technical note
The HTML template in the provided code contains inline-styled email markup. I will preserve the exact HTML structure as provided. After writing, the function will be auto-deployed.

