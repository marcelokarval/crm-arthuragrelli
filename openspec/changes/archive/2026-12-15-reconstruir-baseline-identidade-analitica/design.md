## Context

Esta reconstrução parte do CRM em `feat/agrelli-persistencia`, base `b1de2084e21543a96a458cdefae30a4cbb7846ca` e fontes locais inclusive não rastreadas. `DESIGN.md` 2.4 rege valores visuais; PRD e SDD explicam os contratos. O quadro Visual mantém a cronologia F/V; o plano anterior é uma fotografia com caixas originais, não um segundo quadro ativo. A sucessão operacional é proposta em `concluir-identidade-analitica`.

**Como localizar as fontes:** os caminhos literais da seção “Fontes de origem” são relativos à raiz Git do CRM, nunca ao diretório deste arquivo. Resolva-os da raiz identificada por `git rev-parse --show-toplevel`, tanto em `changes/` quanto após archive. Os links Markdown internos ao pacote acompanham seus arquivos relativos; as fontes externas e a mudança sucessora são referidas por caminho/ID, sem depender da profundidade.

## Goals / Non-Goals

Recuperar baseline de contratos sustentáveis, ligando decisão, código, caso negativo e força da evidência. Preservar cada entrada histórica e deixar um dono executável por obrigação restante. Não reescrever status das fontes, promover a 08A, transformar fixture em produção, alterar produto, abrir dados, sincronizar ou arquivar nesta etapa.

## Decisions

- As quatro capacidades registram interface/contratos vigentes do recorte recuperado; `BASE-*`, `NAV-*`, `VITRINE-*` e `COMP-*` abaixo nomeiam requisitos, não novos tickets. Links internos: [base](specs/agrelli-identidade-analitica-base/spec.md), [navegação](specs/agrelli-navegacao-analitica/spec.md), [vitrine](specs/agrelli-vitrine-analitica/spec.md), [composições](specs/agrelli-composicoes-analiticas/spec.md). `B n.n` e `A n.n` significam respectivamente a tarefa documental única em [tasks.md](tasks.md) e a tarefa residual única em `openspec/changes/concluir-identidade-analitica/tasks.md`. Depois que essa mudança for arquivada, localize seu `tasks.md` pelo nome da mudança no archive e preserve os IDs. Múltiplos destinos de uma linha significam partes diferentes ou referências, nunca atribuição dupla da mesma obrigação.
- O estado `verified — frontend local` de V06/V07/V09/V10 pertence ao marco sucessor 24fd8667 no mapa de testes: seis cenários móveis em 390×852 a 150% pós-build, seis desktop reaproveitados no confronto, revisão independente **relatada**, R2 reavaliada. Acessibilidade é de recortes; 116 `page.tsx`, 14 capturas estáticas e largura do recipiente não são E2E ou censo de estados verificados. A dispensa de 200% é daquela entrega. `review-final-independent.md`, `integrated-mobile-acceptance.md` e `validation-strategy.md` não estavam no CRM; não reconstruir seus bytes ou inventar revisão desta mudança.
- O visual consome T08-P2/T08-I conforme a versão e o dono de Jornada. J049–J055 são proveniência de origem local, estados vazios, investigação, i18n, semântica, fit e minimapa, em `docs/agrelli/jornada-aquisicao/TASKS.md`. J049 não fecha J023/J026; ausência de configuração/execução não invalida o estado visual vazio. Nenhum desses IDs é tarefa nesta mudança nem na Visual ativa.
- O incidente tem autoridade única em `A 1.2`; esta baseline conserva só a referência. Os resultados negativos e reexecuções parciais permanecem em `docs/agrelli/identidade-analitica/VALIDACAO.md` e `VALIDACAO.json` no mesmo diretório.

### Owners das capacidades

