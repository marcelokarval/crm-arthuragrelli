# Inventário de consumidores — Identidade Analítica

Data: 2026-10-01. Inspeção estática do checkout `main`, HEAD `b1de2084`, com alterações locais e arquivos não rastreados preexistentes. Um worktree identificado no próprio checkout. Não é snapshot imutável nem prova de produção. Esta entrega altera somente este documento.

Autoridade visual: [DESIGN.md](../../../DESIGN.md). Sequência: [migração base primeiro](../identidade-analitica-migracao.md); IDs históricos: [mapa de componentes](../identidade-analitica-componentes.md). Este inventário acrescenta consumidores e riscos, sem duplicar o contrato de valores.

## Método e limites

Censo em `app`, `components`, `hooks`, `lib`: arquivos `.ts/.tsx/.css`, excluindo `*.test.ts` e `*.test.tsx`; busca textual de imports literais `@/components/ui/<módulo>` com aspas simples/duplas. Contagens indicam arquivos consumidores diretos, não instâncias renderizadas, cobertura, imports relativos ou dependências transitivas. Incluem exemplos/vitrines e comentários se houver a expressão literal. `page.tsx` é contado por arquivo, incluindo route groups e segmentos dinâmicos; não é quantidade de URLs concretas. Fontes e fixtures foram lidas sem `.env*`, dados reais ou banco. Não há instrução adicional AGENTS/CLAUDE nas subárvores app/components/docs/agrelli pesquisadas.

## Fundamentos e alcance global

| Owner | Consumidores e fronteira | Pendência da base |
|---|---|---|
| `app/globals.css` | Importado em `app/layout.tsx`; toda página herda o layout raiz. Aliases shadcn e ponte Tailwind 4; blocos de tema claro/escuro e escopo claro. | Integrar tokens sem afetar superfícies não liberadas; preservar aliases. |
| `app/layout.tsx` | Tema pré-hidratação, fontes, providers, CSS de instalação, metadata e Toaster de todas as rotas. | Fonte central e seleção visual precisam concordar em SSR/cliente. |
| `app/design/lib/fonts.ts` | Catálogo legado define nove famílias, incluindo Atkinson/Plex; não é owner adequado para imports compartilhados operacionais. | Extrair fonte compartilhada apenas no estágio autorizado; preservar variantes históricas necessárias. |
| `app/design-agrelli/page.tsx` | Instância Inter própria; studio.css e overlays recebem classe de fonte. | Fazer vitrine consumir a base aprovada; fonte da vitrine não prova fonte no CRM. |
| `lib/theme.tsx` e `components/theme/theme-toggle.tsx` | Preferência light/dark/system e atributo `data-theme`; armazenamento `deskcomm-theme` no script raiz. | Não substituir provider nem misturar preferência com versão visual. |
| `lib/branding/css.ts` | Instalação em `:root:root`; organização em `body:has([data-marca-org])`; tema escuro descendente. `app/app/layout.tsx` entrega marcador e CSS. | Instalação/organização não disputam só especificidade: declaração no body ganha por proximidade de herança. Integrar papéis e testar saída do escopo na navegação. |
| `lib/branding/{resolve,desenho,icone,saida,regua-do-produto}.ts` | `MarcaDoProduto`, ícone dinâmico, manifest, cores do navegador e saídas fora do DOM. | Integrar 08A sem ignorar overrides, nome acessível, proporção ou resolvedor. |

## 21 primitives e consumidores diretos

