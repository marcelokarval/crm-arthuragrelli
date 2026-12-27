# Arquitetura de Camadas de Dados, Ferramentas e Integrações — Ecossistema Agrelli & DeskcommCRM

> **[Direção da Plataforma Agrelli](plataforma/README.md)** — A estrutura anterior e o catálogo abaixo não comprovam serviços ativos. Para os novos contratos de identidade, sincronização e persistência, consultar a arquitetura de destino.

> **Direção de canais/serviços — 2026-10-03:** o [SDD de infraestrutura](infraestrutura/SDD.md) registra DataCrazy atual, Chatwoot destino, WAHA/WaCalls desativados e execução por serviços separados. O catálogo abaixo é histórico/de capacidades disponíveis, não autorização de operação ou lista de dependências obrigatórias.

> **Status:** Referência das camadas de origem. O catálogo de ferramentas é histórico; a fronteira vigente e os contratos proprietários regem qualquer uso.
> **Data:** 2026-09-14  
> **Contexto:** Funil VSL2 / VSL3, Radar Pré-Lead, Ingestão Fingerprint Pro, Integrações de Tráfego e Promoção de Identidade

> **Reconciliação técnica — 2026-10-01:** este documento combina intenção e implementação parcial. Consulte a [avaliação do checkout](avaliacao-supabase-e-modelagem-2026-10-01.md) para divergências sobre payload bruto, identidade, atribuição, integração IA e CAPI. Não tratar o catálogo de ferramentas como prova de operação; regras conflitantes requerem resolução na fonte proprietária.

---

## 1. Visão Geral da Arquitetura

O CRM Agrelli evolui sobre a base DeskcommCRM. A visão de produto abrange toda a jornada de aquisição, da origem anônima ao atendimento e pós-venda. A fase operacional atual é menor; o CP permanece um projeto independente e fornece eventos por contrato.

As quatro camadas separam proveniência, contexto técnico, comportamento e dados comerciais. Essa separação e o escopo por organização são controles de arquitetura, não prova de conformidade ou de ativação do catálogo.

---

## Fronteira operacional vigente — Fase 1: visitante até a página do formulário

