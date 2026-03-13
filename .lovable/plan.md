

## Revised Plan: AI Custom Tools Page (`/ai-custom-tools`)

### Corrections Applied

1. **Contact section** — Reuse the existing `ContactSection` component directly (import it as-is). No new service values, no preselection, no payload changes. Same `SERVICE_OPTIONS`, same `submit-contact` + `notify-contact` flow. Only the section title/helper text above the form will be customized via a wrapper or by rendering a custom header above the imported component.

2. **Use Case CTA** — The "View use case" link will be a non-navigating element (`href="#"` or `onClick` with no action). No route, no detail page created. Component structured so the link target can be swapped in later.

3. **FAQ** — Reuse the exact same accordion pattern from `src/components/FAQ.tsx` (same styling, same open/close logic, same icon, same tokens). Only the questions/answers data array changes.

4. **Tokens** — Use existing `--wiz-*` CSS custom properties, `bg-[#F6F9FF] dark:bg-[#050117]` section bands, `rounded-[24px]`/`rounded-[16px]` card radii, `hsl(var(--primary))` accents, and `text-muted-foreground` throughout. No new design tokens introduced.

---

### Files to Create

| File | Purpose |
|------|---------|
| `src/pages/AICustomTools.tsx` | Page shell: Navbar → 7 sections → Footer |
| `src/components/ai-tools/AIToolsHero.tsx` | Hero with H1, subtitle, fake chat input (scrolls to `#ai-tools-contact`) |
| `src/components/ai-tools/AIToolsProcess.tsx` | 4-step process cards (desktop: 4-col grid, mobile: stacked horizontal) |
| `src/components/ai-tools/AIToolsCategories.tsx` | 2×2 card grid with bullets + text links (href="#") |
| `src/components/ai-tools/AIToolsAudience.tsx` | Editorial stacked rows with dividers |
| `src/components/ai-tools/AIToolsUseCases.tsx` | Single WeddiSnap card, CTA is inert (`href="#"`) |
| `src/components/ai-tools/AIToolsFAQ.tsx` | Same accordion pattern as Home FAQ, AI-specific Q&A data |
| `src/components/ai-tools/AIToolsContact.tsx` | Wrapper with custom heading + helper text, then renders the existing `ContactSection` component unchanged inside it, with `id="ai-tools-contact"` on the outer wrapper |

### Files to Modify

| File | Change |
|------|--------|
| `src/App.tsx` | Add route: `/ai-custom-tools` → `AICustomTools` |
| `src/components/Services.tsx` | Import `useNavigate`; change AI Custom Tools card's `onClick` from `scrollToForm` to `navigate("/ai-custom-tools")` |

### Key Implementation Details

- **Services.tsx change** is minimal: only the `onClick` handler on the "Get Started" button (line 255) changes from `scrollToForm` to `navigate("/ai-custom-tools")`. No other card behavior touched.
- **AIToolsContact** wraps `ContactSection` — it does NOT fork or modify the component. It adds a custom header section above it and wraps it in a div with the scroll target id.
- **AIToolsFAQ** is a new component that duplicates the accordion *pattern* (same JSX structure, same `--wiz-*` tokens, same icon SVG) but with a different `faqs` array containing the 6 AI-specific questions.
- **AIToolsUseCases** CTA renders as a styled span/anchor with no real destination — ready to be wired to `/use-case/weddisnap` later.