| Módulo em `components/ui/` | Arquivos consumidores | Exemplos de consumidores |
|---|---:|---|
| `alert-dialog.tsx` | 21 | `app/app/ai/agents/[id]/_components/PublishConfirmDialog.tsx`, `app/app/ai/agents/[id]/_components/VersionHistory.tsx`, `app/app/ai/agents/_components/AgentRowMenu.tsx` |
| `avatar.tsx` | 5 | `app/design-agrelli/_components/data-specimens.tsx`, `components/inbox/ConversationListItem.tsx`, `components/shell/UserMenu.tsx` |
| `badge.tsx` | 88 | `app/admin/(protected)/audit/[entryId]/_client.tsx`, `app/admin/(protected)/inbox/_components/AdminThread.tsx`, `app/admin/(protected)/inbox/_components/InboxList.tsx` |
| `button.tsx` | 222 | `app/403/page.tsx`, `app/500/page.tsx`, `app/503/page.tsx` |
| `card.tsx` | 84 | `app/403/page.tsx`, `app/500/page.tsx`, `app/503/page.tsx` |
| `dialog.tsx` | 39 | `app/app/ai/agents/[id]/_components/VersionHistory.tsx`, `app/app/ai/agents/_components/RenameAgentDialog.tsx`, `app/app/ai/credentials/_components/AddCredentialDialog.tsx` |
| `dropdown-menu.tsx` | 13 | `app/app/ai/agents/_components/AgentRowMenu.tsx`, `app/app/contacts/_client.tsx`, `app/app/team/_components/TeamInvitesClient.tsx` |
| `input.tsx` | 89 | `app/admin/(protected)/google/_form.tsx`, `app/admin/(protected)/inbox/_components/InboxList.tsx`, `app/admin/(protected)/marca/_form.tsx` |
| `label.tsx` | 90 | `app/admin/(protected)/google/_form.tsx`, `app/admin/(protected)/marca/_form.tsx`, `app/admin/(protected)/tenants/new/_form.tsx` |
| `popover.tsx` | 6 | `app/app/ai/followups/[id]/_components/TriggerConfigControl.tsx`, `app/design-agrelli/_components/overlay-specimens.tsx`, `components/admin/audit/AuditFiltersAdmin.tsx` |
| `scroll-area.tsx` | 1 | `app/design-agrelli/_components/data-specimens.tsx` |
| `select.tsx` | 55 | `app/admin/(protected)/inbox/_components/InboxList.tsx`, `app/admin/(protected)/incidents/_client.tsx`, `app/admin/(protected)/lgpd/_client.tsx` |
| `separator.tsx` | 5 | `app/admin/(protected)/incidents/[id]/_client.tsx`, `app/admin/(protected)/tenants/[id]/layout.tsx`, `app/admin/(protected)/users/[id]/_client.tsx` |
| `sheet.tsx` | 15 | `app/app/agenda/_client.tsx`, `app/app/ai/agents/[id]/_components/RunDetailDrawer.tsx`, `app/app/ai/followups/[id]/_components/FlowCanvas.tsx` |
| `skeleton.tsx` | 55 | `app/admin/(protected)/audit/[entryId]/_client.tsx`, `app/admin/(protected)/dashboard/_client.tsx`, `app/admin/(protected)/incidents/[id]/_client.tsx` |
| `sonner.tsx` | 1 | `app/design-agrelli/_components/overlay-specimens.tsx` |
| `switch.tsx` | 18 | `app/app/ai/agents/[id]/_components/AgentForm.tsx`, `app/app/ai/agents/[id]/_components/PainelDeSeguranca.tsx`, `app/app/ai/agents/[id]/_components/PainelDoOperador.tsx` |
| `table.tsx` | 21 | `app/admin/(protected)/users/[id]/_client.tsx`, `app/app/ads/meta/_components/TabelaDeCampanhas.tsx`, `app/app/ai/agents/[id]/_components/RunsTable.tsx` |
| `tabs.tsx` | 12 | `app/app/ai/agents/[id]/_components/AgentTabs.tsx`, `app/app/ai/cases/_components/CaseList.tsx`, `app/app/ai/followups/page.tsx` |
| `textarea.tsx` | 36 | `app/app/ai/agents/[id]/_components/AgentForm.tsx`, `app/app/ai/agents/[id]/_components/TestPanel.tsx`, `app/app/ai/cases/_components/CaseReplyPanel.tsx` |
| `tooltip.tsx` | 6 | `app/app/ai/credentials/_components/CredentialCard.tsx`, `app/design-agrelli/_components/overlay-specimens.tsx`, `components/admin/AdminShell.tsx` |

As contagens incluem a vitrine atual; `scroll-area` e o wrapper `sonner` têm somente consumidor direto na vitrine neste censo. O layout raiz importa `Toaster` diretamente de `sonner`, portanto migrar `components/ui/sonner.tsx` isoladamente não cobre os avisos operacionais. O wrapper usa `next-themes`, enquanto a aplicação usa `lib/theme.tsx`: unificar a integração exige prova dos dois temas.

