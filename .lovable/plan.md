

## Email Sending Improvements

This plan hardens the email sending logic in `request-verification` to ensure robust handling of the `RESEND_FROM_EMAIL` and `APP_URL` environment variables, with improved error logging.

---

## Current Issues

| Issue | Location | Problem |
|-------|----------|---------|
| No trimming of RESEND_FROM_EMAIL | Line 108 | Whitespace/newlines could break email sending |
| No fallback for invalid from email | Line 240 | Function fails if env var is malformed |
| APP_URL not logged | Line 210 | Hard to debug verification link issues |
| Generic Resend error logging | Line 247 | Missing status code and detailed message |

---

## Implementation

### 1. Sanitize and Validate From Email (Lines 108-116)

```typescript
// Current
const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");

if (!resendApiKey || !appUrl || !fromEmail) { ... }

// Updated
const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");
const fromEmail = rawFromEmail?.trim() || "hello@framerlaunch.com";

// Validate from email format (basic check)
const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
const sanitizedFromEmail = isValidEmail ? fromEmail : "hello@framerlaunch.com";

if (!resendApiKey || !appUrl) {
  log({ fn: "request-verification", ts: new Date().toISOString(), step: "config", status: "error", message: "Missing required environment variables", code: 500 });
  return new Response(...);
}
```

### 2. Log APP_URL When Generating Verification Link (Line 210)

```typescript
// Current
const verificationLink = `${appUrl}/verify?token=${encodeURIComponent(rawToken)}`;

// Updated
const verificationLink = `${appUrl.trim()}/verify?token=${encodeURIComponent(rawToken)}`;

log({
  fn: "request-verification",
  ts: new Date().toISOString(),
  lead_id: leadId,
  step: "link_generated",
  status: "info",
  message: `Verification link built with APP_URL: ${appUrl.trim()}`
});
```

### 3. Use Sanitized From Email in Resend Call (Line 240)

```typescript
// Current
from: `FramerLaunch <${fromEmail}>`,

// Updated
from: `FramerLaunch <${sanitizedFromEmail}>`,
```

### 4. Enhanced Resend Error Logging (Lines 246-252)

```typescript
// Current
if (emailError) {
  log({ fn: "request-verification", ts: new Date().toISOString(), lead_id: leadId, step: "email_send", status: "error", message: "Email delivery failed", code: 500 });
  ...
}

// Updated
if (emailError) {
  log({
    fn: "request-verification",
    ts: new Date().toISOString(),
    lead_id: leadId,
    step: "email_send",
    status: "error",
    message: `Resend error: ${emailError.message || "Unknown error"}`,
    code: emailError.statusCode || 500
  });
  // Keep client error generic
  return new Response(
    JSON.stringify({ error: "Failed to send verification email" }),
    { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
```

---

## File Changes Summary

| File | Lines | Changes |
|------|-------|---------|
| `supabase/functions/request-verification/index.ts` | 105-118 | Trim and validate RESEND_FROM_EMAIL with fallback |
| `supabase/functions/request-verification/index.ts` | 209-211 | Trim APP_URL, add log entry for verification link |
| `supabase/functions/request-verification/index.ts` | 239-252 | Use sanitized email, log detailed Resend errors |

---

## Expected Behavior After Changes

| Scenario | Result |
|----------|--------|
| RESEND_FROM_EMAIL has trailing newline | Trimmed, email sends successfully |
| RESEND_FROM_EMAIL is empty/missing | Falls back to `hello@framerlaunch.com` |
| RESEND_FROM_EMAIL is malformed | Falls back to `hello@framerlaunch.com` |
| APP_URL is `https://framerlaunch.lovable.app` | Logged in structured format, no localhost |
| Resend returns error | Status + message logged, client gets generic error |

---

## Security Considerations

- APP_URL value is logged (not a secret, just the domain)
- Resend error details logged server-side only
- Client receives generic error messages
- No secrets (API keys, tokens) in logs

