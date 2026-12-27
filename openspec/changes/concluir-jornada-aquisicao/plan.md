# Plano — verificação e integração residuais da Jornada

Bridge task contract: 1
Bridge rule contract: 1

**Goal:** comprovar no alvo autorizado o que falta em J022–J045 e J047, conservando as provas locais e os resultados negativos válidos.
**Architecture:** ingresso/configuração → sessão/run/evidências → cockpit/canvas/Investigação; conversa, preview e visão humana convergem com seus gates próprios para o ledger. Os contratos de comportamento da baseline são insumos, sem segunda fila ou edição de produto autorizada por este planejamento.
**Skill mapping and observed invocation:** `brainstorming`, `writing-plans`, `openspec-ff-change`, `project-documentation` e `agrelli-jornada-aquisicao`, nomes nativos. Bundle `superpowers-bridge` 2.0.0 de origem `user`, resolvido em `/home/usuario-local/.local/share/openspec/schemas/superpowers-bridge`.
**Spec:** `specs/jornada-verificacao-operacional/spec.md`.

## Restrições globais

Cada `Jxxx` remete ao respectivo `docs/agrelli/jornada-aquisicao/tasks/TASK-Jxxx.md`. Preservar ordem serial e as autorizações distintas do [design](design.md); nenhuma ação funcional é liberada por este pacote de escrita. Para próximo apply: manifesto/fingerprint do alvo e dos arquivos pertinentes, escopo do operador e prova de capacidade da plataforma, preflight do bundle e revisão por candidato. Controles negativos abaixo são **planejados**; não converter caracterização em RED. Para verificação, recolher prova do par positivo/negativo no alvo/candidato, registrando assertiva, exit quando aplicável, dados saneados, versão e limite; se a prova não puder ocorrer, parar sem PASS. Quando houver defeito reproduzido, não mudar produto aqui; mutação de código exige novo contrato com escopo exato e RED/GREEN real. Não recorrer a banco separado ou migração legada para produzir verde no alvo PGlite. A ordem original, não o primeiro número livre ou o lote do DAG, governa a sequência; nenhuma ação em paralelo. O incidente operacional segue referenciado na Identidade, sem reprodução nesta fila.

Os recibos de F2.10 citados em `Inputs` são saídas externas da Plataforma por consumidor, conforme a matriz no `plan.md` de `consolidar-plataforma-agrelli`: composição PGlite pelo socket, candidato/versão, entrada realmente exercitada, escopo de autoridade, esperado, contrastes e limite. Não são checkboxes, dependências de toda a mudança ou prova operacional J. Usar registros sintéticos nativos para DEV; origem/binding do corpus de fixture identifica proveniência, não uma instalação fonte. Um recibo sintético de acesso não substitui sessão, efeito ou manifesto canônico. A direção é Plataforma → operação J → prova visual alimentada quando houver, sem realimentar a prova de plataforma pelo aceite J/V. A disposição Analítico `1.2`, quando exigível pelo alvo, é anterior e independente dessa prova visual.

## Task 1.22: J022 Preparar a configuração da organização alvo

- Depends on: none
- Needs: none
- Outcome: packet de configuração saneado do alvo DEV sintético, com organização/conexão/site/binding/relógio, páginas/versionamento, política/retenção e proveniência da composição. Outro alvo exige mandato próprio.
- Owner/resolver: CRM/Jornada, com proprietário/operador do alvo para suas entradas e owner Plataforma para compatibilidade.
- Inputs: J009/J020 como antecedentes documentais; `docs/agrelli/jornada-aquisicao/{T02-FONTES,ATIVACAO-MOTOR-LOCAL,T06-CONFIGURACOES,T12-T13-PROVA}.md`; `lib/agrelli/journey/analytics/configuration-contract.ts`; desenho de DEV PGlite nativo e identificação confiável do alvo/fixture. Não esperar conclusão de F2.10 para preparar o packet, nem presumir capacidade operacional.
- Produces: packet-config-alvo
- Write paths: none
- Exclusions: supabase/baseline.sql, lib/agrelli/journey/analytics/configuration-contract.ts
- Shared resources: jornada:sequencia-funcional, jornada:alvo
- Acceptance: conferir cada valor contra fonte/binding autorizado e esquema tipado; cotar separadamente páginas v2/v3 e a claim preservada; fonte por URL, fixture alheia ou retenção presumida desclassificam o packet.
- Stop: alvo e política/ligação confiáveis não resolvidos; não cadastrar nesta tarefa.
- Resume: origem confiável, alvo autorizado e política de relógio/funil/retenção fornecidos ao CRM/Jornada.
Rule scenario: BR-J-OPERACAO => AC-J-O22
Rule readiness: blocked

## Task 1.23: J023 Cadastrar a configuração autorizada

