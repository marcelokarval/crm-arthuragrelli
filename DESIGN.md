# Agrelli CRM — DESIGN.md

Versão 2.4 • 2026-10-02 • Owner: CRM Agrelli.

**Estado:** sidebar unificada opção 02 aprovada em 2026-10-02; esta revisão substitui a navegação horizontal das pranchas anteriores. Direção 2 Analítico e quatro pranchas de tela aprovadas; AGX Media 03A substitui a marca 08A por aprovação de 2026-10-02. O proprietário confirmou exploded, sidebar, conteúdo e header e autorizou a expansão do piloto. No checkout, `/app` usa Analítico por padrão e a vitrine pública está implementada. As [tarefas ativas](openspec/changes/concluir-identidade-analitica/tasks.md) registram as provas pendentes; o [quadro histórico](docs/agrelli/identidade-analitica/TASKS.md) conserva os aceites e seus limites.

## 1. Autoridade e escopo

Este é o contrato proprietário da identidade do CRM Agrelli. Substitui a direção Sage/greige, Atkinson, densidade Aerada e duotone padrão em `docs/design-system/00–07` e as proibições estéticas conflitantes de `09-anti-patterns.md`. Esses documentos preservam a referência do frontend legado. Licença, atribuições, contratos de negócio, segurança, acessibilidade, traduções e comportamento existente permanecem obrigatórios.

Prioridade: ADR/contratos de domínio → este DESIGN.md para decisões visuais → mapa de componentes/plano → exploded → pranchas de tela. Se uma imagem tiver cor aproximada, texto truncado ou ação inventada, aplicar os valores e comportamentos escritos aqui. Não inferir fonte, métrica ou funcionalidade pela rasterização.

