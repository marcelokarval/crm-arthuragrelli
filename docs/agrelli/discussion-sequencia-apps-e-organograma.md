# Discussion: Sequência Lógica de Apps, Organograma de Dados e Atribuição — Ecossistema Agrelli

> **[Direção da Plataforma Agrelli](plataforma/VISAO.md)** — Registro histórico: a organização funcional de destino passou a doze módulos. O desenho abaixo não define o provedor ativo.
> A autorização citada abaixo descreve a etapa original. Para uso atual, aplicar a [fronteira pré-formulário](fase-1-escopo-recuperacao-e-sequencia.md), o [modelo de dados vigente](plataforma/DADOS.md) e a [direção de canais](infraestrutura/SDD.md). Não usar estas etapas para promover identidade, importar aplicações ou habilitar mensageria/conversões.

> **Status:** Aprovado para Execução (Início na Etapa 1)  
> **Data:** 2026-09-14  
> **Contexto:** Alinhamento de governança, árvore hierárquica de dados (Tree), arquitetura de "Apps dentro de Apps" e eliminação definitiva de dados "mock" ou opacos.

---

## 1. Visão Geral e Contexto de Negócio

No ecossistema Agrelli, o DeskcommCRM serve como o sistema operacional de aquisição, qualificação, vendas e atendimento assistido por inteligência artificial. Para que os agentes autônomos e os operadores humanos tomem decisões precisas, toda a jornada do lead — desde o clique no anúncio da Meta/Google até a assinatura de contrato no Closer — deve estar unificada sem fragmentação.

### O Princípio Fundamental: Proibição Estrita de Duplicação
A duplicação de entidades e de informações contábeis ou de contato é estritamente vedada:
1. **Pessoas:** Um único registro de contato (`public.contacts`) para o mesmo indivíduo, mesmo que ele use múltiplos dispositivos, preencha múltiplos formulários ao longo do tempo ou possua mais de um telefone/e-mail.
2. **Mídia Paga:** Gastos contábeis e métricas de anúncios pertencem à **Conta de Anúncios**, não ao lead. O lead apenas aponta para o `ad_id` de origem.
3. **Dispositivos:** O hardware rastreado pelo Fingerprint Pro pertence à **Sessão do Dispositivo**, mantendo histórico de visitas anônimas até ser formalmente vinculado a uma pessoa no momento do formulário ou conversa no WhatsApp.

---

## 2. Análise Semântica: O que é, Para que serve e A quem pertence

| Conjunto de Dados | O que é semanticamente | Para que serve | A quem pertence (Dono Único) | Política Anti-Duplicação |
|---|---|---|---|---|
| **Marketing & Mídia Paga** | Gastos (`spend`), impressões, cliques, campanhas e criativos (Meta/Google). | Apurar CAC real, Custo por Visita, Custo por Avanço e CPL qualificado. | **Campanha / Ad Account da Org** (`ad_account_id`). NÃO pertence ao usuário. | Chave única `(ad_account_id, ad_id, date)`. O lead apenas referencia o anúncio. |
| **Telemetria de Hardware & Radar** | Hardware tokens, fingerprint, browser, SO, geolocalização IP e bot detection. | Identificar o dispositivo anônimo, medir revisitas e alimentar o radar de intenção. | **Dispositivo / Sessão** (`visitor_identity_id`). NÃO é uma pessoa ainda. | Chave única por hash de hardware. Vários devices ligam-se à mesma pessoa na conversão. |
| **Jornada & Fatos do Funil** | Fatos temporais: Entrada VSL, retenção do vídeo, clique no CTA, velocidade de decisão. | Entender fricção do funil, taxas de conversão de páginas e rotas residuais órfãs. | **Trilha da Sessão** (`journey_event_id`). | Idempotência por `occurrence_id_hmac + event_type`. Sem duplicação de reload. |
| **Aplicações & Qualificação** | Respostas do TypeForm (`hoK1IYVf`), pontuação de score/fit e rota. | Triar MQL vs MQLS vs Downsell Z10K vs Desqualificado no ato da submissão. | **Ocorrência de Aplicação** (`application_id`). | Cada submissão é um fato imutável. Reaplicações legítimas geram novo fato sob o mesmo contato. |
| **Identidade Humana & CRM** | Nome, telefones, e-mails, estágio no funil, histórico 360 do lead. | Central de relacionamento comercial, intervenção humana e pós-venda. | **Pessoa / Contato** (`public.contacts`). | Se e-mail/telefone já existem, vincula à mesma pessoa; **proibido duplicar contato**. |
| **Atendimento Conversacional** | Mensagens de WhatsApp (Evolution API), áudios (Kokoro), intenção e sentimento. | Conduzir o diálogo comercial humanizado via IA (Arthur/Yasmim) até a reunião. | **Conversa do Contato** (`public.conversations`). | Deduplicação por `message_id` oficial do WhatsApp. |
| **Fechamento & Agenda** | Reunião agendada com o Closer (Fabricio), presença, no-show e contrato ganho. | Concretizar a venda High-Ticket e fechar o cálculo de ROAS real no caixa. | **Oportunidade de Venda** (`public.deals`). | Sincronização bidirecional idempotente com Google Calendar. |