| Capacidade | Caminho e proprietário técnico |
|---|---|
| Base | Configuração/tema: `lib/env.ts`, `lib/ui/{visual-mode,fonts}.ts`, `lib/theme.tsx`, `app/app/layout.tsx`, `app/app/_components/AppShell.tsx`. Marca/metadata: `lib/branding/{identidade-agrelli,analitica,css,icone-agx-assets}.ts`, `components/branding/{MarcaAnalitica,FaviconDoTema}.tsx`, `app/{icon.tsx,apple-icon.tsx,manifest.ts}`. Tokens/primitives: `lib/ui/{identidade-analitica,analytic-controls,analytic-overlays}.css`, `components/ui/`, `components/empty/EmptyState.tsx` e `components/inbox/InboxFiltersView.tsx`. |
| Navegação | `lib/navigation/analytic.ts` deriva do catálogo/presets; `components/shell/AnalyticNavigation.tsx`, `AnalyticChrome.tsx` e `AnalyticShellFrame.tsx` compõem o shell; `app/actions/shell/toggleSidebar.ts` persiste preferência. |
| Vitrine | `app/design/layout.tsx` encaminha para `app/design-agrelli/page.tsx`; `lib/auth/public-paths.ts` preserva a fronteira; `app/design-agrelli/gallery.json`, `public/design-agrelli/` e `app/design-agrelli/_components/journey-specimen.tsx` documentam e demonstram. |
| Composições | Inbox: `components/inbox/{InboxFrame,InboxLayout,InboxFiltersView,Composer}.tsx` e `inbox-analytic.css`. Jornada: `app/app/journey/page.tsx` e `app/app/journey/_components/analytics/{AnalyticsWorkspace,AnalyticsCanvas,AnalyticsFilters}.tsx`. Famílias: `components/shell/NavHub.tsx`, `app/app/kanban/_client.tsx`, `app/app/ads/meta/page.tsx`, `app/app/metrics/_components/MetricsClient.tsx`, `app/onboarding/layout.tsx` e `app/admin/(protected)/layout.tsx`. |

## Mapa canônico de proveniência

Em F/V, chave é o ID literal da primeira coluna do quadro Visual. Nos itens sem ID, a chave `P01-Fn-NN` identifica o documento de 01/10/2026, a fase histórica e a posição dentro da fase; a **citação textual distintiva** é a confirmação estável, mesmo que linhas sejam inseridas. Se houver edição da origem, reconciliar por texto e fase, mantendo o ID já atribuído. Entradas e colunas abaixo não são checklists de execução.

### Estado literal da origem × disposição atual

As tabelas adiante dão a disposição e o destino **por ID**, sem reclassificar a caixa ou coluna de origem. Para comparar, juntar pelo ID o estado literal abaixo, a âncora da origem, e o destino correspondente. A notação de intervalos é inclusiva e vale apenas dentro da fase/serie indicada.

| Série e IDs | Estado literal na fonte |
|---|---|
| F0.1–F0.9 | `verified` (9) |
| F1.1–F1.7; F2.1–F2.5; F3.1–F3.3; F4.1–F4.4; F5.1–F5.3 e F5.5; F6.1–F6.5; F7.1, F7.2 e F7.5 | `implemented` (31) |
| F5.4; F7.3; F7.4 | `pending` (3) |
| V00–V05 e V08 | `verified` (7) |
| V06, V07, V09 e V10 | `verified — frontend local, missão24fd8667` (4) |
| P01-F0-01–06; P01-F1-01–06; P01-F2-01–03; P01-F3-01–04; P01-F4-01–04; P01-F5-01–04; P01-F7-01–06 | `[ ]` (33), no plano de 01/10; não são tarefas abertas de hoje |

F7.2 e F7.5 ficaram **`implemented` na origem** e assim permanecem no histórico. `A 3.1` trata somente a decisão residual sobre modo legado, sem desfazer o redirect; `A 3.4` trata somente resíduos da futura rodada autorizada, sem desfazer ou exigir repetição da limpeza histórica. `A 3.2` retém o gate integral pendente, sem absorver esses itens ou reabrir o aceite visual local.

### 43 entradas F

