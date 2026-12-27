# Referência normativa do CRM — repository-runtime

Parte de [AGENTS.md](../../AGENTS.md); ler antes de atuar no escopo indicado na raiz. Não concede novas permissões. Paths em crases e comandos continuam relativos à raiz do repositório. Remissões herdadas a outras seções de AGENTS seguem sua tabela de leitura obrigatória.

**Escopo atual.** O stack abaixo descreve consumidores e adaptadores da origem no checkout. O [ADR da Plataforma](../agrelli/plataforma/ADR-PGLITE.md) define PGlite como único banco do desenvolvimento de destino; os consumidores atuais de Supabase não comprovam migração nem exigem perfil PostgreSQL servidor para a F1. A presença de WAHA no stack herdado não o habilita no Agrelli.

Ver a [entrada DEV nativa](../agrelli/plataforma/README.md#dev-nativo-em-pglite) para distinguir composição de destino pelo socket, paridade por consumidor e receitas de origem.

**CI e banco de origem.** O invólucro do CI chama `scripts/test-db.sh`. Comentários históricos no workflow e no script mencionam pg17; o valor efetivo `IMAGE` do runner no checkout é `pgvector/pgvector:pg15`, piso do baseline. Isso é inspeção de fonte, não prova de uma execução ou do servidor ativo. Para qualificação de PGlite, ler os [gates da Plataforma](../agrelli/plataforma/TESTES.md).

## Stack (CONFIRMADO em `package.json`)

Next.js 16 (App Router) · React 19 · TypeScript 6 estrito · Tailwind 4 ·
shadcn/ui · Supabase (Postgres + Auth + Realtime + Storage) · Upstash Redis ·
Vercel AI Gateway (`@ai-sdk/anthropic|openai|google`) · WAHA 2026.7.2 (engine NOWEB; sem bloqueio por tier) ·
Zod 4 · Vitest 4 · Playwright 1 · Sentry 10.



Runtime: **Node ≥22** (`engines.node`; consultar `.nvmrc` e a action de preparação do CI). Gerenciador: **pnpm 9.15.9** (`packageManager`).
Versão do produto: **não está escrita aqui, de propósito.** Esta linha afirmava `1.0.0` até a
v1.6.0 — seis minors de atraso, e nenhum teste a vigiava. Afirmação de versão envelhece a cada
release; comando não. A que está publicada agora:

```bash
git ls-remote --tags --refs origin 'refs/tags/v*' \
  | sed 's#.*refs/tags/v##' | awk '!/-/' | sort -V | tail -1   # awk, nao grep -v -- '-':
                                                                # em maquina com ugrep aquele nao roda
```

O `package.json` **não** é a fonte da versão do produto (segue em `0.1.0`, e é assim de
propósito). A fonte é a tag `v*` mais a seção do `CHANGELOG.md` — que é tela de produto, lida
pelo dono da VPS. Como o número é decidido: [`docs/doctrine/versionamento.md`](../../docs/doctrine/versionamento.md).

## Estrutura que importa

| Path | O quê |
|---|---|
| `app/api/v1/` | Route handlers REST versionados por path; conferir a árvore atual |
| `app/api/internal/`, `app/api/mcp/`, `app/api/v1/cron/` | superfícies não-cookie (secret/bearer próprio) |
| `app/app/` | UI autenticada do tenant · `app/admin/` UI de plataforma |
| `app/actions/` | Server Actions (auth, onboarding, team, settings) |
| `lib/agent-engine/`, `lib/ai/` | runtime do agente, guardrails, RAG, dispatcher |
| `lib/agrelli/` | runtime Agrelli: jornada, identidade FPJS, linhagem de origem e projeções |
| `lib/api/wrappers.ts` | `ok()` / `fail()` — **use sempre**, não monte Response na mão |
| `lib/auth/require-role.ts` | `requireRole()` — guard canônico de RBAC |
| `lib/supabase/{browser,server,admin}.ts` | clients canônicos |
| `workers/` | workers de `event_log` + crons |
| `supabase/migrations/` | schema versionado · `supabase/baseline.sql` = o que o self-host aplica |
| `proxy.ts` | middleware do Next 16 (auth de borda, `X-Request-Id`) |

## Comandos (CONFIRMADO em `package.json`)

```bash
pnpm install          # deps (frozen-lockfile no CI)
pnpm dev              # dev server
pnpm build            # next build
pnpm lint             # eslint
pnpm typecheck        # tsc --noEmit (estrito)
pnpm test:unit        # vitest — EXCLUI tests/invariants e tests/e2e
pnpm test:db          # invariantes de banco + gate do baseline (PRECISA de Docker)
pnpm test:e2e         # Playwright (PRECISA de app rodando + banco semeado)
pnpm gov:verify       # typecheck + lint + lint:channels + lint:role-rank + test:unit
```

⚠️ **`pnpm gov:verify` NÃO cobre tudo.** Ele omite `test:db` e `test:e2e`. Se sua
mudança toca schema, RLS ou UI, `gov:verify` verde **não** é prova — rode `pnpm test:db`
(exige Docker) e/ou `pnpm test:e2e` você mesmo. Ver [`docs/harness-audit.md`](../../docs/harness-audit.md).

**O que o CI cobre.** `.github/workflows/ci.yml`: `verify` = typecheck + lint + lint:channels + test:unit + test:shell (não inclui lint:role-rank);
`invariants` = `pnpm test:db` (isolamento RLS + invariantes de governança contra Postgres
efêmero pg15). `.github/workflows/perf.yml`: `build-and-size` = `pnpm build`.
`.github/workflows/e2e.yml` roda as specs Playwright contra um Supabase local de verdade com
o `baseline.sql` aplicado. A cobertura invocada é definida por `SPECS_PARTE_*`; exceções e motivos ficam em `FORA_DO_CI`. Citação de uma spec não prova execução. O gate `tests/unit/e2e-cobertura-completa.test.ts` confere essa classificação.

`.github/workflows/publish-image.yml`: `imagens-ok` valida as imagens Docker. Existência de workflow não prova aprovação ou branch protection. Consultar a configuração do remoto autorizado antes de afirmar checks obrigatórios; não transportar o estado histórico do upstream para o produto Agrelli.

