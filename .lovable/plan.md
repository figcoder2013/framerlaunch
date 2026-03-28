

## Remove service tags and label from AIToolsContact form

### Change: `src/components/ai-tools/AIToolsContact.tsx`

1. **Delete lines 192–254** — the entire `<div className="space-y-3">` block containing the "What are you interested in?" label, desktop service buttons row, and mobile 2x2 grid
2. **Remove `SERVICE_OPTIONS` constant** (line 8) and `services` state + `toggleService` function (lines ~73-76) — no longer needed
3. **Remove the services prefix from `handleSubmit`** — simplify the message body to just `formData.message` (remove the `[Interested in: ...]` conditional on lines ~87-89)
4. **Remove `setServices([])` calls** from the success/early-return paths (lines ~101, ~114)

Form functionality (name, email, message, submit) remains fully intact.

