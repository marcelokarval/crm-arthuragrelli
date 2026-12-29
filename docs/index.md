---
type: index
project: DeskcommCRM
status: draft
last_updated: 2026-07-29
generated_by: auditoria documental (Claude Code)
confidence: alta (inventário de arquivos é CONFIRMADO; agrupamento temático é INFERIDO)
audited_against: origin/main @ 789dfa6 (v1.0.0, 2026-07-27)
---

# Índice da documentação — CRM Arthur Agrelli

Use [Arquitetura](../ARCHITECTURE.md) para distinguir implementação no checkout, direção aprovada e provas pendentes. Para execução, entre pelo [domínio no OpenSpec](#execução-agrelli-no-openspec).

Inventário histórico DeskcommCRM: **154** arquivos `.md` de `docs/`, espalhados por **20** subpastas — medido em
2026-08-14, com as réguas ao lado: `git ls-files 'docs/**/*.md' | wc -l` e
`git ls-files 'docs/**/*.md' | sed 's|^docs/||;s|/.*||' | sort -u | wc -l`. Os dois números
estavam errados (149 e 24) e a segunda régua nem existia — é a mesma classe que
[`audits/2026-08-14-afirmacoes-de-estado.md`](audits/2026-08-14-afirmacoes-de-estado.md)
cataloga. Existe porque a documentação cresceu sem ponto
de entrada: sem este índice, humano e agente não acham o que já foi decidido e
reescrevem por cima.

**Regra de precedência quando dois docs discordam:**
Para decisões de produto e integração Agrelli, ADRs aceitos e contratos proprietários
prevalecem sobre resumos deste repositório. [`AGENTS.md`](../AGENTS.md) reúne convenções
de trabalho e critérios de conclusão; política upstream não decide o produto Agrelli.
Entre documentos de mesmo escopo: contrato técnico aplicável > intenção em `docs/prd/` >
`HANDOFF-*.md` (estado de sessão) > README. Se achou divergência normativa, explicite-a
antes de corrigir a fonte de menor precedência.

---

## Plataforma Agrelli — arquitetura de destino

- [DEV nativo em PGlite](agrelli/plataforma/README.md#dev-nativo-em-pglite): reaproveitar o dashboard, que nunca esteve em produção, com zero dados ou contas a importar. O destino usa PGlite persistente na pasta do projeto e DataPort pelo socket Unix privado; composição e paridade exigem prova por consumidor.
- [Visão, PRD, decisões, contratos, testes e especificações](agrelli/plataforma/README.md), incluindo o [mapa das entradas dos doze percursos](agrelli/plataforma/VISAO.md#f001--mapa-de-cobertura-no-checkout).
- [Estado anterior e limites de operação](agrelli/plataforma/FONTES.md). Restrições de aquisição, dados e ativação permanecem vigentes.

## Agrelli — Jornada de Aquisição

- [PRD, SDD, skill, schema e propostas visuais](agrelli/jornada-aquisicao/README.md): contrato proprietário, histórico e entrada para a execução atual.

- [Visão ampliada: cockpit, canvas e investigação integrada](architecture/agrelli-jornada-canvas.md): direção de produto de 02/10/2026 e arquitetura proposta; Typeform, qualificação, vídeo e insights sem alteração da fronteira operacional.

## Agrelli — identidade visual

- [DESIGN.md](../DESIGN.md): contrato da direção Analítica aprovada, claro/escuro e componentes.
- [PRD](agrelli/identidade-analitica/PRD.md) e [SDD](agrelli/identidade-analitica/SDD.md): requisitos e contratos técnicos. [Plano de migração](agrelli/identidade-analitica-migracao.md) e [quadro anterior](agrelli/identidade-analitica/TASKS.md): proveniência e evidências.
- [Mapa de componentes](agrelli/identidade-analitica-componentes.md) e [plano do piloto Inbox](agrelli/identidade-analitica-piloto.md).

## Agrelli — dados e inteligência

- [Modelagem 360 por trilhas — tabelas, UML/ERD ASCII, filtros e views](agrelli/fingerprint/modelagem-360-dag-2026-10-02.md): proposta de 02/10/2026, com [catálogo dos 226 caminhos observados](agrelli/fingerprint/catalogo-campos-360-2026-10-02.json); sem migration aplicada.

- [Fingerprint: modelo de entrada, apresentação e consumo pela IA](agrelli/fingerprint/modelo-entrada-e-consumo-v1.md): implementação local de contexto minimizado; hits e cache fora deste recorte.
- [Fingerprint: mapa de integração](architecture/agrelli-fingerprint-context.md) e [verificação](agrelli/fingerprint/verificacao-integracao-2026-10-01.md): persistência, SQL, API, MCP e tela; distinção entre código e ativação.
- [Fingerprint Pro: avaliação de modelagem e perdas observadas](agrelli/fingerprint/avaliacao-modelagem-2026-10-01.md), com inventário estrutural sem valores pessoais.
- [Avaliação Supabase e modelagem (2026-10-01)](agrelli/avaliacao-supabase-e-modelagem-2026-10-01.md): implementação observada, lacunas e vínculo com a proposta transversal.

## Agrelli — serviços e operação

- [SDD de infraestrutura e canais](agrelli/infraestrutura/SDD.md): topologia local de origem e separação de worker/scheduler. [Transição futura por rota](agrelli/plataforma/TRANSICAO.md): DataCrazy → Chatwoot; WAHA/WaCalls desativados. A transição de canal não condiciona DEV.
- [Runbook do develop anterior](runbooks/agrelli-develop.md): receita e recibo datado da origem, incluindo Redis/srh; não é setup do destino.

## 1. Comece por aqui

| Doc | Para quê |
|---|---|
| [`README.md`](../README.md) | O que é, quickstart de 5 min, stack, roadmap. Também em [EN](../README.en.md) / [ES](../README.es.md) |
| [`VISION.md`](../VISION.md) | Posicionamento, por que self-host, para quem |
| [`ARCHITECTURE.md`](../ARCHITECTURE.md) | Arquitetura em 1 página |
| [`AGENTS.md`](../AGENTS.md) | Convenções para agentes de código (qualquer ferramenta), anti-patterns e Definition of Done; subordinado a ADRs e contratos Agrelli nas decisões de produto |
| [`CONTRIBUTING.md`](../CONTRIBUTING.md) | Como contribuir |
| [`CHANGELOG.md`](../CHANGELOG.md) | Mudanças por versão (SemVer). **Quem roda VPS lê antes de `update.sh`** — mudança que exige ação manual aparece sob "⚠️ Requer atenção" |
| [`docs/current-state.md`](current-state.md) | Retrato histórico datado; reconciliar com código antes de afirmar o estado atual |
| [`.agents/skills/`](../.agents/skills/deskcomm-instalar/SKILL.md) | **Guias do assistente** — instalar, montar cliente por nicho, métricas, prompt, contribuir. Skills lidas por Claude Code, Codex, Cursor, OpenCode e Antigravity (não confundir com as *Skills* do agente de IA, na tela IA › Skills) |

## 2. Produto e intenção

| Doc | Conteúdo |
|---|---|
| [`prd/00-prd-master.md`](prd/00-prd-master.md) | PRD mestre — visão, escopo MVP, KPIs, restrições |
| [`prd/01-prd-platform-base.md`](prd/01-prd-platform-base.md) | Auth, tenancy, RBAC, framework LGPD |
| [`prd/02-prd-customer-360.md`](prd/02-prd-customer-360.md) | Customer 360 + identity resolution determinística |
| [`prd/03-prd-whatsapp-waha.md`](prd/03-prd-whatsapp-waha.md) | Canal WhatsApp, anti-banimento, janela 24h |
| [`prd/04-prd-pipeline-attendance.md`](prd/04-prd-pipeline-attendance.md) | Kanban, atendimento, tickets, handoff |
| [`prd/05-prd-ai-rag-handoff.md`](prd/05-prd-ai-rag-handoff.md) | IA conversacional, RAG por tenant, sentiment |
| [`prd/06-prd-nuvemshop-lgpd.md`](prd/06-prd-nuvemshop-lgpd.md) | Integração Nuvemshop + webhooks LGPD |
| [`business-rules/00-business-rules-catalog.md`](business-rules/00-business-rules-catalog.md) | **Catálogo de regras de negócio** — fonte da verdade fora do código |
| [`presentation/pitch-deck.md`](presentation/pitch-deck.md) | Pitch |

## 3. Contrato técnico (specs)

Detalham schema SQL e payloads exatos. **Consulte antes de modelar qualquer coisa.**

| Spec | Domínio |
|---|---|
| [`specs/01`](specs/01-spec-platform-base.md) | Plataforma base — tenancy, RLS, RBAC, API, audit |
| [`specs/02`](specs/02-spec-customer-360.md) | Customer 360 |
| [`specs/03`](specs/03-spec-whatsapp-waha.md) | WAHA — fila outbound, warm-up, spinning, crons |
| [`specs/04`](specs/04-spec-pipeline-attendance.md) | Pipeline e atendimento |
| [`specs/05`](specs/05-spec-ai-rag-handoff.md) | IA, RAG, gatilhos de handoff |
| [`specs/06`](specs/06-spec-nuvemshop-lgpd.md) | Nuvemshop + LGPD |
| [`specs/07`](specs/07-spec-events-workers.md) | **`event_log`, workers, claim atômico, backoff/DLQ** |
| [`specs/08`](specs/08-spec-deploy-observability.md) | Deploy e observabilidade |
| [`specs/09`](specs/09-spec-frontend-backend-integration.md) | Integração front/back |
| [`specs/10`](specs/10-spec-ai-agents-runtime.md) | Runtime dos AI Agents |
| [`specs/11`](specs/11-spec-mcp-server-internal.md) | MCP server interno + catálogo de tools |
| [`specs/12`](specs/12-spec-ai-agents-ui.md) | UI dos AI Agents |
| [`specs/13`](specs/13-spec-governanca-atendimento.md) | Governança de atendimento (épico G1–G6) |
| [`specs/14`](specs/14-contrato-governanca-agentes-externos.md) | Contrato para agentes de IA externos |
| [`specs/15`](specs/15-spec-casos-humanos.md) | Casos humanos (IA delega a humano) |
| [`specs/16`](specs/16-spec-tres-papeis-do-agente.md) | **Três papéis do agente** — Conversador / Operador / Segurança |
| [`specs/17`](specs/17-spec-conversa-vira-lead.md) | **A conversa vira lead** — o elo entre atendimento e CRM |
| [`specs/17`](specs/17-spec-indice-de-atrito.md) | **Índice de Atrito** — medir o propósito (menor atrito p/ os dois lados), não a atividade |
| [`specs/18`](specs/18-spec-voice-calls-wacalls.md) | Chamada de voz WhatsApp (WaCalls) — rascunho, sem sub-PRD dedicado |
| [`specs/RECONCILIATION-LOG.md`](specs/RECONCILIATION-LOG.md) | Log de reconciliação entre specs |

## 4. Doutrina e arquitetura

| Doc | Conteúdo |
|---|---|
| [`doctrine/sistema-vivo.md`](doctrine/sistema-vivo.md) | **Doutrina do Sistema Vivo — a LEI.** 7 invariantes + regra do tempo + Living System Checklist (item 13 do DoD) |
| [`doctrine/sistema-vivo/`](doctrine/sistema-vivo/README.md) | **Manual do Sistema Vivo** — 8 capítulos plugáveis (princípio universal + aplicação de referência). O *porquê* de cada invariante, e como adotar a doutrina em outro sistema |
| [`doctrine/restricao-de-canal.md`](doctrine/restricao-de-canal.md) | Auto-restrição × hetero-restrição de canais externos; contrato de parâmetros derivado |
| [`doctrine/separacao-fala-e-operacao.md`](doctrine/separacao-fala-e-operacao.md) | Vocabulário interno nunca vaza para o cliente |
| [`doctrine/packaging.md`](doctrine/packaging.md) | **Doutrina de Packaging — a LEI.** 8 invariantes + política de canais + checklist de release (item 15 do DoD) |
| [`adr/0001-packaging-e-distribuicao.md`](adr/0001-packaging-e-distribuicao.md) | ADR do packaging: namespace, os 3 packages, e o que foi recusado |
| [`architecture/agent-turn.html`](architecture/agent-turn.html) | Diagrama do turno do agente (inbound → guardrails → outbound) |
| [`specs/pre-go-live-whatsapp.md`](specs/pre-go-live-whatsapp.md) | Modo de teste do WhatsApp por canal: lista de telefones, abertura ao público e compatibilidade com autorização por origem |
| [`architecture/pre-go-live-whatsapp.architecture.json`](architecture/pre-go-live-whatsapp.architecture.json) | Mapa do pré-go-live, configuração administrativa e gate compartilhado |
| [`architecture/teto-de-orcamento.architecture.json`](architecture/teto-de-orcamento.architecture.json) | **Mapa vivo do teto de gasto com IA** — quem alimenta o gate, o que a parada NÃO desfaz sozinha, e o laço de retorno (invariante 7) |
| [`release/teto-de-orcamento.md`](release/teto-de-orcamento.md) | **Nota de release para quem opera uma VPS** — o que muda, o que fazer (nada), a troca de rótulo de R$ para US$ e como ligar a proteção |
| [`research/architecture-diagrams.md`](research/architecture-diagrams.md) | Diagramas de arquitetura |
| [`research/reference-synthesis.md`](research/reference-synthesis.md) | Arquitetura herdada da referência WAHA |
| [`research/followup-reference-mining.md`](research/followup-reference-mining.md) | Pesquisa do motor de follow-up |
| [`agrelli/camadas-de-dados-e-integracoes.md`](agrelli/camadas-de-dados-e-integracoes.md) | **Camadas de dados, ferramentas e integrações Agrelli** — catálogo dos 9 clusters (.env), 4 camadas de dados e promoção de identidade |
| [`agrelli/discussion-sequencia-apps-e-organograma.md`](agrelli/discussion-sequencia-apps-e-organograma.md) | **Discussion: Apps dentro de Apps & Organograma** — árvore hierárquica, semântica dos dados e sequência do sidebar |
| [`threat-model.md`](threat-model.md) | **Superfície de ataque real do self-host** |
| [`alertas-de-seguranca-triados.md`](alertas-de-seguranca-triados.md) | Razão de cada alerta **descartado** no painel do GitHub, e o que a varredura por classe achou que o scanner não vê |

## 5. Design system

O [contrato Analítico](../DESIGN.md) rege a identidade Agrelli: sidebar 02, AGX Media 03A, temas e componentes. O [catálogo do sistema visual](design-system/README.md) liga o contrato à [vitrine](agrelli/vitrine-visual-publica.md) e aos documentos `00`–`09` da direção Sage histórica.
Fluxo de tela em `design-system/screen-flow/` (jornadas, clickflows, máquinas de estado,
acessibilidade).

## 6. Operar e instalar

Para o Agrelli, partir de [DEV nativo](agrelli/plataforma/README.md#dev-nativo-em-pglite) ou dos [procedimentos de destino](agrelli/plataforma/RUNBOOKS.md). As receitas DeskcommCRM de VPS, Supabase e WAHA abaixo pertencem à origem e não autorizam instalação ou deploy Agrelli.

| Doc | Conteúdo |
|---|---|
| [`SETUP.md`](SETUP.md) | Guia completo de env vars e setup local |
| [`deploy-selfhost/README.md`](deploy-selfhost/README.md) | Self-host genérico |
| [`deploy-hostgator/README.md`](deploy-hostgator/README.md) | VPS HostGator (`install.sh`, `backup.sh`, `reset-mfa.sh`) |
| [`DEPLOY-CHECKLIST.md`](DEPLOY-CHECKLIST.md) | Checklist de deploy |
| [`ATUALIZANDO.md`](ATUALIZANDO.md) | `update.sh`, `restore.sh`, `healthcheck.sh` |
| [`runbooks/deploy.md`](runbooks/deploy.md) | **Deploy em produção — os dois `-f` do compose, verificação pós-deploy** |
| [`runbooks/remediar-worker-congelado.md`](runbooks/remediar-worker-congelado.md) | **Incidente: o worker congelado** — diagnóstico (`diagnostico.sh`), impacto medido e as duas rotas de remediação. **Ainda não ensaiado** |
| [`runbooks/ativar-packaging.md`](runbooks/ativar-packaging.md) | **Distribuição privada Karval** — acesso ao registro, checks e [primeira migração](runbooks/distribuicao-karval.md#primeira-migração-para-karval) |
| [`runbooks/custo-e-cota-do-supabase.md`](runbooks/custo-e-cota-do-supabase.md) | **“Meu Supabase estourou a cota”** — como medir a origem do consumo, os dois intervalos da fila e as duas tabelas que só crescem |
| [`runbooks/waha-hostgator.md`](runbooks/waha-hostgator.md) | Runbook do WAHA em produção |
| [`runbooks/cloudpanel.md`](runbooks/cloudpanel.md) | **VPS que já tem CloudPanel/Nginx nas portas 80/443** — o modo proxy externo do kit, o endereço fixo para o Nginx do host e o 403 do webhook global |
| [`runbooks/ai-credentials-rotation.md`](runbooks/ai-credentials-rotation.md) | Rotação de credenciais de IA |
| [`../SECURITY.md`](../SECURITY.md) | Política de reporte de vulnerabilidade |

## 7. Testes e QA

Para o destino Agrelli, usar as [provas por capacidade em PGlite](agrelli/plataforma/TESTES.md#contratos-e-recuperação-no-pglite) e os [recibos Plataforma → Jornada → Identidade](agrelli/jornada-aquisicao/README.md#paridade-por-capacidade). Os ensaios legados ou datados abaixo preservam seu alcance original.

| Doc | Conteúdo |
|---|---|
| [`testing/user-journey-map.md`](testing/user-journey-map.md) | **Mapa de jornadas vivo** — casos, prioridade `[P0]`, achados. Atualizar sempre |
| [`testing/HANDOFF-vps-qa.md`](testing/HANDOFF-vps-qa.md) | Receita do ambiente fresco estilo VPS |
| [`harness-audit.md`](harness-audit.md) | **Auditoria do harness** — 20 itens + nível de maturidade |
| [`audits/2026-08-14-afirmacoes-de-estado.md`](audits/2026-08-14-afirmacoes-de-estado.md) | **393 afirmações de estado medidas contra a fonte**, cada uma com o comando que a responde. É o retrato datado que sustenta as correções de doutrina desta data — releia a data antes de citar qualquer número dele |
| [`audits/2026-08-14-alinhamento-stable-v1.3.0.md`](audits/2026-08-14-alinhamento-stable-v1.3.0.md) | O que a tag `v1.3.0` — que é o kit que roda na VPS, e não a `main` — de fato contém |
| [`../tests/e2e/README.md`](../tests/e2e/README.md) | Como rodar os E2E |

## Execução Agrelli no OpenSpec

OpenSpec organiza a mudança; o schema `superpowers-bridge` liga tarefas a microcontratos; Superpowers conduz a execução. ADRs aceitos e contratos proprietários definem o comportamento. O `tasks.md` da mudança ativa registra estado de trabalho; `plan.md` detalha os microcontratos. Aprovação de desenho, prova local, ativação de runtime e autorização para efeitos externos são marcos distintos.

| Domínio | Trabalho ativo | Reconstrução documental e contratos após sincronização |
|---|---|---|
| Plataforma | [consolidar-plataforma-agrelli](../openspec/changes/consolidar-plataforma-agrelli/tasks.md) | [Guia, ADRs e mapa dos deltas](agrelli/plataforma/README.md); decisões abertas seguem nos gates da mudança. |
| Jornada | [concluir-jornada-aquisicao](../openspec/changes/concluir-jornada-aquisicao/tasks.md) | `reconstruir-baseline-jornada-aquisicao`: mapa de origem em `design.md` da mudança; após sync, `openspec/specs/{jornada-fontes-e-metricas,jornada-apresentacao,jornada-inteligencia-e-visoes}/spec.md`. |
| Identidade | [concluir-identidade-analitica](../openspec/changes/concluir-identidade-analitica/tasks.md) | `reconstruir-baseline-identidade-analitica`: mapa de origem em `design.md` da mudança; após sync, `openspec/specs/{agrelli-identidade-analitica-base,agrelli-navegacao-analitica,agrelli-vitrine-analitica,agrelli-composicoes-analiticas}/spec.md`. |

Localizar as reconstruções pelo nome estável: consultar `openspec/changes/` enquanto ativas e `openspec/changes/archive/` após archive. Reconstrução de cobertura conserva IDs de origem, critérios e evidências; não reabre efeitos, não comprova runtime e não conclui tarefas pendentes. Verificação, sync e archive são etapas separadas.

## 8. Histórico de execução — planos, épicos, handoffs

Registros de processo da base e etapas anteriores. Trate como proveniência, não como estado concorrente da execução Agrelli.

**Convenção observada:** épico **vivo** mantém o HANDOFF na **raiz** do repo; épico
**encerrado** é arquivado em [`handoffs/`](handoffs/). Use isso para saber o que está em voo.

- **Raiz (em voo):** `HANDOFF.md` (follow-up), `HANDOFF-harness-evolution.md`, `HANDOFF-operacao-visivel.md`
- [`handoffs/`](handoffs/) — arquivados: casos humanos, inbox multimodal, CRM vivo, LGPD, wave1-devvivo, contrato wave5, briefing CRM vivo
- [`stories/`](stories/) — épicos e stories (`epics/MASTER.md` = plano por epic/wave)
- [`superpowers/`](superpowers/) — `plans/` e `specs/` datados por onda, mais `handoffs/`
- [`growth/`](growth/) — material de crescimento · [`brand/`](brand/) — marca · [`white-label.md`](white-label.md) — instalação com marca própria, também em [en](white-label.en.md) e [es](white-label.es.md) (traduções seladas pelo hash do original; ver `scripts/selar-traducao.ts`)
- [`../plan/`](../plan/) — backlog do gov-loop (`features.json` 31/31, `phases.md`, `progress.md`)
- [`../loop/`](../loop/) — máquina do gov-loop (`LOOP.md`, `CHECKPOINT.md`, `checkpoints/G1..G6-report.md` + `.approved`)
- [`../tasks/todo.md`](../tasks/todo.md) — workflow de construção original (Fase 0 → PRD → specs)

## 9. Grafo de conhecimento

`graphify-out/` é uma projeção de uma árvore anterior à v1.0.0. `GRAPH_REPORT.md` descreve os resultados daquela geração. **Gerado — não editar.** Para decisões no checkout atual, conferir a fonte; a presença do grafo não obriga regeneração nem substitui evidência.

---

## Lacunas conhecidas deste índice

- `docs/vendaval-fusion-plan.md` e `docs/vendaval-vps-deploy-comandos.md` referem-se a uma
  integração ("Vendaval") cujo status é **A CONFIRMAR** — o README **não a lista mais** em
  "Próximo", apesar de o gatilho (`loop/checkpoints/G6.approved`) existir.
- `docs/diagrams/` não tem `.md` e não foi inventariado. `docs/evidence/` é evidência visual
  (18 PNGs), não documentação de leitura.
- `docs/architecture/` reúne mapas JSON e seus renders disponíveis. Consulte o
  [catálogo de mapas](architecture/README.md) e os arquivos do diretório; a contagem
  muda com as entregas. A doutrina exige representar peças novas e suas relações,
  e `tests/unit/mapas-de-arquitetura.test.ts` verifica a forma e os kinds do runtime.
  Esse gate não comprova, sozinho, que toda funcionalidade tem um mapa.
- `docs/growth/` (3 docs) e `docs/brand/` (1) não foram lidos em detalhe — classificados por
  nome de pasta, portanto **INFERIDO**.

- [Acompanhamento administrativo por sessão](support-sessions.md) — autoridade, somente leitura, saída e contratos OAuth.

- [Vitrine visual pública](agrelli/vitrine-visual-publica.md): `/design-agrelli`, acervo, componentes reais e temas.

- [Operação local Fingerprint 360](agrelli/fingerprint/operacao-360.md): entrada explícita, preservação e reprocessamento; ativação produtiva separada.
- [Mapa da primeira trilha 360](architecture/agrelli-fingerprint-360.architecture.json): entrada, persistência, leitura e retorno.
- [Entrega da primeira trilha Fingerprint 360](agrelli/fingerprint/entrega-360-2026-10-02.md): implementação, reconciliação e limites de ativação.
