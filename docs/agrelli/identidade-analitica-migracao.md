# Migração do template CRM — Analítico, base primeiro

2026-10-01 · **Plano original aprovado; gates e caixas abaixo preservam a execução daquela etapa.** A aprovação dos exploded e a dispensa de backup de 02/10/2026 estão no [PRD, atualização de aprovação visual](identidade-analitica/PRD.md#atualização-de-aprovação-visual). Não reabrir esses gates históricos nem estender a dispensa a outra operação.

**Objetivo original:** aplicar a identidade Analítico, então com a marca 08A, preservando comportamento, contratos e personalizações; entregar cada camada validada antes de seus consumidores. A [decisão sucessora](../../DESIGN.md#12-marca-padrão--agx-media-03a) adotou a AGX Media 03A.

Para aplicar a direção vigente, consultar [DESIGN](../../DESIGN.md) e a [mudança ativa de Identidade](../../openspec/changes/concluir-identidade-analitica/tasks.md). Instruções abaixo sobre 08A, instalação e reversão preservam o plano visual original; não são uma receita do [DEV nativo em PGlite](plataforma/README.md#dev-nativo-em-pglite).

**Arquitetura:** evolução incremental dos owners atuais, com tokens semânticos, APIs compatíveis dos primitives, composições compartilhadas e ativação visual reversível. Uma aplicação e uma instalação. Sem troca de framework, transporte ou banco.

**Stack existente:** Next.js, React, Tailwind 4, primitives Radix/shadcn, `next/font`, resolvedor de branding e provider de tema atuais. Nenhuma dependência nova prevista.

**Plano original:** as etapas abaixo registram checkpoints e evidências do desenho aprovado. Aprovação deste plano não autoriza deploy, commit/push, dados reais, instalação alternativa ou backup ainda não delimitado.

O [PRD](identidade-analitica/PRD.md), [SDD](identidade-analitica/SDD.md) e [TASKS](identidade-analitica/TASKS.md) preservam requisitos, IDs e evidência. Para estado e retomada, usar [tarefas OpenSpec](../../openspec/changes/concluir-identidade-analitica/tasks.md); as listas deste plano não são um segundo tracker.

Referências: [DESIGN.md](../../DESIGN.md), [inventário de componentes](identidade-analitica-componentes.md), [aceite do piloto](identidade-analitica-piloto.md), [vitrine](vitrine-visual-publica.md). Acervo externo: `../../../docs/crm/identidade-analitica/README.md`.

## 1. Diagnóstico que fundamenta o plano

Inspeção em 2026-10-01; checkout `main`, base `b1de2084`, com alterações locais. Esta é uma fotografia documental, não certificação de produção.

| Área | Evidência no owner | Situação |
|---|---|---|
| Contrato visual | `DESIGN.md`, tokens e quatro telas aprovadas | Especificado; revisão 2.1 concilia aprovação posterior da 08A e status da vitrine |
| Componentes | Inventário T/S/C/D/F existente e três exploded | Análise preservada; exploded ainda requer avaliação explícita |
| Vitrine | `app/design-agrelli`, `public/design-agrelli` | Implementada separadamente; usa os 21 módulos de `components/ui`, com CSS local e demonstrações sintéticas |
| Fundamentos operacionais | `app/globals.css` | Ainda Sage/greige; a paleta local da vitrine não migrou os tokens do aplicativo |
| Shell operacional | `app/app/_components/AppShell.tsx` | Ainda composição anterior; header dentro da coluna de conteúdo, sem a topologia integral nova |
| Marca operacional | `components/branding/MarcaDoProduto.tsx`, `lib/branding/desenho.ts`, `app/icon.tsx`, `app/manifest.ts` | Desenho e ícone anteriores; pacote 08A preparado, integração pendente |
| Comportamento | Hooks, guards, navegação, tema e sidebar existentes | Devem ser preservados e usados como contratos de regressão |
| Prova visual | Capturas e verificação da vitrine no acervo | Não prova telas autenticadas migradas; validação responsiva completa segue pendente |

**Resposta à pergunta de partida:** o DESIGN está formalizado, mas não está integralmente implementado no CRM operacional. A vitrine demonstra a direção; não substitui a migração. O plano é apresentado agora para aprovação, sem tratar uma premissa ainda não cumprida como verdadeira.

## 2. Regra de dependência obrigatória

**Fundamentos → primitives → componentes compostos → shell → composições de feature → páginas → ativação geral.**

Uma tela não pode antecipar uma solução de base ainda não definida. Um ajuste recorrente volta ao componente ou token proprietário; não vira override por página. A análise existente permanece como índice de rastreabilidade, sem criar pastas `atomic/compound/enhanced` concorrentes apenas por nomenclatura.

Cada item deverá registrar: owner, consumidores, API preservada, estados reais, dependências, referência visual, evidência e situação (`planned`, `implemented`, `verified`). Captura sintética identifica explicitamente seu caráter. Não usar uma imagem aprovada como prova de comportamento.

A lista de tarefas abaixo está **inteiramente pendente**. Artefatos preexistentes são entradas, não tarefas concluídas desta migração.

## 3. Estratégia de instalação e reversão suave

1. Trabalhar no checkout e no fluxo oficial de build/instalação já adotados pelo CRM. Não criar clone, segundo runtime, servidor ou pacote na raiz.
2. Introduzir seleção visual interna **legado / analítico**, com padrão legado durante a transição. Proposta: configuração de servidor validada pelo mecanismo de ambiente existente (`lib/env.ts`), propagada explicitamente ao shell. O nome final da opção será definido e documentado na fase 0; não é parâmetro público que conceda permissões.
3. Separar versão visual da preferência `light/dark/system`. Manter armazenamento, script pré-hidratação e `data-theme` atuais. O SSR e a primeira renderização cliente devem concordar.
4. Ativar o piloto como conjunto coerente de shell + Inbox. Fora do conjunto liberado, manter a composição antiga. Resolver o escopo também durante navegação cliente; não remontar o conteúdo a cada alternância de tema nem perder filtros/rascunhos. O mecanismo não pode duplicar listeners ou árvores de Inbox.
5. Primitives mantêm contratos e aparência legada fora do escopo novo. CSS de base analítico deve alcançar os portals autorizados; um seletor só no wrapper da página é insuficiente. Auditar dialogs, sheets, menus, tooltips e toasts, inclusive os abertos sobre outro overlay.
6. Fontes, tokens e geometria novos só atingem consumidores liberados. Overrides explícitos de branding continuam com a precedência contratada. Sem `!important` para atropelar o resolvedor.
7. Reverter pela mesma configuração ao visual legado, pelo fluxo normal do serviço existente. Se a configuração exigir rebuild/restart, documentar isso: não prometer reversão instantânea. Ensaiar em ambiente autorizado antes da ativação operacional.
8. Manter o legado apenas durante a transição, com critério de remoção na fase 7. Não manter duas implementações de regras de negócio.

**Marca e favicon:** são uma trilha da base, mas metadata e ícones da instalação têm alcance global. Preparar e validar cedo; ativar globalmente somente no gate correspondente. Não aplicar favicon estático que ignore `marcaDaSaida`, nem alterar a marca upstream de toda instalação por inferência. A 08A é a marca padrão aprovada para Agrelli; fixtures de instalação/organização personalizada precisam continuar corretas.

**Backup solicitado no plano original (dispensado em 02/10/2026 para aquela execução):** a proposta previa medir as fontes afetadas, incluindo trabalho local, e apresentar caminho exato, tamanho, conteúdo, retenção, restauração e limpeza. Nenhuma cópia foi criada. A política da raiz continua exigindo aprovação específica para qualquer backup novo. Não copiar segredos, banco, dependências, cache ou sessões. Git sozinho não preserva arquivos não rastreados.

## 4. Fases e entregas

### Fase 0 — fechar o contrato e preparar a execução

Checklist histórico. Exploded foram aprovados; o backup desta execução foi dispensado expressamente. O gate original abaixo registra a forma inicial e não é uma ordem de copiar ou um bloqueio pendente da retomada.

**Entradas:** DESIGN, mapa, telas aprovadas, exploded, 08A e checkout atual.

- [ ] Avaliar as três pranchas exploded e incorporar correções em DESIGN/mapa; marcar a aprovação sem apagar o histórico.
- [ ] Reconfirmar branch/status/worktrees e atribuir alterações locais por arquivo, sem stash/reset/clean. Verificar regras locais antes de editar cada owner.
- [ ] Completar censo de consumidores de `globals.css`, `components/ui`, fontes, ramps `accent/neutral`, branding e metadata, incluindo login/onboarding/admin, páginas públicas e `/design`.
- [ ] Registrar mecanismo exato de ativação/reversão, rotas do piloto, arquivos novos estritamente necessários e fixtures autorizadas. Verificar como conservar estado ao entrar/sair do piloto.
- [ ] Delimitar e submeter o backup nos termos acima; preparar comparação anterior com fixtures e estados equivalentes, sem navegar dados protegidos por inferência.
- [ ] Registrar baseline dos checks pertinentes e falhas preexistentes, sem corrigi-las fora de escopo ou apresentá-las como regressões novas.

**Saída e gate originais:** censo e decisões anexados ao mapa/plano, contrato revisado, decisão sobre backup e reversão definida antes da alteração operacional. Naquela execução, a decisão foi a dispensa explícita; para trabalho novo, seguir as tarefas OpenSpec e os gates aplicáveis.

### Fase 1 — fundamentos, incluindo marca

**Owners:** `app/globals.css`, `app/layout.tsx`, `app/design/lib/fonts.ts`, `lib/ui/icons.ts`, `lib/theme.tsx`, `lib/branding/{css,resolve,desenho,saida}.ts`, `components/branding/MarcaDoProduto.tsx`, `app/icon.tsx`, `app/manifest.ts`.

- [ ] Criar fonte compartilhada de tokens analíticos e aliases Tailwind/shadcn, aproveitando a especificação existente. Fazer a vitrine consumir a mesma fonte, evitando três paletas independentes em JSON/CSS/runtime.
- [ ] Definir tipografia compartilhada Inter e Plex Mono, espaçamento, raios, densidade, foco, camadas e movimento reduzido. Não importar uma página dentro de componentes compartilhados.
- [ ] Integrar tokens com a especificidade real do resolvedor de marca, inclusive CSS por organização e portals. Preservar provider, preferência e script de tema atuais.
- [ ] Integrar a geometria 08A pelo owner de branding, usando SVG completo em áreas amplas e símbolo em áreas compactas. Manter proporção 587.245:100, letras em contornos e nome acessível resolvido.
- [ ] Preparar ícones/metadata nos tamanhos aprovados, mantendo caminho dinâmico e overrides existentes; ensaiar Agrelli, organização personalizada e instalação personalizada. Não carregar logos remotos no servidor por conveniência.
- [ ] Demonstrar fundamentos e marca nos dois temas na vitrine, com valores computados e comparações legadas fora do escopo.

**Gate:** aprovação da base visual; contraste dos pares efetivamente renderizados, ausência de vazamento de tema/marca, SSR sem divergência e fontes reais carregadas. Tokens propostos com contraste calculado não bastam para fechar este gate.

### Fase 2 — primitives reais, sem telas novas

**Owner:** `components/ui`; consumidores demonstrados em `app/design-agrelli/_components`.

| Ordem | Módulos existentes | Provas essenciais |
|---|---|---|
| 2.1 estrutura | `card`, `separator`, `scroll-area`, `skeleton`, `avatar` | superfície, overflow, loading, fallback de avatar, movimento reduzido |
| 2.2 controles | `button`, `input`, `textarea`, `label`, `switch`, `select` | tamanhos, estados suportados, label/erro, teclado, disabled/readonly/busy quando aplicável |
| 2.3 informação | `badge`, `tabs`, `table` | semântica, ativo/foco, status textual, dados longos, scroll local |
| 2.4 overlays | `dialog`, `alert-dialog`, `sheet`, `popover`, `dropdown-menu`, `tooltip`, `sonner` | portal, tema, camadas, foco inicial/retorno, Escape, anúncios |

- [ ] Revisar APIs, refs, `asChild`, variants e consumidores antes de alterar estilos. Não trocar primitives acessíveis por divs.
- [ ] Mostrar cada módulo real isolado, estados pertinentes lado a lado, claro/escuro, tamanhos e limites; completar a vitrine existente em vez de construir outro catálogo.
- [ ] Conferir legado e analítico com os mesmos props. Acrescentar testes apenas para comportamento/contratos novos ou regressões relevantes, sem snapshots que só espelhem CSS.

**Gate:** todos os 21 módulos inventariados e avaliados, inclusive overlays; nenhuma página pode precisar de cópia local para corrigir o primitive. Anexar revisão visual à rastreabilidade do mapa.

### Fase 3 — componentes compostos reutilizáveis

**Owners:** composições atuais em `components/shell`, `components/inbox` e seus consumidores; localizar owner real de formulários/tabelas antes de qualquer extração.

- [ ] Compor campo com label/helper/erro, grupos de ações, filtros, estados vazio/erro/carregamento e linhas de dados onde já houver uso recorrente. Extrair apenas repetição comprovada.
- [ ] Ajustar ferramentas globais: `SearchTrigger`, `CommandPalette`, `TenantSwitcher`, `SeletorDeIdioma`, `AlertsBell`, `UserMenu` e `components/theme/theme-toggle.tsx`.
- [ ] Demonstrar nomes longos, múltiplos estados, permissões e conteúdo sintético; preservar handlers e contratos de dados.
- [ ] Documentar encaixes, densidade e hierarquia entre composição e primitive. Não antecipar regra de conversa no shell ou inventar operação em lote.

**Gate:** composições aprovadas usando exclusivamente a base validada; ações e estados acessíveis sem estilos corretivos nas páginas.

### Fase 4 — template estrutural e navegação

**Owners:** `components/shell/{TopBar,Sidebar,MobileSidebar,VersionFooter,NavHub}.tsx`, `app/app/_components/AppShell.tsx`, `app/app/layout.tsx`, `lib/navigation/{catalogo,registry,interface}.ts`; preservar `app/actions/shell/toggleSidebar.ts`.

- [ ] Montar header integral 64px, sidebar 224/64, conteúdo flexível e footer condicional, considerando banners existentes e rolagens locais.
- [ ] Projetar cinco módulos a partir do catálogo/presets/permissões atuais; preservar hubs, deep-links, rota mais específica e destinos menos frequentes.
- [ ] Manter persistência atual de sidebar; provar drawer, trilho, tooltips por foco e controles globais. Não resetar preferência desktop ao entrar no mobile.
- [ ] Demonstrar o template com conteúdo sintético antes de ligá-lo ao Inbox. Validar navegação cliente e resolução de escopo nos dois sentidos.

**Gate:** shell aprovado aberto/fechado e claro/escuro, sem destino perdido, overflow de página ou controle inalcançável. Aqui o template está pronto para integração, ainda não é uma feature funcional migrada.

### Fase 5 — piloto funcional Inbox

**Owners:** `components/inbox/InboxLayout.tsx`, `InboxFilters`, `ConversationList`, `ConversationListItem`, `ConversationHeader`, `ChatThread`, `MessageBubble`, `NoteCard`, `Composer.tsx`, `composer/`, `CRMSidePanel`, `RetentionNotice`, `JanelaFechadaAviso`, `JanelaSelo` e páginas consumidoras atuais.

- [ ] Aplicar primeiro filtros/listas, depois conversa/contexto, depois composer e feedback de canal. Reusar bases aprovadas; preservar hooks, listeners, handlers e regras de envio.
- [ ] Adaptar colunas por área disponível, contexto em Sheet e lista/conversa mobile, sem perder seleção, URL, rascunho, scroll ou foco.
- [ ] Cobrir estados preenchido/vazio/loading/erro/sem resultado/sem acesso, unread, readonly, conversa fechada, janela de canal, citação e mídia com fixtures.
- [ ] Executar a [matriz do piloto](identidade-analitica-piloto.md), comparar com referências e ensaiar reversão antes de pedir ativação operacional.

**Gate:** aprovação visual e regressões funcionais pertinentes verificadas em ambiente autorizado. Capturas vazias não validam composer/realtime. Não enviar mensagens reais nem criar dados comerciais para obter prova.

### Fase 6 — expansão por famílias

Cada lote repete: inventário de páginas/consumidores → composição → fixture → comportamento → comparação → aprovação para ativar. Fechar um lote antes do seguinte; defeito de base retorna à fase proprietária.

| Lote | Conteúdo | Limite principal |
|---|---|---|
| 6.1 Jornada | Jornada e superfícies de análise autorizadas | só métricas contratadas; observação técnica não vira lead/conversão |
| 6.2 Comercial | CRM, funis, listas, detalhes e kanban existentes | preservar ações, campos, filtros e permissões; sem funcionalidades inferidas da imagem |
| 6.3 Atendimento restante / Inteligência | canais e ferramentas atuais | preservar estados de integração e regras de acesso |
| 6.4 Administração do tenant | hubs, configurações, formulários e tabelas | sem confundir papel tenant com plataforma |
| 6.5 Entrada e plataforma | login, onboarding, superfícies públicas e admin autorizado | inventário próprio, branding por instalação e guards intactos |

**Gate por lote:** lista explícita de rotas incluídas/excluídas e evidência. As quatro pranchas aprovadas não cobrem automaticamente todas as telas do CRM. Se uma superfície exigir nova composição visual, apresentar proposta antes de implementá-la; manter fundamentos aprovados.

### Fase 7 — consolidação e instalação final

- [ ] Tornar analítico o padrão somente após cobertura de todos os consumidores e aprovação para ativação. Ligar metadata/favicon global na instalação Agrelli com readback de tamanhos, marca e cache.
- [ ] Reconciliar `/design` e `/design-agrelli`: um catálogo canônico de componentes reais; manter conceitos/capturas históricos identificados. Definir destino da rota antiga preservando acesso/documentação, sem abrir outras rotas protegidas.
- [ ] Remover branches visuais, CSS legado e opções temporárias apenas após confirmar ausência de consumidores. Preservar atribuições/licenças e histórico documental.
- [ ] Atualizar documentação proprietária conflitante, instruções de configuração, checklist de instalação e comprovantes. Não declarar que o redesign elimina obrigações do upstream.
- [ ] Executar build/checks finais coordenados com o serviço existente; instalação/deploy continuam exigindo autorização específica. Comprovar URL/processo/versão efetivos quando essa operação ocorrer.
- [ ] Limpar temporários produzidos e tratar backup segundo retenção autorizada, verificando dados únicos e consumidores antes de remover qualquer arquivo.

**Gate final:** distinção explícita entre código implementado, verificado localmente e comprovado na instalação. Só encerrar a migração após readback pertinente e limpeza autorizada; não chamar build verde de prova de produção.

## 5. Verificação e reversão por etapa

A execução usa comandos do `package.json` do CRM, nunca um package manager na raiz. Antes de rodar E2E, conferir fixtures, destino e efeitos; o ambiente isolado precisa estar autorizado.

- Base/primitives: `pnpm typecheck`, `pnpm lint`, testes pertinentes de tema/branding/componentes e browser da vitrine. Selecionar unitários pelo runner/configuração existente, não por configuração improvisada.
- Shell/piloto: `pnpm gov:verify`, regressões de navegação/sidebar/Inbox, prova browser e E2E pertinente via `pnpm test:e2e` no ambiente autorizado. Detalhes e testes existentes no aceite do piloto.
- Fechamento de lote: executar checks afetados e comparação da matriz; ampliar testes só diante de novo risco/mudança. `pnpm build` nos marcos de integração, coordenando cache/processo; não interromper o servidor por conveniência.
- Banco: nenhuma migração prevista; não rodar reset, importação ou `test:db` para validar estilo.

Evidência de UI: tema, viewport, sidebar, papel sintético, estado, rota, comparação, medidas DOM, resultado e limitação. Cobrir 390/768/1024/1280/1440/1920, zoom 200%, teclado e `system`. Não repetir todo o produto a cada primitive; repetir matriz completa nos gates de shell, piloto e fechamento.

**Interromper avanço e reverter ativação** se houver perda de acesso/rota, foco inacessível, envio ou rascunho regressivo, marca incorreta, vazamento visual fora do piloto, divergência SSR ou overflow que impeça uso. Registrar causa e corrigir na camada proprietária. Reversão visual não desfaz ações comerciais; por isso provas usam fixtures e não produção.

## 6. Decisões solicitadas e acompanhamento

Registro da solicitação original. O [PRD](identidade-analitica/PRD.md#atualização-de-aprovação-visual) registra a aprovação dos exploded e a dispensa de backup daquela execução. A proposta de backup abaixo continua histórica; o quadro de estado atual é o [OpenSpec](../../openspec/changes/concluir-identidade-analitica/tasks.md).

Aprovar este plano significa concordar com **base primeiro**, evolução no aplicativo atual, seleção visual temporária, Inbox como piloto e expansão em lotes. A aprovação visual dos exploded e as condições específicas do backup continuam gates próprios antes da edição operacional; não são presumidas pela aprovação da direção Analítico ou da logo.

O plano e o mapa permanecem no repositório do CRM; imagens e capturas ficam em `agrelli/docs/crm/identidade-analitica/`. Evidências futuras devem usar subpastas por fase dentro desse acervo, sem cópia de dados privados. A raiz não tem Git: a persistência local das imagens não equivale a versionamento.

| Marco | Estado em 2026-10-01 |
|---|---|
| Direção Analítico e quatro telas | aprovado anteriormente |
| Marca vetorial 08A e proporções | aprovado anteriormente; assets preparados |
| Vitrine pública | implementada; não prova migração operacional |
| DESIGN 2.1, mapa e este plano | plano aprovado; PRD/SDD/tarefas em execução conforme quadro vivo |
| Exploded, condições de backup, execução fases 0–7 | pendentes nos respectivos gates |
| Instalação final / produção | não executada |

Na rodada de elaboração deste plano foram feitas apenas inspeção e alterações documentais. Não foram alterados componentes, tokens do runtime, credenciais, banco ou processos; não foram criados backups nem executados testes do aplicativo para este plano.

Atualização de execução: o proprietário solicitou PRD/SDD/tasks e trabalho paralelo. O quadro TASKS registra a fase 0 realizada e os gates pendentes. Uma dispensa explícita do backup pelo proprietário substitui esse gate; não foi presumida. O escopo/tamanho vigente da proposta está no BASELINE, sem cópia realizada.
