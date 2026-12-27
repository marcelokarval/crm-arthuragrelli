# Identidade Analítica — mapa de componentes

2026-10-01. Estado: mapa da migração operacional especificado; vitrine implementada, CRM operacional ainda não migrado. Leitura do checkout main b1de2084, com alterações locais pré-existentes preservadas. Caminhos abaixo relativos à raiz do CRM.

[Contrato visual](../../DESIGN.md) · [Plano de migração — base primeiro](identidade-analitica-migracao.md) · [Aceite do piloto](identidade-analitica-piloto.md)

## Direção de dependência

Tokens/ícones → primitives (`components/ui`) → composição compartilhada (`components/shell`) e composições da feature (`components/inbox`) → páginas. Primitives não importam shell/feature/página. Shell não recebe regras de conversa. Hooks/serviços preservam ownership e transporte. Não criar pastas atomic/compound/enhanced concorrentes apenas para mudar nomenclatura.

| Peça do exploded | Owner existente | Ação planejada | Invariante / prova |
|---|---|---|---|
| T01 cores, raios, espaçamento | `app/globals.css` | Migrar semântica e aliases; escopo piloto explícito | data-theme, overlays, ausência de Sage residual no piloto |
| T02 marca | `lib/branding/css.ts`, `lib/branding/resolve.ts`, `components/branding/MarcaDoProduto.tsx` | Integrar novos papéis e preservar resolvedor | fallback, CSS allowlist, marca por organização, contraste nos dois temas |
| T03 fonte | `app/layout.tsx`, `app/design/lib/fonts.ts` | Centralizar config compartilhada antes de adotar Inter; manter Plex Mono | build/font real, glyphs, fallback, sem import de página para primitive |
| T04 ícones | `lib/ui/icons.ts` | Preservar mapa; regular na casca analítica | lib/ui/icons.test.ts |
| S01 header | `components/shell/TopBar.tsx` | Compor marca, módulos e ferramentas, 64px | busca, tenant, idioma, tema, usuário e avisos acessíveis |
| S02 navegação global | `lib/navigation/catalogo.ts`, `registry.ts`, `interface.ts` | Adicionar projeção de módulos sem duplicar destinos | presets, papéis, essential doors, rota ativa mais específica |
| S03 sidebar local | `components/shell/Sidebar.tsx`, `MobileSidebar.tsx` | 224/64; destinos do módulo; drawer mobile | cookie/preferência atual, tooltips por foco, estado ativo, grupos permitidos |
| S04 footer da sidebar | `components/shell/VersionFooter.tsx` | Reestilizar condicionalmente; Configurações/toggle pertencem à Sidebar | ausência de versão não fabrica valor; update só para owner |
| S05 shell/rolagem | `app/app/_components/AppShell.tsx`, `app/app/layout.tsx` | Header integral, grid/sidebar e espaço de banners | guards/auth/org preservados; min-width:0; sem margem duplicada |
| S06 ferramentas globais | `SearchTrigger.tsx`, `CommandPalette.tsx`, `TenantSwitcher.tsx`, `SeletorDeIdioma.tsx`, `AlertsBell.tsx`, `UserMenu.tsx` em `components/shell`; `components/theme/theme-toggle.tsx` | Ajustar densidade/cores, conservar composição | Cmd/Ctrl+K, troca de contexto e foco; nenhuma rota perdida |
| C01 botões | `components/ui/button.tsx` | Variantes/estados com tokens novos | aliases/asChild/ref e 44px touch mantidos |
| C02 campos | `components/ui/input.tsx`, `textarea.tsx`, `select.tsx`, `label.tsx`, `switch.tsx` | Adaptar borda, foco, labels, erro | props e comportamento acessível |
| C03 abas/badges | `components/ui/tabs.tsx`, `badge.tsx` | Ativo sublinhado; estados legíveis | Radix/teclado, status textual |
| C04 overlays | `components/ui/dialog.tsx`, `alert-dialog.tsx`, `sheet.tsx`, `popover.tsx`, `dropdown-menu.tsx`, `tooltip.tsx`, `sonner.tsx` | Tokens por tema inclusive portal | trap/return focus, Escape, z-index e contraste |
| D01 tabelas/cards | `components/ui/table.tsx`, `card.tsx`, `skeleton.tsx`, `scroll-area.tsx` | Densidade/radius/overflow | sem inventar seleção, paginação ou ação |
| D01a estrutura auxiliar | `components/ui/avatar.tsx`, `separator.tsx` | Adaptar fallback, dimensões e divisórias aos tokens | avatar acessível, identidade preservada, separator decorativo/semântico conforme uso |
| F01 composição Inbox | `components/inbox/InboxLayout.tsx` | Geometria de colunas e estados; separar somente estilo | tabToFilter, selectedId, supportReadonly e hooks atuais |
| D02 filtros/lista | `InboxFilters.tsx`, `ConversationList.tsx`, `ConversationListItem.tsx` em `components/inbox` | Controles + linha 72px mínima | busca/tag/canal, escopo, unread e paginação/realtime |
| D03 conversa | `ConversationHeader.tsx`, `ChatThread.tsx`, `MessageBubble.tsx`, `NoteCard.tsx` em `components/inbox` | Reestilizar composição com conteúdo sintético no teste | ownership, mídia, citação, notas, retenção |
| D03 composer | `components/inbox/Composer.tsx`, `components/inbox/composer/` | Tokens/ações/responsividade | bloqueios, janela, envio, anexos, rascunho e atalhos |
| D04 contexto | `components/inbox/CRMSidePanel.tsx` | Painel desktop/Sheet na área reduzida | só leitura permitida/mesmos dados; contexto não vira lead por inferência |
| D05 feedback de canal | `RetentionNotice.tsx`, `JanelaFechadaAviso.tsx`, `JanelaSelo.tsx` em `components/inbox` | Estado semântico e contraste | mesmas causas e regras do canal |
| F02 hub | `components/shell/NavHub.tsx` | Grade de Configurações, ícone/link/foco | destinos derivados, i18n e guards |