---

## 3. Organograma Hierárquico (Tree): "Apps dentro de Apps"

```text
DESKCOMM-CRM (Ecossistema Agrelli — Fase 1)
│
├── 📁 [APP 1] TRÁFEGO & ATRIBUIÇÃO (Marketing Ops)
│   ├── Sub-App: Painel de Mídia & Gastos (Spend & Ads Intelligence)
│   │   ├── Spend diário em centavos/moeda por Campanha, Conjunto e Anúncio
│   │   ├── Nomes reais decodificados (ex: [CAPTADOR] [CONTATO] [Quente] [TypeForm])
│   │   ├── Criativos ativos (ex: Vid_Captador_05, Vid_02)
│   │   └── Métricas primárias: Impressões, Cliques, CPC, CTR e Frequência
│   └── Sub-App: Atribuição & UTMs Decodificadas
│       ├── UTM Campaign, UTM Source, UTM Medium, UTM Content, UTM Term
│       └── Identificadores de clique: fbclid, gclid, utm_id
│
├── 📁 [APP 2] RADAR & IDENTIDADE PRÉ-LEAD (Device & Hardware Intelligence)
│   ├── Sub-App: Radar de Intenção (Pré-Lead Live)
│   │   ├── Visitor ID do hardware (visitor_id_hmac)
│   │   ├── Telemetria rica: Dispositivo, Sistema Operacional, Navegador
│   │   ├── Geolocalização IP: Cidade, Estado (UF), País
│   │   ├── Confiança & Segurança: Confidence Score, Detecção de Bot/Tor/VPN
│   │   └── Recorrência: Primeira visita, Última visita, Frequência
│   └── Sub-App: Tráfego Residual & Rotas Órfãs
│       ├── Acessos anômalos fora do funil (/inscrever-wh-td-v1, /checkout-wh)
│       └── Alertas de campanhas com link vazado ou redirecionamento quebrado
│
├── 📁 [APP 3] JORNADA DE AQUISIÇÃO (Funnel & Behavioral Cockpit)
│   ├── Sub-App: Funil VSL2 · Contact (CTA Aberto)
│   │   ├── Entradas na VSL2 (Page Visible)
│   │   ├── Retenção de vídeo: vsl_started, vsl_hook_reached
│   │   ├── Cliques no CTA Aberto (cta_clicked)
│   │   ├── Avanços para o Formulário (/aplicacao-form-v2)
│   │   ├── Velocidade de Decisão: Mediana de tempo entre VSL e Form (9s)
│   │   └── Taxa de Conversão do Funil (Avanços / Entradas)
│   └── Sub-App: Grafo Observado de Transições (ReactFlow)
│       └── Mapeamento auditável das trilhas reais sem inferência cega
│
├── 📁 [APP 4] APLICAÇÕES & QUALIFICAÇÃO (Form C.A.S.A. Intelligence)
│   ├── Sub-App: Ingestão de Respostas (Applications)
│   │   ├── Respostas individuais de cada pergunta do formulário TypeForm
│   │   ├── Dados cadastrais: Nome, E-mail, WhatsApp
│   │   └── Perfil de investimento (FIT3) e tempo disponível (FIT4)
│   └── Sub-App: Motor de Triagem & Classificação
│       ├── Score de Lead e Score de Fit
│       ├── Classificação: LEAD, MQL, MQLS, DESQUALIFICADO
│       ├── Temperatura: FRIO, MORNO, QUENTE
│       ├── Rota de Destino: PADRAO_FORM, LEAD_NUTRICAO, Z10K_DOWNSELL, DESQUALIFICADO
│       └── Flag de Elegibilidade SQL (PENDENTE_CRM vs CONFIRMADO)
│
├── 📁 [APP 5] CRM & IDENTITY 360 (Contatos & Leads Unificados)
│   ├── Sub-App: Dossiê do Lead (Contact 360)
│   │   ├── Identidade resolvida única da pessoa (Nome, Telefones, E-mails)
│   │   ├── Dispositivos e formulários vinculados
│   │   └── Anúncio de origem primário e conversor
│   └── Sub-App: Pipeline Kanban de Vendas
│       └── Estágios de qualificação e SLAs de abordagem
│
├── 📁 [APP 6] ATENDIMENTO & MENSAGERIA CONVERSACIONAL (WhatsApp IA & SDR)
│   ├── Sub-App: Inbox Omnichannel Vivo
│   │   ├── Mensagens recebidas e enviadas via WhatsApp oficial (Evolution API)
│   │   ├── Áudios sintetizados com voz neural humana (Kokoro TTS)
│   │   └── Handoff IA ➔ Humano (Chatwoot) com histórico preservado
│   └── Sub-App: Agentes de IA Operacionais (Arthur & Yasmim)
│       └── Prompt contextual enriquecido e auditoria via Langfuse / OpenTelemetry
│
└── 📁 [APP 7] REUNIÕES & FECHAMENTO (Closer Management)
    └── Sub-App: Agenda de Fechamento (Closer Fabricio)
        ├── Reuniões agendadas diretamente após o TypeForm / WhatsApp
        ├── Status: Agendada, Realizada, No-Show, Remarcada
        └── Valor do Contrato Ganho (Deal Value) ➔ Cálculo de ROAS Real
```

