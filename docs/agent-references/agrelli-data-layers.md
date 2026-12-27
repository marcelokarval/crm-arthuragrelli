# Referência normativa do CRM — agrelli-data-layers

Parte de [AGENTS.md](../../AGENTS.md); ler antes de atuar no escopo indicado na raiz. Não concede novas permissões. Paths em crases e comandos continuam relativos à raiz do repositório. Remissões herdadas a outras seções de AGENTS seguem sua tabela de leitura obrigatória.

**Fronteira vigente.** A [fase pré-formulário](../agrelli/fase-1-escopo-recuperacao-e-sequencia.md) termina na página do formulário. No v1, reenvios por `requestId` enriquecem o fato; no [FP360](../agrelli/fingerprint-context-contract.md#evolução-360-autorizada--02102026), evento do provider e chegada explícita do CP têm grãos distintos, replay não cria chegada e retenção privada criptografada não amplia projeções. CP continua independente. Visitante técnico não é pessoa, e o script histórico de Typeform não autoriza importação ou promoção.

**Leitura do catálogo preservado.** Os nomes e versões abaixo são registro de origem; conferir o [catálogo conciliado](../agrelli/camadas-de-dados-e-integracoes.md), o [SDD de infraestrutura](../agrelli/infraestrutura/SDD.md) e o [contrato Hermes](../agrelli/plataforma/HERMES.md) para os limites atuais. `external` não prova admissão Hermes. CAPI é bloqueado no pré-formulário; pós-formulário requer decisão G5 e autorização específica, sem regra inferida de submissão ou qualificação.

## Ecossistema Agrelli — Ferramentas, Camadas de Dados e Promoção de Identidade

O projeto integra a esteira de alta conversão imobiliária/investimentos Agrelli.
A especificação canônica completa, inventário de `.env` e contratos de integração vivem em [`docs/agrelli/camadas-de-dados-e-integracoes.md`](../../docs/agrelli/camadas-de-dados-e-integracoes.md).

### As 4 Camadas de Dados (Data Layers)
1. **Camada 0 — Origem Bruta (`agrelli_source.source_records`):** Registros de ingestão imutáveis e auditáveis com HMAC de linhagem (Fingerprint Pro, cliques de Meta Ads, submissões TypeForm).
2. **Camada 1 — Identidade técnica (`agrelli_identity`):** `visitor_identities` (identificadores técnicos do provider/browser, não indivíduos) + `fingerprint_observations` (visitas, confiança, device) + `identity_decisions` (decisões registradas, sem autorização automática de promoção).
3. **Camada 2 — Jornada Comportamental (`agrelli_journey.events`):** Fatos de navegação cronológica (`page_requested`, `cta_clicked`, `form_intent`) com atribuição e revisões de UTM enriquecidas (`enrichment_revisions`).
4. **Camada 3 — Aplicação de Vendas & CRM (`application` e `public.contacts`):** Contrato futuro de qualificação Typeform (`application.applications`) e vínculo (`application.application_contacts` ➔ `public.contacts`); fora da ingestão autorizada nesta fase.

### Identidade técnica não é pessoa
- No cockpit inicial, `"Visitante #" + hash` é apenas uma máscara de pseudonimização criptográfica de `agrelli_identity.visitor_identities`. **Não é dado estático nem fictício.**
- No Radar Pré-Lead, exibir somente contexto técnico minimizado e autorizado. Não inferir pessoa, contato ou lead a partir do navegador.
- Promoção por `agrelli_upsert_person_contact_projection_v2` é capacidade de fase futura, condicionada a contrato e novo pedido humano específico; não é ação automática autorizada por este guia.

### Integrações documentadas — não comprovadas como ativas por este inventário
**Direção Agrelli aprovada em 2026-10-03:** DataCrazy é a ferramenta atual; Chatwoot é o destino de atendimento/mensageria. WAHA e WaCalls ficam desativados. O catálogo abaixo registra ferramentas disponíveis/históricas e não autoriza sua ativação. Worker e scheduler são processos separados com contratos e readiness próprios; não implantá-los implicitamente nem duplicar consumidores. Regras e estados no [SDD](../../docs/agrelli/infraestrutura/SDD.md).

- **Mídia Paga:** Meta Ads (Graph API v21 para decodificação de campanhas/criativos), Meta CAPI (apenas pós-formulário/qualificação — **bloqueado no pré-form**), Google Ads API.
- **Rastreamento & Identidade:** Fingerprint Pro (Server API + Browser), tokens de diagnóstico de tracking, HMAC de linhagem.
- **Captura & Formulários:** TypeForm API (`TYPEFORM_ACCESS_TOKEN`) para ingestão de aplicações e qualificação.
- **Mensageria & WhatsApp:** Evolution API (WhatsApp direto com lead), Telnyx (telefonia/SMS), ManyChat (Instagram/Messenger), Chatwoot (inbox humano), Telegram Bots (alertas em tempo real).
- **CRM & Enriquecimento:** DataCrazy (CRM & prospecção), Mautic (automação de e-mail), DirectSkip / REIQ / REISift (skip tracing imobiliário).
- **Agendamento:** Google Calendar Closers (sincronização de agenda de reuniões).
- **Inteligência Artificial:** Model Gateways (DeepSeek, OmniRoute, GLM, Google), Kokoro TTS (áudio neural WhatsApp), Langfuse e OpenTelemetry (rastreamento e observabilidade).

