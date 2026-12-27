---
id: "J054"
kind: "frontend-geometry"
dependsOn: ["J053"]
read: ["DESIGN.md", "app/app/journey/_components/analytics/AnalyticsCanvas.tsx"]
write: ["app/app/journey/_components/analytics/AnalyticsCanvas.tsx", "docs/agrelli/jornada-aquisicao/TASKS.md"]
---

# J054 — Enquadrar todos os nós ao ajustar o canvas estreito

Defeito reproduzido no componente real com golden sintético em390×852:
o botão Ajustar mantém zoom0,5 e deixa os nós com left−18/right330 dentro
de um canvas312px. A prova anterior verificava escala válida, não enquadramento.

Causa: o consumidor aceita o minZoom padrão0,5 do React Flow; a extensão do
grafo exige escala menor nesta área útil. Configurar o limite pela API pública,
sem patch/upgrade da dependência, mudar layout dos nós ou recalcular métricas.
Ampliar continua disponível para leitura; fit é uma visão geral navegável.

Aceite: RED/GREEN de geometria no browser atribuído, todos os quatro nós
inteiros após Ajustar, sem overflow da página; ampliar/reduzir/selecionar
mantidos, regressão fechada e tipagem. A captura da viewport é a referência
visual: o recorte por seletor em páginas longas retornou só o fundo e não vale
como prova. Demais viewports continuam no gate da missão.

Sem dados reais, API, configuração de tenant, autorização, banco ou provider.
Liberação focal do freeze visual sob o acordo de redesign integrado.
