
## Fix: Referrer Validation Error

This plan fixes the `referrer: Expected string, received null` validation error by ensuring both frontend and backend handle missing/empty referrer values correctly.

---

## Root Cause

| Layer | Current Behavior | Problem |
|-------|------------------|---------|
| Frontend | `document.referrer \|\| null` | Sends `null` when referrer is empty |
| Edge Function | `z.string().optional()` | Accepts `string \| undefined`, rejects `null` |

---

## Solution

### 1. Frontend Fix (PlanPreview.tsx)

Change line 56 to always send a string:

```typescript
// Before
referrer: document.referrer || null,

// After
referrer: document.referrer || "",
```

This ensures the Edge Function receives either a valid referrer string or an empty string—never `null`.

---

### 2. Backend Hardening (request-verification/index.ts)

Update the Zod schema to also accept `null` and normalize it to `undefined`:

```typescript
// Before (line 49)
referrer: z.string().max(500).optional(),

// After
referrer: z.string().max(500).optional().nullable().transform(val => val ?? undefined),
```

This provides defense-in-depth:
- Accepts `string`, `undefined`, or `null`
- Transforms `null` to `undefined` before further processing
- Maintains compatibility with any other callers that might send `null`

---

## File Changes

| File | Line | Change |
|------|------|--------|
| `src/pages/PlanPreview.tsx` | 56 | `document.referrer \|\| ""` |
| `supabase/functions/request-verification/index.ts` | 49 | Add `.nullable().transform()` |

---

## Expected Behavior After Fix

| Input | Result |
|-------|--------|
| `referrer: "https://google.com"` | Stored as-is |
| `referrer: ""` | Stored as `null` in DB |
| `referrer: null` | Normalized to `undefined`, stored as `null` |
| `referrer: undefined` | Stored as `null` in DB |

The function will return 200 for all valid payloads regardless of referrer value.

---

## No Changes Required

- Database schema (no migrations)
- Other Zod validations
- CORS headers
- Email template
- Error messages
