

## Change Primary Green Color from #06FF00 to #1EB281

### What Changes

**File: `src/index.css`** -- 8 replacements of `118 100% 50%` with `160 71% 41%`:

| Variable | Location | Old (HSL) | New (HSL) |
|---|---|---|---|
| `--primary` | `:root` | `118 100% 50%` | `160 71% 41%` |
| `--ring` | `:root` | `118 100% 50%` | `160 71% 41%` |
| `--sidebar-primary` | `:root` | `118 100% 50%` | `160 71% 41%` |
| `--sidebar-ring` | `:root` | `118 100% 50%` | `160 71% 41%` |
| `--primary` | `.dark` | `118 100% 50%` | `160 71% 41%` |
| `--ring` | `.dark` | `118 100% 50%` | `160 71% 41%` |
| `--sidebar-primary` | `.dark` | `118 100% 50%` | `160 71% 41%` |
| `--sidebar-ring` | `.dark` | `118 100% 50%` | `160 71% 41%` |

The comment `/* #06FF00 */` will be updated to `/* #1EB281 */`.

### What Will NOT Change
- Shader `baseColor` in `HeroBackground.tsx` (this is a separate GLSL color, not tied to CSS variables -- we can sync it separately if desired)
- No database, edge functions, or other files modified

### Visual Impact
The new color (#1EB281) is a softer, more teal-green compared to the previous neon green. It will affect all buttons, links, focus rings, sidebar highlights, and any element using the `primary` color token.

### Technical Details
HSL conversion of #1EB281: `hsl(160, 71%, 41%)` -- written as `160 71% 41%` in the CSS variable format used by shadcn/ui.
