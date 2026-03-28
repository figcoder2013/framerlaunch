

## Fix: "Coder" color in email template

**File:** `supabase/functions/request-verification/index.ts`

**Line 259** — Change `color:#3b82f6` to `color:#111827` so both "Fig" and "Coder" are black:

```html
<span style="color:#111827;">Fig</span><span style="color:#111827;">Coder</span>
```

No other files changed. Function will be redeployed after edit.

