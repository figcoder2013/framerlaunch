

## Security Hardening: XSS Prevention and Structured Logging

This plan addresses remaining security INFO items by implementing proper HTML escaping, URL encoding, and structured server-side logging.

---

## Issues to Fix

| Issue | Location | Risk |
|-------|----------|------|
| Token not URL-encoded | request-verification line 195 | URL injection |
| appUrl not HTML-escaped | verify-email line 79 | XSS in error page |
| lead.id not validated | verify-email line 165 | Open redirect |
| Unstructured logging | Both functions | Poor observability |

---

## Implementation

### 1. request-verification - URL Encoding for Token

**Current (unsafe):**
```typescript
const verificationLink = `${appUrl}/verify?token=${rawToken}`;
```

**Fixed:**
```typescript
const verificationLink = `${appUrl}/verify?token=${encodeURIComponent(rawToken)}`;
```

Although the token is hex-only (safe characters), applying `encodeURIComponent` is a defense-in-depth measure.

---

### 2. verify-email - HTML Escaping and URL Validation

**Add HTML escape utility:**
```typescript
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
```

**Apply to error page HTML:**
```typescript
// Escape appUrl before inserting into HTML
<a href="${escapeHtml(appUrl)}/preview">Get a new link</a>
```

**Validate lead.id format before redirect:**
```typescript
// Ensure lead.id is a valid UUID before using in redirect
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
if (!uuidRegex.test(lead.id)) {
  return new Response(getErrorPageHtml(appUrl), { status: 400, ... });
}
const redirectUrl = `${appUrl}/plan?lead=${encodeURIComponent(lead.id)}`;
```

---

### 3. Structured Logging Helper

**Add to both functions:**
```typescript
interface LogEntry {
  fn: string;           // Function name
  ts: string;           // ISO timestamp
  lead_id?: string;     // Lead ID (when available)
  step: string;         // Processing step
  status: "info" | "error";
  message: string;      // Sanitized message
  code?: number;        // HTTP status code (errors only)
}

function log(entry: LogEntry): void {
  // Never log sensitive data (tokens, emails, API keys)
  console.log(JSON.stringify(entry));
}
```

**Usage examples:**
```typescript
// Success log
log({
  fn: "request-verification",
  ts: new Date().toISOString(),
  lead_id: leadId,
  step: "email_sent",
  status: "info",
  message: "Verification email dispatched"
});

// Error log
log({
  fn: "verify-email",
  ts: new Date().toISOString(),
  lead_id: lead?.id,
  step: "token_validation",
  status: "error",
  message: "Token expired",
  code: 400
});
```

---

## File Changes Summary

| File | Changes |
|------|---------|
| `supabase/functions/request-verification/index.ts` | Add structured logging, URL-encode token |
| `supabase/functions/verify-email/index.ts` | Add HTML escape utility, validate UUID, structured logging |

---

## Security Checklist After Changes

- Email HTML contains only static copy + encoded verification URL
- No user input (email, name, wizard_data) appears in email HTML
- appUrl is HTML-escaped in error page
- lead.id is validated as UUID before redirect
- Token is URL-encoded in verification link
- All logs use structured format with sanitized data
- No secrets (RESEND_API_KEY, raw tokens) in logs

---

## What Does NOT Change

- Database schema (no migrations needed)
- Existing Zod validation
- CORS headers
- Email template design/copy
- Error messages returned to client

