# Limites de execução analítica — integração candidata

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Cancelamento e cleanup não devem reabrir o motor inteiro. Contratos delimitados: [J019](tasks/TASK-J019.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado atual: integração candidata em T05, T09-B, auth-adapters e transportes HTTP/MCP; PostgreSQL INSTALL/UPDATE e 33/33 provas, testes puros 64/64. Pendente revisão independente. Migrations, baseline, tipos e pool global permanecem inalterados. Sem prova operacional de produção.

## Histórico — preparação do helper isolado

As seções originais abaixo preservam o estado e as provas da preparação anterior ao wiring. O estado atual e as provas integradas constam na seção Integração T05/B.

## Contrato

`analyticsTransaction(options, action)` recebe connect da conexão dedicada existente, authorize, beforeCommit, signal opcional e finalStatements fixos servidor. Action recebe somente fachada query, sem acesso a release/COMMIT do helper. SQL é confiável do servidor, nunca string do modelo/request. O helper não autentica sozinho e não é sandbox para código arbitrário.

Limites explícitos: checkout 3000ms, lock 1000ms, statement 10000ms, operação total 15000ms, cleanup até 1000ms dentro do prazo total restante, até oito aquisições em andamento por processo. São limites técnicos iniciais aprovados, não SLA, orçamento comercial ou retenção. Deadline total começa antes de authorize e inclui checkout, BEGIN/SET, action, guard final, gates e COMMIT. Não se deduz proteção da duração do harness.

SET LOCAL via set_config(...,true) aplica statement_timeout, lock_timeout e idle_in_transaction_session_timeout no cliente dedicado. Antes de cada query da fachada, os dois primeiros são limitados ao menor teto/restante; o terceiro ao restante total. Sem transaction_timeout de versão posterior ao PG15. BEGIN/SET iniciais também são limitados pelo deadline do adapter; não há alteração do pool global ou de settings de outros consumidores.

A ordem final é beforeCommit → settings → statements finais tipados → COMMIT. A validação de cada gate é síncrona; não existe callback externo assíncrono entre o último gate e COMMIT. Gate factual/TTL é definido pelo consumidor; helper não sabe as dependências semânticas do run/conversa. O ponto de validade é transacional, não uma promessa de congelar relógio/transporte.

## Encerramento e aquisição

A fachada é fechada antes de rollback/release e permanece fechada após sucesso. Guard/action que terminem tarde não podem iniciar query por ela. Promises perdedoras dos races permanecem observadas. Consultas concorrentes na mesma fachada não são admitidas; não há pipeline transacional implícito.

Checkout expirado não cancela a fila interna do pg-pool. Continua contando no teto de oito até seu connect resolver/rejeitar. Cliente recebido tarde é devolvido uma única vez sem BEGIN. Isso limita callbacks retidos pelo helper sem mexer na fila dos outros consumidores. Reinício do processo encerra o contador local; não é limite distribuído/global de carga.

Após falha sem query ativa, ROLLBACK recebe até 1000ms ou o prazo restante menor. Falha/timeout no cleanup, query ainda ativa, deadline total esgotado ou COMMIT indeterminado usam release(true), descartando o cliente. Nunca devolve ao pool uma transação que não foi confirmadamente encerrada. Sem tempo restante, não inicia cleanup que prolongaria o prazo total.

`AnalyticsTransactionError` mantém code/message unavailable e reason técnico, com outcome not_started/rolled_back/unknown. Erros originais de domínio continuam para o mapper do consumidor (por exemplo conversation_conflict); a integração deve continuar sanitizando erros SQL. Abort durante COMMIT já enviado é unknown, não rollback garantido; o chamador resolve por receipt/readback/idempotência, sem retry cego. Falha de action com rollback confirmado preserva o erro original.

## Cancelamento e limites da prova

statement_timeout e lock_timeout são interrupções do servidor. AbortSignal/deadline Node fecha a fachada e impede novos efeitos/commit; não envia CancelRequest nem afirma cancelamento PostgreSQL imediato. Em estado indeterminado o cliente é descartado; timeout SQL configurado é o teto no servidor quando já instalado. Não se usa query_timeout do driver como prova de cancelamento real, pg_cancel_backend em outro checkout possivelmente saturado, nem internals secretKey/activeQuery.

Testes puros cobrem ordem final/settings, checkout tardio, teto com aquisições expiradas e rejeições tardias, deadline de autorização e BEGIN, action/guard tardios, fachada fechada também após sucesso, cleanup e commit incerto. Não provam interrupção real PG ou reset de settings no pool. Integração futura deverá provar pg_sleep/SQLSTATE57014, lock/55P03, rollback sem escrita, settings locais não vazados, hooks T05/B, deadlock/TTL e canal abortado.

Nenhum banco, provider, processo de app, ambiente ou instalação foi acessado por este helper/teste. Autorizações, retenção e comportamento das rotas existentes permanecem os mesmos porque o helper ainda não tem consumidor de produção.

## Freeze da preparação

- `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/transaction.test.ts`: 9/9, exit 0.
- `TEST_LOAD_LOCAL_ENV=false pnpm exec eslint lib/agrelli/journey/analytics/transaction.ts lib/agrelli/journey/analytics/transaction.test.ts`: exit 0.
- `TEST_LOAD_LOCAL_ENV=false pnpm exec tsc --noEmit -p tsconfig.typecheck.json --incremental false --pretty false`: exit 0.
- Sem harness PostgreSQL, arquivos temporários, containers ou recursos novos a limpar. Candidato congelado somente nesses dois arquivos e neste documento, pendente revisão e integração autorizada.

## Recheck P2 — orçamento de cleanup

A revisão independente encontrou que a implementação inicial ainda passava cleanupMs integral ao timer, contrariando o orçamento documentado. Corrigido para min(cleanupMs, floor(deadline − relógio atual)), com descarte imediato se não há tempo e nova conferência antes de enviar ROLLBACK. Regressão permanente: action falha em 14950ms, rollback permanece pendente, cliente é descartado e operação encerra aos 15000ms; conclusão tardia do rollback não libera novamente. Testes focados 10/10 e ESLint exit 0. Nenhuma assinatura, wiring ou SQL alterado; typecheck anterior continua evidência do freeze anterior, não foi repetido para este delta numérico.

## Integração T05/B — candidato local

O helper agora é usado por journeyStorageTransaction e pelo adapter de conversas. O pool global permanece intacto. Autorizações iniciais e finais ficam dentro do orçamento; HTTP e MCP transmitem o AbortSignal do transporte por dependência interna, nunca pelo JSON da operação. O canal IA tem owner separado e consome a mesma assinatura storage.signal.

T05 cria um registro semântico obrigatório por transação. Os wrappers registram run e cursores usados/emitidos; o registro admite também factset. seal copia argumentos, impede registros tardios e ordena gates fixos factset → run → cursor. Não aceita SQL do cliente/modelo. Após a ação, a autorização atual é repetida antes dos gates privados; digest/tenant e TTL são conferidos antes do COMMIT. Catálogo/configuração apenas repetem autorização, pois não dependem de fatos retidos. Funções privadas mantêm seus locks e relógio efetivo; migrations, baseline e tipos permanecem inalterados.

B vincula o primeiro principal confiável dentro da primeira operação limitada, não no await da factory. Scope solicitado nunca estabelece a identidade. Scope incompatível é rejeitado antes de checkout; mudança de ator entre autorização inicial e final impede publicação. Por isso a fixture antiga de ator aleatório por chamada foi separada em dois casos: ator diferente estável recebe not_found ao consultar emissão alheia; troca A→B após emissão válida reverte a reserva inteira. B mantém guard → check_conversation_live_v1 → COMMIT, CAS, receipt e readback em nova transação. Cada transação tem seu orçamento; uma operação com readback pode realizar mais de uma transação, sem prometer teto agregado de 15s para todo request/provider.

Erros técnicos indeterminados preservam AnalyticsTransactionError internamente; transporte continua retornando unavailable sanitizado. Um abort após COMMIT enviado não significa rollback. Repetições devem usar os identificadores/recibos existentes. Não há CancelRequest imediato implementado.

A primeira rodada PostgreSQL passou INSTALL/UPDATE e 31/32 provas (T05 19, limites 4, B 8/9); a única falha era a expectativa histórica forbidden para ator não vinculado da factory. Container deskcomm-test-db-3301401 e volume bf9ffc6ed3c23023282f50408d9ba06b07b3205a308b0a82886455f796cc2c09 removidos pelo harness e confirmados individualmente ausentes. A correção é de fixture, sem mudar produção para recuperar assert.

Freeze integrado: `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-analytics-transaction.test.ts tests/invariants/agrelli-journey-storage.test.ts tests/invariants/agrelli-analytics-conversation-store.test.ts` passou INSTALL/UPDATE e 33/33 (limites4 + T05 19 + B10), exit0. Container deskcomm-test-db-3325847 e volume eb517d4bc94ccc3933d4e35fb92604a7091ac06fb96e425cc3ddc1087e75e52a foram identificados durante execução e confirmados individualmente ausentes após rm-fv oficial.

Suíte pura integrada de 12 arquivos: 64/64, exit0 (helper, registro, run, cursor, evidence, auth, transport, catálogo, B, MCP tool, HTTP e MCP route). ESLint dos 21 arquivos TypeScript alterados: exit0. O typecheck inicial encontrou somente o mock antigo de transport.test.ts com dois argumentos; esse mock foi atualizado com registro real e os testes passaram. Typecheck global final fica com root após freeze de UI para evitar medir árvore concorrente; não é declarado verde nesta entrega.

Hashes de dependências conferidos iguais ao início: helper/teste, storage-query, episodes-query, outcomes-query, aggregation-query, analytics-contract/turn e baseline.sql. Não houve alteração de migrations, types oficiais, pool global ou core SQL. A prova local não implica rota autenticada real, provider, produção, cancelamento PG imediato nem resolução da lentidão D3.

## Delta T10 — preservação de abort nos relays de preview

A revisão integrada passou 64 testes puros e 38 PostgreSQL, mas encontrou dois relays de dependências T10 que descartavam signal antes de T05. Corrigidos somente standard-questions.ts e standard-questions-transport.ts: ambos preservam o sinal interno, verificam abort antes/depois da autorização e antes do downstream. A espera da autorização inicial compete com o abort e observa resolução/rejeição tardia; isso não cancela fisicamente o IO de autenticação, nem cria teto agregado de 15s para HTTP. O teto permanece por transação.

Regressões permanentes cobrem preview direto, composição HTTP preaborted, abort durante guard com sucesso/erro tardio sem dispatch/query, preservação do sinal nos dois relays, e controles execute/catálogo. Testes dos dois módulos: 20/20; ESLint dos quatro arquivos: exit0. Sem novo PostgreSQL ou typecheck global nesta fatia. Manifesto anterior preservado; delta registrado em docs/agrelli/jornada-aquisicao/artifacts/t05-transaction-wiring-t10-delta.json, pendente recheck independente. Contratos C/T10, SQL e invariants não foram alterados.
