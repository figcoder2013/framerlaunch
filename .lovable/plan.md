

## Revised Safe Testing Reset - Production-Safe Version

### Current Database State

| Category | Count | Status |
|----------|-------|--------|
| Active Production Leads | 1 | Protected (`deleted_at IS NULL`) |
| Soft-Deleted Test Leads | 2 | Will be reset (match safe criteria) |
| Plans to Reset | 4 | All belong to soft-deleted test leads |

---

### Safety Verification

| Lead ID | Email | Deleted At | Plans | Action |
|---------|-------|------------|-------|--------|
| `a796960c-...` | `zeljko.kolektiv@gmail.com` | NULL | 1 | PROTECTED |
| `b7bbf764-...` | NULL | 2026-02-05 | 3 | RESET |
| `11111111-...` | NULL | 2026-02-03 | 1 | RESET |

---

### Approved Reset Operation

Single SQL statement with strict criteria:

```sql
UPDATE plans
SET
  preview_output = NULL,
  full_output = NULL,
  updated_at = NOW()
WHERE lead_id IN (
  SELECT id
  FROM leads
  WHERE deleted_at IS NOT NULL
    AND (email IS NULL OR email LIKE '%@placeholder.local')
);
```

**Expected Result:** 4 rows affected

---

### Post-Reset Verification

After execution, run this query to confirm no active leads were affected:

```sql
SELECT COUNT(*)
FROM plans p
JOIN leads l ON l.id = p.lead_id
WHERE l.deleted_at IS NULL
  AND (p.preview_output IS NULL OR p.full_output IS NULL);
```

**Expected Result:** 0 rows (production lead unchanged)

---

### Scope Guarantees

| Requirement | Status |
|-------------|--------|
| Only soft-deleted leads affected | Enforced via `deleted_at IS NOT NULL` |
| No active/in-progress leads touched | Verified - only 1 active lead, has real email |
| No verified users impacted | Verified - production lead protected |
| No hard deletes | Only UPDATE operations |
| Audit logging | Skipped (as instructed) |

---

### Deliverables

After execution, I will provide:

1. Executed SQL statement
2. Number of affected rows
3. Verification query result (must be 0)
4. Confirmation that production lead is unchanged

---

### Technical Notes

- This reset clears cached AI outputs only for soft-deleted test leads
- When/if these leads are ever restored, they will regenerate content using the new Secrets-based prompts
- The production lead with verified email remains completely untouched

