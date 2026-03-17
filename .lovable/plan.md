

## Plan: Create Dom Trifunčević Case Study Page

### Changes (2 files)

**1. New file: `src/pages/DomTrifuncevicPage.tsx`**
- Clone WeddiSnapPage.tsx structure and styling exactly, replacing content per spec
- Swap FigmaIcon/LovableIcon for FramerIcon/BoltIcon (SVGs copied from AllCaseStudies.tsx)
- Hero: kicker "✦ Website & Design", H1 "Dom Trifunčević", updated subtext
- Meta strip: 3 cells only (Client, Type, Built with) using `grid-cols-1 sm:grid-cols-3`, no right border on last cell
- Problem/Solution: updated copy per spec
- Design Process: 4 steps with updated copy
- Interface Screens: aspect ratio changed to `16/9` (website, not mobile), 4 screens with landscape Unsplash images
- Outcome: 3 blocks with updated copy
- CTA: identical isDark pattern, "Get my plan" navigates to "/", back link to /use-cases
- All wiz tokens, fl- classes, and isDark CTA logic identical to WeddiSnapPage

**2. `src/App.tsx`**
- Add import: `import DomTrifuncevicPage from "@/pages/DomTrifuncevicPage";`
- Add route: `<Route path="/use-cases/dom-trifuncevic" element={<DomTrifuncevicPage />} />` before catch-all

No other files modified. AllCaseStudies.tsx already has `href: "/use-cases/dom-trifuncevic"` wired correctly.

