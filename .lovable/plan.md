

# Diagnosis & Resolution: Stale Content on www.figcoder.com

## Root Cause

The site serves a cached/stale asset bundle from the CDN edge. Your DNS, domain binding, code, and edge functions are all correct. The CDN has not yet invalidated its cache for the new domain.

## Recommended Action: Republish Only

Click **Publish** in the Lovable editor (top-right). That is the only action needed.

## Why Republish Is Safe

- Republish rebuilds and redeploys the **exact current codebase** — no code is modified.
- It does not touch edge functions, secrets, environment variables, or database state.
- It does not alter domain settings, DNS, or SSL certificates.
- It does not change email verification flow, Resend configuration, or sender addresses.
- It does not change routing logic, branding, or hardcoded domain references.
- It triggers a CDN cache invalidation, which forces edge servers to fetch the fresh build.
- All existing data, RLS policies, and auth flows remain untouched.

## If Republish Does Not Resolve It

1. Hard-refresh your browser (`Ctrl+Shift+R` / `Cmd+Shift+R`) or open in Incognito.
2. If still stale, contact Lovable support and request a manual CDN cache purge for `figcoder.com` and `www.figcoder.com`.

## Out of Scope (intentionally deferred)

- Updating hardcoded `framerlaunch.com` references
- Updating secrets/environment variables
- Removing old domain from project settings
- Any code, edge function, or configuration changes

