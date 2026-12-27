# Plano residual da Identidade Analítica

Bridge task contract: 1
Bridge rule contract: 1

**Goal:** obter disposição verificável de cada pendência do domínio Visual, com limite de efeitos e proveniência expostos.

**Architecture:** a reconstrução irmã guarda comportamento da base; esta mudança integra resultados residuais. Os IDs referem-se a `tasks.md`. Os papéis abaixo são donos propostos para a aplicação, não agentes despachados. Resultados de tarefa são recibos sanitizados, não duplicam o tracker; declarações de prova em arquivos da mudança devem ser conferidas pelo revisor com as fontes/candidato e vinculadas em `evidence.json` quando houver execução real.

**Skill mapping and observed invocation:** `brainstorming`, `openspec-ff-change`, `project-documentation` e `writing-plans`, invocadas nativamente durante a preparação; bundle `superpowers-bridge` v2.0.0 no caminho resolvido `/home/usuario-local/.local/share/openspec/schemas/superpowers-bridge`. O manifesto é uma fotografia de planejamento; revalidar escopo, fontes e tarefa antes de `preflight`, incluindo todas as alterações de implementação eventualmente autorizadas.

**Limites transversais:** nenhuma prova funcional, efeito, autorização de escrita fora dos dois pacotes ou RED/GREEN executado neste turno. A aplicação exige autorização de fase, ambiente e operação; toda tarefa sensível deve provar os dois cenários do delta no candidato pertinente, com controle negativo e positivo, ou continuar aberta. Fazer TDD se trabalho funcional vier a ser autorizado em tarefa própria; usar controle documental comprovado para inventário, fronteiras ou recibos. Comparar casos equivalentes sem suprimir asserções. Revisão independente, `verify.md`, `evidence.json`, guard `verify`, retrospectiva e nova verificação pertencem ao futuro fechamento. Não fabricar uma passagem do guard.

## Task 1.1: Admissibilidade do harness

- Depends on: none
- Needs: none
Rule scenario: BR-IA-HARNESS => AC-IA-HARNESS-DELIMITADO
Rule scenario: BR-IA-HARNESS => AC-IA-HARNESS-INDETERMINADO
Rule readiness: ready
- Outcome: Registro de admissibilidade por faixa: inspeção estática da lista literal e seus imports, setup, destino e efeitos esperados, configuração a usar e condições que impedem a execução. O produto desta tarefa é documental.
- Owner/resolver: Responsável técnico pelo harness Visual; proprietário aprova qualquer execução com ambiente/efeitos.
- Inputs: SDD-10, HANDOFF-fidelidade-visual §9, vitest.config.ts, tests/setup/vitest.setup.ts, configs analytic-inbox/external/review/fidelity e playwright.config.ts. Ler só definições, não configurações com valores de ambiente.
- Produces: harness-delimitado
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/harness.md
- Exclusions: vitest.config.ts, tests/setup/vitest.setup.ts, playwright.config.ts
- Shared resources: none
- Acceptance: Para cada comando proposto, localizar lista de arquivos, imports de setup, identidade esperada do alvo e ausência ou isolamento dos efeitos. Controle: configuração ampla ou import seed deve reprovar a admissão; runner fechado com alvos comprováveis deixa uma proposta verificável, não permissão. Comparar as duas entradas em leitura estática sem executar descoberta.
- Stop: Setup transitivo, egress, dados ou identidade do ambiente ambíguos; classificar como não admitido.
- Resume: Lead delimita configuração/efeitos em fonte revisada; para rodar, recebe autorização apropriada no alvo independente ou com disposição do incidente.

**Checkpoint V1.1 · 2026-12-15.** Entrega do executor único à Lead, no checkout `feat/agrelli-persistencia`, base `b1de2084e21543a96a458cdefae30a4cbb7846ca`; mandato delegado exclusivamente documental. [Recibo `harness-delimitado`](evidence/harness.md), SHA-256 `acd6fb816ee8c3ef3ea54cad8a90fbb2e9512458eeeae16569779e1237cff15c`, vinculado por este plano ao candidato. [Manifesto](candidate-manifest.json) atualizado somente com insumos da leitura; preflight anterior ao recibo `a8112d301dc050b30449245c47859fa277db2d964956824d1dd0ffcecf5b9e6f`. Contrastes estáticos para os dois AC; nenhum resultado de teste funcional. Escrita do executor liberada na entrega. A Lead solicita parecer independente sobre os mesmos bytes antes do aceite de 1.1; 2.1 e 2.2 mantêm seus bloqueios próprios.

