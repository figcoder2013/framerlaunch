

## Fix: Email Verification Duplicate Email Handling

### Problem Summary

When a user submits an email on `/preview` that already exists in the database (for any lead - active or soft-deleted), the `request-verification` edge function fails with a database constraint error:

```
"duplicate key value violates unique constraint \"leads_email_key\""
```

The user sees a generic error message: "Failed to send verification email. Please try again."

---

### Solution: Clean Rejection (Option B)

Before attempting to update the lead with the email, check if the email already exists in another lead record. If it does, return a `409 Conflict` with `EMAIL_EXISTS` code.

---

### Files to Modify

| File | Change |
|------|--------|
| `supabase/functions/request-verification/index.ts` | Add email uniqueness check before update |
| `src/pages/PlanPreview.tsx` | Handle `EMAIL_EXISTS` error code |

---

### Backend Changes (`request-verification/index.ts`)

**Location:** After email normalization (line 154), before updating lead (line 160)

**Add this block:**

```typescript
// Check if email already exists in another lead
const { data: existingLead } = await supabase
  .from("leads")
  .select("id")
  .eq("email", email)
  .neq("id", leadId)
  .maybeSingle();

if (existingLead) {
  log({
    fn: "request-verification",
    ts: new Date().toISOString(),
    lead_id: leadId,
    step: "email_conflict",
    status: "error",
    message: `Email already exists in lead ${existingLead.id}`,
    code: 409
  });
  return new Response(
    JSON.stringify({
      error: "Email already exists",
      code: "EMAIL_EXISTS"
    }),
    { status: 409, headers: responseHeaders }
  );
}
```

This check:
- Queries for any lead with matching email (regardless of deleted_at status)
- Excludes the current lead from the check (`neq("id", leadId)`)
- Uses `maybeSingle()` to avoid errors when no match found
- Returns structured error if conflict exists

---

### Frontend Changes (`PlanPreview.tsx`)

**Location:** In the `handleSubmit` function, after receiving response (around line 171)

**Update error handling to detect EMAIL_EXISTS:**

```typescript
// Check for specific error codes
if (data?.code === "EMAIL_EXISTS") {
  setErrorMessage(
    "This email is already associated with an existing plan. Please check your inbox for a previous verification link, or use a different email."
  );
  setSubmissionState("error");
  return;
}

if (data?.ok) {
  // ... existing success handling
}
```

---

### Flow After Fix

```text
User enters email on /preview
         │
         ▼
request-verification receives email + lead_id
         │
         ▼
Check: Does email exist in another lead?
         │
    ┌────┴────┐
    │         │
   YES        NO
    │         │
    ▼         ▼
Return 409    Update lead with email
EMAIL_EXISTS  Generate token
              Send verification email
              Return success
```

---

### Expected Behavior

| Scenario | Result |
|----------|--------|
| New email not in DB | Normal verification flow |
| Email exists in active lead | 409 + "Email already exists" message |
| Email exists in soft-deleted lead | 409 + "Email already exists" message |
| Same lead re-submitting | Update succeeds (self-match excluded) |

---

### Acceptance Criteria

1. Submitting an already-used email returns `409` with `code: "EMAIL_EXISTS"`
2. No lead data is modified on conflict
3. User sees clear error message explaining the issue
4. Verification flow works for genuinely new emails
5. No lead merging, no email clearing, no cross-lead operations

---

### Testing Plan

After implementation:

1. **Test new email:** Submit a fresh email → should receive verification email
2. **Test duplicate email:** Submit an email that exists → should see conflict message
3. **Test soft-deleted duplicate:** Submit email that belongs to a soft-deleted lead → should see conflict message
4. **Verify no data changes:** On conflict, confirm original lead's email remains NULL