## Portals e camadas

Sete módulos Radix têm Portal: `alert-dialog`, `dialog`, `dropdown-menu`, `popover`, `select`, `sheet`, `tooltip`. O owner é `components/ui/<nome>.tsx`; montam no body por padrão. `components/shell/OrganizationTransitionProvider.tsx` também usa `createPortal`. Há ainda a superfície Sonner no layout raiz.

`app/design-agrelli/_components/overlay-specimens.tsx` passa classe `ag-review`, classe de fonte e `data-theme` às superfícies da demonstração. Isso resolve a amostra local, mas não comprova que menus operacionais herdam a seleção visual do piloto. Planejar explicitamente popup sobre dialog, scrim, toast, foco/retorno e Escape; evitar afirmar que z-index isolado resolve contextos de empilhamento.

## Composições principais e dependência de base

| Família | Owners reais | Contratos a preservar |
|---|---|---|
| Shell e ferramentas | `app/app/_components/AppShell.tsx`; `components/shell/{TopBar,Sidebar,MobileSidebar,NavHub,VersionFooter,SearchTrigger,CommandPalette,TenantSwitcher,SeletorDeIdioma,AlertsBell,UserMenu,OrganizationTransitionProvider}.tsx`; `components/theme/theme-toggle.tsx` | Catálogo/presets/papéis, busca, organização, idioma, avisos, preferência de sidebar. Ação em `app/actions/shell/toggleSidebar.ts`. |
| Inbox: layout/lista | `components/inbox/{InboxLayout,InboxFilters,ConversationList,ConversationListItem,InboxKeyboardShortcuts}.tsx` | Seleção/deep-link, abas/contadores, paginação, filtros, unread, J/K e readonly. |
| Inbox: conversa/contexto | `components/inbox/{ConversationHeader,ChatThread,MessageBubble,NoteCard,CRMSidePanel,ContactTagsEditor,ConversationTagsEditor}.tsx` | Mesmos dados, autoria, contexto, notas, mídia, permissões e realtime. |
| Inbox: ações/overlays | `components/inbox/{Composer,ReassignDialog,ShortcutsHelpDialog,SnoozeButton,RetentionNotice,JanelaFechadaAviso,JanelaSelo}.tsx`; `components/inbox/composer/` e `components/inbox/media/` | Rascunhos, citação, anexos, janela de canal e bloqueios; nenhuma mensagem real nesta etapa. |
| Branding | `components/branding/{MarcaDoProduto,CampoDeLogo,TiraDeTons}.tsx`; formulários `app/app/settings/marca/_form.tsx`, `app/admin/(protected)/marca/_form.tsx` | Preview, override, validação e ausência de divergência SSR. |
| Administração/plataforma | `components/admin/{AdminShell,AdminSidebar}.tsx` | Guard próprio, navegação/branding; não confundir com papel admin do tenant. |

## Conflitos concretos a resolver na camada proprietária

| Fonte | Achado estático | Consequência |
|---|---|---|
| `app/globals.css` | Rampas Sage/greige, sombras legadas, `--ring` ligado a stops accent; vários blocos repetem aliases por tema. | Alterar apenas :root deixa escopos explícitos/dark inconsistentes. |
| `components/ui/button.tsx` | `destructive` usa `bg-error text-white`; link e hover usam accent bruto; foco `accent-500`; active translate e shadows. | Tokens novos de erro, link e foco não migram estes usos automaticamente; preservar variants, aliases e asChild. |
| `components/ui/{input,textarea,badge}.tsx` | Usos diretos de `accent-500`. | Auditar foco/contraste dos consumidores, sem substituir por um hex local. |
| `components/ui/card.tsx` | `rounded-lg` e `shadow-xs`; headers/content com padding local. | Revisar aparência/densidade no primitive antes de corrigir cada página. |
| `components/ui/{dialog,alert-dialog,sheet,popover,dropdown-menu,select,tooltip}.tsx` | Classes de overlay, sombra e camada na implementação de cada primitive. | Centralizar papéis de overlay respeitando contrato Radix, refs e APIs. |
| `components/shell/TopBar.tsx` | `h-14`, `bg-background/95`, `backdrop-blur`; header dentro da coluna no AppShell. | Nova altura/topologia exige coordenar cálculo do conteúdo. |
| `components/inbox/InboxLayout.tsx` | `calc(100dvh-3.5rem-2*var(--space-6))`; colunas por breakpoints md/xl/2xl. | Header novo e sidebar não podem herdar cálculo antigo; largura útil precisa governar colunas. |
| `app/design-agrelli/studio.css` | Paleta/fonte local, regras de 11px e !important, além de overrides dos specimens. | Demonstração não é fonte canônica operacional; reconciliar estados e tipografia ao consumir base real. |

