

## Resend Email Verification Implementation

This plan implements a custom token-based email verification system using Resend, with secure server-side token handling and frontend integration.

---

## Architecture Overview

```text
+-------------------+     +---------------------------+     +------------------+
|   /preview page   | --> | POST /request-verification| --> |  Resend Email    |
|  (email input)    |     |    Edge Function          |     |  with token link |
+-------------------+     +---------------------------+     +------------------+
                                    |
                                    v
                          +------------------+
                          |   Database       |
                          |  - leads         |
                          |  - submissions   |
                          |  - plans         |
                          +------------------+

+-------------------+     +---------------------------+     +------------------+
|  Email link click | --> | GET /verify-email         | --> |  /plan?lead=id   |
|  ?token=...       |     |    Edge Function          |     |  (success)       |
+-------------------+     +---------------------------+     +------------------+
                                    |
                                    v (invalid/expired)
                          +------------------+
                          |  Error page with |
                          |  CTA to /preview |
                          +------------------+
```

---

## Implementation Steps

### Step 1: Add Required Secrets

Three secrets need to be configured:

| Secret | Purpose |
|--------|---------|
| `RESEND_API_KEY` | Resend API authentication |
| `APP_URL` | Production base URL for verification links |
| `RESEND_FROM_EMAIL` | Sender email (hello@framerlaunch.com) |

---

### Step 2: Create Edge Function - request-verification

**Location:** `supabase/functions/request-verification/index.ts`

**Endpoint:** POST `/request-verification`

**Request Body:**
```json
{
  "email": "user@example.com",
  "wizard_data": { ... },
  "source": "optional",
  "utm_source": "optional",
  "utm_medium": "optional",
  "utm_campaign": "optional",
  "referrer": "optional"
}
```

**Logic:**
1. Validate input with Zod (email format, wizard_data required)
2. Normalize email: `email.trim().toLowerCase()`
3. Upsert lead by email (create if not exists)
4. Insert submission with wizard_data linked to lead_id
5. Insert plan row linked to lead_id + submission_id (placeholder outputs)
6. Generate cryptographically secure token (32 bytes via crypto.getRandomValues)
7. Hash token with SHA-256 using Web Crypto API
8. Update lead: set hash, expires (now + 24h), stage='verification_sent'
9. Send Resend email with verification link: `{APP_URL}/verify?token={RAW_TOKEN}`
10. Return `{ ok: true, lead_id }`

**Security:**
- Uses service role key for DB operations
- Never exposes raw token in DB (only hash stored)
- Token expires in 24 hours

---

### Step 3: Create Edge Function - verify-email

**Location:** `supabase/functions/verify-email/index.ts`

**Endpoint:** GET `/verify-email?token=...`

**Logic:**
1. Extract token from query params
2. Hash the provided token with SHA-256
3. Query leads where `verification_token_hash = hash` AND `token_expires_at > now()`
4. **If valid:**
   - Update lead: `verified=true`, `verified_at=now()`, `stage='verified'`
   - Clear `verification_token_hash` (optional security measure)
   - Redirect to `/plan?lead={lead_id}`
5. **If invalid/expired:**
   - Return HTML error page with CTA back to `/preview`

---

### Step 4: Update supabase/config.toml

Add function configurations with `verify_jwt = false` (public endpoints):

```toml
[functions.request-verification]
verify_jwt = false

[functions.verify-email]
verify_jwt = false
```

---

### Step 5: Update PlanPreview.tsx - Frontend Integration

**Changes:**
1. Add state for loading, success, and error states
2. Add wizard_data prop or retrieve from context/localStorage
3. On "Unlock full plan" click:
   - Validate email format
   - Call `supabase.functions.invoke('request-verification', { body: {...} })`
   - Show loading state during request
   - On success: show "Check your inbox" confirmation
   - On error: show error message with retry option

**UI States:**
- Default: Email input + "Unlock full plan" button
- Loading: Disabled button with spinner
- Success: Checkmark icon + "Check your inbox for a secure link"
- Error: Error message + retry button

---

### Step 6: Handle wizard_data Flow

The wizard data from MultiStepForm needs to reach PlanPreview:

**Option:** Store wizard_data in localStorage after form submission, retrieve on /preview page

**Flow:**
1. MultiStepForm submits -> stores wizard_data in localStorage -> navigates to /analysis
2. /analysis completes -> navigates to /preview
3. /preview reads wizard_data from localStorage
4. On email submission, wizard_data is sent to backend

---

## File Changes Summary

| File | Action |
|------|--------|
| `supabase/functions/request-verification/index.ts` | Create |
| `supabase/functions/verify-email/index.ts` | Create |
| `supabase/config.toml` | Update (add function configs) |
| `src/pages/PlanPreview.tsx` | Update (add API call, states) |
| `src/components/MultiStepForm.tsx` | Update (store wizard_data) |

---

## Technical Details

### Token Generation (32 bytes)
```typescript
const tokenBytes = new Uint8Array(32);
crypto.getRandomValues(tokenBytes);
const rawToken = Array.from(tokenBytes)
  .map(b => b.toString(16).padStart(2, '0'))
  .join('');
```

### SHA-256 Hashing
```typescript
const encoder = new TextEncoder();
const data = encoder.encode(rawToken);
const hashBuffer = await crypto.subtle.digest('SHA-256', data);
const hashArray = Array.from(new Uint8Array(hashBuffer));
const tokenHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
```

### Email Template
```html
Subject: Your FramerLaunch plan is ready

<h1>Your website plan is ready</h1>
<p>Click the button below to unlock your full personalized website plan.</p>
<a href="{APP_URL}/verify?token={RAW_TOKEN}" 
   style="display:inline-block;padding:12px 24px;background:#000;color:#fff;text-decoration:none;border-radius:6px;">
  View My Plan
</a>
<p>This link expires in 24 hours.</p>
```

---

## Error Handling

| Scenario | Response |
|----------|----------|
| Invalid email format | 400 - "Invalid email format" |
| Missing wizard_data | 400 - "wizard_data is required" |
| Resend API error | 500 - "Failed to send verification email" |
| Invalid/expired token | HTML page with error + CTA to /preview |
| Database error | 500 - "Internal server error" |

---

## Testing Checklist

After implementation:
1. Submit wizard form with test data
2. Enter email on /preview page
3. Check database for lead, submission, and plan records
4. Verify email received with correct link
5. Click verification link
6. Confirm redirect to /plan?lead=xxx
7. Test expired token handling
8. Test invalid token handling

