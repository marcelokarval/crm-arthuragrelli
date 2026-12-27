# Plano — reconstrução documental da baseline da Jornada

Bridge task contract: 1
Bridge rule contract: 1

**Goal:** validar a reconstrução documental das três capacidades sem reexecutar funcionalidade nem reclassificar prova anterior.
**Architecture:** delta documental por capacidade; `design.md` possui matriz de proveniência, `tasks.md` possui o checklist único. A mudança ativa é instrumento de futuras provas residuais e recepciona somente J022–J045/J047.
**Skill mapping and observed invocation:** `brainstorming`, `writing-plans`, `openspec-ff-change`, `project-documentation` e `agrelli-jornada-aquisicao`, pelos nomes nativos. Bundle `superpowers-bridge` versão declarada 2.0.0, origem `user` em `/home/usuario-local/.local/share/openspec/schemas/superpowers-bridge`.
**Spec:** `specs/jornada-fontes-e-metricas/spec.md`, `specs/jornada-apresentacao/spec.md` e `specs/jornada-inteligencia-e-visoes/spec.md`.

## Restrições globais e prova posterior

Preservar o checkout aprovado. Não rodar suites do produto, adicionar runtime ou abrir dados de origem; evidências históricas ficam datadas e restritas ao candidato original. A referência `--repo` é o checkout Git deste CRM; `--base` deve indicar o ancestral explicitamente aprovado (nesta rodada, `b1de2084e21543a96a458cdefae30a4cbb7846ca`); `--change` é o diretório absoluto deste pacote. O plano é serial e recebe revisão independente pela coordenação; prontidão estrutural não libera archive, sync ou alteração de índices. A próxima fase reavalia as evidências e os bytes realmente abrangidos pelo `candidate-manifest.json`; não registrar `verify.md`, `evidence.json` ou `retrospective.md` com resultados presumidos.

Para aplicar às tarefas **documentais**: antes do aceite, rodar no mesmo candidato `openspec validate reconstruir-baseline-jornada-aquisicao --strict --no-interactive`, `bridge_guard.py preflight --repo <repo> --base <base> --change <change>` e os checks de proveniência indicados por tarefa. Para cada cenário material, fixar o par entrada → resultado permitido a partir do contrato proprietário e revisar a mesma relação no delta, inclusive a distinção de alcance da prova. Usar os contrastes das tarefas como controles negativos do procedimento de verificação, em memória, sem adulterar o checkout: um cenário incoerente com a regra deve falhar por essa incoerência; os bytes reais devem passar pela mesma verificação. Uma duplicação de ID é controle estrutural, não teste da política. O bundle exige RED/GREEN observados e `policy_test` por par para fechar; a Lead deve conferir se cada prova sustenta a **política documentada** e não apenas a presença de palavras ou a caracterização do produto. Se um par não tiver prova qualificável, parar antes de PASS e archive. Em seguida: `candidate`, registro verdadeiro das verificações/de revisão independente, `verify`, retrospectiva e novo `verify` sobre o mesmo candidato. O `planning` atual não substitui essas etapas.

## Task 1.1: Conferir a proveniência e os destinos

- Depends on: none
- Needs: none
- Outcome: confirmação documental de que cada ID de origem aparece uma vez com disposição, e de que as pendências operacionais estão em uma única fila sem perda de limites cronológicos.
- Owner/resolver: CRM/Jornada pela reconciliação; Lead pela revisão e integração com o índice amplo.
- Inputs: `design.md`, o quadro v4 e seções v3/1–41 de `docs/agrelli/jornada-aquisicao/TASKS.md`, os 55 `TASK-Jxxx.md`, os 30 Txx, a mudança operacional irmã, receipts J021/D9/C2/SQL-B e `verification.json`.
- Produces: matriz-jornada-conferida
- Write paths: openspec/changes/reconstruir-baseline-jornada-aquisicao/design.md
- Exclusions: docs/agrelli/jornada-aquisicao/TASKS.md, openspec/changes/concluir-jornada-aquisicao/tasks.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md
- Shared resources: jornada:verificacao-documental
- Acceptance: ler a matriz com `Path.read_text`/regex Python ou equivalente sem mutação; exigir igualdade com J001–J055 e com os nomes dos contratos; extrair os 41 itens antigos e os 30 Txx, cada chave uma vez; conferir que os 25 destinos O têm a mesma identidade e sufixo do checklist irmão. Abrir os links pelo design ativo e resolver a origem dos receipts. Distinguir J021 após J002/J003, J048→J018, o 38/39 sucessor, a execução SQL-B 02 versus 01 e J046 negativo. Uma linha J048 removida, um destino O duplicado ou J021 contado como todas as migrations deve ser rejeitado em revisão, sem editar a fonte original.
- Stop: origem muda sem reconciliação, quadro irmão perde um ID, contrato externo indispensável está ausente ou recepção de evidência excede o escopo permitido.
- Resume: resolver pelo documento proprietário e recalcular as contagens/fingerprints; manter referência indisponível marcada com limite se ela não sustenta requisito sincronizado.

