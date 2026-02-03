

## Phase 1: Move AI Generation Trigger to Wizard CTA (Final)

### Overview

This phase decouples AI generation from email submission. The first AI call (preview generation) will run immediately when the user clicks "Generate my website plan" on the wizard, rather than waiting for email verification.

---

### Architecture Changes

```text
TARGET FLOW:
+------------------+     +-------------+     +------------------+     +-------------------+
| Wizard CTA       | --> | /analysis   | --> | /preview         | --> | Email Submit      |
| (reuses or       |     | (fixed 10s  |     | (polls/loads     |     | (updates lead     |
| generates UUID,  |     | timer, then |     | preview_output,  |     | email + sends     |
| calls generate-  |     | redirect)   |     | shows content)   |     | verification)     |
| preview)         |     |             |     |                  |     |                   |
+------------------+     +-------------+     +------------------+     +-------------------+
       |
[AI RUNS HERE - creates lead, submission, plan + generates preview_output]
[IDEMPOTENT - if preview already exists, returns cached result]
```

---

### Key Fixes Applied

#### Fix 1: Reuse Existing lead_id

**Problem:** Original plan generated new UUID on every CTA submit, causing duplicate leads.

**Solution:** Check localStorage first, only generate if missing:
```typescript
// In MultiStepForm.tsx
let leadId = localStorage.getItem("preview_lead_id");
if (!leadId) {
  leadId = crypto.randomUUID();
  localStorage.setItem("preview_lead_id", leadId);
}
```

This ensures:
- Same session reuses same lead_id
- Refresh + re-submit uses existing lead
- Only explicit reset (clearing localStorage or new session) creates new lead

#### Fix 2: Idempotent/Budget-Safe AI Generation

**Problem:** Without protection, users could spam CTA and trigger unlimited AI calls.

**Solution:** Check if preview_output already exists before calling AI:
```typescript
// In generate-preview edge function
// After fetching/upserting plan, check if preview already exists
if (plan.preview_output && plan.preview_output.length > 100) {
  // Already generated - return cached result, skip AI
  return { ok: true, lead_id, cached: true };
}

// Only call AI if preview_output is null/empty
const aiResult = await generateWithOpenAI(wizardData);
// Update plan with result
```

This ensures:
- First call generates and saves preview
- Subsequent calls return immediately without AI cost
- Abuse protection without rate limiting complexity

---

### New Edge Function: `generate-preview`

**Input:**
```typescript
interface RequestBody {
  lead_id: string;       // Client-provided UUID (reused from localStorage)
  wizard_data: object;   // Complete wizard answers snapshot
  source?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer?: string;
}
```

**Process:**
1. Validate `lead_id` is valid UUID format
2. Upsert lead by `lead_id` (email = NULL initially)
3. Upsert submission linked to lead with `wizard_data` snapshot
4. Upsert plan row linked to lead
5. **IDEMPOTENCY CHECK:** If `plan.preview_output` already has content (> 100 chars), return immediately without AI call
6. Only if no preview exists: Call OpenAI to generate preview output
7. Update plan with generated `preview_output`
8. Return `{ ok: true, lead_id, cached: boolean }`

**Response:**
```typescript
interface Response {
  ok: boolean;
  lead_id: string;
  cached: boolean;  // true if returned existing preview, false if newly generated
}
```

---

### Files to Create

#### 1. `supabase/functions/generate-preview/index.ts`

New edge function structure:
- CORS headers (standard pattern)
- Zod validation for request body
- UUID format validation for lead_id
- Supabase client with service role
- Upsert lead (email=NULL, stage='wizard_submitted')
- Upsert submission with wizard_data
- Upsert plan with lead_id + submission_id
- **Idempotency check:** If preview_output exists and length > 100, return cached
- OpenAI call using existing prompt pattern from generate-plan
- Update plan.preview_output
- Structured logging throughout
- Return { ok, lead_id, cached }

---

### Files to Modify

#### 1. `src/components/MultiStepForm.tsx`

**Changes:**
- Check localStorage for existing lead_id before generating new one
- Add loading state during submission
- Call generate-preview with lead_id + wizard_data
- Navigate to /analysis after completion

```typescript
const handleSubmit = async () => {
  setIsSubmitting(true);
  
  // Reuse existing lead_id or generate new one
  let leadId = localStorage.getItem("preview_lead_id");
  if (!leadId) {
    leadId = crypto.randomUUID();
    localStorage.setItem("preview_lead_id", leadId);
  }
  
  // Store wizard data for fallback
  localStorage.setItem("wizard_data", JSON.stringify(formData));
  
  try {
    await supabase.functions.invoke("generate-preview", {
      body: {
        lead_id: leadId,
        wizard_data: formData,
        source: "wizard",
        referrer: document.referrer || "",
      },
    });
  } catch (error) {
    console.error("Generate preview error:", error);
    // Continue anyway - graceful degradation
  }
  
  navigate("/analysis");
  setIsSubmitting(false);
};
```

#### 2. `src/pages/Analysis.tsx`

