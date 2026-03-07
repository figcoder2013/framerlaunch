

## Phase 2: Rename BlogSection → CaseStudies

### Changes

1. **Rename file** `src/components/BlogSection.tsx` → `src/components/CaseStudies.tsx`
   - Component: `BlogSection` → `CaseStudies`
   - Internal array: `blogPosts` → `caseStudies`
   - Heading only: "Latest from the Blog" → "Case Studies"
   - Keep `id="blog"` unchanged
   - Keep subtitle, button label, layout, spacing, styling all unchanged

2. **Edit** `src/pages/Index.tsx`
   - Import: `BlogSection` → `CaseStudies` from `"@/components/CaseStudies"`
   - JSX: `<BlogSection />` → `<CaseStudies />`

### Not touched
- `Footer.tsx`, `Navbar.tsx`, `MultiStepForm.tsx`, all other files — zero changes