- Depends on: 1.22
- Needs: 1.22 => packet-config-alvo
- Outcome: uma configuração no tenant autorizado, com recibo e readback de versão e páginas exatas.
- Owner/resolver: operador autorizado de configuração CRM/Jornada; proprietário aprova efeito exato.
- Inputs: J021 histórico, `docs/agrelli/jornada-aquisicao/{T06-CONFIGURACOES,T12-T13-PROVA}.md`; `lib/agrelli/journey/analytics/configuration-catalog.ts` para leitura; recibo de capacidade de cadastro/versionamento F2.10 ou prova autoritativa equivalente da via efetiva no alvo. O contrato de catálogo descobre e não provisiona; nome de operação proposto não é suporte.
- Produces: config-cadastrada-readback
- Write paths: none
- Exclusions: supabase/baseline.sql, app/api/v1/acquisition/journey/analytics/route.ts
- Shared resources: jornada:sequencia-funcional, jornada:alvo
- Acceptance: packet congelado e autorização próprios; readback de uma versão/tenant/páginas com namespace e política exatos, recusa de binding/versão incompatível sem efeito. Nenhum seed implícito.
- Stop: falta caminho canônico, concessão ou igualdade de readback; se incerto, reconciliar antes de repetir.
- Resume: operação específica autorizada e compatível com o alvo, sem depender do apply histórico como grant.
Rule scenario: BR-J-OPERACAO => AC-J-O23
Rule readiness: blocked

## Task 1.24: J024 Preparar a entrada limitada de dados

- Depends on: 1.23
- Needs: 1.23 => config-cadastrada-readback
- Outcome: packet do lote com fonte, chaves/digest, quantidade/intervalo, destino, evidência das chegadas, invariantes de replay e retenção.
- Owner/resolver: CRM/Jornada e proprietário da fonte e do escopo de dados.
- Inputs: J005, `docs/agrelli/jornada-aquisicao/MATRIZ-ENTRADA-FPJS.md`, `docs/agrelli/fingerprint/entrega-360-2026-10-02.md`, `scripts/agrelli-journey-browser-fixture.ts` e `docs/agrelli/jornada-aquisicao/T12-T13-PROVA.md`; fixture de referência é somente insumo.
- Produces: packet-lote-delimitado
- Write paths: none
- Exclusions: scripts/agrelli-journey-browser-fixture.ts, lib/agrelli/fingerprint/360/ingest.ts
- Shared resources: jornada:sequencia-funcional, jornada:alvo
- Acceptance: explicitar escolha do corpus, proveniência de cada tipo de chegada, dados minimizados, contagens esperadas, recibo/replay e origem do destino; ausência de ocorrência confiável fica como gap e não é preenchida com evento FPJS.
- Stop: origem, quantidade, aceite de retenção ou autorização de leitura necessária ausentes.
- Resume: packet completo e escopo do corpus resolvido com o owner; escrita de dados pertence a J025.
Rule scenario: BR-J-OPERACAO => AC-J-O24
Rule readiness: blocked

## Task 1.25: J025 Inserir o lote autorizado pelo ingresso

- Depends on: 1.24
- Needs: 1.24 => packet-lote-delimitado
- Outcome: readback saneado dos recibos, eventos, ocorrências, observações e vínculos do lote finito admitido, com prova de idempotência pertinente.
- Owner/resolver: operador autorizado do ingresso CRM/Jornada.
- Inputs: `lib/agrelli/fingerprint/360/{ingest,postgres}.ts`, contrato de ingresso aplicado ao alvo, recibo F2.10 de ingresso/replay e proveniência compatíveis com o lote (ou prova autoritativa equivalente do caminho efetivo), `docs/agrelli/jornada-aquisicao/T12-T13-PROVA.md` e autorização específica do packet (fonte/tenant/chaves/quantidade/retenção). Em DEV, ingresso de fixture sintética nativa; relatório FP v1/360 não comprova escritor ou chegada.
- Produces: lote-admitido-readback
- Write paths: none
- Exclusions: lib/agrelli/fingerprint/360/ingest.ts, lib/agrelli/fingerprint/360/postgres.ts, supabase/baseline.sql
- Shared resources: jornada:sequencia-funcional, jornada:alvo
- Acceptance: comparar origem e IDs opacos das ocorrências com recibos, eventos, observações e vínculos pelas contagens saneadas previstas no packet. Reaproveitar prova de idempotência ainda válida; se o escopo autorizar prova focal de replay, conferir ausência de duplicação de fatos. Se houver incerteza, fazer readback do recibo, sem INSERT ou reenvio cego.
- Stop: grant ausente, destino/binding diverge, corpus fora da Camada 1 ou efeito incerto sem reconciliação.
- Resume: concessão exata e via canônica confirmadas; retomar só após disposição do recibo anterior.
Rule scenario: BR-J-OPERACAO => AC-J-O25
Rule readiness: blocked

## Task 1.26: J026 Comprovar catálogo na sessão alvo

- Depends on: 1.23
- Needs: 1.23 => config-cadastrada-readback
- Outcome: catálogo de sessão autenticada com a configuração exata e contraprova isolada.
- Owner/resolver: CRM/Jornada API e operador das duas sessões sintéticas autorizadas.
- Inputs: `app/api/v1/acquisition/journey/analytics/route.ts`, `lib/agrelli/journey/analytics/configuration-catalog.ts`, `tests/invariants/agrelli-journey-configuration-catalog.test.ts`, T06-C, mapa AS.5/AS.6 e recibo F2.10 do catálogo com contraprova de sessão/tenant (ou prova autoritativa equivalente do caminho efetivo). J049 não concedeu autoridade nem cadastrou.
- Produces: catalogo-sessao-verificado
- Write paths: none
- Exclusions: app/api/v1/acquisition/journey/analytics/route.ts, lib/agrelli/journey/analytics/configuration-catalog.ts
- Shared resources: jornada:sequencia-funcional, jornada:alvo, jornada:sessao
- Acceptance: após readback J023, comparar versão/labels na sessão dona e ausência do item em outro tenant autorizado. Reconciliar vazio e negação sem chamar `200/items=0` de acesso ao cadastro.
- Stop: último resultado foi 200 vazio; falta J023, sessão ou segunda identidade de teste.
- Resume: readback J023 confirmado e sessões/contraprova autorizadas no alvo.
Rule scenario: BR-J-OPERACAO => AC-J-O26
Rule readiness: blocked

