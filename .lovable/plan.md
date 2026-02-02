

## Phase 4: "Plan Is Real" + Refinement Write Flow (Updated with Security)

This updated plan addresses three key concerns:
1. **Security**: Plan access token mechanism to protect OpenAI API
2. **Placeholder detection**: Safer check using NULL instead of string equality
3. **Persistence UX**: Return refinement data so chat persists after refresh

---

## Overview

| Component | Description |
|-----------|-------------|
| **DB Schema Change** | Add `plan_access_token_hash` column to `plans` table |
| **New Edge Functions** | `get-plan`, `generate-plan`, `submit-refinement` |
| **Updated Edge Function** | `verify-email` - mint plan access token after verification |
| **Frontend Updates** | `/plan` page uses token, displays persistent chat |
| **API Key Required** | `OPENAI_API_KEY` secret |

---

## Security Model: Plan Access Token

### Problem
If we only use `lead_id` for access, anyone who guesses a valid UUID can:
- Burn OpenAI credits by calling `generate-plan`
- Submit refinements to arbitrary plans

### Solution
Mint a one-time plan access token during email verification:

```text
User clicks verification link
        ↓
verify-email Edge Function validates token
        ↓
Generate plan_access_token (32 bytes hex = 64 chars)
        ↓
Store SHA-256 hash in plans.plan_access_token_hash
        ↓
Redirect to /plan?lead=<id>&token=<raw_token>
        ↓
Frontend stores token, uses it for all plan API calls
```

### Token Properties
- Raw token: 64 hex characters (32 bytes)
- Stored: SHA-256 hash only (same pattern as verification token)
- One token per plan
- No expiry (plan access is permanent once verified)

---

## 1. Database Schema Change

Add one column to `plans` table:

```sql
ALTER TABLE plans 
ADD COLUMN plan_access_token_hash text;
```

This is minimal and non-breaking - existing rows will have NULL.

---

## 2. Update verify-email Edge Function

**File:** `supabase/functions/verify-email/index.ts`

### Changes
After successful verification, before redirect:
1. Fetch or create the plan for this lead
2. Generate a new plan access token
3. Store the hash in `plans.plan_access_token_hash`
4. Include raw token in redirect URL

### Updated Redirect Flow
```typescript
// After verification succeeds...

// 1. Fetch latest plan for lead
const { data: plan } = await supabase
  .from("plans")
  .select("id")
  .eq("lead_id", lead.id)
  .order("created_at", { ascending: false })
  .limit(1)
  .single();

if (!plan) {
  // No plan exists yet - edge case, redirect without token
  return Response.redirect(`${frontendUrl}/plan?lead=${lead.id}`);
}

// 2. Generate plan access token (32 bytes = 64 hex chars)
const planTokenBytes = crypto.getRandomValues(new Uint8Array(32));
const planToken = Array.from(planTokenBytes)
  .map(b => b.toString(16).padStart(2, "0"))
  .join("");

// 3. Hash and store
const planTokenHash = await hashToken(planToken);
await supabase
  .from("plans")
  .update({ plan_access_token_hash: planTokenHash })
  .eq("id", plan.id);

// 4. Redirect with token
const redirectUrl = `${frontendUrl}/plan?lead=${lead.id}&token=${planToken}`;
```

---

## 3. Edge Function: get-plan (GET)

**File:** `supabase/functions/get-plan/index.ts`

### Request Format
```
GET /functions/v1/get-plan?lead=<uuid>&token=<plan_access_token>
```

### Authentication
- Requires both `lead` and `token` parameters
- Validates lead exists and is verified
- Validates token hash matches `plans.plan_access_token_hash`

### Response Shape (includes refinement for persistence)
```json
{
  "lead": {
    "id": "uuid",
    "email": "test@example.com",
    "verified": true,
    "stage": "plan_generated"
  },
  "plan": {
    "id": "uuid",
    "preview_output": "...",
    "full_output": "...",
    "is_generated": true,
    "created_at": "...",
    "updated_at": "..."
  },
  "refinement": {
    "user_input": "Can you add...",
    "ai_output": "Certainly, here's..."
  } | null
}
```

