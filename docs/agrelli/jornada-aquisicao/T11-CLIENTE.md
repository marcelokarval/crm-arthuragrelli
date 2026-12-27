# T11 — adapter browser de visões salvas

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Recibo HTTP e estado persistido devem ser reconciliados antes da UI. Contratos delimitados: [J040](tasks/TASK-J040.md), [J041](tasks/TASK-J041.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Esta fatia implementa somente `analytics-saved-views-client.ts` e seu teste. O
hook/componentes continuam com o owner da UI. Não houve integração em page ou
Workspace, prova de navegador, acesso ao banco, Auth real ou provider.

## Interface e fronteiras

`createAnalyticsSavedViewsClient(scope, fetcher?)` retorna `SavedViewsAdapter`,
com listViews/readView/listPending/readOperation/issue/commit/discard/grants,
mais helpers independentes capabilities e limits. Os tipos do hook são imports
type-only. Schemas de request/response vêm do contrato HTTP browser-safe aceito.

Scope contém organizationId e ownerId para conferir views recebidas. É copiado e
validado na factory; scopeKey do hook não participa da autorização nem do payload.
Organização/ator/sessão continuam sendo resolvidos no servidor. Não há tenant,
owner, token ou credencial em argumento de mutação, header ad hoc ou storage.

Fetch usa apenas `/api/v1/acquisition/journey/saved-views`, POST, same-origin,
no-store e redirect error. Não aceita endpoint externo e não cria sessão. Origin
é fornecido pelo navegador; a política canônica continua no servidor.

Inputs passam por Zod e são copiados antes de IO, incluindo conteúdo aninhado.
Transformações de UUID seguem somente os próprios schemas. connection_id e
funnel_version_id da query permanecem como aceitos, inclusive uppercase; isso
preserva a correlação exata do conteúdo no hook. Nomes e strings arbitrárias não
são convertidos. Body enviado tem limite de 65.536 bytes.

## Resposta e abort

Envelope canônico data/error é validado. X-Request-Id somente é retornado como
requestId opcional quando é UUID válido. Mensagem e details de erro não atravessam
o adapter; códigos conhecidos permanecem e códigos desconhecidos viram unavailable.
Limite de resposta é 250.000 bytes do envelope inteiro, medidos no stream, com
precheck content-length e UTF-8 fatal. Header ausente ou enganoso não elimina a
contagem. Body excedido é cancelado e retorna limit_exceeded.

Signals são checados antes de IO, depois de fetch, durante leitura, antes/depois
de parse JSON e antes da entrega. O helper puro awaitAnalyticsOperation observa
rejeições tardias e limita a espera pelo abort sem outro timer. Abort lança
DOMException AbortError, como os outros clients da jornada; nunca retorna DTO
tardio como sucesso. Reader/listener são liberados em finally. Leitura incompleta
ou erro de decoding cancela o reader uma única vez. Cancelamento não é aguardado
e sua rejeição é observada; cancel pendente não bloqueia a resposta. Consumo bem
sucedido não chama cancelamento.

Correspondências conferidas: operation/view, IDs pedidos, organização/owner da
view, objeto de grants, conteúdo de issue, estado pending, operação/action/object/
grant do recibo, ID de discard e quantidade de items contra limit. Schemas também
conferem as relações internas da operação e recibo. Capabilities só aceita o
literal application unavailable retornado pelo endpoint; não promove manifesto.

## Reconciliação

Cada método faz no máximo um fetch. Não há retry ou sequência automática de
issue/commit/discard, nem readback embutido que afirme conclusão. Hook humano
controla readback/reconciliação com IDs e conteúdo persistidos.

limit_exceeded de leitura permanece específico. Caller pode reduzir limit,
mantendo after, por nova ação; adapter não muda paginação nem repete consultas.
next_after recebido é preservado. Falha de mutação pode ocorrer depois de efeitos
no servidor; não significa autorização para emitir novamente a intenção.

## Prova

Testes usam fetch injetado e dados sintéticos. Cobrem os oito métodos do hook,
capabilities/limits, snapshots, UUID conservador, owner/tenant, IDs/conteúdo/recibos,
pending, códigos seguros/requestId, paginação, bound real do stream, abort antes
de IO, fetch tardio e body pendente. Checks focados usam TEST_LOAD_LOCAL_ENV=false
e login:false; não executam DB, env, runtime, provider, Git, full TS ou build.

Comandos: `pnpm exec vitest run` no novo teste, `pnpm exec eslint` nos dois arquivos,
prettier nos três paths autorizados e compilação programática TypeScript com
somente os dois roots, noEmit/incremental false, diagnósticos focais desses roots.

## Correção após revisão independente

O candidato inicial passou dez units, mas a revisão encontrou dois P2 reais:
normalização adicional dos IDs de query alterava conteúdo válido que o hook
comparava exatamente; erro de UTF-8 em stream aberto liberava o lock sem cancelar
o produtor. O freeze inicial não representa correção desses casos.

Este candidato remove a transformação adicional e preserva cópias parseadas
exatas em envio/retorno. Uma regressão usa o hook real com o adapter e query
uppercase: issue, commit e os dois readbacks chegam a confirmed sem modificar o
hook. Outra fornece o primeiro chunk `[255]` e mantém o stream aberto; verifica
cancelamento único, lock liberado e resposta unavailable, incluindo cancel que
rejeita ou nunca termina. Sucesso permanece sem cancelamento e os testes de abort
anteriores são preservados. Essas provas continuam sendo units com fetch sintético,
sem afirmar integração de runtime ou navegador autenticado.
