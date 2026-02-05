

## Add Visible Debug UI for EMAIL_EXISTS State

### Objective

Add a visible debug panel showing `existingLeadId` and `submissionState` in the EMAIL_EXISTS UI, so we can confirm state is set correctly even on mobile where console access is limited.

---

### File to Modify

| File | Action |
|------|--------|
| `src/pages/PlanPreview.tsx` | Add debug state display, add type="button", add console logs |

---

### Implementation

#### A. Expand Debug Panel to Show State Variables (lines 657-668)

Update the existing debug panel to always show key state values (not just when debugError exists):

```typescript
{/* DEV-only debug panel - always show state info for debugging */}
{import.meta.env.DEV && (
  <div className="mb-4 p-3 bg-muted/50 border border-muted rounded-lg text-xs font-mono text-left">
    <p className="font-semibold text-muted-foreground mb-2">Debug State:</p>
    <div className="space-y-1 text-muted-foreground">
      <p><span className="font-medium">submissionState:</span> {submissionState}</p>
      <p><span className="font-medium">existingLeadId:</span> {existingLeadId || "(null)"}</p>
      <p><span className="font-medium">existingLeadVerified:</span> {String(existingLeadVerified)}</p>
      <p><span className="font-medium">email:</span> {email || "(empty)"}</p>
    </div>
    {debugError && (
      <div className="mt-2 pt-2 border-t border-muted space-y-1 text-muted-foreground">
        <p className="font-semibold">Error Details:</p>
        {debugError.request_id && <p><span className="font-medium">request_id:</span> {debugError.request_id}</p>}
        {debugError.code && <p><span className="font-medium">code:</span> {debugError.code}</p>}
        {debugError.step && <p><span className="font-medium">step:</span> {debugError.step}</p>}
        {debugError.error && <p><span className="font-medium">error:</span> {debugError.error}</p>}
      </div>
    )}
  </div>
)}
```

#### B. Update Button with type="button" and Inline Logging (lines 671-676)

```typescript
<Button 
  type="button"
  onClick={() => {
    console.log("EMAIL_EXISTS CTA clicked");
    handleResendVerification();
  }}
  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
>
  {existingLeadVerified ? "Send access link" : "Resend verification link"}
</Button>
```

#### C. Add type="button" to Secondary Button (lines 677-690)

```typescript
<Button 
  type="button"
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

#### D. Add Console Logging to handleResendVerification (around line 418)

At the start of the function:

```typescript
const handleResendVerification = async () => {
  console.log("handleResendVerification START", { existingLeadId, email });
  
  // Validate that we have an existing lead ID
  if (!existingLeadId) {
    console.log("handleResendVerification ABORT - missing existingLeadId");
    setErrorMessage("Unable to resend: missing lead reference. Please try a different email or refresh the page.");
    setSubmissionState("error");
    return;
  }
  // ... rest
```

Before the invoke call:

```typescript
console.log("Invoking resend-verification", { lead_id: existingLeadId, email: normalizedEmail });

const { data, error } = await supabase.functions.invoke("resend-verification", {
```

---

### Expected Visible Debug Output

When in EMAIL_EXISTS state, the debug panel will show:

```
Debug State:
submissionState: email_exists
existingLeadId: a796...
existingLeadVerified: true
email: user@example.com
```

---

### Verification Steps

| Step | Expected Result |
|------|-----------------|
| 1. Navigate to /preview with a new lead | See email form |
| 2. Enter email that exists on another lead | Shows EMAIL_EXISTS UI with debug panel |
| 3. Verify debug panel shows existingLeadId | Should show the UUID, not "(null)" |
| 4. Click "Send access link" button | Console logs appear + edge function called |
| 5. Check edge function logs | Shows `fn: resend-verification` entry |

