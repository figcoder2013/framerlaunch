

## Plan: Create All Case Studies page and route

### Changes (3 files)

**1. New file: `src/pages/AllCaseStudies.tsx`**
- Page structure mirrors `AICustomTools.tsx`: `Navbar` + `HeroBackground` wrapper for hero, content sections below, `Footer` at bottom.
- Hero section with kicker, h1, subtext using `fl-wiz-kicker`, `fl-hero-title`, `fl-hero-subtext` classes.
- Cards grid section with `bg-[#F6F9FF] dark:bg-[#050117]`, `max-w-[1100px]`, `md:grid-cols-3` grid.
- Each card: thumbnail (16/9, hover zoom), pills row (primary + optional AI pill with space-between), divider, title, description (4-line clamp with overflow detection via `useRef`+`useEffect` checking `scrollHeight > clientHeight`, showing "Read more →" linking to detail page), divider, "Built with" row with inline SVG logos (extracted from ToolsSection patterns, sized small ~16-20px), "View case study →" link.
- Tool SVGs reused from ToolsSection (Figma, Framer, Bolt.new, Lovable.dev) but rendered at small icon size.
- Three cards with exact data provided.

**2. `src/App.tsx`** — Add route `/use-cases` pointing to `AllCaseStudies`. Add import. No other changes.

**3. `src/components/CaseStudies.tsx`** — Add `useNavigate`, make "All Case Studies" button call `navigate("/use-cases")`. No other changes.

