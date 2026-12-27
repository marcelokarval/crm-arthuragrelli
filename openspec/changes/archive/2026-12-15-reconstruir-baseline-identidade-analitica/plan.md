# Plano de reconstrução documental da Identidade Analítica

Bridge task contract: 1
Bridge rule contract: 1

**Goal:** validar a reconstrução das quatro capacidades existentes e a transferência precisa das pendências ao dono correto.

**Architecture:** deltas sem efeito no produto, mapa em `design.md` e quadro único em `tasks.md`. O candidato inclui as fontes declaradas no manifesto. A evidência futura avalia a fidelidade da reconstrução, não reencena a implementação histórica.

**Skill mapping and observed invocation:** `brainstorming`, `openspec-ff-change`, `project-documentation` e `writing-plans` foram invocadas por seus nomes nativos durante a preparação. Bundle `superpowers-bridge` v2.0.0 em `/home/usuario-local/.local/share/openspec/schemas/superpowers-bridge`, resolvido por `schema which`; não confundir planejamento validado com execução de apply.

**Prova documental aplicável às tarefas:** no próximo mandato executar e registrar controle negativo com uma modificação em memória fora do candidato (mudar só a condição ou o destino documental especificado em cada tarefa), conferir que a asserção documental detecta a divergência e repetir a mesma asserção sobre os bytes do candidato. Relatar como contraprova de documentação, nunca RED histórico do produto. Se o revisor concluir que o controle não sustenta `policy_test` documental do bundle, a verificação permanece aberta até prova adequada; não preencher outcome com inferência. Relatos anteriores de runtime continuam datados e limitados. `verify.md`, `evidence.json` e `retrospective.md` só após evidência real e revisão independente sobre o hash emitido por `candidate`, sem antecipar `PASS`. O próprio `planning` verifica estrutura, não torna as tarefas aceitas.

**Execução pré-revisão:** o [recibo da correção 3](prova-correcao-3.md) é o registro atual do contraste entre papel efetivo e guard no Meta Ads. Os recibos anteriores permanecem históricos. A confirmação dos hashes abaixo integra a revisão: o guard vincula este plano, não os arquivos suplementares diretamente. `2.1` aguarda parecer independente deste digest; não tratar a qualificação documental como `policy_test` integral aceito ou prova de runtime. Documentação executada no checkout atual, sem mudança de produto.

| Artefato vinculado | SHA-256 |
|---|---|
| [Recibo da correção 3](prova-correcao-3.md) | `670b3aafe9a6ba262ac338fde8ec0e5bc26c7b3d83521ce28a3fb821b64073f7` |
| [Executável de prova documental](prova-documental.cjs) | `8dcd390937e305ae68cb7f42c591db6246303039a6ecd10dc6e8e999f1221605` |
| [Rubrica de relações dos deltas](rubrica-deltas.cjs) | `0d0bd87d92191e8b3828d2b7879736bb1fc16b8e534fcee8ff6bcf0fd4fb055c` |
| [Replay dos contraexemplos](replay-revisao.cjs) | `d033258651d33c773b77250f74686d16f8c84d195863ea92883d4d893c9628e5` |
| [Recibo histórico da correção 2](prova-correcao-2.md) | `4389e9b3949b39a840762ae2f5f62da9fbbfacbdb3d3ddd3dbdd7768f71cfa8b` |
| [Recibo histórico da correção 1](prova-correcao-1.md) | `700a621cd5b332905fa881c43d63f34b4ace16bab9ec9d1b460c0694246e89a6` |
| [Recibo histórico da primeira execução](prova-documental.md) | `6d2ea0926ceb57c4d6329c2ca0595409f35488451168be4ca575de368a9d452b` |

## Rubrica de prova documental por cenário

