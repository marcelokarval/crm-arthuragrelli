## Task 1.01: Qualificação do SQL de origem

- Depends on: 0.02
- Needs: 0.02 => legado
Rule scenario: BR-SCHEMA => AC-SCHEMA-1
Rule scenario: BR-SCHEMA => AC-SCHEMA-2
Rule readiness: ready

- Outcome: Qualificação do SQL de origem: apurar por objeto DDL, funções, triggers, índices, políticas, grants e pré-requisitos no PGlite, distinguindo SQL PostgreSQL de serviços Supabase.
- Owner/resolver: Responsável técnico de persistência. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado; docs/agrelli/plataforma/ADR-PGLITE.md e specs/pglite-central/spec.md.
- Produces: schema
- Write paths: lib/persistence/compatibility.ts, package.json, pnpm-lock.yaml, tests/unit/agrelli/schema.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pnpm:lock, pglite:fixture
- Acceptance: AC-SCHEMA-1: relatório identifica objetos preservados, transformados e testes funcionais correspondentes; AC-SCHEMA-2: registrar dependência impeditiva, sem criar um usuário constante para passar.
- Stop: Caso o contrato não possa distinguir as condições de AC-SCHEMA-1 e AC-SCHEMA-2, ou falte baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-SCHEMA-1 de AC-SCHEMA-2 na mesma versão antes de liberar schema.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/schema.test.ts`. Ainda não executado. Exercitar «o schema é aplicado em um diretório PGlite novo e isolado» e «uma função requer auth.uid sem contexto substituto». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: No teste de schema, usar primeiro um controle de abertura com `@electric-sql/pglite`. Depois implementar `lib/persistence/compatibility.ts` para confrontar objetos e dependências da origem com DDL e catálogo no diretório de teste. Não alterar o baseline. Ausência de servidor externo não é bloqueio.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/schema.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Prova específica: Usar `@electric-sql/pglite` no projeto, versão explícita e lockfile gerado por pnpm. Em diretório descartável criar marcador, fechar e reabrir, conferir persistência e versão efetiva. Aplicar o recorte de SQL com dados sintéticos; reconciliar declarações e catálogo por assinatura, preservado, transformado ou bloqueado. Registrar dependências de auth, storage e publicação. Sem Docker, instância remota ou usuário fixo.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SCHEMA e dos consumidores de schema.

