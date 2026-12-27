# agrelli-navegacao-analitica Specification

## Purpose

Preservar a navegação lateral da opção 02, a autoridade do catálogo e a continuidade de foco, preferência e conteúdo no shell do CRM.

## Requirements

### Requirement: NAV-CATALOGO — Sidebar unificada e rota ativa por catálogo

O shell MUST projetar os módulos e destinos a partir de catálogo, papéis e presets existentes; Administração tenant não concede plataforma. A opção 02 coloca navegação principal na sidebar, conserva hubs e links profundos, distingue clique no link e expansão, e deixa breadcrumb e ferramentas no header. Fontes: DESIGN §5, SDD-07, SIDEBAR-02 e `lib/navigation/analytic.ts`, `components/shell/AnalyticNavigation.tsx`, `components/shell/AnalyticChrome.tsx`.

Rule: BR-IA-NAV-CATALOGO
Decision: approved

#### Scenario: Destino específico e hub alcançável
Scenario ID: AC-IA-NAV-ESPECIFICO
- **WHEN** um papel autorizado abre `/app/settings/tenant/pipelines` ou navega de lista para detalhe com a mesma entrada ativa
- **THEN** a projeção usa o caminho mais específico e preserva Comercial, mostra um único destino atual no menu, abre a seção da rota e mantém acesso ao hub aplicável.

#### Scenario: Preset ou papel exclui destino
Scenario ID: AC-IA-NAV-NEGADO
- **WHEN** o destino de entrada do módulo é excluído do preset ou o administrador do tenant não tem autoridade de plataforma
- **THEN** a sidebar usa o primeiro destino permitido, omite grupos vazios e não revela destinos proibidos nem substitui guard de backend.

### Requirement: NAV-FRAME — Geometria, foco e preferência da sidebar

O frame MUST usar sidebar 248/64 px no desktop e header contextual de 64 px, sem padding compensatório duplicado. Abaixo de 1024 px usa drawer com a mesma hierarquia; cookie e ação existentes mantêm o recolhimento. Mudar estado visual preserva a árvore. DESIGN §§5–6 e SDD-07; owners: `AnalyticShellFrame.tsx`, `analytic-shell.css`, `AppShell.tsx` e `toggleSidebar.ts`.

Rule: BR-IA-NAV-FRAME
Decision: approved

#### Scenario: Trilho com foco e preferência durável
Scenario ID: AC-IA-NAV-TRILHO
- **WHEN** no desktop se recolhe a sidebar, abre-se um módulo do trilho por teclado e pressiona-se Escape
- **THEN** o menu fecha e devolve foco, o conteúdo não perde rascunho pelo recolhimento, e ao recarregar a preferência segue em 64 px.

#### Scenario: Drawer não vira segunda navegação desktop
Scenario ID: AC-IA-NAV-DRAWER
- **WHEN** a área passa de desktop para viewport abaixo de 1024 px
- **THEN** o drawer substitui visualmente a sidebar, permite alcançar os mesmos destinos autorizados, não duplica o seletor de organização e não apaga a escolha de desktop ao voltar.