**Minimal changes:**
- Keep existing 10-second timer
- Update redirect to include lead_id from localStorage

```typescript
// Change redirect to include lead_id
const leadId = localStorage.getItem("preview_lead_id");
navigate(leadId ? `/preview?lead=${leadId}` : "/preview");
```

#### 3. `src/pages/PlanPreview.tsx`

**Changes:**
- Add loading state while fetching preview
- Poll get-preview endpoint if preview_output is null
- Update email submit to use lead_id (no wizard_data)

```typescript
// Polling logic
useEffect(() => {
  const leadId = searchParams.get("lead") || localStorage.getItem("preview_lead_id");
  if (!leadId) return;
  
  let pollCount = 0;
  const maxPolls = 15; // 30 seconds max
  
  const poll = async () => {
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-preview?lead=${leadId}`
    );
    const data = await response.json();
    
    if (data.preview_output) {
      setPreviewContent(data.preview_output);
      setIsLoading(false);
    } else if (pollCount < maxPolls) {
      pollCount++;
      setTimeout(poll, 2000);
    } else {
      setIsLoading(false); // Timeout, show placeholder
    }
  };
  
  setIsLoading(true);
  poll();
}, []);

// Email submit - simplified
const handleEmailSubmit = async () => {
  const leadId = searchParams.get("lead") || localStorage.getItem("preview_lead_id");
  
  await supabase.functions.invoke("request-verification", {
    body: {
      lead_id: leadId,  // Use existing lead
      email: email.trim().toLowerCase(),
    },
  });
};
```

#### 4. `supabase/functions/get-preview/index.ts`

**Changes:**
- Remove verification requirement (line 55-60)
- Allow fetching preview for any valid, non-deleted lead
- Preview is teaser content, safe before email verification

```typescript
// REMOVE this block:
if (!lead.verified) {
  return new Response(JSON.stringify({ error: "Please verify your email first" }), ...);
}
```

#### 5. `supabase/functions/request-verification/index.ts`

**Changes:**
- Add branch for lead_id-based flow (new)
- If lead_id provided: update email + send verification only
- If wizard_data provided: legacy flow (backward compatibility)

```typescript
// At start of try block, check for lead_id
if (body.lead_id && !body.wizard_data) {
  // New flow: lead already exists from wizard CTA
  // Just update email and send verification
  
  const { data: existingLead, error: leadError } = await supabase
    .from("leads")
    .update({ 
      email: normalizedEmail,
      updated_at: new Date().toISOString()
    })
    .eq("id", body.lead_id)
    .select("id")
    .single();
  
  if (leadError || !existingLead) {
    return error response;
  }
  
  // Generate token, update lead, send email
  // ... existing token + email logic
  
  return { ok: true, lead_id: body.lead_id };
}

// Existing wizard_data flow continues below...
```

#### 6. `supabase/config.toml`

**Add new function:**
```toml
[functions.generate-preview]
verify_jwt = false
```

---

### Database Flow

**On Wizard CTA submit:**
1. Client checks localStorage for existing lead_id, generates if missing
2. `generate-preview` upserts:
   - `leads` row: id=lead_id, email=NULL, verified=false, stage='wizard_submitted'
   - `submissions` row: lead_id=lead_id, wizard_data=snapshot
   - `plans` row: lead_id=lead_id, submission_id=submission.id
3. **Idempotency check:** If plan.preview_output exists, return cached
4. Otherwise: AI generates preview, updates plan.preview_output

**On Email submit in /preview:**
1. `request-verification` with lead_id + email
2. Updates `leads.email` for existing lead
3. Generates verification token, sends email
4. No AI generation, no plan changes

---

### Idempotency Summary

| Scenario | Behavior |
|----------|----------|
| First CTA click | Generate new lead_id, create records, call AI |
| Same session re-click | Reuse lead_id, upsert records, return cached preview |
| Page refresh + CTA | Reuse lead_id from localStorage, return cached |
| New browser session | Generate new lead_id, new records, new AI call |
| Spam protection | preview_output check prevents duplicate AI calls |

---

### Error Handling

- If `generate-preview` fails: navigate to /analysis anyway, /preview shows placeholder
- If `get-preview` polling times out: show placeholder content
- If email submit fails: show error message, allow retry
- Graceful degradation maintains UX on API errors

---

### Acceptance Criteria

1. After clicking wizard CTA (before email):
   - Lead created in database with email=NULL
   - Submission created with wizard_data
   - Plan row created with lead_id
   - preview_output populated with AI content (or cached if exists)

2. Repeated CTA clicks (same session):
   - Same lead_id reused
   - No duplicate AI calls
   - Returns cached preview immediately

3. After submitting email:
   - Lead updated with email
   - Verification email sent
   - No new AI generation
   - preview_output unchanged

4. /preview fetches correct plan by lead_id from URL/localStorage

---

### Out of Scope (Phase 2+)

- UI/UX changes to preview page layout
- Gating logic modifications
- Full output (Output 2) generation timing
- Progress indicators during AI generation

