

## Revised Plan: Fix VERIFIED/UNVERIFIED Existing Email Flow

### Overview

After analysis, I identified that the `/plan` page is token-gated and requires a `plan_access_token` that's minted during email verification. For existing leads (both verified and unverified), the correct approach is to always offer "Resend verification link" since:

1. **Verified leads** still need a fresh `plan_access_token` to access their plan (the original token from their first verification is not stored for later retrieval)
2. The `verify-email` flow already handles both cases correctly - it mints a fresh plan access token and redirects to `/plan?lead=...&token=...`

The key changes are:
- **Backend**: Return `existing_lead_id`, `existing_verified`, `existing_deleted` inside `details` (not top-level) using `jsonError()`
- **Frontend**: Show different messaging based on verified status, but keep "Resend verification link" as primary CTA for both

---

### Files to Modify

| File | Action |
|------|--------|
| `supabase/functions/request-verification/index.ts` | **Modify** - Add verification metadata to EMAIL_EXISTS `details` |
| `src/pages/PlanPreview.tsx` | **Modify** - Add verified-specific messaging while keeping resend as primary CTA |

---

### 1. Backend: Update `request-verification` EMAIL_EXISTS Response

#### Current Issue
The EMAIL_EXISTS response doesn't include verification status, and if we add fields they should be in `details` to maintain the standard response shape.

#### Updated Query (around line 304)

```typescript
// Check if email already exists in another lead
const { data: existingLead } = await supabase
  .from("leads")
  .select("id, verified, verified_at, deleted_at")
  .eq("email", email)
  .neq("id", leadId)
  .maybeSingle();
```

#### Updated Response Using jsonError() with details

```typescript
if (existingLead) {
  const isVerified = existingLead.verified === true || existingLead.verified_at !== null;
  const isDeleted = existingLead.deleted_at !== null;
  
  log({ 
    fn: "request-verification", 
    ts: new Date().toISOString(), 
    request_id, 
    lead_id: leadId, 
    normalized_email: normalizedEmail, 
    step: "email_conflict", 
    status: "error", 
    message: `Email exists in lead ${existingLead.id}, verified: ${isVerified}, deleted: ${isDeleted}`, 
    code: 409 
  });
  
  return jsonError(
    request_id,
    409,
    { 
      code: "EMAIL_EXISTS", 
      step: "email_conflict", 
      error: "This email is already associated with another plan",
      details: {
        existing_lead_id: existingLead.id,
        existing_verified: isVerified,
        existing_deleted: isDeleted,
      }
    },
    responseHeaders
  );
}
```

This keeps the response shape consistent with all other error responses.

---

### 2. Frontend: Update PlanPreview.tsx for Verified/Unverified Messaging

#### Extended ErrorData Interface

```typescript
interface ErrorData {
  ok?: boolean;
  request_id?: string;
  code?: string;
  step?: string;
  error?: string;
  details?: { 
    provider_status?: number; 
    provider_error?: string;
    existing_lead_id?: string;      // NEW
    existing_verified?: boolean;    // NEW
    existing_deleted?: boolean;     // NEW
    retry_after?: number;
  };
}
```

#### New State for Tracking Verified Status

```typescript
const [existingLeadVerified, setExistingLeadVerified] = useState<boolean>(false);
```

#### Updated handleSubmit Error Handling

When `EMAIL_EXISTS` is received, extract the verification status from `details`:

```typescript
if (errorData?.code === "EMAIL_EXISTS") {
  // Track verification status for messaging
  if (errorData.details?.existing_verified === true) {
    setExistingLeadVerified(true);
  } else {
    setExistingLeadVerified(false);
  }
  setSubmissionState("email_exists");
  return;
}
```

#### Updated email_exists UI with Conditional Messaging

Both verified and unverified leads get "Resend verification link" as primary CTA, but the messaging differs:

```tsx
{submissionState === "email_exists" && (
  <div className="text-center py-4">
    <div className="w-12 h-12 bg-warning/20 rounded-full flex items-center justify-center mx-auto mb-4">
      <Mail className="w-6 h-6 text-warning" />
    </div>
    
    {existingLeadVerified ? (
      <>
        <h3 className="text-lg font-semibold text-form-foreground mb-2">
          This email already has a plan
        </h3>
        <p className="text-sm text-form-muted mb-6">
          We'll send you a link to access your existing website plan.
        </p>
      </>
    ) : (
      <>
        <h3 className="text-lg font-semibold text-form-foreground mb-2">
          We found an existing plan for this email
        </h3>
        <p className="text-sm text-form-muted mb-6">
          A verification link was previously sent. Would you like us to send a new one?
        </p>
      </>
    )}
    
    {/* Same buttons for both cases */}
    <div className="space-y-3">
      <Button 
        onClick={handleResendVerification}
        className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
      >
        {existingLeadVerified ? "Send access link" : "Resend verification link"}
      </Button>
      <Button 
        variant="ghost"
        onClick={() => {
          setSubmissionState("idle");
          setEmail("");
          setErrorMessage("");
          setDebugError(null);
          setExistingLeadVerified(false);
        }}
        className="w-full text-form-muted hover:text-form-foreground"
      >
        Use a different email
      </Button>
    </div>
  </div>
)}
```

---

### Technical Flow Diagram

```text
User enters existing email
         |
         v
request-verification returns 409 EMAIL_EXISTS
with details: { existing_lead_id, existing_verified, existing_deleted }
         |
         v
Frontend shows email_exists UI
         |
    +----+----+
    |         |
Verified   Unverified
    |         |
    v         v
"This email already has a plan"   "We found an existing plan"
"We'll send access link"          "Would you like a new one?"
    |         |
    +----+----+
         |
         v
User clicks "Send access link" / "Resend verification link"
         |
         v
resend-verification → sends email with verify-email link
         |
         v
User clicks email link
         |
         v
verify-email:
  - Marks verified=true (idempotent)
  - Mints fresh plan_access_token
  - Redirects to /plan?lead=...&token=...
         |
         v
User sees their plan (token-gated access satisfied)
```

---

### Acceptance Criteria

| Requirement | Implementation |
|-------------|----------------|
| Response shape consistent | Using `jsonError()` with `existing_lead_id`/`existing_verified`/`existing_deleted` in `details` |
| No direct `/plan` navigation without token | Always use resend → email → verify-email flow which mints fresh token |
| Different messaging for verified | Verified: "This email already has a plan" / Unverified: "We found an existing plan" |
| Primary CTA always resend | Both cases use "Resend/Send access link" button |
| No AI calls | Neither flow triggers AI generation |

---

### Testing After Implementation

1. **Unverified email**: Submit email of unverified lead → shows "We found an existing plan" with "Resend verification link"
2. **Verified email**: Submit email of verified lead → shows "This email already has a plan" with "Send access link"
3. **Resend flow**: Click resend → receive email → click link → redirected to `/plan` with valid token
4. **Response shape**: Verify EMAIL_EXISTS response has `existing_lead_id`/`existing_verified` inside `details` object
5. **Parse verification**: Frontend correctly extracts `details.existing_verified` from error response

