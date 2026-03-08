

## Phase 1: Reorder ContactSection and FramerTemplates

### Current order in `src/pages/Index.tsx` (lines 30-35):
```
<FramerTemplates />
<ContactSection />
<Footer />
```

### Required change:
Swap the two lines so ContactSection appears before FramerTemplates:
```
<ContactSection />
<FramerTemplates />
<Footer />
```

### Files changed:
1. **`src/pages/Index.tsx`** — swap `<FramerTemplates />` and `<ContactSection />` lines only

No other files touched. No changes to imports, IDs, styling, spacing, logic, or functionality.

