---
id: "J049"
package: "T06"
kind: "local-runtime-correction"
dependsOn: []
read: ["app/api/v1/acquisition/journey/saved-views/route.ts", "app/app/journey/_components/analytics/AnalyticsWorkspace.tsx"]
write: [".env.local#NEXT_PUBLIC_APP_URL", "tests/e2e/analytic-journey-local-origin.mjs", "docs/agrelli/jornada-aquisicao/TASKS.md", "docs/testing/user-journey-map.md", "docs/agrelli/identidade-analitica/TASKS.md", "../docs/crm/identidade-analitica/14-retomada-fidelidade/RESULTADO.md"]
---

# J049 — Alinhar a origem do develop autorizado

## Problema reproduzido

Na sessão autenticada de `http://127.0.0.1:3020/app/journey`, o catálogo retorna
200 vazio, mas `saved-views`/`capabilities` retorna403. A checagem de origem
antecede inclusive a validação de Content-Type: o mesmo navegador recebe403,
em vez de415, com `text/plain`. O workspace fecha na negativa da capacidade
pessoal. Não é prova de falta de papel do usuário.

## Autorização e entrega

O proprietário autorizou conferir/ajustar somente `NEXT_PUBLIC_APP_URL` para
`http://127.0.0.1:3020` e reiniciar somente o Next existente nessa porta.
Preservar todos os demais bytes da configuração; não imprimir valores
protegidos. Nenhuma alteração de guard, CSRF, RBAC, MFA ou autoridade pessoal.

## Prova finita

Antes do ajuste, o teste standalone de navegador deve falhar porque a consulta
de capacidades recebe403. Depois do ajuste e do restart autorizado, repetir
o mesmo teste: capacidades200, catálogo200 e seletor de configuração visível,
sem “Sem acesso”. Não requer catálogo não vazio nem cria configuração.
O teste não carrega env/setup E2E, não autentica, não guarda sessão e só faz
leituras tipadas. Exigir navegador atribuído, sessão já autenticada e alvo
loopback exato.

## Exclusões e encerramento

Sem migrations, seeds, grants, cadastro de funil, runs, provider, workers,
deploy ou alterações em outros projetos. Catálogo vazio mantém J023/J026 e
prova de canvas real pendentes. Registrar resultado no índice existente.
