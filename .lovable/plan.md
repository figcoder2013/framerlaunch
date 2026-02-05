

## Move AI Prompts to Secrets with Fallback

### Overview

Refactor the `generate-preview` and `generate-plan` edge functions to read AI prompts from Lovable Cloud Secrets instead of hardcoded strings. This allows prompt updates without code changes while maintaining reliability through fallback behavior.

### Secrets to Create

| Secret Name | Purpose | Current Hardcoded Location |
|-------------|---------|---------------------------|
| `AI_SYSTEM_PROMPT` | Master system message for all AI calls | `SYSTEM_PROMPT` const in both functions |
| `AI_PROMPT_OUTPUT_1` | Template for Output 1 (Preview) | `PREVIEW_PROMPT_TEMPLATE` const |
| `AI_PROMPT_OUTPUT_2` | Template for Output 2 (Full Plan) | `FULL_PROMPT_TEMPLATE` const |

---

### Implementation Tasks

#### 1. Add Secrets via Lovable Cloud

Request the user to input three secrets with the current prompt values:

**AI_SYSTEM_PROMPT:**
```text
You are an expert website strategist and copywriter. You create detailed, actionable website plans based on business information provided by users.

Your outputs should be in Markdown format with clear headings and sections.
Use bold text for emphasis and bullet points for lists.
Be specific and actionable, not generic.
```

**AI_PROMPT_OUTPUT_1:**
```text
Based on the following business information, create a PREVIEW of a website plan.
This preview should show approximately 30-50% of the full plan content.

Include these sections:
1. **Summary** - Brief overview of the recommended approach
2. **Recommended Structure** - Website type and key sections
3. **Primary Goal & CTA** - Main conversion objective

End with: "Unlock the full plan to see complete copy suggestions, SEO recommendations, and implementation roadmap."

Business Information:
{wizard_data}
```

**AI_PROMPT_OUTPUT_2:**
```text
Based on the following business information, create a COMPLETE website plan.

Include ALL of these sections with detailed, actionable content:

## Summary
Brief overview of the recommended approach and why it fits this business.

## Website Type & Structure
- Recommended type (landing page vs multi-page)
- Detailed page/section breakdown
- Navigation recommendations

## Page Content Outline
For each recommended section: purpose, key elements, messaging approach.

## Copy Suggestions
- Hero headline and subheadline examples
- Primary CTA text options
- Key value propositions to highlight

## Conversion Optimization
- Trust signals to include
- Objection-handling strategies
- Social proof recommendations

## Recommended Features
Based on their selections, explain how to implement each feature effectively.

## SEO Quick Wins
- Title tag and meta description suggestions
- Key content themes to emphasize

## Next Steps & Implementation
Explain the two implementation paths:
1. **Framer Template Customization** ($299) - Fast implementation using a template
2. **Custom Framer Website** ($899) - Fully custom build from scratch

Business Information:
{wizard_data}
```

---

#### 2. Update `generate-preview/index.ts`

**File:** `supabase/functions/generate-preview/index.ts`

**Changes:**

1. Keep existing hardcoded prompts as `FALLBACK_*` constants
2. Add helper function to get prompt with fallback
3. Use `Deno.env.get()` to read secrets at runtime

```typescript
// Rename existing constants to FALLBACK_*
const FALLBACK_SYSTEM_PROMPT = `You are an expert website strategist...`;
const FALLBACK_PREVIEW_PROMPT_TEMPLATE = `Based on the following business information...`;

// Helper to get prompts with fallback + logging
function getSystemPrompt(): string {
  const envPrompt = Deno.env.get("AI_SYSTEM_PROMPT");
  if (envPrompt && envPrompt.trim().length > 0) {
    return envPrompt;
  }
  console.log(JSON.stringify({ 
    fn: "generate-preview", 
    ts: new Date().toISOString(), 
    step: "prompt_fallback", 
    status: "info", 
    message: "AI_SYSTEM_PROMPT not set, using fallback" 
  }));
  return FALLBACK_SYSTEM_PROMPT;
}

function getPreviewPromptTemplate(): string {
  const envPrompt = Deno.env.get("AI_PROMPT_OUTPUT_1");
  if (envPrompt && envPrompt.trim().length > 0) {
    return envPrompt;
  }
  console.log(JSON.stringify({ 
    fn: "generate-preview", 
    ts: new Date().toISOString(), 
    step: "prompt_fallback", 
    status: "info", 
    message: "AI_PROMPT_OUTPUT_1 not set, using fallback" 
  }));
  return FALLBACK_PREVIEW_PROMPT_TEMPLATE;
}
```

