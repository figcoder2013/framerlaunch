

## Reduce island card padding on mobile

### Change: `src/components/ai-tools/AIToolsOffer.tsx` (line 256)

Replace the inline `padding` with a responsive Tailwind class so it's `16px` horizontal on mobile and `40px` on `md+`:

**Before:**
```tsx
style={{ maxWidth: 860, padding: "48px 40px 44px", ...containerStyle }}
```

**After:**
```tsx
className="relative mx-auto overflow-hidden rounded-[28px] px-4 md:px-[40px] pt-[48px] pb-[44px]"
style={{ maxWidth: 860, ...containerStyle }}
```

This moves padding from inline style to Tailwind classes: `px-4` (16px) on mobile, `md:px-[40px]` on desktop. Vertical padding stays the same.

