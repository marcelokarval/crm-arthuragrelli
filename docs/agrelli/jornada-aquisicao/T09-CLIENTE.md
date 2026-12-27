# T09 — cliente HTTP da conversa analítica

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Adapter browser não comprova provider nem persistência do turno. Contratos delimitados: [J035](tasks/TASK-J035.md), [J036](tasks/TASK-J036.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: cliente isolado implementado/testado contra candidato C congelado. Integração de UI depende do aceite C e da fatia de estado/composição atribuída pelo root. Não comprova canal autenticado, banco, provedor ou navegador.

## Contratos e superfície

- `lib/agent-engine/agent/analytics-channel-contract.ts`: SHA-256 `feb7551233e9d59d00f36174caf7e9f6286aeee017e7f5c6f46dc101233f207c`.
- `docs/agrelli/jornada-aquisicao/T09-CANAL.md`: SHA-256 `8098a75712576b976f7515d84130390efa5e33e4ecc43b6d4bed0c96954f1d20`.
- Cliente importa somente contratos/helpers browser-safe. Não importa canal, store, dispatcher, SQL, configuração de provider ou env.

`createAnalyticsConversationClient(fetcher = globalThis.fetch)` expõe três métodos separados:

```ts
history(context, signal?)
issue(context, signal?)
ask(context, turnId, question, signal?)
```

`context` tem `{ run: AnalyticsRun, configurationVersion: string, knownRuns?: readonly { run: AnalyticsRun, configurationVersion: string }[] }`. É envelope conhecido para correlação local; não concede autoridade. Não exige que a UI conheça previamente todos os runs citados novos. O consumidor fornece versão da configuração autorizada, não inventa default. Exporta tipos de context/run, valores History/Ask/Issuance, erro/resposta e cliente para o executor de estado.

POST real em `/api/v1/acquisition/journey/analytics/conversation`, sessão same-origin, cache no-store, Content-Type JSON. Payload contém somente operação/context_run_id e, em ask, turn_id/question. Nenhuma organização, ator, papel, modelo/provider/metadados/promoção é enviada como autoridade. Browser envia Origin de sua própria requisição; cliente não inventa autoridade do header.

## Validação e correlação

Entradas usam schema C e limite de bytes do body. Pergunta é canonicalizada pelo trim contratado, até 2.000 caracteres. Resultados usam wrapper HTTP estrito e schema específico da operação, mais limite agregado de 250.000 bytes do schema C. Erros entregam somente código fechado; message/details não são retornados. Erros de autenticação/MFA se tornam forbidden; código desconhecido, JSON inválido, falha de rede ou envelope não correlacionado se tornam unavailable.

History confere contexto externo e contexto de todos os turns. Ask confere contexto/run/turn solicitado. Todos os resultados citados devem pertencer à organização conhecida; o contexto A e peers conhecidos devem coincidir no envelope completo do run (digests de resultado/fatos, fact_set, query, versões e retenção). UUIDs de IDs são comparados sem diferença de caixa; timestamps equivalentes são normalizados com precisão de microssegundos. Snapshots conflitantes do mesmo run entre turns fecham o histórico inteiro.

Schemas C validam materialização de métricas/texto técnico, seleções/referências e vinculação de páginas/funil por run. Metadados de runs conhecidos conferem configuration_version esperado. Metadados novos de B permanecem separados por run e provêm do canal autorizado, não são achatados num mapa global nem autenticação local. Schema estrutural não certifica interpretação livre. Nenhum answer.text é renderizado por este cliente.

Envelope conhecido é capturado/validado antes de HTTP; mutação dos objetos do caller em voo não muda a correlação. AbortSignal é verificado antes de operação, após fetch, após JSON e após a await do método. Resposta ou falha tardia abortada permanece AbortError; não é convertida em sucesso/vazio.

## Reserva, retry e recuperação do consumidor

Issue retorna turn_id/context_run_id/expires_at do servidor e valida contexto; a resposta não carrega organização, e autenticação real pertence a C. Ask nunca chama issue, não cria IDs, não repete chamada e não faz retry automático. Repetir ask explicitamente com o mesmo ID/pergunta produz o mesmo payload canônico.

O futuro hook deve manter ID/pergunta emitidos para retry e oferecer recuperação humana explícita quando issue foi interrompido sem recibo; não presumir inexistência da reserva nem emitir outra silenciosamente. Os 50 slots incluem reservas, não somente turns persistidos. O contrato não fornece saldo; cliente não o infere a partir de history. Expiração/revogação de um run citado afeta a conversa inteira pelo contrato C/B; cliente nunca entrega subconjunto depois de erro.

History não depende do provider neste cliente. Estados de provider_failure, conversation_conflict, rate_limited, content_rejected, not_found/nonce, run_expired e demais códigos fechados permanecem disponíveis para UI humana. O cliente não escolhe sua apresentação ou recuperação.

## Prova local e limites

35 testes com `TEST_LOAD_LOCAL_ENV=false`: métodos/payloads separados, retry com mesmo ID, histórico vazio autorizado, context/turn/tenant/digests/fatos/query/versões/metadados/métricas/texto adulterados, B novo/conhecido, snapshots inconsistentes, operation mismatch/keys extras, entrada inválida/limites, erros seguros, rede/JSON, aborts antes/depois fetch/JSON e falha tardia, captura do namespace em voo, envelope agregado excessivo e precisão temporal 3/6 casas versus microssegundo divergente. Respostas e fixtures são sintéticas, com contratos reais browser-safe; nenhum HTTP externo ou serviço é usado.

ESLint e TypeScript focados nos dois arquivos acompanham o freeze. Não foram alterados hooks, componentes, presenter, I, P3, shared, dicionário, backend, CSS, tokens ou primitives. Nenhum texto PT de produto novo. Sem banco, runtime, browser, env/PII, serviço/provedor, build, instalação ou mutação Git.

A fatia futura de UI deve manter conversa A e investigação B separadas, reautorizar B e usar loaders/cursors B, com proveniência/retorno A. Este cliente não conecta onEvidence nem troca contexto. Aceite de C, revisão independente deste cliente e prova operacional continuam gates do coordenador.