## Task 1.2: Verificar fontes, métricas e evidências

- Depends on: 1.1
- Needs: 1.1 => matriz-jornada-conferida
- Outcome: aceitação documental do delta FM, com escopo das provas e cenários que impedem regressão de dados/autoridade.
- Owner/resolver: CRM/Jornada motor e dados; dono da fase de aquisição para qualquer divergência de fonte.
- Inputs: `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md` e `docs/agrelli/jornada-aquisicao/T05-FILTROS.md` são fontes sucessoras de arquitetura compartilhadas, reconciliadas pelo mesmo autor sob mandato documental irmão, anterior e separado de 1.2. As duas escritas foram liberadas explicitamente antes da recaptura dos bytes e do preflight da reconstrução. Em 1.2, os dois arquivos são insumos congelados, somente para leitura: a reconciliação anterior não é escrita desta tarefa nem concede nova autorização. Demais fontes estáticas e vínculos a provas históricas: `MATRIZ-ENTRADA-FPJS.md`, T02–T06, `lib/agrelli/fingerprint/360/ingest.test.ts`, `tests/invariants/agrelli-journey-{source-facts,episodes,outcomes,filters,storage,evidence}.test.ts` e `lib/agrelli/journey/analytics/{run-store,cursor-store,transaction}.test.ts`.
- Produces: baseline-dados-verificada
- Write paths: openspec/changes/reconstruir-baseline-jornada-aquisicao/specs/jornada-fontes-e-metricas/spec.md
- Exclusions: supabase/baseline.sql, docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md, lib/agrelli/journey/analytics/source.ts
- Shared resources: jornada:verificacao-documental
- Acceptance: cotejar cada cenário FM aos testes citados e ao ledger, separando recepção/timestamps/cobertura/TTL dos retratos de implantação; `agrelli-journey-outcomes.test.ts` tem as duas expectativas dos 840, `agrelli-journey-filters.test.ts` rejeita composição entre snapshots, `agrelli-journey-evidence.test.ts` inclui a última página após expiração. Registrar hash dos insumos relevantes e não transportar o green anterior se o vínculo falha. Contraprovas de revisão: 840 tratados como abandono, cursor como autoridade, e replay criando chegada devem tornar o delta inaceitável.
- Stop: aceites não sustentam a regra declarada, contraste é ambíguo ou falta proveniência.
- Resume: vincular a fonte exata ou retirar a alegação não demonstrada do requisito recuperado, conservando-a no ledger com seu limite.
Rule scenario: BR-J-METRICA => AC-J-METRICA-ESCOPO
Rule scenario: BR-J-RUN => AC-J-RUN-CONHECIMENTO
Rule scenario: BR-J-FATO => AC-J-FATO-EXPLICITO
Rule scenario: BR-J-FATO => AC-J-FATO-REPLAY
Rule scenario: BR-J-TEMPO => AC-J-TEMPO-PREFIXO
Rule scenario: BR-J-TEMPO => AC-J-TEMPO-CORTE
Rule scenario: BR-J-METRICA => AC-J-METRICA-COBERTURA
Rule scenario: BR-J-METRICA => AC-J-METRICA-FILTRO
Rule scenario: BR-J-RUN => AC-J-RUN-RETIDO
Rule scenario: BR-J-RUN => AC-J-RUN-RECUSA
Rule readiness: ready