| Origem literal e assunto | Evidência ou limite | Destino nominal |
|---|---|---|
| F0.1 — PRD com escopo, requisitos, aceite e exclusões | PRD preservado; intenção não é entrega | B 2.1 |
| F0.2 — SDD com owners, dependências e ativação/reversão | SDD-01 é transição, SDD-12 registra o alcance posterior | B 2.1 |
| F0.3 — Censo de tokens/primitives/compounds/rotas e consumidores | Inventário de arquivos/consumidores, sem inferir cobertura | B 2.1 |
| F0.4 — Medição e proposta de preservação sem cópia | BASELINE mede proposta histórica, não existe backup provado | B 2.1 |
| F0.5 — Baseline typecheck/lint/teste público sem dados locais | TASKS registra typecheck e lint de entrada e teste público 8/1; não é gate integral | B 2.1 |
| F0.6 — Confirmar exploded como referência subordinada ao DESIGN | Aprovação específica registrada; imagem não é contrato de API | VITRINE-PROVENIENCIA / B 1.3 |
| F0.7 — Autorizar condições do backup ou dispensá-lo explicitamente | Dispensa explícita de 02/10; não reabrir pela consolidação | B 2.1 |
| F0.8 — Criar/verificar backup autorizado e manifesto, ou registrar dispensa | Desfecho foi a dispensa, nenhum arquivo criado | B 2.1 |
| F0.9 — Revisão cruzada PRD/SDD/TASKS, links, gates e fontes | Revisão histórica não vale para o candidato atual | B 2.1 |
| F1.1 — Definir seleção visual validada, default legado e escopo piloto | O default de transição foi sucedido por `analytic-tenant`; rollback dev preservado | BASE-MODO / B 1.1 |
| F1.2 — Unificar tokens, aliases, densidade, raios, foco, camadas e movimento | V02 e correções dark; varrer todos os consumidores não foi provado | BASE-COMPONENTES / B 1.1 |
| F1.3 — Fonte compartilhada Inter/Plex Mono, ícones existentes | SDD-03 e módulo `lib/ui/fonts.ts`; medidas na amostra | BASE-COMPONENTES / B 1.1 |
| F1.4 — Integrar geometria 08A no resolvedor, preservar overrides | 03A sucede 08A, não altera campos do resolvedor | BASE-MARCA / B 1.1 |
| F1.5 — Preparar favicon/metadata nos tamanhos aprovados | Registro MARCA-AGX-03A: prova em endpoints/testes/aba; não prova produção | BASE-MARCA / B 1.1 |
| F1.6 — Resolver tema dos portals e precedência de marca | V02/V04 e menu de tema corrigido; recortes, não todo overlay composto | BASE-COMPONENTES / B 1.1 |
| F1.7 — Prova de base na vitrine e ausência de vazamento no legado | Tema/escopo conferidos em fontes e provas delimitadas; não gate universal SSR | BASE-MODO / B 1.1 |
| F2.1 — card, separator, scroll-area, skeleton, avatar | V03, estrutura e estado; não implica presença de todos em rota autenticada | BASE-COMPONENTES / B 1.1 |
| F2.2 — button, input, textarea, label, switch, select | V03 e revisão disabled/forced-colors posterior; Select com foco e toque | BASE-COMPONENTES / B 1.1 |
| F2.3 — badge, tabs, table | V03/Correção dark: pills, texto de estado, sem seleção inventada | BASE-COMPONENTES / B 1.1 |
| F2.4 — dialog, alert-dialog, sheet, popover, dropdown-menu, tooltip, sonner | V04 prova toast simples; `action`+`cancel` longo permanece lacuna | BASE-COMPONENTES / B 1.1; PROVA-MATRIZ / A 2.2 (combinação) |
| F2.5 — Revisão integrada dos 21 módulos reais na vitrine | Denominador original 21; checkbox é delta posterior, não recontagem | VITRINE-PROVENIENCIA / B 1.3 |
| F3.1 — Campos, filtros, toolbars e estados compostos realmente recorrentes | Extrações reais e padronização de adornment; lógica nos owners | BASE-COMPONENTES / B 1.1 |
| F3.2 — Busca, comando, tenant, idioma, alertas, usuário e alternância de tema | V05, V06 e composição de ferramentas preservada em amostras | NAV-CATALOGO / B 1.2 |
| F3.3 — Revisar composições com estados e conteúdo sintético | V05; fixture não equivale a domínio | BASE-COMPONENTES / B 1.1 |
| F4.1 — Projeção dos cinco módulos sobre catálogo existente | Sidebar 02, papéis/presets; nenhum bypass | NAV-CATALOGO / B 1.2 |
| F4.2 — Header integral, sidebar/trilho/drawer, footer e conteúdo | 224/64 sucedido por 248/64; header contextual 64 | NAV-FRAME / B 1.2 |
| F4.3 — Persistência sidebar e transições entre rotas do piloto/legado | Readback cookie e prova local de transição; nenhuma retomada operacional implícita | NAV-FRAME / B 1.2 |
| F4.4 — Browser claro/escuro × aberto/fechado + responsividade | V06 integrado local; recortes não matriz cartesiana integral | NAV-FRAME / B 1.2 |
| F5.1 — Filtros/lista/seleção | Inbox real com fronteiras controladas; busca/realtime integral em F5.4 | COMP-INBOX / B 1.4 |
| F5.2 — Conversa/contexto/avisos | Conversa sintética e estados locais, guard/domínio sem mutação | COMP-INBOX / B 1.4 |
| F5.3 — Composer e geometria integrada | Prova móvel: Sheet, foco, citação, readonly, rascunho e seleção | COMP-INBOX / B 1.4 |
| F5.4 — Regressão e comparação do piloto completo | E2E funcional autorizado de realtime/envio/permissões permanece aberto | PROVA-INBOX / A 2.1 |
| F5.5 — Ensaiar reversão e apresentar piloto para aceite | Aceite histórico para expandir e readback `legacy` dev; não fecha F5.4 | BASE-MODO / B 1.1 |
| F6.1 — Jornada/análise | V07/V09 local; configuração/run/IA não demonstrados pelo visual | COMP-JORNADA / B 1.4; PROVA-SEAM / A 2.3 (consumo) |
| F6.2 — Comercial/funis/kanban/detalhes | Testes focados e amostras de funis/dossiê; nenhuma função nova | COMP-FAMILIAS / B 1.4 |
| F6.3 — Atendimento restante/Inteligência | Amostras Casos/editor, transporte fechado | COMP-FAMILIAS / B 1.4 |
| F6.4 — Administração tenant | Hubs/settings e Marca; autoridade não é plataforma | COMP-FAMILIAS / B 1.4 |
| F6.5 — Entrada/onboarding/público/plataforma autorizada | Casca/componentes; MFA/cross-tenant e wizard completo sem prova equivalente | COMP-FAMILIAS / B 1.4; PROVA-MATRIZ / A 2.2 (provas residuais) |
| F7.1 — Ativar padrão analítico e metadata global Agrelli | Default tenant observado na fonte e 03A em prova dev | BASE-MODO e BASE-MARCA / B 1.1 |
| F7.2 — Reconciliar /design e /design-agrelli; remover visual legado sem consumidores | Redirect implementado; modo `legacy` ainda é opção do tenant | VITRINE-ROTA / B 1.3; OP-LEGADO / A 3.1 (retirada) |
| F7.3 — Checks finais e documentação de instalação/fragmento de mudança | Build posterior não suplanta `gov:verify` e matriz geral não provados | PROVA-INTEGRAL / A 3.2 |
| F7.4 — Instalação/deploy, se solicitado separadamente | Sem evidência operacional ou grant desta etapa | OP-INSTALACAO / A 3.3 |
| F7.5 — Limpeza de temporários e backup segundo retenção autorizada | Limpeza exclusiva antiga relatada; dispensa preservada; nova disposição só se houver autorização e resíduo | OP-RESIDUOS / A 3.4 |

