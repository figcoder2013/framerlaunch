

## Phase 3: Connect Navbar "Case Studies" link to the CaseStudies section

**Current state:**
- Navbar link: `href: "#case-studies"`
- CaseStudies section: `id="blog"`
- Footer link: `href: "#blog"`, label "Blog"

**Safest minimal fix:** Change the section `id` from `"blog"` to `"case-studies"` in `CaseStudies.tsx`. This aligns with the existing Navbar href `#case-studies` — zero Navbar changes needed.

**Footer impact:** Footer currently has `{ label: "Blog", href: "#blog" }`. This must update to `{ label: "Case Studies", href: "#case-studies" }` to remain functional after the id change. This is strictly necessary for anchor consistency.

### Changes

1. **`src/components/CaseStudies.tsx` line 26** — change `id="blog"` → `id="case-studies"`
2. **`src/components/Footer.tsx` line 7** — change `{ label: "Blog", href: "#blog" }` → `{ label: "Case Studies", href: "#case-studies" }`

No other files touched. No changes to MultiStepForm, Navbar, layout, spacing, styling, logic, or functionality.

