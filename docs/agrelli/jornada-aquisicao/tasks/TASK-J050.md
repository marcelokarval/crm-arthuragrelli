---
id: "J050"
kind: "frontend-redesign"
dependsOn: []
read: ["DESIGN.md", "docs/agrelli/jornada-aquisicao/VISUAL.md", "app/app/journey/_components/analytics/analytics-workspace.ts"]
write: ["app/app/journey/page.tsx", "app/app/journey/_components/analytics/AnalyticsWorkspace.tsx", "app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx", "app/app/journey/_components/analytics/AnalyticsWorkspaceOverview.tsx", "app/app/journey/_components/analytics/JourneyAnalytics.tsx", "app/app/journey/_components/analytics/JourneyAnalytics.test.tsx", "app/app/journey/_components/analytics/redesign.vitest.config.mts", "lib/ui/analytic-journey.css", "lib/i18n/dicionario.ts", "docs/agrelli/jornada-aquisicao/TASKS.md"]
---

# J050 — Compor a Jornada antes da primeira análise

Pedido de redesign completo e plano da missão aprovados pelo proprietário.
Problema reproduzido: catálogo real vazio deixa a Jornada reduzida ao seletor;
a composição01 não aparece antes de um run. A ausência de dados não justifica
omitir a anatomia contratada.

Entregar canvas principal em estado explicativo, contexto à direita e
cockpit/investigação abaixo, preservando configuração, consulta e todos os
consumidores reais. Não fabricar grafo, números, run ou disponibilidade de IA.
No espaço estreito, manter ordem DOM e sequência contínua. Ocultar a
apresentação inicial quando um run/estado real assumir a superfície; negação
continua fechando o contexto completo.

RED automatizado no componente real: catálogo vazio e catálogo disponível sem
seleção precisam manter as quatro regiões, sem executar consulta. Regressão
dos testes existentes de Workspace/JourneyAnalytics. Browser no produto real
vazio e nos cenários explícitos com dados; medidas/CSS e traduções pertinentes.

Sem edição de controller, transporte, auth, banco, configurações privadas ou
providers. Implementação serial nesta sessão. A aprovação da missão permite
somente a revisão final independente de leitura, não agentes implementadores.
Estado e evidência permanecem no índice proprietário.

Mesmo owner de apresentação: `JourneyAnalytics.tsx` e
`JourneyAnalytics.test.tsx` integram o overview nos estados loading, empty,
error e run_expired. Não alterar ReadyAnalytics/controller/DTO: somente a
anatomia de estados sem resultado, preservando anúncio/retry e negando a
composição quando o estado for denied. RED para as quatro regiões desses
estados antes da escrita; os cenários existentes passam a usar essa mesma
apresentação, em vez de um skeleton retangular isolado.

Refinamento da mesma anatomia: cabeçalho contextual e ações na mesma faixa;
catálogo compacto sem retirar descrições, paginação ou retry. RED browser no
produto1280×940: catálogo178px e canvas começando em439px. O instrumento da
missão usa132px/350px como regressão local de densidade, não novas medidas
normativas nem prova de fidelidade visual integral.
