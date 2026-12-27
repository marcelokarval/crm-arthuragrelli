# CRM local authentication incident — 2026-09-12

## Scope

Local-only runtime at upstream commit e142504daea13d9f152a8dff01f061053bcbb80a. No real user data or credentials are recorded here.

## User-reported symptom

Signup appeared to do nothing and subsequent login did not succeed from the LAN browser.

## Evidence

- Next received POST requests to signup/login.
- Before provider probing, auth.users, organizations, user_organizations, and api_audit_log all contained zero rows.
- Mailpit contained zero messages.
- CRM health is HTTP 200/degraded: Supabase ok; Redis and WAHA intentionally unconfigured.
- Direct anonymous signup against local GoTrue returned HTTP 200, created one synthetic auth user, and produced one Mailpit message.
- The synthetic user has not been confirmed or provisioned into an organization; it is test-only local data.
- Next logged a blocked cross-origin HMR request from 10.0.0.10 because allowedDevOrigins is unset.

## Current conclusion

Supabase Auth and local mail delivery are available. The application-level browser signup/login flow remains unverified. A successful signup requires email confirmation before tenant provisioning; the local confirmation email is visible in Mailpit.

## Next proof

1. Open CRM through one canonical origin.
2. Submit a fresh synthetic signup and verify the UI displays the confirmation state.
3. Open the confirmation link from Mailpit.
4. Verify organization + membership provisioning and redirect.
5. Sign out/in and verify session plus authorized application access.
6. Capture console/network evidence without credentials or PII.
