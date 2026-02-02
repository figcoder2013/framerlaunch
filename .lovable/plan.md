

## Phase 3: Lead Detail Page Implementation

This plan adds a new admin detail page at `/admin/lead/:id` where you can view all data for a single lead in one place, eliminating manual searching across tables.

---

## Overview

| Component | Description |
|-----------|-------------|
| New Edge Function | `admin-lead-detail` - GET endpoint returning full lead data |
| New Page | `AdminLeadDetail.tsx` at route `/admin/lead/:id` |
| Dashboard Update | Add "View" action button to navigate to detail page |
| No Database Changes | Uses existing tables with service role access |

---

## 1. Edge Function: admin-lead-detail

**File:** `supabase/functions/admin-lead-detail/index.ts`

### Request Format

```
GET /functions/v1/admin-lead-detail?lead=<uuid>
```

### Authentication Flow

Same pattern as `admin-leads`:
1. Extract Bearer token from Authorization header
2. Validate user with `supabase.auth.getUser()`
3. Check admin status in `admin_users` table using service role
4. Return 401 if no/invalid token, 403 if not admin

### Validation

- Validate `lead` param is a valid UUID format (regex check)
- Return 400 if invalid UUID
- Return 404 if lead not found

### Data Fetching Strategy

```typescript
// 1. Fetch lead by ID
const { data: lead } = await supabaseAdmin
  .from("leads")
  .select("*")
  .eq("id", leadId)
  .single();

// 2. Fetch latest submission for this lead
const { data: submission } = await supabaseAdmin
  .from("submissions")
  .select("*")
  .eq("lead_id", leadId)
  .order("created_at", { ascending: false })
  .limit(1)
  .single();

// 3. Fetch latest plan for this lead
const { data: plan } = await supabaseAdmin
  .from("plans")
  .select("*")
  .eq("lead_id", leadId)
  .order("created_at", { ascending: false })
  .limit(1)
  .single();

// 4. If plan exists, fetch refinements for that plan
let refinements = [];
if (plan) {
  const { data } = await supabaseAdmin
    .from("refinements")
    .select("*")
    .eq("plan_id", plan.id)
    .order("created_at", { ascending: true });
  refinements = data || [];
}

// 5. Fetch contacts for this lead
const { data: contacts } = await supabaseAdmin
  .from("contacts")
  .select("*")
  .eq("lead_id", leadId)
  .order("created_at", { ascending: false });
```

### Response Shape

```json
{
  "lead": {
    "id": "uuid",
    "email": "test@example.com",
    "verified": true,
    "stage": "plan_generated",
    "source": null,
    "referrer": null,
    "utm_source": null,
    "utm_medium": null,
    "utm_campaign": null,
    "created_at": "2025-01-15T10:00:00Z",
    "updated_at": "2025-01-15T12:00:00Z"
  },
  "submission": {
    "id": "uuid",
    "lead_id": "uuid",
    "wizard_data": { ... },
    "created_at": "2025-01-15T10:05:00Z"
  } | null,
  "plan": {
    "id": "uuid",
    "lead_id": "uuid",
    "submission_id": "uuid",
    "preview_output": "...",
    "full_output": "...",
    "created_at": "2025-01-15T10:10:00Z",
    "updated_at": "2025-01-15T10:10:00Z"
  } | null,
  "refinements": [
    {
      "id": "uuid",
      "plan_id": "uuid",
      "user_input": "Can you add more about...",
      "ai_output": "Certainly, here's the updated...",
      "created_at": "2025-01-15T10:15:00Z"
    }
  ],
  "contacts": [
    {
      "id": "uuid",
      "lead_id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "message": "I'm interested in...",
      "created_at": "2025-01-15T11:00:00Z"
    }
  ]
}
```

### Error Responses

| Status | Condition | Response |
|--------|-----------|----------|
| 400 | Invalid UUID format | `{ "error": "Invalid lead ID format" }` |
| 401 | Missing/invalid token | `{ "error": "Unauthorized" }` |
| 403 | Not admin | `{ "error": "Forbidden" }` |
| 404 | Lead not found | `{ "error": "Lead not found" }` |
| 500 | Server error | `{ "error": "Internal server error" }` |

---

## 2. Update supabase/config.toml

Add the new function configuration:

```toml
[functions.admin-lead-detail]
verify_jwt = false
```

---

## 3. Add TypeScript Types

**File:** `src/types/admin.ts` (update existing file)

