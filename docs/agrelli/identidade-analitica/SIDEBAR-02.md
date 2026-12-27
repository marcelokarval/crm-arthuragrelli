# Sidebar unificada — opção 02

Aprovada pelo proprietário em 2026-10-02. Implementação integrada e validação focada concluída no checkout existente. Contrato DESIGN.md 2.2 e instruções AGENTS.md atualizados.

## Escopo

- Menus/submenus na sidebar, breadcrumb e ferramentas no header.
- 248/64 px; drawer abaixo de1024; mesma projeção do catálogo e guards.
- Marca/organização no topo lateral, sem duplicar controles; preferências atuais preservadas.
- Nenhum schema, contrato de dados, mensagem ou operação comercial alterado.

## Ownership e sistema vivo

Entrada: registry/catalogo filtrados por papel/preset, pathname e cookie existente. Projeção: lib/navigation/analytic.ts. Consumidores: AnalyticNavigation, AnalyticChrome, AnalyticShellFrame e AppShell; vitrine usa os mesmos componentes com dados sintéticos. Saída: navegação para rotas proprietárias e estado visual de expansão. Registro comercial novo: nenhum, mudança apresentacional. Persistência: ação toggleSidebar existente. Retorno: aria-current, foco e breadcrumb refletem destino; drawer fecha na navegação. Expansão não dispara mutação de negócio. Mapa interface-por-vinculo.architecture.json atualizado sem alterar arestas de autorização.

## Prova

- `pnpm typecheck`: exit0 após integração e correção de navegação por pathname completo.
- `pnpm lint`: exit0, zero erros/360 warnings, mesma contagem baseline.
- `pnpm release:conferir`: exit0, modo somente conferência; nenhuma release publicada.
- `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run components/shell/AnalyticNavigation.test.tsx components/shell/AnalyticShellFrame.test.tsx app/app/_components/AppShell.test.tsx lib/navigation/analytic.test.ts lib/theme.test.tsx tests/unit/controle-decorativo.test.ts --maxWorkers=3`: **120 testes / 6 arquivos aprovados**.
- Revisão independente: um achado sobre lista→detalhe com mesmo activeHref corrigido por routePathname completo; caso coberto em teste.
- Browser autenticado: sidebar248/header64 sem módulos no header; recolhida64 persistiu após reload. Popover Comercial abriu destinos permitidos; Escape fechou e devolveu foco ao botão Comercial. Clique no módulo Comercial navegou /app/crm e abriu o grupo correto; retorno a Atendimento restaurou Inbox/breadcrumb.
- 390px: sidebar desktop oculta, drawer320 com os cinco módulos e submenus, header64 e nenhum overflow horizontal. 768px: drawer substitui sidebar; sem overflow. 1280/1440: sidebar desktop e ferramentas sem overflow.
- Claro/escuro conferidos; Sistema restaurado, sidebar deixada aberta. TenantSwitcher condicionado ao viewport; teste confirma montagem única no drawer. Marca explícita da instalação preservada.
- Imagens reais: `../../../../docs/crm/identidade-analitica/09-sidebar-unificada/implementacao/` na raiz física do workspace, arquivos desktop-dark.png, desktop-light.png, rail-popover-light.png, mobile-dark.png. Não são as pranchas geradas.

## Limites desta revisão

Scanners globais de espanhol/tokens executados separadamente: 15/18 testes passaram, 3 reprovaram em arquivos concorrentes de `app/app/journey/fingerprint/explorer/` (tradução Total; rounded/outline-none). A tradução Organizações introduzida nesta revisão foi corrigida. Nenhum scanner foi enfraquecido ou excluído. Esses resultados não invalidam os 120 testes focados, mas impedem declarar a suíte integral verde. Build e suíte integral não foram repetidos para esta alteração delimitada; provas de domínio/realtime/envio permanecem fora do escopo. Sem mudança de servidor, instalação, banco, backup, commit ou deploy nesta revisão.

### Marca 08A ativada — 2026-10-02

Agrelli Local sem URL de logo passa a exibir a assinatura vetorial aprovada; outras marcas e URLs explícitas permanecem preservadas. Símbolo cobalto fixo, nome adaptado a claro/escuro, trilho com símbolo de 32px. Favicons 16/32/48/64, Apple 180 e aplicativo 192/512 conferidos por dimensões e igualdade de bytes no servidor local. 30 testes de branding passaram; screenshots em `../../../../docs/crm/identidade-analitica/09-sidebar-unificada/implementacao/marca-08a-{light,dark}.png`.
