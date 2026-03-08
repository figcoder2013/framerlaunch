

## Add Optional Multi-Select Service Tabs to Contact Form

### Single file: `src/components/ContactSection.tsx`

**State additions:**
- `services: string[]` state (default `[]`)
- `toggleService` handler that adds/removes from array

**UI block** — inserted between Email field (line 96) and Message field (line 98):
- Label: `"Interested in (optional)"` — `text-xs text-muted-foreground` to keep it subtle
- 4 buttons in `flex flex-wrap gap-2`: "New Website", "UI/UX Design", "Website & Design", "AI Custom Tools"
- Sizing: `px-3 py-1.5 text-xs font-medium rounded-md` — compact, smaller than form inputs
- Unselected: `border border-primary text-primary bg-transparent hover:bg-primary/5` — calm outlined blue
- Selected: `border border-primary bg-primary text-primary-foreground` — filled blue
- All buttons `type="button"`, disabled when `isSubmitting`

**Submit logic:**
- If `services.length > 0`, send message as: `[Interested in: X, Y]\n\n{original message}`
- If no services selected, send message unchanged

**Reset:** `setServices([])` on both successful submit paths (lines 42 and 51)

**Not touched:** MultiStepForm, backend, database, edge functions, all other components.