Cada linha pertence à tarefa que declara o par `Rule scenario`. A revisão confronta a condição e o resultado com a fonte indicada e seu teste quando existente; executa a mesma asserção documental no candidato e numa variante em memória que muda apenas o predicado ou a disposição indicado. Registrar fonte, entrada, esperado e observado. Busca de palavras ou presença do arquivo não basta para uma asserção de comportamento; quando a fonte ou o teste não sustentar a relação, registrar a lacuna. Nenhuma linha é tarefa adicional.

| Cenário | Fonte e asserção, com contraprova em memória |
|---|---|
| AC-IA-MODO-TENANT | `lib/env.ts` + `lib/ui/visual-mode.test.ts` + `app/app/_components/AppShell.test.tsx`: falta de configuração seleciona o tenant; escolha do tema é separada e não força remontagem do filho. Trocar default por `legacy` ou fazer chave do filho depender do tema deve reprovar a relação. |
| AC-IA-MODO-LIMITE | `lib/ui/visual-mode.ts` e teste: conjunto piloto inclui `/app/inbox` e subrota, exclui `/app/inbox-other`; `legacy` evita ativação. Alterar delimitador por prefixo cru deve falhar no negativo. |
| AC-IA-MARCA-PADRAO | `lib/branding/icone-imagem.test.tsx` + `components/branding/FaviconDoTema.test.tsx`: tema efetivo muda o link único da aba e manifest/Apple mantêm tamanhos universais; trocar a variante universal para escura acompanha aba indevidamente. |
| AC-IA-MARCA-OVERRIDE | `tests/unit/branding-analitica.test.tsx` + `lib/branding/icone-imagem.test.tsx`: semente não cobalto sob nome Agrelli preserva derivação e logo explícito; regra por nome ou fetch remoto deve ser rejeitada. |
| AC-IA-COMPONENTES-ESTADOS | DESIGN §§3 e 7, `lib/ui/analytic-controls.css` e `tests/unit/analytic-controls.test.tsx`: separar disabled sem busy e busy bloqueado; trocar tratamento para ambos neutros ou ambos habilitados viola a variante e o bloqueio definidos. |
| AC-IA-COMPONENTES-PORTAL | `components/ui/analytic-overlays.test.tsx` e `lib/ui/analytic-overlays.css`: acionar Sheet/foco e comparar escopo Analítico com legado; aceitar Sheet sem retorno ou remover guarda de escopo reprova. Não inferir matriz de portais pela cor de um consumidor. |
| AC-IA-NAV-ESPECIFICO | `lib/navigation/analytic.test.ts` + `components/shell/AnalyticNavigation.test.tsx`: pipeline em settings permanece Comercial e menu tem um destino atual; privilegiar prefixo settings sobre rota específica ou contar breadcrumb como outra seleção reprova. |
| AC-IA-NAV-NEGADO | Mesmos testes de navegação e `lib/navigation/analytic.ts`: entrada negada recua a destino filtrado e papel tenant não vê plataforma. Um fallback na lista bruta falha para o preset restrito. |
| AC-IA-NAV-TRILHO | `lib/ui/analytic-shell.css`, `app/actions/shell/toggleSidebar.ts`, `tests/e2e/analytic-sidebar-fidelity.mjs`: recarregar conserva cookie/64, Escape restaura foco; devolver foco ao body ou persistir 224 como largura recolhida falha. |
| AC-IA-NAV-DRAWER | `lib/ui/analytic-shell.css` + `app/app/_components/AppShell.test.tsx`: drawer abaixo de 1024 usa mesma árvore e seletor único, sem reset desktop; variante que duplica montagem ou apaga o cookie falha. |
| AC-IA-VITRINE-ENTRADA | `app/design/layout.tsx` e `lib/auth/public-paths.test.ts`: entrada histórica alcançável redireciona antes de montar apresentação antiga e a vitrine exata é pública; colocar o redirect depois dos filhos ou retirar a exceção exata falha. |
| AC-IA-VITRINE-EXATA | `lib/auth/public-paths.test.ts`: a regra não alcança `/design-agrelli/private` e `/design-agrelli-extra`; substituí-la por prefixo abre os dois negativos. |
| AC-IA-VITRINE-ROTULO | `app/design-agrelli/gallery.json` + `docs/agrelli/jornada-aquisicao/VISUAL.md` + `app/design-agrelli/_components/journey-specimen.tsx`: 01 aprovada, 02 complemento, golden DTO sintético e cursor delimitado; trocar o papel da 02 ou certificar dados reais falha. Censo de arquivos só demonstra existência. |
| AC-IA-VITRINE-SEM-EFEITO | `journey-specimen.tsx` no caminho acima e `lib/auth/public-paths.test.ts`: callback usa fixture/cursor local, não admite operação do motor; variante que traduz callback local em execução autenticada falha na confrontação de fonte. |
| AC-IA-COMP-INBOX-LARGO | DESIGN §6 e cadeia estática `app/layout.tsx` → `app/globals.css` → `lib/ui/identidade-analitica.css` → `components/inbox/inbox-analytic.css` e `lib/ui/analytic-shell.css`: 1279/1000→2/Sheet, 1280/1000→3/inline, 1280/999→2/Sheet. A grade usa media e container; retirar uma das guardas deve mudar o resultado de um negativo. `tests/unit/analytic-review-inbox.test.tsx` cobre preservação de rascunho na composição controlada, não redimensionamento real. Verificar rascunho durante mudança de largura requer browser autorizado e readback do mesmo valor, não apenas invariância dos slots em fonte. |
| AC-IA-COMP-INBOX-DUAS | Mesma cadeia CSS e `components/inbox/InboxFrame.tsx`: 768/680→2/Sheet, 767/680 e 768/679→1/Sheet; retirar uma guarda media/container deve fazer um negativo passar. A fonte do frame recebe `selected`, e as classes/regras alternam lista e conversa pela seleção. Isto é projeção estática, não execução em viewport real. |
| AC-IA-COMP-INBOX-ESTREITO | Inspeção estática de `components/inbox/InboxLayout.tsx` (slots `toolbar` e `conversation`): `data-inbox="back"` chama `handleSelect(null)` antes do condicional de conversa selecionada; loading/sem objeto carregado e `selectionNotFound`/404 só trocam o conteúdo do slot `conversation`. `InboxFrame.tsx` monta o toolbar por `selected`, que deriva de `Boolean(selectedId)`; a cadeia CSS mantém o toolbar na configuração de uma coluna. Controle em memória: mover o botão para dentro do ramo `selectedConversation` deve reprovar nos dois estados. O teste de rascunho/readonly em `analytic-review-inbox.test.tsx` é complementar e não prova loading/404; navegador e foco real continuam a exigir ensaio próprio. |
| AC-IA-COMP-JORNADA-RESULTADO | `AnalyticsWorkspace.test.tsx` na mesma pasta de `AnalyticsWorkspace.tsx` e contrato analítico: alterar rascunho sem aplicar conserva leitura/seleção do run e não troca janela por período. Uma variante que aborta a leitura só pela edição ou iguala 7 dias a 24 h falha. |
| AC-IA-COMP-JORNADA-VAZIO | `app/app/journey/page.tsx`, `AnalyticsWorkspace.tsx` e seu teste: catálogo vazio conserva regiões sem grafo fictício; guard negado não monta workspace. Unificar ambos como zero com canvas inventado falha nos dois ramos. |
| AC-IA-COMP-FAMILIAS-CONTROLE | `app/app/kanban/_client.tsx`, `app/app/metrics/_components/MetricsClient.tsx` e DESIGN §8: ações da lista preservadas, loading não faz nº real; inventar ação em lote de prancha ou renderizar KPI zero no loading falha. |
| AC-IA-COMP-FAMILIAS-GUARD | `lib/auth/server.ts` resolve suporte antes do vínculo que chegaria a `app/app/ads/meta/page.tsx`. Suporte `full` projeta `admin` e recebe CTA pela via do papel efetivo; `support_readonly` projeta `viewer` e o guard retorna `/403` antes do estado sem conexão. Fora de suporte, manager comum vê o estado sem link, admin recebe e plataforma recebe mesmo como manager. Exercitar resolver + entrada da página com atores sintéticos; a negação de `app/admin/(protected)/layout.tsx` por falta de vínculo de plataforma é independente. Preservar a asserção inspecionada de `tests/unit/analytic-review-meta.test.tsx`, sem alegar sessão real. |

