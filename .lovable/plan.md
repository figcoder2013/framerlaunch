

## Fix CustomTools.tsx — Restore Missing `<a>` Tag

**Problem:** The `<a>` element is missing its opening `<a` — the code jumps straight to `href={CREATOR_URL}`.

**Fix:** Replace the entire file content with the user's provided code, adding the missing `<a` before `href={CREATOR_URL}`.

**Single file changed:** `src/components/CustomTools.tsx`

No other files, logic, or routing touched.