### Placeholder Detection (Safer Method)
Instead of checking exact string equality, check if content is NULL or empty:

```typescript
// Determine if plan needs generation
const isGenerated = !!(
  plan.preview_output && 
  plan.preview_output.length > 100 &&
  plan.full_output && 
  plan.full_output.length > 100
);
```

This is safer because:
- NULL = definitely not generated
- Empty = definitely not generated
- Less than 100 chars = definitely placeholder
- No dependency on specific placeholder text

### Key Logic
```typescript
// 1. Validate UUID format for lead
// 2. Validate token is 64 hex chars
// 3. Fetch lead by ID - return 404 if not found
// 4. Return 403 if lead.verified !== true
// 5. Hash the provided token
// 6. Fetch latest plan for lead
// 7. Compare plan.plan_access_token_hash with hashed token
//    - If no match: return 403 "Invalid access token"
// 8. Check if refinement exists for this plan
// 9. Return lead + plan + refinement (if exists)
```

---

## 4. Edge Function: generate-plan (POST)

**File:** `supabase/functions/generate-plan/index.ts`

### Request Format
```
POST /functions/v1/generate-plan
Body: { "lead_id": "<uuid>", "token": "<plan_access_token>" }
```

### Authentication
- Requires valid plan access token
- Same validation as get-plan

### Idempotency
If plan already has real content (is_generated = true), return existing plan without calling OpenAI.

### Key Logic
```typescript
// 1. Validate lead_id and token
// 2. Fetch lead - return 404 if not found
// 3. Return 403 if not verified
// 4. Hash token, fetch plan, validate token hash matches
// 5. Check if already generated (using safer check)
//    - If yes: return existing plan
// 6. Fetch latest submission for lead
// 7. Return 400 if no submission exists
// 8. Generate preview_output with OpenAI
// 9. Generate full_output with OpenAI
// 10. UPDATE plan with outputs
// 11. Update lead.stage to "plan_generated"
// 12. Return { success: true, plan: {...} }
```

### OpenAI Integration
```typescript
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const MODEL = "gpt-4.1-mini";

async function generateWithOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
```

### Prompt Engineering

**System Prompt:**
```
You are an expert website strategist and copywriter. You create detailed, actionable website plans based on business information provided by users.

Your outputs should be in Markdown format with clear headings and sections.
Use bold text for emphasis and bullet points for lists.
Be specific and actionable, not generic.
```

**Preview Output Prompt:**
```
Based on the following business information, create a PREVIEW of a website plan.
This preview should show approximately 30-50% of the full plan content.

Include these sections:
1. **Summary** - Brief overview of the recommended approach
2. **Recommended Structure** - Website type and key sections
3. **Primary Goal & CTA** - Main conversion objective

End with: "Unlock the full plan to see complete copy suggestions, SEO recommendations, and implementation roadmap."

Business Information:
{formatted wizard_data}
```

**Full Output Prompt:**
```
Based on the following business information, create a COMPLETE website plan.

Include ALL of these sections:

## Summary
Brief overview of the recommended approach.

## Website Type & Structure
- Recommended type (landing page vs multi-page)
- Page/section breakdown
- Navigation recommendations

## Page Content Outline
For each section: purpose, key elements, messaging approach.

## Copy Suggestions
- Hero headline and subheadline examples
- Primary CTA text options
- Key value propositions

## Conversion Optimization
- Trust signals to include
- Objection-handling strategies
- Social proof recommendations

## Recommended Features
{list selected features from wizard}

## SEO Quick Wins
- Title tag and meta description suggestions
- Key content themes

## Next Steps & Implementation
Two implementation paths:
1. **Framer Template Customization** ($299) - Fast implementation
2. **Custom Framer Website** ($899) - Fully custom build

Business Information:
{formatted wizard_data}
```

