

## Add Builder Tool Multi-Select to FinalPlan Contact Form

**What:** Add an optional multi-select pill field (Figma, Framer, Bolt.new, Lovable.dev) between the Email input and Message textarea in the FinalPlan.tsx contact form, following the same pattern as ContactSection.tsx.

**File:** `src/pages/FinalPlan.tsx`

### Changes

1. **New state** (next to existing `formData` state, ~line 38):
   - Add `const [builderTools, setBuilderTools] = useState<string[]>([]);`
   - Add `const BUILDER_OPTIONS = ["Figma", "Framer", "Bolt.new", "Lovable.dev"];`
   - Add toggle helper: `const toggleBuilder = (b: string) => setBuilderTools(prev => prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b]);`

2. **Update message in handleFormSubmit** (~line 311-316):
   - Change the `body` to prepend builder selections to the message, same pattern as ContactSection:
   ```ts
   message: builderTools.length > 0
     ? `[Preferred builder: ${builderTools.join(", ")}]\n\n${formData.message}`
     : formData.message,
   ```
   - Everything else in handleFormSubmit stays identical.

3. **Add pill UI between Email and Message** (~after line 613, before line 614):
   - Add a `<div className="space-y-2">` block with label "Preferred builder tool (optional)" and four pill buttons in a flex-wrap row, styled consistently with the existing form (white bg, `border-form-border`, primary border when selected, primary/10 background when selected).

4. **No other changes** — no new imports needed (already has everything), no routing/API/styling changes elsewhere.

