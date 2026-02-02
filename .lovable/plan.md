

## CORS Fix for `admin-delete-lead` Edge Function

This plan fixes the CORS preflight error by updating headers and the OPTIONS response handler.

---

## Current Issues

| Issue | Current Value | Required Value |
|-------|---------------|----------------|
| `Access-Control-Allow-Methods` | Missing | `GET,POST,PUT,PATCH,DELETE,OPTIONS` |
| `Vary` header | Missing | `Origin` |
| OPTIONS status | 200 (implicit) | 204 |
| OPTIONS body | `"ok"` | `null` |

---

## Changes Required

**File:** `supabase/functions/admin-delete-lead/index.ts`

### 1. Update CORS Headers (lines 4-8)

Replace with the new headers including `Vary` and `Access-Control-Allow-Methods`:

```typescript
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Vary": "Origin",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
};
```

### 2. Fix OPTIONS Response (lines 38-40)

Return 204 with null body:

```typescript
if (req.method === "OPTIONS") {
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}
```

---

## No Changes Required

The following already correctly include CORS headers via `responseHeaders`:
- 200 success response (line 149-152)
- 400 response (line 66-69)
- 401 responses (line 54-57, 85-88)
- 403 response (line 101-104)
- 404 response (line 116-119)
- 500 responses (line 130-133, 156-159)

---

## Summary

| Step | Action |
|------|--------|
| 1 | Update `corsHeaders` to add `Vary` and `Access-Control-Allow-Methods` |
| 2 | Change OPTIONS handler to return 204 with null body |
| 3 | Redeploy `admin-delete-lead` function |

All auth, delete, and business logic remains unchanged.

