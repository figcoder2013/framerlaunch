

## Fix: /plan Access Denied Despite Valid Email Verification Link

### Root Cause

The bug occurs because:
1. `verify-email` updates `plan_access_token_hash` on a specific plan (by `plan.id`)
2. `get-plan` fetches the "latest plan" by `lead_id` with `order("created_at", { ascending: false })`
3. If a new plan is created between verification and access, or if there are multiple plans, they may not match
4. Additionally, `verify-email` doesn't verify the hash update succeeded before redirecting

### Solution (Option B - Include plan ID in redirect)

This is the more robust approach:
1. **verify-email**: Include `plan` ID in redirect URL
2. **get-plan**: Accept optional `plan` param to fetch that exact plan
3. **get-plan**: Fall back to latest plan if no `plan` param (backwards compatibility)
4. **verify-email**: Verify atomic update succeeded before redirecting

---

### Files to Modify

| File | Action |
|------|--------|
| `supabase/functions/verify-email/index.ts` | Add plan ID to redirect URL, verify update atomically |
| `supabase/functions/get-plan/index.ts` | Accept `plan` param to fetch specific plan, add debug logging |

---

### 1. Backend: verify-email/index.ts

#### A. Update redirect URL to include plan ID (line 188)

**Current:**
```typescript
redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}&token=${planAccessToken}`;
```

**Updated:**
```typescript
redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}&plan=${encodeURIComponent(plan.id)}&token=${planAccessToken}`;
```

#### B. Make plan update atomic with verification (lines 176-180)

**Current:**
```typescript
const { error: planUpdateError } = await supabase
  .from("plans")
  .update({ plan_access_token_hash: planAccessTokenHash })
  .eq("id", plan.id);
```

**Updated:**
```typescript
const { data: updatedPlan, error: planUpdateError } = await supabase
  .from("plans")
  .update({ plan_access_token_hash: planAccessTokenHash })
  .eq("id", plan.id)
  .select("id, plan_access_token_hash")
  .maybeSingle();

if (planUpdateError || !updatedPlan) {
  log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "plan_token_update", status: "error", message: `Failed to store plan access token: ${planUpdateError?.message || "No row returned"}`, code: 500 });
  redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`;
} else if (updatedPlan.plan_access_token_hash !== planAccessTokenHash) {
  log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "plan_token_update", status: "error", message: "Plan access token hash mismatch after update", code: 500 });
  redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`;
} else {
  log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "plan_token_minted", status: "info", message: `Plan access token minted for plan ${plan.id}` });
  redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}&plan=${encodeURIComponent(plan.id)}&token=${planAccessToken}`;
}
```

---

### 2. Backend: get-plan/index.ts

#### A. Extract plan param from URL (after line 77)

```typescript
const planId = url.searchParams.get("plan");
```

#### B. Add plan ID validation (after token validation, line 95)

```typescript
// Validate plan ID format if provided
if (planId && !uuidRegex.test(planId)) {
  log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "validate_plan", status: "error", message: "Invalid plan ID format", code: 400, duration_ms: Date.now() - startTime });
  return new Response(JSON.stringify({ error: "Invalid plan ID format" }), {
    status: 400,
    headers: responseHeaders,
  });
}
```

#### C. Replace plan fetch logic (lines 138-153)

**Current:**
```typescript
const { data: plan, error: planError } = await supabase
  .from("plans")
  .select("id, preview_output, full_output, plan_access_token_hash, created_at, updated_at")
  .eq("lead_id", leadId)
  .order("created_at", { ascending: false })
  .limit(1)
  .single();
```

**Updated (fetch by plan ID if provided, else latest):**
```typescript
let plan;
let planError;

if (planId) {
  // Fetch specific plan by ID (ensures we get the exact plan the token was minted for)
  const result = await supabase
    .from("plans")
    .select("id, preview_output, full_output, plan_access_token_hash, created_at, updated_at, lead_id")
    .eq("id", planId)
    .maybeSingle();
  
  plan = result.data;
  planError = result.error;
  
  // Verify the plan belongs to the lead
  if (plan && plan.lead_id !== leadId) {
    log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: planId, step: "plan_ownership", status: "error", message: "Plan does not belong to lead", code: 403, duration_ms: Date.now() - startTime });
    return new Response(JSON.stringify({ error: "Access denied. Plan does not belong to this lead." }), {
      status: 403,
      headers: responseHeaders,
    });
  }
} else {
  // Fallback: fetch latest plan for lead (backwards compatibility)
  const result = await supabase
    .from("plans")
    .select("id, preview_output, full_output, plan_access_token_hash, created_at, updated_at")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  
  plan = result.data;
  planError = result.error;
}

