

## Phase 2: Admin Dashboard - Leads List (Updated Plan)

This updated plan addresses two issues before implementation:
1. Reliable frontend request pattern for query params
2. Correct refinements count query based on actual schema

---

## Fix 1: Frontend Request Pattern

### Problem
`supabase.functions.invoke()` does not natively support query parameters. The existing codebase uses it only for POST-style requests with `body`.

### Solution
Use direct `fetch()` to the edge function URL with query parameters. This is the standard pattern shown in Supabase documentation and works reliably.

### Implementation Pattern

```typescript
// Get session and construct URL
const { data: { session } } = await supabase.auth.getSession();
if (!session) {
  navigate("/admin");
  return;
}

// Build URL with query params
const params = new URLSearchParams({
  page: page.toString(),
  page_size: pageSize.toString(),
  sort: "created_at",
  order: "desc",
});

if (debouncedSearch) params.set("search", debouncedSearch);
if (verifiedFilter !== "all") params.set("verified", verifiedFilter);
if (stageFilter !== "all") params.set("stage", stageFilter);

// Use VITE env variable for URL (already available in project)
const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-leads?${params.toString()}`;

const response = await fetch(functionUrl, {
  method: "GET",
  headers: {
    "Authorization": `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
  },
});

if (response.status === 401 || response.status === 403) {
  await supabase.auth.signOut();
  navigate("/admin");
  return;
}

const data = await response.json();
```

This approach:
- Uses `VITE_SUPABASE_URL` which is already configured in `.env`
- Passes query parameters reliably via URL
- Handles auth headers correctly
- Matches patterns used in curl examples from Supabase docs

---

## Fix 2: Refinements Count Query

### Actual Schema (Verified)

```typescript
// refinements table has these columns:
{
  id: string;
  plan_id: string;      // FK to plans.id
  user_input: string;
  ai_output: string;
  created_at: string;
}

// plans table has these columns:
{
  id: string;
  lead_id: string;      // FK to leads.id
  submission_id: string;
  // ... other fields
}
```

**Key finding**: `refinements` has NO `lead_id` column. It only has `plan_id`.

### Correct Query Strategy

To count refinements per lead, we must join through plans:

```
refinements.plan_id → plans.id → plans.lead_id = lead.id
```

### Edge Function Implementation

```typescript
// For each lead, get refinements count via plans
// Option A: Separate query per lead (simpler, works with Supabase client)
const { count: refinementsCount } = await supabaseAdmin
  .from("refinements")
  .select("id", { count: "exact", head: true })
  .in("plan_id", planIds); // where planIds are plans for this lead

// Option B: More efficient - batch approach
// 1. Get all plan IDs for all leads in current page
const leadIds = leads.map(l => l.id);

const { data: plans } = await supabaseAdmin
  .from("plans")
  .select("id, lead_id")
  .in("lead_id", leadIds);

// 2. Get all refinements for those plans
const planIds = plans.map(p => p.id);

const { data: refinements } = await supabaseAdmin
  .from("refinements")
  .select("id, plan_id")
  .in("plan_id", planIds);

// 3. Map refinements count back to leads
const refinementsCountByLead = {};
for (const ref of refinements) {
  const plan = plans.find(p => p.id === ref.plan_id);
  if (plan) {
    refinementsCountByLead[plan.lead_id] = 
      (refinementsCountByLead[plan.lead_id] || 0) + 1;
  }
}
```

I will use Option B (batch approach) for efficiency - it requires only 2 additional queries regardless of page size.

---

## Updated Edge Function Logic

**File:** `supabase/functions/admin-leads/index.ts`

```typescript
// 1. Parse query params from URL
const url = new URL(req.url);
const page = parseInt(url.searchParams.get("page") || "1");
const pageSize = parseInt(url.searchParams.get("page_size") || "20");
const search = url.searchParams.get("search") || "";
const verified = url.searchParams.get("verified"); // "true" | "false" | null
const stage = url.searchParams.get("stage") || "";
const sort = url.searchParams.get("sort") || "created_at";
const order = url.searchParams.get("order") || "desc";

// 2. Auth check (same as admin-check)
// ... validate JWT, check admin_users ...

// 3. Build leads query
let query = supabaseAdmin.from("leads").select("*", { count: "exact" });

if (search) {
  query = query.ilike("email", `%${search}%`);
}
if (verified === "true") {
  query = query.eq("verified", true);
} else if (verified === "false") {
  query = query.eq("verified", false);
}
if (stage && stage !== "all") {
  query = query.eq("stage", stage);
}

// 4. Apply sorting and pagination
query = query.order(sort, { ascending: order === "asc" });
query = query.range((page - 1) * pageSize, page * pageSize - 1);

const { data: leads, count: total, error } = await query;

// 5. Get counts for each lead (batch approach)
const leadIds = leads.map(l => l.id);

// Submissions count
const { data: submissions } = await supabaseAdmin
  .from("submissions")
  .select("id, lead_id")
  .in("lead_id", leadIds);

// Contacts count
const { data: contacts } = await supabaseAdmin
  .from("contacts")
  .select("id, lead_id")
  .in("lead_id", leadIds);

// Plans (for has_plan AND refinements join)
const { data: plans } = await supabaseAdmin
  .from("plans")
  .select("id, lead_id")
  .in("lead_id", leadIds);

// Refinements count (via plan_id)
const planIds = plans?.map(p => p.id) || [];
const { data: refinements } = planIds.length > 0 
  ? await supabaseAdmin
      .from("refinements")
      .select("id, plan_id")
      .in("plan_id", planIds)
  : { data: [] };

// 6. Map counts to leads
const leadsWithCounts = leads.map(lead => {
  const leadPlans = plans?.filter(p => p.lead_id === lead.id) || [];
  const leadPlanIds = leadPlans.map(p => p.id);
  
  return {
    ...lead,
    submissions_count: submissions?.filter(s => s.lead_id === lead.id).length || 0,
    contacts_count: contacts?.filter(c => c.lead_id === lead.id).length || 0,
    has_plan: leadPlans.length > 0,
    refinements_count: refinements?.filter(r => leadPlanIds.includes(r.plan_id)).length || 0,
  };
});

// 7. Return response
return new Response(JSON.stringify({
  page,
  page_size: pageSize,
  total: total || 0,
  leads: leadsWithCounts,
}), {
  status: 200,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});
```

---

## File Changes Summary (Same as Before)

| File | Action | Description |
|------|--------|-------------|
| `supabase/functions/admin-leads/index.ts` | Create | New edge function with correct query logic |
| `supabase/config.toml` | Update | Add admin-leads function config |
| `src/pages/AdminDashboard.tsx` | Update | Use fetch() with query params |
| `src/hooks/use-debounce.ts` | Create | Debounce hook for search |
| `src/types/admin.ts` | Create | TypeScript types for admin data |

---

## Summary of Fixes

| Issue | Original Plan | Fixed Plan |
|-------|---------------|------------|
| Frontend query params | Vague `invoke` with comment | Direct `fetch()` with full URL |
| Refinements count | Assumed `lead_id` column | Join through `plans.plan_id` |

---

## Testing Verification

After implementation, verify:

1. **Refinements count works**: If a lead has a plan with refinements, count shows correctly
2. **Refinements count = 0**: If lead has no plan, or plan has no refinements, shows 0
3. **Query params work**: Search/filter/pagination all update URL and fetch correctly
4. **Auth errors handled**: 401/403 redirect to login

---

## What Stays the Same

- All other Phase 2 scope (table columns, actions, pagination UI)
- Security model (JWT + admin check)
- No database changes
- No RLS changes
- No changes to public routes