## Task 1.3: Verificar apresentação comprovada

- Depends on: 1.1
- Needs: 1.1 => matriz-jornada-conferida
- Outcome: aceitação documental do delta AP com recortes de composição, semântica, atraso, i18n e geometria diferenciados.
- Owner/resolver: CRM/Jornada para J049–J055; Identidade Analítica somente para a referência ao incidente e o fechamento de seu recorte.
- Inputs: `DESIGN.md`, `docs/agrelli/jornada-aquisicao/VISUAL.md`, `docs/testing/user-journey-map.md`, `docs/agrelli/identidade-analitica/TASKS.md`, `tests/e2e/analytic-journey-local-origin.mjs`, `app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx`, `JourneyAnalytics.test.tsx`, `AnalyticsCockpit.test.tsx` no mesmo diretório e `tests/unit/i18n-espanhol-cobre-a-tela.test.ts`.
- Produces: baseline-apresentacao-verificada
- Write paths: openspec/changes/reconstruir-baseline-jornada-aquisicao/specs/jornada-apresentacao/spec.md
- Exclusions: DESIGN.md, docs/agrelli/identidade-analitica/TASKS.md, docs/testing/user-journey-map.md, app/app/journey/page.tsx
- Shared resources: jornada:verificacao-documental
- Acceptance: confrontar cada cenário com AS.5/AS.6, o fechamento sucessor e o caso nomeado nos testes. Indicar fixture versus rota real vazia, host versus viewport e contraste inconclusivo. Contraprovas de revisão: tratar 200 vazio como catálogo ativo, fit de recipiente como prova móvel ou mudança de rascunho como revogação devem tornar o delta inaceitável.
- Stop: prova visual original ausente e sem ata suficiente para a alegação, ou interferência com owner da Identidade.
- Resume: limitar a afirmação ao recorte atestado ou obter a evidência adequada em etapa separada autorizada; não abrir incidente duplicado.
Rule scenario: BR-J-CANVAS => AC-J-CANVAS-SEMANTICA
Rule scenario: BR-J-CANVAS => AC-J-CANVAS-OVERLAY
Rule scenario: BR-J-TELA => AC-J-TELA-VAZIA
Rule scenario: BR-J-TELA => AC-J-TELA-NEGADA
Rule scenario: BR-J-INTERACAO => AC-J-INTERACAO-RASCUNHO
Rule scenario: BR-J-INTERACAO => AC-J-INTERACAO-RECORTE
Rule scenario: BR-J-CANVAS => AC-J-CANVAS-FIT
Rule scenario: BR-J-CANVAS => AC-J-CANVAS-LIMITE
Rule readiness: ready

## Task 1.4: Verificar inteligência e visões comprovadas

