

## Replace Default Favicon with Custom SVG Logo

**What:** Replace the default `favicon.ico` with the user's uploaded `figcoder_favicon.svg`.

**Steps:**
1. Copy `user-uploads://figcoder_favicon.svg` to `public/favicon.svg`
2. Update `index.html`: replace the existing `<link rel="icon" href="/favicon.ico">` (or add one) pointing to `/favicon.svg` with `type="image/svg+xml"`

No other files changed.