## Task 1.27: J027 Comprovar uma execução pela API

- Depends on: 1.25, 1.26
- Needs: 1.25 => lote-admitido-readback
- Needs: 1.26 => catalogo-sessao-verificado
- Outcome: run e resultado autenticados reconciliados com um recorte e lote de referência.
- Owner/resolver: CRM/Jornada API e motor.
- Inputs: `app/api/v1/acquisition/journey/analytics/route.ts`, `lib/agrelli/journey/analytics/{run-store,contract}.ts`, T06-API, T08-INTEGRACAO, contrato de intervalos/cobertura e recibo F2.10 de execução e releitura de run no recorte compatível (ou prova autoritativa equivalente do caminho efetivo). `execute` grava estado técnico; requer autoridade para o efeito.
- Produces: run-api-reconciliado
- Write paths: none
- Exclusions: lib/agrelli/journey/analytics/run-store.ts, app/api/v1/acquisition/journey/analytics/route.ts
- Shared resources: jornada:sequencia-funcional, jornada:alvo, jornada:sessao
- Acceptance: comparar run/config/versão, numerador/denominador, qualidade e cobertura com valores esperados do lote, incluindo ausência não certificada; resposta de outra organização/consulta ou falta de capacidade não é run válido.
- Stop: API/env autenticados não autorizados, divergência de fatos, erro ou autorização que bloqueie o caso.
- Resume: confirmar escopo do efeito de gerar run e reconciliar defeito com o owner antes da repetição permitida.
Rule scenario: BR-J-OPERACAO => AC-J-O27
Rule readiness: ready

## Task 1.28: J028 Comprovar uma página de evidências pela API

- Depends on: 1.27
- Needs: 1.27 => run-api-reconciliado
- Outcome: seleção do mesmo run com página/cursor autorizados e total preservado.
- Owner/resolver: CRM/Jornada API e evidências.
- Inputs: J018, com J048 no antecedente; `lib/agrelli/journey/analytics/evidence-store.ts`, `app/api/v1/acquisition/journey/analytics/route.ts`, T06-EVIDENCIAS, `tests/invariants/agrelli-journey-evidence.test.ts` e recibo F2.10 de evidência/cursor vinculado ao run e ao escopo (ou prova autoritativa equivalente do caminho efetivo). A continuação pode persistir cursor; offset FP360 não a substitui.
- Produces: pagina-evidencia-verificada
- Write paths: none
- Exclusions: lib/agrelli/journey/analytics/evidence-store.ts, lib/agrelli/journey/analytics/cursor-store.test.ts
- Shared resources: jornada:sequencia-funcional, jornada:alvo, jornada:sessao
- Acceptance: conferir seleção/run, itens/testemunhas e total integral em página/continuação; cursor expirado, outro recorte ou autorização perdida não confirma leitura. Registrar em prova sintética autorizada, sem raw.
- Stop: nenhum run autorizado, cursor inválido ou divergência entre total/recorte.
- Resume: readback J027 e autorização/retenção compatíveis, não reutilizar cursor obsoleto.
Rule scenario: BR-J-OPERACAO => AC-J-O28
Rule readiness: ready

## Task 1.29: J029 Reconciliar cockpit com o run

- Depends on: 1.27
- Needs: 1.27 => run-api-reconciliado
- Outcome: cockpit do navegador com os mesmos números e qualidade da API no run alvo.
- Owner/resolver: CRM/Jornada experiência integrada.
- Inputs: `app/app/journey/_components/analytics/{AnalyticsCockpit,AnalyticsWorkspace}.tsx`, T08-APRESENTACAO e T08-INTEGRACAO-PAGINA; estado vazio J050 não é aceite do run.
- Produces: cockpit-run-reconciliado
- Write paths: none
- Exclusions: app/app/journey/_components/analytics/AnalyticsCockpit.tsx, lib/ui/analytic-journey.css
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: em navegador autorizado, comparar o ID/query do run com a API e contagens/qualidade visíveis, inclusive casos de zero e de campo indisponível/null.
- Stop: fixture/vitrine é a única superfície visível, não há run no alvo ou os números divergem.
- Resume: sessão alvo e resultado J027 reapresentados com integridade e prova pertinente.
Rule scenario: BR-J-SESSAO => AC-J-O29
Rule readiness: ready

## Task 1.30: J030 Reconciliar uma aresta do canvas