**Checkpoint V1.1, correção 1/5 · 2026-12-15.** Parecer ADJUST sobre `84f42c38ec5b50a09e1a6f18dbeb1db375411bbc66b56ffb26359c4674fdd55d`: recusa `INDETERMINADO` aceita; bootstrap de `DELIMITADO` precisava rastrear PostCSS antes do filtro. O [recibo sucessor](evidence/harness.md), SHA-256 `b29739051601bcfbeca582e4869eb839eb6afb3aa2419a848b71f49d2bb82c44`, substitui o recibo anterior no mesmo caminho. Em fonte: comando original recusado; config nativa com PostCSS inline vazio delimita a proposta; retirar o inline ou trocar para `runner` reabre a busca, mesmo com o mesmo spec. Manifesto do projeto preservado; hashes adicionais da ferramenta no recibo. Escrita liberada para nova revisão independente. Nenhuma execução admitida neste mandato ou sucessor de 1.1 liberado.

**Checkpoint V1.1, correção 2/5 · 2026-12-15.** Parecer ADJUST sobre `6a16f67a0df0c4b0134f2f36305c57e19ee59edc73ae4674fe1479c9b0b555ab`: rastrear `forwardConsole` e a avaliação de `is-wsl` antes do filtro. O [recibo sucessor](evidence/harness.md), SHA-256 `158833f7974f6ca8e8ccd43eff03b6c546fabc2b6cfbb2c34044f4b5aeedc1dd`, registra o contraste `false` versus omissão, mantém os dois controles PostCSS e delimita a tentativa de leitura de `/proc/version` à visão isolada de SO. Manifesto preservado; nenhuma execução ou sondagem do host. Escrita liberada para nova revisão independente; 1.1 e sucessores permanecem sem aceite/liberação.

**Aceite documental V1.1 · 2026-12-15.** A Lead aceitou somente `harness-delimitado` depois do parecer independente `ses_d87955a4dffekK4bnRFOZoNXxU` (R2: PASS de conformidade e qualidade em `AC-IA-HARNESS-DELIMITADO` e `AC-IA-HARNESS-INDETERMINADO`, de `BR-IA-HARNESS`). Conservar a sequência de pareceres: `ses_d87afccb2ffeGeLwEVXEG1bmH5` (inicial: ADJUST) → `ses_d879e964dffet6g6qhdTKszu20` (R1: ADJUST) → R2 (PASS). O parecer vale para o candidato revisado e reconfirmado `ff08aafd90552774da8406fa33b7d979e702c71ec6bf30c46856a1f87b574bc7`, associado ao [recibo](evidence/harness.md) SHA-256 `158833f7974f6ca8e8ccd43eff03b6c546fabc2b6cfbb2c34044f4b5aeedc1dd`. O registro posterior de aceite muda apenas os bytes de controle em `plan.md` e `tasks.md`. Nenhum runner, apuração do incidente ou execução de tarefas dependentes foi autorizado por este aceite.

## Task 1.2: Incidente de validação

