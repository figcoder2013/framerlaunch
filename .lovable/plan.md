

## Plan: Create WeddiSnap Case Study Page

### Changes (2 files)

**1. New file: `src/pages/WeddiSnapPage.tsx`**
- Full case study page with 7 sections matching the spec exactly
- Uses `Navbar`, `HeroBackground`, `Footer` following `AllCaseStudies.tsx` pattern
- Hero (360px min-height): back link, kicker, H1, subtext, pills+tools row
- Featured image (16:9 Unsplash) + 4-column meta strip (2-col on mobile)
- Problem/Solution: two side-by-side cards stacking on mobile
- Design Process: 4 step cards in a row (2x2 on tablet, 1-col on small mobile)
- Interface Screens: 2x2 grid of 9:16 phone mockups with labels
- Outcome: 3 blocks with vertical dividers (horizontal on mobile)
- CTA: centered card with "Get my plan" button navigating to "/"
- Alternating section backgrounds, all wiz tokens, fl- CSS classes
- Reuses Figma and Lovable SVG icons inline (same as AllCaseStudies)

**2. `src/App.tsx`**
- Add import for `WeddiSnapPage`
- Add route `<Route path="/use-cases/weddisnap" element={<WeddiSnapPage />} />` before catch-all

No other files modified.

