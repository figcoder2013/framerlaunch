

## Create `edge-health` Edge Function

A lightweight health-check endpoint at `supabase/functions/edge-health/index.ts`.

### Behavior

- **OPTIONS** returns 204 with CORS + no-store headers
- **GET / POST** returns 200 with JSON: `{ ok, fn, build, request_id, method, ts }`
- Any other method returns 405

### Response headers (all responses)

| Header | Value |
|--------|-------|
| `x-build-tag` | `edge-health@1.0.0` |
| `x-request-id` | UUID per request |
| `Cache-Control` | `no-store, max-age=0` |
| `Pragma` | `no-cache` |
| `Expires` | `0` |

### CORS

- Dynamic origin matching: `framerlaunch.com`, `www.framerlaunch.com`, `framerlaunch.lovable.app`, `FRONTEND_URL` env
- `Access-Control-Allow-Headers`: `authorization, x-client-info, apikey, content-type, cache-control, pragma` + Supabase client headers
- `Access-Control-Expose-Headers`: `x-build-tag, x-request-id`

### Files

| File | Action |
|------|--------|
| `supabase/functions/edge-health/index.ts` | Create |
| `supabase/config.toml` | Auto-updated (`verify_jwt = false`) |

No other files touched.

### Technical notes

- `Deno.serve()` pattern
- No database calls, no secrets needed
- Pure liveness check

