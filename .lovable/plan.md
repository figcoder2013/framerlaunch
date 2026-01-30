

## Analysis & Plan Preview Pages Implementation

This plan covers two new full-screen pages that extend the wizard flow:
**Wizard** -> **Analysis Page** (`/analysis`) -> **Plan Preview** (`/preview`)

---

## Overview

### Page 1: Analysis Page (`/analysis`)
A minimal system screen simulating real-time processing for exactly 10 seconds before auto-redirecting to the Plan Preview.

### Page 2: Plan Preview (`/preview`)
A partial preview of the generated website plan with a visual lock overlay and email unlock UI (non-functional).

---

## Technical Approach

### File Changes

| File | Action | Purpose |
|------|--------|---------|
| `src/pages/Analysis.tsx` | Create | Analysis page with timed animation sequence |
| `src/pages/PlanPreview.tsx` | Create | Plan preview with gradient lock overlay |
| `src/App.tsx` | Modify | Add routes for `/analysis` and `/preview` |
| `src/components/MultiStepForm.tsx` | Modify | Change submit to navigate to `/analysis` instead of showing modal |
| `tailwind.config.ts` | Modify | Add spin animation keyframe for loading spinner |

---

## Page 1: Analysis Page Details

### Layout (Centered, 100vh x 100vw, no scroll)
1. **Brand row**: "FramerLaunch" logo text (small)
2. **Title**: H2 "Generating your website plan..."
3. **Processing list**: 4 items with state-driven icons
4. **Reassurance text**: "This usually takes a few seconds."

### Animation Logic
- Total duration: exactly 10 seconds
- Each item cycles through 3 states:
  - `next` (gray/inactive) - circle outline
  - `processing` (animated spinner) - spinning ring
  - `done` (check icon) - green checkmark
- Timing: 2.5 seconds per item (0s, 2.5s, 5s, 7.5s, 10s redirect)
- Uses `useEffect` with `setInterval` for sequencing
- Uses `useNavigate` for redirect to `/preview`

### Processing Items
1. Understanding your business and goals
2. Mapping the ideal page structure
3. Selecting features and content needs
4. Drafting your personalized website plan

---

## Page 2: Plan Preview Details

### Layout (100vh x 100vw, no scroll, document-style)

**Visible Content (Top ~50%)**
1. **Context label**: "Website plan preview" (small, subtle)
2. **Intro paragraph**: AI-style personalized placeholder text (2-3 sentences)
3. **Plan headline**: "Your website plan includes"
4. **Section 1**: Primary website goal (fully visible)
5. **Section 2**: Recommended website structure (fully visible)
6. **Section 3**: Key calls to action (partially visible, cut mid-list)

**Gradient Overlay (Middle to Bottom)**
- Linear gradient from transparent to white
- Starts around 50% of viewport height
- Bottom portion is solid white with email unlock section

**Email Unlock Section (Bottom, fully visible)**
- Value tease bullets explaining what unlocking provides:
  - Full page-by-page structure
  - Conversion-focused copy examples
  - CTA and booking optimization
  - Common mistakes to avoid
- Email input field
- "Unlock full plan" button (primary)
- Micro-copy: "We'll send a secure link to your email."
- **Non-functional**: No form submission, no redirect

### Design Constraints
- No navbar, footer, or external links
- No pricing or testimonials
- Document-like professional feel
- White/light background (form-surface palette)
- User cannot scroll or estimate full plan length

---

## Form Integration

### Current Behavior
The MultiStepForm currently shows a success Dialog modal on submit.

### New Behavior
Replace the modal with `useNavigate('/analysis')` to redirect to the Analysis page immediately upon clicking "Generate my website plan".

---

## Visual Design Alignment

Both pages will use the existing design system:
- **Analysis Page**: Dark background (`bg-background`), neon green accent (`text-primary`), white text
- **Plan Preview**: Light form surface (`bg-form-surface`), dark text, clean document layout
- Spinner animation uses the primary green color
- Smooth transitions matching existing `animate-fade-in` pattern

