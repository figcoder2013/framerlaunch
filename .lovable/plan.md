

## Phase 2: Rename FramerTemplates → CustomTools

### Changes (3 total)

1. **Rename file** `src/components/FramerTemplates.tsx` → `src/components/CustomTools.tsx`
   - Component: `FramerTemplates` → `CustomTools`
   - Section ID: `id="framer-templates"` → `id="custom-tools"`
   - Export: `export default CustomTools`
   - All content, styling, layout preserved exactly

2. **`src/pages/Index.tsx`** — update import and JSX tag only:
   - `import CustomTools from "@/components/CustomTools"`
   - `<CustomTools />`

### Not touched
- MultiStepForm — zero changes
- Footer, Navbar, all other components — zero changes
- No spacing, styling, copy, routing, or logic changes
- Section position stays as established in Phase 1