## Task 1.1: Base, marca e componentes

- Depends on: none
- Needs: none
Rule scenario: BR-IA-MODO => AC-IA-MODO-TENANT
Rule scenario: BR-IA-MODO => AC-IA-MODO-LIMITE
Rule scenario: BR-IA-MARCA => AC-IA-MARCA-PADRAO
Rule scenario: BR-IA-MARCA => AC-IA-MARCA-OVERRIDE
Rule scenario: BR-IA-COMPONENTES => AC-IA-COMPONENTES-ESTADOS
Rule scenario: BR-IA-COMPONENTES => AC-IA-COMPONENTES-PORTAL
Rule readiness: ready
- Outcome: Juízo documental por cenário do delta da base e seus limites de prova histórica.
- Owner/resolver: Responsável pela reconstrução visual; Lead encaminha divergência normativa ao proprietário; revisor independente confirma no candidato consolidado.
- Inputs: DESIGN §§3–4 e 12; SDD-02/03/04/05/06 e SDD-12; lib/ui/visual-mode.test.ts; tests/unit/branding-analitica.test.tsx; lib/branding/icone-imagem.test.tsx; components/branding/FaviconDoTema.test.tsx; tests/unit/analytic-controls.test.tsx; components/ui/analytic-overlays.test.tsx.
- Produces: base-qualificada
- Write paths: openspec/changes/reconstruir-baseline-identidade-analitica/specs/agrelli-identidade-analitica-base/spec.md
- Exclusions: DESIGN.md, lib/env.ts, docs/agrelli/identidade-analitica/SDD.md
- Shared resources: none
- Acceptance: Confrontar os seis cenários com fonte vigente e asserção real, anotando o que é teste inspecionado ou prova antiga. No controle documental, trocar a fronteira exata do piloto por prefixo simples, a precedência da marca por nome e a semântica busy por disabled indistinto, um por vez. A mesma comparação deve acusar as três divergências e aceitar a formulação real.
- Stop: Se houver fonte incompatível, falta de prova para nova alegação ou proposta de efeito no produto, não promovê-la.
- Resume: Reconciliar fonte, reduzir o alcance ou obter decisão do dono; conferir novamente os seis cenários.

