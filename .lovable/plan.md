
Goal: Stop the generic “Failed to send verification email” and instead surface the real backend failure (code/step/error/details) deterministically, for every failure path in `request-verification`, plus add request tracing and a temporary DEV-only debug panel on `/preview`.

---

## What I found in the current code

### Backend (`supabase/functions/request-verification/index.ts`)
- Many error responses already include `{ error, code, step }`, but:
  - They do **not** consistently include `ok: false` and a consistent shape across *every* failure path (per your requirement).
  - `EMAIL_EXISTS` returns `{ error, code }` **without** `step` and without `ok: false`.
  - No `request_id` is generated, logged, or returned/attached to headers.
  - There is a log line that includes the **full verification link including the raw token**:
    - `step: "link_generated"` logs `Verification link: ...?token=...` (this must be removed; tokens should never be logged).
  - Resend send result is only destructuring `{ error }`, so we are not logging provider message id on success.

### Frontend (`src/pages/PlanPreview.tsx`)
- There is already an `extractErrorData()` helper, but you’re still seeing the generic message, which implies:
  - The invoke error body is not being parsed successfully (common because `FunctionsHttpError.context` varies by runtime), OR
  - The backend isn’t returning the consistent JSON shape you require, OR
  - The parsing is failing silently and we fall back to generic.
- There is no DEV-only “raw debug panel” yet.

---

## Implementation plan

### A) Backend: make all failures return a single deterministic JSON shape

#### A1. Introduce a request_id and include it everywhere
- At the very top of the request handler (immediately after method/CORS checks), generate:
  - `const request_id = crypto.randomUUID();`
- Add to every structured log entry:
  - `request_id`
- Add to every response:
  - Response header: `x-request-id: <request_id>`
  - JSON body: include `request_id` either as a top-level field or inside `details` (I will use top-level `request_id` so it’s easy to display in the UI debug panel).

#### A2. Add response helpers to guarantee consistency
Create small internal helpers in the function (no external imports), e.g.:
- `jsonError(status, { code, step, error, details? })` returns:
```json
{
  "ok": false,
  "request_id": "...",
  "code": "…",
  "step": "…",
  "error": "…",
  "details": { ... }
}
```
- `jsonOk({ lead_id })` returns:
```json
{ "ok": true, "request_id": "...", "lead_id": "..." }
```
This ensures we never accidentally return “generic” bodies again.

#### A3. Ensure every failure path uses `jsonError`
Update all current early returns to match the exact required shape:
- `METHOD_NOT_ALLOWED / request`
- `VALIDATION_FAILED / validation`
- `MISSING_RESEND_KEY / init_resend`
- `MISSING_APP_URL / init_config`
- `MISSING_FROM_EMAIL / init_from_email`
- `EMAIL_EXISTS / email_conflict`
- `RATE_LIMIT_EXCEEDED / rate_limit`
- `LEAD_UPDATE_FAILED / lead_update`
- `LEAD_UPSERT_FAILED / lead_upsert`
- `SUBMISSION_FAILED / submission_insert`
- `PLAN_FAILED / plan_insert`
- `TOKEN_STORE_FAILED / token_store`
- `EMAIL_SEND_FAILED / send_email`
- `UNHANDLED_ERROR / unhandled`

Important nuance:
- Keep HTTP status codes meaningful:
  - 400 for validation failures
  - 405 method not allowed
  - 409 for EMAIL_EXISTS
  - 429 for RATE_LIMIT_EXCEEDED
  - 500 for provider/config/db/unhandled issues

#### A4. Add step-transition logs with request_id + lead_id + normalized_email
- Add `normalized_email` to logs (not to responses unless needed).
- Log explicit step transitions as `status: "info"`:
  - `flow_detection`
  - `email_conflict_check`
  - `update_email` (only when applicable)
  - `rate_limit_check`
  - `save_token`
  - `send_email`
  - `success`
- Log errors as `status: "error"` with:
  - `request_id`, `lead_id` (if available), `normalized_email` (if available), `step`, `message`, `code` (numeric if present)

#### A5. Fix token leakage in logs
- Remove logging of the full verification URL/token.
- Replace with a safe log, e.g.:
  - `message: "Verification link generated"` and maybe include only:
    - `token_hash_prefix` (first 8 chars of hash) OR
    - `token_expires_at`
  No raw token, no link containing token.

