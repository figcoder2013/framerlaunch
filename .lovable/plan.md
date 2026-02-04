

## BUGFIX: Stop AI Regeneration After Email Verification (Idempotent Full Plan)

### Root Cause Analysis

After analyzing the codebase, I've identified the exact issue:

**The Problem:**
When a user clicks the email verification link and lands on `/plan?lead=...&token=...`, the `FinalPlan.tsx` page:
1. Fetches the plan via `get-plan`
2. Checks `data.plan.is_generated` (which requires BOTH `preview_output` AND `full_output` to be > 100 chars)
3. If `is_generated === false`, it calls `generate-plan` which regenerates BOTH outputs

**Why Regeneration Happens:**
- `generate-preview` only generates `preview_output` (Output 1)
- `full_output` (Output 2) remains `NULL` or empty after wizard completion
- When `get-plan` returns `is_generated: false` (because `full_output` is empty), the frontend triggers `generate-plan`
- `generate-plan` regenerates BOTH preview AND full outputs (lines 377-383), overwriting the cached preview

**Current `generate-plan` Idempotency Check (lines 331-338):**
```typescript
const isGenerated = !!(
  plan.preview_output && plan.preview_output.length > 100 &&
  plan.full_output && plan.full_output.length > 100
);
```
This only returns cached data if BOTH outputs exist, but since `full_output` is initially NULL, it always regenerates.

---

### Solution Architecture

#### Strategy: Separate Idempotency for Preview and Full Outputs

1. **Preview Output (Output 1)**: Generated during wizard CTA, already idempotent ✅
2. **Full Output (Output 2)**: Must be generated ONCE on first `/plan` page load, then cached forever

The fix ensures:
- `generate-plan` ONLY generates `full_output` if missing (never regenerates `preview_output`)
- Existing `preview_output` is always preserved
- `full_output` is cached and reused on subsequent visits

---

### Implementation Tasks

#### 1. Update `generate-plan` Edge Function

**File:** `supabase/functions/generate-plan/index.ts`

**Changes:**

1. **Modify idempotency check** to only check `full_output`:
   ```typescript
   // Check if full_output already exists (idempotency for Output 2)
   const fullOutputGenerated = !!(
     plan.full_output && plan.full_output.length > 100
   );

   if (fullOutputGenerated) {
     log({ ... message: "Full plan already generated, returning existing" });
     return Response({ ... });
   }
   ```

2. **Only generate `full_output`** (not both outputs):
   ```typescript
   // Generate ONLY full output (preview was already generated in wizard CTA)
   const fullPrompt = FULL_PROMPT_TEMPLATE.replace("{wizard_data}", formattedWizardData);
   const fullOutput = await generateWithOpenAI(SYSTEM_PROMPT, fullPrompt);
   
   // Update plan with ONLY full_output (preserve preview_output)
   const { error: updateError } = await supabase
     .from("plans")
     .update({
       full_output: fullOutput,
       updated_at: new Date().toISOString(),
     })
     .eq("id", plan.id);
   ```

3. **Return response** with preserved preview and new full output:
   ```typescript
   return Response({
     success: true,
     plan: {
       id: plan.id,
       preview_output: plan.preview_output, // Preserved from cache
       full_output: fullOutput,              // Newly generated
     },
   });
   ```

---

#### 2. Update `get-plan` Edge Function

**File:** `supabase/functions/get-plan/index.ts`

**Changes:**

Update `is_generated` logic to only check `full_output` for the `/plan` page context:
```typescript
// Plan is considered "generated" for /plan page when full_output exists
// (preview_output is a separate concern for /preview page)
const isGenerated = !!(
  plan.full_output && plan.full_output.length > 100
);
```

---

#### 3. Frontend Already Correct

The frontend (`FinalPlan.tsx`) logic at lines 77-110 is correct:
```typescript
if (!data.plan.is_generated) {
  // Call generate-plan only if full output is missing
  const genResponse = await fetch(...generate-plan...);
}
```

This only triggers generation when needed, and with the backend fix, it will:
- Skip generation if `full_output` already exists
- Only generate `full_output` (never overwrite `preview_output`)

---

### Verification Checklist

After deployment:

| Test | Expected Result |
|------|-----------------|
| Wizard completion | Only `preview_output` generated, `full_output` is NULL |
| First `/plan` page visit | `full_output` generated ONCE |
| Page refresh | Same `full_output` displayed (no regeneration) |
| Verify email again | Same outputs (no regeneration) |
| Check logs | No OpenAI calls on subsequent visits |

---

### Files Modified

| File | Change |
|------|--------|
| `supabase/functions/generate-plan/index.ts` | Only generate `full_output`, preserve `preview_output` |
| `supabase/functions/get-plan/index.ts` | Update `is_generated` to check only `full_output` |

---

### Technical Details

#### generate-plan/index.ts Changes

**Lines 331-355 (idempotency check) - Replace:**
```typescript
// Check if full_output already generated (idempotency for Output 2)
const fullOutputGenerated = !!(
  plan.full_output && plan.full_output.length > 100
);

if (fullOutputGenerated) {
  log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "already_generated", status: "info", message: "Full plan already generated, returning existing", duration_ms: Date.now() - startTime });
  return new Response(
    JSON.stringify({
      success: true,
      plan: {
        id: plan.id,
        preview_output: plan.preview_output,
        full_output: plan.full_output,
      },
    }),
    {
      status: 200,
      headers: responseHeaders,
    }
  );
}
```

**Lines 375-401 (generation logic) - Replace:**
```typescript
log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "generating_full", status: "info", message: "Starting OpenAI generation for full output only" });

// Generate ONLY full output (preview was generated during wizard CTA)
const fullPrompt = FULL_PROMPT_TEMPLATE.replace("{wizard_data}", formattedWizardData);
const fullOutput = await generateWithOpenAI(SYSTEM_PROMPT, fullPrompt);

// Update plan with ONLY full_output (preserve existing preview_output)
const { error: updateError } = await supabase
  .from("plans")
  .update({
    full_output: fullOutput,
    updated_at: new Date().toISOString(),
  })
  .eq("id", plan.id);

if (updateError) {
  log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "update_plan", status: "error", message: "Failed to update plan", code: 500, duration_ms: Date.now() - startTime });
  return new Response(JSON.stringify({ error: "Failed to save generated plan" }), {
    status: 500,
    headers: responseHeaders,
  });
}

// Update lead stage
await supabase
  .from("leads")
  .update({ stage: "plan_generated" })
  .eq("id", leadId);

log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "complete", status: "info", message: "Full output generated successfully", duration_ms: Date.now() - startTime });

return new Response(
  JSON.stringify({
    success: true,
    plan: {
      id: plan.id,
      preview_output: plan.preview_output, // Preserved from wizard CTA
      full_output: fullOutput,              // Newly generated
    },
  }),
  {
    status: 200,
    headers: responseHeaders,
  }
);
```

#### get-plan/index.ts Changes

**Lines 131-136 (is_generated check) - Replace:**
```typescript
// Plan is considered "generated" for /plan page when full_output exists
// (preview_output is generated separately during wizard CTA)
const isGenerated = !!(
  plan.full_output && plan.full_output.length > 100
);
```

---

### Summary

This fix ensures:
1. **verify-email** does NOT trigger AI regeneration (it only updates verification state and redirects) ✅
2. **generate-plan** only generates `full_output` once, preserving `preview_output` ✅
3. **Refresh/revisit stability**: Same outputs displayed every time ✅
4. **Field consistency**: Each function reads/writes the same columns ✅