**Implementado no checkout:** ingestão minimizada de Fingerprint v1, contexto técnico, enriquecimento progressivo da URL e leitura autenticada. Campanha e criativo livres ficam protegidos; nomes legíveis dependem de mapeamento confiável autorizado. A trilha 360 tem retenção privada criptografada e projeção própria, conforme o [contrato Fingerprint](fingerprint-context-contract.md#evolução-360-autorizada--02102026).

**Fora de escopo até novo pedido humano explícito:** persistir respostas Typeform; criar ou alterar Contact, Application ou CRM lead; disparar mensagens, CAPI ou qualquer entrega externa; exibir PII em UI, logs, prompts, screenshots ou evidências.

`visitor_identity_id` descreve uma identidade técnica atribuída pelo provider ao contexto do navegador/dispositivo, não uma pessoa. No v1, reenvios de analytics com o mesmo `requestId` enriquecem o fato sem criar outra página no denominador. No FP360, evento do provider não é chegada: chegadas dependem de evidência explícita do CP e o replay não cria novas chegadas. Nenhuma dessas trilhas resolve identidade humana por si.

---

## 2. Catálogo histórico de ferramentas e integrações

As entradas abaixo descrevem capacidades e nomes de configuração registrados anteriormente; não atestam configuração, credencial, integração ativa ou autorização para operar. Para instalação e destino, seguir a [arquitetura do CRM](../../ARCHITECTURE.md).

### 2.1 Mídia Paga & Atribuição de Tráfego
- **Meta Ads Graph API:** (`META_ADS_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`, `META_DEFAULT_AD_ACCOUNT_ID`, `META_BUSINESS_ID`, `META_USER_ID`)
  *Função:* Leitura e decodificação contínua de campanhas, conjuntos de anúncios, criativos e métricas de veiculação. Permite decodificar códigos e IDs de URL para nomes reais legíveis (ex: `[CAPTADOR] [CONTATO] [Quente] [TypeForm] [VSL] [V2]` e `Vid_Captador_05`).
- **Meta Conversions API (CAPI):** (`META_CAPI_ACCESS_TOKEN`, `META_CAPI_GRAPH_BASE_URL`)  
  *Função:* Envio de eventos server-side de conversão qualificada (Lead, Schedule, Purchase).  
  *Regra de governança:* **bloqueado no pré-formulário.** A submissão, o estado de identidade e a qualificação isoladamente não definem a elegibilidade pós-formulário. G5 exige decisão proprietária sobre política comercial e privacidade, além de autorização específica antes de qualquer publicação.
- **Google Ads API:** (`GOOGLE_ADS_CLIENT_ID`, `GOOGLE_ADS_CLIENT_SECRET`, `GOOGLE_ADS_DEVELOPER_TOKEN`, `GOOGLE_ADS_CUSTOMER_ID`, `GOOGLE_ADS_MCC_ID`, `GOOGLE_ADS_REFRESH_TOKEN`)  
  *Função:* Gestão e consulta de campanhas do Google Search e YouTube Ads, correlacionando `gclid` e termos de pesquisa com os visitantes.

### 2.2 Rastreamento, Identidade & Segurança de Tráfego
- **Fingerprint Pro (Server API & Browser Client):** (`FINGERPRINTJS_PRO_SERVER_API_KEY`, `FINGERPRINTJS_PRO_BROWSER_TOKEN`, `FINGERPRINTJS_REGION`)  
  *Função:* Contexto técnico de navegador/dispositivo (`visitorId`), sinais de confiança (`confidence.score`) e observações pré-formulário; não identifica pessoa.
- **Guardião de Origem & Diagnósticos:** (`TRACKING_ALLOWED_ORIGINS`, `TRACKING_DIAGNOSTICS_TOKEN`)  
  *Função:* Validação de segurança, proteção CORS e validação de tokens em telemetria e pixels.
- **Criptografia & Assinatura de Linhagem (HMAC):** (`HERMES_RECEIPT_IDENTITY_HMAC_KEY`, `FIELD_ENCRYPTION_KEY`)  
  *Função:* Garantia de isolamento criptográfico por organização (`organization_id`), impedindo vazamento de identificadores crus de fornecedores em logs e garantindo integridade de lineage.

### 2.3 Captura & Formulários
- **TypeForm API:** (`TYPEFORM_ACCESS_TOKEN`, `TYPEFORM_API_TOKEN`)  
  *Função futura para o CRM:* ingerir submissões autorizadas com proveniência e versão de formulário. Há script histórico local no checkout; ele não é o adaptador de destino nem autorização para executar. Submissão, qualificação, vínculo com pessoa e promoção comercial são decisões separadas.

### 2.4 Comunicação, Mensageria & WhatsApp
- **Evolution API (WhatsApp):** (`EVOLUTION_API_KEY`, `EVOLUTION_API_URL`)  
  *Função no catálogo histórico:* gateway de WhatsApp. Não constitui emissor autorizado nem substituto de Chatwoot.
- **Telnyx:** (`TELNYX_API_KEY`, `TELNYX_NUMBER`, `TELNYX_PUBLIC_KEY`, `TELNYX_ARTHUR_NUMBER`)  
  *Função:* Telefonia VoIP, números virtuais internacionais e envio de SMS transacional.
- **ManyChat:** (`MANYCHAT_API_KEY_fb1667476`, `MANYCHAT_API_KEY_fb639381`)  
  *Função:* Automação e fluxo de captação via Instagram Direct e Facebook Messenger.
- **Chatwoot:** (`CHATWOOT_API_TOKEN`, `CHATWOOT_BASE_URL`, `CHATWOOT_ACCOUNT_ID`)  
  *Função:* Inbox unificado omnichannel para intervenção de atendentes humanos.
- **Telegram Bots Operacionais:** (`TELEGRAM_CAPTADOR_MILIONARIO_BOT_TOKEN`, `TELEGRAM_BOTREI_BOT_TOKEN`, etc.)  
  *Função:* Notificações em tempo real para a equipe sobre novos leads qualificados e comandos remotos operacionais.

### 2.5 CRM, Qualificação & Prospecção Externa
- **DataCrazy (CRM & Scraping):** (`DATA_CRAZY_API_TOKEN`, `DATA_CRAZY_BASE_URL`, `DATACRAZY_GATEWAY_ENABLED`)  
  *Função:* Enriquecimento cadastral de leads, consulta de perfis e orquestração de prospecção ativa.
- **Mautic:** (`MAUTIC_API_KEY`, `MAUTIC_CLIENT_ID`, `MAUTIC_CLIENT_SECRET`, `MAUTIC_BASE_URL`)  
  *Função:* Automação de réguas de e-mail e automações de nutrição de médio prazo.
- **DirectSkip & REIQ / REISift:** (`DIRECTSKIP_API_KEY`, `REIQ_API_TOKEN`, `REISIFT_BASE_URL`)  
  *Função:* Skip tracing avançado imobiliário para localização de proprietários e validação de patrimônio.
- **Airtable & Baserow:** (`AIRTABLE_API_KEY`, `BASEROW_DATABASE_TOKEN`)  
  *Função:* Tabelas operacionais auxiliares e visualização executiva de dados.

### 2.6 Agendamento & Reuniões de Fechamento
- **Google Calendar / Workspace:** (`GOOGLE_CALENDAR_CLOSER_FABRICIO_CLIENT_ID`, `GWS_CREDENTIALS_PATH`)  
  *Função:* Sincronização em duas vias da agenda dos Closers para agendamento automático após qualificação no formulário ou WhatsApp.

### 2.7 Inteligência Artificial, Voz & Observabilidade
- **Model Gateways (LLM):** (`DEEPSEEK_API_KEY`, `OMNIROUTE_API_KEY`, `GLM_API_KEY`, `GOOGLE_API_KEY`)  
  *Função:* Modelos neurais para análise de intenção, triagem de formulários e atendimento conversacional autônomo.
- **Kokoro TTS:** (`TTS_KOKORO_URL`, `KOKORO_DEFAULT_VOICE`)  
  *Função:* Síntese de voz neural ultrarrealista para envio de áudios personalizados no WhatsApp.
- **Langfuse & OpenTelemetry:** (`HERMES_LANGFUSE_PUBLIC_KEY`, `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`)  
  *Função:* Rastreabilidade completa dos ciclos dos agentes de IA, auditoria de tokens, custos e latência.

### 2.8 Governança, Tarefas & Versionamento
- **Plane:** (`PLANE_API_TOKEN`, `PLANE_API_URL`, `PLANE_WORKSPACE_SLUG`, `PLANE_ALLOWED_PROJECT_IDS`)  
  *Função:* Governança e gestão de itens de trabalho (Work Items) seguindo o padrão Deskcomm/P4Y.
- **Linear & GitHub:** (`LINEAR_API_KEY`, `GH_TOKEN`, `MCP_GITHUB_TOKEN`)  
  *Função:* Rastreamento de issues e esteira CI/CD.

### 2.9 Infraestrutura, Filas & Armazenamento
- **Supabase / PostgreSQL:** persistência e serviços da origem; o destino desta etapa é somente PGlite sob serviço de dados, conforme [ADR](plataforma/ADR-PGLITE.md).
- **Redis:** infraestrutura de contadores transitórios e debounce, sem autoridade sobre fatos, consentimento, sessões de cliente ou recibos.
- **RabbitMQ / MinIO:** opções do catálogo histórico; presença no catálogo não cria dependência de fila ou armazenamento.

---

## 3. As quatro camadas de dados

Mapa conceitual. As setas representam relações possíveis de proveniência; não atestam ingestão, promoção ou ativação. A camada comercial está fora do recorte pré-formulário.

```
[Mídia Paga / Ads]   [Fingerprint Pro]   [TypeForm]   [WhatsApp]
        │                   │                 │            │
        ▼                   ▼                 ▼            ▼
┌─────────────────────────────────────────────────────────────┐
│ Camada 0: agrelli_source (Origem Bruta Imutável)            │
│ source_records: payloads minimizados, content_sha256, HMAC  │
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│ Camada 1: agrelli_identity (Identidade & Reconhecimento)   │
│ visitor_identities (visitor_id_hmac, first/last seen)       │
│ fingerprint_observations (confidence, device, network)     │
│ identity_decisions (decisão versionada e autorizada)        │
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│ Camada 2: agrelli_journey (Jornada & Comportamento)         │
│ events (page_requested, cta_clicked, form_intent)           │
│ enrichment_revisions (revisões de UTM, campanhas decodific.)│
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│ Camada 3: application & public (CRM Vivo & Conversão)       │
│ applications (respostas reais do formulário TypeForm)       │
│ application_contacts (ligação entre sessão, form e CRM)    │
│ public.contacts (contato; oportunidade é outra entidade)    │
└─────────────────────────────────────────────────────────────┘
```

### 3.1 Camada 0: Ingestão de Origem (`agrelli_source.source_records`)
- **Objetivo:** preservar proveniência e relógios do fato recebido antes da transformação comercial. A projeção minimizada não é corpo bruto; a exceção privada do FP360 segue o contrato próprio.
- **Propriedades:** fato base preservado e revisões auditáveis, com unicidade por `(organization_id, namespace, object_type, external_id_hmac, source_revision)`. Retenção e eliminação autorizada têm controles e decisões próprios.
- **Clock Quality:** Classificado como `provider_event`, `provider_first_seen` ou `source_fallback`.

### 3.2 Camada 1: Identidade Resoluvel (`agrelli_identity`)
- **Objetivo:** separar identificadores técnicos de pessoa e de cadastro comercial.
- **Tabelas:**
  - `visitor_identities`: identidade técnica do provider no contexto do navegador/dispositivo.
  - `fingerprint_observations`: Cada leitura pontual de visita (com score de confiança, repetição e ambiente).
  - `provider_identifier_claims`: Reivindicações associadas (IP hasheado, User-Agent, linked_ids).
  - `identity_decisions`: trilha da decisão de vínculo; existência da tabela não autoriza promoção.

### 3.3 Camada 2: Jornada Comportamental (`agrelli_journey.events`)
- **Objetivo:** Registrar a trilha cronológica de interações com o produto e páginas.
- **Eventos Canônicos:**
  - `page_requested` / `page_visible`: Carregamento e visibilidade de páginas (`/aplicacao-vsl-v2`, `/aplicacao-form-v2`).
  - `fingerprint_identified`: Associação da página ao identificador do visitante.
  - `cta_clicked`: Clique no botão de avanço da VSL para o formulário.
  - `form_intent`: Início de interação com as perguntas do TypeForm.

### 3.4 Camada 3: Aplicação de Vendas & CRM (`application` e `public.contacts`)
- **Objetivo:** Operação de vendas humana e assistida por IA.
- **Tabelas:**
  - `application.applications`: Os dados de qualificação declarados pelo lead no TypeForm.
  - `application.application_contacts`: A ponte relacional idempotente entre a aplicação e o contato no CRM (`public.contacts`).
  - `public.contacts`: contato do CRM. Oportunidade, etapa comercial, conversa e compromissos têm grãos e regras próprios.

---

## 4. Como ler um pseudônimo técnico no cockpit

No código inicial de leitura do Cockpit (`lib/agrelli/journey/persisted-read-model.ts`), a interface exibia:
```typescript
const visitor = row.visitor_identity_id
  ? "Visitante #" + digest(organizationId + ":" + row.visitor_identity_id)
  : null;
```
Onde `digest(...)` gera um hash SHA-256 truncado em 12 caracteres (ex: `2b517d93003f`).

O pseudônimo protege o identificador técnico e não representa uma pessoa. O Radar descreve apenas dimensões minimizadas com evidência: por exemplo, `iOS · navegador conhecido · região aproximada · campanha não resolvida`. Um intervalo entre páginas não é tempo assistido, sessão, CTA ou submissão. No destino, Application é fato de uma submissão autorizada; resolver a pessoa e projetar Contact ou oportunidade obedece a contratos próprios. A RPC histórica `public.agrelli_upsert_person_contact_projection_v2` não autoriza acionamento nesta fase.

---

## 5. Como a IA Entende e Opera Esse Ecossistema

Qualquer agente de IA (Arthur, Yasmim, Camilo, agentes de código, rotinas de triagem) deve operar segundo as seguintes regras:

1. **Contexto:** a IA consome projeções tipadas, minimizadas e com proveniência. Não infere identidade, tempo de vídeo, submissão ou qualificação. Não há entrega externa autorizada nesta fase.
2. **Isolamento:** serviços resolvem organização por autoridade confiável e preservam escopo por recurso; service role exige filtro explícito. A IA não consulta SQL livre.
3. **Canais, agência e CAPI:** a [infraestrutura](infraestrutura/SDD.md) define as fronteiras de canal e o [contrato de agentes](plataforma/HERMES.md#responsabilidades-e-identidade) define um executor por turno. No destino, só o atendimento de Yasmim segue direto via OpenChamber/OpenCode, sem Hermes, OpenBot ou fallback; gateway e Thor/default se aplicam onde Hermes governa. O [piloto privado](plataforma/YASMIM.md#fluxo-completo-do-copiloto) depende de prova nativa e termina sem envio. Nenhum conector descrito aqui é liberação de canal. CAPI fica bloqueado no pré-formulário e não segue regra pós-formulário inferida enquanto G5 estiver aberto.
4. **Idempotência:** cada fonte tem identidade, relógios, chaves, regras de replay e evidência próprios. Não deduzir paridade entre importador histórico e adaptador de destino.
