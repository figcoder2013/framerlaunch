

## Redeploy Two Edge Functions

Deploy the latest code for `request-verification` and `resend-verification` without any file changes.

### Steps

1. Deploy both functions simultaneously using the deployment tool
2. Verify each endpoint via GET request
3. Confirm build tags match:
   - `request-verification` -> `FL-REQUEST-VERIFICATION-2026-02-16-VERIFY-EMAIL-01`
   - `resend-verification` -> `FL-RESEND-VERIFICATION-2026-02-16-VERIFY-EMAIL-01`
4. If tags do not match, redeploy once more

### What will NOT be touched

- No files created, modified, or deleted
- No database, RLS, secrets, or env var changes
- No other edge functions redeployed
- No frontend changes

