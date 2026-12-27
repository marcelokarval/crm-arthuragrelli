# Handoff V07 — composição sintética e pendências de integração

2026-10-02. Continuação do DAG em TASKS.md, não é um novo plano. V00–V06 e V08 aceitas. V07 implementada e exercitada com dados sintéticos; fidelidade integral ainda aberta. V09/V10 dependem de T06/T07/T08-I aceitas. Este documento não libera escrita nos arquivos congelados nem autoriza operação externa.

## Entrega disponível

`/design-agrelli#jornada` consome JourneyAnalytics real, com analytics-golden-v1.json validado pelos schemas existentes. Nenhuma consulta, recalculadora de DTO, persistência ou IA ativa. Somente duas páginas sintéticas de evidência da relação Página A → formulário; demais seleções/cursor posterior ficam indisponíveis. Sete estados demonstráveis, sem números nos estados de falha. Captura no acervo11-fidelidade/v07-jornada-light-wide.png.

Allowlist executada: app/design-agrelli/_components/journey-specimen.tsx, review-studio.tsx, app/design-agrelli/studio.css e lib/ui/analytic-journey.css. Não foram alterados AnalyticsCanvas, AnalyticsFilters, controllers ou contratos. Composição: canvas/contexto3:1 em área suficiente, cockpit/investigação abaixo, pilha em área estreita. KPIs1/2/4 colunas segundo largura útil. Tokens semânticos incluem minimapa claro/escuro.

Revisão independente Astra6low favorável ao CSS, com os dois desvios abaixo. Executor reportou63 testes existentes, lint e typecheck exit0. Root exercitou sete estados, seleção, paginação, preservação de seleção entre temas e ausência de overflow nas larguras360/390/768/1024/1280/1440/1920. Não é prova de backend, IA ou integração autenticada da nova Jornada.

## Pendências para reserva conjunta com owner Jornada

1. **Minimapa vazio.** Root observou quatro nós no canvas, zero elementos de nó no SVG do minimapa e somente sua máscara. Luna6high investigou e Sol6.1medium revisou independentemente: presentation.ts cria nós sem dimensões; AnalyticsCanvas fornece nodes controlados sem onNodesChange. No xyflow/react12.11.6, minimap lê internals.userNode; a medição interna emite changes dimensions, mas o objeto público não recebe a atualização. CSS não corrige a ausência de elementos.

   Recomendação revisada: propagar medições reais ao array controlado via applyNodeChanges ou mapa local de measured por ID. Preservar seleção externa, dados, tradução e reconciliação quando query/IDs mudarem. Não usar altura fixa inventada como solução: initialWidth/Height faz o gate passar, mas mantém geometria estimada e interfere na dimensão inline inicial. Provar nós no minimapa após medição, troca de seleção/resultado/locale e comparar limites com canvas. Diagnóstico estático corroborado pelo browser do root; nenhum patch aplicado ou validado.

2. **Filtros densos acima do canvas.** AnalyticsFilters mostra explicações e editor avançado completos, ocupando mais altura que a composição01 aprovada. Reservar apresentação compacta com abertura explícita do editor avançado, preservando semântica, ações, nomes acessíveis e estados. Não esconder controles por CSS. A introdução da própria vitrine já foi condensada; isso não resolve a anatomia do componente congelado.

3. **Integração da rota autenticada.** page.tsx continua com composição anterior e padding próprio, além do padding do shell. T08-I deve integrar o componente e remover duplicação no owner da página; V09 verifica resultado, sem duplicar implementação de API. V10 cobre zoom200%, regressão integrada e cenários ainda não provados, inclusive toast com action+cancel simultâneos e rótulos longos.

## Disposição

Entrega visual sintética disponível como insumo para T08-I, com desvios explícitos. Não marcar fidelidade integral ou produção comprovada. Reconciliar ownership antes de editar os dois componentes congelados. Este handoff foi persistido localmente; não foi enviado a outra sessão.
