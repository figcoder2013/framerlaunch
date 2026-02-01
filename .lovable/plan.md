

## FramerLaunch MVP - Database Schema Migration

This plan creates the complete database schema for FramerLaunch with 5 tables, proper relations, indexes, and automatic timestamp triggers.

---

## Database Architecture

```text
+------------------+
|      leads       |  <-- Central entity (email verification, tracking)
+------------------+
         |
         | 1:N
         v
+------------------+     +------------------+
|   submissions    |---->|      plans       |
+------------------+     +------------------+
                                  |
                                  | 1:N
                                  v
                         +------------------+
                         |   refinements    |
                         +------------------+

+------------------+
|     contacts     |  <-- Linked to leads
+------------------+
```

---

## Migration Details

### Extensions
- Enable `pgcrypto` for `gen_random_uuid()` function

### Tables Created

| Table | Purpose | Key Relations |
|-------|---------|---------------|
| leads | Email collection, verification, UTM tracking | Central entity |
| submissions | Wizard form data (JSONB) | FK to leads |
| plans | AI-generated outputs (preview/full/final) | FK to leads, submissions |
| refinements | Chat refinement history | FK to plans |
| contacts | Contact form inquiries | FK to leads |

### Indexes (9 total)
- `leads`: email (unique), stage
- `submissions`: lead_id
- `plans`: lead_id, submission_id
- `refinements`: plan_id
- `contacts`: lead_id

### Triggers
- `update_updated_at_column()` function
- Triggers on `leads` and `plans` tables

---

## RLS Consideration

Since this is an MVP without user authentication (leads are identified by email/verification token, not auth.users), I will **NOT enable RLS** on these tables initially. The data will be accessed via Edge Functions with service role keys for security.

If you later add authenticated users, we can add RLS policies that link leads to auth.users.

---

## Technical Implementation

### SQL Migration Structure

```text
1. Enable pgcrypto extension
2. Create leads table with all tracking fields
3. Create submissions table with JSONB wizard_data
4. Create plans table with output fields
5. Create refinements table for chat history
6. Create contacts table for inquiries
7. Create all indexes
8. Create updated_at trigger function
9. Attach triggers to leads and plans
```

---

## Post-Migration

After applying the migration:
1. TypeScript types in `src/integrations/supabase/types.ts` will auto-regenerate
2. Tables will be accessible via the Supabase client
3. Ready to implement form submission logic