---

## 5. Edge Function: submit-refinement (POST)

**File:** `supabase/functions/submit-refinement/index.ts`

### Request Format
```
POST /functions/v1/submit-refinement
Body: { 
  "lead_id": "<uuid>", 
  "token": "<plan_access_token>",
  "message": "user refinement request" 
}
```

### Validation
- Token authentication (same as other endpoints)
- Message: non-empty, max 2000 characters

### One Refinement Limit
```typescript
// Check if refinement already exists for this plan
const { data: existingRefinement } = await supabaseAdmin
  .from("refinements")
  .select("id")
  .eq("plan_id", plan.id)
  .limit(1)
  .single();

if (existingRefinement) {
  return new Response(
    JSON.stringify({ error: "Refinement already submitted" }),
    { status: 409, headers: corsHeaders }
  );
}
```

### Refinement Prompt
```
You previously created this website plan:

{current full_output}

The user has requested the following refinement:

"{user_message}"

Please provide an updated response that:
1. Acknowledges their specific request
2. Explains what changes you've made
3. Provides any additional recommendations based on their input

Keep your response focused and actionable. Format in Markdown.
```

### Key Logic
```typescript
// 1. Validate lead_id, token, and message
// 2. Authenticate with token (same as generate-plan)
// 3. Fetch latest plan for lead
// 4. Check if refinement already exists → 409 Conflict
// 5. Generate refined output with OpenAI
// 6. INSERT row into refinements:
//    - plan_id
//    - user_input = message
//    - ai_output = refined response
// 7. UPDATE plan.full_output with refined content
// 8. Return { ai_output: "..." }
```

---

## 6. Update supabase/config.toml

```toml
[functions.get-plan]
verify_jwt = false

[functions.generate-plan]
verify_jwt = false

[functions.submit-refinement]
verify_jwt = false
```

---

## 7. Update /plan Page (FinalPlan.tsx)

### Token Handling
```typescript
const [searchParams] = useSearchParams();
const leadId = searchParams.get("lead");
const planToken = searchParams.get("token");

// Store token in state for API calls
const [accessToken, setAccessToken] = useState<string | null>(planToken);
```

