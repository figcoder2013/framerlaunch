

## Fix Invalid Verification Links Caused by Token Overwrites

### Problem

Currently, when a user clicks "Unlock full plan" multiple times, a new token is generated and stored each time, overwriting the previous one. This invalidates any verification links that were already sent, causing user frustration.

### Solution

Before generating a new token, check if an active (non-expired) token already exists. If so, return a `VERIFICATION_ALREADY_SENT` error with a `retry_after` countdown instead of generating a new token.

---

### Files to Modify

| File | Action |
|------|--------|
| `supabase/functions/request-verification/index.ts` | Add active token check before token generation |
| `src/pages/PlanPreview.tsx` | Handle `VERIFICATION_ALREADY_SENT` with countdown UI |

---

### 1. Backend: request-verification/index.ts

#### A. Add Active Token Check (before token generation, around line 470)

Insert new logic between rate limit check and token generation:

```typescript
// Check for existing active token BEFORE generating a new one
log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "check_active_token", status: "info", message: "Checking for existing active token" });

const { data: leadWithToken, error: tokenCheckError } = await supabase
  .from("leads")
  .select("id, email, verification_token_hash, token_expires_at, deleted_at")
  .eq("id", leadId)
  .maybeSingle();

if (tokenCheckError) {
  log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "check_active_token", status: "error", message: `Token check failed: ${tokenCheckError.message}`, code: 500 });
  return jsonError(request_id, 500, { code: "TOKEN_CHECK_FAILED", step: "check_active_token", error: "Failed to check verification status" }, responseHeaders);
}

if (!leadWithToken) {
  log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "check_active_token", status: "error", message: "Lead not found", code: 404 });
  return jsonError(request_id, 404, { code: "LEAD_NOT_FOUND", step: "check_active_token", error: "Plan not found" }, responseHeaders);
}

if (leadWithToken.deleted_at) {
  log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "check_active_token", status: "error", message: "Lead is deleted", code: 410 });
  return jsonError(request_id, 410, { code: "LEAD_DELETED", step: "check_active_token", error: "This plan has been removed" }, responseHeaders);
}

// Check if token exists and is not expired
if (leadWithToken.verification_token_hash && leadWithToken.token_expires_at) {
  const tokenExpiresAt = new Date(leadWithToken.token_expires_at);
  const now = new Date();
  
  if (tokenExpiresAt > now) {
    // Active token exists - do NOT generate new one
    const secondsUntilExpiry = Math.ceil((tokenExpiresAt.getTime() - now.getTime()) / 1000);
    
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "active_token", status: "error", message: `Active token exists, expires in ${secondsUntilExpiry}s`, code: 429 });
    
    return jsonError(
      request_id,
      429,
      { 
        code: "VERIFICATION_ALREADY_SENT", 
        step: "active_token", 
        error: "A verification link was already sent. Please check your inbox.",
        details: { retry_after: secondsUntilExpiry }
      },
      responseHeaders
    );
  }
  // Token is expired - continue to generate new one
  log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "active_token", status: "info", message: "Previous token expired, generating new one" });
}

// Continue with token generation...
```

#### B. Update Token Storage with Atomic Verification (lines 476-493)

Replace token storage with atomic update that verifies persistence:

```typescript
log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "save_token", status: "info", message: "Storing verification token (atomic)" });
const { data: tokenUpdateResult, error: updateError } = await supabase
  .from("leads")
  .update({
    verification_token_hash: tokenHash,
    token_expires_at: expiresAt,
    stage: "verification_sent",
  })
  .eq("id", leadId)
  .is("deleted_at", null)
  .select("id")
  .maybeSingle();

if (updateError || !tokenUpdateResult) {
  log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "token_store", status: "error", message: `Token storage failed: ${updateError?.message || "No row returned"}`, code: 500 });
  return jsonError(
    request_id,
    500,
    { code: "TOKEN_STORE_FAILED", step: "token_store", error: "Failed to store verification token" },
    responseHeaders
  );
}
```

#### C. Update Email Sending to Use normalizedEmail (line 531)

Change:
```typescript
to: [email],
```
To:
```typescript
to: [normalizedEmail],
```

---

### 2. Frontend: PlanPreview.tsx

#### A. Add State for Countdown (after line 161)

```typescript
const [retryAfterSeconds, setRetryAfterSeconds] = useState<number>(0);
```

#### B. Add Countdown Timer Effect (after existing useEffects, around line 250)

