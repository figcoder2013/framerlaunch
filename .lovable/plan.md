
## Replace CustomTools.tsx Content

**Problem:** The previous update resulted in JSX syntax errors due to malformed tags.

**Fix:** Replace the entire content of `src/components/CustomTools.tsx` with the exact code snippet provided in your request. This will resolve the build errors and apply the requested UI styles without changing any other files, logic, or routing.

**Single file changed:** `src/components/CustomTools.tsx`

**Implementation Details:**
1. Delete all existing content in `src/components/CustomTools.tsx`.
2. Write the provided code directly into the file.
3. Ensure the anchor tag `<a href={CREATOR_URL}...>` is fully intact to prevent the previous TS1382 and JSX matching errors.
