---
id: "J048"
package: "T05/T06"
kind: "implementation"
dependsOn: ["J017"]
read: ["lib/agrelli/journey/analytics/cursor-store.ts", "lib/agrelli/journey/analytics/transaction-retention.ts", "lib/agrelli/journey/analytics/transaction.ts"]
write: ["lib/agrelli/journey/analytics/cursor-store.test.ts"]
---

# J048 — Alinhar o mock do cursor ao gate final de validade

## Problema único

A rodada focal de J017–J019 reproduziu uma falha: o mock de cursor-store.test.ts não responde a check_cursor_live_v1; o helper retorna unavailable mesmo no cenário positivo. Não é evidência de defeito no store ou SQL reais.

## Entrega e aceite

Responder ao gate no mock positivo, conferir seu vínculo tenant/hash/binding e posição antes do commit. Contraprovas de create/read com gate false devem recusar a operação, fazer rollback e não fazer commit. Preservar teste de hash privado e cursor adulterado.

## Fronteira

Somente o arquivo write; nenhuma alteração em store, transação, contrato público, SQL, banco, UI ou infraestrutura. Correção delimitada no plano vigente, sem agentes, paralelismo ou comunicação entre sessões.

## Prova finita e encerramento

Com guard de isolamento já aprovado nesta rodada, executar somente `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/cursor-store.test.ts` e ESLint desse arquivo. Fechar com cenários positivos e negativos aprovados e whitespace limpo. Não repetir os 16 testes já aprovados sem alteração dos seus arquivos.

## Exclusões

Não remover o gate para fazer teste passar, não inventar resultado SQL real, não mudar TTL, não iniciar PG/E2E/build nem outro experimento. Resultado registrado apenas no TASKS.md; testes sintéticos não comprovam implantação.
