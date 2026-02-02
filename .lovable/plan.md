

## Fix verify-email Second-Click Behavior

This plan updates the `verify-email` Edge Function to always redirect to the frontend on failure cases, instead of returning raw HTML. This ensures a clean UX when users click an expired or already-used verification link.

---

## Current Problem

| Scenario | Current Behavior | Expected Behavior |
|----------|-----------------|-------------------|
| First click (valid token) | ✅ Redirect to `/plan?lead=...` | ✅ No change |
| Second click (token cleared) | ❌ Returns raw HTML error page | Redirect to `/preview?verify=invalid` |
| Expired token | ❌ Returns raw HTML error page | Redirect to `/preview?verify=expired` |
| Invalid token format | ❌ Returns raw HTML error page | Redirect to `/preview?verify=invalid` |
| Missing FRONTEND_URL | ❌ Returns raw HTML error page | Redirect to `/preview?verify=invalid` (if possible) |

---

## Implementation

### 1. Update verify-email Edge Function

**File:** `supabase/functions/verify-email/index.ts`

**Changes:**
- Remove `getErrorPageHtml()` function (no longer needed)
- Remove `escapeHtml()` function (no longer needed)
- Create a helper function `errorRedirect()` that returns 302 with proper headers
- Update ALL failure paths to use `errorRedirect()` instead of HTML responses
- Add `Cache-Control: no-store` header to all redirects
- Use `verify=expired` for token expiry, `verify=invalid` for all other failures

**Updated code structure:**

```typescript
// Helper for error redirects
function errorRedirect(frontendUrl: string, reason: "invalid" | "expired"): Response {
  const redirectUrl = `${frontendUrl}/preview?verify=${reason}`;
  return new Response(null, {
    status: 302,
    headers: {
      Location: redirectUrl,
      "Cache-Control": "no-store",
    },
  });
}
```

**Failure path mappings:**

| Line | Current Failure | Redirect Target |
|------|-----------------|-----------------|
| 131-180 | Missing FRONTEND_URL | `/preview?verify=invalid` (using hardcoded fallback URL) |
| 188-194 | Invalid token format | `/preview?verify=invalid` |
| 211-217 | Lead not found (token already used) | `/preview?verify=invalid` |
| 223-229 | Token expired | `/preview?verify=expired` |
| 242-248 | Update failed | `/preview?verify=invalid` |
| 251-257 | Invalid UUID | `/preview?verify=invalid` |
| 271-276 | Unhandled error | `/preview?verify=invalid` |

**Success path (no change):**
- Line 264-269: Still redirects to `${frontendUrl}/plan?lead=${lead.id}`
- Add `Cache-Control: no-store` header to success redirect too

---

### 2. Update PlanPreview.tsx to Handle verify Query Param

**File:** `src/pages/PlanPreview.tsx`

Add logic to read the `verify` query parameter and show an appropriate message when users are redirected from a failed verification:

```typescript
// Inside component, after state declarations
const [searchParams] = useSearchParams();
const verifyError = searchParams.get("verify");

// In useEffect, check for verify param
useEffect(() => {
  if (verifyError === "invalid") {
    setErrorMessage("Your verification link is invalid or has already been used. Please request a new one.");
    setSubmissionState("error");
  } else if (verifyError === "expired") {
    setErrorMessage("Your verification link has expired. Please request a new one.");
    setSubmissionState("error");
  }
}, [verifyError]);
```

---

## File Changes Summary

| File | Change Type | Description |
|------|-------------|-------------|
| `supabase/functions/verify-email/index.ts` | Update | Replace all HTML error responses with 302 redirects |
| `src/pages/PlanPreview.tsx` | Update | Handle `verify` query parameter to show error messages |

---

## Expected Behavior After Change

| Scenario | Result |
|----------|--------|
| First click (valid) | Redirect to `/plan?lead=...` ✅ |
| Second click (token used) | Redirect to `/preview?verify=invalid`, shows "link invalid or already used" message |
| Expired token | Redirect to `/preview?verify=expired`, shows "link has expired" message |
| Invalid token format | Redirect to `/preview?verify=invalid` |
| Server error | Redirect to `/preview?verify=invalid` |

---

## No Changes Required

- Database schema (unchanged)
- Token generation logic in `request-verification` (unchanged)
- Success redirect behavior (unchanged, just adding Cache-Control header)
- FRONTEND_URL/APP_URL resolution logic (unchanged)

