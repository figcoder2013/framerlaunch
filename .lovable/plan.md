

## Mini-Fix: Remove deleted_at Filter from Existing Lead Lookup

### Problem

In the upcoming unique constraint handling code, the existing lead lookup uses `.is("deleted_at", null)` which could cause errors if the column doesn't exist or changes in the future.

### Solution

Remove the `.is("deleted_at", null)` filter from the existing lead lookup query to make it more robust.

---

### File to Modify

| File | Action |
|------|--------|
| `supabase/functions/request-verification/index.ts` | Remove deleted_at filter in unique violation handler |

---

### Implementation

When implementing the unique constraint handler (lines 323-331), the lookup query should be:

**Instead of:**
```typescript
const { data: existingLead, error: lookupError } = await supabase
  .from("leads")
  .select("id, verified, verified_at, deleted_at")
  .eq("email", normalizedEmail)
  .is("deleted_at", null)  // REMOVE THIS
  .maybeSingle();
```

**Use:**
```typescript
const { data: existingLead, error: lookupError } = await supabase
  .from("leads")
  .select("id, verified, verified_at")
  .eq("email", normalizedEmail)
  .maybeSingle();
```

---

### Full Updated Code Block (lines 323-331)

Replace the current error handling with:

```typescript
if (updateLeadError) {
  // Check if this is a unique constraint violation (email already exists)
  const isUniqueViolation = updateLeadError.message?.includes("duplicate key value") || 
                            updateLeadError.code === "23505";
  
  if (isUniqueViolation) {
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "email_unique_violation", status: "info", message: "Email already exists on another lead, looking up existing lead" });
    
    // Lookup existing lead by email (no deleted_at filter for robustness)
    const { data: existingLead, error: lookupError } = await supabase
      .from("leads")
      .select("id, verified, verified_at")
      .eq("email", normalizedEmail)
      .maybeSingle();
    
    if (lookupError || !existingLead) {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "existing_lead_lookup", status: "error", message: `Lookup failed: ${lookupError?.message || "No existing lead found"}`, code: 500 });
      return jsonError(
        request_id,
        500,
        { code: "LEAD_LOOKUP_FAILED", step: "existing_lead_lookup", error: "Failed to find existing lead" },
        responseHeaders
      );
    }
    
    const isVerified = existingLead.verified === true || existingLead.verified_at !== null;
    
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "email_exists", status: "info", message: `Email exists on lead ${existingLead.id}, verified: ${isVerified}`, code: 409 });
    
    return jsonError(
      request_id,
      409,
      { 
        code: "EMAIL_EXISTS", 
        step: "email_unique_check", 
        error: "This email is already associated with another plan",
        details: {
          existing_lead_id: existingLead.id,
          existing_verified: isVerified,
        }
      },
      responseHeaders
    );
  }
  
  // Non-unique-constraint error - return generic failure
  log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "lead_update", status: "error", message: `Lead update failed: ${updateLeadError.message}`, code: 500 });
  return jsonError(
    request_id,
    500,
    { code: "LEAD_UPDATE_FAILED", step: "lead_update", error: "Failed to update lead record" },
    responseHeaders
  );
}
```

---

### Key Change

| Location | Before | After |
|----------|--------|-------|
| Existing lead lookup | `.is("deleted_at", null)` | No filter |
| Select fields | `id, verified, verified_at, deleted_at` | `id, verified, verified_at` |

This makes the query simpler and avoids potential issues if the column schema changes.