## Consumidores diretos de rampas accent/neutral

Busca lexical `(?:accent|neutral)-(?:50|100|200|300|400|500|600|700|800|900|950)`; inclui declarações e comentários, não somente estilos aplicados. Arquivos encontrados:

- `app/app/agenda/_client.tsx`
- `app/app/ai/followups/[id]/_components/nodes/NodeCard.tsx`
- `app/app/ai/followups/[id]/_components/nodes/nodeVisuals.ts`
- `app/app/ai/followups/_components/FlowsList.tsx`
- `app/design/lib/tokens.ts`
- `app/design-agrelli/studio.css`
- `app/globals.css`
- `app/vitrine-agenda/_client.tsx`
- `components/agenda/FiltroDePessoas.tsx`
- `components/agenda/GradeDaAgenda.tsx`
- `components/agenda/HistoricoDaAgenda.tsx`
- `components/agenda/PainelDeMarcacao.tsx`
- `components/agenda/estados.tsx`
- `components/inbox/ConversationListItem.tsx`
- `components/ui/badge.tsx`
- `components/ui/button.tsx`
- `components/ui/input.tsx`
- `components/ui/textarea.tsx`
- `lib/branding/contraste.ts`
- `lib/branding/css.ts`

## Consumidores de branding

Busca de referências literais `@/lib/branding` ou `@/components/branding`; inclui resolvedores internos, APIs e saídas não DOM. Estas últimas são fronteiras de regressão, não autorização para editá-las ou operá-las:

- `app/(public)/layout.tsx`
- `app/(public)/login/page.tsx`
- `app/(public)/signup/page.tsx`
- `app/account-suspended/page.tsx`
- `app/actions/auth/enrollMfa.ts`
- `app/actions/onboarding/sendOnboardingInvites.ts`
- `app/actions/settings/updateBranding.ts`
- `app/actions/settings/updateMarcaDaOrganizacao.ts`
- `app/admin/(protected)/marca/_estado.tsx`
- `app/admin/(protected)/marca/_form.tsx`
- `app/admin/(protected)/marca/page.tsx`
- `app/api/v1/cron/lgpd-sla-watcher/route.ts`
- `app/api/v1/marca/logo/route.ts`
- `app/app/layout.tsx`
- `app/app/settings/billing/page.tsx`
- `app/app/settings/marca/_form.tsx`
- `app/app/settings/marca/page.tsx`
- `app/email-templates/[modelo]/route.ts`
- `app/get-started/page.tsx`
- `app/icon.tsx`
- `app/layout.tsx`
- `app/legal/layout.tsx`
- `app/manifest.ts`
- `app/onboarding/connect-nuvemshop/_client.tsx`
- `app/onboarding/layout.tsx`
- `app/onboarding/welcome/page.tsx`
- `components/admin/AdminSidebar.tsx`
- `components/auth/RecoveryCodesPanel.tsx`
- `components/branding/CampoDeLogo.tsx`
- `components/branding/MarcaDoProduto.tsx`
- `components/branding/TiraDeTons.tsx`
- `components/shell/Sidebar.tsx`
- `lib/auth/issue-invite.ts`
- `lib/branding/contexto.tsx`
- `lib/branding/linguagem.ts`
- `lib/branding/resolve.ts`
- `lib/branding/saida.ts`
- `lib/email/templates/acesso-gotrue.ts`
- `lib/email/templates/invite.ts`
- `lib/legal/operador.ts`
- `lib/lgpd/email-delivery.ts`
- `lib/lgpd/sla-alarm.ts`
- `lib/notifications/push.handler.ts`
- `lib/schemas/settings.ts`

## Famílias de páginas — denominador de expansão

