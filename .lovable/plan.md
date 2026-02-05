

## Resend Verification Link Feature

### Overview

When a user enters an email that already exists (409 `EMAIL_EXISTS`), instead of a dead-end error, provide a friendly UI flow to resend the verification link to the existing lead. This improves UX while keeping the `leads.email` UNIQUE constraint and avoiding any AI calls.

---

### Files to Modify/Create

| File | Action |
|------|--------|
| `supabase/functions/resend-verification/index.ts` | **Create** - New edge function |
| `supabase/config.toml` | **Modify** - Add function config |
| `src/pages/PlanPreview.tsx` | **Modify** - Add resend UI state |

---

### 1. Backend: Create `resend-verification` Edge Function

**Path:** `supabase/functions/resend-verification/index.ts`

#### Input Schema
```typescript
{ email: string }
```

#### Logic Flow

```text
Request received
     |
     v
Normalize email (trim + lowercase)
     |
     v
Lookup lead by email
     |
     +---> Not found: 404 { ok:false, code:"LEAD_NOT_FOUND", step:"lookup" }
     |
     v
Check rate limit (3 per 60 min per lead_id, action: "resend_verification")
     |
     +---> Exceeded: 429 { ok:false, code:"RATE_LIMIT_EXCEEDED", step:"rate_limit" }
     |
     v
Generate fresh token (32-byte, SHA-256 hash)
     |
     v
Update lead: verification_token_hash, token_expires_at (24h), stage: "verification_sent"
     |
     +---> Failed: 500 { ok:false, code:"TOKEN_STORE_FAILED", step:"token_store" }
     |
     v
Send verification email via Resend
     |
     +---> Failed: 500 { ok:false, code:"EMAIL_SEND_FAILED", step:"send_email", details:{...} }
     |
     v
200 { ok:true, request_id, lead_id }
```

#### Key Implementation Details

- **Reuse existing patterns** from `request-verification`:
  - `getCorsHeaders()` for CORS
  - `log()` for structured logging
  - `jsonError()` / `jsonOk()` response helpers
  - `generateToken()` / `hashToken()` for token creation
  - `checkRateLimit()` for rate limiting
- **No wizard_data validation** - just email lookup
- **No new lead creation** - only update existing lead
- **Logging**: Include `request_id`, `lead_id`, `normalized_email`, step transitions
- **Security**: Never log raw token or verification link; only `token_hash_prefix`

#### Response Shape

All responses follow the existing pattern:
```typescript
// Success
{ ok: true, request_id: string, lead_id: string }

// Error
{ ok: false, request_id: string, code: string, step: string, error: string, details?: {...} }
```

#### Rate Limiting

| Action | Window | Max Attempts |
|--------|--------|--------------|
| `resend_verification` | 60 minutes | 3 per lead |

---

### 2. Backend: Update `config.toml`

Add the new function configuration:

```toml
[functions.resend-verification]
verify_jwt = false
```

---

### 3. Frontend: Update `PlanPreview.tsx`

#### New State

```typescript
type SubmissionState = "idle" | "loading" | "success" | "error" | "email_exists";
```

Add `"email_exists"` state to handle the resend flow separately from generic errors.

#### Updated Error Handling in `handleSubmit`

When `errorData?.code === "EMAIL_EXISTS"`:
- Set `submissionState` to `"email_exists"` (not `"error"`)
- Store the email for resend flow

#### New Resend Handler

```typescript
const handleResendVerification = async () => {
  setSubmissionState("loading");
  setErrorMessage("");
  setDebugError(null);
  
  try {
    const { data, error } = await supabase.functions.invoke("resend-verification", {
      body: { email: email.trim().toLowerCase() },
    });
    
    if (error) {
      const errorData = await extractErrorData(error);
      if (errorData) setDebugError(errorData);
      
      if (errorData?.code === "RATE_LIMIT_EXCEEDED") {
        setErrorMessage("Too many resend attempts. Please try again in an hour.");
      } else if (errorData?.code && errorData?.step) {
        setErrorMessage(`Resend failed at: ${errorData.step} (${errorData.code}) — ${errorData.error}`);
      } else {
        setErrorMessage("Failed to resend verification email. Please try again.");
      }
      setSubmissionState("error");
      return;
    }
    
    if (data?.ok) {
      setSubmissionState("success"); // Same success state as initial submit
    } else {
      setErrorMessage(data?.error || "Something went wrong. Please try again.");
      setSubmissionState("error");
    }
  } catch (err) {
    console.error("Unexpected error:", err);
    setErrorMessage("An unexpected error occurred. Please try again.");
    setSubmissionState("error");
  }
};
```

#### New UI State for `email_exists`

Replace the current `EMAIL_EXISTS` error message with a dedicated UI panel:

```tsx
{submissionState === "email_exists" && (
  <div className="text-center py-4">
    <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
      <Mail className="w-6 h-6 text-amber-600" />
    </div>
    <h3 className="text-lg font-semibold text-form-foreground mb-2">
      We found an existing plan for this email
    </h3>
    <p className="text-sm text-form-muted mb-6">
      A verification link was previously sent. Would you like us to send a new one?
    </p>
    <div className="space-y-3">
      <Button 
        onClick={handleResendVerification}
        className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
      >
        Resend verification link
      </Button>
      <Button 
        variant="ghost"
        onClick={() => {
          setSubmissionState("idle");
          setEmail("");
          setErrorMessage("");
        }}
        className="w-full text-form-muted hover:text-form-foreground"
      >
        Use a different email
      </Button>
    </div>
  </div>
)}
```

#### Updated Render Logic

The main return should now handle four states:
1. `success` - Show "Check your inbox" message
2. `email_exists` - Show resend options
3. `loading` / `idle` / `error` - Show email input form

```tsx
{submissionState === "success" ? (
  // Success UI
) : submissionState === "email_exists" ? (
  // Email exists UI with resend options
) : (
  // Default form UI
)}
```

---

### Acceptance Criteria

| Requirement | Implementation |
|-------------|----------------|
| User can resend verification for existing email | `resend-verification` function + UI "Resend verification link" button |
| No new leads created | Function only updates existing lead with fresh token |
| No AI calls triggered | Function only does DB lookup + token gen + email send |
| Rate limiting prevents abuse | 3 requests per 60 minutes per lead_id |
| leads.email remains UNIQUE | No schema changes; function uses lookup-only approach |

---

### Security Considerations

- Rate limiting: Same pattern as `request-verification` (3 per hour)
- Token security: SHA-256 hash stored, raw token only in email link
- Logging: Never log raw token or full verification URL
- CORS: Same allowed origins as other functions

---

### Testing After Implementation

1. **New email flow**: Submit new email on /preview - should work as before
2. **Existing email flow**: Submit existing email - should show "We found an existing plan" UI
3. **Resend button**: Click "Resend verification link" - should send email and show success
4. **Different email button**: Click "Use a different email" - should return to form
5. **Rate limiting**: Resend 4 times in 60 min - 4th should show rate limit error
6. **Edge function logs**: Verify structured logs with `request_id`, `lead_id`, step transitions