```typescript
// Countdown timer for VERIFICATION_ALREADY_SENT
useEffect(() => {
  if (retryAfterSeconds <= 0) return;
  
  const timer = setInterval(() => {
    setRetryAfterSeconds((prev) => {
      if (prev <= 1) {
        clearInterval(timer);
        return 0;
      }
      return prev - 1;
    });
  }, 1000);
  
  return () => clearInterval(timer);
}, [retryAfterSeconds]);
```

#### C. Update SubmissionState Type (line 8)

```typescript
type SubmissionState = "idle" | "loading" | "success" | "error" | "email_exists" | "verification_pending";
```

#### D. Handle VERIFICATION_ALREADY_SENT in handleSubmit (after line 298, before EMAIL_EXISTS check)

```typescript
// Handle VERIFICATION_ALREADY_SENT - show countdown UI
if (errorData?.code === "VERIFICATION_ALREADY_SENT") {
  const retryAfter = errorData.details?.retry_after || 60;
  setRetryAfterSeconds(retryAfter);
  setSubmissionState("verification_pending");
  return;
}
```

#### E. Add verification_pending UI State (after email_exists state block, around line 548)

Insert between `email_exists` block and the default/loading/error block:

```tsx
) : submissionState === "verification_pending" ? (
  // Verification Already Sent State
  <div className="text-center py-4">
    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
      <Mail className="w-6 h-6 text-primary" />
    </div>
    <h3 className="text-lg font-semibold text-form-foreground mb-2">
      Verification link already sent
    </h3>
    <p className="text-sm text-form-muted mb-6">
      We already sent a verification link to your inbox. Please check your email (including spam folder).
    </p>
    
    {retryAfterSeconds > 0 ? (
      <div className="space-y-3">
        <Button 
          disabled
          className="w-full bg-muted text-muted-foreground cursor-not-allowed"
        >
          Resend available in {Math.floor(retryAfterSeconds / 60)}:{String(retryAfterSeconds % 60).padStart(2, '0')}
        </Button>
        <p className="text-xs text-form-muted">
          Didn't receive it? Wait for the timer or check your spam folder.
        </p>
      </div>
    ) : (
      <div className="space-y-3">
        <Button 
          onClick={() => {
            setSubmissionState("idle");
            setRetryAfterSeconds(0);
          }}
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
        >
          Request new link
        </Button>
      </div>
    )}
    
    <Button 
      variant="ghost"
      onClick={() => {
        setSubmissionState("idle");
        setEmail("");
        setRetryAfterSeconds(0);
      }}
      className="w-full mt-3 text-form-muted hover:text-form-foreground"
    >
      Use a different email
    </Button>
  </div>
) : (
```

---

### Technical Flow

```text
User clicks "Unlock full plan"
    │
    ▼
request-verification:
    │
    ├── Rate limit check
    │
    ├── Load lead with token fields
    │       ├── Not found → 404 LEAD_NOT_FOUND
    │       └── Deleted → 410 LEAD_DELETED
    │
    ├── Check if token exists AND not expired:
    │       │
    │       └── Active token exists → 429 VERIFICATION_ALREADY_SENT
    │               │                  (retry_after: seconds until expiry)
    │               ▼
    │           Frontend shows countdown UI
    │           Button disabled until retry_after = 0
    │
    ├── No active token (null or expired):
    │       │
    │       ▼
    │   Generate new token
    │       │
    │       ▼
    │   Store token atomically (.is("deleted_at", null).select("id"))
    │       │
    │       └── No row returned → TOKEN_STORE_FAILED
    │
    └── Send email to [normalizedEmail]
```

---

### Acceptance Tests

| Test Case | Expected Result |
|-----------|-----------------|
| First email request | Token generated, email sent, success state |
| Immediate second click | 429 VERIFICATION_ALREADY_SENT, countdown UI shown |
| Wait for countdown to finish, click again | New token generated, new email sent |
| Token expired, click again | New token generated, new email sent |
| Check inbox with previous link | Link still valid (not overwritten) |

---

### Key Changes Summary

| Change | Implementation |
|--------|----------------|
| Check for active token | SELECT before UPDATE, return 429 if token exists and not expired |
| Atomic token storage | `.is("deleted_at", null).select("id").maybeSingle()` |
| Countdown UI | New `verification_pending` state with timer display |
| Email uses normalizedEmail | `to: [normalizedEmail]` instead of `to: [email]` |