- Depends on: 1.1
- Needs: 1.1 => matriz-jornada-conferida
- Outcome: aceitação documental do delta IV, sem confundir conversa recuperável com provider real nem preview/artefato com mutação.
- Owner/resolver: CRM/Jornada inteligência e visões; owner da operação para capacidade futura, fora desta verificação.
- Inputs: T09, T10, T11 e continuação 38/39; `lib/agent-engine/agent/analytics-m3-runtime.ts`, `lib/agrelli/journey/saved-views/registry.ts`, `lib/agrelli/journey/analytics/standard-questions.test.ts`, `tests/invariants/agrelli-saved-view-changes.test.ts` e os receipts `artifacts/t11/sql-b-combined-pg-{01,02}.json` de `docs/agrelli/jornada-aquisicao/`.
- Produces: baseline-inteligencia-verificada
- Write paths: openspec/changes/reconstruir-baseline-jornada-aquisicao/specs/jornada-inteligencia-e-visoes/spec.md
- Exclusions: lib/agrelli/journey/saved-views/registry.ts, app/api/v1/acquisition/journey/saved-views/route.ts, docs/agrelli/jornada-aquisicao/T11-VISOES-SALVAS.md
- Shared resources: jornada:verificacao-documental
- Acceptance: identificar qual cenário usa prova de componente, contrato, SQL descartável ou análise de código; confirmar `return null` no resolver e que 02 (exit0/guard final) sucede a prova interrompida 01, sem inventar prova de provedor. Contraprovas de revisão: `candidate` marcado determinístico só porque produz números, proposta rotulada committed e replay que reaplica efeito devem impedir a validade documental do delta.
- Stop: wiring, autoridade ou versão divergem da fonte citada, ou faltam fontes para a alegação promovida.
- Resume: reconciliar apenas o alcance afetado e preservar pendência no destino O correto.
Rule scenario: BR-J-CONVERSA => AC-J-CONVERSA-CITACAO
Rule scenario: BR-J-CONVERSA => AC-J-CONVERSA-RECUSA
Rule scenario: BR-J-PREVIEW => AC-J-PREVIEW-CALCULO
Rule scenario: BR-J-PREVIEW => AC-J-PREVIEW-LIMITE
Rule scenario: BR-J-VISAO => AC-J-VISAO-PROPOSTA
Rule scenario: BR-J-VISAO => AC-J-VISAO-RECUSA
Rule readiness: ready

## Rubrica de prova por cenário — entradas da revisão documental

Resolver os caminhos a partir da raiz Git do CRM. Abrir a origem pelo nome do caso, pelo ID ou pela seção de receipt indicada; os caminhos são arquivos do manifesto. Para reproduzir a revisão em outro checkout, identificar candidato e SHA da fonte, extrair **condições, asserções e alcance** (ou as medidas do receipt), e comparar com a tupla indicada. Registrar o valor realmente sustentado pelo caso e o valor de contraste que contradiria a regra, com o resultado do mesmo comparador em ambos. Presença de título, palavra-chave ou teste sem a asserção pertinente não passa. Quando dois arquivos sustentam partes diferentes de uma tupla, verificar ambos sem fingir execução conjunta. Se o teste não retorna o valor final, marcar a derivação aritmética ou a parte confirmada por contrato/implementação. Não rodar aqui os testes de produto ou repetir a missão histórica.

