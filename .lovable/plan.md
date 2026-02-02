

## Phase 6 Plan Refinements (Final)

Updated implementation details based on your feedback.

---

## 1. Checkbox Indeterminate State (Simplified)

Use a single `checked` prop with clean ternary:

```typescript
// Calculate checkbox state
const allSelected = leads.length > 0 && selectedLeads.size === leads.length;
const someSelected = selectedLeads.size > 0 && selectedLeads.size < leads.length;

// In table header - clean single prop
<Checkbox
  checked={allSelected ? true : someSelected ? "indeterminate" : false}
  onCheckedChange={(checked) => {
    if (checked) {
      setSelectedLeads(new Set(leads.map(l => l.id)));
    } else {
      setSelectedLeads(new Set());
    }
  }}
/>
```

---

## 2. Bulk Delete Toast (Simplified)

Remove "from current page" suffix:

```typescript
// Before
toast({
  title: "Bulk delete complete",
  description: `Deleted ${successCount} leads${failedCount > 0 ? `, ${failedCount} failed` : ""} from current page`,
});

// After
toast({
  title: "Bulk delete complete",
  description: `Deleted ${successCount} leads${failedCount > 0 ? `, ${failedCount} failed` : ""}`,
});
```

---

## Summary of All Phase 6 Refinements

| Item | Final Implementation |
|------|---------------------|
| CSV button label | `Export CSV (this page)` |
| CSV toast | `Exported X leads from current page` |
| Select all checkbox | `checked={allSelected ? true : someSelected ? "indeterminate" : false}` |
| Bulk delete auth error | Check 401/403 → toast + signOut + redirect `/admin` |
| Bulk delete toast | `Deleted X leads` or `Deleted X leads, Y failed` |

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/pages/AdminDashboard.tsx` | All refinements above |