## Task 1.2: Projeção e frame da Sidebar 02

- Depends on: none
- Needs: none
Rule scenario: BR-IA-NAV-CATALOGO => AC-IA-NAV-ESPECIFICO
Rule scenario: BR-IA-NAV-CATALOGO => AC-IA-NAV-NEGADO
Rule scenario: BR-IA-NAV-FRAME => AC-IA-NAV-TRILHO
Rule scenario: BR-IA-NAV-FRAME => AC-IA-NAV-DRAWER
Rule readiness: ready
- Outcome: Juízo documental da árvore, medidas, acesso e persistência; sem republicar prova das páginas.
- Owner/resolver: Responsável pelo shell Visual; Lead reconcilia prova histórica ou conflito com o owner do catálogo.
- Inputs: DESIGN §§5–6; SDD-07; SIDEBAR-02; lib/navigation/analytic.test.ts; components/shell/AnalyticNavigation.test.tsx; components/shell/AnalyticShellFrame.test.tsx; app/app/_components/AppShell.test.tsx; tests/e2e/analytic-sidebar-fidelity.mjs.
- Produces: navegacao-qualificada
- Write paths: openspec/changes/reconstruir-baseline-identidade-analitica/specs/agrelli-navegacao-analitica/spec.md
- Exclusions: DESIGN.md, lib/navigation/analytic.ts, app/actions/shell/toggleSidebar.ts
- Shared resources: none
- Acceptance: Conferir os quatro cenários por papel/preset, rota de pipeline, indicador ativo, 248/64, header 64, cookie e retorno do foco. Trocar na contraprova 248 por 224, promover Administração tenant a plataforma ou usar viewport como reset de preferência: cada divergência deve ser detectada sem exigir matriz não observada.
- Stop: Se os dois caminhos documentais levarem a topologias diferentes sem indicar vigência.
- Resume: Separar o relato datado do contrato atual e navegar pelas duas entradas novamente.

