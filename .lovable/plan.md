

## Replace favicon.ico

### Steps

1. **Delete** existing `public/favicon.ico` (current Lovable logo)
2. **Copy** uploaded `user-uploads://favicon.ico` → `public/favicon.ico`
3. **Update `index.html`** — add a `<link rel="icon" href="/favicon.ico" type="image/x-icon">` line (keep the existing SVG favicon line as fallback, or replace it depending on preference)

No other files affected. The browser will automatically pick up the new `.ico` favicon.

