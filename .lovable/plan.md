

## Update "AI Custom Tools" CTA navigation in Navbar

### Change: `src/components/Navbar.tsx`

The CTA button currently calls `scrollToSection("#custom-tools")` which scrolls to a section on the homepage. Instead, it should navigate directly to `/ai-custom-tools`.

**Two locations to update** (desktop button ~line 133, mobile button ~line 163):

Replace `onClick={() => scrollToSection(CTA_SECTION)}` with `onClick={() => { setMenuOpen(false); navigate("/ai-custom-tools"); }}` on both CTA buttons.

The `CTA_SECTION` constant can be removed as it's no longer needed.