| Cenário | Caso ou receipt a abrir | Tupla esperada, contraste e limite |
| --- | --- | --- |
| AC-J-FATO-EXPLICITO | `lib/agrelli/fingerprint/360/ingest.test.ts`, “publishes explicit occurrences”; `tests/invariants/agrelli-journey-filters.test.ts`, “available withheld” | Referência de evento idêntica com 0/2 chegadas explícitas; `false`/`0` satisfazem valor disponível, em vez de ausente/nulo. Casos distintos, sem dado CP vivo. |
| AC-J-FATO-REPLAY | `lib/agrelli/fingerprint/360/ingest.test.ts`, prova de replay e recibo em mismatch; `lib/agrelli/fingerprint/360/ingest.ts`, `reprocessFingerprint360`; `tests/invariants/agrelli-journey-storage.test.ts`, “original observations survive” | Recibo antes de publicar, reprocessar o mesmo artefato com `arrivals=[]` e conservar estado `available` para projeção restrita; reprovar nova chegada/valor privado ou reclassificação como ausente. Leitura estática + caracterização, não teste operacional. |
| AC-J-TEMPO-PREFIXO | `tests/invariants/agrelli-journey-episodes.test.ts`, “replays the complete chain”; `tests/invariants/agrelli-journey-outcomes.test.ts`, “returns preserve membership” e “adjacency cannot skip”; `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md`, período da coorte | Formação preserva a âncora do prefixo, seleção `[from,to)` não inclui âncora pré-`from` por reentrada; caso incerto conserva alcance eventual e suprime adjacência. Teste não mede clique; prova PG descartável anterior, sem cobertura operacional. |
| AC-J-TEMPO-CORTE | `tests/invariants/agrelli-journey-source-facts.test.ts`, “new catalog knowledge” e resolução ambígua; `tests/invariants/agrelli-journey-episodes.test.ts`, “does not renew deadlines”; `lib/agrelli/journey/analytics/outcomes-query.ts`, `target_candidates` e `evaluated` | Versão nova não resolve corte anterior; ambiguidade não usa UUID. Com chegada no prazo, corte antes: aberto/sem alcance; corte no prazo: maturado/sem alcance. Prova documental lê `occurred_at < deadline_at` e `as_of >= deadline_at` separadamente. |
| AC-J-METRICA-COBERTURA | `tests/invariants/agrelli-journey-filters.test.ts`, “empty and thousand-episode” e “filtered quantiles use matured reached episodes only and retain open counts”; `tests/invariants/agrelli-journey-outcomes.test.ts`, golden; `tests/invariants/agrelli-journey-storage.test.ts`, “1000 persisted episodes”; `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md`, Populações | Aplicar `matured_rate = matured_reached / (matured_reached + matured_without_observed_reach)`: `160/1000`, `160/160` com 840 indeterminados (derivado dos contadores), `null` quando avaliável zero. O caso com `open_reached=1` e `matured_evaluable=0` mantém `null`; rejeitar incluir abertos, contagem de página ou maturados indeterminados. Nenhum percentual real do funil. |
| AC-J-METRICA-FILTRO | `tests/invariants/agrelli-journey-filters.test.ts`, correlação e campanha; `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md`; `lib/agrelli/journey/analytics/contract.ts`, `analyticsPredicateSchema` | Cada grupo requer mesma chegada/snapshot; grupos independentes podem casar chegadas distintas. Lista fechada; `state` para os cinco, `eq` tipado, `gte/lte` só confidence [0,1], nunca VPN. Campanha exige namespace/versão sem atribuição causal. |
| AC-J-METRICA-ESCOPO | `tests/invariants/agrelli-journey-filters.test.ts`, “entry filtering does not reanchor” e “target filters find a later qualifying target”; `lib/agrelli/journey/analytics/outcomes-query.ts`, estados de `evaluated`/`outcomes`; `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md`, Populações | `entry` exclui coorte sem predicado na âncora, `episode_any` inclui pelo contexto da reentrada sem reancorar. `target` pode mover a primeira testemunha de 1 h para 2 h; com nenhuma testemunha elegível, a coorte e a âncora permanecem. Distinguir, pela classificação SQL e fórmula, perda da única testemunha madura sem cobertura (`indeterminate`, −1 avaliável) e com cobertura sem anomalias (`not_observed`, avaliável mantido). Não atribuir os dois contrastes à mesma execução histórica. |
| AC-J-RUN-RETIDO | `tests/invariants/agrelli-journey-storage.test.ts`, “atomic retained run”; `lib/agrelli/journey/analytics/cursor-store.test.ts`, “stores only random handle hash” | Replay igual ao run original, reutilização sem renovar validade, hash sem token público no storage; recusar comportamento que atualize ou alargue a retenção pelo acesso. |
| AC-J-RUN-CONHECIMENTO | `tests/invariants/agrelli-journey-outcomes.test.ts`, “late known target”; `tests/invariants/agrelli-journey-storage.test.ts`, “atomic retained run”; `lib/agrelli/journey/analytics/run-store.ts`, criação versus replay; `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md`, Run | Alvo tardio altera consulta nova mas não o corte anterior; replay retido é igual ao original. Novo run/corte/factset de `corrected` é regra do contrato apoiada pelo caminho de criação, não uma asserção end-to-end do mesmo teste. |
| AC-J-RUN-RECUSA | `tests/invariants/agrelli-journey-evidence.test.ts`, “real final TTL gate”; `tests/invariants/agrelli-journey-storage.test.ts`, “cursor hash binding”; `lib/agrelli/journey/analytics/transaction.test.ts`, abort durante COMMIT e orçamento de cleanup | Última página expirada falha; adulteração de tenant/seleção/limite é recusada; commit incerto não equivale a rollback e cleanup fica no prazo. Não extrapolar mocks a cancelamento físico. |
| AC-J-TELA-VAZIA | `docs/testing/user-journey-map.md`, AS.5/AS.6; `tests/e2e/analytic-journey-local-origin.mjs`; `docs/agrelli/jornada-aquisicao/tasks/TASK-J050.md` | Catálogo 200 vazio e quatro regiões no estado admitido, sem run/grafo. Harness de origem cobre o 403→200 em seu escopo; não atribuir a ele configuração cadastrada nem todas as geometrias. |
| AC-J-TELA-NEGADA | `app/app/journey/_components/analytics/JourneyAnalytics.test.tsx`, “callback de histórico removido” e “forbidden B bloqueia globalmente” | Retirar callback de A oculta narrativa e informa indisponibilidade de conversa; `forbidden` de B bloqueia a superfície mesmo após trocar capabilities. Ensaios de componente distintos, não sessão real ou nova remontagem. |
| AC-J-INTERACAO-RASCUNHO | `app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx`, “Investigator e fatos usam API do run”; `tests/unit/i18n-espanhol-cobre-a-tela.test.ts`, gate de `t()`; `docs/agrelli/jornada-aquisicao/T08-I18N.md`, correção alcance/maturação | Mesmo run e leitura não abortada no rascunho; texto ES conserva o significado pela fonte semântica, AST detecta fallback mas não certifica localização de todo fluxo. |
| AC-J-INTERACAO-RECORTE | `app/app/journey/_components/analytics/JourneyAnalytics.test.tsx`, “limpar filtros” e “histórico atrasado A não ocupa B”; `app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx`, troca de organização | Limpeza envia AST vazio e invalida seleção; resposta atrasada não repovoa o recorte novo, contraste com rascunho. |
| AC-J-CANVAS-SEMANTICA | `app/app/journey/_components/analytics/AnalyticsCockpit.test.tsx`, ações dentro das definições; `app/app/journey/_components/analytics/AnalyticsCanvas.tsx`; `docs/agrelli/jornada-aquisicao/TASKS.md`, J053 | `dd` contém ações, controles nomeados, atribuição 12 px com link; 10 contrastes inconclusivos no receipt não equivalem a certificação integral. |
| AC-J-CANVAS-FIT | `docs/agrelli/jornada-aquisicao/tasks/TASK-J054.md`; `docs/testing/user-journey-map.md`, AS.10; `app/app/journey/_components/analytics/AnalyticsCanvas.tsx` | Fixture quatro nós, viewport 390×852, canvas 312 px, cabem nos dois temas; contraste antigo minZoom 0,5 com nós fora. Não mede interseção. |
| AC-J-CANVAS-OVERLAY | `docs/agrelli/jornada-aquisicao/tasks/TASK-J055.md`; `docs/testing/user-journey-map.md`, trecho do minimapa; `docs/agrelli/identidade-analitica/TASKS.md`, ensaio de recipientes | Nos hosts 360/768/1280 em viewport desktop 1280×852, painel 150%, verificar 4 nós enquadrados e 0 interseções com controles/minimapa, contra sobreposição anterior mesmo com fit. Receipt/ata disponíveis; logs originais citados não estavam na árvore. |
| AC-J-CANVAS-LIMITE | `docs/agrelli/identidade-analitica/TASKS.md`, sucessor 390×852; `docs/testing/user-journey-map.md`, AS.6 | Jornada real com catálogo vazio, sem fixture/diálogo/overflow; não aplicar as medidas dos nós de fixture ao viewport móvel sem run. |
| AC-J-CONVERSA-CITACAO | `lib/agent-engine/agent/analytics-turn.test.ts`, “answers an unseen query”; `app/app/journey/_components/analytics/JourneyAnalytics.test.tsx`, “evidência B usa read_run B e retorno exige read_run A e história A sem mudar contexto” | Turno em A, `readRun(B)` e pedido com `B.run`, depois `readRun(A)` e histórico de A. Trocar binding da evidência para A reprova mesmo com citação B intacta. Provas isoladas de core/UI. |
| AC-J-CONVERSA-RECUSA | `tests/invariants/agrelli-analytics-conversation-store.test.ts`, “dependency expiry” e “durable issuance”; `app/app/journey/_components/analytics/JourneyAnalytics.test.tsx`, “expiração B” | Histórico autorizado é recuperado sem nova emissão/modelo; referência expirada/negada oculta narrativa dependente. SQL descartável e cliente de teste, sem provider. |
| AC-J-PREVIEW-CALCULO | `lib/agrelli/journey/analytics/standard-questions.test.ts`, DTO intacto, “8/100 versus 2/4” e taxa nula | Volume ordena 8 antes de 2, taxa ordena 2/4 antes de 8/100, nulo após zero, sem recalcular DTO ou usar LLM. Prova unitária, não equivalência operacional no tenant. |
| AC-J-PREVIEW-LIMITE | `lib/agrelli/journey/analytics/standard-questions.test.ts`, cinco indisponíveis e recusa de autopromoção; `docs/agrelli/jornada-aquisicao/T10-PERGUNTAS.md` e `TASKS.md`, J046 | `candidate` não se autopromove nem chama fonte inexistente; revisão semântica, equivalência e escala/frescor não decorrem de preview verde. Sem novo benchmark/agendamento. |
| AC-J-VISAO-PROPOSTA | `lib/agent-engine/agent/analytics-m3-runtime.test.ts`, registro de slot e artefato correlacionado; `lib/agent-engine/agent/analytics-turn.test.ts`, claim precede provider; `docs/agrelli/jornada-aquisicao/T11-VISOES-SALVAS.md`, sucessor 38/39 | Slot/claim ligados ao turno e só envelope correlacionado vai à UI; proposta distinta de efeito, envelope fora de `turnsV1`. Wiring unitário e relato de integração, sem operador real. |
| AC-J-VISAO-RECUSA | `lib/agrelli/journey/saved-views/m3-store.test.ts`; `supabase/migrations/20261003040000_0254_agrelli_saved_view_changes.sql`; `lib/agent-engine/agent/analytics-turn.ts`, replay; continuação T11 e `docs/agrelli/jornada-aquisicao/artifacts/t11/sql-b-combined-pg-02.json` | Ausência de manifesto torna alteração efetiva `unavailable`; definição idêntica é `no_change` sem grant/quota. Manifesto SQL válido com 0 ou múltiplos grants distingue `forbidden` e `grant_ambiguous`. Replay sem binding conflita no core; `committed` explícito não expõe pending. SQL-B histórico não prova sessão, manifesto, provider ou o caminho efetivo. |

