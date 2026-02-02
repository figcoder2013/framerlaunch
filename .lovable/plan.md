

## Remove Temporary Setup Panel

This is a simple cleanup task to remove the "First-time Setup" panel from the admin login page now that the initial admin user has been created.

---

## Changes to Make

**File:** `src/pages/AdminLogin.tsx`

### 1. Remove Unused Imports

Remove these imports that are only used by the setup panel:
- `Collapsible, CollapsibleContent, CollapsibleTrigger` from `@/components/ui/collapsible`
- `ChevronDown, CheckCircle2, Copy` from `lucide-react`

Keep these imports (used by login form):
- `useState, useEffect` from `react`
- `useNavigate` from `react-router-dom`
- `supabase` from client
- `Button, Input, Label, Card, CardContent, CardDescription, CardHeader, CardTitle, Alert, AlertDescription`
- `Loader2, Shield, AlertCircle` from `lucide-react`

### 2. Remove Setup Panel State Variables

Remove lines 20-27:
```typescript
// Setup panel state
const [setupOpen, setSetupOpen] = useState(false);
const [setupEmail, setSetupEmail] = useState("");
const [setupPassword, setSetupPassword] = useState("");
const [setupConfirm, setSetupConfirm] = useState("");
const [setupLoading, setSetupLoading] = useState(false);
const [setupError, setSetupError] = useState<string | null>(null);
const [createdUserId, setCreatedUserId] = useState<string | null>(null);
```

### 3. Remove handleCreateAdmin Function

Remove lines 108-164 (the entire `handleCreateAdmin` function)

### 4. Remove copyToClipboard Function

Remove lines 166-168

### 5. Remove sqlCommand Variable

Remove lines 170-172

### 6. Remove Setup Panel JSX

Remove lines 247-385 (the entire `{/* Temporary Setup Panel */}` section including the Collapsible component)

### 7. Simplify Container

The remaining JSX structure will be:
```tsx
<div className="min-h-screen bg-background flex items-center justify-center p-4">
  <Card className="w-full max-w-md border-border">
    {/* Login card content - unchanged */}
  </Card>
</div>
```

---

## What Stays Unchanged

- Login form functionality
- Admin status check logic
- Session verification on mount
- Redirect to dashboard on successful admin login
- Error handling for non-admin users
- Loading states
- All styling and UI for the login card

---

## Result

After this change, `/admin` will show only a clean login form with:
- Shield icon and "Admin Login" heading
- Email input
- Password input
- Sign In button
- Error alerts when needed

No setup panel, no user creation UI.