```typescript
// Add these new interfaces

export interface Submission {
  id: string;
  lead_id: string;
  wizard_data: Record<string, unknown>;
  created_at: string;
}

export interface Plan {
  id: string;
  lead_id: string;
  submission_id: string;
  preview_output: string | null;
  full_output: string | null;
  model: string | null;
  prompt_version: string;
  created_at: string;
  updated_at: string;
}

export interface Refinement {
  id: string;
  plan_id: string;
  user_input: string;
  ai_output: string;
  created_at: string;
}

export interface Contact {
  id: string;
  lead_id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
}

export interface LeadDetail {
  id: string;
  email: string;
  verified: boolean;
  stage: string;
  source: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadDetailResponse {
  lead: LeadDetail;
  submission: Submission | null;
  plan: Plan | null;
  refinements: Refinement[];
  contacts: Contact[];
}
```

---

## 4. New Page: AdminLeadDetail.tsx

**File:** `src/pages/AdminLeadDetail.tsx`

### Component Structure

```text
AdminLeadDetail
+-- Header
|   +-- Back button (→ /admin/dashboard)
|   +-- Lead email + ID (with copy button)
|   +-- Status badges (Verified, Stage)
|   +-- Timestamps (Created, Updated)
|   +-- Quick actions (Open Plan, Open Preview)
+-- Main Content (Tabs layout)
    +-- Tab: Wizard Submission
    |   +-- wizard_data rendered as key/value or JSON
    |   +-- submission created_at
    |   +-- Empty state: "No submission yet"
    +-- Tab: Plan Outputs
    |   +-- Preview Output block
    |   +-- Full Output block
    |   +-- Plan timestamps
    |   +-- Empty state: "No plan yet"
    +-- Tab: Refinements
    |   +-- Chat-style list (user message → AI response)
    |   +-- Empty state: "No refinements yet"
    +-- Tab: Contacts
        +-- Contact cards (name, email, message, created_at)
        +-- Empty state: "No contact messages"
```

### State Management

```typescript
const { id } = useParams<{ id: string }>();
const navigate = useNavigate();
const { toast } = useToast();

// Auth state
const [authLoading, setAuthLoading] = useState(true);

// Data state
const [data, setData] = useState<LeadDetailResponse | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
```

### Admin Verification

Same pattern as AdminDashboard:
1. Check session exists
2. Call `admin-check` to verify admin role
3. Redirect to `/admin` if unauthorized
4. Listen for `SIGNED_OUT` event

### Data Fetching

```typescript
const fetchLeadDetail = async () => {
  setLoading(true);
  setError(null);

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    navigate("/admin");
    return;
  }

  const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-lead-detail?lead=${id}`;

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

  if (response.status === 404) {
    setError("Lead not found");
    setLoading(false);
    return;
  }

  if (!response.ok) {
    setError("Failed to load lead details");
    setLoading(false);
    return;
  }

  const result: LeadDetailResponse = await response.json();
  setData(result);
  setLoading(false);
};
```

### Header Section Layout

```text
+--------------------------------------------------+
| ← Back to Leads                                  |
|                                                  |
| test@example.com                         [Copy]  |
| ID: abc123...                                    |
|                                                  |
| [Verified: Yes]  [Stage: plan_generated]         |
|                                                  |
| Created: Jan 15, 2025 10:00 AM                   |
| Updated: Jan 15, 2025 12:00 PM                   |
|                                                  |
| [Open Plan ↗]  [Open Preview ↗]                  |
+--------------------------------------------------+
```

### Wizard Submission Tab

Render `wizard_data` JSONB in a readable format:
- If wizard_data has known structure, render as labeled key/value pairs
- Otherwise, use pretty-printed JSON in a code block with monospace font
- Include created_at timestamp

```typescript
// Simple JSON display approach
<pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm font-mono">
  {JSON.stringify(submission.wizard_data, null, 2)}
</pre>
```

### Plan Outputs Tab

Two sections:
1. **Preview Output** - Content in `preview_output` field
2. **Full Output** - Content in `full_output` field

Rendering approach (same as FinalPlan.tsx pattern):
- Use `whitespace-pre-wrap` for preserving formatting
- Basic markdown-like parsing for bold text and bullet points
- Displayed in Card components with headers

```typescript
<Card>
  <CardHeader>
    <CardTitle>Preview Output</CardTitle>
    <p className="text-sm text-muted-foreground">
      Generated: {formatDate(plan.created_at)}
    </p>
  </CardHeader>
  <CardContent>
    <div className="whitespace-pre-wrap text-sm">
      {plan.preview_output || "No preview output"}
    </div>
  </CardContent>