- Depends on: 1.29
- Needs: 1.29 => cockpit-run-reconciliado
- Outcome: aresta selecionada com contexto e referência do mesmo recorte observado.
- Owner/resolver: CRM/Jornada canvas e contexto.
- Inputs: `app/app/journey/_components/analytics/{AnalyticsCanvas,AnalyticsContextPanel}.tsx`, J054/J055 como regressões geométricas apenas.
- Produces: aresta-run-reconciliada
- Write paths: none
- Exclusions: app/app/journey/_components/analytics/AnalyticsCanvas.tsx, lib/ui/analytic-journey.css
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: selecionar aresta observada, comparar IDs/seleção e painel com J029; aresta de outro run, grafo esperado ou aresta manual não vira fato.
- Stop: ausência de aresta verificável ou contexto não correlacionado.
- Resume: recorte autorizado e comparável com a projeção de J029.
Rule scenario: BR-J-SESSAO => AC-J-O30
Rule readiness: ready

## Task 1.31: J031 Comprovar investigação de um episódio

- Depends on: 1.28, 1.30
- Needs: 1.28 => pagina-evidencia-verificada
- Needs: 1.30 => aresta-run-reconciliada
- Outcome: fluxo navegador da aresta ao episódio/fatos e retorno sem perder recorte.
- Owner/resolver: CRM/Jornada Investigação.
- Inputs: `app/app/journey/_components/analytics/{AnalyticsInvestigator,AnalyticsEpisodeFacts}.tsx`, `docs/agrelli/jornada-aquisicao/T08-INTEGRACAO-CONVERSA.md` e seleção do mesmo run.
- Produces: investigacao-episodio-verificada
- Write paths: none
- Exclusions: app/app/journey/_components/analytics/AnalyticsInvestigator.tsx, app/app/journey/_components/analytics/AnalyticsEpisodeFacts.tsx
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: abrir episódio e fatos minimizados, verificar testemunhas/cursores e preservar run/filtros no retorno; fato associado a outra seleção ou snapshot não deve aparecer como prova deste episódio.
- Stop: sem amostra autorizada com episódio/fato verificável ou sem caminho integrado.
- Resume: disponibilidade do mesmo run e testemunhas em J028/J030; eventuais reparos exigem escopo próprio.
Rule scenario: BR-J-SESSAO => AC-J-O31
Rule readiness: ready

## Task 1.32: J032 Conferir limpeza e resposta atrasada

- Depends on: 1.31
- Needs: 1.31 => investigacao-episodio-verificada
- Outcome: regressão integrada distingue edição de rascunho de limpeza/troca que invalida seleção.
- Owner/resolver: CRM/Jornada controller.
- Inputs: `app/app/journey/_components/analytics/{analytics-workspace.ts,analytics-workspace.test.ts,AnalyticsWorkspace.test.tsx}`, T08-INTEGRACAO e prova J051.
- Produces: recorte-invalida-selecao
- Write paths: none
- Exclusions: app/app/journey/_components/analytics/analytics-workspace.ts, app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: contrastar leitura do run aplicado durante edição com limpeza/troca/negação e uma resposta atrasada; assertiva é a seleção antiga não voltar e o rascunho não abortar a leitura legítima.
- Stop: não é possível provocar o atraso no recorte autorizado, ou o controller revela envelope vencido.
- Resume: instrumento controlado e candidato vinculados; se houver defeito, a correção recebe contrato próprio.
Rule scenario: BR-J-SESSAO => AC-J-O32
Rule readiness: ready

## Task 1.33: J033 Reconciliar as traduções da superfície atual

- Depends on: 1.32
- Needs: 1.32 => recorte-invalida-selecao
- Outcome: inventário dos textos realmente consumidos por locale/estado, lacunas explícitas e reconciliação sem mudança de semântica.
- Owner/resolver: CRM/Jornada i18n, com proprietário dos termos de métrica.
- Inputs: `app/app/journey/_components/analytics/labels.ts`, `lib/i18n/dicionario.ts`, T08-I18N, T08-APRESENTACAO, J052 e gate `tests/unit/i18n-espanhol-cobre-a-tela.test.ts`.
- Produces: idiomas-superficie-reconciliados
- Write paths: none
- Exclusions: lib/i18n/dicionario.ts, app/app/journey/_components/analytics/labels.ts
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: catalogar PT/ES nos estados acessíveis, com nomes de alcance/maturação, labels de indisponível e fallback; declarar estados M3 inacessíveis no candidato. Gate AST não prova fluxo ES no navegador.
- Stop: termo material ambíguo ou falha reproduzida que exija escrita não prevista.
- Resume: conferir fonte semântica; retirar decisão de alterar dicionário para contrato focal se necessária.
Rule scenario: BR-J-SESSAO => AC-J-O33
Rule readiness: ready

## Task 1.34: J034 Preparar uma chamada de IA autorizada

