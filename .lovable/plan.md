

## Add Secret Fallback for Prompts in submit-refinement

**File:** `supabase/functions/submit-refinement/index.ts`

**Change 1 — Lines 507-512:** Add two `const` lines to read from secrets with fallback, then update the two references.

Replace:
```ts
    const refinementPrompt = REFINEMENT_PROMPT_TEMPLATE.replace("{base_output}", baseOutput).replace(
      "{user_message}",
      message.trim(),
    );

    const aiOutput = await generateWithOpenAI(REFINEMENT_SYSTEM_PROMPT, refinementPrompt);
```

With:
```ts
    const systemPrompt = Deno.env.get("AI_SYSTEM_PROMPT")?.trim() || REFINEMENT_SYSTEM_PROMPT;
    const promptTemplate = Deno.env.get("AI_PROMPT_OUTPUT_2")?.trim() || REFINEMENT_PROMPT_TEMPLATE;

    const refinementPrompt = promptTemplate.replace("{base_output}", baseOutput).replace(
      "{user_message}",
      message.trim(),
    );

    const aiOutput = await generateWithOpenAI(systemPrompt, refinementPrompt);
```

No other lines, files, or logic touched. The hardcoded constants remain as fallbacks.

