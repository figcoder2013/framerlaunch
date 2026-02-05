

## Fix: PlanPreview EMAIL_EXISTS CTA Calling Wrong Function

### Problem

The "Send access link / Resend verification" button in the `email_exists` state is currently calling `handleResendVerification`, but that function only passes `email` to `resend-verification`. The function needs the `existing_lead_id` from the EMAIL_EXISTS response to work correctly.

Additionally, the backend returns `existing_lead_id` in the EMAIL_EXISTS response but the frontend isn't storing it.

### Solution

1. Add `existingLeadId` state to store the existing lead ID from EMAIL_EXISTS response
2. Update the EMAIL_EXISTS handler to store the `existing_lead_id`
3. Update `handleResendVerification` to pass `lead_id`, `email`, `source`, and `referrer`
4. Add validation to ensure `existingLeadId` exists before making the call
5. Clear `existingLeadId` when using a different email
6. Update messaging to say "access link" instead of "verification link"

---

### File to Modify

| File | Action |
|------|--------|
| `src/pages/PlanPreview.tsx` | Add existingLeadId state, update handlers |

---

### Implementation

#### A. Add State for existing_lead_id (line 182-183)

Add new state variable after `existingLeadVerified`:

```typescript
const [existingLeadVerified, setExistingLeadVerified] = useState<boolean>(false);
const [existingLeadId, setExistingLeadId] = useState<string | null>(null);
const [retryAfterSeconds, setRetryAfterSeconds] = useState<number>(0);
```

#### B. Store existing_lead_id When EMAIL_EXISTS Detected (lines 369-379)

Update the EMAIL_EXISTS handler to store the existing lead ID:

```typescript
// Handle EMAIL_EXISTS - show dedicated resend UI instead of error
if (errorData?.code === "EMAIL_EXISTS") {
  // Store existing lead info for resend flow
  if (errorData.details?.existing_lead_id) {
    setExistingLeadId(errorData.details.existing_lead_id);
  }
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

#### C. Update handleResendVerification Function (lines 415-455)

Replace the function to use the stored existing_lead_id and pass all required fields:

```typescript
const handleResendVerification = async () => {
  // Validate that we have an existing lead ID
  if (!existingLeadId) {
    setErrorMessage("Unable to resend: missing lead reference. Please try a different email or refresh the page.");
    setSubmissionState("error");
    return;
  }

  setSubmissionState("loading");
  setErrorMessage("");
  setDebugError(null);

  try {
    const normalizedEmail = email.trim().toLowerCase();
    
    const { data, error } = await supabase.functions.invoke("resend-verification", {
      body: { 
        lead_id: existingLeadId,
        email: normalizedEmail,
        source: "preview_page",
        referrer: document.referrer || "",
      },
    });

    if (error) {
      console.error("Resend error:", error);
      const errorData = await extractErrorData(error);
      
      if (errorData) {
        setDebugError(errorData);
      }

      if (errorData?.code === "RATE_LIMIT_EXCEEDED") {
        setErrorMessage("Too many resend attempts. Please try again in an hour.");
      } else if (errorData?.code === "LEAD_NOT_FOUND") {
        setErrorMessage("No plan found for this email. Please try a different email.");
      } else if (errorData?.code && errorData?.step) {
        setErrorMessage(`Resend failed at: ${errorData.step} (${errorData.code}) — ${errorData.error}`);
      } else {
        setErrorMessage("Failed to resend access link. Please try again.");
      }
      setSubmissionState("error");
      return;
    }

    if (data?.ok) {
      setSubmissionState("success");
    } else {
      setErrorMessage(data?.error || "Something went wrong. Please try again.");
      setSubmissionState("error");
    }
  } catch (err) {
    console.error("Unexpected resend error:", err);
    setErrorMessage("An unexpected error occurred. Please try again.");
    setSubmissionState("error");
  }
};
```

#### D. Update Messaging (lines 625-633)

Change "verification link" to "access link" for clarity:

```typescript
) : (
  <>
    <h3 className="text-lg font-semibold text-form-foreground mb-2">
      We found an existing plan for this email
    </h3>
    <p className="text-sm text-form-muted mb-6">
      This email is linked to an existing website plan. Click below to receive an access link.
    </p>
  </>
)}
```

#### E. Clear existingLeadId When Using Different Email (lines 656-668)

Update the "Use a different email" button handler:

```typescript
<Button 
  variant="ghost"
  onClick={() => {
    setSubmissionState("idle");
    setEmail("");
    setErrorMessage("");
    setDebugError(null);
    setExistingLeadVerified(false);
    setExistingLeadId(null);
  }}
  className="w-full text-form-muted hover:text-form-foreground"
>
  Use a different email
</Button>
```

---

### Critical Verification

The button at line 651 already uses `onClick={handleResendVerification}`:

```typescript
<Button 
  onClick={handleResendVerification}
  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
>
  {existingLeadVerified ? "Send access link" : "Resend verification link"}
</Button>
```

This is correct. The fix is in the `handleResendVerification` function itself.

---

### Flow After Fix

```text
User submits email -> request-verification
    |
    v
409 EMAIL_EXISTS returned with:
    { existing_lead_id: "a796...", existing_verified: true }
    |
    v
Frontend stores existingLeadId = "a796..."
Shows EMAIL_EXISTS UI
    |
    v
User clicks "Send access link"
    |
    v
handleResendVerification called:
    - Validates existingLeadId exists
    - Calls resend-verification with:
        { lead_id: "a796...", email: "user@example.com", source: "preview_page", referrer: "..." }
    |
    v
resend-verification sends email for lead a796...
    |
    v
Success UI shown: "Check your inbox"
```

---

### Key Changes Summary

| Location | Before | After |
|----------|--------|-------|
| State (line 182) | No existingLeadId | Add `existingLeadId` state |
| EMAIL_EXISTS handler (line 370) | Only stores verified status | Also stores `existingLeadId` |
| handleResendVerification body | Only `{ email }` | `{ lead_id, email, source, referrer }` |
| handleResendVerification | No validation | Validates `existingLeadId` exists |
| Error message | "Failed to resend verification email" | "Failed to resend access link" |
| Messaging (line 631) | "verification link" | "access link" |
| "Use different email" (line 663) | Doesn't clear lead ID | Clears `existingLeadId` |

---

### Acceptance Tests

| Test | Expected Result |
|------|-----------------|
| Submit email that exists on another lead | Shows EMAIL_EXISTS UI |
| Click "Send access link" | Calls `resend-verification` (NOT `request-verification`) |
| Check edge function logs | Shows `fn: resend-verification` logs, no `request-verification` logs |
| Missing existingLeadId edge case | Shows error message, doesn't call API |
| Success after resend | Shows "Check your inbox" success state |
| Click "Use a different email" | Resets all state including existingLeadId |

