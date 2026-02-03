
## BUGFIX: Remove Placeholder Email + Make leads.email Nullable

### Root Cause
The `leads.email` column has a `NOT NULL` constraint, which forced the `generate-preview` edge function to insert placeholder emails like `pending-{uuid}@placeholder.local` to satisfy the database constraint.

### Current State (Verified)
- `leads.email` column: `is_nullable: NO`
- Two leads with placeholder emails exist in database
- Preview content IS being generated correctly (2475 chars for lead `b7bbf764-...`)
- Admin Dashboard navigation code is correct (uses `lead.id` UUID)

---

### Implementation Tasks

#### 1. Database Migration: Make leads.email Nullable

Create migration to drop the NOT NULL constraint:

```sql
-- Remove NOT NULL constraint from leads.email
-- This allows leads to be created during wizard CTA before email submission
ALTER TABLE leads ALTER COLUMN email DROP NOT NULL;

-- Clean up existing placeholder emails
UPDATE leads 
SET email = NULL 
WHERE email LIKE 'pending-%@placeholder.local';
```

---

#### 2. Update generate-preview Edge Function

**File:** `supabase/functions/generate-preview/index.ts`

**Change at line 188:**

Current code:
```typescript
email: `pending-${leadId}@placeholder.local`, // Placeholder email since email column is NOT NULL
```

Fixed code:
```typescript
email: null, // Email will be set when user submits it on /preview page
```

---

#### 3. Optional: Soft-Delete Test Lead

After the above changes are applied, optionally clean up the known test lead:

```sql
UPDATE leads 
SET deleted_at = NOW(), 
    delete_reason = 'Test data cleanup'
WHERE id = '11111111-1111-1111-1111-111111111111'
  AND deleted_at IS NULL;
```

---

### Verification Checklist

After deployment, verify:

| Check | Expected Result |
|-------|-----------------|
| New wizard submission | Lead created with `email IS NULL` |
| Database query | No rows with `email LIKE 'pending-%@placeholder.local'` |
| Preview page (`/preview?lead=...`) | Shows real AI-generated content |
| Email submit on /preview | Updates `leads.email` from NULL to submitted email |
| Admin Dashboard | Opens lead detail by UUID without errors |

---

### Files Modified

| File | Change |
|------|--------|
| Database Migration (new) | `ALTER TABLE leads ALTER COLUMN email DROP NOT NULL` + cleanup query |
| `supabase/functions/generate-preview/index.ts` | Line 188: Change placeholder to `null` |

---

### Technical Note

The preview content for lead `b7bbf764-015d-449d-b35f-7834245d9a89` already exists and is 2475 characters (a complete Kolektiv doo website plan). After this fix, the `/preview` page should display it correctly since the `get-preview` endpoint and polling logic are already working properly.