- Depends on: 1.27
- Needs: 1.27 => run-api-reconciliado
- Outcome: packet de leitura de run existente autorizado, com destino, perfil/modelo, versão, purpose, custo, minimização e garantia prévia de no máximo uma emissão real no turno inteiro.
- Owner/resolver: CRM/Jornada IA e operador autorizado do provider; proprietário do efeito decide seu limite.
- Inputs: `lib/agent-engine/agent/analytics-channel.ts`, `lib/agent-engine/agent/analytics-turn.ts`, `lib/agent-engine/agent/analytics-turn.test.ts` (caso “answers an unseen query using a new run”, duas emissões com `maxSteps:1`), `docs/agrelli/jornada-aquisicao/{T09-CANAL,T09-IA}.md`, fronteira de emissão T09 e recibo F2.10 da capacidade de conversa no alvo (ou prova autoritativa equivalente do caminho efetivo). Qualificação sintética de persistência não garante por si o limite de emissão real.
- Produces: packet-ia-leitura
- Write paths: none
- Exclusions: lib/agent-engine/agent/analytics-channel.ts, lib/agent-engine/edge/llm/credentials.ts
- Shared resources: jornada:sequencia-funcional, jornada:sessao, jornada:provider
- Acceptance: identificar o run existente autorizado, pergunta e referências conciliáveis com a API. Antes de qualquer prova live, demonstrar offline no caminho efetivo que uma tentativa de segunda emissão para o mesmo turno é bloqueada antes do transporte, inclusive em continuação após ferramenta, falha ou retry; conferir zero `analytics_execute`, criação de run, M3 e ferramentas de escrita. `maxRetries:0` limita retries e `maxSteps:1` limita passos de uma chamada; nenhum deles garante sozinho o orçamento do turno inteiro. Binding e credencial só por mecanismo aprovado, sem valores no packet.
- Fronteira de escrita: `Write paths: none` veda edição no repositório; não autoriza nem descreve ausência de efeitos em runtime. O packet deve comprovar cobertura explícita, no mandato próprio, da reserva pelo `issue`, da persistência do turno pelo `ask` e de seu recibo e readback. Nenhuma alteração de fatos ou do run existente, e nenhuma ferramenta mutante são admitidas. `analytics-channel.ts` distingue `issueTurn` de `ask`; `analytics-turn.ts:533–547` exige `append`, recibo consistente e readback do turno persistido para sucesso.
- Stop: não há caminho já disponível que garanta todos os limites, finalidade/provider/escopo indefinidos ou conteúdo proibido. Se o mandato não cobrir expressamente os efeitos conversacionais ou vedar toda escrita em runtime, o `ask` atual não qualifica e permanece bloqueado. Preparar não chama o provider nem autoriza mudar o produto.
- Resume: concessão específica já válida para os efeitos conversacionais, alvo/custo/conteúdo aprovados e garantia demonstrada para o caminho efetivo e o candidato de J035; o plano não concede essa autorização.
Rule scenario: BR-J-PROVA-IA => AC-J-O34
Rule readiness: blocked

## Task 1.35: J035 Comprovar uma pergunta livre de leitura

- Depends on: 1.34, 1.31
- Needs: 1.34 => packet-ia-leitura
- Needs: 1.31 => investigacao-episodio-verificada
- Outcome: pergunta fora dos botões, resposta de leitura verificável por run/evidências e ausência de efeito comercial.
- Owner/resolver: CRM/Jornada IA e operador da chamada autorizada.
- Inputs: `lib/agent-engine/agent/{analytics-turn,analytics-channel}.ts`, T09 CANAL/IA/APRESENTACAO, `docs/agrelli/jornada-aquisicao/T08-INTEGRACAO-CONVERSA.md`.
- Produces: turno-livre-verificado
- Write paths: none
- Exclusions: lib/agent-engine/agent/analytics-turn.ts, lib/agent-engine/agent/analytics-channel.ts
- Shared resources: jornada:sequencia-funcional, jornada:sessao, jornada:provider
- Acceptance: antes de qualquer prova live, confirmar no mesmo candidato a garantia de J034 para o turno inteiro; usar o run existente autorizado, sem `analytics_execute`, novo run, M3, ferramentas de escrita ou retries automáticos. Comparar a única emissão permitida, custo, números e referências com API e Investigação; negativa no guard antes do envio ou em contraste offline com transporte fechado. Conferir que tentativa de continuação não chega ao provider e que fatos não mudam.
- Fronteira de escrita: `Write paths: none` vale para o repositório. Não alterar fatos nem o run existente e não habilitar ferramenta mutante. Confirmar antes da prova que o mandato próprio cobre explicitamente, no runtime, a reserva do turno, sua persistência e o recibo conversacional com readback. A prova de sucesso do `ask` exige correlacionar a reserva, validar o recibo e confirmar o turno persistido; sem essa cobertura ou sob veto a qualquer escrita em runtime, `ask` não qualifica.
- Stop: garantia prévia ou cobertura dos efeitos conversacionais ausente, veto a qualquer escrita em runtime, emissão incerta, indisponibilidade, perda de autoridade ou divergência de números. Se a emissão for incerta, conciliar o recibo por leitura autorizada, sem retry live.
- Resume: readback autoritativo, candidato e escopo reconciliados; sem reemitir neste turno nem usar o readback como autorização para novo turno.
Rule scenario: BR-J-PROVA-IA => AC-J-O35
Rule readiness: blocked

## Task 1.36: J036 Comprovar recuperação de um turno

- Depends on: 1.35
- Needs: 1.35 => turno-livre-verificado
- Outcome: turno recuperado com run/citações originais e autorização atual, sem chamada repetida.
- Owner/resolver: CRM/Jornada histórico e sessão.
- Inputs: `lib/agent-engine/agent/analytics-conversation-store.ts`, `app/app/journey/_components/analytics/analytics-conversation.ts`, T09-PERSISTENCIA e T08-INTEGRACAO-CONVERSA; recibo F2.10 de recuperação da conversa (ou prova autoritativa equivalente do store efetivo no alvo; 0249 histórica fora de J021). Não repetir chamada para produzir recibo.
- Produces: turno-recuperado-verificado
- Write paths: none
- Exclusions: lib/agent-engine/agent/analytics-conversation-store.ts, supabase/migrations/20261002230000_0249_agrelli_analytics_conversations.sql
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: readback autorizado da emissão/turno e reabertura com mesmos IDs e referências, sem novo provider; histórico revogado/expirado não pode reaparecer, mesmo após alteração de filtro. Reparo de dados ou ambiente é outro mandato.
- Stop: não há recibo resgatável, store indisponível, recorte vencido ou acesso não correspondente.
- Resume: capacidade/readback confiáveis no alvo; eventual recuperação que modifique estado exige aprovação própria.
Rule scenario: BR-J-PROVA-IA => AC-J-O36
Rule readiness: ready

