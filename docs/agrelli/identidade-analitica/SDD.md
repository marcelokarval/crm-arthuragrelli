# SDD — Identidade Analítica do CRM

Data de origem: 2026-10-01. Owner: CRM Arthur Agrelli. A inspeção de origem foi feita em `main`, base `b1de2084`, com mudanças locais; os registros datados abaixo preservam essa proveniência. As seções de expansão e consolidação descrevem a sucessão no checkout; não atestam implantação nem removem gates.

## Autoridade e rastreabilidade

[PRD](PRD.md) define resultado e limites; as [tarefas OpenSpec](../../../openspec/changes/concluir-identidade-analitica/tasks.md) acompanham execução, e [TASKS anterior](TASKS.md) preserva IDs e evidências. Consultar a [entrada por domínio](../../index.md#execução-agrelli-no-openspec) para os contratos reconstruídos. [DESIGN.md](../../../DESIGN.md) é o contrato visual; [plano aprovado](../identidade-analitica-migracao.md), [mapa](../identidade-analitica-componentes.md) e [matriz do piloto](../identidade-analitica-piloto.md) preservam a análise anterior. O ADR de projetos independentes é referência externa em `agrelli-governance/architecture/decisions/0001-deskcomm-centered-independent-projects.md`, não distribuída no clone. Contratos de domínio prevalecem sobre composição visual.

Os IDs SDD abaixo são requisitos verificáveis; fases F0–F7 são as fases do plano. Caminhos em código são relativos ao CRM. Arquivos assinalados **planejados** não existem por força deste documento e só devem ser criados após o gate operacional. Não se cria instalação, package manager ou runtime adicional.

| ID | PRD | Fase / mapa | Contrato |
|---|---|---|---|
| SDD-01 | IA-R11 | F0/F1, T01/S05 | seleção visual, SSR e navegação |
| SDD-02 | IA-R02 / IA-R09 | F1, T01/T02 | tokens, aliases, marca e portals |
| SDD-03 | IA-R03 / IA-R08 | F1, T03/T04 | fontes, ícones, medidas e movimento |
| SDD-04 | IA-R10 | F1/F7, T02 | AGX Media 03A e metadata dinâmica |
| SDD-05 | IA-R04 / IA-R09 | F2, C01–C04/D01/D01a | 21 primitives e compatibilidade |
| SDD-06 | IA-R05 | F3, S06/F02 | composições compartilhadas |
| SDD-07 | IA-R06 / IA-R08 | F4, S01–S06 | shell e projeção da navegação |
| SDD-08 | IA-R07 / IA-R14 | F5, F01/D02–D05 | composição Inbox |
| SDD-09 | IA-R13 / IA-R15 | F6/F7 | expansão e retirada do legado |
| SDD-10 | IA-R09 / IA-R12 | todas | provas, falhas e reversão |
| SDD-11 | IA-R01 | F0 e gates | autorização e fechamento |

## Evidência histórica de implementação — baseline de 01/10/2026

Estes fatos foram lidos no baseline inicial; não descrevem automaticamente o estado atual. A reconciliação V01 e os registros posteriores prevalecem para a direção vigente; não são prova de execução em navegador ou instalação:

| Fonte existente | Evidência e implicação |
|---|---|
| `app/layout.tsx` | Atkinson e Plex Mono, `THEME_INIT_SCRIPT`, metadata dinâmica, branding de instalação; monta `Toaster` diretamente de `sonner`, fora do `ThemeProvider` |
| `lib/theme.tsx` | `deskcomm-theme`, `data-theme`, external store e snapshots de SSR; preservar sua autoridade |
| `app/globals.css` | Sage/greige, aliases shadcn, `@theme inline`, variante dark e subárvores claras; não trocar globalmente no piloto |
| `lib/branding/css.ts` | instalação em `:root:root`; organização em `body:has([data-marca-org])`; sete primitives usam portal no body; CSS validado por forma e escopos literais |
| `app/app/_components/EstiloDaMarcaDaOrganizacao.tsx` | style sem `href`/`precedence`, desmontado com `/app`; evita persistência indevida após logout |
| `app/app/layout.tsx` | guards de usuário, organização, onboarding, suspensão, MFA; branding, providers, banners e cookie de sidebar |
| `app/app/_components/AppShell.tsx` | uma árvore de conteúdo, três hooks de alertas; header dentro da coluna; `min-w-0`; sidebar já ocupa espaço real |
| `lib/navigation/{catalogo,registry,interface}.ts` | catálogo, grupos, hubs, presets, portas essenciais e filtro por papel existentes |
| `app/actions/shell/toggleSidebar.ts` | cookie `sidebar_collapsed`, httpOnly, revalidação do layout; não substituir por localStorage |
| `app/app/inbox/page.tsx`, `app/app/inbox/[id]/page.tsx` | seleção por `?id=`, deep-link redireciona para a rota canônica |
| `components/inbox/InboxLayout.tsx` | `tabToFilter`, seleção por ID, recuperação fora da lista, hooks e altura com `3.5rem`; ajustar geometria sem reconstruir regra |
| `components/ui/button.tsx` | aliases `primary/default`, `secondary/outline`, tamanhos `sm/default/md/lg/icon`, forwardRef e Slot; contraste atual usa rampas diretamente |
| `components/ui/sonner.tsx` | usa `next-themes`, distinto do provider canônico; trocar apenas este módulo não corrige o toast do layout |
| `app/design/lib/fonts.ts` | laboratório tem catálogo próprio de fontes; não pode virar dependência arquitetural dos componentes compartilhados |
| `lib/branding.ts`, `components/branding/MarcaDoProduto.tsx` | fallback do produto e teste de marca padrão controlam quando desenhar símbolo; não substituir marca explicitamente configurada |
| `app/icon.tsx`, `app/manifest.ts` | `marcaDaSaida(null)`, escopo instalação; `/icon` dinâmico 64px, sem fetch de logo remoto, cache 60s + stale-while-revalidate 600s |
| `app/design-agrelli/` | vitrine e tokens locais implementados; demonstração sintética não comprova piloto autenticado |

## SDD-01 — seleção visual e consistência de navegação

O par `legacy | analytic-pilot` abaixo é a decisão do piloto. A [expansão](#atualização-aprovada--2026-10-02-expansão-tenant-e-tema-sistema) e o [§12](#sdd-12--consolidação-executada-após-aprovação) registram a sucessão: `analytic-tenant` é o default de `/app`, com reversão e modo piloto preservados. Superfícies de acesso, onboarding e plataforma têm composição própria; não pertencem à ativação tenant por segmento.

**Decisão técnica planejada:** opção servidor `CRM_VISUAL_MODE` com apenas `legacy | analytic-pilot`, padrão `legacy`, validada em `lib/env.ts`. Nome e contrato entram na documentação de configuração e template permitido quando essa edição for autorizada. Não criar flag persistida no banco, cookie de autorização, parâmetro público ou `NEXT_PUBLIC_*`. O futuro modo geral só será acrescentado em F7; não disponibilizar um bypass antecipado. Em F6, `analytic-pilot` passa a selecionar uma allowlist versionada de famílias liberadas: inicialmente apenas Inbox, ampliada em código a cada lote aprovado. A lista contém limites de segmentos de rotas, não permissões, e permanece subordinada aos guards existentes. Cada ampliação exige prova de inclusão/exclusão e reversão global por `legacy`; não expor seleção arbitrária pelo browser.

Owner novo mínimo: `lib/ui/visual-mode.ts` (planejado), função pura que recebe modo validado e pathname e devolve `legacy | analytic`. Escopo piloto: `/app/inbox` e `/app/inbox/…` por limite de segmento, incluindo `?id=` sem usar a query como seletor de tema. `/app/inbox-other`, demais rotas `/app`, `/admin`, login/onboarding e páginas públicas continuam legadas. `/design-agrelli` é laboratório local explícito, não ativação operacional. Nenhuma lista de permissões entra nessa função.

`app/app/layout.tsx` transmite configuração servidor ao `AppShell`; este resolve rota ativa em um único ponto, compartilhado com a primeira renderização. A opção não muda durante uma sessão por API pública. `usePathname` pode fornecer a rota no shell, mas **a mera presença desse hook não prova concordância SSR/hidratação**. A implementação deve demonstrar entrada direta, refresh, redirect do deep-link, back/forward e navegação cliente nos dois sentidos. Rewrites ou pathname indisponível exigem caminho determinístico documentado; nenhum efeito pós-paint pode ser a única fonte do visual inicial.

`proxy.ts` contém `x-pathname`, mas altera headers depois de construir `NextResponse.next`; este SDD não presume propagação correta ao servidor. Se precisar usar esse header, confirmar o caminho real de request, sobrescrever qualquer entrada externa e provar com teste integrado. Não adicionar dependência nele por conveniência; nenhuma mudança em guard/matcher integra automaticamente o redesign.

A tarefa F1.1 só fecha após registrar a estratégia determinística escolhida e provar entrada direta, refresh e navegação cliente; isso bloqueia F1.2–F1.4 mesmo que a revisão documental F0.9 tenha passado.

Emitir marcador `data-visual-mode="analytic"` no wrapper estável do shell somente no conjunto liberado. Preferir conservar a mesma árvore React de conteúdo e alterar classes/grid/slots. Não renderizar Inbox duas vezes, não usar `key={theme}`/`key={visualMode}` e não duplicar hooks de alertas. Preservar estado nos renders que hoje o preservam; uma mudança real de página segue seu ciclo existente, sem prometer persistência nova entre páginas que hoje desmontam.

## SDD-02 — tokens, marca e portals

Owner planejado `lib/ui/identidade-analitica.css`: fonte CSS canônica dos valores de DESIGN, importada pelo owner `app/globals.css`. O JSON documental de tokens será reconciliado com essa fonte e terá uso de intercâmbio, não segunda autoridade runtime. A vitrine passa a consumir essa mesma fonte antes do gate F1. Manter Tailwind 4 CSS-first, sem configuração ou biblioteca adicional.

Estratégia mínima de escopo: `body:has([data-visual-mode="analytic"])` e variante escura dependente de `[data-theme="dark"]` no ancestral. Segue a estratégia já existente de marca: portals que montam no body herdam os mesmos tokens. Não criar sete containers alternativos nem alterar foco Radix sem necessidade demonstrada. No laboratório, aplicar tokens em escopo local; seus portals devem possuir marcador próprio ou escopo de página explícito, sem contaminar demonstrações legadas simultâneas.

A declaração de tokens no body vence por proximidade de herança a marca emitida no html, independentemente da especificidade. Portanto **não basta manter `:root:root`**: `lib/branding/css.ts` deve emitir os papéis de marca analíticos no mesmo escopo de body do modo analítico, com seletores literais fechados e precedência explícita. Organização vence instalação por campo; ausência de configuração usa cobalto Analítico. Modo legado mantém a emissão existente. Não interpolar IDs, slugs ou seletores externos. Manter allowlist de nomes/valores, falha fechada e conjuntos idênticos de tokens nos dois temas.

Provar marca de instalação configurada sem organização, marca de organização configurada, ausência de marca, cor recusada/acromática e logout. Os tokens `link` e `focus` precisam de derivação/validação de contraste apropriada contra superfícies analíticas; reutilizar uma derivação feita sobre a régua Sage sem reavaliar pares é insuficiente. Owner adicional quando necessário: `lib/branding/{contraste,regua-do-produto,resolve}.ts`. Não copiar rampas calculadas para cada componente. Se uma semântica não pode ser emitida com seus companheiros, manter estado funcional completo e diagnóstico explícito, nunca emitir trio parcial.

| Alias/consumidor | Papel analítico |
|---|---|
| background/foreground | bg/text |
| card e popover, respectivos foregrounds | surface/text |
| muted/muted-foreground | surface-elevated/text-muted |
| input | border-strong |
| primary/primary-foreground | accent/accent-fg |
| ring | focus |
| link e ícones ativos | link; não accent de preenchimento |
| destructive/destructive-foreground | destructive/destructive-fg |

Mapear usos de `accent-50…950`, `neutral-50…950`, `text-white`, sombras e medidas literais antes de alterar primitives. Ao migrar, trocar consumidores tocados para papéis semânticos; não remover rampas ainda consumidas pelo legado. Aliases devem resolver no elemento correto: redeclarar aliases dependentes no escopo analítico quando sua resolução herdada os congelaria na paleta ancestral. Não usar `!important`, style inline no html ou segundo provider de tema.

O toast real pertence a `app/layout.tsx`: unificar o consumo do wrapper canônico `components/ui/sonner.tsx` com `lib/theme.tsx` e contexto disponível, preservando uma única instância e a API de notificações. Demonstrar cores, live region e camada 70 tanto na vitrine quanto no consumidor do layout. O wrapper que hoje importa `next-themes` não certifica essa integração.

### Reconciliação autorizada — blocos 1–3 da auditoria dark (02/10/2026)

O adaptador `lib/branding/analitica.ts` preserva os sete papéis base de DESIGN para semente explícita #155EEF normalizada e elegível como accent. Não consulta nome, logo, tenant ou origem para decidir a cor. Seeds diferentes mantêm a derivação existente; não muda configuração persistida, precedência ou resolvedor legado. Testes puros comparam todos os papéis do cobalto com a base nos dois temas, distinguem outra seed com nome Agrelli e conservam casos adversariais de contraste.

Fonte canônica `lib/ui/identidade-analitica.css`: novos papéis `accent-border` (var de focus, seguindo a marca no mesmo elemento), `disabled-bg/fg` (elevated/muted), `switch-thumb` branco e quatro bordas semânticas `success/warning/error/info-border`, com valores em DESIGN nos dois temas. Primary e trilho checked consomem accent-border para identificar o limite ≥3:1 contra as superfícies; não clarear fill canônico para medir esse papel. Texto branco sobre fill/hover mantém ≥4,5:1. Borda de badge é decorativa e sutil, não indicador de controle interativo.

CSS dos controles: disabled sem busy recebe visual neutro e opacidade 1; busy mantém variante e opacidade 1 com disabled/aria-busy intactos. Sem alteração da API ou handlers. Thumb claro independe de surface. A revisão P2 acrescenta contorno de 1px interno à caixa de 16px: switch-thumb-border branco no unchecked, accent-fg no checked. O limite checked reaproveita a frente da marca contrastante sobre accent (≥4,5:1), preservando preenchimento branco inclusive sobre marcas claras; unchecked conserva branco sobre border-strong. Não muda API, geometria, derivação das demais sementes ou escopo legado. CSS de informação: Badge usa radius-full e borda de seu estado, empty-state-icon usa radius-full. A aprovação da anatomia corrige a regra genérica anterior de raio 4px para Badge; não modifica tabs ou cartões. Checks isolados não substituem browser: conferir claro/escuro, busy/disabled, switch e badges tanto na vitrine quanto no tenant antes de aceite de fidelidade.

O portal de `components/theme/theme-toggle.tsx` herda tema efetivo do html e tokens do body no CRM e no legado, sem declarar data-theme local que reinicializaria a paleta legada. Somente `contentClassName` com a classe de escopo `ag-review` conserva data-theme no portal da vitrine; fontes/classes existentes permanecem. Prova focal abre o menu real por teclado, verifica os dois escopos e seleciona Sistema com persistência e retorno de foco. Medição de cores efetivas continua no gate browser.

Entrada e saída desta peça continuam no fluxo existente: marca resolvida → adaptador/CSS emitido → primitives/portals da vitrine e do CRM. Sem nova rota, dado, ação ou evento de domínio; evidência de erro retorna à auditoria e aos gates de fidelidade existentes.

## SDD-03 — fontes, dimensões e movimento

Owner novo planejado `lib/ui/fonts.ts`: exports de `next/font` para Inter 400/500/600/700 e IBM Plex Mono 400/500; compartilhar declarações estáticas, sem importar `app/design` de componentes. Centralizar Plex evitando instâncias redundantes com nomes divergentes; manter Atkinson nos consumidores legados enquanto houver transição. Variáveis de fonte disponíveis não significam aplicar Inter a todas as rotas. A seleção de `font-family` acompanha o escopo visual, incluindo portals.

Aplicar escala, raios, camadas e medidas de DESIGN. Preservar `lib/ui/icons.ts`; peso regular no analítico. Controles 36px, compacto 32px, toque 44px abaixo de 1024px **ou** ponteiro coarse mesmo no desktop. Movimento reduzido remove deslocamento/pulse/transições não essenciais. Testar fontes efetivamente carregadas, acentos PT/ES, fallback, largura e zoom 200%. Build que não consegue obter fontes não autoriza instalação alternativa ou download manual paralelo; registrar bloqueio.

## SDD-04 — AGX Media 03A e metadata

A aprovação de 02/10/2026 substitui 08A por **AGX Media 03A — Contínua**; 08A permanece somente como histórico. Ver [contrato de marca](MARCA-AGX-03A.md) e seção 12 de DESIGN. O pacote fonte `../../../../docs/agx-media/identidade/03A-final/README.md` pertence ao acervo externo. Reutilizar `lib/branding/desenho-agx.ts`, `components/branding/MarcaAnalitica.tsx`, `lib/branding/identidade-agrelli.ts` e `lib/branding/icone-agx-assets.ts`; não redesenhar assets nem importar o workspace pai em runtime.

Assinatura completa em paths viewBox 561×108, altura 28px e largura proporcional; X compacto viewBox 112×108, largura 32px. Nome acessível vem do resolvedor. Preservar logos explícitos e a regra existente de aliases 03A descrita em DESIGN; ela não autoriza inferir a cor por nome/logo. Nome/cor/logo por instalação/organização e saídas não DOM continuam pelos owners atuais. V01 não muda default do resolvedor.

Favicon padrão: X branco em cobalto no claro e #222C38 no escuro; `/brand-icon/[size]?theme=light|dark`, inválido→claro, versão agx-03a-1. `/icon` entrega 64px; Apple 180px e manifest 192/512 usam claro universal. Tema efetivo, inclusive Sistema, rege a aba pelo mecanismo existente. Preservar escopo instalação, overrides e ausência de fetch arbitrário remoto. Conferir tamanhos 16/32/48/64/180/192/512, content-type, cache/readback e alternância em fixtures; assets ou documentação não provam endpoints nem produção.

A autorização “Sim, usar cobalto neste ambiente” permite ao root ajustar somente a configuração de cor alvo para #155EEF pelo fluxo existente, preservando outras organizações e campos. Exige readback e proveniência do alvo, sem resolver o verde por heurística ou bypass CSS. O root informou a operação concluída somente no tenant atual pelo formulário existente, com readback documentado em DESIGN; nenhuma escrita operacional ocorre pelo executor V01.

## SDD-05 — contrato dos 21 primitives

Modificar owners existentes `components/ui/*.tsx`, sem cópias por página. O visual analítico pode usar atributos estáveis e CSS escopado; fora dele, mesmos props mantêm aparência e comportamento legados. Preservar exports, types, refs, `asChild`, composição Radix, props controladas/não controladas e handlers. Nova prop somente diante de necessidade real com valor padrão compatível. Busy de botão exige label preservado, `aria-busy`, largura estável e bloqueio de duplicação; não fingir que hoje existe uma prop busy dedicada.

| Módulos (21) | Contrato e prova relevante |
|---|---|
| card, separator, scroll-area, skeleton, avatar (5) | exports compostos, semântica de separador, viewport/ref/scroll, geometria loading e fallback de avatar |
| button, input, textarea, label, switch, select (6) | variantes/tamanhos/aliases do Button; tipo/valor/ref; readonly onde suportado; associação label; checked/onCheckedChange; value/onValueChange; teclado e portal do Select |
| badge, tabs, table (3) | variantes existentes sem quebra; seleção/foco Radix; elementos HTML de tabela, dados longos e scroll local |
| dialog, alert-dialog, sheet, popover, dropdown-menu, tooltip, sonner (7) | open/onOpenChange, triggers/content, asChild/refs onde existentes; trap/return focus, Escape, alinhamento/lado, portal, live region do toast |

Button conserva `primary/default`, `secondary/outline`, `ghost/link/destructive` e `sm/default/md/lg/icon`. Não remover alias porque a vitrine não o usa. Menus dentro de Dialog/Sheet precisam de camada e foco compatíveis com o overlay pai; tooltip camada 60 e toast 70 não autorizam quebra de trap modal.

Vitrine deve consumir todos os módulos reais e registrar estados possíveis de cada API; readonly/busy não se aplicam artificialmente a todos. Para cada módulo: owner, consumidores inventariados, mudança, props preservados, temas, teclado/foco, portal se aplicável, evidência e estado. Imagens exploded são guia visual; não são API nem justificam novos comportamentos de seleção em lote.

## SDD-06 — composições compartilhadas

Reutilizar `components/shell/{SearchTrigger,CommandPalette,TenantSwitcher,SeletorDeIdioma,AlertsBell,UserMenu,NavHub}.tsx` e `components/theme/theme-toggle.tsx`. Preservar busca global Cmd/Ctrl+K, troca de tenant, idioma, tema e menu de conta. Labels acessíveis e textos continuam no dicionário existente. Campos com helper/erro, grupos de ação e empty/error/loading só ganham novo componente quando houver repetição medida; registrar consumidores antes da extração. Shell não passa a decidir janela de canal, atribuição ou regras de envio.

## SDD-07 — shell e navegação (revisão 02 aprovada)

Preservar auth/providers/banners de `app/app/layout.tsx`. Frame mantém a árvore de conteúdo ao alternar modo/colapso; sidebar ocupa 248/64px e toda altura disponível. Header64 fica na coluna do conteúdo com breadcrumb e ferramentas, sem navegação de módulos. Marca/organização no topo lateral; footer e preferências existentes preservados.

`lib/navigation/analytic.ts` deriva módulos de catálogo/registry e filtros de papel/presets. `AnalyticSidebarNavigation` projeta todos os módulos permitidos, submenus e hubs; não manter segunda lista de destinos nem perder destinos raros. Link de entrada e botão de expansão são controles separados. Rota mais específica vence; `/app/settings/tenant/pipelines` continua Comercial. Módulo ativo abre ao navegar; destinos atuais usam aria-current. Administração não concede plataforma.

Recolhida: botões de módulo abrem Popover acessível de destinos, preservando marca/tema e retorno do foco por Escape. Expandida: hierarquia inline. Abaixo de1024px, drawer substitui sidebar desktop; não apagar cookie desktop. Seletor de organização aparece no owner visual ativo sem duplicar operação. Header mantém busca, avisos, idioma, tema e usuário, com ferramentas secundárias quando necessário.

Entrada: catálogo filtrado + pathname + preferência existente. Consumidores: AppShell/AnalyticChrome e vitrine sintética. Saída: links existentes e estado visual; sem evento comercial, mutação de domínio ou schema novo. Retorno: seleção da rota, estado ativo, cookie e controles de expansão; sem cron ou telemetria nova. Layout considera banners/dvh e não esconde foco/controles. Tema system e tree identity preservados.

## SDD-08 — piloto Inbox

Preservar `InboxLayout`, `tabToFilter`, selectedId, `supportReadonly`, busca, tags/canais, unread, paginação, realtime, J/K e `OpenConversationProvider`. Deep-link mantém redirecionamento para `?id=`. Mudança de tema/sidebar não remonta conversa, limpa rascunho ou reinscreve listeners sem necessidade. Não ampliar persistência funcional silenciosamente.

Compor lista/filtros → conversa/contexto → composer/avisos com primitives validados. Três colunas só com área útil ≥1000px (280 + min400 + 280 + divisores); duas apenas ≥680px; contexto em Sheet nos demais casos. Não decidir só por viewport; usar container/medida da área real. Substituir a fórmula antiga `100dvh - 3.5rem - …` pelo contrato da altura disponível. Lista, thread e contexto rolam independentemente; composer permanece alcançável. No mobile, selectedId determina lista/conversa inclusive loading/404; voltar sempre existe.

Cobrir vazio, dados sintéticos, erro, loading, sem resultado, sem acesso, readonly, fechada, janela de canal, citação, mídia e retenção. Manter `ConversationHeader`, `ChatThread`, `MessageBubble`, `NoteCard`, `Composer`/`composer/`, `CRMSidePanel`, `RetentionNotice`, `JanelaFechadaAviso`, `JanelaSelo`. Abrir conversa pode marcar lida: somente fixture isolada autorizada para esse ensaio. Não semear banco ativo ou enviar mensagens reais.

## SDD-09 — expansão e consolidação

Expandir na ordem F6 do plano, com allowlist de rotas explícita por lote e exclusões registradas. Jornada mantém denominador/proveniência e semântica técnica; nenhum gráfico converte observação em lead/conversão. Comercial conserva ações/kanban; Administração conserva distinção tenant/plataforma. Login/onboarding/público têm inventário próprio.

F7 exige prova de todos os consumidores, reconciliação de `/design` e `/design-agrelli`, metadata global autorizada e ausência de consumidores do legado antes de remover flag, ramos e CSS. Não eliminar histórico visual ou atribuição upstream. Build/checks não significam deploy. Registrar .changes quando a experiência distribuída mudar, conforme doutrina local.

## SDD-10 — verificação e reversão

| Gate | Prova mínima |
|---|---|
| F0 documental | links/caminhos, diff/whitespace, inventário, baseline e autorizações; não exige app/banco |
| F1 | pares de contraste computados, SSR/cliente, tema system, fonts carregadas, branding e portals, legado sem vazamento |
| F2/F3 | APIs e estados dos 21 módulos e compostos; teclado, toque/coarse, overlays aninhados, toast real |
| F4 | cinco módulos/presets/papéis sintéticos, rotas específicas/hubs, toggles e navegação nos dois sentidos |
| F5 | matriz do piloto completa; rascunho/seleção/realtime/readonly/retorno mobile; rollback ensaiado |
| F6/F7 | gate por lote, consumidores finais, metadata/readback, remoção condicionada do legado |

Testes existentes a selecionar após revisar fixtures/setup: `lib/theme.test.tsx`, `tests/unit/branding-marca-css.test.ts`, `tests/unit/branding-contraste.test.ts`, `tests/unit/branding-tema-claro-escopavel.test.ts`, `tests/unit/marca-sem-divergencia-de-hidratacao.test.tsx`, `tests/unit/sidebar-grupos.test.tsx`, `tests/unit/navegacao-registry.test.ts`, `tests/unit/navegacao-completude.test.ts`, `tests/unit/inbox-filters-scope.test.tsx`, `tests/unit/inbox-aba-minhas-encanamento.test.tsx`. Testes novos protegem seleção visual, limites de rota, emissão completa/precedência e preservação de estado, não snapshots que reproduzem CSS.

E2E de referência: `tests/e2e/inbox-scope.spec.ts`, `tests/e2e/inbox-abas-espelham-o-comando.spec.ts`, `tests/e2e/inbox-responder-citando.spec.ts`, `tests/e2e/inbox-tempo-real.spec.ts`, `tests/e2e/icone-da-marca.spec.ts`. Existência não é sucesso. Ambiente/setup podem carregar segredos ou operar serviços: revisar antes, usar fixture isolada autorizada; não executar suíte normal só para validar documentação.

Checks declarados: `pnpm typecheck`, `pnpm lint`, unitários pertinentes; `pnpm gov:verify` nos marcos de integração; `pnpm build` coordenado com processo/cache; `pnpm test:e2e` após autorização de ambiente. `test:db` não é necessário para estilo e não está autorizado como escape. Capturar exit code e falhas preexistentes sem mascará-las.

Prova visual: claro/escuro/system; sidebar aberta/fechada; 390/768/1024/1280/1440/1920px, teste adicional 360px para overflow e zoom 200%; teclado integral. Texto normal ≥4,5:1, grande ≥3:1, limites essenciais/foco ≥3:1. Registrar rota, viewport, tema, papel sintético, estado, medidas DOM, console/hidratação, comparação e limitação; screenshots sem PII.

Reversão planejada: `CRM_VISUAL_MODE=legacy` pelo mecanismo de configuração/serviço já existente, com restart/rebuild somente se efetivamente necessário e autorizado. Confirmar HTML, tokens, navegação, tema e marca após aplicar. Não prometer troca instantânea; a opção lida pelo processo e layouts persistentes pode exigir nova requisição/refresh. Reverter ativação ao detectar rota perdida, foco inacessível, rascunho/envio regressivo, marca incorreta, vazamento fora do piloto, divergência SSR ou overflow impeditivo. Reversão visual não desfaz ações comerciais. Não usar reset/stash nem restaurar snapshot inteiro sobre trabalho concorrente.

## SDD-11 — gates pendentes e operação

O gate original exigia, antes de editar runtime, avaliação explícita dos exploded, inventário fechado e backup delimitado autorizado ou dispensa explícita. A [disposição de 02/10/2026](#atualização-de-aprovação-visual) registra a aprovação visual e a dispensa excepcional de backup para aquela execução. Não reabrir essas decisões como pendências desta etapa nem estender a dispensa a outra operação. Um novo backup exige caminho, conteúdo, tamanho, retenção, restauração e limpeza aprovados; este SDD não autoriza cópia de ambientes, bancos, sessões, dependências ou caches. Git não preserva arquivos não rastreados.

Decisões técnicas deste SDD permanecem planejadas até implementação/prova: transporte de modo inicial e pathname; emissão de branding no escopo analítico com contraste; identidade de produto padrão sem sobrescrever marca explícita; tamanhos/rotas dinâmicas do favicon; tratamento dos consumidores públicos/admin. Falha em alguma dessas provas interrompe avanço da respectiva camada, não justifica bypass global.

Checklist de conexão da peça: entrada em DESIGN/configuração servidor/catálogo/resolvedor; saída em primitives/shell/Inbox; porta operacional nas rotas já existentes e catálogo; configuração documentada com padrão legado e marcador DOM inspecionável; retorno de falha pela reversão e correção no owner. Não criar evento de domínio/auditoria ou worker para mudança puramente visual. Regras de continuidade IA↔humano e atividades atuais ficam nos owners existentes. Atualizar o mapa proprietário com arestas reais quando integrar, sem alegar implantação por diagrama.

Nesta entrega, SDD é documentação. Status de execução/prova pertence às tarefas e evidências datadas; nenhum gate é concluído automaticamente porque o contrato foi escrito.

## Atualização de aprovação visual

Em 02/10/2026 o proprietário confirmou os exploded, sidebar, conteúdo, header e demais componentes no design aprovado, e reconfirmou a execução paralela daquela etapa. O gate de aprovação visual daquele desenho foi fechado, sem substituir a prova funcional ou de navegador. A decisão de preservação daquela execução consta abaixo.

Atualização de 2026-10-02: o proprietário dispensou explicitamente o backup. A proposta de preservação permanece apenas como histórico, não será executada. Gate de preservação fechado por dispensa; nenhuma cópia criada.

## Atualização aprovada — 2026-10-02: expansão tenant e tema Sistema

Após avaliar a entrega do piloto, o proprietário aprovou prosseguir a migração e autorizou navegação autenticada com sua conta. A execução usa subagentes Sol 6.1, reasoning medium, em owners disjuntos. Backup continua dispensado.

`CRM_VISUAL_MODE` aceita agora `legacy`, `analytic-pilot` e `analytic-tenant` (novo default). Tenant significa `/app` e descendentes por limite de segmento; não concede acesso nem altera guards. `analytic-pilot` conserva o escopo Inbox anterior, e `legacy` permite reversão visual pelo mecanismo normal. Login/onboarding/plataforma e favicon global permanecem fora desta ativação. Preferência de tema é independente: `system` por default, escolhas `light`/`dark` preservadas. Menu explícito permite retornar a Sistema; segue mudanças do OS, sem gravar preferência comercial ou criar segundo provider.

Conteúdo Inbox conserva rolagem por coluna; demais páginas do tenant usam rolagem no `shell-main`. CSS de família depende dos tokens/primitives compartilhados. Prova autenticada de navegação/layout não comprova envio, realtime ou mutações de domínio; conta autorizada não se torna fixture de escrita.

## SDD-12 — consolidação executada após aprovação

A aprovação posterior ampliou a apresentação para entrada, recuperação, onboarding e casca de plataforma. Essas superfícies usam marca por instalação/organização conforme owner existente; não recebem permissões de tenant por compartilhar tokens. CSS de marca público usa `data-marca-analitica`, separado do dimensionamento tenant `data-marca-org`. Leitura adicional de organização no onboarding usa cliente autenticado/RLS com ID confiável da sessão.

Ícones globais seguem a resolução aprovada, atualizada em 02/10/2026 para AGX Media 03A no padrão do produto, com preservação de nome/cor/logo personalizados conforme SDD-04. `/brand-icon/{16|32|48|64|192|512}` possui allowlist pública exata; `/icon` entrega 64 px e `/apple-icon` 180 px. Manifest anuncia 192/512. Sem fetch arbitrário de logo remoto.

Catálogo canônico em `/design-agrelli`. Layout `/design` redireciona antes de montar consumidores históricos; fontes de referência permanecem inativas. `legacy` continua opção explícita do tenant e foi ensaiado no processo dev existente antes de retornar ao default `analytic-tenant`. Isso não constitui implantação de produção.

## SDD-13 — reconciliação V01 e fronteira da composição 01

Implementar a matriz e as regras da seção “Reconciliação V01” de [DESIGN](../../../DESIGN.md) na sequência V02 fundamentos → V03/V04 primitives → V05 compostos → V06 shell → V07 composição; a aceitação de cada camada segue [TASKS](TASKS.md). A documentação V01 não libera automaticamente código dependente.

| Camada | Owner / regra | Gate específico |
|---|---|---|
| Fundamentos | tokens/fonts/branding existentes; um sistema semântico para vitrine, tenant e portals | validar a configuração de acento ajustada pelo root e medir fontes/contraste/cascade nos dois temas; sem default novo ou heurística por nome/logo |
| Primitives | 21 módulos preservados; controles 36/32px, toque 44px; borda 1px, raios 4/8px | Button outline/secondary com limite essencial ≥3:1; não copiar borda raster fraca ou glow |
| Compostos/shell | frame 248/64px + header64; página com um padding 24/16px | remover soma externa/interna 24+24 observada, preservar padding interno de cards e navegação unificada |
| Jornada | AnalyticsFilters, AnalyticsCanvas, AnalyticsContextPanel, AnalyticsCockpit, AnalyticsInvestigator e AnalyticsStates existentes | canvas+contexto à direita acima, cockpit+investigação abaixo; empilhamento contínuo conforme área útil e ordem DOM acessível |

Analytics em `app/app/journey/_components/analytics/` e `lib/agrelli/journey/analytics/presentation.ts` permanecem **frozen T08-P**. V07 demonstra componentes reais com cenários sintéticos rotulados; não duplica JourneyAnalytics nem altera APIs/controller/DTO. Se CSS/slots permitidos não bastarem para a anatomia, registrar dependência e obter liberação conjunta antes de modificar o owner congelado. Não instalar, iniciar ou apresentar backend mock ativo. T08-I faz integração após os gates de domínio; V09 compara a integração, sem antecipar esse aceite.

O período de relatório de sete dias do exemplo seleciona a coorte; a janela de avanço de 24 h é ilustrativa e distinta. O [contrato analítico](../jornada-aquisicao/CONTRATO-ANALITICO.md), DTO/read model e política versionada do owner Jornada regem janela, maturação, disponibilidade, fonte, cobertura, numerador/denominador e filtros. A frente visual apresenta esses campos e não os calcula. Painel de IA/conversa pode demonstrar estado sintético/indisponível; narrativa não cria métricas, consulta, publicação ou capability.

Prova documental V01: hashes dos três arquivos antes/depois, links locais e whitespace, confronto da prancha com V00 e revisão independente após congelamento. Prova de implementação posterior: mesmos estado/viewport/tema/sidebar, medidas DOM, contraste, teclado e responsividade de DESIGN, com limites sintéticos versus autenticados identificados. Nenhuma aprovação raster substitui essa prova.

### Continuação da correção de fidelidade — 2026-10-03

Bloco 7 visual implementado nos owners existentes: AnalyticsFilters usa disclosure sem desmontagem do rascunho; AnalyticsCanvas devolve somente medidas recebidas de dimensions, preservando dados e seleção derivados das props; a rota mantém guards e AnalyticsWorkspaceClient, com padding único somente no modo analítico. Cabeçalho interno é ocultado exclusivamente na composição da rota, sem retirar badges ou o título standalone da vitrine. Nenhuma alteração de contrato, API ou banco pertence a esse delta.

Blocos 3/4 completados para disabled de campos/switch e fallback forced-colors do checkbox. Os estados são demonstrados por primitives reais. O resultado datado está no acervo externo `../../../../docs/crm/identidade-analitica/13-correcao-fidelidade/RESULTADO.md`. Naquele marco, o gate ampliado registrou chaves ES sem tradução e divergência de invalidação da coorte no teste Workspace. Para o estado sucessor, consultar o [quadro de proveniência](TASKS.md) e a mudança OpenSpec ativa; não converter provas sintéticas em aceite API/PostgreSQL.
