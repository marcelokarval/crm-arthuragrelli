## Task 1.11: Contrato de dados e seleção exclusiva

- Depends on: 0.02
- Needs: 0.02 => legado
Rule scenario: BR-PORTA-DADOS => AC-PORTA-DADOS-1
Rule scenario: BR-PORTA-DADOS => AC-PORTA-DADOS-2
Rule scenario: BR-PORTA-DADOS => AC-PORTA-DADOS-3
Rule scenario: BR-PORTA-DADOS => AC-PORTA-DADOS-4
Rule readiness: ready

- Outcome: Contrato de dados e seleção exclusiva: compor o serviço somente com a fábrica PGlite, sem exigir fábrica externa, conexão SQL remota nem dependência de driver no consumidor.
- Owner/resolver: Responsável técnico de persistência; divergências do contrato voltam a Marcelo, sem fallback externo.
- Inputs: docs/agrelli/plataforma/ADR-PGLITE.md, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md e specs/pglite-central/spec.md; ambiente autorizado isolado e fixtures sintéticas.
- Produces: porta-dados
- Write paths: lib/persistence/contracts/database.ts, lib/persistence/contracts/errors.ts, lib/persistence/config.ts, lib/persistence/select.ts, tests/unit/agrelli/persistence/porta-dados.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: data:contract
- Acceptance: AC-PORTA-DADOS-1: aceitar a mesma operação e o mesmo protocolo sem modificar ou recompilar o consumidor; AC-PORTA-DADOS-2: não admitir tráfego de dados nem escolher um modo por ordem de tentativa; AC-PORTA-DADOS-3: sinalizar indisponibilidade sem inicialização implícita nem desvio de destino; AC-PORTA-DADOS-4: rejeitar o pedido antes de qualquer consulta; os imports de drivers ficam restritos à infraestrutura.
- Stop: Suspender se o consumidor precisar conhecer o banco ou se a composição exigir uma segunda fábrica.
- Resume: Corrigir a condição de parada de 1.11, confirmar identidade e isolamento das fixtures e repetir todos os cenários vinculados no mesmo candidato antes de liberar porta-dados.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/persistence/porta-dados.test.ts --reporter=verbose`. Para esta revisão, provar a falha atual: um perfil `postgres` com referência válida não pode abrir sessão, nem mesmo se um chamador legado fornecer a fábrica. O teste deve detectar a abertura indevida, não uma exceção de importação.
- Mudança mínima: Preservar `DataPort.execute` e `lookupReceipt`. Reduzir a composição para exigir apenas a fábrica PGlite e o diretório validado. Remover a obrigação de `postgres` de `Factories` e recusar configuração externa antes de qualquer I/O. Não expor escolha ao consumidor. Adaptar os dois controles positivos anteriores e manter testes de identidade, filtros, recibos e fechamento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/persistence/porta-dados.test.ts --reporter=verbose`. Pendente para a nova regra. Provar abertura única com a fábrica PGlite, zero para perfil externo e consumidor inalterado; verificar tipos sem segunda fábrica, lint e regressões. Os 42 testes anteriores pertencem ao escopo anterior.
- Review candidate identity and reviewer: O delta anterior foi revisado em `deleg_d5800ab3`. Novo candidato e revisão independente necessários para o contrato corrigido.