## Task 1.37: J037 Comprovar preview de pages_to_form

- Depends on: 1.29
- Needs: 1.29 => cockpit-run-reconciliado
- Outcome: preview candidato equivalente ao mesmo recorte do run, preservando ordenação/denominador e classificação.
- Owner/resolver: CRM/Jornada catálogo de perguntas.
- Inputs: `lib/agrelli/journey/analytics/standard-questions.ts`, `app/app/journey/_components/analytics/AnalyticsStandardQuestions.tsx`, T08-INTEGRACAO-PERGUNTAS e T10-PERGUNTAS.
- Produces: preview-candidato-verificado
- Write paths: none
- Exclusions: lib/agrelli/journey/analytics/standard-questions.ts, app/app/journey/_components/analytics/AnalyticsStandardQuestions.tsx
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: medir volume maduro e taxa sobre avaliáveis do mesmo run, mantendo DTO, nulos e ordem de desempate; catálogo/versão incompatível não cria preview nem promoção. Integrar pela sessão alvo; a prova sintética anterior continua apenas insumo.
- Stop: fonte do preview incompatível, escopo de execução de recorte ausente ou resultados divergentes.
- Resume: versão/recorte reconciliados e autorização corrente, sem declarar promoção na repetição.
Rule scenario: BR-J-PROVA-IA => AC-J-O37
Rule readiness: ready

## Task 1.38: J038 Dispor o gate de promoção determinística

- Depends on: 1.37
- Needs: 1.37 => preview-candidato-verificado
- Outcome: disposição por requisito da promoção, mantendo estado candidato quando o gate não é satisfeito.
- Owner/resolver: CRM/Jornada semântica; parte de custo/frescor remete à disposição J046, e nova política só pelo proprietário.
- Inputs: J046 já encerrado como diagnóstico; `docs/agrelli/jornada-aquisicao/{T10-PERGUNTAS,T07-PERFORMANCE}.md`, `lib/agrelli/journey/analytics/standard-questions-contract.ts`, prova J037.
- Produces: disposicao-promocao-candidata
- Write paths: none
- Exclusions: lib/agrelli/journey/analytics/standard-questions-contract.ts, docs/agrelli/jornada-aquisicao/default-questions.json
- Shared resources: jornada:sequencia-funcional
- Acceptance: explicitar semântica, cases, equivalência, isolamento, custo/frescor e versão; J046 não comprova escala/p95, então registrar sem promoção quando esse gate faltar. Nenhum D10/C3, alteração de catálogo ou agendamento.
- Stop: prova J037 ausente ou tentativa de transformar candidato em promovido sem decisão/gates.
- Resume: completar J037 e aplicar o critério documentado ao recorte; avaliação negativa pode encerrar a disposição, nunca o produto escalável.
Rule scenario: BR-J-PROVA-IA => AC-J-O38
Rule readiness: ready

## Task 1.39: J039 Conferir persistência humana de uma visão

- Depends on: none
- Needs: none
- Outcome: create/read real da definição pessoal com revisão e owner, sem ação do modelo.
- Owner/resolver: CRM/Jornada visões, com operador do alvo e owner Plataforma se faltar capacidade.
- Inputs: J017 como insumo histórico; `lib/agrelli/journey/saved-views/{store,contract}.ts`, `tests/invariants/agrelli-saved-views.test.ts`, T11-VISOES-SALVAS e recibo F2.10 da visão humana (ou prova autoritativa equivalente do store efetivo no alvo). 0250 antiga é referência e não grant. A ordem humana não libera esta raiz antes da sequência prevista.
- Produces: visao-humana-persistida
- Write paths: none
- Exclusions: lib/agrelli/journey/saved-views/store.ts, supabase/migrations/20261003000000_0250_agrelli_saved_views.sql
- Shared resources: jornada:sequencia-funcional, jornada:sessao, jornada:alvo
- Acceptance: preservar os 4/4 do wrapper como parcial, e comprovar separadamente uma definição salva e relida com a mesma versão/owner; ator não owner ou reautorização falha sem efeito. A autorização é para visão pessoal sintética delimitada, não grant de IA.
- Stop: arquitetura/escopo efetivo de visões ausente, schema insuficiente ou falta de operação humana autorizada.
- Resume: capacidade específica demonstrada no alvo e grant próprio; não presumir 0250 de J021.
Rule scenario: BR-J-PROVA-VISAO => AC-J-O39
Rule readiness: blocked

## Task 1.40: J040 Comprovar readback HTTP de uma visão

