

## Update HowItWorks.tsx

Replace the file content with the user's code. Two minor changes from the current version:
- Card inner padding changed from `p-8` to `p-7` on md, gap from `gap-10` to `gap-8`
- Image aspect ratio changed from `4 / 3` to `16 / 9`

Restore the missing `<a` tag on the YouTube link (same truncation pattern as previous fixes).

### Change: `src/components/HowItWorks.tsx`
- Full file replacement
- Restore `<a` on the "Watch on YouTube" link
- Updated card padding/gap and image aspect ratio

No other files changed.

