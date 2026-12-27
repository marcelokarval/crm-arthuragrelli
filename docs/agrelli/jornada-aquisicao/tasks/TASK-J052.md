---
id: "J052"
kind: "frontend-i18n"
dependsOn: []
read: ["tests/unit/i18n-espanhol-cobre-a-tela.test.ts", "app/app/journey/_components/analytics/AnalyticsM3Artifacts.tsx", "app/app/journey/_components/analytics/AnalyticsSavedViews.tsx", "app/app/journey/_components/analytics/AnalyticsConversation.tsx"]
write: ["lib/i18n/dicionario.ts", "docs/agrelli/jornada-aquisicao/TASKS.md"]
---

# J052 — Completar espanhol da superfície atual

Gate proprietário reproduziu 13 chamadas `t()` sem tradução (88/89 testes
compartilhados verdes). Adicionar traduções das chaves existentes, mantendo
português canônico, varredura integral, exceções e APIs intactos.

Aceite: configuração fechada `tests/unit/analytic-fidelity.vitest.config.mts`
aprova cobertura das chaves atuais e das chaves novas de J050. Não equivale ao
aceite funcional J033 nem à autorização de dados ou operações M3.