- Depends on: 1.39
- Needs: 1.39 => visao-humana-persistida
- Outcome: recibo HTTP de operação humana comparado com a versão persistida e recusa cross-tenant.
- Owner/resolver: CRM/Jornada API de visões.
- Inputs: J021 como referência histórica insuficiente para 0250; `app/api/v1/acquisition/journey/saved-views/route.ts`, `lib/agrelli/journey/saved-views/http-transport.ts`, T11-HTTP e T11-CLIENTE.
- Produces: visao-http-readback
- Write paths: none
- Exclusions: app/api/v1/acquisition/journey/saved-views/route.ts, lib/agrelli/journey/saved-views/http-transport.ts
- Shared resources: jornada:sequencia-funcional, jornada:sessao, jornada:alvo
- Acceptance: envelope/sessão e operação humana no escopo, readback de objeto/versão e vínculo da mesma autoridade, recusa de tenant alternativo de teste; reconcile qualquer perda de resposta pelo recibo, não por reenvio.
- Stop: capacidade humana J039 não provada, operação não autorizada ou recibo ausente/inconsistente.
- Resume: contrato/estado reconciliados no alvo, com concessão explícita para a operação restante.
Rule scenario: BR-J-PROVA-VISAO => AC-J-O40
Rule readiness: ready

## Task 1.41: J041 Comprovar abertura da visão no workspace

- Depends on: 1.40, 1.32
- Needs: 1.40 => visao-http-readback
- Needs: 1.32 => recorte-invalida-selecao
- Outcome: abrir no workspace a definição e revisão corretas, reconciliando configuração e resultado sem contaminar estado atual.
- Owner/resolver: CRM/Jornada workspace de visões.
- Inputs: `app/app/journey/_components/analytics/{analytics-saved-views.ts,AnalyticsSavedViews.tsx}`, T11-CLIENTE e T11-INTEGRACAO-UI.
- Produces: visao-workspace-verificada
- Write paths: none
- Exclusions: app/app/journey/_components/analytics/analytics-saved-views.ts, app/app/journey/_components/analytics/AnalyticsSavedViews.tsx
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: comparar ID/revisão/config carregada e definição executada com o readback J040; abrir uma revisão ou identidade incompatível deve falhar sem reusar um run negado. Nenhuma identidade deduzida da label.
- Stop: não há visão legítima no alvo, ou UI reusa estado incorreto/atrasado.
- Resume: fluxo de recorte J032 e identificação HTTP J040 comprovados para a visão escolhida.
Rule scenario: BR-J-PROVA-VISAO => AC-J-O41
Rule readiness: ready

## Task 1.42: J042 Reconciliar o wiring M3 atual

- Depends on: 1.36, 1.41
- Needs: 1.36 => turno-recuperado-verificado
- Needs: 1.41 => visao-workspace-verificada
- Outcome: caminho e lacunas identificados em seleção → claim → slot/tools → envelope → readback; nenhuma reimplementação presumida.
- Owner/resolver: CRM/Jornada M3 e canal, com Plataforma para capacidade efetiva.
- Inputs: `lib/agent-engine/agent/{analytics-m3-runtime,analytics-turn}.ts`, `lib/agrelli/journey/saved-views/m3-store.ts`, T09-CANAL/T09-PERSISTENCIA, T11-VISOES-SALVAS §Retomada sequencial; recibos de emissão/histórico e fronteira M3 de F2.10 (ou provas autoritativas equivalentes do caminho efetivo no alvo). 0249/0253 são referências históricas. Um resultado sintético não concede aplicação.
- Produces: wiring-m3-reconciliado
- Write paths: none
- Exclusions: lib/agent-engine/agent/analytics-m3-runtime.ts, lib/agrelli/journey/saved-views/m3-store.ts
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: localizar cada elo do caminho nos bytes candidatos e cruzar com J036/J041; registrar separação de `turnsV1`, replay/conflito e condição para readback. Wiring sucessor não é ausência de runtime; manifesto ausente não torna implementado o efeito.
- Stop: elo material não identificado, ou falta autorização para confirmação adicional necessária.
- Resume: delimitar lacuna com path e evidência, sem pressupor liberação para corrigir.
Rule scenario: BR-J-PROVA-VISAO => AC-J-O42
Rule readiness: ready

## Task 1.43: J043 Delimitar a fonte do manifesto canônico

- Depends on: 1.42
- Needs: 1.42 => wiring-m3-reconciliado
- Outcome: disposição verificável da fonte atual e contrato do emissor necessário; não entrega emissor nem grant.
- Owner/resolver: owner da autoridade M3 no CRM/Jornada; proprietário decide eventual emissor/promoção, separadamente.
- Inputs: `lib/agrelli/journey/saved-views/{registry,authority,m3-store}.ts`, `lib/agent-engine/agent/analytics-m3-runtime.ts`, T11-VISOES-SALVAS §Retomada sequencial.
- Produces: disposicao-fonte-manifesto
- Write paths: none
- Exclusions: lib/agrelli/journey/saved-views/registry.ts, lib/agrelli/journey/saved-views/authority.ts, supabase/migrations/20261003040000_0254_agrelli_saved_view_changes.sql
- Shared resources: jornada:sequencia-funcional
- Acceptance: traçar factory confiável ao `resolveSavedViewApplicationManifest`, que atualmente retorna `null`; listar identidade, binding, revisão, grant/capacidade, readback e owner da decisão. Se continuar nulo, isso fecha disposição negativa, não desbloqueia efeito. Não escrever produto.
- Stop: distinguir fonte sintética de canônica é impossível sem clarificar owner, ou pedem mudança de permissão/arquivo fora da fronteira.
- Resume: consultar contrato/owner do emissor, sem criar o emissor como tarefa embutida. Pendente de autoridade para qualquer efeito.
Rule scenario: BR-J-PROVA-VISAO => AC-J-O43
Rule readiness: ready