115 arquivos `page.tsx` presentes. Famílias abaixo agrupam por diretório físico, sem reclassificar ownership de navegação (por exemplo pipelines dentro de settings pode pertencer ao Comercial no catálogo). Todos herdam os fundamentos raiz; isto não os inclui no piloto.

| Família física | Páginas | Paths |
|---|---:|---|
| `app/(public)` | 6 | `app/(public)/login/forgot/page.tsx`, `app/(public)/login/mfa/page.tsx`, `app/(public)/login/page.tsx`, `app/(public)/login/recovery/page.tsx`, `app/(public)/login/reset/page.tsx`, `app/(public)/signup/page.tsx` |
| `app/403` | 1 | `app/403/page.tsx` |
| `app/500` | 1 | `app/500/page.tsx` |
| `app/503` | 1 | `app/503/page.tsx` |
| `app/account-suspended` | 1 | `app/account-suspended/page.tsx` |
| `app/acesso-revogado` | 1 | `app/acesso-revogado/page.tsx` |
| `app/admin` | 21 | `app/admin/(protected)/audit/[entryId]/page.tsx`, `app/admin/(protected)/audit/page.tsx`, `app/admin/(protected)/dashboard/page.tsx`, `app/admin/(protected)/google/page.tsx`, `app/admin/(protected)/inbox/[conversationId]/page.tsx`, `app/admin/(protected)/inbox/page.tsx`, `app/admin/(protected)/incidents/[id]/page.tsx`, `app/admin/(protected)/incidents/page.tsx`, `app/admin/(protected)/lgpd/page.tsx`, `app/admin/(protected)/lgpd/requests/[id]/page.tsx`, `app/admin/(protected)/marca/page.tsx`, `app/admin/(protected)/page.tsx`, `app/admin/(protected)/platform-admins/page.tsx`, `app/admin/(protected)/tenants/[id]/health/page.tsx`, `app/admin/(protected)/tenants/[id]/page.tsx`, `app/admin/(protected)/tenants/new/page.tsx`, `app/admin/(protected)/tenants/page.tsx`, `app/admin/(protected)/usage/page.tsx`, `app/admin/(protected)/users/[id]/page.tsx`, `app/admin/(protected)/users/page.tsx`, `app/admin/forbidden/page.tsx` |
| `app/app` | 1 | `app/app/page.tsx` |
| `app/app/activities` | 1 | `app/app/activities/page.tsx` |
| `app/app/ads` | 1 | `app/app/ads/meta/page.tsx` |
| `app/app/agenda` | 1 | `app/app/agenda/page.tsx` |
| `app/app/ai` | 20 | `app/app/ai/agents/[id]/page.tsx`, `app/app/ai/agents/new/page.tsx`, `app/app/ai/agents/page.tsx`, `app/app/ai/cases/page.tsx`, `app/app/ai/credentials/page.tsx`, `app/app/ai/evolution/page.tsx`, `app/app/ai/followups/[id]/page.tsx`, `app/app/ai/followups/enrollments/[id]/page.tsx`, `app/app/ai/followups/page.tsx`, `app/app/ai/inbox/page.tsx`, `app/app/ai/knowledge/sources/page.tsx`, `app/app/ai/memory/page.tsx`, `app/app/ai/page.tsx`, `app/app/ai/proposals/page.tsx`, `app/app/ai/providers/page.tsx`, `app/app/ai/routers/[id]/page.tsx`, `app/app/ai/routers/page.tsx`, `app/app/ai/runs/page.tsx`, `app/app/ai/skills/page.tsx`, `app/app/ai/usage/page.tsx` |
| `app/app/analise` | 1 | `app/app/analise/page.tsx` |
| `app/app/audit` | 1 | `app/app/audit/page.tsx` |
| `app/app/connections` | 1 | `app/app/connections/page.tsx` |
| `app/app/contacts` | 2 | `app/app/contacts/[id]/page.tsx`, `app/app/contacts/page.tsx` |
| `app/app/crm` | 1 | `app/app/crm/page.tsx` |
| `app/app/inbox` | 2 | `app/app/inbox/[id]/page.tsx`, `app/app/inbox/page.tsx` |
| `app/app/integrations` | 1 | `app/app/integrations/nuvemshop/page.tsx` |
| `app/app/journey` | 2 | `app/app/journey/fingerprint/page.tsx`, `app/app/journey/page.tsx` |
| `app/app/kanban` | 1 | `app/app/kanban/page.tsx` |
| `app/app/leads` | 1 | `app/app/leads/[id]/page.tsx` |
| `app/app/lgpd` | 2 | `app/app/lgpd/requests/[id]/page.tsx`, `app/app/lgpd/requests/page.tsx` |
| `app/app/metrics` | 1 | `app/app/metrics/page.tsx` |
| `app/app/pipelines` | 1 | `app/app/pipelines/[id]/page.tsx` |
| `app/app/products` | 1 | `app/app/products/page.tsx` |
| `app/app/radar` | 1 | `app/app/radar/page.tsx` |
| `app/app/settings` | 17 | `app/app/settings/api-tokens/page.tsx`, `app/app/settings/atendimento/page.tsx`, `app/app/settings/atualizacao/page.tsx`, `app/app/settings/billing/page.tsx`, `app/app/settings/canal-oficial/page.tsx`, `app/app/settings/conversoes/page.tsx`, `app/app/settings/marca/page.tsx`, `app/app/settings/meta-ads/page.tsx`, `app/app/settings/notifications/page.tsx`, `app/app/settings/page.tsx`, `app/app/settings/profile/page.tsx`, `app/app/settings/security/page.tsx`, `app/app/settings/templates/page.tsx`, `app/app/settings/tenant/agenda/page.tsx`, `app/app/settings/tenant/page.tsx`, `app/app/settings/tenant/pipelines/page.tsx`, `app/app/settings/tenant/whatsapp/page.tsx` |
| `app/app/tasks` | 1 | `app/app/tasks/page.tsx` |
| `app/app/team` | 2 | `app/app/team/invite/page.tsx`, `app/app/team/page.tsx` |
| `app/app/templates` | 1 | `app/app/templates/page.tsx` |
| `app/app/webhooks` | 1 | `app/app/webhooks/page.tsx` |
| `app/design` | 1 | `app/design/page.tsx` |
| `app/design-agrelli` | 1 | `app/design-agrelli/page.tsx` |
| `app/get-started` | 1 | `app/get-started/page.tsx` |
| `app/legal` | 2 | `app/legal/privacy/page.tsx`, `app/legal/terms/page.tsx` |
| `app/onboarding` | 9 | `app/onboarding/connect-nuvemshop/page.tsx`, `app/onboarding/connect-whatsapp/page.tsx`, `app/onboarding/done/page.tsx`, `app/onboarding/funil/page.tsx`, `app/onboarding/invite-team/page.tsx`, `app/onboarding/page.tsx`, `app/onboarding/setup-ai/page.tsx`, `app/onboarding/testar/page.tsx`, `app/onboarding/welcome/page.tsx` |
| `app/page.tsx` | 1 | `app/page.tsx` |
| `app/support-ended` | 1 | `app/support-ended/page.tsx` |
| `app/team` | 1 | `app/team/accept-invite/[token]/page.tsx` |
| `app/vitrine-agenda` | 1 | `app/vitrine-agenda/page.tsx` |