#### A6. Improve Resend diagnostics + provider configuration visibility
- Change Resend call destructuring:
  - From: `const { error: emailError } = await resend.emails.send(...)`
  - To: `const { data: emailData, error: emailError } = await resend.emails.send(...)`
- On success:
  - Log `provider_message_id: emailData?.id`
- On failure:
  - Return `EMAIL_SEND_FAILED / send_email` with `details`:
    - `provider_status`
    - `provider_error`
  - Log the same provider details (safe).
- Ensure FROM uses the required secret:
  - `from: \`FramerLaunch <${fromEmail}>\``
- If Resend rejects due to domain verification, we should now see it in:
  - Returned JSON (`details.provider_error`)
  - Logs (`message` + provider fields)

Deliverable mapping:
- “Provide exact backend JSON error returned on failure”: now guaranteed by helper.
- “Provide Resend response/error captured in logs”: logs will include provider status/error; success will include provider message id.

---

### B) Frontend: never show generic if backend supplied code/step/error (even on non-2xx)

#### B1. Make FunctionsHttpError body parsing more robust
Upgrade `extractErrorData()` to try additional shapes beyond `error.context instanceof Response`:
- If `error.context` exists:
  - If it has `.json()` → call it
  - Else if it has `.text()` → parse JSON from text
  - Else if it has `.response`:
    - If `.response.json()` / `.response.text()` exists → use it
  - Else if it has `.body` as string → try JSON.parse
- If `error` itself has `code/step/error` → use it
- If `error.message` contains JSON substring → parse
- Return the parsed object if it matches the expected shape.

Additionally:
- If parsing fails:
  - Set UI message to include `String(error)` (and keep console.error with full object), instead of the same generic line.

#### B2. Use the backend’s `error` string in the displayed message
Current UI shows:
- `Email failed at: step (code). Please try again later.`
Change to:
- `Email failed at: <step> (<code>) — <error>`
This matches your required deliverable examples and ensures it’s never “generic” when structured data exists.

#### B3. Add a temporary DEV-only raw debug panel on `/preview`
- Add state `debugError: ErrorData | null` (extend type to include `request_id` and `details`).
- On failure with parsed JSON:
  - Set `debugError` with the full extracted object.
- Render panel only when `import.meta.env.DEV` is true and `debugError` exists:
  - Show:
    - `request_id`
    - `code`
    - `step`
    - `error`
    - `details.provider_error` (if present)
    - `details.provider_status` (if present)
- Keep it small and unobtrusive under the main error message.

---

## C) Verification steps (end-to-end + logs)

### C1. Confirm frontend shows specific message (not generic)
Test on `/preview`:
1) Submit email
2) If failure occurs, you should see:
   - `Email failed at: <step> (<code>) — <error>`
   - DEV panel with raw fields

### C2. Confirm backend returns deterministic JSON
Using a direct call (or normal UI submit), verify:
- HTTP response is non-2xx on failure
- Body includes:
  - `ok: false`
  - `request_id`
  - `code`
  - `step`
  - `error`
  - `details` (when applicable)

### C3. Confirm Resend provider details and one successful run
- In backend function logs, look for:
  - Step transitions with `request_id`
  - On failure: `send_email` with `provider_status` + `provider_error`
  - On success: `send_email` info log with `provider_message_id` (Resend message id)
- When the provider configuration is correct (verified domain + correct FROM), confirm at least one run logs provider message id and UI transitions to success state.

---

## Files that will be changed (once you approve implementation)
1) `supabase/functions/request-verification/index.ts`
   - Add `request_id` tracing + consistent error helper responses
   - Remove token/link logging
   - Ensure every failure path returns `{ ok:false, request_id, code, step, error, details }`
   - Log step transitions + normalized_email + provider diagnostics
   - Log provider message id on success

2) `src/pages/PlanPreview.tsx`
   - Strengthen `extractErrorData()` to handle more `FunctionsHttpError` context shapes
   - Show `Email failed at: step (code) — error`
   - Add DEV-only raw debug panel (temporary)

---

## Notes / constraints honored
- No sender fallback: `RESEND_FROM_EMAIL` remains required; invalid/missing returns `MISSING_FROM_EMAIL`.
- No guessing: diagnostics will show exact step/code/error/details.
- No sensitive leakage: do not log verification token or URL containing the token.
