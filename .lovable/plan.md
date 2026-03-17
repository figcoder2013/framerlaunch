

## Fix: DomTrifuncevicPage.tsx build errors

Same issue as WeddiSnapPage — `FramerIcon` and `BoltIcon` only accept `className`, but lines 160 and 165 pass a `style` prop.

### Change: `src/pages/DomTrifuncevicPage.tsx`

**Line 160** — Replace:
```tsx
<FramerIcon className="h-[13px] w-[13px]" style={{ color: "var(--wiz-muted)" }} />
```
With:
```tsx
<FramerIcon className="h-[13px] w-[13px] text-[var(--wiz-muted)]" />
```

**Line 165** — Replace:
```tsx
<BoltIcon className="h-[13px] w-[13px]" style={{ color: "var(--wiz-muted)" }} />
```
With:
```tsx
<BoltIcon className="h-[13px] w-[13px] text-[var(--wiz-muted)]" />
```

No other files changed.

