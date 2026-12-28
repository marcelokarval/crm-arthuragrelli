# Mapa de fontes — o que muda e o que permanece

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## Linha de base e limites

O inventário inicial registrou `main` na base `b1de2084e21543a96a458cdefae30a4cbb7846ca`, com alterações locais. A reconciliação documental posterior leu `feat/agrelli-persistencia` na mesma base, com árvore local distinta. Verificar o candidato efetivo, inclusive arquivos não rastreados, antes de reutilizar evidência. Fonte lida confirma código, não implantação.

| Entrada anterior | Alcance mantido | Regra de destino e consumidor |
|---|---|---|
| [Instruções do CRM](../../../AGENTS.md) e [fase vigente](../fase-1-escopo-recuperacao-e-sequencia.md) | Gates operacionais e limites pré-formulário | [Visão](VISAO.md) amplia o destino sem autorizar importação, promoção de pessoa ou entrega. Mudanças de instrução exigem mandato próprio. |
| [Organograma anterior](../discussion-sequencia-apps-e-organograma.md) | Objetivo de unificar a jornada | [PRD](PRD.md) substitui a estrutura de sete apps. A hipótese histórica de intermediário não reativa canal. |
| [Camadas](../camadas-de-dados-e-integracoes.md) e [avaliação Supabase](../avaliacao-supabase-e-modelagem-2026-10-01.md) | Contratos e inventário históricos | [Dados](DADOS.md): observação não é pessoa, metadado não é payload, catálogo não é prova de integração. |
| [Infraestrutura](../infraestrutura/SDD.md) e [develop](../../runbooks/agrelli-develop.md) | Topologia e recibo local datados, separação worker/scheduler, WAHA/WaCalls desligados | [DEV nativo](README.md#dev-nativo-em-pglite) em PGlite sem importação ou corte de banco. [DataCrazy → Chatwoot](TRANSICAO.md#transição-futura-por-rota-de-canal) tem prova por rota e não é pré-requisito DEV. |
| [Jornada](../jornada-aquisicao/README.md) e [contexto FP](../fingerprint-context-contract.md) | Contratos de aquisição, métricas e exposição | [Paridade por capacidade](../jornada-aquisicao/README.md#paridade-por-capacidade) preserva o significado da projeção e não autoriza nova identificação. |
| [Governança](../../specs/13-spec-governanca-atendimento.md), [externos](../../specs/14-contrato-governanca-agentes-externos.md), [casos](../../specs/15-spec-casos-humanos.md), [papéis](../../specs/16-spec-tres-papeis-do-agente.md) | Separação de papéis e atendimento humano | [Contrato comum e seleção de rota](HERMES.md#responsabilidades-e-identidade): modo `external` não prova admissão. No [piloto privado](YASMIM.md#fluxo-completo-do-copiloto), só o atendimento de Yasmim segue direto via OpenChamber/OpenCode, sem Hermes, OpenBot ou fallback. [D5](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#d5--especialistas-de-atendimento-no-opencode) especifica uma extensão privada condicionada à prova desse piloto. |

## Evidências de código que mudam o desenho

- `lib/channels/types.ts:12`, `lib/channels/index.ts:5–26`, `supabase/baseline.sql:1392,2301,5107–5109,9393–9405,9426`: ampliar vocabulário, identidade e roteamento sem perder unicidade.
- `lib/agent-engine/edge/crm/drain.ts:163–171,376–406` e `lib/agent-engine/edge/crm/get-lead-context.ts:197–208,234–241`: concluir evento externo não equivale a entregar; agrupar apenas pelo contato pode absorver mensagem de outro canal. Hipótese a reproduzir no teste.
- `app/api/v1/conversations/[id]/notes/route.ts:84–151` resolve menções humanas. `lib/agent-engine/agent/reply-drafts.ts:82–99` consulta `lead_notes` por contato. Não tratar `conversation_notes`, `lead_notes` e mensagens privadas de provedor como o mesmo objeto. `lib/agent-engine/agent/projecao.ts:51–53` condiciona projeção ao catálogo; exigir projeção também na nova fronteira.
- `lib/atendimento/fronteira.ts`, `lib/agent-engine/agent/approved-reply.ts:54–95`, `supabase/baseline.sql:21724–21741`: preservar revalidação, prazo, versão e reconciliação. `components/inbox/ChatThread.tsx` e `components/inbox/composer/ReplyReviewPanel.tsx` são consumidores de interface.
- `lib/auth/server.ts:112`, `lib/supabase/browser.ts:117`, `lib/ai/rag/ingest/documento.ts:76`, `lib/agent-engine/db/pool.ts:33`, `lib/agent-engine/queue/queue.ts:144`: a remoção envolve autenticação, tempo real, documentos e concorrência, não somente o driver.

## Lacunas de autoridade

`../AGENTS.md` e `../agrelli-governance/README.md`, relativos à raiz do repositório, não foram localizados neste workspace. Os contratos transversais citados não foram substituídos por inferência. O registro G1 no desenho é o ponto de retomada. Não há prova aqui da carga efetiva das políticas de perfil ou de tráfego de produção.

## F0.03 — integração por capacidade e evidência de reúso

Este é o inventário de fontes do recorte definido em [F0.02](MIGRACAO.md). TS = código encontrado; **não é aprovação operacional**. Origem versionada pela revisão Git acima e pelos digests a seguir, inclusive arquivos locais que não pertencem ao commit. “Não localizado” aplica-se aos caminhos e nomes pesquisados, não a contas, outros serviços ou fornecedores externos. Não foram consultadas credenciais nem feitas chamadas reais.

| Capacidade | Evidência de origem | Decisão e limite do reúso |
|---|---|---|
| F5 DataCrazy | Hermes: `datacrazy-platform` 0.1.0, `plugins/platforms/datacrazy/adapter.py`, `staff_lane.py`, `apps/integrations/datacrazy-api/` | Portar sem duplicar runner. Preservar marcos, leitura e recusa de envio sem prova. Revalidar autor e retorno privado separadamente. |
| F6 Chatwoot | Hermes: `chatwoot-platform` 1.1.2, `plugins/platforms/chatwoot/adapter.py` e README | Portar restrição por inbox e conta, prefixo seguro, histórico e filtro público. Rota privada é capacidade nova. |
| F8 Agentes governados / F9 Yasmim | `lib/agent-engine/edge/crm/drain.ts`, catálogo MCP e referência histórica a perfil fora do CRM | Reusar decisão e revalidação do CRM. Referência a Hermes e modo `external` são insuficientes para comprovar transporte ou admissão. Preservar a [ponte nas rotas Hermes](HERMES.md#responsabilidades-e-identidade); a [rota direta de atendimento](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#task-812-qualificação-da-rota-direta-de-yasmim) é destino com suporte nativo ainda não comprovado. Em ambos os casos exigir admissão consultável antes de concluir a transferência. |
| F10.01 Typeform | Referências à jornada e i18n em cinco fontes no recorte; `lib/agrelli/journey/persisted-read-model.ts` é uma delas | Não localizado cliente da API. Webhook genérico de lead não substitui assinatura, versão de formulário, reaplicação e ausência de promoção automática. |
| F10.02 Calendar | Google Calendar v3, TS, ver prova AC-INVENTARIO-1 | Reutilizar cliente e reconciliação qualificados; desacoplar armazenamento e RPCs antes de promover. |
| F10.03 Meet | `lib/agenda/google/meet.ts` e `tests/e2e/agenda-google-meet.spec.ts` | Aproveitar validação da conferência; comprovar retorno atrasado, cancelamento e privacidade. Não desenvolver segundo cliente de agenda. |
| F10.04 Telnyx | `lib/voice/guarda.ts` é controle de voz, não cliente Telnyx | Não localizado adapter próprio. Verificar fora do checkout o dono de SMS, MMS e voz antes de qualquer transferência. |
| F10.05 Gmail | `lib/email/resend.ts:90` possui envio por Resend | Não equivale a leitura de thread e rascunho Gmail. Preservar e-mail transacional separado do atendimento. |
| F10.06 Curseduca | Domínios do perfil Yasmim, integração TS não localizada | Vincular matrícula, titular e módulo; consulta nunca disparada por DM pública. |
| F10.07 Stripe | `app/app/settings/billing/page.tsx:37` descreve etapa futura | Não representa liquidação ou assinatura. Exigir eventos reconciliados por conta, período e moeda. |
| F10.08 Meta Ads e conversões | TS, `lib/plataformas-de-anuncio/meta/insights.ts` e `conversions.ts` declaram `v22.0`; `tests/unit/meta-ads-erros-da-graph.test.ts` | Preservar leitura e tratar a versão efetivamente codificada, não exemplo de versão em texto. Publicação CAPI é uma permissão diferente. |
| F10.09 Google Ads | Origem Google é aceita na modelagem de jornada | Não comprova SDK de mídia. Isolar gasto e janela por conta. |
| F10.10 Obsidian | Fonte curada prevista no perfil, cliente TS não localizado | Integrar somente acervo concedido, versão e revogação. Sem espelhamento irrestrito. |
| F10.11 ManyChat | Não localizado cliente dedicado | Confirmar fim da etapa de automação antes de liberar outro emissor. |
| F10.12 Mautic | Não localizado cliente dedicado | Separar inscrição, envio e entrega com supressão por finalidade. |
| F10.13 n8n | Referências em webhooks e `lib/automation/outbound-url.ts` | A menção não comprova fluxo ativo. F0.04 deve identificar gatilhos, versão, destino e escritor em fonte autorizada. |
| F10.14 Imóveis | Domínio de triagem do perfil; nenhum SDK de outro projeto foi usado | Separar registro, titular e destino. Dependência externa exige contrato próprio. |
| Fingerprint 360 | `lib/agrelli/fingerprint/360/ingest.ts` e `postgres.ts` | Preservar origem, vigência, recorte pré-formulário e permissões; qualificar persistência separadamente. |
| Canais herdados | `lib/channels/index.ts:5–17`, adapters TS Meta Cloud, Zernio e WAHA; controle separado para WaCalls | Reusar contrato de canal e testes como `tests/unit/channel-adapter-zernio.test.ts`. WAHA e WaCalls permanecem desligados. |
| Nuvemshop | `lib/nuvemshop/api-client.ts:49`, `oauth.ts`, callback e webhook de entrada | Cliente próprio identificado; aproveitar padrões de vínculo e auditar uso antes de manter a integração, sem adotar como requisito. |

Outras entradas identificadas: `lib/webhooks/rdstation.ts` e `lib/webhooks/respondi.ts` contêm mapeamento específico de origem. Antes de aproveitar, verificar como cada fonte é vinculada à rota genérica e se o evento tem consumidor; não classificá-las como SDK bidirecional ou workflow n8n em operação.

### AC-INVENTARIO-1 — Calendar já tem fronteira reutilizável

`lib/agenda/google/transport.ts:6,24` define Calendar v3 com transporte injetável. `calendar-executor.ts` expõe `refreshCatalog` e `syncCalendar`; `sync-executor.ts:53–70` reconcilia a reserva consultando `fn_google_appointment`. `sync-store.ts` ainda usa Supabase. A reutilização é do transporte e dos comportamentos que sobreviverem à comparação, não do acoplamento ao cliente de banco.

Inspeção dos testes: `agenda-google-sync-worker.test.ts` prevê fallback de fuso e reconciliação antes de retirar duplicidade; `agenda-google-escrita.test.ts` distingue erro de rede e resposta com identidade divergente; o invariante `agenda-google-reconciliacao.test.ts:74–89` preserva o ID do evento na nova aquisição e rejeita com `google_stale` a tentativa de liberação pelo token da reserva anterior. Antes de ampliar, executar os casos no alvo isolado e comparar horários, revisão, recibos e quantidade efetiva de escritas. O presente inventário não afirma que a suíte foi executada.

### AC-INVENTARIO-2 — menção não comprova execução

Na mesma busca não se encontrou cliente por nome de DataCrazy, Chatwoot, Telnyx, Curseduca, Stripe, ManyChat, Mautic, Obsidian ou pelos hosts de API Typeform, Google Ads e Gmail. Nome de origem, tipo de evento, variável ou exemplo de interface não estabelece autenticação, consumidor, sincronização ou escrita. Reavaliar implementações sob nomes alternativos no fechamento de cada capacidade.

**Complemento ao inventário:** o checkout conciliado contém `scripts/agrelli-import-typeform-local.mjs`, com chamada à API e caminho de escrita local. Ele é histórico, não o cliente TypeScript/adaptador da F10.01, nem autorização de ingestão. A [fase vigente](../fase-1-escopo-recuperacao-e-sequencia.md) continua pré-formulário; a elegibilidade CAPI pós-formulário permanece sujeita a G5.

### Versão de referência dos candidatos a reúso

SHA-256 sobre bytes do checkout. O digest identifica a amostra, não as dependências transitivas nem execução de teste.

| Caminho | SHA-256 |
|---|---|
| `lib/agenda/google/calendar-executor.ts` | `15dcddeab4fddcc2a289e90511b91f3b1071f11fae9a518782e770aae07d3453` |
| `lib/agenda/google/sync-executor.ts` | `5255573886a1ed53de4bd634576002b911df8b38add596122c3bb0ec28896d78` |
| `lib/agenda/google/sync-store.ts` | `ea0aecae3ae41094227548868415dd9b023e4d4bc5b4c19b731e3d8c15e62c4c` |
| `lib/agenda/google/transport.ts` | `464dbec0444d4396d784e1d38e4e5752670fa50fe4f89682b95528180e6ec62c` |
| `lib/agenda/google/meet.ts` | `7db29cf81af1ad37194870cb691e12b1df28ae929e2d1dc67f45ac3316ae15bc` |
| `lib/channels/index.ts` | `f5fe8d4d980228badac8e257daec2218d86ad4ce647d5b87677040d4125ff8a8` |
| `lib/plataformas-de-anuncio/meta/insights.ts` | `3efc5942b84c04e6e4b2092be82f406d4ad71fbe091174ebd6443f2fb546dad0` |
| `lib/plataformas-de-anuncio/meta/conversions.ts` | `8e36a0c815acad1ebb9b27f3cc9e7d1611ae6c7d9ff941bf02cb5245aca2ca40` |
| `lib/nuvemshop/api-client.ts` | `63c8f6b85bd552dac01b7ffc004507cb3e5baf664f44dbe9e293bf0b7a60f1a7` |
| `lib/agrelli/fingerprint/360/ingest.ts` | `a6e5eacafc669df5897f3f2cb438b825d147978612b5f1a8190cd5d1da9f7cd8` |
| `lib/agrelli/fingerprint/360/postgres.ts` | `6f6e5a95f1e5d409688109df98dbcbcc72000112a909e995d4415af1dfe4885e` |
| `lib/email/resend.ts` | `29b4427b83a06cf67dc41f4a88944b109412667d3c723317c4daa6a4a2c749f3` |
| `tests/unit/agenda-google-sync-worker.test.ts` | `e50c0421e5ff89d45f26518b10311b40edc81225f856dfebaef85541d1a2642d` |
| `tests/unit/agenda-google-escrita.test.ts` | `dbc3ea445a03a038982c2ac1082bc7c7ad00fead861c37658d3913ed786f87fd` |
| `tests/invariants/agenda-google-reconciliacao.test.ts` | `ce1438fa811ff5775fa4d0b821b664125a3ba09bb437a74dbe57354c83bd72dc` |
| `tests/e2e/agenda-google-meet.spec.ts` | `706b52e6ec2dcf355ed8a3bcfb24e46cd429ca00158da0b32a1a2f0fca0c54c5` |
