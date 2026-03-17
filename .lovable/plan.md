

## Plan: Create Viena Tour Case Study Page

### Changes (2 files)

**1. New file: `src/pages/VienaTourPage.tsx`**
- Clone DomTrifuncevicPage.tsx structure exactly, replacing content per spec
- Remove FramerIcon, keep only BoltIcon
- builtWithNode: single tool only (BoltIcon + "Bolt.new"), no divider span
- Hero: kicker "✦ New Website", H1 "Viena Tour", updated subtext
- Meta strip: 3 cells (Client: "Viena Tour, BA", Type: "New Website", Built with: BoltIcon only)
- Problem/Solution: updated copy per spec
- Design Process: 4 steps with updated copy
- Interface Screens: 16/9 aspect ratio, 4 transport-themed Unsplash images
- Outcome: 3 blocks with updated copy
- CTA: identical isDark pattern, back link to /use-cases

**2. `src/App.tsx`**
- Add import: `import VienaTourPage from "@/pages/VienaTourPage";`
- Add route: `<Route path="/use-cases/viena-tour" element={<VienaTourPage />} />` before catch-all

AllCaseStudies.tsx already has `href: "/use-cases/viena-tour"` wired correctly. No change needed.