## Consumidores e risco de propagação

Alterar `globals.css`, `components/ui` ou marca alcança rotas além do Inbox. O piloto precisa de escopo visual na casca `/app` ou variants compatíveis; não fazer migração global acidental. Na expansão remover o escopo temporário de forma deliberada, reconciliar `/design` e consumidores públicos/admin antes de fechar o trabalho. Não instalar um segundo frontend ou servidor.

`lib/theme.tsx` e `components/theme/theme-toggle.tsx` já implementam light/dark/system: adaptar aparência, não recriar provider. `lib/branding/css.ts` tem maior especificidade que globals: verificar valores computados reais, não apenas hex do arquivo. Sidebar altera preferência via `app/actions/shell/toggleSidebar`; não substituir silenciosamente por estado volátil.

## Estados que as imagens de tela não cobriram

Exploded cobre contrato visual de conversa preenchida com exemplo sintético, seleção, foco, carregamento e erro. A prova de comportamento deve usar fixtures controladas; capturas vazias da rodada anterior não validam composer/realtime/ações. Rotas administrativas fora do papel e detalhes sem registros seguem pendentes de prova, mesmo após aprovação estética.

## Leitura das pranchas exploded

Os IDs visuais agrupam espécies, não exigem criar componentes com esses nomes: S01–S06 estrutura; C01–C05 controles/medidas; D01–D06 dados/estados/overlays. D06 corresponde aos primitives de overlay listados em C04; D05 inclui skeleton/empty/error e avisos de canal; C05 corresponde aos tokens T01. F01/F02 são pontos de integração adicionais sem callout próprio.

A prancha estrutural separa sidebar aberta e trilho para comparação: não renderizar as duas ao mesmo tempo no app. O header real é integral (marca + cinco módulos + ferramentas) conforme DESIGN.md e telas aprovadas; sua decomposição na prancha não muda essa topologia. Não omitir Administração por falta de espaço no desenho. Metadados de contato e colunas genéricas são espécimes sintéticos: manter somente os campos existentes no componente real.

## Rastreabilidade da migração

O plano de migração vinculado é o roteiro canônico. Preservar os IDs e as análises acima; em cada fase registrar consumidores reais, API, estados, prova e situação. A vitrine cobre os 21 módulos UI, mas isso não aprova automaticamente suas composições no CRM. Ordem de aceite: T01–T04 → C01–C04/D01/D01a → composições compartilhadas → S01–S06/F02 → F01 e componentes de feature → páginas. Os dois callouts D03 são identificados pelo nome (conversa/composer), sem renumerar o histórico das pranchas.