## Task 1.3: Catálogo e acervo

- Depends on: none
- Needs: none
Rule scenario: BR-IA-VITRINE-ROTA => AC-IA-VITRINE-ENTRADA
Rule scenario: BR-IA-VITRINE-ROTA => AC-IA-VITRINE-EXATA
Rule scenario: BR-IA-VITRINE-PROVENIENCIA => AC-IA-VITRINE-ROTULO
Rule scenario: BR-IA-VITRINE-PROVENIENCIA => AC-IA-VITRINE-SEM-EFEITO
Rule readiness: ready
- Outcome: Juízo documental do redirect, fronteira pública, proveniência e distinção entre fixture e dados operacionais.
- Owner/resolver: Responsável pela vitrine Visual; Lead ou dono do acervo resolve referência externa indisponível.
- Inputs: SDD-12; HANDOFF-V07; DESIGN V01; app/design/layout.tsx; lib/auth/public-paths.test.ts; app/design-agrelli/gallery.json; app/design-agrelli/_components/journey-specimen.tsx; docs/agrelli/jornada-aquisicao/VISUAL.md.
- Produces: vitrine-qualificada
- Write paths: openspec/changes/reconstruir-baseline-identidade-analitica/specs/agrelli-vitrine-analitica/spec.md
- Exclusions: app/design/layout.tsx, app/design-agrelli/gallery.json, lib/auth/public-paths.ts
- Shared resources: none
- Acceptance: Conferir os quatro cenários. Juntar `gallery.json` ao censo de arquivos regulares por caminho, exigir 99 entradas e 99 caminhos existentes e distintos no recorte observado. O resultado é existência, não comparação de bytes dos originais externos. Reprovar abertura de subárvore ou fixture rotulada como execução autenticada; guardar 95/97/99 como marcos diferentes. Não substituir o censo por leitura de binários acima do limite de 4 MiB/caminho ou contornar as guardas do manifesto.
- Stop: Se a alegação depender de equivalência de bytes com originais não disponíveis ou a rota for confundida com acesso ao CRM.
- Resume: Identificar referência efetivamente disponível e manter a força da prova no recorte demonstrativo.

## Task 1.4: Composições de apresentação

