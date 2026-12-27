# Agrelli local runtime

This fork is the independent CRM candidate for Agrelli. Upstream remains `melgarafael/DeskcommCRM`.

## Ports

- CRM app: `3020` on `0.0.0.0`
- CP: `3021` on `0.0.0.0`

## Local prerequisites

1. Create `.env.local` without copying secrets from another repository.
2. Provision a dedicated Supabase project or an approved local Supabase stack. The CRM requires `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` even in development.
3. Apply `supabase/baseline.sql` to a fresh database as documented upstream; do not use `supabase db push` for bootstrap.
4. Set `SENTRY_DSN=off` in the ignored `.env.local` so this isolated runtime sends no telemetry. Do not add it to tracked env templates.
5. Keep WAHA and AI disabled/unconfigured until their own test lanes are authorized.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm exec next dev --hostname 0.0.0.0 --port 3020
```

Health: `http://127.0.0.1:3020/api/v1/health`. LAN: `http://10.0.0.10:3020`. The Next development origin allowlist accepts exactly the LAN host `10.0.0.10`; do not replace it with a wildcard. Both file tracing and Turbopack resolve their root to this repository, avoiding lockfiles in parent directories.

For this local runtime, keep `SENTRY_DSN=off` only in the ignored `.env.local`; never add it to a tracked env template.

Never commit `.env.local`, service-role credentials, provider keys, database dumps, or runtime logs.
