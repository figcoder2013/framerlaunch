

## Fix Browser Tab Title & Meta Tags

The `<title>` is already set to "FigCoder" in `index.html` (line 8). The tab might show the old title due to browser cache or an outdated published version. However, there are leftover "Lovable" references in meta tags that should be cleaned up:

**File: `index.html`**
- Line 7: Remove the `<!-- TODO -->` comment
- Line 9: Change `meta description` from "Lovable Generated Project" to a proper FigCoder description
- Line 10: Change `meta author` from "Lovable" to "FigCoder"
- Line 12: Remove the `<!-- TODO -->` comment  
- Line 14: Change `og:description` from "Lovable Generated Project" to proper description
- Lines 16-18: Update Twitter card meta tags (remove Lovable references, update image if desired)

After these changes, re-publish the site and do a hard refresh (Ctrl+Shift+R) to see the updated tab title.