- Depends on: none
- Needs: none
Rule scenario: BR-IA-OP-INCIDENTE => AC-IA-OP-INCIDENTE-DISPOSICAO
Rule scenario: BR-IA-OP-INCIDENTE => AC-IA-OP-INCIDENTE-ABERTO
Rule readiness: blocked
- Outcome: Único recibo de disposição do incidente, com proveniência, escopo confirmado e incertezas; nenhum banco ou remediação sob o mandato atual.
- Owner/resolver: Coordenador operacional do incidente; o proprietário autoriza apuração e eventual remediação separadamente. Jornada/T13 consome só a disposição.
- Inputs: TASKS visual registro 13, HANDOFF-fidelidade-visual §9 e referência no TASKS Jornada. Artefato bruto externo indisponível no CRM. Alvo/alcance e autorização indisponíveis neste mandato.
- Produces: incidente-disposto
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/incidente.md
- Exclusions: docs/agrelli/identidade-analitica/TASKS.md, docs/agrelli/jornada-aquisicao/TASKS.md, supabase/baseline.sql
- Shared resources: visual-operacao
- Acceptance: Comparar com e sem recibo vinculado a destino/autoridade. Sem recibo não aceitar correção ou reversão, mesmo com testes verdes. Com apuração autorizada e evidência sanitizada, identificar efeito confirmado, limite do observado e decisão do proprietário, sem duplicar o incidente em outra fila.
- Stop: Alvo indeterminado, acesso a dado não autorizado ou tentativa de reproduzir efeitos para confirmar o passado.
- Resume: Receber mandato específico do proprietário, alvo exato e fonte primária sanitizável; eventual remediação precisa de grant distinto.

## Task 2.1: Prova funcional Inbox

- Depends on: 1.1
- Needs: 1.1 => harness-delimitado
Rule scenario: BR-IA-PROVA-INBOX => AC-IA-PROVA-INBOX-E2E
Rule scenario: BR-IA-PROVA-INBOX => AC-IA-PROVA-INBOX-INSUFICIENTE
Rule readiness: blocked
- Outcome: Relatório de F5.4 com pares permitido/negado em browser e verificação de efeitos exclusivamente no transporte sintético autorizado.
- Owner/resolver: QA do Inbox; owner de Atendimento resolve divergir do contrato; proprietário autoriza ambiente/efeitos. Nenhum trabalho de implementação ou correção de produto está reservado.
- Inputs: matriz identidade-analitica-piloto.md; SDD-08/10; casos de inbox-scope, inbox-abas-espelham-o-comando, inbox-responder-citando, inbox-tempo-real; recorte AS.9 e missão 24fd8667; ambiente isolado com duas pertenças e transporte controlado, a confirmar.
- Produces: piloto-inbox-verificado
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/inbox.md
- Exclusions: components/inbox/InboxLayout.tsx, components/inbox/Composer.tsx, supabase/baseline.sql
- Shared resources: visual-browser, visual-harness
- Acceptance: Em perfil de teste isolado, confrontar caso sintético permitido com caso não autorizado e registrar navegação, realtime, efeitos observáveis no receiver controlado e ausência no caso bloqueado. Precisar o caso que a suíte existente não cobre; HTML/fixture sem transporte é controle insuficiente, não verde geral. Se surgir regressão, evidenciar a divergência e devolver ao owner para mudança autorizada; depois repetir sobre o candidato revisto.
- Stop: Ator real, risco de envio/seed, destino possivelmente atingido sem disposição 1.2, ou evidência de E2E incompatível com o runtime alvo.
- Resume: Ambiente e transporte isolados, ator sintético e escopo autorizados; se atingir o destino do incidente, obter 1.2 antes. Não criar dependência de banco legado por conveniência.

## Task 2.2: Matriz visual residual

- Depends on: 1.1
- Needs: 1.1 => harness-delimitado
Rule scenario: BR-IA-PROVA-MATRIZ => AC-IA-PROVA-MATRIZ-OBSERVAVEL
Rule scenario: BR-IA-PROVA-MATRIZ => AC-IA-PROVA-MATRIZ-LIMITE
Rule readiness: blocked
- Outcome: Relatório dos casos de apresentação ainda não provados, separado das amostras previamente aceitas e sem atribuir diagnóstico de CSS não reproduzido.
- Owner/resolver: QA visual e acessibilidade; owner marca/tema resolve diagnóstico; proprietário autoriza browser/perfil/alcance adicionais.
- Inputs: DESIGN §§3–9; SDD-10; matriz da missão nos registros disponíveis; HANDOFF-diagnostico-tokens-2026-10-03; tests/unit/analytic-external.vitest.config.mts; tests/unit/analytic-review.vitest.config.mts; components/ui/sonner.test.tsx; identidade de viewport/fixture a confirmar.
- Produces: matriz-residual-verificada
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/matriz.md
- Exclusions: DESIGN.md, app/layout.tsx, lib/branding/css.ts, components/ui/sonner.tsx
- Shared resources: visual-browser, visual-harness
- Acceptance: Nomear cenários realmente residuais antes de rodar: action+cancel longo e foco/overflow; coarse ou movimento reduzido; reaplicar critério 200% só no mandato novo que o exija; exigir browser autorizado para wizard/plataforma ao reivindicar essas superfícies. Se aviso de marca motivar ensaio, reproduzir seletor vencedor e valores computados em dois temas num consumidor e num portal, usando legado como contraste. Separar estático, viewport real, geometria de recipiente e browser autenticado.
- Stop: Ausência de autorização/fixture, ou hipótese não observada que exigiria alterar política visual para prosseguir.
- Resume: Delimitar e autorizar o alvo; se houver defeito confirmado, registrar no owner e reaplicar apenas a matriz afetada após candidato autorizado, sem contornar a dispensa histórica de 200%.