---

## 4. Sequência Lógica no Sidebar

O Sidebar do DeskcommCRM deve seguir rigorosamente a sequência de funil:

```text
1. 📊 AQUISIÇÃO & MARKETING
   ├── 🎯 Mídia & Anúncios (Gastos Meta/Google)
   ├── ⚡ Jornada de Aquisição (Cockpit VSL2)
   └── ⏱️ Radar Pré-Lead (Visitantes de Alta Intenção)

2. 📝 QUALIFICAÇÃO & FORMULÁRIO
   ├── 📋 Aplicações TypeForm (Respostas & Filtros)
   └── ⚖️ Matriz de Score & Rotas (MQL / Z10K)

3. 👥 VENDAS & CRM
   ├── 📊 Pipeline Kanban
   ├── 👤 Contatos (Dossiê 360 & Anti-Duplicação)
   └── 📅 Agenda dos Closers (Fabricio)

4. 💬 ATENDIMENTO & CONVERSAS
   ├── 📥 Inbox WhatsApp (Evolution API)
   └── 🤖 Agentes de IA (Arthur / SDRs)

5. ⚙️ SISTEMA & GOVERNANÇA
   ├── 🛡️ Linhagem & LGPD
   └── 📈 Observabilidade (Langfuse & Custos)
```

---

## 5. Sequência de Execução Técnica

- **Etapa 1 (EM ANDAMENTO):** Enriquecimento da Ingestão de Telemetria (Radar Pré-Lead). Extração de dispositivo, sistema operacional, navegador e geolocalização IP a partir do payload do Fingerprint Pro, eliminando a exibição estéril de `"Visitante #hash"`.
- **Etapa 2:** Ingestão de Aplicações do TypeForm (Form `hoK1IYVf`), populando `application.applications` com respostas, score e rotas.
- **Etapa 3:** Resolução de Identidade e Promoção para Contato (`agrelli_upsert_person_contact_projection_v2`), unificando visitante e lead sem duplicidade.
- **Etapa 4:** Extração de Gastos Contábeis e Atribuição Meta Ads via Graph API v21.