</Card>
```

### Refinements Tab

Chat-style display:

```text
+--------------------------------------------------+
| USER (Jan 15, 10:15 AM)                          |
| Can you add more about the pricing section?      |
+--------------------------------------------------+
| AI RESPONSE                                      |
| Certainly! Here's the updated section...         |
+--------------------------------------------------+
```

Use alternating styling:
- User messages: Right-aligned or primary background
- AI responses: Left-aligned or muted background

### Contacts Tab

Card list for each contact:

```text
+--------------------------------------------------+
| John Doe                          Jan 15, 11:00  |
| john@example.com                                 |
| ------------------------------------------------ |
| I'm interested in the template customization     |
| option. Can you tell me more about...            |
+--------------------------------------------------+
```

### Empty States

Each tab should handle missing data gracefully:

| Section | Empty State Message |
|---------|---------------------|
| Submission | "No submission yet" |
| Plan | "No plan generated yet" |
| Refinements | "No refinements yet" |
| Contacts | "No contact messages" |

### Error States

- 404: Show "Lead not found" message with back button
- Other errors: Show error message with retry button

---

## 5. Update App.tsx

Add the new route:

```typescript
import AdminLeadDetail from "./pages/AdminLeadDetail";

// In Routes:
<Route path="/admin/lead/:id" element={<AdminLeadDetail />} />
```

---

## 6. Update AdminDashboard.tsx

Add a "View" action button in the Actions column that navigates to the detail page.

### Changes to Actions Column

```typescript
// Add Eye icon import
import { Eye } from "lucide-react";

// In actions column, add View button before Copy:
<Button
  variant="ghost"
  size="icon"
  onClick={() => navigate(`/admin/lead/${lead.id}`)}
  title="View Lead Details"
>
  <Eye className="h-4 w-4" />
</Button>
```

The View button will navigate within the app (not open a new tab) since it's an admin internal page.

---

## File Changes Summary

| File | Action | Description |
|------|--------|-------------|
| `supabase/functions/admin-lead-detail/index.ts` | Create | New edge function for single lead data |
| `supabase/config.toml` | Update | Add admin-lead-detail function config |
| `src/types/admin.ts` | Update | Add new TypeScript interfaces |
| `src/pages/AdminLeadDetail.tsx` | Create | New detail page component |
| `src/App.tsx` | Update | Add route for /admin/lead/:id |
| `src/pages/AdminDashboard.tsx` | Update | Add View action button |

---

## Security Checklist

| Check | Implementation |
|-------|----------------|
| JWT validation | Extract and validate Bearer token |
| Admin role check | Query admin_users with service role |
| UUID validation | Regex check before database query |
| No direct DB access | All data via edge function |
| No RLS changes | Existing policies unchanged |
| No public route changes | Only admin routes modified |

---

## Testing Plan

After implementation:

1. **Navigation Test**
   - Login to `/admin`
   - Go to dashboard
   - Click "View" button on a lead
   - Verify navigation to `/admin/lead/:id`

2. **Full Data Lead Test**
   - Find a lead with submission, plan, refinements, contacts
   - Verify all tabs display correct data
   - Verify timestamps formatted correctly

3. **Partial Data Lead Test**
   - Find a lead that only has email (no submission)
   - Verify page renders with empty states
   - Verify no errors thrown

4. **Header Actions Test**
   - Click "Back to Leads" → returns to dashboard
   - Click "Copy ID" → copies to clipboard
   - Click "Open Plan" → opens /plan?lead=:id in new tab
   - Click "Open Preview" → opens /preview?lead=:id in new tab

5. **Error Handling Test**
   - Try invalid UUID in URL → shows 400 error or redirect
   - Try non-existent lead UUID → shows 404 message
   - Logout and try accessing detail page → redirects to /admin

6. **Auth Persistence Test**
   - Navigate between dashboard and detail pages
   - Verify session maintained
   - Verify no re-authentication required

7. **Public Routes Test**
   - Verify `/`, `/preview`, `/plan` still work
   - Verify existing funnel unaffected

---

## UI Component Dependencies

Components from shadcn/ui already available:
- `Tabs, TabsList, TabsTrigger, TabsContent` - For section navigation
- `Card, CardHeader, CardTitle, CardContent` - For content sections
- `Badge` - For status indicators
- `Button` - For actions
- `Skeleton` - For loading states
- `ScrollArea` - For scrollable content if needed

New icons needed from lucide-react:
- `Eye` - View action button
- `ArrowLeft` - Back navigation
- `FileText` - Submission section
- `FileOutput` - Plan section
- `MessageSquare` - Refinements section
- `Mail` - Contacts section