Além das páginas, `loading.tsx`, `error.tsx`, `not-found.tsx`, layouts, componentes de API/metadata e rotas de e-mail herdam ou emitem superfícies: incluir estados globais na aceitação, sem contá-los como páginas novas.

## Cobertura encontrada e lacunas de prova

| Área | Testes existentes | O que não comprova |
|---|---|---|
| Tema/ícones | `lib/theme.test.tsx`, `lib/ui/icons.test.ts` | Fonte efetivamente carregada, medidas e contraste renderizado. |
| Branding/css | `tests/unit/branding-{marca-css,marca-resolve,marca-organizacao,pares-pintados,tema-claro-escopavel,contraste,rampa,regua-do-produto,saida,icone-da-aba,barra-do-navegador}.test.ts` | Navegação real entre escopos e overlays sobrepostos. |
| Branding renderização | `tests/unit/marca-do-produto.test.tsx`, `marca-sem-divergencia-de-hidratacao.test.tsx`, `marca-na-fachada-de-acesso.test.tsx`, `campo-de-logo-marca-hidratacao.test.tsx` | 08A operacional e ausência real de hydration mismatch no navegador. |
| Navegação/sidebar | `tests/unit/{navegacao-registry,navegacao-completude}.test.ts`, `{sidebar-grupos,sidebar-nome-da-organizacao}.test.tsx` | Nova projeção de cinco módulos, geometrias, foco e overflow. |
| Inbox | `tests/unit/inbox-*`, `components/inbox/MessageBubble.test.tsx`, `lib/inbox/{retention-copy,comando-da-conversa}.test.ts` | Estados visuais completos e integridade realtime/rascunhos em navegador. |
| E2E | `tests/e2e/{navegacao,inbox-scope,inbox-tempo-real,inbox-abas-espelham-o-comando,inbox-quem-manda,inbox-responder-citando,marca-logo,icone-da-marca}.spec.ts` | Presença do arquivo não prova execução nesta migração, nem autoriza uso do ambiente ativo. |
| Vitrine pública | `tests/unit/design-agrelli.vitest.config.mts` inclui só `lib/auth/public-paths.test.ts`, environment node, sem setup. | Esse config prova fronteira pública, não os 21 primitives ou o DESIGN. |