- [Vitrine e catálogo local de referências](docs/agrelli/vitrine-visual-publica.md). O pacote de autoria `../docs/crm/identidade-analitica/README.md` é externo ao clone.
- [Mapa dos componentes](docs/agrelli/identidade-analitica-componentes.md)
- [Plano de migração — base primeiro](docs/agrelli/identidade-analitica-migracao.md)
- [Plano e aceite do piloto](docs/agrelli/identidade-analitica-piloto.md)
- Tokens propostos de intercâmbio: `../docs/crm/identidade-analitica/05-especificacao/tokens-propostos.json` (acervo externo, não requisito de build). Para implementação, usar os papéis descritos aqui e os [owners do sistema visual](docs/design-system/README.md#sistema-vigente-e-catálogo-único).
- [Contrato Fingerprint](docs/agrelli/fingerprint-context-contract.md)

Escopo de execução inicial: shell autenticado `/app` e piloto Inbox. O checkout usa Analítico em `/app` por padrão; login/onboarding e plataforma têm composições próprias. Não aplicar tokens globais sem verificar seus consumidores. `/design` redireciona à vitrine `/design-agrelli`, que não é prova do CRM autenticado. [Escopo técnico](docs/agrelli/identidade-analitica/SDD.md) · [tarefas ativas](openspec/changes/concluir-identidade-analitica/tasks.md).

## 2. Linguagem visual

Branco e cinza frio no claro; carvão frio no escuro; azul cobalto para ação e seleção. Composição reta, bordas finas, cantos discretos, hierarquia tipográfica forte e conteúdo denso sem compressão ilegível. Navegação unificada na sidebar, com módulos e submenus expansíveis (opção 02 aprovada). Header reservado ao contexto e às ferramentas globais. Superfícies planas, sem gradiente decorativo, brilho/glow, vidro ou sombras em cards comuns. Não misturar Executivo ou Editorial.

A marca vetorial **AGX Media 03A — Contínua** substitui a 08A como padrão visual do CRM por aprovação humana em 2026-10-02; usar o pacote e as proporções da seção 12. Nome/logo continuam pelo resolvedor, preservando marcas explicitamente configuradas por instalação/organização. Não redesenhar a partir da imagem rasterizada nem hardcodar nome de tenant.

## 3. Tokens semânticos de cor

Valores de projeto explícitos, não extraídos com conta-gotas. `--color-accent` é preenchimento de ação; `--color-link` serve texto de ação; `--color-focus` serve anel. No escuro, não usar o preenchimento azul escuro como texto pequeno. `border` serve divisórias decorativas; controles que precisam de limite visível usam `border-strong`. Cores de estado sempre acompanhadas por texto/ícone.

| Token | Claro | Escuro |
|---|---|---|
| `--color-bg` | `#F5F7FA` | `#11151B` |
| `--color-surface` | `#FFFFFF` | `#181F28` |
| `--color-surface-elevated` | `#EEF2F6` | `#222C38` |
| `--color-text` | `#152238` | `#F1F5FA` |
| `--color-text-muted` | `#526176` | `#B3C0D1` |
| `--color-text-subtle` | `#606F82` | `#A1B0C4` |
| `--color-border` | `#DCE3EC` | `#344252` |
| `--color-border-strong` | `#7C899B` | `#70839A` |
| `--color-accent` | `#155EEF` | `#155EEF` |
| `--color-accent-hover` | `#104BC5` | `#104BC5` |
| `--color-accent-fg` | `#FFFFFF` | `#FFFFFF` |
| `--color-accent-border` | `var(--color-focus)` | `var(--color-focus)` |
| `--color-accent-soft` | `#EAF0FF` | `#1D3155` |
| `--color-link` | `#104BC5` | `#91B8FF` |
| `--color-focus` | `#155EEF` | `#91B8FF` |
| `--color-success` | `#187145` | `#67D99F` |
| `--color-success-bg` | `#EAF7EF` | `#153A2B` |
| `--color-success-fg` | `#16603D` | `#94E5B7` |
| `--color-warning` | `#955A00` | `#F4C16A` |
| `--color-warning-bg` | `#FFF4DD` | `#3D2C15` |
| `--color-warning-fg` | `#784800` | `#FFD58E` |
| `--color-error` | `#B42332` | `#FF8993` |
| `--color-error-bg` | `#FFF0F1` | `#451F29` |
| `--color-error-fg` | `#9D1C2B` | `#FFB2BA` |
| `--color-info` | `#155EEF` | `#91B8FF` |
| `--color-info-bg` | `#EAF0FF` | `#1D3155` |
| `--color-info-fg` | `#104BC5` | `#B7CFFF` |
| `--color-destructive` | `#B42332` | `#B42332` |
| `--color-destructive-fg` | `#FFFFFF` | `#FFFFFF` |
| `--color-disabled-bg` | `var(--color-surface-elevated)` | `var(--color-surface-elevated)` |
| `--color-disabled-fg` | `var(--color-text-muted)` | `var(--color-text-muted)` |
| `--color-switch-thumb` | `#FFFFFF` | `#FFFFFF` |
| `--color-switch-thumb-border` | `var(--color-switch-thumb)` | `var(--color-switch-thumb)` |
| `--color-success-border` | `#C1DCCE` | `#315A45` |
| `--color-warning-border` | `#EAD6AD` | `#68502D` |
| `--color-error-border` | `#E8C3C8` | `#733E48` |
| `--color-info-border` | `#C7D7F5` | `#3A5682` |

A reconciliação aprovada dos blocos 1–3 da auditoria distingue preenchimento, limite e estado (original em `../docs/crm/identidade-analitica/12-auditoria-dark/AUDITORIA.md`, acervo externo). Cobalto explicitamente configurado como accent usa a paleta base acima em ambos os temas, incluindo hover e texto branco; a comparação é pela semente normalizada #155EEF, sem regra por nome/logo/tenant. Outras sementes, precedência e dados persistidos conservam a resolução existente. O limite de primary e do trilho checked usa accent-border, vinculado ao foco da marca no mesmo elemento: ≥3:1 contra bg/surface/elevated, inclusive no hover. Não exigir ≥3:1 do fill cobalto isolado quando a borda identifica o controle; texto branco sobre accent/hover permanece ≥4,5:1.

Disabled sem busy usa disabled-bg/fg e opacidade 1, preservando o bloqueio funcional. Busy conserva a variante, label, spinner claro e opacidade 1 mesmo quando disabled; não habilita duplicação. Thumb do switch tem papel branco próprio, independente de surface. Seu contorno de 1px ocupa o interior dos 16px (border-box): unchecked usa switch-thumb-border branco sobre border-strong; checked redefine esse token para accent-fg, garantindo limite contrastante sobre o trilho mesmo quando uma marca clara torna o branco insuficiente. Cobalto mantém thumb e contorno brancos; a correção não altera a derivação da marca. Badges são pílulas (radius-full), com contorno semântico sutil de 1px nos dois temas; os novos border de estado são decorativos, não limites de controle e não substituem texto/ícone. Seus hex são decisões de projeto para reconciliar a anatomia aprovada, sem extração da rasterização. Empty-state-icon é circular (radius-full). Estes estados ainda exigem prova de navegador nos consumidores afetados.

### Integração de tokens e marca

- Preservar os nomes consumidos em `app/globals.css`, os aliases shadcn e a ponte Tailwind 4 `@theme inline`; não criar um segundo tema independente.
- `background/foreground`, `card`, `popover`, `muted`, `input`, `primary`, `ring` e variantes legadas devem apontar para os respectivos papéis. `input` → border-strong; `ring` → focus; preenchimento primary → accent + accent-fg. Links e ícones ativos → link, não accent bruto.
- Mapear explicitamente consumidores diretos `accent-50…950`/`neutral-50…950` antes da troca; adotar papéis semânticos nos componentes tocados. A rampa de marca existente continua gerada pelo resolvedor; não improvisar onze cores paralelas em cada tela.
- `lib/branding/css.ts` emite CSS por instalação/organização com maior especificidade. A implementação deve integrar os papéis novos nesse fluxo, com o mesmo conjunto de tokens nos dois temas e validação de contraste. Não usar `!important` ou inline no html para vencer o resolvedor.
- Cobalto é a referência Agrelli. Organizações com marca explícita continuam respeitando o resolvedor. O piloto deve provar a marca Agrelli no contexto autorizado e a compatibilidade do resolvedor em fixtures; a autorização específica de cobalto para este ambiente está delimitada abaixo; não autoriza alteração de outras organizações.
- Paletas de success/warning/error representam estado funcional, não troca da identidade. Botão destrutivo usa destructive/destructive-fg nos dois temas; error do escuro é texto/ícone, não fundo com texto branco.
- Preferência existente `light | dark | system`, chave de armazenamento e script antes da hidratação são preservados. `data-theme` continua sendo a fonte de tema efetivo. Preservar alternância por teclado e atualização de preferência sem reset de filtros/rascunhos.

## 4. Tipografia, ícones e medidas

Sans: **Inter**, pesos 400/500/600/700, pela infraestrutura `next/font` já usada no projeto, sem CDN no cliente. Mono: **IBM Plex Mono** 400/500, já existente, apenas IDs/dados técnicos. Fallbacks `ui-sans-serif, system-ui, sans-serif` e `ui-monospace, monospace`. Fonte é decisão de implementação proposta para reproduzir a referência, não identificação forense da imagem. Não importar fontes de `app/design` dentro de componentes compartilhados; usar um módulo de fontes compartilhado na implementação.

| Papel | Tamanho / entrelinha / peso |
|---|---|
| Título de página | 24 / 32 / 700 |
| Título de seção | 18 / 26 / 600 |
| Título de card | 16 / 24 / 600 |
| Corpo / controles / navegação | 14 / 20 / 400–600 |
| Metadados / preview | 13 / 20 / 400 |
| Caption / badge / timestamp | 12 / 16 / 500 |
| KPI quando houver dado contratado | 28 / 36 / 700, tabular-nums |

Sem texto informativo menor que 12px. Valores/datas em tabelas usam tabular-nums. Manter conteúdo acessível quando truncado. Ícones continuam saindo de `lib/ui/icons.ts`, família Phosphor, peso regular; 16px em controles, 20px na navegação, 24–32px em vazio. Seleção por fundo/borda/texto, sem trocar o significado do ícone. Sem biblioteca nova de ícones.

Espaçamento em px: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Controle 36px; compacto 32px; grande e alvo de toque 44px. Abaixo de 1024px ou com ponteiro coarse, mínimo 44px. Linha de tabela min 44px, conversas min 72px, crescendo com texto/zoom. Página padding 24px desktop e 16px mobile; grid gap 16px, seções 24px. Raio controle/item 4px, card/painel/dialog 8px; badge, avatar e recipiente de ícone de empty state usam radius-full (9999px). Borda 1px; foco 2px + offset 2px. Sem altura fixa que corte textos.

Sombras: nenhuma em cards; overlay claro `0 8px 24px rgba(21,34,56,.12)`, escuro `0 8px 24px rgba(0,0,0,.32)`. Scrim claro rgba(21,34,56,.42), escuro rgba(0,0,0,.56). Camadas nomeadas: conteúdo 0, sticky 10, header 20, menu 30, scrim 40, dialog/sheet 50, tooltip 60, toast 70; menus em dialogs pertencem ao mesmo contexto do overlay.

Transições 120ms para cor, 180ms para expansão/overlay, easing `cubic-bezier(.2,0,0,1)`. `prefers-reduced-motion` remove deslocamento, pulse e transições não essenciais. Foco e conteúdo não aguardam animação.

## 5. Shell e navegação

**Revisão aprovada em 2026-10-02: opção 02 — Módulos expansíveis.** Substitui a divisão anterior entre módulos no header e menu local. Ver [cópia da prancha no catálogo](public/design-agrelli/09-sidebar-unificada--02-modulos-expansiveis.png), com original no acervo externo `../docs/crm/identidade-analitica/09-sidebar-unificada/`. Imagem orienta composição; catálogo, acessibilidade e medidas escritas governam a implementação.

Sidebar única ocupa a altura disponível, incluindo a faixa ao lado do header: aberta **248px**, recolhida **64px**. Topo contém marca resolvida (03A + Media no padrão; overrides preservados) e seletor de organização quando aplicável. Miolo rolável contém os cinco módulos permitidos e seus submenus. Rodapé mantém Configurações, recolher/expandir e VersionFooter nas condições existentes. Sidebar ocupa espaço real no grid, sem margem compensatória.

Header **64px** na coluna do conteúdo: breadcrumb contextual à esquerda; busca global, avisos, idioma, tema e conta à direita. Em telas estreitas, inclui abertura do drawer e menu de ferramentas secundárias. **Não recolocar módulos, tabs de módulos ou seletor de módulo no header.** Breadcrumb identifica localização, não substitui o menu principal. Busca conserva label/tooltip e Cmd/Ctrl+K. A data ilustrada em conceitos não cria novo relógio/seletor global.

Menu expandido: link do módulo abre sua entrada permitida; botão chevron separado abre/fecha os submenus, com `aria-expanded`/`aria-controls`. O módulo da rota ativa abre ao navegar; a escolha manual de expansão não navega. Destino atual usa `aria-current=page`; módulo ativo mantém sinal próprio. Grupos e destinos menos frequentes continuam alcançáveis, incluindo hubs por Visão geral quando necessário.

Menu recolhido: cinco botões de módulo permitidos com ícone e nome acessível; abrir revela painel flutuante com destinos, por clique/teclado, nunca apenas hover. Escape fecha e retorna foco ao disparador. O painel é transitório, não segunda sidebar. Preservar tema/marca nos portals. Cookie/ação existentes continuam autoridade do recolhimento desktop; não criar persistência de favoritos nesta opção.

| Módulo global | Destinos atuais a projetar | Entrada preferida, se permitida |
|---|---|---|
| Jornada | grupo analise, incluindo Jornada, Desempenho, Meta Ads, Atividades, Evolução e Audit Log | /app/journey; fallback primeiro permitido |
| Atendimento | grupos atendimento + canais; Canais como seção local secundária | /app/inbox |
| Comercial | grupo crm | /app/crm |
| Inteligência | grupo ia | /app/ai |
| Administração | grupo organizacao e portas de plataforma já autorizadas | /app/settings |

Essa é uma projeção visual do catálogo existente. Filtrar por `destinosDaInterface/canSee` e preservar presets, papéis, busca e links profundos. Não duplicar listas de destinos em componentes, renomear URLs ou elevar permissão. Grupos vazios desaparecem. Entrada preferida negada usa primeiro destino permitido. Rota mais específica vence no estado ativo; `/app/settings/tenant/pipelines` continua Comercial conforme catálogo. Hub existente continua alcançável na sidebar por “Visão geral”; não perder destinos menos frequentes.

Os cinco módulos permitidos permanecem disponíveis na lateral independentemente da página atual; a rota define destaque e expansão inicial. Administração não implica ser administrador de plataforma.

## 6. Responsividade e rolagem

- ≥1280px: header contextual; sidebar unificada aberta/fechada. Inbox usa três colunas **somente** com área útil ≥1000px: lista 280px, conversa min 400px, contexto 280px, dois divisores. Com mais espaço, lista até 320px e contexto até 320px. Usar medida/container da área disponível, não viewport isolada.
- 1024–1279px: mesma sidebar 248/64; contexto do Inbox em Sheet conforme área útil. Header mantém ferramentas acessíveis; não recebe seletor de módulos.
- 768–1023px: sidebar desktop oculta; botão no header abre drawer com a mesma navegação hierárquica. Duas colunas de Inbox apenas se área útil ≥680px; caso contrário uma.
- <768px: menu no header de 64px abre drawer com módulos e destinos; Inbox alterna lista/conversa por selectedId, com voltar sempre acessível inclusive em loading/404. Ficha em Sheet. Header mostra breadcrumb contextual, busca e menu que contém ações secundárias.
- Preferência de sidebar desktop não é apagada ao entrar no mobile. Sem scroll horizontal da página a 360px; tabelas podem ter scroll local identificado. Testar 390, 768, 1024, 1280, 1440, 1920px e zoom 200%.
- Shell usa altura disponível/dvh, considerando banners reais. Header/filters/composer permanecem visíveis; lista, thread e contexto rolam independentemente. Não reaplicar `calc(100dvh - 3.5rem - ...)` antigo após aumentar header. Safe-area e teclado mobile não podem cobrir o composer.

## 7. Componentes e estados obrigatórios

| Família | Variantes / estados | Regra |
|---|---|---|
| Button | primary/default, secondary/outline, ghost, link, destructive; hover, pressed, focus, disabled, busy | Preservar API atual/aliases. Busy mantém largura, label e aria-busy; bloqueia duplicação |
| Input/Textarea/Select | vazio, preenchido, focus, erro, disabled, readonly | Label persistente, helper/erro associado; placeholder não substitui label |
| Tabs | padrão, ativo, focus, disabled | Ativo sublinhado 2px e texto link; teclado/semântica Radix preservados |
| Badge | neutral, info, success, warning, error | Texto+cor; nunca seleção de rota baseada só em badge |
| Table/list | loading, data, vazio, sem resultado, erro, selecionado | Sem checkbox/ação em lote se não existir comportamento contratado |
| Menu/Tooltip/Dialog/Sheet | fechado, aberto, foco, confirmação | Escape, foco inicial/retorno, trap modal; não trocar primitive acessível por div |
| Empty/Error | sem dados, sem resultado, sem acesso, erro recuperável | Mensagem específica; retry só quando readback pode ser repetido; 403 não vira “sem dados” |
| Skeleton | entrada inicial; atualização em background | Geometria do conteúdo, aria-busy; não apagar dado anterior válido a cada refetch |
| Toast/banner | sucesso, aviso, erro, conexão | Não roubar foco; live region adequada; erro persistente também próximo da ação |

## 8. Composições e verdade dos dados

**Inbox:** preservar Fila/Minhas/Todas/Fechadas/Automático, filtros, permissões, seleção/deep-link, unread, teclado J/K, realtime e rascunhos. Estado vazio da captura não elimina ConversationHeader, ChatThread, Composer ou CRMSidePanel. Exploded usa somente exemplos sintéticos rotulados; não semear banco ativo. Bloqueio de envio, conversa fechada, janela de canal, readonly, citação, mídia e retenção continuam pelos mesmos contratos. Eventos de abrir conversa podem marcar como lida; a prova com dados deve usar fixture isolada autorizada.

**Jornada:** observação técnica não é pessoa, lead, inscrição, clique ou conversão. O período de relatório de sete dias não é a janela de avanço de 24 h do exemplo sintético maturado. Período, janela, maturação e disponibilidade vêm do DTO/contrato proprietário da Jornada; o rótulo da imagem não cria seletor funcional nem fixa política temporal. Não implementar gráfico Origem→VSL2→form como conversão nem inventar origem mensurada. Só exibir indicadores/pares realmente retornados com denominador, amostra e proveniência. Truncamento/conflito/desconhecido não viram zero.

**Funis:** manter lista de funis e ações atuais. Checkboxes desenhados por geração não criam seleção em lote; detalhes de kanban permanecem em sua rota. **Configurações:** manter grupos e ações existentes, permissões e descrições traduzidas. Cards inteiros como link com foco, sem link aninhado.

## 9. Critérios de aceite

Comparar mesma viewport, estado, tema e sidebar com referência aprovada. Medir DOM de header/sidebar/colunas, contraste e overflow; revisar tipografia, alinhamento, densidade e hierarquia com imagens. Não aprovar por semelhança de cor apenas.

Texto normal ≥4,5:1, grande ≥3:1; foco e limites essenciais ≥3:1; teclado integral, labels, nomes acessíveis e estados anunciados. Estes são critérios de projeto; o relatório numérico valida pares propostos, não certifica o runtime. Aplicar todos os estados em claro e escuro, incluindo menus/portals e `system`.

Gates do piloto e expansão estão no plano de migração vinculado. Ordem obrigatória: fundamentos → primitives → componentes compostos → shell → composições de feature → páginas. Exploded aprovados. Antes de iniciar a migração operacional, fechar a autorização das condições do backup ou sua dispensa explícita pelo proprietário. A vitrine já implementada permanece uma demonstração local da direção, sem equivaler a essa migração.

## 12. Marca padrão — AGX Media 03A

Substitui a marca Agrelli 08A por aprovação humana em 2026-10-02. Nome de apresentação **AGX Media**, sem LLC. Implementação e proveniência: [contrato 03A no CRM](docs/agrelli/identidade-analitica/MARCA-AGX-03A.md); o pacote vetorial fonte `../docs/agx-media/identidade/03A-final/README.md` é do acervo externo. Histórico 08A preservado.

Sidebar aberta usa assinatura completa em paths, viewBox 561×108, altura 28px e largura proporcional. Sidebar recolhida usa X extraído da mesma 03A, viewBox 112×108, largura 32px e altura automática. Marca cobalto #155EEF; lettering Media #152238 no claro/#F1F5FA no escuro via token de texto. Não adicionar nome da organização sob a assinatura quando não há seletor funcional.

Favicon usa X branco em fundo cobalto no claro e carvão #222C38 no escuro, PNGs aprovados 16/32/48/64/180/192/512. `/brand-icon/[size]?theme=light|dark` seleciona tema; parâmetro inválido cai no claro. Favicon acompanha tema efetivo do usuário, inclusive Sistema; Apple/manifest usam a versão clara universal. URLs recebem versão agx-03a-1 para renovar cache.

Aliases exatos sem URL de logo: Agrelli, Agrelli Local, AGX Media, AGX Media LLC; fallback do produto também usa 03A. Logos explícitos e outras marcas continuam soberanos. Não renomear pacote, banco, e-mails ou identidade de autenticação. A mudança desta etapa cobre marca e favicon, não resolve os demais achados da auditoria visual.

## Jornada — composição de referência validada

Em 02/10/2026 o proprietário validou [Canvas + cockpit + investigação integrada](docs/agrelli/jornada-aquisicao/VISUAL.md) como base evolutiva da Jornada. Próximas propostas preservam o layout base e refinam conteúdo, interação e dados. Conversa com IA, perguntas padrão e templates são complementares. A aprovação da composição não altera os tokens, a sidebar unificada nem a marca vigente deste contrato; a imagem conserva lettering histórico.

### Reconciliação V01 — base executável da composição 01

Esta revisão formalizou o contrato para V02–V07 do [DAG de origem](docs/agrelli/identidade-analitica/TASKS.md), sem declarar aceite de runtime. Entradas: [handoff](docs/agrelli/jornada-aquisicao/HANDOFF-identidade-visual.md), [prancha 01](docs/agrelli/jornada-aquisicao/visuals/01-canvas-cockpit-investigacao.png) e, no acervo externo `../docs/crm/identidade-analitica/11-fidelidade/`, mapa `V00-MAPA.md` e medidas `v00-browser.json`. V00 registrou 1280×720, Jornada vazia, Inter, sidebar 248px, header 64px e padding externo/interno de 24px cada; não demonstrou a composição analytics. O acento observado foi #246B45 no claro e #39885C no escuro. São medidas do baseline, não novos tokens aprovados.

**Composição e densidade.** Na coluna de conteúdo, título/subtítulo compactos e filtros precedem o canvas. A região superior combina canvas predominante à esquerda e contexto da seleção com IA à direita. A região inferior combina cockpit e investigação detalhada. O contexto mantém relação com a seleção do canvas; trocar tema ou recolher sidebar não deve perder recorte, seleção ou zoom. Conversa livre, perguntas padrão e templates complementam essa anatomia, conforme capacidade disponível; a imagem 02 não substitui o layout 01. O cockpit e a investigação pertencem ao conteúdo, não se estendem sob a sidebar.

As proporções raster orientam predominância e alinhamento, não dimensões absolutas. Sidebar 248/64px, header 64px, página 24px desktop/16px mobile, gap 16px, separação de seções 24px e escala tipográfica da seção 4 permanecem a régua. Deve existir **um único padding de página** entre shell e conteúdo; o 24+24 observado em V00 não é alvo. Padding interno de cards pertence ao card e não repete margem de página. Título 24/32, seções 18/26, cards 16/24, controles 14/20 e KPIs 28/36: não ampliar hero ou comprimir texto para reproduzir pixels aproximados do gerador.

| Elemento aprovado | Componente/owner existente | Medida ou regra executável | Prova exigida na implementação |
|---|---|---|---|
| Sidebar e header contextual | AnalyticShellFrame / AnalyticSidebarNavigation | 248/64px e 64px; módulos somente na lateral | DOM, teclado, rota ativa e destinos permitidos |
| Título e filtros acima do canvas | composição da Jornada / AnalyticsFilters | escala seção 4; controles 36/32px e toque 44px; wrap sem cortar labels | alinhamento, altura, foco e overflow |
| Canvas predominante | AnalyticsCanvas / React Flow | maior área da região superior; nós usam superfície, texto e borda semânticos, raio 8px; controles 4px | área útil, seleção, zoom/minimap e contraste |
| Seleção e IA à direita | AnalyticsContextPanel | painel de contexto com título 16/24 e corpo 14/20; ações acessíveis | relação seleção→contexto e estados reais/sintéticos identificados |
| Cockpit abaixo | AnalyticsCockpit | KPIs 28/36, labels ≥12px; gap 16px; sem sombra de card | mesma consulta/denominador do canvas; estados sem números fabricados |
| Investigação abaixo | AnalyticsInvestigator | timeline e fatos técnicos com escala comum; texto longo quebra sem cortar | continuidade de seleção, ordem de leitura e acesso a evidências permitidas |
| Estados e feedback | AnalyticsStates + primitives existentes | loading/vazio/parcial/erro/sem acesso distintos | teclado, anúncio e ausência de zero artificial |

**Adaptação responsiva.** Com área útil suficiente, conservar canvas+contexto acima e cockpit+investigação abaixo. Quando a área útil não comportar leitura e controles, empilhar primeiro canvas, depois contexto/IA, cockpit e investigação; filtros quebram linha. Abaixo de 1024px a navegação usa o drawer já contratado. Não encolher fontes, criar outra navegação ou impor largura mínima à página para manter duas colunas. Canvas pode ter navegação interna; página a 360px não pode ter overflow horizontal. Ordem DOM/foco acompanha a leitura; seleção e recorte permanecem compartilhados. Validar os viewports da seção 6, zoom 200% e sidebar aberta/recolhida antes de fixar qualquer largura de painel que a prancha não especifica.

**Superfícies e acessibilidade.** O branco/cinza frio e o cobalto usam os valores escritos nas seções 3–4; brilho, glow, gradientes e sombras suaves da rasterização não são efeitos a copiar. Cards comuns ficam planos. Divisórias decorativas usam border; em Button outline/secondary e controles cujo limite identifica a ação, a borda visível usa border-strong ou outro par semântico comprovado ≥3:1 contra a superfície adjacente. Não suavizar essa borda abaixo de 3:1 para aproximar a imagem. Ghost/link conservam sua semântica e foco; não recebem borda obrigatória inventada. Texto normal permanece ≥4,5:1 e foco ≥3:1, medidos em claro/escuro e nos estados pertinentes.

**Autorização de cor delimitada.** Em resposta à origem ainda não comprovada do verde, o proprietário autorizou: “Sim, usar cobalto neste ambiente”. O root informou a operação concluída pelo formulário existente `/app/settings/marca`, na sessão admin autorizada: somente o acento do tenant atual foi salvo como #155EEF; reload confirmou #155EEF no claro e derivação #3B7DFF no escuro, link #6499FF. Instalação e outras organizações foram preservadas. Este é readback comunicado pelo root, não execução ou verificação independente de V01; esse readback derivado é histórico e motivou a reconciliação dos blocos 1–3 descrita na seção 3; não representa a paleta aprovada nem prova do runtime após a correção. Não inferir acento por nome/logo, substituir configurações de outros tenants, criar default novo no resolvedor ou contornar sua precedência por CSS. A fonte era cor herdada da instalação conforme formulário observado pelo root; A correção autorizada do cobalto explícito ocorre no adaptador analítico, pela semente normalizada, preservando o resolvedor legado e a derivação das demais sementes; o aceite posterior exige readback nos dois temas. A autorização de cor não altera a regra de seleção dos assets 03A da seção 12.

**Fronteira de dados e implementação.** Analytics T08-P está aceita como preparação e congelada no owner Jornada. Reutilizar seus componentes/APIs/controller e o DTO; não duplicar JourneyAnalytics, calcular métricas no CSS/UI ou editar componentes congelados para acomodar a prancha. Alteração anatômica necessária exige liberação conjunta dos owners antes da escrita. Demonstração V07 usa fixtures sintéticas rotuladas; nenhum backend mock é ativado como serviço ou apresentado como backend real. Dados indisponíveis continuam indisponíveis. Sete dias identifica período de entrada/relatório no exemplo; 24 h é janela ilustrativa de avanço. O [contrato analítico](docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md) e o DTO governam política, maturação, disponibilidade, cobertura e denominadores; nenhuma política é reimplementada pela frente visual. Integração autenticada e prova de backend pertencem a T08-I/V09 e seus gates.

### Regras de composição reconciliadas — 2026-10-03

O recorte aplicado da Jornada permanece visível antes do canvas. O editor de filtros inicia recolhido em disclosure nativo com summary acessível; abrir/fechar conserva sua montagem e rascunho. Limpar conserva o contrato existente de reiniciar apenas o editor. Busy mantém os gates de aplicação e leitura. O minimapa consome dimensões reais dos cartões, devolvidas ao grafo controlado; não inventar altura fixa nem congelar dados, idioma ou seleção para obter geometria. Na rota composta, o shell fornece o único padding analítico de página e o cabeçalho externo cobre loading/erro/negação; a vitrine independente conserva seu título. O legado mantém seu padding.

Disabled neutro/opacidade 1 também se aplica a Input, Textarea, SelectTrigger e Switch. O switch conserva thumb branco e contorno neutro; checkbox em forced-colors usa apenas sua representação nativa. A vitrine demonstra esses estados com componentes reais. Prova de apresentação sintética não demonstra autorização, configuração analítica ou disponibilidade do motor na rota autenticada.