## Task 2.3: Aceite da ligação visual da Jornada

- Depends on: none
- Needs: none
Rule scenario: BR-IA-PROVA-SEAM => AC-IA-PROVA-SEAM-RECEBIDO
Rule scenario: BR-IA-PROVA-SEAM => AC-IA-PROVA-SEAM-VAZIO
Rule readiness: ready
- Outcome: Disposição documental daquilo que pode ser afirmado sobre o frontend da Jornada, com vínculo ao recibo do domínio quando ele existir.
- Owner/resolver: Responsável Visual pela apresentação; Jornada decide e prova catálogo, run, isolamento e backend. Não reexecutar J049–J055 nem declarar aceite de J023/J026.
- Inputs: TASKS Jornada, J049–J055 e J023/J026, contrato analítico, readback de 200/items0 e mapa de jornadas. Evidência alimentada, se disponível, só via referência legítima do owner.
- Produces: jornada-visual-disposta
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/jornada.md
- Exclusions: docs/agrelli/jornada-aquisicao/TASKS.md, app/app/journey/page.tsx, tests/e2e/analytic-journey-local-origin.mjs
- Shared resources: none
- Acceptance: O mesmo checklist deve rejeitar um suposto recibo de run apoiado só em fixture/200 vazio e aceitar a afirmação de frontend no estado vazio, se vinculada ao readback. Com recibo válido, identificar catálogo e vínculo recorte/canvas/investigação sem expor dados. A tarefa pode concluir o limite por escrito; a prova alimentada segue com Jornada.
- Stop: Se a análise exigir consulta direta ao backend, grant, dado ou mutação para ampliar a alegação.
- Resume: Receber recibo sanitizado do owner e comparar origem, candidato e alcance; se faltante, manter a afirmação restrita ao estado coberto.

