# Agrelli P1 stabilization receipt — 2026-09-14

## Scope

Local Deskcomm Phase 1: source lineage, FPJS Visitor/Identity facts, synthetic ingestion, Contact-person projection v2 and feature-gated ReactFlow fixture route. V2/GTM, public V3 ingestion, providers, real imports and external deliveries remain disabled/out of scope.

## Frozen database proof

Official command: pnpm test:db on frozen diff SHA c00fa5f8d86ac6f27def8b6134cce8d4ff7a5d2b97d8c08c0b80d8baeb0d2c07 at start. Completed successfully (exit 0): baseline install, baseline reapply and the complete isolated invariant suite. P1 source/identity/journey and P1 projection-v2 invariants passed, as did M4 and M5 invariants. The test harness emits expected negative permission/constraint diagnostics and test-mode logs; they are not suite failures.

## Static/build proof

- pnpm typecheck: pass.
- Focused journey, navigation, manifest and baseline tests: 8 files / 34 tests pass.
- Focused ESLint: pass.
- git diff --check: pass.
- pnpm build: pass; includes /app/agrelli/journey.
- 0241 and 0242 appear exactly once in baseline appendices and have MANIFEST registrations. M4/0239 and M5/0240 have no diff from pre-P1 base.

## Type generation

Official Supabase CLI available via pnpm dlx supabase@latest (2.117.0). gen types --local was executed to /tmp/deskcomm-phase1-database.types.ts without modifying tracked types. Local Supabase schema does not yet contain the un-applied 0241/0242 tables, so generated local output lacks agrelli_source and application_contacts. lib/database.types.ts remains intentionally unchanged; regenerate it only after applying the reviewed migration to a controlled local development database, never by editing it manually.

## UI proof boundary

The route requires authentication and defaults to disabled because AGRELLI_JOURNEY_READ_MODEL_ENABLED=false. Source inspection/unit/build prove it renders the disabled safe state by default; feature-on browser proof still requires a controlled authenticated local session and is pending. It is not a production route or public ingestion endpoint.

## Maturity

Database/contracts/build: verified local. Feature-on browser route and generated DB types: pending controlled local migration/session proof. No claim of production proof.

## Controlled local schema apply attempt

The official CLI was installed transiently through pnpm dlx and local migration state was inspected. `supabase migration up --local` was attempted without `--linked`, against the controlled local stack only. It did not reach Phase 1: replay of pre-existing migration 0014 failed because storage.objects policy `tenant_read_ai_policy` already existed. No Phase1 migration was recorded/applied by this failed command. The local database therefore cannot serve as the authoritative post-0241 type source until pre-existing local migration history/policy drift is reconciled by a separately scoped maintenance task. No reset/stop/destructive command was used.

`supabase gen types --local` was run into /tmp/deskcomm-phase1-database.types.ts and correctly lacked Phase1 schemas because the controlled local database has not applied 0241/0242. Tracked lib/database.types.ts remains unchanged.

## Browser proof attempt

A local Next server was started with `AGRELLI_JOURNEY_READ_MODEL_ENABLED=true` on port 3020 only. Anonymous request to `/app/agrelli/journey` redirects 307 to login, confirming the route is authenticated. A controlled Playwright proof attempted the manager login flow but stopped before authentication because the local `.e2e-creds.json` fixture was absent. The temporary probe was removed and the server cancellation requested. No credentials were created, changed or printed; no feature flag file was changed.

## Controlled generated types

A disposable pgvector/pg15 container received the exact current baseline via the documented test-db prelude. Official `supabase gen types typescript --db-url ... --schema public,application,agrelli_source,agrelli_identity,agrelli_journey` generated a temporary type file with `source_records`, `visitor_identities` and `application_contacts`. The generated output replaced `lib/database.types.ts`; `pnpm typecheck` then passed. The disposable container was removed.
