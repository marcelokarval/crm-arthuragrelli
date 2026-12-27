# T11 — fronteira HTTP humana de visões salvas

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Operação humana não concede autoridade ao modelo. Contratos delimitados: [J040](tasks/TASK-J040.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Owner CRM. Esta fatia adiciona contrato browser-safe, dispatcher humano e
`POST /api/v1/acquisition/journey/saved-views`. Não altera store, SQL, autoridade,
registry, migrations ou provider. Prova de PostgreSQL pertence à fatia do store;
prova autenticada de navegador permanece separada.

## Contrato

Todos os objetos são strict. UUIDs de operação, objeto e paginação são
canonicalizados em lowercase. Os DTOs persistentes vêm de `store-contract.ts`;
a definição vem de `contract.ts`, sem schema comercial duplicado.

| operation    | Campos adicionais                                  | Resposta `data`                                          |
| ------------ | -------------------------------------------------- | -------------------------------------------------------- |
| list         | view: views ou pending; request: limit/after       | operation, view, value: items/next_after                 |
| grants       | object_id; request: limit/after                    | operation, object_id, value: items/next_after            |
| read         | view: view ou operation; id                        | operation, view, value: DTO correspondente               |
| limits       | nenhum                                             | operation, value: limites atuais do store                |
| capabilities | nenhum                                             | operation, value: application unavailable                |
| issue        | content: create/grant/revoke/delete                | operation, value: operação pending emitida pelo servidor |
| commit       | operation_id; content completo idêntico ao emitido | operation, value: recibo                                 |
| discard      | operation_id                                       | operation, value: operation_id/state discarded           |

Identidade, organização, owner, sessão e autoridade nunca são campos de request.
`content.grant` descreve a intenção humana limitada reconhecida pelo contrato;
não fornece uma concessão persistida ou autoridade para aplicar mudanças por IA.
Não há operação apply, write MCP, scheduler ou autorun. Sem manifesto promovido,
capabilities declara aplicação indisponível. Um manifesto não nulo requer revisão
da implementação; esta versão não promove nem publica aplicação por inferência.

## Autorização e lifecycle

A factory usa `createRequestSavedViewAuthority` sem issuer. `freshHuman` resolve
requireRole agent, bloqueia support/impersonação, consulta getUser atual, correlaciona
sub/session_id das claims e fixa organização/ator/sessão dentro da requisição.
O dispatcher verifica essa identidade antes da operação e novamente antes da
saída. O store revalida antes da transação e do commit, mantém gates finais SQL
e readback. A conexão vem somente de `getRequestPool().connect()`; nenhum pool
owner, segredo alternativo ou fallback é introduzido.

Todas as operações POST, inclusive leituras, exigem header Origin exatamente
igual à origem de `env.NEXT_PUBLIC_APP_URL` em execução. Host e forwarded headers
não concedem origem; não há whitelist localhost. Falta de origem canônica válida
produz unavailable. JSON deve ter content-type application/json.

O body aceita no máximo 65.536 bytes, medidos no stream, com UTF-8 fatal. Um único
timer de request de 60 segundos é limpo em finally; o signal combina deadline
e abort do cliente. Leitura/cancelamento do stream e dispatch usam o helper puro
`awaitAnalyticsOperation`, que não cria outro timer. O signal chega ao store e
ao lifecycle transacional existente. Deadline é limite técnico, não SLA nem
regra de retenção. Cancelamento lógico não afirma cancelamento de efeitos externos;
depois de abort nenhum resultado tardio é entregue como sucesso.

## Recibos, reconciliação e limites

Saídas são validadas por schemas discriminados de operação/view. São conferidos
IDs pedidos, owner/tenant de views, alvo dos grants, conteúdo da operação emitida
e ID/action/object/grant do recibo. A API não publica erros SQL/Auth brutos.
Usa wrappers canônicos, Cache-Control no-store e X-Request-Id em todos os caminhos.

Uma falha de identidade, deadline ou readback pode acontecer após a persistência.
Não há retry automático de issue/commit/discard. Para operação cujo ID já é
conhecido, cliente reconcilia read(operation) e pending antes de decidir o próximo
passo. Se perdeu a resposta de issue, consultar pending evita emitir outra intenção
cegamente. Exclusão tem lifecycle e readback próprios do store; este transporte
não inventa recibo ausente nem recria um objeto para facilitar reconciliação.

List aceita limit 1–50 e preserva after/next_after. O orçamento de resposta do
store é independente do limite HTTP de body. Se o store retornar limit_exceeded,
o transporte preserva o código, sem repetir a consulta. UI deve iniciar com página
pequena explícita e pode solicitar limit 1 mantendo after; nunca repetir mutação
por esse motivo. Alteração do código de byte-budget no store é responsabilidade
do owner SQL/store, não desta fatia.

| Código                                          | HTTP            |
| ----------------------------------------------- | --------------- |
| forbidden                                       | 403             |
| not_found                                       | 404             |
| operation_conflict / version_conflict           | 409             |
| grant_expired                                   | 410             |
| invalid_query (schema) / limit_exceeded (store) | 422             |
| unavailable / erro desconhecido                 | 503             |
| body inválido / media type / body excedido      | 400 / 415 / 413 |

## Prova desta fatia

Testes unitários usam stores/autoridade injetados, sem banco ou Auth real. Cobrem
schemas strict, canonicalização, operações/DTOs, identidade alterada ou revogada,
recibo incorreto, owner/alvo incorretos, erros seguros, paginação/byte-budget,
abort tardio, Origin canônico, stream indefinidamente pendente e limpeza do timer.
Os checks usam TEST_LOAD_LOCAL_ENV=false e login:false. Não houve leitura de
env, execução de app/provider, migração, prova de navegador ou acesso ao banco.

Comandos focados: `pnpm exec vitest run` para os três novos `*.test.ts`,
`pnpm exec eslint` para os seis arquivos TypeScript e compilação TypeScript
programática com apenas esses seis roots, noEmit e incremental false.
