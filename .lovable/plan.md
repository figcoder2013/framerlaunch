

## Final Plan Page Implementation

This plan covers the Final Plan Page (`/plan`) which appears after the Plan Preview page in the flow:
**Wizard -> /analysis -> /preview -> /plan**

---

## Overview

A two-section page with:
- **Section 1 (70vh)**: Chat-style AI plan conversation with internal scroll and sticky input
- **Section 2 (30vh+ visible on load)**: Offers section revealed by page scroll

---

## Technical Approach

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/pages/FinalPlan.tsx` | Create | Main page component with all sections |
| `src/App.tsx` | Modify | Add route for `/plan` |

---

## Page Structure Details

### Section 1: Plan Conversation (70vh)

**Header (subtle, top of section)**
- Brand text: "FramerLaunch" (small, primary color)
- H2: "Your website plan is ready"

**Chat Area (scrollable, takes remaining height)**
- Initial state: One AI assistant message bubble with placeholder plan content
- Message styling: rounded bubbles, subtle background differentiation
- AI messages: left-aligned with light background
- User messages: right-aligned with primary color accent

**Sticky Input (bottom of Section 1)**
- ChatGPT-style textarea with send button (ArrowUp icon)
- Active by default (not labeled as optional)
- Placeholder: "Ask a question or request changes..."

**After User Sends Message:**
1. User message appears as right-aligned bubble
2. Second AI message appears immediately (no loading animation)
3. Textarea becomes disabled (greyed out, visible but not interactive)

**Scroll Behavior:**
- Internal scroll within the 70vh chat area first
- Once internal scroll reaches bottom, page scroll takes over to reveal Section 2

### Section 2: Offers (30vh visible initially, full content on scroll)

**Initially Visible (30vh):**
- H3: "How this plan can be implemented"
- p: "There are two ways to move forward, depending on your goals, timeline, and budget."

**Revealed on Scroll:**
- H4: "Some projects need refinement, others need a fresh start. Both options below follow your plan."

**Offer Cards (2 cards with shadow)**

Card 1 - Framer Template Customization:
- Title, description, bullets (4 items), price ($299)

Card 2 - Custom Framer Website:
- Title, description, bullets (4 items), price ($899)

**Note under cards:**
- "Paid Framer templates (if required) are not included in the service price and are purchased separately."

**Transition text:**
- "Not sure which option is right for you? Get in touch and we'll help you choose the best way to implement your website plan."

**Contact Form (embedded, no modal):**
- Fields: name, email, message
- CTA: "Send"
- After submit: Show inline confirmation message (no redirect)

**Disclaimer (bottom with divider):**
- Separator line
- "FramerLaunch is an independent platform and is not affiliated with, endorsed by, or officially connected to Framer or its partners."

---

## State Management

```text
+------------------+
|  useState hooks  |
+------------------+
| userMessage      | - Tracks textarea input
| messages[]       | - Array of chat messages (role: 'assistant' | 'user')
| hasReplied       | - Boolean to disable input after first send
| formData         | - Contact form state {name, email, message}
| formSubmitted    | - Boolean to show confirmation
+------------------+
```

---

## Scroll Behavior Implementation

The page uses CSS `overflow-y: auto` on the main container. Section 1's chat area uses `overflow-y: auto` with a fixed height (`calc(70vh - header - input)`). This creates the nested scroll behavior:

1. User scrolls within chat area first
2. When chat content is exhausted, native scroll continues to Section 2

---

## AI Placeholder Content

**Initial AI Message (realistic placeholder):**
A comprehensive website plan covering:
- Business understanding summary
- Primary goal definition
- Recommended structure (sections list)
- Key CTAs
- Content recommendations
- Technical considerations

**Second AI Message (after user input):**
A refined response acknowledging the user's input and providing additional context or adjustments to the plan.

---

## Styling Alignment

- **Background**: Light form surface (`bg-form-surface`) for the entire page
- **Text colors**: `text-form-foreground` and `text-form-muted`
- **Cards**: White background with subtle shadow, rounded corners
- **Input styling**: Matches existing form patterns
- **Primary accents**: Neon green (`bg-primary`) for CTAs and highlights
- **Separator**: Uses existing Separator component with `bg-border`

---

## Component Dependencies

Uses existing components:
- `Button` from `@/components/ui/button`
- `Input` from `@/components/ui/input`
- `Textarea` from `@/components/ui/textarea`
- `Card`, `CardHeader`, `CardContent` from `@/components/ui/card`
- `Separator` from `@/components/ui/separator`
- `ScrollArea` from `@/components/ui/scroll-area`
- `ArrowUp`, `Check` icons from `lucide-react`