- Depends on: none
- Needs: none
Rule scenario: BR-IA-COMP-INBOX => AC-IA-COMP-INBOX-LARGO
Rule scenario: BR-IA-COMP-INBOX => AC-IA-COMP-INBOX-DUAS
Rule scenario: BR-IA-COMP-INBOX => AC-IA-COMP-INBOX-ESTREITO
Rule scenario: BR-IA-COMP-JORNADA => AC-IA-COMP-JORNADA-RESULTADO
Rule scenario: BR-IA-COMP-JORNADA => AC-IA-COMP-JORNADA-VAZIO
Rule scenario: BR-IA-COMP-FAMILIAS => AC-IA-COMP-FAMILIAS-CONTROLE
Rule scenario: BR-IA-COMP-FAMILIAS => AC-IA-COMP-FAMILIAS-GUARD
Rule readiness: ready
- Outcome: Juízo documental para Inbox, Jornada e famílias de apresentação, preservando seus owners e limites de teste.
- Owner/resolver: Responsável por composições Visual; conflitos de DTO/guard voltam a Jornada ou ao owner de domínio respectivo, sem reexecutá-lo.
- Inputs: SDD-08/09/12/13; DESIGN §§6–8 e V01; InboxLayout/InboxFrame e cadeia CSS importada pelo layout raiz; CONTRATO-ANALITICO; tests/unit/analytic-review-inbox.test.tsx; tests/unit/analytic-review-journey.test.tsx; tests/unit/analytic-review-meta.test.tsx; app/app/journey/_components/analytics/redesign.vitest.config.mts; a seção de encerramento local do mapa de jornadas.
- Produces: composicoes-qualificadas
- Write paths: openspec/changes/reconstruir-baseline-identidade-analitica/specs/agrelli-composicoes-analiticas/spec.md
- Exclusions: app/app/journey/page.tsx, components/inbox/InboxLayout.tsx, docs/agrelli/jornada-aquisicao/TASKS.md
- Shared resources: none
- Acceptance: Confrontar os sete cenários pela rubrica: viewport e largura útil formam condições conjuntas, vazio ≠ negação, fixture ≠ run real, administração ≠ plataforma. Derivar 1279/1280, 999/1000, 767/768 e 679/680 do CSS, confrontar com o DESIGN e sujeitar cada condição a contraprova em memória. Não apresentar projeção estática do CSS como browser executado.
- Stop: Se a conclusão exigir uso de catálogo real, operação do backend ou prova ausente para a alegação.
- Resume: Referenciar o recibo pertinente de Jornada no escopo visual ou restringir a alegação ao tipo de evidência observado.

## Task 2.1: Rastreabilidade, navegação e revisão

- Depends on: 1.1, 1.2, 1.3, 1.4
- Needs: 1.1 => base-qualificada
- Needs: 1.2 => navegacao-qualificada
- Needs: 1.3 => vitrine-qualificada
- Needs: 1.4 => composicoes-qualificadas
- Outcome: Candidato documental conferido com mapa exato de origem e limites, prontidão de revisão e instrução de reentrada após archive.
- Owner/resolver: Lead da consolidação; leitor independente sem autoria confere o candidato e o sentido dos links.
- Inputs: Quadro Visual e plano anterior com fingerprint; manifesto de candidato; `concluir-identidade-analitica/tasks.md`; bundle efetivo e fontes linkadas no design. Nenhum anexo ausente é reconstituído.
- Produces: baseline-visual-revisada
- Write paths: openspec/changes/reconstruir-baseline-identidade-analitica/design.md, openspec/changes/reconstruir-baseline-identidade-analitica/tasks.md, openspec/changes/reconstruir-baseline-identidade-analitica/evidence.json, openspec/changes/reconstruir-baseline-identidade-analitica/verify.md, openspec/changes/reconstruir-baseline-identidade-analitica/retrospective.md
- Exclusions: openspec/config.yaml, docs/index.md, ARCHITECTURE.md, docs/design-system/README.md
- Shared resources: visual-baseline-review
- Acceptance: Para cada uma das 87 origens comparar ID, estado literal, âncora e destino individual; resolver o requisito/tarefa B/A indicado, distinguindo disposição atual de status original. O controle deve rejeitar estado trocado, F ausente, caixa repetida, âncora divergente, destino trocado mesmo se existir e J049 como tarefa. F7.2/F7.5 ficam `implemented` históricos; só resíduos têm destinos A. Conferir resolução dos caminhos da raiz numa simulação de archive e os links internos nas duas posições, executar `validate --strict --no-interactive` e `planning --repo`, submeter `candidate` à revisão independente, registrar recibos, executar `verify`, escrever retrospectiva e repetir `verify` com evidência suficiente. Não sync/archive neste passo.
- Stop: Divergência material, links sem origem, controle que não acusa alteração, ausência de revisor ou evidência insuficiente impedem `PASS`.
- Resume: Resolver somente a divergência no recorte autorizado, conferir novo manifesto/candidato e pedir re-revisão dos bytes afetados; fase de promoção depende de mandato separado.
