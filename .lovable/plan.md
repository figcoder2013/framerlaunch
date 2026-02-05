

## Fix: Verification Email Links Using Wrong Lead ID

### Problem

The verification email links are being generated for a different lead than the one shown in the `/preview` URL. This happens because:

1. `handleSubmit` (line 283) uses: `leadIdFromUrl || localStorage.getItem("preview_lead_id")`
2. If `leadIdFromUrl` is missing or the localStorage has a stale value from a previous session, the wrong lead ID gets sent to `request-verification`
3. There's no sync logic on mount to enforce URL lead as the source of truth

### Solution

1. **Hard stop if no URL lead** - The URL `lead` param is the single source of truth
2. **Sync URL lead to localStorage on mount** - Overwrite any stale localStorage value
3. **Clear session data if lead mismatch** - Prevent cross-session contamination
4. **Always use URL lead in API calls** - Never fallback to localStorage for the lead ID

---

### File to Modify

| File | Action |
|------|--------|
| `src/pages/PlanPreview.tsx` | Enforce URL lead as source of truth, sync to localStorage on mount |

---

### Implementation

#### A. Add Session Reset Helper (before component, around line 150)

```typescript
// Clear ALL session-related localStorage keys
const resetSession = () => {
  localStorage.removeItem("preview_lead_id");
  localStorage.removeItem("wizard_data");
  localStorage.removeItem("preview_submission_id");
  localStorage.removeItem("preview_lead_email");
  localStorage.removeItem("preview_email");
  localStorage.removeItem("preview_plan_id");
  localStorage.removeItem("verification_sent_at");
  localStorage.removeItem("last_verify_request_id");
  // Clear any plan_* keys
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("plan_")) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach(key => localStorage.removeItem(key));
};
```

#### B. Add Mount Effect to Sync URL Lead to localStorage (after line 189)

Insert new useEffect to enforce URL lead as source of truth:

```typescript
// CRITICAL: URL lead is source of truth - sync to localStorage on mount
useEffect(() => {
  if (!leadIdFromUrl) {
    // No URL lead - this is an invalid state, but don't clear localStorage yet
    // The UI will show "session expired" error when user tries to submit
    return;
  }
  
  const storedLeadId = localStorage.getItem("preview_lead_id");
  
  // If localStorage has a different lead, reset session and sync
  if (storedLeadId && storedLeadId !== leadIdFromUrl) {
    console.warn(`Lead mismatch: URL=${leadIdFromUrl}, localStorage=${storedLeadId}. Resetting session.`);
    resetSession();
  }
  
  // Always set localStorage to URL lead
  localStorage.setItem("preview_lead_id", leadIdFromUrl);
}, [leadIdFromUrl]);
```

#### C. Update handleSubmit to Use URL Lead Only (lines 282-289)

**Current:**
```typescript
// Get lead_id from URL or localStorage
const leadId = leadIdFromUrl || localStorage.getItem("preview_lead_id");

if (!leadId) {
  setErrorMessage("Session expired. Please complete the wizard again.");
  setSubmissionState("error");
  return;
}
```

**Updated:**
```typescript
// CRITICAL: Use URL lead_id ONLY (never fallback to localStorage for API calls)
if (!leadIdFromUrl) {
  setErrorMessage("Session expired. Please complete the wizard again.");
  setSubmissionState("error");
  return;
}

const leadId = leadIdFromUrl;
```

#### D. Update Preview Polling to Prioritize URL Lead (lines 193-194)

**Current:**
```typescript
// Try to get lead_id from URL first, then from localStorage
const leadId = leadIdFromUrl || localStorage.getItem("preview_lead_id");
```

**Updated:**
```typescript
// CRITICAL: URL lead is source of truth - never use localStorage for polling
const leadId = leadIdFromUrl;
```

Also update the early return to show an appropriate message:

```typescript
if (!leadId) {
  // No URL lead - stop polling
  return;
}
```

---

### Technical Flow After Fix

```text
User lands on /preview?lead=abc123
    │
    ▼
Mount effect runs:
    │
    ├── leadIdFromUrl = "abc123" (from URL)
    │
    ├── storedLeadId = "xyz789" (stale from localStorage)
    │
    ├── Mismatch detected → resetSession() clears all old data
    │
    └── localStorage.setItem("preview_lead_id", "abc123")
    
    │
    ▼
User enters email, clicks "Unlock full plan"
    │
    ▼
handleSubmit:
    │
    ├── Check: leadIdFromUrl exists? 
    │       │
    │       └── No → Show "Session expired" error (HARD STOP)
    │
    ├── Yes → Use leadIdFromUrl directly (NOT localStorage)
    │
    └── invoke("request-verification", { lead_id: leadIdFromUrl, ... })
           │
           ▼
       Verification email contains correct lead ID
```

---

### Key Changes

| Issue | Fix |
|-------|-----|
| Stale localStorage lead used | Sync URL lead to localStorage on mount |
| Lead mismatch not detected | Compare and reset session if different |
| Fallback to localStorage for API | Remove fallback, use URL lead only |
| No hard stop without URL lead | Return error immediately if no URL lead |

---

### Acceptance Tests

| Test | Expected Result |
|------|-----------------|
| Open /preview?lead=abc123 with stale localStorage | Console shows "Lead mismatch", session reset, localStorage synced |
| Submit email on /preview?lead=abc123 | request-verification called with lead_id=abc123 |
| Open /preview without lead param | Preview shows, submit shows "Session expired" |
| Email verification link contains correct lead | Link goes to /plan?lead=abc123&plan=...&token=... |

