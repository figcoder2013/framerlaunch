

## Plan: Fix Footer.tsx Build Errors

The file has two missing `<a` opening tag names — on lines 73 and 91, where the `<a` element start was stripped, leaving only the attributes. This causes all the cascading TSX parse errors.

### Fix

**`src/components/Footer.tsx`** — Two line edits:

1. **Line 73**: Replace empty line with `<a`  
2. **Line 91**: Replace empty line with `<a`

No other files touched. No logic changes.