### 11 entradas V

| Origem literal e assunto | Última disposição sustentada e limite | Destino nominal |
|---|---|---|
| V00 — Baseline e ownership | 1280×720 claro/escuro, vazio, padding duplo observado; sem canvas operacional | B 2.1 |
| V01 — Reconciliação do contrato visual | Prancha 01, Sidebar 02/03A, cor e DTO conciliados; revisão de três arquivos relatada | B 2.1, referências BASE-MARCA e COMP-JORNADA |
| V02 — Tokens, marca, fontes e cascade | Foco 2 px e branding focal; cobalto explícito foi depois reconciliado à paleta base | BASE-MARCA e BASE-COMPONENTES / B 1.1 |
| V03 — Primitivos e estados | Select e controles 36/44; testes focados e correções posteriores, sem prova global de todos os estados | BASE-COMPONENTES / B 1.1 |
| V04 — Overlays e portals | `24/24`, teclado/Escape e toast simples no navegador; ações simultâneas longas não demonstradas | BASE-COMPONENTES / B 1.1; PROVA-MATRIZ / A 2.2 (combinação) |
| V05 — Componentes compostos | Correção dos contadores 11→12 px no espécime e hub com hierarquia; não cobre todos os dados reais | BASE-COMPONENTES / B 1.1 |
| V06 — Sidebar, header e área útil | 120/6 histórico; reabertura 16/11 e fechamento local após correções; cookie/foco nos recortes observados | NAV-CATALOGO e NAV-FRAME / B 1.2 |
| V07 — Composição Jornada na vitrine | Golden DTO e sete estados; duas páginas; adequação posterior de disclosure e dimensões; sem prova de IA | VITRINE-PROVENIENCIA / B 1.3 |
| V08 — Acervo e catálogo rastreáveis | 97/97 histórico; 99 caminhos distintos do índice existem no censo atual. Isso comprova existência, não igualdade de bytes; originais externos não reconferidos | VITRINE-PROVENIENCIA / B 1.3 |
| V09 — Conferência e correções visuais da integração | Frontend local integrado; rota real vazia e amostras preenchidas controladas; J049–J055 são da Jornada | COMP-JORNADA / B 1.4; PROVA-SEAM / A 2.3 (consumo) |
| V10 — Prova integrada e revisão forense | 390×852/150% e seis desktop; `34/9`, `42/9`, `111/5`, build 54 páginas relatados conforme recortes; não suíte integral | B 2.1; PROVA-INTEGRAL / A 3.2 (gate remanescente) |

