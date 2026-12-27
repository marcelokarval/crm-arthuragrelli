# Arquitetura — CRM Arthur Agrelli

O CRM Agrelli reaproveita o dashboard DeskcommCRM. **O dashboard Agrelli nunca esteve em produção e não há dados ou contas a importar.** O checkout ainda tem consumidores de Supabase e PostgreSQL servidor. Para o [DEV nativo em PGlite](docs/agrelli/plataforma/README.md#dev-nativo-em-pglite), consultar o [SDD](docs/agrelli/plataforma/SDD.md#contrato-de-persistência-comum) e o [mapa de substituição](docs/agrelli/plataforma/MIGRACAO.md#mapa-de-substituição). O [runbook de develop anterior](docs/runbooks/agrelli-develop.md) registra a instalação local de origem.

O [índice](docs/index.md) encaminha por domínio, incluindo contratos, mudanças OpenSpec ativas e proveniência histórica. O [retrato da base](docs/current-state.md) é datado; para afirmações de implementação, conferir o consumidor no checkout e a prova correspondente.

## Implementação no checkout

- **App (Next.js 16 App Router)**: UI + Route Handlers no mesmo repo. Server Components por default, Client onde precisa de estado. Middleware de borda em `proxy.ts` (Next 16 renomeou `middleware.ts` → `proxy.ts`).
- **DB (Supabase Postgres)**: RLS em toda tabela tenant-aware via `fn_user_org_ids()`. Migrations versionadas em `supabase/migrations/`.
- **Auth (Supabase Auth + `@supabase/ssr`)**: cookie SameSite=Strict. Sempre `getUser()` no server, nunca `getSession()`. **MFA TOTP é opcional e ligado por quem administra** — duas políticas independentes que somam (`platform_admins.mfa_required` e `organizations.settings.security.mfa_required`), ambas com padrão **não exigir**; regra pura em `lib/auth/politica-mfa.ts`. Esta linha dizia "forçado pra admin/super-admin", que era a regra antiga: como o `install.sh` cria o dono como platform admin, toda instalação self-host recebia um bloqueador de tela cheia logo após o onboarding. Cadastrar e provar são coisas diferentes — quem TEM fator prova na sessão sempre, independente da política.
- **Realtime (Supabase Realtime)**: `postgres_changes` para inbox/kanban; `broadcast` para sinais leves.
- **Storage (Supabase Storage)**: bucket `whatsapp-media` privado, URLs assinadas.
- **Canais**: contratos e adaptadores em `lib/channels/`; o código herdado de WAHA/WaCalls não representa ativação Agrelli. DataCrazy é a ferramenta atual, sem presumir sincronização; Chatwoot é o destino de atendimento e mensageria, sem assumir a propriedade do dossiê comercial.
- **Filas**: `event_log` e filas duráveis do agente (`job_queue`); workers e crons têm caminhos próprios. Trigger PostgreSQL não faz HTTP.
- **Rate limit e debounce**: Upstash REST; o develop documentado reutiliza Redis por `srh`. Fallback em memória não prova limite distribuído. Verificar o guard em cada entrada.
- **AI (Vercel AI Gateway)**: Anthropic primário, OpenAI backup pra embeddings.
- **Observability (Sentry)**: `beforeSend` scrubs PII (CPF/email/phone) e headers sensíveis.

## Multi-tenancy

`organization_id uuid not null` em toda tabela tenant-aware. RLS via helper. Service role bypassa RLS — handlers admin **DEVEM** filtrar `organization_id` manualmente, resolvido de fonte confiável (cookie/JWT/webhook secret/path token), nunca do body.

Detalhes: [`docs/specs/01-spec-platform-base.md`](docs/specs/01-spec-platform-base.md).

## API REST `/api/v1/`

- JSON snake_case. UUID v4. ISO-8601 UTC. Dinheiro `_cents` + `currency`.
- Wrappers `ok()` / `fail()` em `lib/api/wrappers.ts`.
- Auth dual: cookie session (frontend) ou `Authorization: Bearer tok_...` (server-to-server).
- `X-Request-Id` em toda response, injetado em `proxy.ts` e correlacionado com o audit log.
- `Idempotency-Key` tem tratamento por operação: conferir exigência, escopo, retenção e resposta na rota concreta antes de prometer replay seguro.
- Detalhes: [`docs/specs/01-spec-platform-base.md`](docs/specs/01-spec-platform-base.md) §API.

## Fluxo de uma requisição

**Exemplo de rota autenticada de tenant** (`/api/v1/*`):

```
request → proxy.ts (X-Request-Id, x-pathname; isPublicPath? → bypass;
                    senão valida sessão Supabase via cookie sb-deskcomm-auth)
        → route handler:
             1. Zod valida o input externo
             2. guard: requireRole() | requirePlatformAdmin() | secret/HMAC
             3. resolveActiveOrg() → organization_id de fonte confiável (nunca do body)
             4. query (RLS pelo client de sessão, ou filtro manual de org com service role)
             5. audit() fire-and-forget se houve mutação
             6. ok(data, meta) | fail(code, message, status)
```

**Superfícies não-cookie:** `/api/v1/cron/*` (Bearer `INTERNAL_CRON_SECRET`, fail-closed),
`/api/internal/*` (`x-internal-secret`), `/api/mcp` (Bearer `tok_...` contra `api_tokens`),
`/api/v1/webhooks/*` (HMAC + path token). Inventário completo em
[`docs/threat-model.md`](docs/threat-model.md) §1.

**Turno nativo do agente na origem:** origem validada → evento durável → worker → turno e guardas → adaptador habilitado ou handoff. O [mapa JSON do turno](docs/architecture/agent-turn.workflow.json) descreve a base; o HTML é uma renderização anterior. No código atual, `external` pode reconhecer o evento sem trabalho local; não comprova admissão em outro executor.

**Contrato-alvo de agência:** o [CRM governa o caso](docs/agrelli/plataforma/HERMES.md#responsabilidades-e-identidade), registra obrigação antes do despacho e mantém um executor por turno e cinco marcos correlacionados: pedido, admissão durável, resultado, aprovação e entrega. Só o [atendimento de Yasmim](docs/agrelli/plataforma/YASMIM.md#fluxo-completo-do-copiloto) segue diretamente via OpenChamber/OpenCode, sem Hermes, OpenBot ou fallback. As demais rotas mantêm o executor previsto; onde Hermes governa, Thor/default governa a admissão pelo gateway e Hermes preserva sua sessão. A rota direta depende de prova nativa no piloto privado, sem envio.

## Event log + workers

Triggers Postgres emitem linhas em `event_log`. Workers (cron / Realtime listener) consomem e disparam side effects. Idempotência via `unique (organization_id, external_id)` + captura `code === '23505'`.

Workers vivem em `workers/` (`ai-response`, `ai-sentiment`, `rag-indexer`, `media-persist`,
`media-derive`, `lgpd-export`, `lgpd-redact`, `storage-cleanup`, `agent-worker`), drenados
por rotas de `app/api/v1/cron/` ou pelo processo em `workers/agent-worker/main.ts`, conforme o tipo de trabalho. O despacho do engine é o consumidor atual; `AGENT_DISPATCH_CONSUMER=native` é ignorado nesse entry point. O [SDD de infraestrutura](docs/agrelli/infraestrutura/SDD.md) define a separação por responsabilidade e os limites de ativação; a [Spec 07](docs/specs/07-spec-events-workers.md) preserva os contratos da origem.

## Integrações externas

| Serviço | Uso | Onde | Falta ⇒ |
|---|---|---|---|
| **Supabase** | Persistência, Auth, Realtime e Storage na implementação de origem | `lib/supabase/{browser,server,admin}.ts` | capacidades de origem dependentes ficam indisponíveis |
| **WAHA / WaCalls** | Adaptadores herdados, desativados em Agrelli | `lib/channels/`, `lib/voice/` | ausência esperada; não ativar para tornar health verde |
| **Upstash Redis** | rate limit + debounce de RAG | `lib/ai/dispatcher/rate-limit.ts`, `lib/ai/rag/debounce.ts` | degrada para memória com `warn` |
| **Vercel AI Gateway** | LLM + embeddings (`@ai-sdk/anthropic\|openai\|google`) | `lib/ai/` | agente não responde |
| **Nuvemshop** | e-commerce: pedidos, produtos, webhooks LGPD | `lib/nuvemshop/` | opcional (`NUVEMSHOP_ENABLED`) |
| **Sentry** | erros + performance, `beforeSend` higieniza PII | `sentry.*.config.ts`, `instrumentation*.ts` | opcional |
| **Resend** | e-mail transacional (convite de time) | `lib/email/` | opcional — o convite cai em copy-to-clipboard |
| **MCP** | CRM exposto como tools para agentes | `app/api/mcp/`, `lib/mcp/` | — |

## Hardening

- Error boundaries em `app/error.tsx`, `app/app/error.tsx`, `app/(public)/error.tsx`, `app/global-error.tsx` (Sentry capture + eventId visível).
- Páginas customizadas 404/403/500/503 com copy PT-BR canônica.
- Loading skeletons em rotas P0.
- E2E Playwright + axe-core.
- Detalhes: [`docs/stories/epics/EPIC-12-hardening.md`](docs/stories/epics/EPIC-12-hardening.md).

## Plataforma de destino e fronteiras

- **Persistência:** CRM, API e workers → operações tipadas `DataPort` por [socket Unix privado e autenticado](docs/agrelli/plataforma/SDD.md#transporte-e-retomada-f113) → serviço TypeScript, único proprietário do PGlite persistente na pasta do projeto. O socket é RPC de negócio, sem protocolo SQL; o navegador usa API e feed próprios. Identidade da base, autorização por ator/recurso, fatos e eventos atômicos e recibos fazem parte do contrato. `lib/persistence/` contém composição e qualificações locais; estas não comprovam adoção pelos consumidores. [Evidências e gates](docs/agrelli/plataforma/TESTES.md).
- **Aquisição:** CP é independente e fornece eventos por contrato. A [fase operacional](docs/agrelli/fase-1-escopo-recuperacao-e-sequencia.md) termina na página do formulário. O visitante é técnico; Fingerprint v1 e [FP360](docs/agrelli/fingerprint-context-contract.md#evolução-360-autorizada--02102026) têm grãos distintos. No 360 chegada exige evidência própria; replay não cria chegada. O [modelo de destino](docs/agrelli/plataforma/DADOS.md) não libera Typeform, promoção, mensageria ou conversão. CAPI pós-formulário depende da decisão G5 e de autorização específica.
- **Visual:** [DESIGN.md](DESIGN.md) governa identidade Analítica, sidebar única opção 02 e AGX Media 03A. O [SDD visual](docs/agrelli/identidade-analitica/SDD.md) liga contrato a componentes; a [vitrine](docs/agrelli/vitrine-visual-publica.md) demonstra UI, sem provar operação autenticada.

## Onde olhar a fundo

- [`docs/prd/`](docs/prd/) — PRDs (visão, escopo MVP, KPIs, plataforma base, customer 360, WhatsApp, pipeline, IA-RAG, Nuvemshop).
- [`docs/specs/`](docs/specs/) — specs técnicas com schema SQL e payloads.
- [`docs/business-rules/`](docs/business-rules/) — regras de negócio fora do código.
- [Execução por domínio](docs/index.md#execução-agrelli-no-openspec) — tarefas ativas e reconstruções históricas; planos de épicos herdados são referências anteriores.
- [`AGENTS.md`](AGENTS.md) — convenções de trabalho e critérios de conclusão para agentes de código (qualquer ferramenta); ADRs e contratos Agrelli governam decisões de produto.
- [`docs/index.md`](docs/index.md) — índice de toda a documentação.
- [`docs/harness-audit.md`](docs/harness-audit.md) — maturidade do harness e lacunas de verificação.
- [`docs/threat-model.md`](docs/threat-model.md) — superfície de ataque do self-host.
