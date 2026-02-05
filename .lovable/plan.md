

## Fix: Email Verification Error Handling & Provider Diagnostics (Revised)

### Changes from Original Plan

| Requirement | Original | Revised |
|-------------|----------|---------|
| Sender email fallback | Fallback to `hello@framerlaunch.com` | **No fallback** - return `MISSING_FROM_EMAIL` error |
| FunctionsHttpError parsing | Direct `error.context.json()` | **Robust parsing** with multiple fallback strategies |

---

### Files to Modify

| File | Changes |
|------|---------|
| `supabase/functions/request-verification/index.ts` | Add structured error responses, require `RESEND_FROM_EMAIL` secret |
| `src/pages/PlanPreview.tsx` | Robust FunctionsHttpError parsing, display step-specific errors |

---

### Backend Changes (`request-verification/index.ts`)

#### 1. Replace Current Config Validation (lines 123-139)

**Current code:**
```typescript
const resendApiKey = Deno.env.get("RESEND_API_KEY");
const appUrl = Deno.env.get("APP_URL");
const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");
const fromEmail = rawFromEmail?.trim() || "hello@framerlaunch.com";

// Validate from email format (basic check)
const isValidFromEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
const sanitizedFromEmail = isValidFromEmail ? fromEmail : "hello@framerlaunch.com";

if (!resendApiKey || !appUrl) {
  log({ fn: "request-verification", ts: new Date().toISOString(), step: "config", status: "error", message: "Missing required environment variables", code: 500 });
  return new Response(
    JSON.stringify({ error: "Server configuration error" }),
    { status: 500, headers: responseHeaders }
  );
}
```

**Replace with:**
```typescript
const resendApiKey = Deno.env.get("RESEND_API_KEY");
const appUrl = Deno.env.get("APP_URL");
const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");

// Validate RESEND_API_KEY
if (!resendApiKey || resendApiKey.trim() === "") {
  log({ fn: "request-verification", ts: new Date().toISOString(), step: "init_resend", status: "error", message: "Missing RESEND_API_KEY", code: 500 });
  return new Response(
    JSON.stringify({
      error: "Email service not configured",
      code: "MISSING_RESEND_KEY",
      step: "init_resend"
    }),
    { status: 500, headers: responseHeaders }
  );
}

// Validate APP_URL
if (!appUrl || appUrl.trim() === "") {
  log({ fn: "request-verification", ts: new Date().toISOString(), step: "init_config", status: "error", message: "Missing APP_URL", code: 500 });
  return new Response(
    JSON.stringify({
      error: "Application URL not configured",
      code: "MISSING_APP_URL",
      step: "init_config"
    }),
    { status: 500, headers: responseHeaders }
  );
}

// Validate RESEND_FROM_EMAIL - required, no fallback
const fromEmail = rawFromEmail?.trim() || "";
const isValidFromEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
if (!isValidFromEmail) {
  log({ fn: "request-verification", ts: new Date().toISOString(), step: "init_from_email", status: "error", message: "Missing or invalid RESEND_FROM_EMAIL", code: 500 });
  return new Response(
    JSON.stringify({
      error: "Sender email not configured",
      code: "MISSING_FROM_EMAIL",
      step: "init_from_email"
    }),
    { status: 500, headers: responseHeaders }
  );
}
```

#### 2. Update Email Send Error Response (lines 354-369)

**Current code:**
```typescript
if (emailError) {
  const errorDetails = emailError as { message?: string; statusCode?: number };
  log({...});
  return new Response(
    JSON.stringify({ error: "Failed to send verification email" }),
    { status: 500, headers: responseHeaders }
  );
}
```

**Replace with:**
```typescript
if (emailError) {
  const errorDetails = emailError as { message?: string; statusCode?: number; name?: string };
  log({
    fn: "request-verification",
    ts: new Date().toISOString(),
    lead_id: leadId,
    step: "send_email",
    status: "error",
    message: `Resend error: ${errorDetails.message || "Unknown error"}`,
    code: errorDetails.statusCode || 500
  });
  return new Response(
    JSON.stringify({
      error: "Failed to send verification email",
      code: "EMAIL_SEND_FAILED",
      step: "send_email",
      details: {
        provider_status: errorDetails.statusCode,
        provider_error: errorDetails.message || "Unknown error"
      }
    }),
    { status: 500, headers: responseHeaders }
  );
}
```

#### 3. Update All Other Error Responses

Add `code` and `step` fields to remaining error responses:

| Location | Step | Code |
|----------|------|------|
| Lead update failed (line 195-201) | `lead_update` | `LEAD_UPDATE_FAILED` |
| Legacy lead upsert failed (line 228-233) | `lead_upsert` | `LEAD_UPSERT_FAILED` |
| Submission insert failed (line 248-253) | `submission_insert` | `SUBMISSION_FAILED` |
| Plan insert failed (line 269-274) | `plan_insert` | `PLAN_FAILED` |
| Token storage failed (line 300-305) | `token_store` | `TOKEN_STORE_FAILED` |
| Validation failed (line 278-283) | `validation` | `VALIDATION_FAILED` |

---

### Frontend Changes (`PlanPreview.tsx`)

#### Replace Error Handling in handleSubmit (lines 163-196)