### 33 caixas do plano anterior

| Chave | Âncora textual no plano de 01/10 | Sucessão, limite e destino nominal |
|---|---|---|
| P01-F0-01 | Avaliar as três pranchas exploded e incorporar correções em DESIGN/mapa | F0.6: aceitas como referência; VITRINE-PROVENIENCIA / B 1.3 |
| P01-F0-02 | Reconfirmar branch/status/worktrees e atribuir alterações locais por arquivo | F0.3/4: fotografia antiga não é candidato atual; B 2.1 |
| P01-F0-03 | Completar censo de consumidores de `globals.css`, `components/ui`, fontes | F0.3: inventário e limites; B 2.1 |
| P01-F0-04 | Registrar mecanismo exato de ativação/reversão, rotas do piloto | F1.1/F5.5: configuração e ensaio dev; BASE-MODO / B 1.1 |
| P01-F0-05 | Delimitar e submeter o backup nos termos acima | F0.4/7/8: dispensa, sem cópia; B 2.1 |
| P01-F0-06 | Registrar baseline dos checks pertinentes e falhas preexistentes | F0.5/9: logs históricos não certificam a árvore final; B 2.1 |
| P01-F1-01 | Criar fonte compartilhada de tokens analíticos e aliases Tailwind/shadcn | F1.2/V02; BASE-COMPONENTES / B 1.1 |
| P01-F1-02 | Definir tipografia compartilhada Inter e Plex Mono | F1.3; BASE-COMPONENTES / B 1.1 |
| P01-F1-03 | Integrar tokens com a especificidade real do resolvedor de marca | F1.6/V02: escopo e precedência; BASE-MARCA e BASE-COMPONENTES / B 1.1 |
| P01-F1-04 | Integrar a geometria 08A pelo owner de branding | F1.4: substituída por 03A; BASE-MARCA / B 1.1 |
| P01-F1-05 | Preparar ícones/metadata nos tamanhos aprovados | F1.5/F7.1: prova dev 03A, sem nova instalação; BASE-MARCA / B 1.1 |
| P01-F1-06 | Demonstrar fundamentos e marca nos dois temas na vitrine | F1.7/V02: prova amostral; BASE-MODO e BASE-MARCA / B 1.1 |
| P01-F2-01 | Revisar APIs, refs, `asChild`, variants e consumidores | F2.1–4: conservar contratos, não substituir primitives; BASE-COMPONENTES / B 1.1 |
| P01-F2-02 | Mostrar cada módulo real isolado, estados pertinentes lado a lado | F2.5/V03–04: demonstração, não cobertura operacional 21/21 em todas as variantes; VITRINE-PROVENIENCIA / B 1.3 |
| P01-F2-03 | Conferir legado e analítico com os mesmos props | F2.5/V10: parte provada, combinação residual de overlays pertence a A 2.2; BASE-COMPONENTES / B 1.1 |
| P01-F3-01 | Compor campo com label/helper/erro, grupos de ações, filtros | F3.1: reuso existente; BASE-COMPONENTES / B 1.1 |
| P01-F3-02 | Ajustar ferramentas globais: `SearchTrigger`, `CommandPalette`, `TenantSwitcher` | F3.2/V05: preservar handlers e autoridade; NAV-CATALOGO / B 1.2 |
| P01-F3-03 | Demonstrar nomes longos, múltiplos estados, permissões e conteúdo sintético | F3.3/V05 e amostras 24fd8667, sem operação real; BASE-COMPONENTES / B 1.1 |
| P01-F3-04 | Documentar encaixes, densidade e hierarquia entre composição e primitive | F3.3/V05: sem regras de conversa no shell; BASE-COMPONENTES / B 1.1 |
| P01-F4-01 | Montar header integral 64px, sidebar 224/64, conteúdo flexível | F4.2/V06: Sidebar 02, 248/64; NAV-FRAME / B 1.2 |
| P01-F4-02 | Projetar cinco módulos a partir do catálogo/presets/permissões atuais | F4.1: sem duplicar rotas/guards; NAV-CATALOGO / B 1.2 |
| P01-F4-03 | Manter persistência atual de sidebar; provar drawer, trilho | F4.3/V06: cookie, foco e volta desktop; NAV-FRAME / B 1.2 |
| P01-F4-04 | Demonstrar o template com conteúdo sintético antes de ligá-lo ao Inbox | F4.4/V06: frame compartilhado; fixture não prova autorização; NAV-FRAME / B 1.2 |
| P01-F5-01 | Aplicar primeiro filtros/listas, depois conversa/contexto, depois composer | F5.1–3 e amostras locais; COMP-INBOX / B 1.4 |
| P01-F5-02 | Adaptar colunas por área disponível, contexto em Sheet | F5.3: prova de área útil, seleção, rascunho; COMP-INBOX / B 1.4 |
| P01-F5-03 | Cobrir estados preenchido/vazio/loading/erro/sem resultado/sem acesso | F5.4 continua prova integral; PROVA-INBOX / A 2.1 |
| P01-F5-04 | Executar a matriz do piloto, comparar com referências e ensaiar reversão | F5.5: rollback dev; F5.4 permanece; BASE-MODO / B 1.1 e PROVA-INBOX / A 2.1 |
| P01-F7-01 | Tornar analítico o padrão somente após cobertura de todos os consumidores | F7.1: default/ícones locais; não universalizar o enunciado antigo de gate; BASE-MODO e BASE-MARCA / B 1.1 |
| P01-F7-02 | Reconciliar `/design` e `/design-agrelli`: um catálogo canônico | F7.2/V08: redirect e acervo; VITRINE-ROTA / B 1.3 |
| P01-F7-03 | Remover branches visuais, CSS legado e opções temporárias | F7.2 residual: não presumir retirada; OP-LEGADO / A 3.1 |
| P01-F7-04 | Atualizar documentação proprietária conflitante, instruções de configuração | F7.3: alinhamento e gate posteriores; PROVA-INTEGRAL / A 3.2 |
| P01-F7-05 | Executar build/checks finais coordenados com o serviço existente | F7.3/F7.4: gates e autorização independentes; PROVA-INTEGRAL / A 3.2, OP-INSTALACAO / A 3.3 |
| P01-F7-06 | Limpar temporários produzidos e tratar backup segundo retenção autorizada | F7.5: só resíduos autorizados; dispensa histórica preservada; OP-RESIDUOS / A 3.4 |

