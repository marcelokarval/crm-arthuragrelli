---
id: "J051"
kind: "frontend-regression"
dependsOn: []
read: ["app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx", "app/app/journey/_components/analytics/AnalyticsWorkspace.saved-views.test.tsx"]
write: ["app/app/journey/_components/analytics/analytics-workspace.ts", "app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx", "app/app/journey/_components/analytics/redesign.vitest.config.mts", "docs/agrelli/jornada-aquisicao/TASKS.md"]
---

# J051 — Preservar investigação do run aplicado ao editar o rascunho

Regressão anterior às alterações J050, reproduzida pelo teste existente
“Investigator e fatos usam API do run e edição do rascunho não troca callbacks”.
Editar o período chama `invalidate()`, que aborta a leitura de evidência ainda
vinculada ao run exibido. A resposta não chega ao Investigator.

Separar a geração das leituras do run aplicado da geração de preparação.
Edição continua invalidando abertura pessoal atrasada e seleção de visão;
nova execução, configuração, namespace, unmount e negação invalidam ambas.
Não alterar transporte, guard, contrato de evidência, escrita ou persistência.

Aceite: teste existente antes vermelho deve carregar episódio e fatos após
edição; fortalecer prova de sinal não abortado e do período aplicado original.
Regredir os testes fechados Workspace, JourneyAnalytics, pure helpers e
saved-views (incluindo abertura atrasada, ator/org e revogação).

Correção serial de preservação funcional sob o redesign aprovado. J050 aguarda
esta resolução; não cria autorização de operação de IA/M3 ou dados reais.
