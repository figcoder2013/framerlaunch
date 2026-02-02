

## Admin Dashboard — Phase 1 Implementation

This plan implements **only the foundation layer** for the admin dashboard: database setup, a single edge function for admin verification, and minimal protected routes.

---

## Architecture Overview

```text
/admin (Login Page)
    |
    v
Supabase Auth (email/password)
    |
    v
admin-check Edge Function
    |-- Validates JWT token
    |-- Checks admin_users table
    v
/admin/dashboard (Protected placeholder)
```

---

## 1. Database Migration

### New Table: admin_users

```sql
-- Create admin_users table
CREATE TABLE public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Security definer function to check admin status
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = _user_id
  )
$$;
```

This follows security best practices by storing roles in a separate table with a security definer function.

---

## 2. New Edge Function: admin-check

**File:** `supabase/functions/admin-check/index.ts`

| Input | Output |
|-------|--------|
| Authorization: Bearer `<token>` | `{ is_admin: true }` or `{ is_admin: false }` |
| Missing/invalid token | `401 Unauthorized` |

**Implementation:**

```typescript
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, ...",
};

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // 1. Extract token from Authorization header
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const token = authHeader.replace("Bearer ", "");

  // 2. Validate token and get user
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  
  const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();

  if (authError || !user) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // 3. Check if user is admin (using service role to bypass RLS)
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  
  const { data: adminRecord } = await supabaseAdmin
    .from("admin_users")
    .select("id")
    .eq("user_id", user.id)
    .single();

  const isAdmin = !!adminRecord;

  return new Response(
    JSON.stringify({ is_admin: isAdmin }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
```

---

## 3. Update supabase/config.toml

Add the new function:

```toml
project_id = "pwhtcwhzoptcyipszbej"

[functions.request-verification]
verify_jwt = false

[functions.verify-email]
verify_jwt = false

[functions.submit-contact]
verify_jwt = false

[functions.notify-contact]
verify_jwt = false

[functions.admin-check]
verify_jwt = false
```

---

## 4. New Pages

### AdminLogin.tsx (`/admin`)

Simple login page that:
- Shows email/password form
- Uses Supabase Auth to sign in
- After successful auth, calls `admin-check` edge function
- If admin, redirects to `/admin/dashboard`
- If not admin, signs out and shows "Not authorized"

**Key elements:**
- Card with login form (email, password, submit button)
- Loading state during authentication
- Error messages for failed login or non-admin users
- Matches existing design system (dark theme with neon green accents)

### AdminDashboard.tsx (`/admin/dashboard`)

Protected placeholder page that:
- Checks authentication on mount
- Verifies admin status via `admin-check`
- If not authenticated/admin, redirects to `/admin`
- Shows heading: "Admin Dashboard (Phase 1 complete)"
- Shows logout button

---

## 5. Update App.tsx

Add new routes:

```typescript
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";

// In Routes:
<Route path="/admin" element={<AdminLogin />} />
<Route path="/admin/dashboard" element={<AdminDashboard />} />
```

---

## File Changes Summary

| File | Type | Description |
|------|------|-------------|
| Database migration | Create | `admin_users` table + `is_admin()` function |
| `supabase/functions/admin-check/index.ts` | Create | Admin verification edge function |
| `supabase/config.toml` | Update | Register admin-check function |
| `src/pages/AdminLogin.tsx` | Create | Login page with auth flow |
| `src/pages/AdminDashboard.tsx` | Create | Protected placeholder page |
| `src/App.tsx` | Update | Add admin routes |

---

## What This Phase Does NOT Include

- Lead list/table
- Lead detail view
- Timeline visualization
- Wizard data viewer
- Plan viewer
- Refinement history
- Contact messages viewer
- Any other admin-* edge functions

---

## One-Time Setup Steps (After Implementation)

After the code is deployed, you will need to:

**Step 1: Create an admin user in Supabase Auth**

Go to Cloud View in Lovable, or use the Supabase dashboard to create a user with email/password.

**Step 2: Get your user ID**

After creating the user, note the `id` (UUID) from the auth.users table.

**Step 3: Insert into admin_users**

Run this SQL in the database:

```sql
INSERT INTO public.admin_users (user_id)
VALUES ('your-auth-user-uuid-here');
```

Replace `'your-auth-user-uuid-here'` with your actual user UUID.

**Step 4: Test login**

Navigate to `/admin`, enter your email/password, and verify you see "Admin verified" with a link to the dashboard.

---

## Security Considerations

| Concern | Mitigation |
|---------|------------|
| Token validation | JWT validated server-side via `getUser()` |
| Admin role check | Separate `admin_users` table with service role lookup |
| No client-side admin storage | Admin status never stored in localStorage/sessionStorage |
| RLS on admin_users | Table has RLS enabled (no policies = no browser access) |
| Protected routes | Both pages verify admin status on mount |