### On Mount - Fetch Plan with Persistence
```typescript
useEffect(() => {
  const loadPlan = async () => {
    if (!leadId) {
      setPlanError("No lead ID provided");
      setPlanLoading(false);
      return;
    }

    if (!accessToken) {
      setPlanError("Access denied. Please use the link from your verification email.");
      setPlanLoading(false);
      return;
    }

    // 1. Fetch existing plan
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-plan?lead=${leadId}&token=${accessToken}`
    );

    if (response.status === 403) {
      setPlanError("Access denied. Please use the link from your verification email.");
      setPlanLoading(false);
      return;
    }

    if (response.status === 404) {
      setPlanError("Plan not found");
      setPlanLoading(false);
      return;
    }

    const data = await response.json();

    // 2. Check if plan needs generation
    if (!data.plan.is_generated) {
      setGeneratingPlan(true);
      
      const genResponse = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-plan`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead_id: leadId, token: accessToken }),
        }
      );

      if (!genResponse.ok) {
        setPlanError("Failed to generate plan. Please try again.");
        setPlanLoading(false);
        return;
      }

      // Re-fetch with generated content
      const refreshResponse = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-plan?lead=${leadId}&token=${accessToken}`
      );
      const refreshData = await refreshResponse.json();
      data.plan = refreshData.plan;
      data.refinement = refreshData.refinement;
      
      setGeneratingPlan(false);
    }

    // 3. Build message history from stored data
    const initialMessages: Message[] = [
      { role: "assistant", content: data.plan.full_output }
    ];

    // 4. If refinement exists, add to history
    if (data.refinement) {
      initialMessages.push(
        { role: "user", content: data.refinement.user_input },
        { role: "assistant", content: data.refinement.ai_output }
      );
      setHasReplied(true);
    }

    setMessages(initialMessages);
    setPlanLoading(false);
  };

  loadPlan();
}, [leadId, accessToken]);
```

### Refinement Submission with Token
```typescript
const handleSendMessage = async () => {
  if (!userMessage.trim() || hasReplied || !accessToken) return;

  setIsSubmittingRefinement(true);

  // Add user message optimistically
  setMessages((prev) => [
    ...prev,
    { role: "user", content: userMessage },
  ]);

  try {
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-refinement`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead_id: leadId,
          token: accessToken,
          message: userMessage,
        }),
      }
    );

    if (response.status === 409) {
      toast({
        title: "Refinement already submitted",
        description: "You can only submit one refinement request.",
        variant: "destructive",
      });
      setHasReplied(true);
      return;
    }

    if (response.status === 403) {
      toast({
        title: "Access denied",
        description: "Please use the link from your verification email.",
        variant: "destructive",
      });
      return;
    }

    if (!response.ok) {
      throw new Error("Failed to submit refinement");
    }

    const data = await response.json();

    // Add AI response
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: data.ai_output },
    ]);

    setUserMessage("");
    setHasReplied(true);

  } catch (error) {
    toast({
      title: "Failed to submit refinement",
      description: "Please try again.",
      variant: "destructive",
    });
    // Remove optimistically added user message
    setMessages((prev) => prev.slice(0, -1));
  } finally {
    setIsSubmittingRefinement(false);
  }
};
```

### UI States
- **Loading**: Show spinner while fetching plan
- **Generating**: Show "Generating your plan..." while calling OpenAI
- **Error**: Show error message with appropriate guidance
- **No Token**: Show "Please use the link from your verification email"

---

## File Changes Summary

| File | Action | Description |
|------|--------|-------------|
| DB Migration | Create | Add `plan_access_token_hash` column to plans |
| `supabase/functions/verify-email/index.ts` | Update | Mint plan access token on verification |
| `supabase/functions/get-plan/index.ts` | Create | Fetch plan with token auth + refinement |
| `supabase/functions/generate-plan/index.ts` | Create | Generate real outputs with OpenAI |
| `supabase/functions/submit-refinement/index.ts` | Create | Handle refinement submission |
| `supabase/config.toml` | Update | Add 3 new function configs |
| `src/pages/FinalPlan.tsx` | Update | Use token, persistent chat, loading states |

---

## Security Checklist

| Check | Implementation |
|-------|----------------|
| Plan access token required | All plan endpoints require valid token |
| Token stored as hash | Only SHA-256 hash in database |
| Token minted once | On email verification only |
| OpenAI key server-side | Only in edge functions |
| UUID validation | All functions validate format |
| Refinement limit | submit-refinement checks for existing |
| No RLS changes | All access via edge functions |

---

## Testing Plan

1. **Token Security Test**
   - Try calling `/get-plan` without token → 403
   - Try calling `/generate-plan` without token → 403
   - Try calling with invalid token → 403
   - Try calling with valid token → 200

2. **End-to-End Flow Test**
   - Complete wizard → verify email
   - Verify redirect includes `?lead=...&token=...`
   - Verify plan loads and generates
   - Refresh page → verify chat history persists

3. **Refinement Test**
   - Submit refinement → verify AI response
   - Refresh page → verify refinement shows
   - Try second refinement → verify blocked

4. **Admin View Test**
   - Verify admin can still see all plan data
   - Verify refinements show in admin

5. **Public Funnel Unchanged**
   - Wizard, analysis, preview still work
   - Email verification still works

---

## Error Responses

| Endpoint | Status | Condition |
|----------|--------|-----------|
| All | 400 | Invalid UUID or token format |
| All | 403 | Invalid/missing token |
| All | 404 | Lead not found |
| get-plan | 403 | Lead not verified |
| submit-refinement | 409 | Refinement already exists |
| generate-plan | 400 | No submission data |
| All | 500 | OpenAI API error (logged) |

