# T07 A — redução de validações integrais repetidas

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Correção 0252 não comprova escala; preservar como evidência da preparação. Contratos delimitados: [J002](tasks/TASK-J002.md), [J020](tasks/TASK-J020.md), [J046](tasks/TASK-J046.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: candidato funcional local, aguardando revisão independente. Extensão do T07 no TASKS existente; não é plano paralelo. Nenhuma afirmação de capacidade250k ou ganho de latência.

## Mudança

Migration0252 acrescenta validate_run_record_v1, composição exclusivamente owner-only com conteúdo validado recebido apenas das funções fixas internas. Worker, public, anon, authenticated e service_role não têm EXECUTE. read_run_context_v1 valida o factset uma vez, mantém lock e valida run; read_run_v1 delega a esse caminho. create_cursor_v1 reutiliza configuração dessa mesma leitura completa. read_cursor_v1 permanece completo pela cadeia read_run_v1. Retorno factual integral não passa por Node.

check_run_live_v1/check_cursor_live_v1 são gates finais booleanos. Conferem tenant, IDs, digests registrados, binding e clock_timestamp após locks na ordem factset→run→cursor. Não aceitam certificado, cacheflag ou alegação de validação do caller. Não retornam dados/configuração/last_key. Não são substitutos dos RPCs completos. O gate de cursor reconfere dependências depois de eventual espera no lock do cursor. A admissão final continua guard atual→gates→COMMIT, sem renovação TTL.

transaction-retention troca somente gates run/cursor. retainFactSet permanece integral, sem consumidor de produção encontrado na busca atual. Helper transacional, Q, engines, DTOs, captura0251, pool e digest canônico não foram alterados. Nenhum cache de sessão ou entre instruções introduzido.

## Prova funcional

Comando: `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-validation-gates.test.ts tests/invariants/agrelli-journey-storage.test.ts`.

Rodada final: INSTALL/UPDATE, 25/25, exit0 (A6 + storage19). Fixture pequena, três episódios. Instrumentação apenas no banco descartável acrescenta INSERT contador ao início da definição real de read_retained_inputs_v1, conservando o restante do corpo. Não altera a baseline e não é medição de latência. Contagem observada: read_run1, read_run_context1, Q primeira3, intermediária4, última3, páginaúnica2; gates isolados0. Paginação concatenada igual à página completa; replay igual ao resultado original.

Contraprovas: chamada worker ao helper interno com conteúdo forjado recebe42501; ACLs negadas aos papéis expostos; adulteração do conteúdo faz todos os RPCs independentes testados falharem; gates retornam somente boolean e rejeitam tenant/binding/digest trocados. Lock de leitura bloqueia UPDATE/DELETE concorrentes55P03. Purge owner-only pula factset bloqueado expirado e remove após liberação. Guard cruza TTL e reverte cursor emitido na ação, sem recibo parcial.

Rodada inicial: INSTALL/UPDATE, 23/24; fixture TTL enviava last_key como array PostgreSQL em vez de JSON, falhando antes do guard. Corrigida serialização da fixture, sem alteração de produção para satisfazer assert. Prova de purge explícita adicionada antes da rodada final.

Unit: transaction-retention.test.ts e run-store.test.ts, 8/8 exit0. Teste antigo de run-store tinha falso positivo: busca pelo SQL antigo retornava índice−1 e assertions ainda passavam. Corrigido com SQL novo exato, índice>=0, valid:false, duas autorizações, rollback e ausência de COMMIT. ESLint quatro arquivos TS alterados exit0. Typecheck global `TEST_LOAD_LOCAL_ENV=false pnpm exec tsc --noEmit -p tsconfig.typecheck.json --incremental false --pretty false`: exit2, nenhum diagnóstico nos arquivos A. Erros fora da allowlist em analytics-saved-views.test.ts:81, kanban/_client.test.tsx:104/119/125/138/159 e agrelli-journey-capture-candidate.test.ts:151. Árvore UI concorrente; causa não atribuída sem investigação, nenhum desses arquivos alterado. Não representa freeze global verde.

## Tipos e integridade do pacote

lib/database.types.ts gerado pelo postgres-meta oficial cached v0.99.0, sem pull/install, contra inv_baseline0252 durante o harness. Flags iguais à receita T02: sete schemas public,agrelli_analytics,agrelli_identity,agrelli_journey,agrelli_source,application,integration; detect-one-to-one true. Saída388483 caracteres, sintaxe TypeScript validada. Gerador deskcomm-test-db-119992-types removido automaticamente e confirmado ausente. Nenhum hook temporário adicionado. Tipos não foram editados manualmente.

Baseline termina exatamente em newline+0252; prefixo anterior SHA256 d935ab115ca4423def077c9e3a400328a882eee8a579adc60286a0efd10355a2 preservado. Migration0247/0251 e engines mantidos. Manifesto de hashes em artifacts/t07/a-validation-freeze.json.

## Cleanup e limites

Containers e mounts identificados em execução; teardown oficial rm-fv e readbacks individuais confirmaram ausência:

- deskcomm-test-db-119992 / volume32477bbfe5dd64cbc10886bb39617f3807cea3b90c7c90193179febe7e781859.
- deskcomm-test-db-134799 / volume6d968965eee4df66cc6b5ea3f0b9ca7e60387d8110042ead1b699a1628879743.

Sem dados reais, env, banco ativo, provider, browser, instalação, commit ou benchmark500. Factset monolítico e reconstrução do prefixo/paginação continuam intactos; podem dominar crescimento em1k/250k. Contagem menor não prova ganho temporal nem capacidade. A integridade entre validação inicial e gate final depende da mesma transação/locks e de nenhum caminho autorizado alterar os fatos nessa transação; novas operações continuam validando integralmente.
