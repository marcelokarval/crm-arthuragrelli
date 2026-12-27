---
id: "J053"
kind: "frontend-accessibility"
dependsOn: []
read: ["DESIGN.md", "app/app/journey/_components/analytics/AnalyticsCockpit.tsx", "app/app/journey/_components/analytics/AnalyticsCanvas.tsx"]
write: ["app/app/journey/_components/analytics/AnalyticsCockpit.tsx", "app/app/journey/_components/analytics/AnalyticsCockpit.test.tsx", "app/app/journey/_components/analytics/AnalyticsCanvas.tsx", "app/app/journey/_components/analytics/redesign.vitest.config.mts", "lib/ui/analytic-journey.css", "lib/ui/icons.ts", "docs/agrelli/jornada-aquisicao/TASKS.md"]
---

# J053 — Semântica acessível do cockpit e atribuição do canvas

Na expansão aprovada do redesign, auditoria axe no componente real com o DTO
sintético publicado reproduziu dois grupos de definição inválidos: botões
eram irmãos de dt/dd dentro do agrupamento. A atribuição preservada do React
Flow usava10px e cinza#999 sobre branco, contraste2,84:1. Os controles
recebem aria-label do catálogo, mas seu div não possui papel que aceite nome.

Correção somente de apresentação/semântica: manter botões e callbacks em dd,
preservar atribuição/link/licença com fonte≥12px e cores semânticas e nomear
os controles por grupo. Sem editar dependência, engine, DTO, métrica, hooks,
transporte, auth ou banco. Liberação focal do freeze visual para estes paths
sob o acordo integrado da missão, não reabertura funcional de T08.

Aceite: RED/GREEN de estrutura acessível do cockpit; browser/axe da mesma
fixture em tema claro/escuro; regressões fechadas existentes e tipagem.
Avisos inconclusivos por geometria/offscreen devem ser diagnosticados e
registrados, não convertidos em certificação integral.

Diagnóstico do controle: a versão instalada e o
[componente upstream consultado](https://raw.githubusercontent.com/xyflow/xyflow/main/packages/react/src/additional-components/Controls/Controls.tsx)
não encaminham `role` para o Panel. Passar a prop diretamente não corrigiu o
DOM. A composição local usa Panel/ControlButton/useReactFlow/useStore públicos,
mantendo as três ações, limites de zoom e ícones do barrel existente. Sem
upgrade, patch de node_modules ou alteração de layout/dados do grafo.