## Checkpoint pré-revisão

Mandato: aplicação exclusivamente documental de `reconstruir-baseline-jornada-aquisicao` após integração A3, no checkout CRM `feat/agrelli-persistencia`, HEAD/base `b1de2084e21543a96a458cdefae30a4cbb7846ca`. Execução direta serial (`openspec-apply-change` e `executing-plans` invocadas); não houve execução funcional, publicação ou efeito externo.

Prova complementar sucessora vinculada ao candidato:

- [`prova-documental.md`](prova-documental.md), SHA-256 `5d4a510903d97905eaa9d05320fb94b92e155d483aa0019d680a020bb854a67c`.
- [`confrontos.md`](confrontos.md), SHA-256 `3e7cd7d561448b55f383f601a459f60daa4ace2ba4c4f060a12363108f83a1b8`.
- [`cotejo.py`](cotejo.py), SHA-256 `0d99823851917c6913fa7eeda45178fdcb7a5b3921d29dee78462e456d2d89d8`.

O guard exclui suplementos dentro da mudança do digest direto; estes vínculos no plano congelado incluem o conteúdo por hash. Conferir os hashes antes de usar comandos ou resultados; qualquer mudança requer recaptura da prova afetada e novo candidato.

As quatro tarefas documentais foram reconciliadas pela prova sucessora R2, incluindo os contrastes que a R1 aceitava. Foram recusados contrastes para cada cláusula dos 24 AC, os 126 excertos discriminantes e 10 alterações de proveniência e disposição. A rubrica de R2 registra também o que exige interpretação humana antes de qualificar a evidência. Isso não é TDD nem prova de runtime. Nenhum `verify`/recibo de aprovação foi registrado. Próxima etapa: revisão independente da Lead sobre o candidato congelado; somente depois decidir a verificação final e demais atos autorizados.
