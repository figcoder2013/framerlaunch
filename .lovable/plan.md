

## Plan: Replace OneSentenceBenefit with ToolsSection

### Files
1. **Create** `src/components/ToolsSection.tsx`
2. **Edit** `src/pages/Index.tsx` — swap import and tag
3. **Delete** `src/components/OneSentenceBenefit.tsx`

### Design

**Section wrapper:**
- `py-20 md:py-32` + `container mx-auto px-4` — identical to HowItWorks and Services
- Background: `bg-[#F6F9FF] dark:bg-[#050117]` — same as HowItWorks, creating a continuous visual band between the two sections

**Header:**
- Centered H2 with existing section title styling (`text-3xl md:text-4xl font-semibold tracking-[-0.02em]`)
- Paragraph: `text-muted-foreground max-w-2xl mx-auto text-center`, `mb-16 md:mb-16` spacing below (matching HowItWorks header gap)

**Card grid:**
- `max-w-6xl mx-auto`, `grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8`
- Cards: `rounded-2xl border border-border/60 bg-card p-8 lg:p-10`
- Hover: `hover:border-primary/15 transition-colors` — minimal

**Logos:** Inline monochrome SVGs, `w-16 h-16`, `currentColor` via `text-foreground/80`, `mb-5` below

**Typography:** Title `text-lg font-semibold`, Description `text-[15px] leading-relaxed text-muted-foreground`

### Steps
1. Create `ToolsSection.tsx` with matching section background/spacing + header + 4 cards (Figma, Framer, Bolt.new, Lovable.dev)
2. Update `Index.tsx` import/tag
3. Delete `OneSentenceBenefit.tsx`

Pure UI change only. Same page position. No functional modifications.