## Task 1.44: J044 Comprovar uma alteração M3 autorizada

- Depends on: 1.43
- Needs: 1.43 => disposicao-fonte-manifesto
- Outcome: uma alteração M3 efetivamente autorizada, atômica e recuperável por recibo, com negativas de conflito/revogação.
- Owner/resolver: operador M3 autorizado e proprietário da visão/concessão; emissor canônico depende de decisão e mudança próprias.
- Inputs: `lib/agrelli/journey/saved-views/{m3-store,application-contract}.ts`, T11 e `tests/invariants/agrelli-saved-view-changes.test.ts`; recibo F2.10 ou prova autoritativa equivalente da capacidade de alteração no alvo (0254 histórica fora de J021), mais manifesto autoritativo e grant vigente exato. Disposição J043 sem emissor e recibo de fixture com emissor sintético não satisfazem o insumo de autoridade.
- Produces: alteracao-m3-readback
- Write paths: none
- Exclusions: lib/agrelli/journey/saved-views/m3-store.ts, lib/agrelli/journey/saved-views/registry.ts
- Shared resources: jornada:sequencia-funcional, jornada:sessao, jornada:alvo
- Acceptance: operação delimitada e autorizada com CAS, versão anterior/posterior, vínculo e receipt; comparar caso de conflito ou revogação sem efeito e sem nova aplicação no retry. Harness com fonte sintética não é readback de autoridade real.
- Stop: manifesto nulo, capacidade/grant ausentes, versão diverge ou readback incerto; nenhum efeito para simular sucesso.
- Resume: contrato aplicado sob autorização própria, manifesto e grant revalidados e escopo da operação expressamente concedido.
Rule scenario: BR-J-PROVA-VISAO => AC-J-O44
Rule readiness: blocked

## Task 1.45: J045 Comprovar apresentação de um artefato M3

- Depends on: 1.44
- Needs: 1.44 => alteracao-m3-readback
- Outcome: artefato e histórico committed reconciliados na sessão alvo sem reaplicar alteração.
- Owner/resolver: CRM/Jornada UI M3 e operador da sessão.
- Inputs: `app/app/journey/_components/analytics/{AnalyticsM3Artifacts,AnalyticsConversation}.tsx`, T11-INTEGRACAO-UI e T11-VISOES-SALVAS §Retomada sequencial.
- Produces: artefato-m3-apresentado
- Write paths: none
- Exclusions: app/app/journey/_components/analytics/AnalyticsM3Artifacts.tsx, app/app/journey/_components/analytics/AnalyticsConversation.tsx
- Shared resources: jornada:sequencia-funcional, jornada:sessao
- Acceptance: distinguir proposta, indisponibilidade/no_change e alteração confirmada conforme o envelope real; ler histórico owner-only por ação explícita e comparar receipt/seleção, sem expor pending ou reaplicar em retry.
- Stop: efeito J044 não verificado, envelope não correlacionável ou sessão sem acesso atual.
- Resume: recibo autorizado e readback de owner/revisão/turno/seleção disponíveis.
Rule scenario: BR-J-PROVA-VISAO => AC-J-O45
Rule readiness: ready

## Task 1.47: J047 Reconciliar a entrega com o que o usuário vê

- Depends on: 1.31, 1.33, 1.36, 1.38, 1.41, 1.45
- Needs: 1.31 => investigacao-episodio-verificada
- Needs: 1.33 => idiomas-superficie-reconciliados
- Needs: 1.36 => turno-recuperado-verificado
- Needs: 1.38 => disposicao-promocao-candidata
- Needs: 1.41 => visao-workspace-verificada
- Needs: 1.45 => artefato-m3-apresentado
- Outcome: ledger único por capacidade, candidato, sessão/tenant e classe de prova para M1–M3, com estado residual explícito.
- Owner/resolver: CRM/Jornada, com revisão independente pela Lead após fechamento das escritas.
- Inputs: `docs/agrelli/jornada-aquisicao/{PRD,RECUPERACAO-2026-10-03,T12-T13-PROVA}.md`; síntese de provas e evidências de aceite/limites; item antigo 40 é histórico documental.
- Produces: ledger-jornada-integrado
- Write paths: none
- Exclusions: docs/agrelli/jornada-aquisicao/TASKS.md, docs/testing/user-journey-map.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md
- Shared resources: jornada:sequencia-funcional
- Acceptance: produzir uma linha por fonte, motor, API, UI, conversa, preview e efeito/visão M3 com alcance e contraprova rastreáveis. Se só houver fixture/modelo fechado ou uma capacidade reprovada, declarar o marco correspondente aberto; não incorporar Typeform ou base pós-form para “completar”.
- Stop: falta um output exigido, prova deriva de candidato diferente ou existe lacuna material na revisão.
- Resume: somente após readbacks e revisão das fronteiras restantes; aprovação da prova parcial não autoriza promoção, recuperação, implantação ou publicação.
Rule scenario: BR-J-FECHAMENTO => AC-J-O47
Rule readiness: ready
