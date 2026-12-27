# Migração — saída do Supabase para PGlite

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## DEV nativo — schema e substituição por consumidor

Reaproveitar o dashboard Agrelli, que nunca esteve em produção. **Zero dados e contas a importar.** Adaptar o schema e substituir dependências do checkout, sem fonte viva, corte de banco, pacote offline da origem ou PostgreSQL servidor adicional. A entrada é o [DEV nativo](README.md#dev-nativo-em-pglite), com [RPC DataPort por socket Unix privado](SDD.md#transporte-e-retomada-f113).

1. Preparar explicitamente o catálogo versionado em PGlite persistente na pasta do projeto, com um proprietário. Qualificar funções, extensões, papéis, ACL e invariantes SQL usados; adaptar dependências de schemas e serviços Supabase, sem reaplicar o kit legado no destino. A abertura normal valida identidade e versão, sem instalar ou reparar silenciosamente.
2. Provar instalação sem dados comerciais, atualização e reabertura com registros criados no destino. Para acesso, usar contas sintéticas de duas organizações e o [ensaio G3](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#g3--identidade-sessão-mfa-e-objetos-no-dev). Restauro lógico, falha abrupta e sizing futuro têm provas próprias em [Testes](TESTES.md#contratos-e-recuperação-no-pglite).
3. Qualificar cada substituto pela entrada normal de UI/API/MCP, `proxy.ts`, worker, scheduler ou script que o consome. Comparar resultados sintéticos esperados com o comportamento de negócio, sem exigir cliente/oráculo offline de origem. A [paridade F2.10](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#matriz-de-paridade-da-jornada-para-f210) explicita as provas da Jornada. A distribuição DEV comprova também o health e a ausência de dependência viva de Supabase, mesmo quando build e UI já passam.

## Mapa de substituição

| Origem e dependentes | Destino e prova necessária |
|---|---|
| `supabase/baseline.sql`, migrations, tipos gerados | Linha de base do destino versionada, checksum, instalação limpa e evolução de banco povoado. Não alterar migrations aplicadas. |
| `lib/supabase/server.ts`, `browser.ts`, `admin-client.ts` | API tipada; nenhuma credencial privilegiada no cliente. Testar erro, cursor e isolamento nas rotas consumidoras. |
| Auth, `auth.uid()`, `auth.users`, MFA, suporte delegado | Identidade vinculada por chave explícita; login, revogação, novo fator e recuperação com contas sintéticas. Nunca migrar sessão ativa como login confiável. |
| RLS, grants e funções privilegiadas | Inventário de chamadas, papéis e `search_path`, negar por ausência e provar isolamento sob conexão compartilhada. Não substituir o ator por constante. |
| PostgREST e RPC | Mapear operação, filtros, ordenação, total, paginação, erro e transação; comparar UI, API e ferramentas. |
| Storage e políticas em `storage.objects` | Mapa bucket/chave → objeto privado, digest, tamanho, tipo e ACL. Links efêmeros reemitidos apenas com autorização. |
| Realtime e hooks da inbox, agenda, quadro e notificações | Eventos filtrados com posição, expiração e retomada; nenhuma janela entre carga inicial e assinatura. |
| `pg.Pool`, locks, `event_log`, `job_queue`, `send_ledger` | Reserva e confirmação pelo serviço de dados, com ordem, geração e reconciliação. Retomar apenas o que não produziu efeito. |
| Distribuição, scripts, CI, health, exemplos | Tornar a dependência anterior desnecessária após paridade. O comando `db:migrate` encontrado é placeholder: saída zero não comprova aplicação. |

## Procedimento de ensaio

> **Roteiro histórico, sem aplicação ao DEV Agrelli.** Os passos de importação, deltas e corte abaixo preservam a hipótese anterior de uma origem com dados. A preparação atual é [DEV nativo](#dev-nativo--schema-e-substituição-por-consumidor). A [transição futura de canal](TRANSICAO.md) é independente.

1. Congelar versões de origem, destino, extensions e transformação. Registrar todas as classes presentes, inclusive funções, identificadores, sequências, views, políticas, anexos, jobs, consentimentos e histórico. Uma classe sem destino ou decisão de descarte impede o corte.
2. Validar primeiro schema vazio e atualização com fixtures; manter compatibilidade do kit legado enquanto for suportado. Separar infraestrutura Supabase de regras de domínio. Se uma função não for compatível, testar a equivalência do substituto antes de removê-la.
3. Em ensaio autorizado, obter visão consistente e marco de origem por fluxo. Sem log incremental confiável, exigir janela de escrita suspensa. Não usar somente `updated_at` para descobrir exclusões, escritas concorrentes ou empates.
4. Importar em ordem: organizações e identidades → vínculos → fatos de origem → pessoas e aplicações → conversas e demandas → ações e recibos → mídia e projeções. Manter mapa de IDs e lotes reiniciáveis. Eventos históricos têm modo de importação: não disparam agente, marketing, cobrança ou envio. Conferir que o próximo ID não colide com os preservados.
5. Comparar por organização, entidade, estado, moeda e período: conjuntos de chaves nos dois sentidos, hashes de conteúdo canônico, órfãos, versões, somas, fuso e precisão. Testar igualdade distinguindo nulo, vazio e zero. Conferir hash e ACL dos objetos, não apenas contagem. Divergência inexplicada impede avanço.
6. Reproduzir deltas até o marco final, inclusive revogações e anonimizações. Inventariar trabalhos pendentes e resultados incertos; conciliar individualmente antes de ativar o consumidor novo. Repetir lote e demonstrar ausência de duplicações.
7. Restaurar em isolamento, refazer comparações e testes de sessão, consulta e recuperação. Aprovação operacional é etapa distinta. [Corte e reversão](TRANSICAO.md).

## Critério para remover dependências

Instalação limpa do CRM com PGlite persistente, sem Supabase ou servidor PostgreSQL adicional, login e MFA, operações e eventos reais em ambiente sintético, arquivos privados, reprocessamento e fechamento de turno. Revisar também build, importações dinâmicas, env obrigatórias, imagens, testes e runbooks. O histórico SQL não precisa ser apagado para que o produto seja independente. Nenhuma deleção de origem integra este procedimento sem mandato próprio.

## Limite do ensaio atual

F1.01 usa o SQL local como entrada e PGlite em diretório descartável como destino. Não requer acesso à origem viva. O inventário é histórico: os objetos de `auth`, `storage` e as publicações precisam de substitutos comprovados; não são motivo para subir um servidor paralelo. Usar o catálogo efetivamente instalado, não apenas contagens de declarações. A futura troca de hospedagem não faz parte da saída do Supabase. Restauro do PGlite é prova própria; reversão de rota externa só se aplica à transição autorizada de canal.

## F0.02 — mapa de dependências por consumidor

Varredura lexical do checkout local em `b1de2084` incluindo arquivos fora do commit. Considerados 1845 arquivos de `app`, `lib`, `components`, `hooks` e `workers` com extensões TS/TSX, JS/JSX e MJS. Excluídos componentes ocultos, links, node_modules, dados, fixtures, arquivos `.test.` e `.spec.`, diretórios `__tests__` e `lib/database.types.ts`. Digest do recorte: `b4635c459745777737c7b29cbc97585a37242e13bd39ff50e1186d5d050fc841` (SHA-256 da concatenação em ordem lexical: caminho relativo, byte zero, SHA-256 hexadecimal do conteúdo, LF). A busca inclui imports só de tipos e comentários; não resolve chamadas indiretas nem equivale a um inventário de tráfego. SQL e distribuição são verificados separadamente.

**Decisão vigente no [ADR](ADR-PGLITE.md):** o destino desta etapa é PGlite. `pg` e as conexões diretas a seguir foram encontrados na origem; não constituem requisitos do novo serviço.

| Sinal lexical | app | lib | components | hooks | workers | Arquivos |
|---|---:|---:|---:|---:|---:|---:|
| SDK | 355 | 191 | 1 | 3 | 8 | 558 |
| Auth | 59 | 9 | 0 | 1 | 0 | 69 |
| Storage | 10 | 7 | 0 | 0 | 3 | 20 |
| Realtime | 1 | 1 | 0 | 14 | 0 | 16 |
| RPC | 50 | 43 | 0 | 0 | 6 | 99 |
| PostgreSQL direto | 0 | 64 | 0 | 0 | 2 | 66 |

União sem duplicação: **638 arquivos com pelo menos um sinal**. Não somar linhas. Lockfile: `@supabase/ssr` 0.12.5, `@supabase/supabase-js` 2.114.0, `pg` 8.23.0. Não há PGlite comprovado neste levantamento.

### Fronteira e prova de retirada

O inventário e os exemplos abaixo preservam o recorte de origem. Referências a provar ambos os alvos valem para mudanças que afetem os dois caminhos; não exigem uma origem instalada para qualificar o DEV nativo.

| Superfície | Consumidor concreto | Substituto e prova de saída |
|---|---|---|
| Autenticação | `proxy.ts`, `lib/auth/server.ts:112`, `lib/impersonate/support.ts`, `lib/supabase/server.ts` | Identidade verificada no servidor. Repetir login, troca de organização, MFA, suporte delegado e expiração pela UI e por API direta. |
| Cliente e assinatura | `lib/supabase/browser.ts`, `hooks/realtime/useRealtimeChannel.ts`, hooks da inbox e `hooks/kanban/useBoard.ts` | Cliente de domínio e feed autorizado com posição. Desconectar e revogar, retomar sem evento alheio, perda ou duplicação. O socket do feed não é credencial SQL. |
| Administração e PostgREST | `lib/supabase/admin.ts`, `admin-client.ts` na mesma pasta e consumidores do SDK listados adiante | Serviço autenticado por operação. Preservar cardinalidade, ordenação, corte de página, negações e isolamento; remover privilégios implícitos da service role. |
| Acesso SQL | `lib/agent-engine/db/pool.ts:33`, `lib/agent-engine/db/request-pool.ts`, `lib/agrelli/journey/persisted-read-model.ts`, `workers/agent-worker/main.ts` | Uma porta tipada por transação. No PGlite, medir espera, cancelamento e isolamento do contexto na reutilização da sessão. |
| Objetos | `lib/ai/rag/ingest/documento.ts:76`, `workers/media-persist-worker.ts`, `workers/lgpd-export-worker.ts` | Referência privada independente com hash, vínculo e autorização. Comparar escrita, leitura, expiração e redação nos consumidores, inclusive em segundo plano. |
| Banco | `supabase/baseline.sql`, migrations, tipos gerados e funções privilegiadas | Conciliar a última definição eficaz, políticas que usam `auth.uid()`, `storage.objects`, papéis, ACL, extensões e locks; provar instalação e atualização nos dois alvos. Não editar o arquivo gerado. |
| Distribuição | `hostgator-setup-kit/install.sh`, `hostgator-setup-kit/update.sh`, `scripts/test-db.sh`, `.github/workflows/ci.yml`, `package.json` | O kit usa o baseline via psql; o ensaio atual reaplica o SQL. Testar boot e atualização sem serviços Supabase, preservando teste de compatibilidade histórica. Não pressupor que ausência de variável no compose resolve scripts. |

### AC-LEGADO-1 — mesma RPC, consumidores distintos

`emit_event` aparece em 41 arquivos com nome literal. A rota `app/api/v1/webhooks/nuvemshop/[event]/route.ts:153–162` informa organização vinculada à loja e registra erro de emissão. `workers/ai-response-worker.ts:1098–1118` solicita envio, exceto em `skipDispatch`, e registra aviso se falhar. Não são chamadas da mesma jornada. `supabase/baseline.sql:20443–20482` inclui verificações de origem reservada, usuário e suporte. Uma busca apenas pela primeira definição perderia essas verificações.

**Comparação exigida:** testar os dois consumidores com sucesso, veto de organização, falha de commit e repetição. Separar erro retornado da obrigação realmente persistida. Não promover o registro de aviso a confirmação de entrega. No alvo, fato e obrigação exigem commit atômico; caso a origem não o assegure, registrar a diferença intencional e testar recuperação. Quando houver `skipDispatch`, zero pedidos de envio. `fn_decrypt_oauth` também tem consumidores na API e em `workers/rag-indexer.ts:294–299`: preservar diferença entre credencial ausente, leitura negada e erro, sem devolver o conteúdo à interface.

### AC-LEGADO-2 — a UI não é prova suficiente

Mesmo removendo todos os pontos da interface, `workers/media-persist-worker.ts` ainda possui sinais de SDK, Storage e RPC e `workers/rag-indexer.ts` depende de resolução de credencial. Resultado do inventário: **retirada recusada** até prova dos consumidores em segundo plano. Para cada RPC, substituir a chamada por operação tipada que preserve a autorização, a transação e a classe de erro; testar diretamente cada consumidor listado e conferir o efeito no destino. Reter cada função necessária até a última migração confirmada.

### Índice de RPCs literais

74 nomes distintos, 142 pares nome/arquivo. Não são contagens de chamadas em execução. Revisar à parte `lib/agenda/google/sync-store.ts` (ex.: `fn_google_appointment` via `googleRpc` em `sync-executor.ts:59`) e `app/api/v1/cron/data-retention/route.ts` com nome variável. Examinar ainda uso via SQL cru e triggers antes de declarar cobertura total.

| Operação | Consumidores detectados |
|---|---|
| `agrelli_fingerprint_artifact_360_v1` | `lib/agrelli/fingerprint/360/postgres.ts` |
| `agrelli_fingerprint_capture_360_v1` | `lib/agrelli/fingerprint/360/postgres.ts` |
| `agrelli_fingerprint_explorer_360_v1` | `lib/agrelli/fingerprint/360/report.ts` |
| `agrelli_fingerprint_ingest_360_v1` | `lib/agrelli/fingerprint/360/postgres.ts` |
| `agrelli_fingerprint_reject_360_v1` | `lib/agrelli/fingerprint/360/postgres.ts` |
| `agrelli_fingerprint_replay_360_v1` | `lib/agrelli/fingerprint/360/postgres.ts` |
| `agrelli_fingerprint_report_v1` | `lib/agrelli/fingerprint/report.ts` |
| `decrypt_cpf` | `app/api/v1/contacts/_handler.ts` |
| `emit_event` | `app/actions/settings/updateProfile.ts` · `app/actions/settings/updateTenant.ts` · `app/api/v1/ai/knowledge/sources/[id]/reindex/route.ts` · `app/api/v1/ai/knowledge/sources/[id]/route.ts` · `app/api/v1/ai/knowledge/sources/route.ts` · `app/api/v1/ai/knowledge/sources/upload/route.ts` · `app/api/v1/contacts/_handler.ts` · `app/api/v1/contacts/import/route.ts` · `app/api/v1/conversations/[id]/claim/route.ts` · `app/api/v1/conversations/[id]/notes/route.ts` · `app/api/v1/conversations/[id]/transfer/route.ts` · `app/api/v1/cron/recover-stuck-messages/route.ts` · `app/api/v1/leads/[id]/move/route.ts` · `app/api/v1/leads/_handler.ts` · `app/api/v1/leads/bulk/route.ts` · `app/api/v1/lgpd/anonymize/route.ts` · `app/api/v1/lgpd/requests/[id]/approve/route.ts` · `app/api/v1/messages/_handler.ts` · `app/api/v1/webhooks/nuvemshop/[event]/route.ts` · `app/api/v1/webhooks/nuvemshop/customer-data-request/route.ts` · `app/api/v1/webhooks/nuvemshop/customer-redact/route.ts` · `app/api/v1/webhooks/nuvemshop/store-redact/route.ts` · `lib/ai/handoff/orchestrator.ts` · `lib/ai/runtime/agent.ts` · `lib/ai/runtime/finalize.ts` · `lib/automation/actions/add-tag.ts` · `lib/channels/meta/ingest.ts` · `lib/channels/pos-entrada.ts` · `lib/channels/zernio/ingest.ts` · `lib/escalacao/retomada.ts` · `lib/leads/activity-write-failure.ts` · `lib/leads/agent-stage-sync.ts` · `lib/leads/appointment-stage-move.ts` · `lib/leads/handoff-stage-move.ts` · `lib/leads/risk-seed.ts` · `lib/waha/ingest.ts` · `workers/ai-response-worker.ts` · `workers/ai-sentiment-worker.ts` · `workers/lgpd-export-worker.ts` · `workers/lgpd-redact-worker.ts` · `workers/media-persist-worker.ts` |
| `encrypt_cpf` | `lib/contacts/cpf.ts` |
| `fn_accept_team_invite` | `lib/auth/aplicar-convite.ts` |
| `fn_activity_report` | `app/api/v1/reports/activities/route.ts` |
| `fn_admin_ai_budget_warning_count` | `app/api/v1/admin/dashboard/kpis/route.ts` |
| `fn_agenda_settings` | `app/api/v1/agenda/configuracao/route.ts` |
| `fn_agent_legacy_notice` | `lib/ai/agents/legacy-notice.ts` |
| `fn_agent_tool_usage` | `app/api/v1/ai/agents/[id]/tool-usage/route.ts` |
| `fn_agora` | `lib/followup/reactivity.ts` |
| `fn_aplicar_quadro_do_onboarding` | `app/actions/onboarding/montarQuadro.ts` |
| `fn_appointment_change` | `app/api/v1/agenda/agendamentos/_handler.ts` |
| `fn_appointment_confirmation_sweep` | `app/api/v1/cron/followup-flow-worker/route.ts` |
| `fn_appointment_enrollment_current` | `lib/agenda/efeito.ts` |
| `fn_appointment_recover` | `lib/followup/gatilho-presenca.handler.ts` |
| `fn_atrito_metrics` | `app/api/v1/metrics/atrito/route.ts` |
| `fn_attendant_metrics` | `app/api/v1/metrics/attendants/route.ts` |
| `fn_buscar_trechos_das_fontes` | `lib/ai/knowledge/busca.ts` · `workers/ai-response-worker.ts` |
| `fn_channel_routing_claim` | `lib/mcp/tools/handoff.ts` · `lib/routing/worker.ts` |
| `fn_claim_due_followup_enrollments` | `lib/followup/engine.ts` |
| `fn_configurar_pre_go_live_canal` | `app/api/v1/channel-sessions/[id]/ai-access/route.ts` |
| `fn_conversation_assign` | `app/api/v1/conversations/[id]/claim/route.ts` · `app/api/v1/conversations/[id]/pause-ai/route.ts` · `app/api/v1/conversations/[id]/release/route.ts` · `app/api/v1/conversations/[id]/transfer/route.ts` · `app/api/v1/conversations/_handler.ts` · `lib/escalacao/retomada.ts` · `lib/mcp/tools/governance.ts` |
| `fn_create_tenant_with_owner` | `app/api/v1/admin/tenants/route.ts` |
| `fn_decrypt_oauth` | `app/api/v1/webhooks/nuvemshop/[event]/route.ts` · `app/api/v1/webhooks/nuvemshop/customer-data-request/route.ts` · `app/api/v1/webhooks/nuvemshop/customer-redact/route.ts` · `app/api/v1/webhooks/nuvemshop/store-redact/route.ts` · `app/api/v1/webhooks/waha/[token]/route.ts` · `app/api/v1/webhooks/waha/route.ts` · `lib/webhooks/secrets.ts` · `workers/rag-indexer.ts` |
| `fn_definir_logo_da_organizacao` | `app/api/v1/marca/logo/route.ts` |
| `fn_definir_marca_da_organizacao` | `app/actions/settings/updateMarcaDaOrganizacao.ts` |
| `fn_demanda_encerrar` | `app/api/v1/demandas/[id]/route.ts` |
| `fn_encrypt_oauth` | `app/api/v1/agenda/google/callback/route.ts` · `app/api/v1/integrations/nuvemshop/callback/route.ts` · `lib/webhooks/secrets.ts` |
| `fn_end_support` | `app/api/v1/admin/impersonate/end/route.ts` |
| `fn_estampar_atribuicao_de_anuncio` | `lib/leads/atribuicao-de-anuncio.ts` |
| `fn_finish_channel_connection` | `lib/channels/connect-waha.ts` |
| `fn_followup_apply_step` | `lib/followup/engine.ts` |
| `fn_followup_claim_current` | `lib/agenda/efeito.ts` · `lib/followup/enviar-texto-fixo.ts` |
| `fn_followup_inline_settle` | `lib/followup/enviar-texto-fixo.ts` |
| `fn_followup_job_current` | `lib/agenda/efeito.ts` · `lib/followup/enviar-texto-fixo.ts` |
| `fn_followup_patch` | `lib/followup/engine.ts` |
| `fn_gasto_de_ia_do_mes` | `app/api/v1/admin/tenants/[id]/health/route.ts` · `lib/ai/budget/check.ts` |
| `fn_lgpd_anonymize_contact` | `app/api/v1/lgpd/anonymize/route.ts` |
| `fn_lgpd_cascade_redact_contact` | `lib/lgpd/redact-cascade.ts` |
| `fn_mark_conversation_message` | `lib/channels/meta/ingest.ts` · `lib/channels/zernio/ingest.ts` · `lib/waha/ingest.ts` |
| `fn_meet_delivery_policy` | `lib/agenda/meet-delivery.ts` |
| `fn_mesclar_contatos` | `app/api/v1/contacts/merge/route.ts` |
| `fn_mover_leads_em_lote` | `app/api/v1/leads/bulk/route.ts` |
| `fn_publish_ai_agent_version` | `lib/ai/agents/publish.ts` |
| `fn_publish_followup_flow_version` | `lib/followup/publish.ts` |
| `fn_reply_action` | `app/api/v1/ai/replies/[id]/route.ts` |
| `fn_reply_delivery_policy` | `lib/ai/replies/delivery.ts` |
| `fn_reply_prepare` | `lib/ai/replies/delivery.ts` |
| `fn_reply_receipt_policy` | `lib/ai/replies/delivery.ts` |
| `fn_reply_record_receipt` | `lib/ai/replies/delivery.ts` |
| `fn_request_channel_routing` | `lib/mcp/tools/handoff.ts` |
| `fn_reserve_channel_connection` | `lib/channels/connect-waha.ts` |
| `fn_routing_unassigned_notice` | `lib/routing/worker.ts` |
| `fn_service_begin` | `lib/atendimento/origem.ts` |
| `fn_service_boundary` | `lib/atendimento/origem.ts` |
| `fn_service_event_origin` | `lib/atendimento/origem.ts` |
| `fn_service_observe_command` | `lib/atendimento/origem.ts` |
| `fn_service_status` | `app/api/v1/conversations/[id]/close/route.ts` · `app/api/v1/conversations/_handler.ts` |
| `fn_set_channel_routing` | `app/api/v1/settings/routing/channels/route.ts` |
| `fn_start_support` | `app/api/v1/admin/tenants/[id]/impersonate/route.ts` |
| `fn_support_callback_write_allowed` | `lib/impersonate/support.ts` |
| `fn_support_context` | `lib/impersonate/support.ts` |
| `fn_upsert_wa_contact` | `lib/channels/meta/ingest.ts` · `lib/channels/zernio/ingest.ts` · `lib/messaging/open-shared-contact-conversation.ts` · `lib/waha/ingest.ts` |
| `fn_upsert_wa_conversation` | `lib/channels/meta/ingest.ts` · `lib/channels/zernio/ingest.ts` · `lib/waha/ingest.ts` |
| `fn_user_role_in_org` | `lib/auth/require-role.ts` |
| `jsonb_set_last_alarm_at` | `lib/lgpd/sla-alarm.ts` |
| `retrieve_top_k_chunks` | `workers/ai-response-worker.ts` |

### Índice de arquivos por conjunto de sinais

Os grupos abaixo são disjuntos. A correspondência usa os padrões abaixo sem remover comentários; verificar se é dependência de tipo, transporte ou execução antes de alterar qualquer arquivo.

```text
SDK = @supabase/|(?:@/|/|\.)supabase/(?:admin|server|browser|client)
Auth = \.auth\.(?:getUser|admin\.|getSession|signIn|signOut|mfa|refreshSession|exchangeCodeForSession|onAuthStateChange)
Storage = \.storage\s*\.\s*from\s*\(
Realtime = postgres_changes|useRealtimeChannel\s*\(|\.realtime\.
RPC = \.rpc\s*\(\s*["']([A-Za-z0-9_]+)["']
PostgreSQL direto = (?:from|require\()\s*["']pg["']|new pg\.Pool\(
```

**PostgreSQL direto** (63)

- `lib/agent-engine/agent/abordagem-de-formulario.ts`
- `lib/agent-engine/agent/agent-config.ts`
- `lib/agent-engine/agent/approved-reply.ts`
- `lib/agent-engine/agent/aviso-de-escalacao.ts`
- `lib/agent-engine/agent/case-reply-turn.ts`
- `lib/agent-engine/agent/compaction.ts`
- `lib/agent-engine/agent/draft-reply.ts`
- `lib/agent-engine/agent/followup-flow-classify.ts`
- `lib/agent-engine/agent/followup-turn.ts`
- `lib/agent-engine/agent/human-cases.ts`
- `lib/agent-engine/agent/human-handoff.ts`
- `lib/agent-engine/agent/intent-classifier.ts`
- `lib/agent-engine/agent/meet-delivery.ts`
- `lib/agent-engine/agent/operator-turn.ts`
- `lib/agent-engine/agent/org-memory.ts`
- `lib/agent-engine/agent/playbook-seed.ts`
- `lib/agent-engine/agent/playbook.ts`
- `lib/agent-engine/agent/preview.ts`
- `lib/agent-engine/agent/reentry-knobs.ts`
- `lib/agent-engine/agent/reentry-template.ts`
- `lib/agent-engine/agent/reply-drafts.ts`
- `lib/agent-engine/agent/resolve-turn-agent.ts`
- `lib/agent-engine/agent/router-config.ts`
- `lib/agent-engine/agent/sandbox.ts`
- `lib/agent-engine/agent/schedule-followup.ts`
- `lib/agent-engine/agent/search-knowledge.ts`
- `lib/agent-engine/agent/stage-classifier.ts`
- `lib/agent-engine/cron/scheduler.ts`
- `lib/agent-engine/db/pool.ts`
- `lib/agent-engine/db/repository.ts`
- `lib/agent-engine/db/request-pool.ts`
- `lib/agent-engine/edge/channel/waha-adapter.ts`
- `lib/agent-engine/edge/crm/drain.ts`
- `lib/agent-engine/edge/crm/session-reconciler.ts`
- `lib/agent-engine/edge/crm/session-watchdog.ts`
- `lib/agent-engine/edge/llm/binding-do-ponto.ts`
- `lib/agent-engine/edge/llm/credentials.ts`
- `lib/agent-engine/edge/llm/run-model-call.ts`
- `lib/agent-engine/edge/llm/test-model.ts`
- `lib/agent-engine/flywheel/live.ts`
- `lib/agent-engine/guardrails/before-send.ts`
- `lib/agent-engine/guardrails/camadas-da-org.ts`
- `lib/agent-engine/guardrails/disclosure/template.ts`
- `lib/agent-engine/guardrails/jailbreak/classifier.ts`
- `lib/agent-engine/guardrails/lgpd/legal-basis.ts`
- `lib/agent-engine/guardrails/promise/semantic.ts`
- `lib/agent-engine/guardrails/promise/table.ts`
- `lib/agent-engine/health/circuit.ts`
- `lib/agent-engine/obs/metrics.ts`
- `lib/agent-engine/queue/queue.ts`
- `lib/agrelli/journey/persisted-read-model.ts`
- `lib/ai/elegibilidade/consulta-pg.ts`
- `lib/ai/skills/db.ts`
- `lib/atendimento/aviso-caso-obsoleto.ts`
- `lib/channels/runtime.ts`
- `lib/followup/outcome-stats.ts`
- `lib/followup/retorno-pg.ts`
- `lib/followup/turn-bridge.ts`
- `lib/leads/agent-activity.ts`
- `lib/leads/score-writer.ts`
- `lib/leads/veto-activity.ts`
- `lib/wacalls/events-bridge.ts`
- `workers/agent-worker/main.ts`

**RPC** (4)

- `lib/agrelli/fingerprint/360/postgres.ts`
- `lib/automation/actions/add-tag.ts`
- `lib/mcp/tools/governance.ts`
- `lib/mcp/tools/handoff.ts`

**Realtime** (13)

- `app/app/ai/knowledge/sources/_client.tsx`
- `hooks/ai/useAgentRuns.ts`
- `hooks/auth/InterfaceRefresh.tsx`
- `hooks/inbox/useConversationNotes.ts`
- `hooks/inbox/useConversationsRealtime.ts`
- `hooks/inbox/useMessagesRealtime.ts`
- `hooks/kanban/useBoard.ts`
- `hooks/leads/useLeadTimeline.ts`
- `hooks/notifications/useCrmAlerts.ts`
- `hooks/useAdminInboxRealtime.ts`
- `hooks/useAlertsRealtime.ts`
- `hooks/useTenantHealth.ts`
- `hooks/voice/useVoiceCallSession.ts`

**SDK** (384)

- `app/actions/auth/requestPasswordReset.ts`
- `app/actions/auth/signUp.ts`
- `app/actions/integrations/disconnectNuvemshop.ts`
- `app/actions/onboarding/_shared.ts`
- `app/actions/onboarding/chaveDaIa.ts`
- `app/actions/onboarding/createDefaultAgent.ts`
- `app/actions/onboarding/finishOnboarding.ts`
- `app/actions/settings/apagarDadosOperacionaisDaOrganizacao.ts`
- `app/actions/settings/trocarIdioma.ts`
- `app/actions/settings/updateAdInsightsConnection.ts`
- `app/actions/settings/updateAdPlatformConnection.ts`
- `app/actions/settings/updateBranding.ts`
- `app/actions/settings/updateGoogleOAuth.ts`
- `app/actions/settings/updatePipelineConfig.ts`
- `app/actions/shell/setActiveOrg.ts`
- `app/admin/(protected)/google/page.tsx`
- `app/admin/(protected)/tenants/[id]/layout.tsx`
- `app/api/v1/acquisition/fingerprint/360/route.ts`
- `app/api/v1/acquisition/fingerprint/route.ts`
- `app/api/v1/admin/audit/route.ts`
- `app/api/v1/admin/inbox/conversations/[id]/route.ts`
- `app/api/v1/admin/inbox/conversations/route.ts`
- `app/api/v1/admin/incidents/[id]/resolve/route.ts`
- `app/api/v1/admin/incidents/[id]/route.ts`
- `app/api/v1/admin/incidents/route.ts`
- `app/api/v1/admin/lgpd/requests/[id]/route.ts`
- `app/api/v1/admin/lgpd/requests/route.ts`
- `app/api/v1/admin/tenants/[id]/reactivate/route.ts`
- `app/api/v1/admin/tenants/[id]/route.ts`
- `app/api/v1/admin/tenants/[id]/suspend/route.ts`
- `app/api/v1/admin/usage/route.ts`
- `app/api/v1/ads/meta/accounts/route.ts`
- `app/api/v1/ads/meta/campaigns/route.ts`
- `app/api/v1/agenda/agendamentos/[id]/google/meet/_action.ts`
- `app/api/v1/agenda/agendamentos/[id]/google/resolver/route.ts`
- `app/api/v1/agenda/agendamentos/[id]/route.ts`
- `app/api/v1/agenda/agendamentos/route.ts`
- `app/api/v1/agenda/google/calendarios/atualizar/route.ts`
- `app/api/v1/agenda/google/calendarios/route.ts`
- `app/api/v1/agenda/google/desconectar/route.ts`
- `app/api/v1/agenda/horarios-livres/route.ts`
- `app/api/v1/agenda/tipos/route.ts`
- `app/api/v1/agenda/vinculos/route.ts`
- `app/api/v1/ai/agents/[id]/duplicate/route.ts`
- `app/api/v1/ai/agents/[id]/pause/route.ts`
- `app/api/v1/ai/agents/[id]/proposals/[pid]/apply/route.ts`
- `app/api/v1/ai/agents/[id]/proposals/route.ts`
- `app/api/v1/ai/agents/[id]/publish/route.ts`
- `app/api/v1/ai/agents/[id]/reconcile/route.ts`
- `app/api/v1/ai/agents/[id]/route.ts`
- `app/api/v1/ai/agents/[id]/runs/route.ts`
- `app/api/v1/ai/agents/[id]/versions/[vid]/route.ts`
- `app/api/v1/ai/agents/[id]/versions/[vid]/test/route.ts`
- `app/api/v1/ai/agents/[id]/versions/route.ts`
- `app/api/v1/ai/agents/assignable/route.ts`
- `app/api/v1/ai/agents/route.ts`
- `app/api/v1/ai/automatico-ativo/route.ts`
- `app/api/v1/ai/budget/route.ts`
- `app/api/v1/ai/cases/[id]/reply/route.ts`
- `app/api/v1/ai/cases/[id]/route.ts`
- `app/api/v1/ai/cases/route.ts`
- `app/api/v1/ai/credentials/[id]/revalidate/route.ts`
- `app/api/v1/ai/credentials/[id]/route.ts`
- `app/api/v1/ai/credentials/route.ts`
- `app/api/v1/ai/evolution/route.ts`
- `app/api/v1/ai/followup-flows/[id]/disable/route.ts`
- `app/api/v1/ai/followup-flows/[id]/publish/route.ts`
- `app/api/v1/ai/followup-flows/[id]/rollback/route.ts`
- `app/api/v1/ai/followup-flows/[id]/route.ts`
- `app/api/v1/ai/followup-flows/route.ts`
- `app/api/v1/ai/followups/enrollments/[id]/cancel/route.ts`
- `app/api/v1/ai/followups/enrollments/[id]/pause/route.ts`
- `app/api/v1/ai/followups/enrollments/[id]/resume/route.ts`
- `app/api/v1/ai/followups/enrollments/[id]/skip/route.ts`
- `app/api/v1/ai/followups/enrollments/[id]/snooze/route.ts`
- `app/api/v1/ai/followups/enrollments/route.ts`
- `app/api/v1/ai/followups/promises/[id]/cancel/route.ts`
- `app/api/v1/ai/followups/queue/route.ts`
- `app/api/v1/ai/guardrail-layers/route.ts`
- `app/api/v1/ai/inbox/[id]/route.ts`
- `app/api/v1/ai/inbox/resolve-all/route.ts`
- `app/api/v1/ai/inbox/route.ts`
- `app/api/v1/ai/knowledge/chave/route.ts`
- `app/api/v1/ai/knowledge/sources/[id]/trechos/route.ts`
- `app/api/v1/ai/memory/entries/[id]/route.ts`
- `app/api/v1/ai/memory/entries/route.ts`
- `app/api/v1/ai/memory/route.ts`
- `app/api/v1/ai/memory/versions/[id]/route.ts`
- `app/api/v1/ai/operator-metrics/route.ts`
- `app/api/v1/ai/pacing/route.ts`
- `app/api/v1/ai/providers/[provider]/models/route.ts`
- `app/api/v1/ai/providers/route.ts`
- `app/api/v1/ai/routers/[id]/members/route.ts`
- `app/api/v1/ai/routers/[id]/route.ts`
- `app/api/v1/ai/routers/[id]/test/route.ts`
- `app/api/v1/ai/routers/route.ts`
- `app/api/v1/ai/runs/route.ts`
- `app/api/v1/ai/skills/[name]/install/route.ts`
- `app/api/v1/ai/skills/[name]/route.ts`
- `app/api/v1/ai/skills/import/route.ts`
- `app/api/v1/ai/skills/route.ts`
- `app/api/v1/ai/usage/route.ts`
- `app/api/v1/attendants/availability/[user_id]/route.ts`
- `app/api/v1/audit/export/route.ts`
- `app/api/v1/audit/route.ts`
- `app/api/v1/automation-rules/[id]/route.ts`
- `app/api/v1/automation-rules/[id]/runs/route.ts`
- `app/api/v1/automation-rules/route.ts`
- `app/api/v1/automation-rules/runs/[runId]/resend/route.ts`
- `app/api/v1/automation-rules/runs/route.ts`
- `app/api/v1/channel-sessions/[id]/qr/route.ts`
- `app/api/v1/channel-sessions/[id]/reconnect/route.ts`
- `app/api/v1/channel-sessions/[id]/route.ts`
- `app/api/v1/channel-sessions/route.ts`
- `app/api/v1/channels/official/route.ts`
- `app/api/v1/channels/partner/route.ts`
- `app/api/v1/channels/partner/templates/route.ts`
- `app/api/v1/channels/templates/route.ts`
- `app/api/v1/contacts/[id]/proposals/[proposal_id]/route.ts`
- `app/api/v1/contacts/[id]/proposals/route.ts`
- `app/api/v1/contacts/duplicates/route.ts`
- `app/api/v1/contacts/route.ts`
- `app/api/v1/conversation-tags/route.ts`
- `app/api/v1/conversations/[id]/draft-reply/route.ts`
- `app/api/v1/conversations/[id]/mark-read/route.ts`
- `app/api/v1/conversations/[id]/notes/[noteId]/route.ts`
- `app/api/v1/conversations/[id]/reactivate-bot/route.ts`
- `app/api/v1/conversations/[id]/snooze/route.ts`
- `app/api/v1/conversations/[id]/usable-for-rag/route.ts`
- `app/api/v1/conversations/open-with-contact/route.ts`
- `app/api/v1/cron/agenda-google-push/route.ts`
- `app/api/v1/cron/agenda-google-refresh/route.ts`
- `app/api/v1/cron/agenda-google-sync/route.ts`
- `app/api/v1/cron/agenda-reminder/route.ts`
- `app/api/v1/cron/attendant-heartbeat/route.ts`
- `app/api/v1/cron/channel-health/route.ts`
- `app/api/v1/cron/contact-phones/route.ts`
- `app/api/v1/cron/contact-proposals-watcher/route.ts`
- `app/api/v1/cron/data-retention/route.ts`
- `app/api/v1/cron/event-log-drain/route.ts`
- `app/api/v1/cron/kb-conversations-batch/route.ts`
- `app/api/v1/cron/lgpd-sla-watcher/route.ts`
- `app/api/v1/cron/risk-watcher/route.ts`
- `app/api/v1/cron/snooze-watcher/route.ts`
- `app/api/v1/cron/sync-model-catalog/route.ts`
- `app/api/v1/cron/webhook-log-retention/route.ts`
- `app/api/v1/lead-captures/route.ts`
- `app/api/v1/leads/[id]/lose/route.ts`
- `app/api/v1/leads/[id]/next-action/route.ts`
- `app/api/v1/leads/[id]/reactivation/route.ts`
- `app/api/v1/leads/[id]/route.ts`
- `app/api/v1/leads/[id]/win/route.ts`
- `app/api/v1/leads/at-risk/route.ts`
- `app/api/v1/leads/import/route.ts`
- `app/api/v1/leads/reactivations/route.ts`
- `app/api/v1/leads/route.ts`
- `app/api/v1/lgpd/requests/[id]/preview/route.ts`
- `app/api/v1/lgpd/requests/route.ts`
- `app/api/v1/message-templates/[id]/route.ts`
- `app/api/v1/message-templates/route.ts`
- `app/api/v1/messages/route.ts`
- `app/api/v1/notifications/push/route.ts`
- `app/api/v1/onboarding/whatsapp/qr/route.ts`
- `app/api/v1/onboarding/whatsapp/session/route.ts`
- `app/api/v1/pipelines/[id]/agent-mapping/route.ts`
- `app/api/v1/pipelines/[id]/route.ts`
- `app/api/v1/pipelines/[id]/stages/[stageId]/route.ts`
- `app/api/v1/pipelines/[id]/stages/route.ts`
- `app/api/v1/pipelines/_funis.ts`
- `app/api/v1/pipelines/_handler.ts`
- `app/api/v1/pipelines/default/route.ts`
- `app/api/v1/pipelines/route.ts`
- `app/api/v1/products/[id]/route.ts`
- `app/api/v1/products/import/route.ts`
- `app/api/v1/products/route.ts`
- `app/api/v1/settings/api-tokens/[id]/revoke/route.ts`
- `app/api/v1/settings/api-tokens/route.ts`
- `app/api/v1/settings/routing/route.ts`
- `app/api/v1/system/agent/route.ts`
- `app/api/v1/system/instalacao/route.ts`
- `app/api/v1/system/update/route.ts`
- `app/api/v1/system/version/route.ts`
- `app/api/v1/tasks/[id]/route.ts`
- `app/api/v1/tasks/route.ts`
- `app/api/v1/team/[user_id]/_shared.ts`
- `app/api/v1/team/[user_id]/interface/route.ts`
- `app/api/v1/team/[user_id]/reactivate/route.ts`
- `app/api/v1/team/[user_id]/revoke/route.ts`
- `app/api/v1/team/invites/[id]/resend/route.ts`
- `app/api/v1/team/invites/[id]/revoke/route.ts`
- `app/api/v1/team/invites/route.ts`
- `app/api/v1/voice/calls/[id]/accept/route.ts`
- `app/api/v1/voice/calls/[id]/reject/route.ts`
- `app/api/v1/voice/calls/[id]/route.ts`
- `app/api/v1/voice/calls/[id]/webrtc/route.ts`
- `app/api/v1/voice/calls/history/route.ts`
- `app/api/v1/voice/calls/route.ts`
- `app/api/v1/voice/events/route.ts`
- `app/api/v1/voice/opt-in/route.ts`
- `app/api/v1/voice/sessions/pair/route.ts`
- `app/api/v1/voice/sessions/route.ts`
- `app/api/v1/voice/sessions/status/route.ts`
- `app/api/v1/webhook-sources/[id]/events/route.ts`
- `app/api/v1/webhook-sources/[id]/route.ts`
- `app/api/v1/webhook-sources/route.ts`
- `app/api/v1/webhooks/channel/[token]/route.ts`
- `app/api/v1/webhooks/in/[token]/route.ts`
- `app/api/v1/webhooks/meta/[token]/route.ts`
- `app/app/ads/meta/page.tsx`
- `app/app/agenda/page.tsx`
- `app/app/ai/agents/[id]/_actions.ts`
- `app/app/ai/agents/[id]/page.tsx`
- `app/app/ai/agents/_actions.ts`
- `app/app/ai/agents/new/page.tsx`
- `app/app/ai/agents/page.tsx`
- `app/app/ai/credentials/page.tsx`
- `app/app/ai/followups/[id]/page.tsx`
- `app/app/ai/followups/page.tsx`
- `app/app/ai/knowledge/sources/page.tsx`
- `app/app/ai/memory/page.tsx`
- `app/app/ai/routers/[id]/page.tsx`
- `app/app/ai/routers/page.tsx`
- `app/app/ai/skills/page.tsx`
- `app/app/ai/usage/page.tsx`
- `app/app/contacts/[id]/page.tsx`
- `app/app/integrations/nuvemshop/page.tsx`
- `app/app/journey/fingerprint/explorer/page.tsx`
- `app/app/journey/fingerprint/page.tsx`
- `app/app/kanban/page.tsx`
- `app/app/layout.tsx`
- `app/app/leads/[id]/page.tsx`
- `app/app/pipelines/[id]/page.tsx`
- `app/app/products/page.tsx`
- `app/app/settings/atendimento/page.tsx`
- `app/app/settings/conversoes/page.tsx`
- `app/app/settings/marca/page.tsx`
- `app/app/settings/meta-ads/page.tsx`
- `app/app/settings/security/page.tsx`
- `app/app/settings/tenant/agenda/page.tsx`
- `app/app/settings/tenant/page.tsx`
- `app/app/settings/tenant/pipelines/page.tsx`
- `app/onboarding/layout.tsx`
- `app/onboarding/setup-ai/page.tsx`
- `app/onboarding/testar/page.tsx`
- `app/onboarding/welcome/page.tsx`
- `app/public-env-script.tsx`
- `components/shell/OrganizationTransitionProvider.tsx`
- `lib/agenda/consulta.ts`
- `lib/agenda/google/calendar-executor.ts`
- `lib/agenda/google/candidates.ts`
- `lib/agenda/google/config.ts`
- `lib/agenda/google/membros.ts`
- `lib/agenda/google/sync-executor.ts`
- `lib/agenda/google/sync-store.ts`
- `lib/agenda/google/vinculo.ts`
- `lib/agenda/protecao-followup.ts`
- `lib/agent-engine/edge/crm/mcp-client.ts`
- `lib/agent-engine/edge/crm/send-ledger.ts`
- `lib/ai/agents/duplicate.ts`
- `lib/ai/agents/escopo.ts`
- `lib/ai/agents/first-publication.ts`
- `lib/ai/agents/operation.ts`
- `lib/ai/agents/org-tem-automatico.ts`
- `lib/ai/apply-proposal.ts`
- `lib/ai/classifier-models.ts`
- `lib/ai/cost.ts`
- `lib/ai/credenciais/guardar.ts`
- `lib/ai/credentials.ts`
- `lib/ai/dispatcher/index.ts`
- `lib/ai/elegibilidade/autorizacao.ts`
- `lib/ai/elegibilidade/consulta-pre-go-live.ts`
- `lib/ai/elegibilidade/consulta-supabase.ts`
- `lib/ai/embeddings/chave.ts`
- `lib/ai/gateway-binding.ts`
- `lib/ai/handoff/aviso-ao-lead.ts`
- `lib/ai/handoff/triggers.ts`
- `lib/ai/inbox-destino.ts`
- `lib/ai/log-invocation.ts`
- `lib/ai/memoria-da-org.ts`
- `lib/ai/rag/ingest/conversations.ts`
- `lib/ai/rag/version.ts`
- `lib/ai/runtime/cost.ts`
- `lib/ai/runtime/handoff.ts`
- `lib/ai/runtime/history.ts`
- `lib/ai/runtime/mcp_token.ts`
- `lib/ai/runtime/tools.ts`
- `lib/atendimento/origem-mensagem.ts`
- `lib/auth/provision.ts`
- `lib/auth/vinculo-revogado.ts`
- `lib/automation/desfecho-do-envio.ts`
- `lib/automation/engine.handler.ts`
- `lib/automation/engine.ts`
- `lib/automation/janela-do-canal.ts`
- `lib/automation/start-conversation.ts`
- `lib/automation/throttle.ts`
- `lib/automation/types.ts`
- `lib/branding/instalacao.ts`
- `lib/branding/saida.ts`
- `lib/catalogo/moeda-da-org.ts`
- `lib/channels/adapters/meta-cloud.ts`
- `lib/channels/adapters/zernio.ts`
- `lib/channels/arquivo-de-webhook.ts`
- `lib/channels/conferir-definicao.ts`
- `lib/channels/connect.ts`
- `lib/channels/contato-por-telefone.ts`
- `lib/channels/health.ts`
- `lib/channels/inbound.ts`
- `lib/channels/meta/credentials.ts`
- `lib/channels/meta/send-template-for-session.ts`
- `lib/channels/meta/session.ts`
- `lib/channels/meta/template-sync.ts`
- `lib/channels/onboarding-session.ts`
- `lib/channels/reactivate.ts`
- `lib/channels/retencao-do-arquivo.ts`
- `lib/channels/selectable.ts`
- `lib/channels/zernio/avisos.ts`
- `lib/channels/zernio/credentials.ts`
- `lib/channels/zernio/templates.ts`
- `lib/contacts/proposta-de-dado.ts`
- `lib/conversoes/envio.handler.ts`
- `lib/conversoes/estado-da-conexao.ts`
- `lib/conversoes/leitura-da-atribuicao.ts`
- `lib/conversoes/registro-de-envio.ts`
- `lib/dev/kick-local-pipeline.ts`
- `lib/email/templates/acesso-gotrue.ts`
- `lib/escalacao/atendentes.ts`
- `lib/escalacao/atendimento-manual.ts`
- `lib/escalacao/chamados.ts`
- `lib/escalacao/continuidade.ts`
- `lib/event-log/drain-loop.ts`
- `lib/event-log/drain.ts`
- `lib/followup/agent-followup-gate.ts`
- `lib/followup/aplicar-inbound.ts`
- `lib/followup/enroll.ts`
- `lib/followup/gatilho-caso.handler.ts`
- `lib/followup/gatilho-caso.ts`
- `lib/followup/gatilho-etapa.handler.ts`
- `lib/followup/gatilho-etapa.ts`
- `lib/followup/intervencao.ts`
- `lib/followup/persistir-resposta.ts`
- `lib/followup/rascunho.ts`
- `lib/followup/reactivity.handler.ts`
- `lib/followup/retorno-crm.ts`
- `lib/followup/silence-sweep.ts`
- `lib/inbox/atividade-de-comando.ts`
- `lib/instalacao/retrato.ts`
- `lib/leads/activity-emitter.ts`
- `lib/leads/encerramento.ts`
- `lib/leads/nascimento-do-lead.ts`
- `lib/leads/radar-de-risco.ts`
- `lib/leads/reactivation.ts`
- `lib/leads/risk-worker.ts`
- `lib/leads/stage-operations.ts`
- `lib/legal/operador.ts`
- `lib/lgpd/export-collector.ts`
- `lib/lgpd/repository.ts`
- `lib/mcp/auth.ts`
- `lib/mcp/server.ts`
- `lib/mcp/tools/catalog.ts`
- `lib/mcp/tools/operacao.ts`
- `lib/mcp/types.ts`
- `lib/messaging/presenca.ts`
- `lib/notifications/web_push.ts`
- `lib/operacao/entradas-automaticas.ts`
- `lib/plataformas-de-anuncio/credenciais-de-leitura.ts`
- `lib/plataformas-de-anuncio/credenciais.ts`
- `lib/realtime/channels.ts`
- `lib/relogio/executar.ts`
- `lib/routing/channel-policies.ts`
- `lib/routing/eligibles.ts`
- `lib/routing/queue.ts`
- `lib/settings/apagar-dados-operacionais.ts`
- `lib/supabase/admin-client.ts`
- `lib/supabase/admin.ts`
- `lib/supabase/server.ts`
- `lib/tarefas/atividade.ts`
- `lib/team/convites.ts`
- `lib/voice/desparear.ts`
- `lib/voice/guarda.ts`
- `lib/wacalls/calls.ts`
- `lib/wacalls/session.ts`
- `lib/webhooks/captacao.ts`
- `lib/webhooks/retencao-da-captacao.ts`
- `workers/ai-handoff-from-sentiment.handler.ts`

**SDK, Auth** (61)

- `app/(public)/layout.tsx`
- `app/(public)/login/forgot/page.tsx`
- `app/(public)/login/mfa/page.tsx`
- `app/(public)/login/page.tsx`
- `app/(public)/login/recovery/page.tsx`
- `app/(public)/login/reset/page.tsx`
- `app/(public)/signup/page.tsx`
- `app/403/page.tsx`
- `app/500/page.tsx`
- `app/account-suspended/page.tsx`
- `app/acesso-revogado/page.tsx`
- `app/actions/auth/confirmMfaEnroll.ts`
- `app/actions/auth/enrollMfa.ts`
- `app/actions/auth/politicaDeMfa.ts`
- `app/actions/auth/recoverOrganization.ts`
- `app/actions/auth/signInWithPassword.ts`
- `app/actions/auth/signOut.ts`
- `app/actions/auth/updatePassword.ts`
- `app/actions/auth/useRecoveryCode.ts`
- `app/actions/auth/verifyMfa.ts`
- `app/actions/settings/regenerateRecoveryCodes.ts`
- `app/actions/settings/signOutEverywhere.ts`
- `app/actions/team/acceptInvite.ts`
- `app/admin/forbidden/page.tsx`
- `app/api/v1/admin/audit/[entryId]/route.ts`
- `app/api/v1/admin/platform-admins/route.ts`
- `app/api/v1/admin/users/[id]/route.ts`
- `app/api/v1/admin/users/route.ts`
- `app/api/v1/ai/followups/enrollments/[id]/route.ts`
- `app/api/v1/attendants/availability/route.ts`
- `app/api/v1/auth/realtime-token/route.ts`
- `app/api/v1/auth/support/route.ts`
- `app/api/v1/contacts/[id]/crm-summary/route.ts`
- `app/api/v1/contacts/[id]/route.ts`
- `app/api/v1/contacts/[id]/timeline/route.ts`
- `app/api/v1/conversations/[id]/messages/route.ts`
- `app/api/v1/conversations/[id]/retention/route.ts`
- `app/api/v1/conversations/[id]/route.ts`
- `app/api/v1/conversations/counts/route.ts`
- `app/api/v1/conversations/route.ts`
- `app/api/v1/leads/[id]/timeline/route.ts`
- `app/api/v1/leads/proposals/route.ts`
- `app/api/v1/pipelines/[id]/board/route.ts`
- `app/api/v1/team/assignable/route.ts`
- `app/api/v1/team/invite/route.ts`
- `app/api/v1/team/route.ts`
- `app/auth/confirm/route.ts`
- `app/get-started/page.tsx`
- `app/legal/layout.tsx`
- `app/legal/privacy/page.tsx`
- `app/legal/terms/page.tsx`
- `app/not-found.tsx`
- `app/team/accept-invite/[token]/page.tsx`
- `hooks/auth/AuthProvider.tsx`
- `lib/agrelli/journey/saved-views/authority.ts`
- `lib/audit/index.ts`
- `lib/auth/requirePlatformAdmin.ts`
- `lib/auth/server.ts`
- `lib/leads/timeline-query.ts`
- `lib/mcp/tools/_users.ts`
- `lib/users/nome-do-atendente.ts`

**SDK, Auth, RPC** (7)

- `app/api/v1/admin/impersonate/end/route.ts`
- `app/api/v1/conversations/[id]/notes/route.ts`
- `app/api/v1/lgpd/anonymize/route.ts`
- `app/api/v1/metrics/attendants/route.ts`
- `app/api/v1/reports/activities/route.ts`
- `lib/auth/require-role.ts`
- `lib/impersonate/support.ts`

**SDK, Auth, Storage** (1)

- `app/api/v1/messages/[id]/media/route.ts`

**SDK, PostgreSQL direto** (1)

- `lib/agent-engine/agent/inbound-turn.ts`

**SDK, RPC** (82)

- `app/actions/onboarding/montarQuadro.ts`
- `app/actions/settings/updateMarcaDaOrganizacao.ts`
- `app/actions/settings/updateProfile.ts`
- `app/actions/settings/updateTenant.ts`
- `app/api/v1/admin/dashboard/kpis/route.ts`
- `app/api/v1/admin/tenants/[id]/health/route.ts`
- `app/api/v1/admin/tenants/[id]/impersonate/route.ts`
- `app/api/v1/admin/tenants/route.ts`
- `app/api/v1/agenda/agendamentos/_handler.ts`
- `app/api/v1/agenda/configuracao/route.ts`
- `app/api/v1/agenda/google/callback/route.ts`
- `app/api/v1/ai/agents/[id]/tool-usage/route.ts`
- `app/api/v1/ai/knowledge/sources/[id]/reindex/route.ts`
- `app/api/v1/ai/knowledge/sources/[id]/route.ts`
- `app/api/v1/ai/replies/[id]/route.ts`
- `app/api/v1/channel-sessions/[id]/ai-access/route.ts`
- `app/api/v1/contacts/_handler.ts`
- `app/api/v1/contacts/import/route.ts`
- `app/api/v1/contacts/merge/route.ts`
- `app/api/v1/conversations/[id]/claim/route.ts`
- `app/api/v1/conversations/[id]/close/route.ts`
- `app/api/v1/conversations/[id]/pause-ai/route.ts`
- `app/api/v1/conversations/[id]/release/route.ts`
- `app/api/v1/conversations/[id]/transfer/route.ts`
- `app/api/v1/conversations/_handler.ts`
- `app/api/v1/cron/followup-flow-worker/route.ts`
- `app/api/v1/cron/recover-stuck-messages/route.ts`
- `app/api/v1/demandas/[id]/route.ts`
- `app/api/v1/integrations/nuvemshop/callback/route.ts`
- `app/api/v1/leads/[id]/move/route.ts`
- `app/api/v1/leads/_handler.ts`
- `app/api/v1/leads/bulk/route.ts`
- `app/api/v1/lgpd/requests/[id]/approve/route.ts`
- `app/api/v1/metrics/atrito/route.ts`
- `app/api/v1/settings/routing/channels/route.ts`
- `app/api/v1/webhooks/nuvemshop/[event]/route.ts`
- `app/api/v1/webhooks/nuvemshop/customer-data-request/route.ts`
- `app/api/v1/webhooks/nuvemshop/customer-redact/route.ts`
- `app/api/v1/webhooks/nuvemshop/store-redact/route.ts`
- `app/api/v1/webhooks/waha/[token]/route.ts`
- `app/api/v1/webhooks/waha/route.ts`
- `lib/agenda/efeito.ts`
- `lib/agenda/meet-delivery.ts`
- `lib/agrelli/fingerprint/360/report.ts`
- `lib/agrelli/fingerprint/report.ts`
- `lib/ai/agents/legacy-notice.ts`
- `lib/ai/agents/publish.ts`
- `lib/ai/budget/check.ts`
- `lib/ai/handoff/orchestrator.ts`
- `lib/ai/knowledge/busca.ts`
- `lib/ai/replies/delivery.ts`
- `lib/ai/runtime/agent.ts`
- `lib/ai/runtime/finalize.ts`
- `lib/atendimento/origem.ts`
- `lib/auth/aplicar-convite.ts`
- `lib/channels/connect-waha.ts`
- `lib/channels/meta/ingest.ts`
- `lib/channels/pos-entrada.ts`
- `lib/channels/zernio/ingest.ts`
- `lib/contacts/cpf.ts`
- `lib/escalacao/retomada.ts`
- `lib/followup/engine.ts`
- `lib/followup/enviar-texto-fixo.ts`
- `lib/followup/gatilho-presenca.handler.ts`
- `lib/followup/publish.ts`
- `lib/followup/reactivity.ts`
- `lib/leads/activity-write-failure.ts`
- `lib/leads/agent-stage-sync.ts`
- `lib/leads/appointment-stage-move.ts`
- `lib/leads/atribuicao-de-anuncio.ts`
- `lib/leads/handoff-stage-move.ts`
- `lib/leads/risk-seed.ts`
- `lib/lgpd/redact-cascade.ts`
- `lib/lgpd/sla-alarm.ts`
- `lib/messaging/open-shared-contact-conversation.ts`
- `lib/routing/worker.ts`
- `lib/waha/ingest.ts`
- `lib/webhooks/secrets.ts`
- `workers/ai-response-worker.ts`
- `workers/ai-sentiment-worker.ts`
- `workers/lgpd-redact-worker.ts`
- `workers/rag-indexer.ts`

**SDK, Realtime** (3)

- `hooks/notifications/useInboundMessageAlerts.ts`
- `hooks/realtime/useRealtimeChannel.ts`
- `lib/supabase/browser.ts`

**SDK, Storage** (11)

- `app/api/v1/channels/partner/templates/media/route.ts`
- `app/api/v1/contacts/[id]/avatar/route.ts`
- `app/api/v1/conversations/[id]/media/route.ts`
- `app/api/v1/cron/contact-avatars/route.ts`
- `app/api/v1/lgpd/requests/[id]/route.ts`
- `lib/agent-engine/agent/media-parts.ts`
- `lib/agent-engine/agent/skill-references.ts`
- `lib/ai/rag/ingest/documento.ts`
- `lib/ai/rag/ingest/policy.ts`
- `lib/lgpd/storage-redaction-queue.ts`
- `lib/notifications/push.handler.ts`

**SDK, Storage, PostgreSQL direto** (2)

- `lib/ai/skills/install.ts`
- `workers/media-derive-worker.ts`

**SDK, Storage, RPC** (6)

- `app/api/v1/ai/knowledge/sources/route.ts`
- `app/api/v1/ai/knowledge/sources/upload/route.ts`
- `app/api/v1/marca/logo/route.ts`
- `app/api/v1/messages/_handler.ts`
- `workers/lgpd-export-worker.ts`
- `workers/media-persist-worker.ts`