A Fase 6 original contém cinco lotes tabulares, sem caixas, já ligados a F6.1–F6.5. O denominador é 43 + 11 + 33 = 87 entradas documentais, não 87 tarefas executáveis.

## Risks / Trade-offs

Importar a tabela antiga como backlog ressuscitaria Sidebar 224 px, 08A, default legado e gates históricos. Importar o fechamento V10 sem qualificador apagaria F5.4/F7.3, o incidente e o estado de domínio. Manter a cronologia e resolver cada aparente conflito por autoridade e versão permite verificar ambas as entradas (DESIGN e consumidor/arquitetura) sem editar os registros antigos.

## Migration Plan

1. Revisar deltas e mapa pelo candidato identificado e conferir códigos, cenários e ligações; preservar o quadro original sem convertê-lo em fonte concorrente.
2. Após revisão, em rodada separadamente autorizada, sincronizar somente o recorte sustentado. Revisar o resultado em `openspec/specs`, inclusive links que saiam da mudança; usar caminhos exatos de repositório para owners de código e referências normativas citadas nas specs.
3. Antes de arquivar, congelar o hash do guard, recibos de execução/revisão e o manifesto de bytes por **caminho relativo ao pacote**. O digest do guard vincula caminhos a partir da raiz e muda ao mover a mudança; revisão e recibos continuam vinculados ao candidato **pré-archive**. Após a operação autorizada, confirmar equivalência dos arquivos sob os novos caminhos e dos requisitos/cenários sincronizados, e testar os links internos e as duas entradas de navegação. Registrar a relação entre posições e hashes sem editar o conteúdo arquivado nem reapresentar um novo hash como se fosse o candidato revisado. Se o destino tiver bytes divergentes, investigar e exigir revisão pertinente. A baseline arquivada não encerra o pacote residual.
4. Acervo: `app/design-agrelli/gallery.json` entra no manifesto; a verificação de existência junta suas entradas a um censo de arquivos regulares distintos sob `public/design-agrelli`. Presença não é equivalência dos bytes com originais, nem aprovação de todos os assets. O guard admite somente arquivo regular de até **4 MiB por caminho**, protege contra symlinks e mudança durante a leitura; não incluímos a coleção binária inteira nem contornamos o limite. Se equivalência de bytes virar critério, requer originais autorizados e protocolo de hash próprio com revisão, sem reaproveitar o censo como prova de conteúdo.

