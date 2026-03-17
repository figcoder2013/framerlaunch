

## Fix: WeddiSnapPage.tsx build errors

The `FigmaIcon` and `LovableIcon` components only accept a `className` prop, but lines 167 and 172 pass a `style` prop causing TS2322.

### Change: `src/pages/WeddiSnapPage.tsx`

**Line 167** — Replace:
```tsx
<FigmaIcon className="h-[13px] w-[13px]" style={{ color: "var(--wiz-muted)" }} />
```
With:
```tsx
<FigmaIcon className="h-[13px] w-[13px] text-[var(--wiz-muted)]" />
```

**Line 172** — Replace:
```tsx
<LovableIcon className="h-[13px] w-[13px]" style={{ color: "var(--wiz-muted)" }} />
```
With:
```tsx
<LovableIcon className="h-[13px] w-[13px] text-[var(--wiz-muted)]" />
```

No other files changed.