4. Update AI call to use dynamic prompts:

```typescript
// In the handler, replace:
// const previewPrompt = PREVIEW_PROMPT_TEMPLATE.replace("{wizard_data}", formattedWizardData);
// const previewOutput = await generateWithOpenAI(SYSTEM_PROMPT, previewPrompt);

// With:
const systemPrompt = getSystemPrompt();
const previewPromptTemplate = getPreviewPromptTemplate();
const previewPrompt = previewPromptTemplate.replace("{wizard_data}", formattedWizardData);
const previewOutput = await generateWithOpenAI(systemPrompt, previewPrompt);
```

---

#### 3. Update `generate-plan/index.ts`

**File:** `supabase/functions/generate-plan/index.ts`

**Changes:**

1. Keep existing hardcoded prompts as `FALLBACK_*` constants
2. Add helper function to get prompt with fallback
3. Use `Deno.env.get()` to read secrets at runtime

```typescript
// Rename existing constants to FALLBACK_*
const FALLBACK_SYSTEM_PROMPT = `You are an expert website strategist...`;
const FALLBACK_FULL_PROMPT_TEMPLATE = `Based on the following business information, create a COMPLETE...`;

// Helper to get prompts with fallback + logging
function getSystemPrompt(): string {
  const envPrompt = Deno.env.get("AI_SYSTEM_PROMPT");
  if (envPrompt && envPrompt.trim().length > 0) {
    return envPrompt;
  }
  console.log(JSON.stringify({ 
    fn: "generate-plan", 
    ts: new Date().toISOString(), 
    step: "prompt_fallback", 
    status: "info", 
    message: "AI_SYSTEM_PROMPT not set, using fallback" 
  }));
  return FALLBACK_SYSTEM_PROMPT;
}

function getFullPromptTemplate(): string {
  const envPrompt = Deno.env.get("AI_PROMPT_OUTPUT_2");
  if (envPrompt && envPrompt.trim().length > 0) {
    return envPrompt;
  }
  console.log(JSON.stringify({ 
    fn: "generate-plan", 
    ts: new Date().toISOString(), 
    step: "prompt_fallback", 
    status: "info", 
    message: "AI_PROMPT_OUTPUT_2 not set, using fallback" 
  }));
  return FALLBACK_FULL_PROMPT_TEMPLATE;
}
```

4. Update AI call to use dynamic prompts:

```typescript
// In the handler, replace:
// const fullPrompt = FULL_PROMPT_TEMPLATE.replace("{wizard_data}", formattedWizardData);
// const fullOutput = await generateWithOpenAI(SYSTEM_PROMPT, fullPrompt);

// With:
const systemPrompt = getSystemPrompt();
const fullPromptTemplate = getFullPromptTemplate();
const fullPrompt = fullPromptTemplate.replace("{wizard_data}", formattedWizardData);
const fullOutput = await generateWithOpenAI(systemPrompt, fullPrompt);
```

---

### Files Modified

| File | Change |
|------|--------|
| `supabase/functions/generate-preview/index.ts` | Add fallback constants + helper functions + use dynamic prompts |
| `supabase/functions/generate-plan/index.ts` | Add fallback constants + helper functions + use dynamic prompts |

---

### Verification

After implementation:

| Test | Expected Result |
|------|-----------------|
| Generate preview (secrets not set) | Works with fallback prompts, log shows "using fallback" |
| Generate preview (secrets set) | Uses secrets, no fallback log |
| Generate full plan (secrets not set) | Works with fallback prompts |
| Generate full plan (secrets set) | Uses secrets |
| Edit AI_SYSTEM_PROMPT in Lovable Cloud | Next generation uses new system prompt (no redeploy) |
| Edit AI_PROMPT_OUTPUT_1 | Next preview generation uses new template |
| Edit AI_PROMPT_OUTPUT_2 | Next full plan generation uses new template |

---

### Important Notes

1. **Placeholder `{wizard_data}`**: Templates must include this placeholder exactly as-is. The code performs `.replace("{wizard_data}", formattedWizardData)` on the template.

2. **No business logic changes**: This refactoring only affects where prompts are sourced from. All idempotency checks, DB operations, and routing remain unchanged.

3. **Runtime resolution**: Secrets are read via `Deno.env.get()` at request time, so changes take effect immediately without code redeployment.

