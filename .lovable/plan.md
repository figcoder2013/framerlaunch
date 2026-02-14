

## Create `generate-preview-v3` Edge Function

All previously approved rules remain locked. This is the final combined specification.

### Function flow

1. Validate `lead_id` (UUID regex) -- 400 if invalid
2. Fetch lead by ID -- 404 if missing or `deleted_at` set
3. Fetch latest `plans` row for lead (`ORDER BY created_at DESC LIMIT 1`) -- 404 if none
4. Fetch `submissions.wizard_data` by `plan.submission_id` -- 404 if missing
5. Format wizard_data to plain text, **excluding `referenceUrl`**
6. Call OpenAI `gpt-4.1-mini` (temp 0.7, max_tokens 2000) with system + preview prompts
7. **Always** UPDATE `plans.preview_output` (overwrite, never cache/skip)
8. Return `{ success: true, build, mode: "preview", plan_id }`

### Hard constraints

- NO insert/upsert/create for leads, submissions, or plans
- NO idempotency -- always regenerate via OpenAI
- NO token check, NO verification check
- Preview-only (Output 1)

### Logging (new addition)

Structured JSON logs throughout, including two specific OpenAI debug logs:

- **Before OpenAI call**: log `{ fn, request_id, lead_id, step: "openai_request", prompt_length: <char count of user prompt> }`
- **After OpenAI call**: log `{ fn, request_id, lead_id, step: "openai_response", response_length: <char count of returned content>, duration_ms: <time for OpenAI call> }`

Content is never logged -- only lengths.

### CORS

- OPTIONS returns 204 with null body
- Dynamic origin: `framerlaunch.com`, `www.framerlaunch.com`, `framerlaunch.lovable.app`, `FRONTEND_URL`
- Allow-Headers includes `authorization, x-client-info, apikey, content-type, cache-control, pragma` + Supabase client headers

### Files

| File | Action |
|------|--------|
| `supabase/functions/generate-preview-v3/index.ts` | Create |
| `supabase/config.toml` | Auto-updated (`verify_jwt = false`) |

No other files touched.

### Technical notes

- Build tag: `"generate-preview-v3@1.0.0"`
- `Deno.serve()` pattern
- Service role key for DB access
- Prompts from `AI_SYSTEM_PROMPT` / `AI_PROMPT_OUTPUT_1` secrets with hardcoded fallbacks (log when falling back)
- All error responses include CORS headers + JSON `{ error, build }`
- No Zod -- manual UUID regex validation only