**Current code:**
```typescript
if (error) {
  console.error("Edge function error:", error);
  setErrorMessage("Failed to send verification email. Please try again.");
  setSubmissionState("error");
  return;
}

// Check for specific error codes
if (data?.code === "EMAIL_EXISTS") {
  setErrorMessage("...");
  setSubmissionState("error");
  return;
}

if (data?.ok) {
  // success...
} else {
  setErrorMessage(data?.error || "Something went wrong. Please try again.");
  setSubmissionState("error");
}
```

**Replace with robust parsing:**
```typescript
// Define error data type
interface ErrorData {
  code?: string;
  step?: string;
  error?: string;
  details?: { provider_status?: number; provider_error?: string };
}

// Extract structured error from various sources
const extractErrorData = async (error: unknown): Promise<ErrorData | null> => {
  if (!error) return null;
  
  try {
    // Strategy 1: error.context is Response object (FunctionsHttpError)
    if (typeof error === 'object' && 'context' in error) {
      const ctx = (error as { context: unknown }).context;
      if (ctx instanceof Response) {
        return await ctx.json();
      }
      // Strategy 2: context has json method
      if (ctx && typeof ctx === 'object' && 'json' in ctx && typeof (ctx as { json: unknown }).json === 'function') {
        return await (ctx as { json: () => Promise<ErrorData> }).json();
      }
    }
    
    // Strategy 3: error is already an object with code/step
    if (typeof error === 'object' && ('code' in error || 'step' in error)) {
      return error as ErrorData;
    }
    
    // Strategy 4: error has message that might be JSON
    if (typeof error === 'object' && 'message' in error) {
      const msg = (error as { message: string }).message;
      if (msg.startsWith('{')) {
        return JSON.parse(msg);
      }
    }
  } catch {
    // Parsing failed, return null
  }
  
  return null;
};

// In handleSubmit, after the invoke call:
if (error) {
  console.error("Edge function error:", error);
  
  const errorData = await extractErrorData(error);
  
  // Handle specific error codes
  if (errorData?.code === "EMAIL_EXISTS") {
    setErrorMessage(
      "This email is already associated with an existing plan. Please check your inbox for a previous verification link, or use a different email."
    );
    setSubmissionState("error");
    return;
  }
  
  // Show structured error with step info for debugging
  if (errorData?.code && errorData?.step) {
    setErrorMessage(
      `Email failed at: ${errorData.step} (${errorData.code}). Please try again later.`
    );
    setSubmissionState("error");
    return;
  }
  
  // Fallback to generic error
  setErrorMessage("Failed to send verification email. Please try again.");
  setSubmissionState("error");
  return;
}

// Success case - check for ok flag
if (data?.ok) {
  setSubmissionState("success");
  localStorage.removeItem("wizard_data");
  if (data.lead_id) {
    localStorage.setItem("preview_lead_id", data.lead_id);
  }
} else {
  // Unexpected response shape
  setErrorMessage(data?.error || "Something went wrong. Please try again.");
  setSubmissionState("error");
}
```

---

### Expected Error Responses After Fix

| Scenario | HTTP Status | Error Code | Step |
|----------|-------------|------------|------|
| Missing `RESEND_API_KEY` | 500 | `MISSING_RESEND_KEY` | `init_resend` |
| Missing `APP_URL` | 500 | `MISSING_APP_URL` | `init_config` |
| Missing/invalid `RESEND_FROM_EMAIL` | 500 | `MISSING_FROM_EMAIL` | `init_from_email` |
| Email already exists | 409 | `EMAIL_EXISTS` | `email_conflict` |
| Resend API failure | 500 | `EMAIL_SEND_FAILED` | `send_email` |
| Lead update failed | 500 | `LEAD_UPDATE_FAILED` | `lead_update` |
| Token storage failed | 500 | `TOKEN_STORE_FAILED` | `token_store` |

---

### Robust Error Parsing Strategies

The frontend now tries multiple approaches to extract error data:

```text
Strategy 1: error.context is Response → await context.json()
     ↓ (fail)
Strategy 2: error.context has json() method → await context.json()
     ↓ (fail)
Strategy 3: error already has code/step properties → use directly
     ↓ (fail)
Strategy 4: error.message is JSON string → JSON.parse()
     ↓ (fail)
Return null → show generic error
```

This handles:
- Standard `FunctionsHttpError` with Response context
- Alternative context shapes (Deno vs browser differences)
- Direct error objects
- Stringified JSON errors

---

### Acceptance Criteria

1. Missing `RESEND_FROM_EMAIL` secret returns `MISSING_FROM_EMAIL` (no fallback)
2. All error responses include `code` and `step` fields
3. Frontend correctly parses errors regardless of context shape
4. `EMAIL_EXISTS` shows specific message
5. Other errors show step-based debug message
6. Successful flow unchanged

---

### Testing After Implementation

1. **Test missing secret**: Temporarily remove `RESEND_FROM_EMAIL` → should see "Email failed at: init_from_email (MISSING_FROM_EMAIL)"
2. **Test duplicate email**: Submit existing email → should see "already associated" message
3. **Test new email**: Submit fresh email → should receive verification email
4. **Verify logs**: Check edge function logs for structured output with step transitions

