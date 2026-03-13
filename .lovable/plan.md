

## Refined Plan: Creator Page (`/creator`)

### Refinements Applied to Original Plan

**1. CTA Linking**
Both "Get in touch" CTAs (Hero + Next Step) will use React Router `Link` to `/#contact` instead of any in-page scroll. No `id="creator-next-step"` scroll target needed.

**2. Focus Blocks & Business Model Logic Blocks — Editorial, Not Cards**
- No `--wiz-surface-2` background fills, no box shadows, no visible borders on these blocks
- Separation via subtle top-border using `--wiz-divider` (a thin 1px line) or generous whitespace alone
- Text-driven: title in `font-semibold`, body in `--wiz-muted` color, no padding that creates a "card" feel
- Think editorial column items, not boxed tiles

**3. Section Spacing — Proportional, Not Uniform**
- **Hero**: `py-24 md:py-36` — strongest vertical presence
- **Business Model**: `py-20 md:py-32` — second strongest
- **Focus**: `py-16 md:py-24` — mid-weight, content-dense
- **Perspective & FigCoder**: `py-14 md:py-20` — compact editorial sections, intentionally lighter
- **Next Step**: `py-16 md:py-24` — closing weight

### Everything Else Unchanged

All files to create/modify, routing, component structure, design tokens, image placeholders, and scope restrictions remain exactly as in the approved plan. Only the three refinements above are applied during implementation.