if (planError) {
  log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: planId || "latest", step: "fetch_plan", status: "error", message: `Plan fetch error: ${planError.message}`, code: 500, duration_ms: Date.now() - startTime });
  return new Response(JSON.stringify({ error: "Failed to fetch plan" }), {
    status: 500,
    headers: responseHeaders,
  });
}

if (!plan) {
  log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: planId || "latest", step: "fetch_plan", status: "error", message: "Plan not found", code: 404, duration_ms: Date.now() - startTime });
  return new Response(JSON.stringify({ error: "Plan not found" }), {
    status: 404,
    headers: responseHeaders,
  });
}
```

#### D. Add debug logging for token validation (before line 156)

```typescript
// Debug: Log token validation details (safe - only hash prefixes, never raw token)
const storedHashExists = !!plan.plan_access_token_hash;
const storedHashPrefix = plan.plan_access_token_hash?.substring(0, 8) || "null";
const providedHashPrefix = tokenHash.substring(0, 8);

log({ 
  fn: "get-plan", 
  ts: new Date().toISOString(), 
  request_id: requestId, 
  lead_id: leadId, 
  plan_id: plan.id, 
  step: "token_debug", 
  status: "info", 
  message: `Token check: stored_exists=${storedHashExists}, stored_prefix=${storedHashPrefix}, provided_prefix=${providedHashPrefix}, match=${plan.plan_access_token_hash === tokenHash}` 
});
```

#### E. Enhance token mismatch error logging (line 157)

```typescript
if (plan.plan_access_token_hash !== tokenHash) {
  log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "token_match", status: "error", message: `Token mismatch: stored_prefix=${storedHashPrefix}, provided_prefix=${providedHashPrefix}`, code: 403, duration_ms: Date.now() - startTime });
  return new Response(JSON.stringify({ error: "Access denied. Invalid access token." }), {
    status: 403,
    headers: responseHeaders,
  });
}
```

---

### Technical Flow After Fix

```text
verify-email:
    │
    ├── Find lead by verification_token_hash
    │
    ├── Mark lead as verified
    │
    ├── Fetch latest plan for lead
    │
    ├── Generate plan access token, hash it
    │
    ├── ATOMIC update plan with hash + verify returned
    │       │
    │       └── Mismatch → Redirect without token
    │
    └── Redirect to /plan?lead=<lead>&plan=<plan.id>&token=<raw_token>


get-plan:
    │
    ├── Extract lead, plan (optional), token from URL
    │
    ├── Validate lead exists and is verified
    │
    ├── If plan param provided:
    │       │
    │       ├── Fetch that exact plan by ID
    │       │
    │       └── Verify it belongs to the lead
    │
    ├── Else: Fetch latest plan for lead (fallback)
    │
    ├── Hash provided token with SHA-256
    │
    ├── Log token debug info (safe prefixes only)
    │
    ├── Compare hashed token === plan.plan_access_token_hash
    │       │
    │       └── Mismatch → 403 Access Denied
    │
    └── Return plan data
```

---

### Key Fixes

| Issue | Fix |
|-------|-----|
| Plan mismatch between verify-email and get-plan | Include `plan` ID in redirect URL |
| get-plan fetches wrong plan | Accept `plan` param to fetch exact plan by ID |
| Token update not verified | Use atomic `.select().maybeSingle()` to confirm update |
| No debug info for token mismatch | Add safe logging with hash prefixes |
| `.single()` vs `.maybeSingle()` | Use `.maybeSingle()` to avoid errors when no rows |

---

### Acceptance Tests

| Test | Expected Result |
|------|-----------------|
| Click verification link from email | `/plan` loads successfully with plan content |
| URL contains `?lead=...&plan=...&token=...` | Plan fetched by exact ID, token validated |
| Token hash matches stored hash | Plan displayed |
| Token hash mismatch | 403 Access Denied with debug log |
| Plan ID doesn't belong to lead | 403 Access Denied |
| Old links without `plan` param | Fall back to latest plan (backwards compatible) |