## Open Questions

- Revisão independente e verificação do candidato documental ainda pendentes. A Lead obtém revisor sem autoria; eventuais anexos da missão devem ser fornecidos legitimamente ou permanecer como relato limitado. Não bloquear a revisão do contrato sustentado por causa de um anexo que só permitiria ampliar a alegação.
- `B 2.1` deve confirmar navegação pelo contrato e pelo consumidor, e testar a disposição de evidência ausente. Índice, SDD, Arquitetura e demais referências públicas ficam para a rodada autorizada de alinhamento; não foram alterados aqui.

## Fontes de origem

- Contrato, requisitos e decisões: `DESIGN.md`, `docs/agrelli/identidade-analitica/PRD.md`, `docs/agrelli/identidade-analitica/SDD.md`, `docs/agrelli/identidade-analitica/MARCA-AGX-03A.md`.
- Quadro Visual e caixas do plano anterior: `docs/agrelli/identidade-analitica/TASKS.md`, `docs/agrelli/identidade-analitica-migracao.md`.
- Provas e sucessão: `docs/testing/user-journey-map.md`, `docs/agrelli/identidade-analitica/VALIDACAO.md`, `docs/agrelli/jornada-aquisicao/TASKS.md`.
- Pendências visual, sem criar outra fila: `openspec/changes/concluir-identidade-analitica/tasks.md` enquanto ativa; depois, `tasks.md` da mudança arquivada de mesmo nome.
