

## Fix: request-verification Email Conflict Removal

### Problem

The `request-verification` edge function blocks the current lead if the email exists on another lead (returning `409 EMAIL_EXISTS`). Additionally, raw `email` is used instead of `normalizedEmail` in database operations.

### Solution

1. Remove the EMAIL_EXISTS check entirely
2. Use `normalizedEmail` consistently in all database operations
3. Always generate verification for the provided `lead_id`

---

### File to Modify

| File | Action |
|------|--------|
| `supabase/functions/request-verification/index.ts` | Remove EMAIL_EXISTS check, use normalizedEmail |

---

### Implementation

#### A. Replace Email Conflict Check Block (lines 308-357)

**Remove lines 308-337** (the email conflict check) and **fix line 344** to use `normalizedEmail`:

```typescript
      // NOTE: Intentionally NOT checking for email conflicts.
      // Each lead owns its own email. Same email can exist on multiple leads.
      // Verification is always generated for the provided lead_id.
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "email_conflict_check", status: "info", message: "Skipping email conflict check - lead owns its email" });

      // Update existing lead with email (use normalizedEmail for consistency)
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "update_email", status: "info", message: "Updating lead with email" });
      const { error: updateLeadError } = await supabase
        .from("leads")
        .update({
          email: normalizedEmail,
          updated_at: new Date().toISOString(),
        })
        .eq("id", leadId);

      if (updateLeadError) {
        log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "lead_update", status: "error", message: `Lead update failed: ${updateLeadError.message}`, code: 500 });
        return jsonError(
          request_id,
          500,
          { code: "LEAD_UPDATE_FAILED", step: "lead_update", error: "Failed to update lead record" },
          responseHeaders
        );
      }
```

#### B. Fix Legacy Flow (line 372)

Change `email` to `normalizedEmail`:

```typescript
        .upsert(
          {
            email: normalizedEmail,
            source: body.source || null,
            utm_source: body.utm_source || null,
            utm_medium: body.utm_medium || null,
            utm_campaign: body.utm_campaign || null,
            referrer: body.referrer || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "email" }
        )
```

---

### Verification

Resend send already uses `normalizedEmail` correctly at line 586:
```typescript
to: [normalizedEmail],
```

---

### Key Changes Summary

| Location | Issue | Fix |
|----------|-------|-----|
| Lines 308-337 | EMAIL_EXISTS blocks current lead | Remove entire block |
| Line 344 | Uses raw `email` | Change to `normalizedEmail` |
| Line 372 | Uses raw `email` | Change to `normalizedEmail` |
| Line 586 | Resend `to` field | Already correct (`normalizedEmail`) |

---

### Acceptance Tests

| Test | Expected Result |
|------|-----------------|
| Submit email that exists on old lead | Verification sent for current lead, not blocked |
| Verification link in email | Opens /plan with current lead_id |
| Email stored in leads table | Trimmed and lowercased |
| Full flow test | Complete wizard, submit email, click verification link, see plan |

