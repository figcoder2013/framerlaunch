

## Phase 1: Reorder BlogSection and Services

**Current order (lines 30–31):**
```
<Services />
<BlogSection />
```

**New order:**
```
<BlogSection />
<Services />
```

**Change:** Swap lines 30 and 31 in `src/pages/Index.tsx`. No other file is touched. No imports, IDs, names, styling, or logic changes.