**Checkpoint V2.3 · 2026-12-15.** Mandato delegado exclusivamente documental, checkout `feat/agrelli-persistencia`, base/HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`; reserva sem recurso de P1.04. [Parecer `jornada-visual-disposta`](evidence/jornada.md), SHA-256 `60d001a17ced2cab820866b73f8929d8c1d0319c20ca0b8074fe9ea4e96a7491`. `VAZIO`: readbacks históricos AS.5/AS.6 sustentam somente a composição vazia; recusa do guard, recusa de origem e fixture têm alcances distintos. `RECEBIDO`: preenchimento real legado não comparável; recibo comparável não localizado. O par nominal/recusado sintético aplica a mesma régua ao catálogo, candidato, recorte, run, seleção e alcance visual, sem alegação de execução de Jornada. Controle documental em memória: 27 asserções; 45 links do parecer resolvidos, incluindo fragmentos. `openspec-apply-change`, `project-documentation`, `agrelli-jornada-aquisicao`, `executing-plans` e `verification-before-completion` invocadas nativamente. [Manifesto](candidate-manifest.json) ampliado apenas com insumos de 2.3: digest anterior `8965220bc9a5a8a9f8854ff106dbfc1e3b24bcf85ab86a61fd27ae37f10cecc1`; preflight dos insumos ampliados antes de redigir o parecer `7abfa62af1f702e9c3f63b592d976257b16cd6d3256aa61e7fe4828c32f7bb6f`. Escrita do executor liberada na entrega; tarefa aberta até parecer independente e aceite da Lead. A ampliação operacional depende de recibo sanitizado do owner CRM/Jornada; 3.2 ainda depende de seus outros insumos e gates.

**Aceite documental V2.3 · 2026-12-15.** A Lead aceitou exclusivamente `jornada-visual-disposta` após o parecer independente `ses_d87880ec7ffePVbXym70axU6dw` (PASS de conformidade e qualidade para `AC-IA-PROVA-SEAM-RECEBIDO` e `AC-IA-PROVA-SEAM-VAZIO`, de `BR-IA-PROVA-SEAM`, e para a coerência da entrega documental integrada). O parecer vale para o candidato revisado e reconfirmado `2b0d88571f3b86c9320152c9f1fcd60d5ebe616255a870d3f85d10f51afe230c` e o [recibo](evidence/jornada.md) SHA-256 `60d001a17ced2cab820866b73f8929d8c1d0319c20ca0b8074fe9ea4e96a7491`. A disposição admite a apresentação vazia histórica e qualifica a fixture no seu alcance; não há recibo comparável de integração alimentada. O registro posterior de aceite altera somente os bytes de controle em `plan.md` e `tasks.md`. `3.2` pode consumir esta disposição no alcance aceito; continua bloqueada por `2.1`, `2.2`, `3.1` e seus próprios gates. Este aceite não libera J023/J026, outras tarefas da Jornada nem operação de qualquer natureza.

## Task 3.1: Disposição do legado

- Depends on: none
- Needs: none
Rule scenario: BR-IA-OP-LEGADO => AC-IA-OP-LEGADO-PRESERVAR
Rule scenario: BR-IA-OP-LEGADO => AC-IA-OP-LEGADO-DECISAO
Rule readiness: blocked
- Outcome: Censo verificável e decisão registrada de conservar o legado como rollback ou patrocinar mudança futura de retirada.
- Owner/resolver: Owner do shell e configuração; somente o proprietário decide disposição com efeito sobre rollback.
- Inputs: SDD-01/12, lib/env.ts, lib/ui/visual-mode.ts, AppShell, docs/design-system/README.md, registro de rollback dev e callers do modo legado. Decisão de retirada ainda ausente.
- Produces: legado-disposto
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/legado.md
- Exclusions: lib/env.ts, lib/ui/visual-mode.ts, app/app/_components/AppShell.tsx, app/globals.css
- Shared resources: none
- Acceptance: Confirmar consumidores e uso de rollback; testar leitura contrastiva com/sem consumidor, mostrando que um redirect ou censo favorável não é autorização de retirada. Anotar decisão e dependentes. Um resultado de preservação expressa resolve a disposição sem edição de produto.
- Stop: Confundir remoção de consumidor real com arquivo histórico ou faltar decisão para deixar de oferecer rollback.
- Resume: Apresentar censo e escolha ao proprietário. Se for remoção, abrir proposta própria mediante autorização, preservando a linha histórica F7.2.

## Task 3.2: Gate integrado F7.3

- Depends on: 2.1, 2.2, 2.3, 3.1
- Needs: 2.1 => piloto-inbox-verificado
- Needs: 2.2 => matriz-residual-verificada
- Needs: 2.3 => jornada-visual-disposta
- Needs: 3.1 => legado-disposto
Rule scenario: BR-IA-PROVA-INTEGRAL => AC-IA-PROVA-INTEGRAL-CANDIDATO
Rule scenario: BR-IA-PROVA-INTEGRAL => AC-IA-PROVA-INTEGRAL-PARCIAL
Rule readiness: blocked
- Outcome: Recibo dos checks integrados, revisão do candidato e disposição do alinhamento por consumidor; gate geral, instalação e texto conciliado têm veredictos separados.
- Owner/resolver: Lead coordena QA Visual e revisão independente; frente A é a única dona das orientações vigentes em docs/índices e entrega readback. Proprietário autoriza eventual teste global/operacional.
- Inputs: VALIDACAO.md/json, package.json, outputs dos predecessores, configuração/harness e candidato congelado; readback de A para os fragmentos `.changes/agrelli-piloto-analitico.md` e `.changes/agx-media-marca.md`, `docs/SETUP.md`, `docs/DEPLOY-CHECKLIST.md`, `docs/runbooks/agrelli-develop.md`, `docs/agrelli/vitrine-visual-publica.md` e entradas de arquitetura listadas no design. Para a projeção: `scripts/cortar-release.ts` comprova a coleta de todos os `.md` ordenados, `lib/release/fragmento.ts` faz o parse e `lib/release/montar-secao.ts` monta a seção sem substituir uma nota por outra. Estas fontes são insumos, não caminhos de edição desta tarefa.
- Limite dos insumos: `jornada-visual-disposta` conserva o aceite documental de vazio histórico; F7.3 pode consumi-lo nesse alcance sem esperar run nem repetir V09/V10. Só descrever integração alimentada se o owner Jornada fornecer a referência sanitizada dos readbacks J023/J026–J031 e a ligação de navegador comparável no mesmo alvo/candidato/recorte. O analítico não repete o ingresso nem se torna pré-requisito da operação J. Para 03A, os dois fragmentos lidos já convergem com DESIGN §12; permanece necessária a concordância pelo conjunto completo do candidato e pelos consumidores documentais. O manifesto da vitrine tem 99 entradas; V08 verificou 97/97 em outro recorte. Indicar se uma nova prova é só inventário, apresentação com fixture ou fluxo hidratado e autorizado, sem transferir achados de um para outro.
- Produces: gate-integrado-verificado
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/gate-integrado.md
- Exclusions: DESIGN.md, openspec/config.yaml, .changes/agrelli-piloto-analitico.md, .changes/agx-media-marca.md, docs/SETUP.md, docs/DEPLOY-CHECKLIST.md, docs/runbooks/agrelli-develop.md, docs/agrelli/vitrine-visual-publica.md, docs/index.md, docs/design-system/README.md, ARCHITECTURE.md, docs/agrelli/identidade-analitica/SDD.md, docs/testing/user-journey-map.md, docs/architecture/interface-por-vinculo.architecture.json, docs/agrelli/identidade-analitica/VALIDACAO.json
- Shared resources: visual-browser, visual-harness, visual-documentacao
- Acceptance: Testar leitura por DESIGN e por consumidor/arquitetura. **Antes de congelar o candidato de 3.2**, enumerar os `.md` pelo mesmo critério não recursivo de `arquivosDeFragmento` e prefixar `.changes/`. Exigir igualdade exata de caminhos, sem duplicatas, entre o conjunto enumerado e as entradas de fragmentos de `candidate-manifest.json`, todas com `state: present`. Registrar a lista no recibo e reconferir a igualdade ao encerrar a projeção; contagem igual ou `preflight` verde não substitui essa comparação. Contraprovas de conjunto: acrescentar somente em memória um terceiro fragmento de marca conflitante, mantendo os existentes, e em outro caso retirar um caminho enumerado; rejeitar ambos antes da montagem, identificando respectivamente caminho novo sem vínculo e entrada órfã do manifesto. Com igualdade confirmada, passar todos os arquivos na ordem do coletor por `parseFragmento` e projetar a seção em memória por `montarSecao`, com data/versão fixas, sem executar `scripts/cortar-release.ts`, escrever changelog, cortar tag ou publicar. 03A deve aparecer como padrão vigente e qualquer 08A deve estar inequivocamente histórica; a contraprova de conteúdo reinsere em memória a alegação original de 08A vigente no mesmo conjunto de caminhos e exige rejeição mesmo com a nota 03A. Conferir também que instruções/checklist distinguem reversão dev de instalação e vitrine distingue 95/97/99 e aprovação dos exploded. Vincular typecheck, lint, build, `gov:verify` e browser/E2E pertinentes ao candidato e mandato; projeção coerente ou suite focal verde não fecha F7.3 se faltar prova geral.
- Stop: Caminho de fragmento acrescentado, removido, em duplicidade ou com estado divergente impede congelar, projetar ou reaproveitar a prova. Também interromper por falta de grant, ambiente qualificado, prova necessária, disposição de A, revisão independente ou outra deriva material.
- Resume: Com readback de A, reconciliar diferenças de conjunto com o dono autorizado, atualizar o manifesto, repetir igualdade, novo `preflight` e novo congelamento antes de remontar e revisar a seção. Se houver outra deriva, reexecutar as provas afetadas. Produção ainda exige 3.3.

## Task 3.3: Decisão ou recibo da instalação

- Depends on: 3.2
- Needs: 3.2 => gate-integrado-verificado
Rule scenario: BR-IA-OP-INSTALACAO => AC-IA-OP-INSTALACAO-ALVO
Rule scenario: BR-IA-OP-INSTALACAO => AC-IA-OP-INSTALACAO-SEM-GRANT
Rule readiness: blocked
- Outcome: Registro de decisão expressa de não operar ou de aceite operacional com alvo exato e readback. Só um futuro mandato específico pode autorizar executar a segunda alternativa.
- Owner/resolver: Proprietário decide instalação; operador autorizado identifica alvo, processo, versão e retorno.
- Inputs: decisão humana vinculada a ambiente e efeito, runbook de develop como fronteira de origem e instruções do alvo. Se o alvo for atingido ou indeterminado, exigir `incidente-disposto` de 1.2 antes de operar; essa condição não se aplica a uma decisão de não operar ou a destino comprovadamente independente.
- Produces: instalacao-disposta
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/instalacao.md
- Exclusions: package.json, docs/runbooks/agrelli-develop.md, supabase/baseline.sql
- Shared resources: visual-operacao
- Acceptance: Comparar decisão/grant com alvo efetivo; ausência ou divergência registra bloqueio, não um deploy bem-sucedido. Se autorizado, exigir URL/processo/versão e readback coerentes; se não for desejada, conservar disposição expressa de operação não realizada. Esta tarefa não contém procedimento de execução fora do relato.
- Stop: Falta de autoridade específica, alcance incidente não conciliado, tentativa de aproveitar build ou prova dev para presumir produção.
- Resume: Confirmar o gate integrado, o vínculo com o destino e, quando pertinente, a disposição de 1.2. Receber decisão expressa; separar decisão negativa de recibo de operação. A Lead pode registrar ausência de autorização no plano sem disparar esta tarefa.

## Task 3.4: Resíduos da rodada

- Depends on: 3.3
- Needs: 3.3 => instalacao-disposta
Rule scenario: BR-IA-OP-RESIDUOS => AC-IA-OP-RESIDUOS-EXCLUSIVO
Rule scenario: BR-IA-OP-RESIDUOS => AC-IA-OP-RESIDUOS-PRESERVAR
Rule readiness: blocked
- Outcome: Inventário único da rodada com preservação de evidências, dispensa histórica intacta e disposição comprovada de recursos exclusivos ou ausência de novos resíduos.
- Owner/resolver: Operador que possui os recursos; proprietário autoriza remoção específica quando necessária.
- Inputs: recibo 3.3, BASELINE.md e IMPLEMENTACAO.md para a dispensa/limpeza antigas, inventário da futura operação. Nenhum backup existente é presumido a partir da proposta histórica.
- Produces: residuos-dispostos
- Write paths: openspec/changes/concluir-identidade-analitica/evidence/residuos.md
- Exclusions: docs/agrelli/identidade-analitica/BASELINE.md, docs/agrelli/identidade-analitica/IMPLEMENTACAO.md, supabase/baseline.sql
- Shared resources: visual-operacao
- Acceptance: Diferenciar item exclusivo de recurso ativo/indeterminado por proveniência, consumidor e readback; ausência de nova operação com inventário próprio vazio permite registrar ausência de resíduo novo. Nada elimina histórico, dados únicos ou cópia não identificada.
- Stop: Caminho, consumidor, retenção, origem ou autorização não comprovados; não remover por inferência.
- Resume: Obter comprovação e autorização dirigida ou registrar preservação motivada. A Lead revisa o fechamento com o mesmo candidato após os recibos.
