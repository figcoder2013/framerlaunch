

## Fix TS2367 Build Error in PlanPreview.tsx

**File:** `src/pages/PlanPreview.tsx`, line 658

**Change:** Replace `disabled={submissionState === "loading"}` with `disabled={submissionState !== "idle"}`

This resolves the TypeScript narrowing error since `submissionState` at that point can only be `"idle" | "error"`, making the comparison to `"loading"` invalid. Checking `!== "idle"` is valid for both types.

