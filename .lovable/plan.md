

## Update social media links in Footer and CreatorHero

### Changes

**1. `src/components/Footer.tsx`** (lines 25-29)
- YouTube: already `https://www.youtube.com/@figcoder` ✓
- X: already `https://x.com/FigCoder` ✓
- LinkedIn: `"#"` → `"https://www.linkedin.com/in/zeljko-djurdjevic"`
- Instagram: `"#"` → `"https://www.instagram.com/figcoder/"`

**2. `src/components/creator/CreatorHero.tsx`** (lines 4-56)
Update all four `href: "#"` values:
- YouTube → `"https://www.youtube.com/@figcoder"`
- X → `"https://x.com/FigCoder"`
- LinkedIn → `"https://www.linkedin.com/in/zeljko-djurdjevic"`
- Instagram → `"https://www.instagram.com/figcoder/"`

Also ensure all social `<a>` tags have `target="_blank" rel="noopener noreferrer"` in both files (Footer already has this pattern via its link rendering, CreatorHero needs verification).

No other files changed.

