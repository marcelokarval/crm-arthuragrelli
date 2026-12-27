## Task 1.02: Semântica das extensões

- Depends on: 1.01
- Needs: 1.01 => schema
Rule scenario: BR-EXTENSOES => AC-EXTENSOES-1
Rule scenario: BR-EXTENSOES => AC-EXTENSOES-2
Rule scenario: BR-EXTENSOES => AC-EXTENSOES-3
Rule readiness: ready

- Outcome: Semântica das extensões: validar no PGlite versões fixadas, schemas e operações realmente usadas: vetores, fila PGMQ, UUID, criptografia e busca por trigramas, sem serviço Supabase.
- Owner/resolver: Responsável técnico de persistência. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado; docs/agrelli/plataforma/ADR-PGLITE.md e specs/pglite-central/spec.md.
- Produces: extensoes
- Write paths: lib/persistence/extensions.ts, package.json, pnpm-lock.yaml, tests/unit/agrelli/extensoes.test.ts, docs/agrelli/plataforma/TESTES.md, docs/agrelli/plataforma/SDD.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pnpm:lock, pglite:fixture
- Acceptance: AC-EXTENSOES-1: habilitar somente a capacidade verificada; AC-EXTENSOES-2: bloquear a capacidade e apontar a consulta incompatível; AC-EXTENSOES-3: só a mensagem confirmada reaparece, com o mesmo ID, sem dupla leitura durante a reserva e sem reentrega após arquivar e reabrir.
- Stop: Caso o contrato não possa distinguir as condições de AC-EXTENSOES-1, AC-EXTENSOES-2 e AC-EXTENSOES-3, ou falte baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-EXTENSOES-1 de AC-EXTENSOES-2 na mesma versão antes de liberar extensoes.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/extensoes.test.ts`. Ainda não executado. Exercitar «extensão carrega e consulta de referência retorna resultado e dimensão esperados» e «a extensão existe mas falta operador usado pelo índice». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/persistence/extensions.ts`, implementar e validar o contrato BR-EXTENSOES na fronteira indicada; instrumentar a fronteira de commit, cancelar e reiniciar no diretório de ensaio e comparar o estado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/extensoes.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Prova específica: Conferir pgvector(1536), IVFFlat e classe de cosseno, pg_trgm, UUID nativo, pgcrypto e fila PGMQ sintética (rollback, reabertura, reserva, reentrega e arquivo). Registrar as extensões no runtime e instalar por SQL idempotente somente na inicialização explícita. Provar a recusa sem a classe de operador mesmo com a extensão instalada. Sem consumidor real.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-EXTENSOES e dos consumidores de extensoes.

