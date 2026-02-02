

## Admin Setup and Verification Plan

This plan provides a secure way to complete Phase 1 setup without exposing any credentials in chat or code.

---

## Overview

Since Phase 1 code is already implemented (login page, dashboard, edge function), we need to:

1. Add a temporary "Admin Setup" panel to the `/admin` page
2. Create a user via Supabase Auth signup (using form inputs)
3. Display the user UUID after creation
4. Provide the exact SQL to run manually in Cloud View
5. Test the full flow
6. Remove the setup panel after confirmation

---

## 1. Temporary Admin Setup Panel

**File:** `src/pages/AdminLogin.tsx`

Add a collapsible "First-time Setup" section below the login form that:

- Shows email, password, confirm password input fields
- Has a "Create Admin User" button
- Uses `supabase.auth.signUp()` to create the user
- Displays the returned `user.id` UUID on success
- Shows the exact SQL command to copy

**Key features:**
- Passwords are entered in input fields (type="password")
- No credentials stored after creation
- UUID is displayed only once for manual copy
- Clear instructions for next step

**UI Structure:**
```text
+----------------------------------+
|        Admin Login               |
|  [Email input]                   |
|  [Password input]                |
|  [Sign In button]                |
+----------------------------------+
|                                  |
|  v First-time Setup (collapsed)  |
|  +----------------------------+  |
|  | Email:    [___________]    |  |
|  | Password: [___________]    |  |
|  | Confirm:  [___________]    |  |
|  | [Create Admin User]        |  |
|  +----------------------------+  |
|  | Success! Your user ID:     |  |
|  | [copy-able UUID box]       |  |
|  | Run this SQL in Cloud:     |  |
|  | INSERT INTO admin_users... |  |
|  +----------------------------+  |
+----------------------------------+
```

---

## 2. User Creation Flow

```text
1. User fills in email + password + confirm
2. Click "Create Admin User"
3. Call supabase.auth.signUp({ email, password })
4. On success:
   - Show user.id UUID in a copyable box
   - Show exact SQL: INSERT INTO admin_users (user_id) VALUES ('uuid');
   - Instructions: "Run this in Cloud View > Run SQL"
5. On error:
   - Show error message (e.g., "User already exists")
```

**Security considerations:**
- Password never logged to console
- Password not stored anywhere after signup call
- UUID displayed once for immediate copy
- No automatic admin role assignment (requires manual SQL step)

---

## 3. Admin Role Assignment

After user creation, the panel will display:

```sql
-- Copy and run in Cloud View > Run SQL:
INSERT INTO public.admin_users (user_id)
VALUES ('xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx');
```

The user must:
1. Copy this SQL
2. Go to Cloud View (button provided)
3. Navigate to "Run SQL"
4. Paste and execute

This manual step ensures:
- No frontend code can grant admin access
- Clear audit trail of who became admin
- Separation of user creation and role assignment

---

## 4. Verification Checklist

After setup, the plan includes testing:

| Test | Expected Result |
|------|-----------------|
| Login at `/admin` with new credentials | Success, redirects to dashboard |
| `admin-check` returns `{ is_admin: true }` | Verified via network tab or logs |
| Dashboard displays Phase 1 message | Visible |
| Refresh dashboard | Stays logged in, no redirect |
| Logout and login again | Works correctly |
| Wrong password login | Shows error, no access |
| Non-admin user login attempt | Shows "Not authorized" |

---

## 5. Safety Verification

The plan confirms:

| Check | Status |
|-------|--------|
| No credentials logged | Setup panel never logs passwords |
| No credentials stored | `signUp()` call only, no persistence |
| No public routes affected | Only `/admin` page modified |
| Existing funnel works | No changes to wizard, preview, plan, contact |
| RLS enforced | `admin_users` has RLS enabled, no policies |
| Edge function secure | Validates JWT + checks admin table |

---

## 6. Cleanup After Setup

Once admin access is confirmed working:
- Remove the "First-time Setup" section from `AdminLogin.tsx`
- The setup code serves only for initial configuration
- Future admins would be added manually via SQL

---

## File Changes Summary

| File | Change | Description |
|------|--------|-------------|
| `src/pages/AdminLogin.tsx` | Update | Add temporary setup panel with signup form |

**No other files modified.** Existing edge functions, public pages, and database remain untouched.

---

## Implementation Details

### Signup Form Validation

```typescript
// Client-side validation before signup
- Email: valid email format
- Password: minimum 6 characters (Supabase requirement)
- Confirm: must match password
```

### Error Handling

| Error | User Message |
|-------|--------------|
| `User already registered` | "This email is already registered. Use login instead." |
| `Password too short` | "Password must be at least 6 characters." |
| Network error | "Connection failed. Please try again." |
| Unknown error | "Setup failed. Check console for details." |

### Success State

After successful signup:
1. Show green success message
2. Display user UUID in a read-only input (for easy copy)
3. Show SQL command with UUID pre-filled
4. Link to Cloud View for running SQL

---

## Post-Implementation Verification Steps

1. Navigate to `/admin`
2. Expand "First-time Setup" section
3. Enter your admin email and password
4. Click "Create Admin User"
5. Copy the displayed UUID
6. Open Cloud View and run the displayed SQL
7. Return to `/admin` and sign in
8. Verify you reach `/admin/dashboard`
9. Refresh the page - confirm you stay logged in
10. Click Logout, then try logging in with wrong password - confirm error
11. Confirm existing `/preview`, `/plan` routes still work normally

---

## Final Report Template

After completing all steps, I will provide:

```
PHASE 1 VERIFICATION REPORT
---------------------------
Admin Auth: ✅ Working
Admin Role: ✅ Assigned via admin_users table
Route /admin: ✅ Shows login, protects non-admins
Route /admin/dashboard: ✅ Protected, accessible to admin
Session Persistence: ✅ Survives refresh
Logout: ✅ Works correctly
Non-admin Block: ✅ Tested
Public Routes: ✅ Unaffected
RLS: ✅ Enforced
No Hardcoded Secrets: ✅ Confirmed

PHASE 1 STATUS: COMPLETE AND STABLE
```