`tests/unit/branding-pares-pintados.test.ts` contém controle positivo explicitamente Sage e identidade entre accent e stops da rampa. A migração precisa atualizar expectativas estéticas no escopo novo, conservando asserções de contraste e legado, não apagar os testes para obter verde. Não foi encontrado teste direto colocated em `components/ui`; testes de consumidores dão cobertura parcial, não matriz integral de todos os estados.

`vitest.config.ts` carrega `tests/setup/vitest.setup.ts`, que pode ler ambientes locais. Portanto `pnpm test:unit`/`gov:verify` não são classificados automaticamente como seguros sem leitura de segredos. Para o baseline, selecionar testes puros com configuração isolada revisada e sem setup; imports também precisam ser inspecionados. `pnpm typecheck` e lint são gates estáticos pertinentes; build altera `.next` e precisa coordenação com o processo existente. Banco/reset/importações não são necessários para este inventário ou para tokens.

Nenhuma suíte, build ou navegador foi executado por este inventário. A evidência de execução dos gates pertence ao BASELINE e aos marcos posteriores.

## Bloqueios da base e lotes independentes

1. Fechar ativação/escopo e reversão antes de alterar globals: fonte, marca, preferência e portals precisam da mesma fronteira, inclusive saída/entrada por navegação cliente.
2. Centralizar fontes e tokens antes de primitives; integrar contraste/branding e mapear expectativas Sage.
3. Fechar primitives/overlays antes de composições e shell; resolver a diferença entre Toaster raiz e wrapper.
4. Geometria de shell antecede Inbox: não compensar header novo com CSS por página.
5. Capturas sintéticas e fixtures sem banco podem validar base/estados; prova autenticada posterior depende de ambiente autorizado.

Trilhas de levantamento independentes: fontes/medidas; branding/metadata/08A; matriz de primitives e acessibilidade; catálogo/navegação; regressões de Inbox. Implementações só podem paralelizar com owners disjuntos e contrato de base já fechado. O status de aprovação visual, backup delimitado e demais gates humanos é responsabilidade do coordenador; este levantamento não os declara atendidos.

## Reconciliação F3 — 2026-10-02

Owners efetivamente reutilizados: `components/empty/EmptyState.tsx`, `components/inbox/InboxFiltersView.tsx`, `components/kanban/FilterBar.tsx`, `components/kanban/LeadFieldsForm.tsx`. Não há PageHeader compartilhado e nenhum componente genérico desse nome foi inventado.

InboxFilters conserva consultas e sessão no adaptador; InboxFiltersView recebe dados/ações explícitos, compartilhada pela vitrine sintética. EmptyState real substitui markup próprio do catálogo. Input dispõe de `data-adornment=start|end`; quatro consumidores com ícone reservaram espaço no contrato da base. FilterBar ganhou nome acessível e LeadFieldsForm associa erro monetário ao campo.

Revisão independente estática sem nova regressão acionável. Testes focados de compostos/controles: 22/22. Browser autenticado: busca desktop 36 px de altura/padding inicial 36 px; ícone termina em x288, texto inicia em x297. Mobile 390 px: busca e unread 44 px, sem overflow horizontal. Esta prova não testa envio, persistência comercial nem realtime.
