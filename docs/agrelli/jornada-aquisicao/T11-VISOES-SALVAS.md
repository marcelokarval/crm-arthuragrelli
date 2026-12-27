# T11 — contrato isolado de visões pessoais salvas

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Contrato inicial, persistência humana, 0253/0254 e wiring posterior coexistem; cabeçalhos antigos não são estado atual. Contratos delimitados: [J039](tasks/TASK-J039.md), [J040](tasks/TASK-J040.md), [J041](tasks/TASK-J041.md), [J042](tasks/TASK-J042.md), [J043](tasks/TASK-J043.md), [J044](tasks/TASK-J044.md), [J045](tasks/TASK-J045.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: preparação implementada, validação pura local; T11, dependências T10/T07,
integração e autoridade persistente permanecem abertas. Não há rota, store,
migration, grant, emissão de ID, aplicação, promoção ou scheduler nesta fatia.
A direção está em [TASKS](TASKS.md#preparação-de-t11--decisões-para-o-próximo-executor).

## Contrato concreto

- [contract.ts](../../../lib/agrelli/journey/saved-views/contract.ts) aceita apenas
  `saved_view`: nome e definição [T01](CONTRATO-ANALITICO.md), usando o próprio
  `analyticsQuerySchema`. Objetos futuros, layout arbitrário, código, grão pessoa,
  períodos relativos e campos de autoridade não são extensões implícitas.
- Criação humana recebe somente definição. ID, organização, proprietário e revisão
  vêm do servidor futuro. Salvar não concede capacidade à IA. O DTO de leitura
  contém esses campos, mas validar sua estrutura não autentica seu conteúdo.
- Candidato `update` ou `revert` referencia objeto existente e revisão base.
  `revert` identifica revisão histórica anterior e exige a mesma definição dessa
  versão, resolvida pelo servidor. Sua futura aplicação cria revisão nova.
- A referência de prévia contém run, digest do resultado, digest da query,
  versão de configuração, contexto e turno. Ela não contém fatos, grants ou
  política de retenção. Não deve criar FK que impeça purge de run/conversa.
- A consulta conserva datas absolutas, `as_of`, timezone, política e versões.
  Abrir uma definição salva não exige run vivo. Executar novamente é ação humana
  explícita: não altera período ou `as_of`, não renova TTL e não promete novo run
  ou sucesso universal. T05 conserva UNIQUE(org,digest): um factset expirado ainda
  retido pode produzir `run_expired` até purge owner autorizado. A futura UI
  preserva o erro; outra consulta exige escolha explícita. Não há autoexpurgo.

## Validação e fronteira de confiança

[validation.ts](../../../lib/agrelli/journey/saved-views/validation.ts) recebe
catálogo/configuração, manifesto, objeto corrente, run de prévia, escopo e relógio
como dependências do futuro adapter confiável. **Não autentica essas dependências.**
Nenhuma rota deve desserializar o corpo recebido e usá-lo como essas dependências.
Hash e tipos TypeScript não autenticam emissor nem existência de objeto.

A validação confere schema, escopo owner/tenant, revisão base, compatibilidade da
configuração T05, executor/versionamento do manifesto, identidade de query/run,
digests, contexto/turno e prazo da prévia/fatos. Igualdade no prazo já expirou.
Manifesto ausente ou incompatível recusa o candidato para aplicação futura.
Não há registry carregado neste módulo nem manifesto promovido embutido. Fixtures
simulam dependências revisadas; não promovem a pergunta candidata T10.

Sucesso retorna `validated_candidate` com `authorization: not_evaluated`.
Isso NÃO prova grant, quota, reautorização, validade na hora do commit, CAS
transacional, existência/linhagem real do preview ou auditoria. O futuro adapter
precisa resolver e revalidar essas condições no ponto de aplicação, incluindo
linhagem do run ao contexto/turno emitidos fora do JSON da IA.

## Persistência e emissão futuras — decisões, não implementação

Primeiro humano salva a visão. Concessão posterior explícita identifica
owner/org/objeto, executor `journey_assistant` e versão server-owned, operações,
validade inicial/final e quantidade máxima. Não há números de negócio default.
Sessão verificada é proveniência da emissão/invocação e vínculo do request;
a concessão persistente não expira implicitamente ao trocar a sessão humana.
Revalidar identidade atual, membership, ausência de impersonação e grant vigente.

Pontos existentes para o adapter, ainda não editados: `lib/auth/server.ts`
executa `getUser()` e expõe `support` obtido por `readSupportContext`;
`requireRole` também reconhece suporte. Emissão deve recusar esse contexto.
Após `getUser()` atual, obter claims verificados via `auth.getClaims()`, exigir
`sub` do mesmo ator e `session_id` válido. Não usar `getSession()` nem aceitar
session_id do candidato. O principal T09 atual org/ator não representa sozinho
esse contrato adicional.

Aplicação e revogação disputam o lock da concessão; ordem global, quando
necessária: factset → run → conversa → concessão → visão. Versão imutável,
ponteiro, consumo e recibo são atômicos; grant/prazo/CAS são rechecados no gate
final. A revogação não desfaz uma aplicação já linearizada. Retry usa operação
emitida pelo servidor e conteúdo idêntico; divergência falha, repetição não
consome novamente. Commit incerto exige readback, não promessa de rollback.
`audit()` global é não bloqueante e não substitui recibo transacional.

Definição existe até exclusão humana. Versões, recibos e concessões vinculadas
acompanham a existência do objeto; exclusão não deixa grant utilizável para
recriação. Endpoints futuros não aceitam IDs arbitrários para criar/recriar.
Não há tombstone eterno, coleta automática ou retenção herdada do run.
Estruturas comerciais `reentry_*` não são reutilizadas por semelhança.

## Limites técnicos

- Nome: 160 caracteres, mesmo teto das labels em
  `analytics/configuration-contract.ts`; trim e mínimo de um caractere.
- Tokens de versão: alfanumérico/underscore/ponto/hífen, 1–128 caracteres,
  convenção dos contratos analíticos existentes.
- IDs UUID; digest SHA-256 hex com 64 caracteres, convenções T01/T09.
- Revisão: inteiro positivo representável com segurança em JavaScript
  (`Number.MAX_SAFE_INTEGER`), sem quota de aplicações embutida.
- Duas operações reconhecidas: update/revert; limite de dois itens no manifesto
  apenas reflete esse vocabulário. Não é capacidade de negócio.
- Limites da query, filtros, páginas e período são os de T01, sem duplicação.
  Limite de bytes do transporte não é inventado nesta fatia sem transporte.

## Prova e dívida de integração

Com `TEST_LOAD_LOCAL_ENV=false`, teste focado
`pnpm exec vitest run lib/agrelli/journey/saved-views/validation.test.ts`:
10/10 casos, fixtures sintéticas. Cobertura: schema/autoridade autodeclarada,
DSL desconhecida, registry ausente, versões, tenant/owner, CAS de input,
bindings da prévia, TTL, catálogo, revert e ausência de mutação das dependências.
Contraprova: inverter o comparador de revisão fez o teste CAS falhar (exit 1);
fonte restaurada, suíte novamente 10/10. ESLint dos três arquivos passou.
Isso não é teste de concorrência ou autenticação real.

Sistema Vivo nesta fatia: entrada concreta são fixtures e schemas T01/T05;
saída concreta são resultados consumidos pelo teste adjacente. Nenhuma tela,
porta de navegação, auditoria ou mutação existe ainda. Sem anti-morte por ser
função pura. Laço de retorno é negativo → rejeição tipada → correção do candidato.
Mapa de runtime, UI de salvar/conceder/diff/readback, adapter de sessão,
registry revisado, storage e gates DB/browser são dívida explícita das próximas
fatias; não há arestas de produção declaradas. A allowlist atual não os modifica.

Sem DB, invariants, browser, provider, rede, full typecheck, carga ou produção.
A aprovação independente deste candidato continua pendente; root coordena freeze,
revisor limpo e liberação posterior.

## Segunda fatia — adapter de identidade e registro (candidato para revisão)

Implementados em [authority.ts](../../../lib/agrelli/journey/saved-views/authority.ts)
e [registry.ts](../../../lib/agrelli/journey/saved-views/registry.ts), com testes
adjacentes. A primeira fatia de contrato foi aceita pelo root; esta extensão
não conecta aplicação, persistência, T09, UI ou SQL.

A factory `createRequestSavedViewAuthority` fixa `requireRole('agent')`,
`allowPlatformAdmin: false` e cliente Supabase canônico. Recusa qualquer contexto
`auth.user.support`, inclusive full. Cada revalidação lê `getUser()` atual antes
de `getClaims()`, exige ausência de erro, UUIDs válidos e `claims.sub` igual ao
ator do guard e do getUser. A sessão verificada entra no vínculo da request.
`authenticatedSessionId()` existente não foi reutilizado porque não correlaciona
`sub` ao ator nem oferece aqui a mesma interface de erro/revalidação.

A instância vincula organização/ator/sessão desde a primeira leitura e verifica
novamente após IO do emissor. Troca de qualquer componente recusa continuidade.
Nova request pode autenticar a mesma pessoa em outra sessão: isso não revoga
nem redefine grants persistentes, que este adapter ainda não consulta.

Emissão de invocação usa nonce UUID gerado no servidor e objeto congelado em
WeakMap privada da factory/request. JSON, objeto copiado, nonce conhecido e
contexto emitido por outra instância não são aceitos como emissão dessa request.
Isso comprova somente origem local do objeto; autenticação vem das fontes
canônicas e revalidação atual, não de brand, nonce, hash ou shape TypeScript.
Erros de fontes são mascarados como `unavailable`, sem payload protegido.

O `issuer` é dependência **confiável do composition-root servidor**, não input de
endpoint. `readCurrent` deve obter contexto e turno realmente emitidos pelo
store T09; `readIssued` deve relê-los pelo mesmo org/ator. Shape validado não
certifica existência no banco. O adapter confere escopo, IDs, expiração e prazo
imutável, e revalida identidade antes/depois desse IO. O wiring T09 real precisa
provar emissão/readback, purge, revogação e TTL no lifecycle transacional; esses
métodos ainda são fixtures nos testes desta fatia.

Espera lógica também é dependência obrigatória de servidor, com signature de
`awaitAnalyticsOperation(signal, operation)` existente em T09. Nenhum helper foi
copiado e nenhum timeout global de auth foi criado. A interface permite ao futuro
wiring fornecer a espera existente sem importar provider/canal no módulo de
autoridade. O adapter verifica abort antes/depois de cada etapa. Testes injetam
espera mínima e provam que abort não inicia etapa posterior; não provam retorno
imediato para IO pendente, cancelamento físico ou budget completo. O wiring real
continua pendente. Store futuro deve usar `analyticsTransaction` e seus limites
existentes para fresh/final/commit, não timer global inventado pelo adapter.

Registry estático fixa `journey_assistant` / `journey.assistant.v1`, DSL T01 e
saved_view, motor e catálogos T05. Essa versão é identificação técnica do
executor, não promoção de T10. `validateJourneyAssistantCompatibility` valida
compatibilidade apenas. `resolveSavedViewApplicationManifest()` retorna `null`:
**aplicação efetiva indisponível** enquanto não existir manifesto revisado e
promovido no servidor. Input não cadastra executor, concede grant ou promove.
Retenção exige versão explícita e continua owner T05; não há duração global nova.

Prova local da extensão: 26/26 testes de authority/registry com fontes sintéticas,
sem rede/DB/provider. Negativos cobrem suporte, guard negado, getUser/claims,
sub/session inválidos, mudança de identidade, revogação durante IO, expiração,
turn/context adulterados, prazo renovado, cópia de emissão, falha mascarada e
abort. Compatibilidade não é promoção; promoção não é grant; identidade request
revalidada não é grant nem CAS transacional.

Sistema Vivo: testes adjacentes são os consumidores atuais da extensão; fontes
canônicas são chamadas somente quando a factory for invocada por wiring futuro.
Nenhuma rota/tela foi criada. Namespace futuro deve seguir o existente
`/api/v1/acquisition/journey/...`; não criar namespace paralelo `/api/agrelli`.
Preparação de store e seus gates continua sob liberação exclusiva do root.

Contraprova da extensão: remover a correlação `claims.sub`/ator fez o teste
negativo falhar (exit 1). Fonte restaurada; 36/36 testes nas três suítes T11
passaram (26 extensão + 10 contrato). ESLint dos quatro arquivos novos passou.
Sem full typecheck; a compilação TypeScript completa não foi medida nesta fatia.

## Terceira fatia — persistência humana privada (candidato congelado)

Implementação em `saved-views/store.ts`, `store-contract.ts`, testes adjacentes e
migration `20261003000000_0250_agrelli_saved_views.sql`, apêndice correspondente
no baseline/MANIFEST e tipos gerados. São cinco tabelas privadas:
`saved_view_limits`, `saved_views`, `saved_view_versions`, `saved_view_grants`,
`saved_view_operations`. Nenhum seed, rota, UI, IA apply ou configuração ativa.

A factory de autoridade agora expõe `freshHuman()`: o mesmo guard canônico,
suporte recusado e identidade org/ator/sessão revalidada, sem exigir issuer T09.
Issuer ausente continua bloqueando invocação IA. Não existe segunda autenticação
copiada no store; sua fonte interna deve ser a factory confiável.

O store oferece limites, listagem/leitura de visões, pendências e grants,
reserva de ação humana, commit e descarte. Inputs humanos são `create`, `grant`,
`revoke`, `delete`. Nenhum `update`/`apply` IA é exposto. Lista de grants apresenta
ID, estado, operações, validade, consumo e executor/versão; esses dados não
significam que exista manifesto promovido ou aplicação IA habilitada.

Capacidade é configuração explícita owner-only, sem duração/default/seed.
Pendências create contam como futuros objetos: `views + pending_create` deve
caber em `max_views`; confirmar uma reserva não conta o mesmo objeto duas vezes.
Também há limites explícitos de reservas e de operações pendentes por visão.
Configuração ausente bloqueia nova emissão/mutação. Listar/reabrir definição não
exige run/configuração analítica viva; nova criação revalida catálogo T05.

Todas as mutações adquirem configuração/capacidade primeiro e atualizam sua
revisão, depois coordenação por objeto, grants ordenados, visão e operação.
Isso serializa mutações da organização nesta fatia e faz snapshot RR obsoleto
falhar; não é afirmação de escala. Locks analíticos futuros devem preceder esse
conjunto conforme o contrato global. Nenhuma mutação desta fatia humana prende
factsets/runs/conversas. Leituras de recibo não são feitas antes do gate de
capacidade no caminho mutante.

Reserva create persiste conteúdo e IDs emitidos no servidor antes de criar a
visão; pode ser recuperada em listagem. Commit escreve objeto, versão 1 e recibo
atomicamente. Outros comandos também exigem operação previamente emitida.
Replay compara conteúdo e devolve o recibo committed antes do CAS, sem repetir
objeto/grant/revogação. Descarte remove pending e devolve estado `discarded`;
não retém tombstone. Exclusão remove filhos, operações e recibos, e retry antigo
retorna `not_found`, jamais recria. Sessões emitente/commit são proveniência;
operação emitida por outra sessão do mesmo owner continua elegível em request
nova reautenticada. Grants não usam TTL de sessão.

Bindings de DTO verificam operation/receipt ID, objeto alocado, ação, objeto do
conteúdo e grant de revoke. Receipt de create/delete não contém grant. Readback
create confere revisão e definição exatas; nesta fatia não existe atualizador
de definição. Evolução IA futura deverá preservar leitura histórica quando a
revisão corrente puder avançar. Grants recebem executor fixo do servidor; não
há RPC de consumo/aplicação IA. `consumed` e seu CHECK preparam a modelagem, mas
não constituem prova do CAS/quota de aplicação futura.

Fresh/final de identidade usam `analyticsTransaction`. Após reautorização
externa, statements SQL finais fixos conferem readback e, para grant novo, prazo
antes do COMMIT. Nenhuma autenticação externa vem depois do gate SQL. Falha
reverte a transação quando o lifecycle pode comprovar rollback; commit incerto
não é anunciado como revertido. Readback posterior usa outra transação com
autorização atual. `audit()` global não foi ligado nesta fatia; recibos privados
são a trilha transacional concreta e sua projeção visível segue pendente.

RLS forçada, owner exclusivo e EXECUTE privado worker seguem 0247–0249. Acesso
direto de anon/authenticated/service_role/worker e TRUNCATE são revogados.
RPCs recebem identidade do adapter confiável; UUID por si só não autentica.
SQL rejeita null recursivo, tipos/keys desconhecidos, timezone inválido, campos
não permitidos e incompatibilidade com configuração, origem e gaps T05. A DSL
TS continua sendo T01; SQL não executa qualquer código do conteúdo.

Listagem usa teto 50 de T06 e envelope de 250000 bytes de T09. Resposta maior
produz `limit_exceeded`, permitindo reduzir explicitamente a página mantendo
`after`; não há retry cego de escrita nem aumento do teto. Resposta ausente
continua `unavailable`. Esses são limites técnicos, não quotas de negócio.

### Evidência local desta fatia

- Unitários T11 próprios: 43 aprovados; rodada de diretório também incluiu nove
  testes HTTP de trabalho paralelo, total 52/52. ESLint dos arquivos permitidos
  e invariant passou. Não foi executado full typecheck.
- `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-saved-views.test.ts`:
  INSTALL/UPDATE e 11/11 PG finais, um teste opcional de typegen skipped.
- PG cobre criação/retry/readback, grants/revoke/delete, pending/capacidade,
  owner/tenant, ID desconhecido, conteúdo adulterado/CAS, null/tipos/timezone,
  origem analítica, auth revogada, expiração, RR concorrente, discard/commit,
  delete/revoke, privilégios, versão imutável e purge sem perda da visão/recibo.
- Rodada anterior com `T11_GENERATE_TYPES=true` executou gerador oficial cached
  `public.ecr.aws/supabase/postgres-meta:v0.99.0`, `--pull=never`, no banco-molde
  isolado. 10 PG + typegen passaram. AST conferiu preservação dos nomes de
  schemas/tabelas/views/funções anteriores antes de escrever
  `lib/database.types.ts`; nenhum tipo foi editado manualmente. A correção SQL
  posterior de origem/gaps não mudou assinaturas, e teve nova prova PG.
- O teste de geração é opt-in no invariant e nunca executa sem a variável
  explícita; não cria hook temporário separado. Não houve instalação/pull.

Denominador final SQL: 0250 `3160bf0acf775d82f4836830ab8dbb6083507c2f6ffac309f9321ac1517df5d8`;
baseline `72be3cb1f37a7270e13456ae363572b0bdff61a51d8add2e93e253512dae376c`;
MANIFEST `0267a00e2c04b68e4af81726246a2958c56cda138fe6b9ab9aa53bb8d36ed83b`.
0251 integrado pelo outro owner preservado:
`44b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9`.
A presença de 0251 nesse baseline não declara sua medição/performance aceita.

Cleanup individual: harness oficial `scripts/test-db.sh` usa `docker rm -fv`.
`deskcomm-test-db-3979260` teve mount observado no volume
`916127a5942b5b18fa20ab8b4377d974cec305a435a91b019826f6adb0f06f0a`;
ausência de ambos conferida. `deskcomm-test-db-3989395` e seu `-types` tiveram
teardown/exit e ausência conferidos; o evento destroy de volume
`891ddb9b094641c0a122d6f67180d465040edb3bc83473ce63e471490f878643` foi observado,
mas não houve captura prévia do mount nem correlação completa desse nome de
container, portanto não é apresentado como mapa de mount comprovado.
Rodada final `deskcomm-test-db-4008920`: eventos ligaram seu container ID
`71850739848e0f5628e08f5c9a3b2d9a5c4cc51d42e5ac98329ab080503e7b6b`
a unmount/destroy do volume
`9e79b76414f10c3ffb69282308c14d590d6b9ee3e34fe72f449b6d7eba5a65bf`.
Essa é correlação por eventos, não mount pré-gravado. Nenhum scan/remoção global
ou backup foi feito; não há recurso autorizado para retenção.

Sistema Vivo: entrada concreta é identity factory + schemas/configuração;
consumidor concreto é store/RPC e testes PG; saída é definição, pendência,
recibo/grant readback. Recuperar/listar/descartar pendência fecha o mecanismo
persistente, mas UX, rotas e projeção de auditoria ainda não estão ligadas nesta
fatia. Nenhum scheduler ou autoexpurgo. Revisão independente de persistência
continua necessária; prova isolada não ativa banco existente nem fecha T11.

### Correção P2 da revisão independente — tipos JSON na RPC worker

O revisor provou que `campaign.reference.key_version: 123` era aceito pela RPC
privada: `->>` convertia número em texto antes da regex. TypeScript rejeitava o
mesmo conteúdo; emissão/commit via worker podiam persistir dados que tornavam
listagem/reabertura indisponíveis. A fronteira HTTP já validava com schema TS;
o finding é de paridade da RPC privada, sem alteração do contrato HTTP.

O validador 0250 agora exige tipo JSON string para key_version/provenance,
grant_id e demais campos textuais auditados. Object_id, funnel_version_id e
connection_id já possuíam checagem de tipo anterior ao cast e receberam
contraprovas explícitas. Literais textuais action/kind/contract_version e
correlation também têm guardas explícitas. Não basta regex ou cast UUID.
Comparações de tipo usam IS DISTINCT FROM ou resultado booleano conferido com
IS DISTINCT FROM TRUE; null continua recusado recursivamente.

Negativos worker cobrem key_version numérico, booleano, objeto, array e null;
provenance/value/field/operator com tipos incorretos; UUIDs de object_id,
grant_id, funnel_version_id e connection_id como números JSON de 32 dígitos.
Caso positivo com key_version string segue emitível e recuperável.

Reteste autorizado: INSTALL/UPDATE e 13/13 PG, um typegen opt-in skipped;
ESLint do invariant passou. Sem regeneração de tipos porque assinaturas não
mudaram. Store/authority/HTTP/contratos anteriores permanecem congelados.
Novos hashes substituem os denominadores 0250/baseline/invariant da seção anterior:

- 0250: `f48e45f0cb3676f455a79d7d01dcbfc2a89a878a07dd35971124ae7a694c6c4e`.
- baseline: `d935ab115ca4423def077c9e3a400328a882eee8a579adc60286a0efd10355a2`.
- invariant: `5b0061a622cf79075f4f43bfad9f335cb17bdd0bf1251667decb4482ec6d74b3`.
- 0251 preservado: `44b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9`.

Cleanup desta rodada: mount de `deskcomm-test-db-4115690` capturado antes do fim,
volume `15be3a7381a3ed0395bdf39ca649cfef023f9dbeeb5aa4deea29f21c1d0670c3`.
Harness terminou verde e executou teardown oficial; ausência do container e do
volume conferida individualmente. Slot MEDIDOS devolvido ao root. Recheck
independente ainda necessário; nenhum banco ativo ou dado real foi alterado.

### Preparação M3: proposta no servidor, sem aplicação (2026-10-02)

Freeze histórico acima preservado. Esta fatia acrescenta exclusivamente
`proposal-contract.ts`, `proposal-service.ts` e seus dois testes adjacentes em
`lib/agrelli/journey/saved-views/`. Não modifica SQL, baseline, store, autoridade,
registry, channel, contratos existentes, rotas ou UI.

O modelo fornece somente operação update com objeto/revisão base/definição ou
revert com objeto/revisão base/revisão histórica. O schema estrito recusa grant,
issuer, preview, manifesto, operation_id e código arbitrário. Reutiliza o schema
de definição/query absoluta e os limites técnicos existentes: nome 160, revisão
inteira positiva até Number.MAX_SAFE_INTEGER, UUIDs e DSL T01; não cria período
relativo, layout, quota, TTL ou política de negócio.

`proposeSavedView` exige revalidação pela autoridade existente. A referência da
invocação original segue para a autoridade; um snapshot clonado e congelado fixa
org/ator/sessão/contexto/turno/nonce/executor/versão/expiração nas comparações após
awaits. O snapshot e os DTOs não autenticam ninguém. A autoridade real continua
responsável pela emissão fora do JSON, membership atual, sessão correlacionada,
recusa de suporte e validade do turno. Os testes usam essa autoridade real com
fontes de identidade/issuer explicitamente sintéticas; uma cópia JSON da emissão
é recusada.

As dependências de leitura são exclusivas do composition root confiável. A visão
corrente e a revisão histórica devem pertencer ao mesmo objeto/org/owner. Revert
obtém a definição da revisão histórica e exige revisão anterior à corrente.
A configuração passa pelo validador T05. O serviço chama a função real T10
`previewStandardQuestion` para pages_to_form, depois dispatch read_run e exige
readback integral idêntico ao resultado. Compara query por fingerprint canônico
com precisão de microssegundos, versões do registry/configuração e TTL do run e
dos fatos (igualdade no vencimento já expirada). Relê a visão ao final e recusa
mudança da revisão ou conteúdo. Não se trata de CAS transacional.

As operações aguardadas são envolvidas por reautorização anterior/posterior;
o AbortSignal chega às leituras e analytics e usa awaitAnalyticsOperation para
cancelamento lógico. Isso não promete cancelamento físico de IO. Os erros seguros
unavailable, forbidden e run_expired de execute/readback são preservados. Não há
novo timeout global. A referência da prévia usa run/digests/configuração reais e
contexto/turno da emissão verificada, nunca dados do modelo. Nenhuma referência
cria FK de retenção ou perpetua TTL. Reexecução absoluta pode continuar recebendo
run_expired enquanto o factset estiver retido; não há as_of automático ou purge.

A saída é `validated_proposal`, com candidato estrutural e application/promotion
unavailable, grant not_evaluated. Não é `validated_candidate` do validador de
aplicação, que exige manifesto efetivo. Não há manifesto simulado, escolha de
grant, consumo de quota, escrita ou operation_id persistido. Múltiplos grants
continuam indisponíveis para aplicação futura até resolução server-owned
explícita; não se seleciona o mais permissivo.

**Fronteira pendente:** o issuer T09 ainda não está conectado a este serviço e
readVersion ainda precisa de RPC histórico real (readView só lê a corrente).
Também faltam issuance/receipt persistidos de IA, update/revert atômicos com CAS,
grant fresh/quota e readback histórico após outras alterações. O wiring deverá
usar o turno realmente emitido no store T09, sem aceitar issuer/grant do body.
A autorização final e o gate SQL imediato pré-commit permanecem trabalho da
fatia de aplicação. Esta entrega não declara M3 pronto nem promove o executor.

Prova local: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run
lib/agrelli/journey/saved-views/proposal-contract.test.ts
lib/agrelli/journey/saved-views/proposal-service.test.ts`: **32/32**. ESLint dos
quatro arquivos passou. Negativos incluem JSON de autoridade copiado, owner,
revisão/histórico, sessão/turno/suporte concorrentes, mutação da emissão por seam,
cross-run/digest/query no readback, org/versão/um microssegundo na prévia,
vencimento e cancelamento antes/durante espera. Sem DB, fullTS, env, provider ou
runtime. Revisão independente ainda pendente.

Hashes do candidato para revisão:

- proposal-contract.ts: `4181ef4a2368a7ffc2cc0d1cfb48b7d54f7c6e522b6076156d2a788b0c683c6c`.
- proposal-contract.test.ts: `45387fd5bcddf17df39b9b43455039f9362d74abbedfed4929d5f20b8f42debf`.
- proposal-service.ts: `80b6daec5eb9585e19c6f68c8d1338a1b04b3f46a3e84f50b2c440fb2a932f64`.
- proposal-service.test.ts: `533362a00613f4257805030ba6427874f7463584c02a5c03cd40dd6a54624823`.

### Preparação M3: contrato de aplicação e dependências SQL (2026-10-02)

A proposta anterior foi aceita pelo root após revisão independente de 32 units
mais 10 contraprovas; seus hashes permanecem preservados. A nova fatia usa a
alternativa autorizada de **contrato primeiro**: acrescenta somente
`application-contract.ts` e teste adjacente. Não cria application-store executável,
RPC, migration, baseline ou tipos. A migration 0252 está sob revisão de outro
owner e nenhum número posterior está reservado por este documento.

O DTO interno `saved_view_ai` não é aceito pelo canal humano de operações.
Registra binding de org/owner/sessão emissora/contexto/turno/chamada server-issued,
slot ordinal de ferramenta e executor/versão fixos. `tool_slot` é zero-based,
limitado por ANALYTICS_TURN_LIMITS.tools (24, portanto 0–23); UUID/revisão/digest e
DSL reutilizam contratos existentes. Não há limite de negócio novo. A seleção
server-owned identifica exatamente um grant e um manifesto; IDs/digests em DTO
não provam autoridade nem promoção. Pending exige receipt null; committed exige
recibo vinculado à operação/objeto/ação/base/grant/manifesto. Aplicação update ou
revert cria base+1. Revert exige restore_revision anterior à base e copia conteúdo
histórico, não rebaixa o número da revisão. Readback exige exatamente a revisão
do recibo, mesmo owner/org/objeto e definição da operação. Não consulta revisão
corrente para certificar um retry antigo.

**Dependência T09 antes de SQL aplicar:** `analytics-conversation-store.ts` expõe
issueTurn/readIssuedTurn, mas não persiste chamada de ferramenta. O runtime deve
registrar uma sequência imutável de slots, incluindo nome e input estrito de cada
ferramenta, antes de emitir proposta/aplicação. A chave é
(org, actor, context_run, turn, tool_slot). Retry com mesmo nome/input retorna o
mesmo server_call_id; input/nome/ordem divergente conflita. toolCallId do provider
é somente dado não confiável e não serve de chave autoritativa. Slot não vem do
body do modelo. Ordem diferente no retry falha fechada, sem deslocar índices para
encontrar uma chamada conveniente. Uma proposta já congelada deve ser recuperada
antes de gerar outra prévia: refazer preview não pode substituir seu conteúdo
imutável. O issuer canônico deve ler essa emissão, nunca criar turno/chamada para
justificar uma proposta recebida.

Desenho das RPCs **ainda inexistentes**, todas privadas, owner/worker, SQL fixo e
parametrizado no futuro store (sem PUBLIC/authenticated/service-role direto):

| RPC proposta | Parâmetros posicionais | Retorno / responsabilidade |
| --- | --- | --- |
| analytics_issue_tool_call_v1 (assinatura futura após claim) | org uuid, actor uuid, session uuid, context uuid, turn uuid, attempt uuid, continuation interna, slot integer, tool text, input jsonb | Owner T09: SavedViewToolCallReceipt (outcome fresh/same_request_only ou replay/lookup_only), binding e issued_at. UUID servidor, conteúdo imutável e turno existente. Unique da chave acima; replay exato ou operation_conflict. Tool/input passam por contrato fechado; outcome nunca é parâmetro do caller. |
| saved_view_ai_availability_v1 | org uuid, actor uuid, object uuid | null enquanto não houver manifesto efetivo owner-only; depois descriptor de compatibilidade para comparação com registry servidor. Nenhum argumento enabled/promotion. |
| saved_view_ai_issue_v1 | org uuid, actor uuid, session uuid, server_call uuid, candidate jsonb | Operation DTO. Resolve turno/slot pelo registro T09; compara input original e candidato/preview real. UUID da operação só é criado pelo servidor. Retry da mesma chamada e conteúdo retorna operação existente; divergência conflita, nunca aloca outra. |
| saved_view_version_read_v1 | org uuid, actor uuid, object uuid, revision bigint | SavedView da revisão imutável exata, sob ownership atual. Serve proposta revert e readback histórico. |
| saved_view_ai_lookup_by_call_v1 | org uuid, actor uuid, server_call uuid | Lookup discriminado pending/committed/not_found, sob freshHuman e ownership atual. Pending retorna operação/conteúdo congelado; committed retorna recibo+versão histórica. Sem exigir operation_id, candidato, prévia, turno vivo ou grant vigente; nunca aplica/emite. |
| saved_view_ai_lookup_final_v1 | org uuid, actor uuid, server_call uuid, expected jsonb | Gate read-only imediatamente pré-COMMIT para lookup inclusive not_found; revalida ownership/conteúdo histórico/ausência. Não requer TTL/turno/grant vigente nem autoriza aplicação de pending. |
| saved_view_ai_pending_read_v1 | org uuid, actor uuid, session uuid, server_call uuid, operation uuid | Pending DTO apenas com invocação T09 vigente e vínculo exato; não é endpoint humano de recibos. |
| saved_view_ai_receipt_read_v1 | org uuid, actor uuid, operation uuid | ApplicationReadback committed, sem exigir turno/TTL/grant vivo. Autenticação humana fresh e ownership atual continuam obrigatórios. Pending não é retornado como recibo. |
| saved_view_ai_apply_v1 | org uuid, actor uuid, session uuid, server_call uuid, operation uuid, candidate jsonb | ApplicationReadback, replay exato ou erro. Confere conteúdo integral contra emissão; não aceita grant, issuer, manifesto ou promoção como parâmetro. |
| saved_view_ai_final_v1 | org uuid, actor uuid, operation uuid, expected jsonb | boolean gate imediatamente pré-COMMIT; expected é readback/operation já lido, não fonte de autoridade. O SQL deriva o modo pelo estado privado e transação, não por flag do caller. |
| saved_view_version_final_v1 | org uuid, actor uuid, object uuid, revision bigint, expected jsonb | boolean de ownership/revisão/conteúdo para leitura histórica imediatamente pré-COMMIT. |

A fonte owner-only de manifestos começa vazia, sem seed ou fallback. Descriptor
não basta: emissão/aplicação relê essa fonte em SQL e verifica a linha efetiva;
o adapter compara contrato/executor/versões/configuração/operação com registry
server-owned. O resolver atual continua null e aplicação indisponível. Nenhum
manifest_version isolado, digest, brand TS, UUID ou promotion=true habilita nada.

Na emissão e na aplicação nova, SQL resolve grants elegíveis por owner/org/objeto,
executor/versão/operação e vigência. Zero elegíveis recusa; mais de um retorna
`grant_ambiguous`. Quotas não são somadas e nenhum grant mais permissivo é escolhido.
Seleção única é persistida, mas deve continuar única/vigente na aplicação e no
gate final. Revogação/expiração/consumo concorrentes são revalidados; sessão
emissora permanece provenance, não expiração implícita do grant. A sessão atual
precisa corresponder à invocação verificada do request, sem exigir que seja a
mesma sessão humana que originalmente concedeu o grant.

O futuro store usará `analyticsTransaction` (BEGIN REPEATABLE READ,
agrelli_worker, budgets existentes), com autoridade canônica antes da aquisição
e em beforeCommit. O final SQL ocorre depois de beforeCommit e imediatamente
antes de COMMIT, sem auth externa após o gate. Reads humanos de histórico/recibo
usarão freshHuman; emissão/apply usarão revalidate da invocação mais lookup real
da chamada T09. O AbortSignal atravessa o lifecycle existente. Erros e resultado
unknown do helper não serão convertidos em sucesso; recuperação começa por
lookup_by_call, usando somente a chamada server-issued conhecida. Não regenera
preview/candidato nem emite novamente para descobrir operation_id. Respostas reutilizarão o teto contextBytes 250000 e
limit_exceeded, sem aumentar limites para acomodar o novo DTO.

Ordem uniforme a consolidar na migration: locks analíticos T05/T09 (incluindo
runs referidos, ordenados) → configuração/capacidade/manifesto → coordenação de
contexto/chamada e objeto em ordem fixa → grants → view → operation. Nenhum lock
de conversa precede lock_conversation_runs_v1. A coordenação de capacidade deve
ser escrita sob RR para snapshot obsoleto abortar, sem contar pending duas vezes.
Novos caminhos de revoke/delete/issuance precisam compartilhar a mesma ordem;
o desenho não afirma que essas provas já existem. Grants e manifesto precisam
permanecer protegidos até COMMIT. O gate final deriva se a operação foi aplicada
nesta transação por marca privada server-owned (por exemplo xid8 da aplicação),
para não permitir que o caller disfarce uma aplicação nova como leitura de recibo.
Essa marca é metadado interno, não campo de input/DTO ou novo tombstone.

Ponto de linearização da aplicação: sob locks e fonte efetiva, comparar CAS,
revalidar preview vivo/query/configuração/versões/contexto/turno e conteúdo
histórico no revert; incrementar consumo exatamente uma vez; inserir nova versão;
atualizar cabeça e gravar recibo na mesma transação. O gate pós-auth confere
identidade SQL, grant não revogado, seleção não ambígua, manifesto vigente,
prévia/contexto vigentes e estado esperado da quota após o consumo. Falha reverte
todas as mudanças. Concorrentes com a mesma base não aplicam ambos.

Para operação já committed e conteúdo exato, recuperar recibo+versão antes de
CAS/quota/preview vivo; não reaplicar nem consumir novamente. A leitura humana
continua possível após TTL e revogação, mas exige ownership atual. A marca de
transação distingue esse replay de uma escrita nova no gate. Delete elimina
operações/recibos/reservas vinculados ao objeto; IDs antigos passam a not_found,
nunca recriam o objeto. Referências de run/turn não podem criar FK que bloqueie
purge. Readback histórico persiste enquanto o objeto existe. A futura correlação
T09 purgável não autoriza reconstruir operação apagada; ausência exige falha.

Provas ainda necessárias após liberação SQL: grant único/ambíguo/quota concorrente,
CAS concorrente, revogação/manifesto removido durante beforeCommit, reorder de
ferramentas no retry, mesmo slot/conteúdo divergente, replay committed após outra
atualização/TTL/revogação, pending expirado, delete+retry, isolamento org/owner,
role/suporte e ausência de privilégios diretos. Mocks transacionais e PG só farão
sentido sobre as RPCs/fonte reais; não foram fabricados nesta entrega.

Prova desta fatia: **32/32** testes de application-contract; ESLint dos dois
arquivos e whitespace aprovados. São provas estruturais, não persistência,
autorização, concorrência ou implantação. Sem DB/env/provider/fullTS/browser.
Freeze para revisão:

- application-contract.ts: `b75c7c23d693f0d9630bb37397d9e53eea3050838a543f304a4f01072e4a38fe`.
- application-contract.test.ts: `4b555a157aede08d7ee58cb3dc3cbcf80d8238e3bb11a9888865f5ac886df9d4`.


### Correção P2: recuperação após emissão com resposta perdida (2026-10-02)

O desenho anterior de nove RPCs não cobria perda da resposta de ai_issue: o
runtime poderia conhecer server_call_id sem possuir operation_id/candidato/preview.
A tabela acima passa a incluir lookup_by_call e seu gate final, totalizando onze
RPCs propostas. Nenhuma RPC foi implementada ou executada nesta correção.

`application-contract.ts` agora define request interno por server_call_id e
resposta discriminada pending/committed/not_found. Pending devolve a operação e
conteúdo congelados; committed devolve recibo e a revisão histórica exata, nunca
a versão corrente substituta. Todos os ramos têm application unavailable: lookup
é recuperação de leitura, não nova autorização. O schema verifica correspondência
da chamada com o binding persistido e a consistência dos estados/recibos. Não
certifica a origem do ID nem ownership por JSON.

O futuro adapter usará freshHuman antes/depois do await por analyticsTransaction
e SQL owner-only com org/actor derivados da identidade atual. É permitida leitura
após TTL de preview, turno expirado ou grant revogado, inclusive pending histórico;
pending expirado segue indisponível para aplicar. Essa leitura difere de
pending_read, que continua exigindo invocação vigente para o fluxo de aplicação.
Não exige a sessão humana emissora, apenas identidade/membership/ownership atuais,
sem suporte, conforme autoridade canônica. A busca deve resolver a operação
persistida por sua chamada e owner, sem depender da sobrevivência do registro
purgável T09 ou dos fatos analíticos.

Após restart ou outcome unknown, o runtime faz lookup antes de qualquer nova
prévia: pending recupera exatamente a emissão anterior para exibição/diagnóstico;
committed recupera recibo+versão e não reaplica; not_found encerra a recuperação.
Ausência após delete/purge não distingue de forma segura uma emissão nunca feita:
não autoriza regenerar candidato, reemitir operação, recriar objeto ou fabricar
sucesso. O caminho inicial de emissão continua restrito à chamada nova emitida e
correlacionada pelo runtime; não se transforma um retry unknown em chamada nova.
Não é necessário tombstone eterno para essa política conservadora.

Testes adicionados: recuperação sem operation_id/prévia, cross-call, committed
mascarado como pending, versão corrente no lugar da histórica, ausência com
conteúdo/reissue, campos do modelo na busca e tentativa de application available.
Permissão real/TTL/SQL ainda precisam dos testes de integração da futura migration;
os testes desta fatia são somente de contrato.

Recheck local P2: **45/45** tests de application-contract com
TEST_LOAD_LOCAL_ENV=false; ESLint dos dois arquivos e whitespace aprovados.
Sem SQL/store/PG/fullTS/env/runtime. Hashes anteriores mantidos como histórico;
novo candidato:

- application-contract.ts: `84771313e0c0f74882c5aa93ffe47fec7a4c3cbbc0346730d30892aa8f7b6550`.
- application-contract.test.ts: `d42ae3e484e6a80445e7983c27fafe7cdc28a27595ec76d8af177d4e66886056`.


### Fechamento da condição fresh/replay antes de SQL (2026-10-02)

`analytics_issue_tool_call_v1` retornará `SavedViewToolCallReceipt`, com source
fixo, binding persistido e issued_at, mais um ramo inequívoco: outcome fresh e
continuation same_request_only, ou outcome replay e continuation lookup_only.
O banco deriva fresh exclusivamente da inserção nova bem-sucedida da chamada
nessa execução; conflito unique com conteúdo idêntico retorna replay, jamais
fresh. Conteúdo divergente continua operation_conflict. Nenhum parâmetro fresh,
promotion ou continuation do caller influencia essa decisão.

O schema valida o formato do recibo, não autentica sua origem. A futura camada
T09 deve manter a continuação emitida no request autenticado, ligada à resposta
real da transação de emissão; JSON desserializado, hash ou marca TypeScript não
reconstitui essa continuação. Só a continuação comprovadamente fresh, ainda no
mesmo request, entra no primeiro caminho preview → ai_issue. O futuro store deve
receber essa autoridade do runtime, nunca interpretar receipt.outcome recebido
no body como autorização. Esta fatia não implementa esse mecanismo nem o testa
como autenticação.

Se a chamada foi persistida mas houve crash antes de ai_issue, perda de resposta,
restart ou outcome unknown, a continuação fresh foi perdida: a única ação é
lookup_by_call. Mesmo que não exista operação, not_found encerra o retry; não é
prova de chamada nova. Não há estágio recuperável implícito que permita retomar
preview/emissão nesse caso. O replay da emissão da chamada não produz outra
continuação fresh. Uma nova solicitação legítima do usuário pode iniciar outro
turno, sem reutilizar ou reconstruir a emissão perdida.

Negativos estruturais adicionais recusam combinações fresh/lookup_only e
replay/same_request_only, ausência do discriminante, outcomes unknown/not_found,
flags booleanas e recibo injetado em lookup/retry. A prova futura T09/SQL precisa
confirmar insert vs unique replay e a perda da continuação após crash, incluindo
crash entre persistir chamada e persistir operação. Aplicação segue indisponível.

Freeze após fechamento fresh/replay: **57/57** testes focados com
TEST_LOAD_LOCAL_ENV=false; ESLint e whitespace aprovados. Nenhum store, SQL,
PG/fullTS/env/runtime. Hashes anteriores são históricos; denominador atual:

- application-contract.ts: `e0207a01c77547fc75eb9ad0a47807f38657475b44bcd620a8987402279cf100`.
- application-contract.test.ts: `b7ea0c8b8c918a2c19aba76336cbd517abd13c2c3b8f6d014d57763905057c44`.


### Coerência da sessão emissora no recibo T09 (2026-10-02)

A assinatura proposta de analytics_issue_tool_call_v1 recebe agora session uuid
como terceiro argumento, derivado exclusivamente da identidade canônica verificada
pelo adapter confiável (getUser atual + claims.sub/session_id correlacionados).
Não vem do modelo, toolCallId, actor isolado ou escolha de uma sessão ativa.
Na primeira emissão, SQL persiste esse valor como issued_session_id junto da
chamada. O recibo fresh lê essa coluna persistida.

No replay, o parâmetro session representa o request atualmente autenticado; não
sobrescreve issued_session_id. O recibo replay preserva a sessão emissora original
armazenada, mesmo se a sessão atual for outra. O adapter deve validar a identidade
atual separadamente da provenance histórica; não reinterpretar a coluna como
exigência de lifetime do grant ou como sessão corrente. A chave idempotente
continua org/actor/context/turn/slot: trocar sessão não cria outra chamada.
T09 ainda não persiste essa coluna; sua criação e o wiring permanecem dependências
explícitas da futura migration. Nenhum SQL/store foi implementado nesta correção.

Correção limitada à assinatura/desenho e comentário do contrato; comportamento
dos schemas e teste permanecem iguais ao freeze de 57/57. ESLint e whitespace
reconferidos; sem nova rodada unit desnecessária e sem PG/fullTS/env/runtime.

- application-contract.ts: `0d3abc508dc192b78face10e2e6a3c283955e0ede6a17358900e73f48e416780`.
- application-contract.test.ts preservado: `b7ea0c8b8c918a2c19aba76336cbd517abd13c2c3b8f6d014d57763905057c44`.


### Claim durável da tentativa M3 antes de provider (2026-10-03)

A proteção por slot sozinha é insuficiente: após perda do append do turno, T09
poderia chamar provider novamente e emitir slots adicionais. O root determinou
fechar essa fronteira antes de SQL/runtime. A migration 0253 e seu append parcial
já estavam escritos, mas permanecem pausados, sem INSTALL/UPDATE/PG/typegen.
Eles **não implementam este claim** e não são declarados instaláveis ou prontos.
Nenhum SQL foi alterado nesta fatia de contrato.

Na trilha futura M3, a ordem é: revalidar autoridade canônica → proteger e
canonicalizar pergunta pelo fluxo T09 existente → claim da tentativa → somente
na continuação fresh chamar provider. O digest é calculado no servidor sobre essa
representação protegida/canônica exata, não aceito do modelo e não usado como
credencial. O schema de pergunta reutiliza o teto técnico de 2000 caracteres e
recusa bordas não canonicalizadas; não implementa a proteção de texto por si só.
A trilha atual de três ferramentas read-only permanece compatível e inalterada
enquanto M3 estiver indisponível. Nenhum tool/wiring/provider novo foi ativado.

Delta SQL proposto para revisão posterior:

- Tabela analytics_turn_attempts, unique org/ator/contexto/turno, com UUID servidor,
  somente digest server-derived da pergunta protegida canônica, sessão emissora, issued_at, expires_at e
  hash da continuação. Não armazena o segredo bruto. FK cascade para turno,
  compartilhando purge conversacional com analytics_tool_calls. Nenhuma FK de
  operações IA para essa tabela ou para run/turn/call.
- analytics_claim_turn_attempt_v1(org uuid, actor uuid, session uuid, context uuid,
  turn uuid, protected_question text): nova inserção gera continuação aleatória
  criptográfica interna e a entrega **uma única vez** pelo canal privado do
  adapter; replay da mesma pergunta retorna recovery_only sem segredo; pergunta
  diferente retorna operation_conflict. A geração e hash são server-owned.
- analytics_issue_tool_call_v1 passa a exigir attempt e continuação original para
  NOVOS slots. A primeira claim fixa o dono da sequência do request; não se
  reconstitui essa permissão repetindo claim, receipt JSON ou ID. Slots existentes
  continuam imutáveis; recuperação nunca acrescenta slots.
- analytics_recover_turn_attempt_v1(org uuid, actor uuid, context uuid, turn uuid)
  e respectivo gate final read-only enumeram chamadas ordenadas por tool_slot,
  com server_call_id, ferramenta e digest do input. Cada ID permite lookup da
  operação/conteúdo já congelado. Não consulta provider nem toolCallId; não exige
  tentativa de reproduzir ordem. Ausência após purge retorna not_found, nunca
  uma nova claim por inferência. Tentativa sem chamadas é recovery_only válido.

O contrato serializável savedViewAttemptReceiptSchema contém somente provenance,
digest da pergunta e clocks, com ramos fresh/internal_only e replay/recovery_only.
Exclui segredo **e hash do segredo**. Expires_at é positivo e não ultrapassa
turn_expires_at; runtime/SQL também precisam revalidar o relógio atual. Recibos
históricos podem continuar legíveis após vencimento, sem recuperar capacidade.

SavedViewAttemptContinuation é apenas tipo opaco para prevenir uso acidental;
não autentica o objeto. A interface server-only SavedViewAttemptAuthority requer
claim e revalidateContinuation. Sua futura implementação precisa de registro
privado de emissão por request (não reconstituível por JSON), autoridade canônica
antes/depois de awaits e comparação org/ator/sessão/contexto/turno. Uma mudança
de identidade ou sessão durante IO fecha a continuação. A sessão original fica
como provenance de tentativa/grant; uma sessão atual diferente pode recuperar
histórico por freshHuman, mas não herda continuação de execução.

Bytes da continuação só transitam no adapter SQL interno e permanecem fora de
DTO HTTP/modelo, logs, exceções e artefatos de teste. O recibo serializável não é
um bearer token. O adapter deverá manter o material sensível fora do objeto de
handle (por exemplo registro privado) e impedir serialização/inspeção de bytes;
não há implementação nem alegação de redaction/runtime nesta fatia. Nenhum
segredo foi gerado nos testes de contrato.

Falha, resposta perdida, crash ou outcome unknown do claim perde a continuação,
mesmo antes de qualquer chamada. Replay só enumera/recupera; ausência de operações
não autoriza provider, novos slots, nova prévia ou emissão. O usuário pode fazer
outra solicitação legítima em novo turno. Uma claim não é recriada automaticamente
para contornar a perda da primeira. Isso fecha o intervalo entre persistir a
pergunta/tentativa e persistir os efeitos individuais.

Os negativos puros verificam ramos incompatíveis, campos de segredo/hash no DTO,
TTL além do turno por um microssegundo, pergunta não canônica, recuperação vazia,
cross-org/owner/session/context/turn, slots fora de ordem e IDs repetidos.
Não provam persistência, autenticação da continuação, redaction real, geração
aleatória ou concorrência: esses gates pertencem ao próximo delta SQL/runtime.

Freeze de contrato da tentativa: **73/73** testes focados com
TEST_LOAD_LOCAL_ENV=false; ESLint sem warnings e whitespace aprovados.
Sem PG/fullTS/env/runtime. SQL parcial preservado para revisão posterior.

- application-contract.ts: `1c935dc26450fd37f9149bc9c6a1bf82af281abca43aef303e6a9de0918aa925`.
- application-contract.test.ts: `06c43e8c47600da3e5cf76e64aab2e3c40b810c050c482585a68e5118ae45897`.


### Correção P2: ausência tipada e purge de tentativa (2026-10-03)

savedViewAttemptRecoverySchema passa a incluir not_found com context_run_id,
turn_id e continuation unavailable. Esse ramo não exige binding de tentativa,
digest da pergunta ou server_call_id desconhecido; recusa campos de capacidade.
Org/ator vêm da identidade canônica, e o adapter deve comparar contexto/turno
retornados com o pedido de recuperação. Ausência nunca habilita claim/provider.

A tabela futura de tentativas persistirá **somente o digest calculado pelo
servidor** sobre a pergunta já protegida/canônica; não duplicará o texto. Na fase
de expiração do conteúdo T09 (state expired), serão eliminados attempts e calls,
antes da remoção posterior do shell conversacional. O trigger parcial 0253 já
remove inputs de calls nessa fase e será ampliado para attempts após aceite.
Operações IA seguem independentes e recuperáveis enquanto existir a visão.
Provas PG futuras devem distinguir expiração do conteúdo de remoção do shell e
conferir not_found tipado após purge, sem reemissão. Nenhum SQL/PG nesta correção.

Recheck local: **74/74** testes, ESLint e whitespace aprovados.

- application-contract.ts: `e5199ea64d6dac9fe180fb53c44cbf8dd18d841f2f212609f8f936f5ba9a1028`.
- application-contract.test.ts: `e5fd2177401e6f117c81beb654090f1bfaa027968a727f483018168d027edd20`.

### Lote A 0253: infraestrutura SQL candidata e prova focal (2026-10-03)

Implementados apenas na nova migration 20261003030000_0253_agrelli_saved_view_call_history.sql
(e append correspondente do baseline), sem mudar migrations anteriores:

- analytics_turn_attempts: claim único por org/ator/contexto/turno; somente digest
  server-derived da pergunta protegida, hash da continuação e sessão emissora.
- analytics_tool_calls: sequência contígua limitada a 24 slots, conteúdo imutável
  validado para as três ferramentas analíticas existentes e saved_view_proposal.
- saved_view_ai_operations: armazenamento privado separado, FK cascade para view,
  sem FK para run/turn/call/attempt. **Não existe RPC worker de emissão/apply IA**.
  Os testes de recuperação usam inserts sintéticos owner-only nessa tabela;
  não constituem prova de escrita IA funcional.
- tool_coordination_revision no turno: coordenação RR independente da revisão e
  do conteúdo semânticos. Os emissores tomam locks analíticos antes de conversa,
  turno e tentativa; nenhuma revisão conversacional é inventada.

Claim retorna duas colunas pelo transporte SQL privado: receipt serializável e
continuation sensível. Só fresh retorna bytes; replay retorna null nessa coluna.
A continuação é aleatória de 256 bits, hash SHA-256 retido no banco, e nunca entra
no receipt. O tamanho é parâmetro criptográfico técnico, não prazo/quota de
negócio. A função de emissão de slot exige tentativa, continuação original e
sessão correspondente. A assinatura antiga sem continuação é explicitamente
removida; não há caminho paralelo que a dispense. Trocar pergunta conflita;
replay preserva a sessão emissora original.

Funções entregues: analytics_claim_turn_attempt_v1,
analytics_issue_tool_call_v1, analytics_recover_turn_attempt_v1,
analytics_recover_turn_attempt_final_v1, saved_view_version_read_v1,
saved_view_version_final_v1, saved_view_ai_lookup_by_call_v1,
saved_view_ai_lookup_final_v1 e saved_view_ai_receipt_read_v1. Helpers internos
validam inputs e removem calls/attempts ao expirar conteúdo conversacional.
As funções worker são privadas com ACL explícita; tabelas usam RLS forçada,
owner restrito e nenhum acesso direto worker/anon/authenticated/service_role.

Adicionados gates finais específicos check_turn_attempt_live_v1 e
check_tool_call_live_v1: revalidam clocks de run/conversa/turno/tentativa após a
última autorização externa. O gate da conversa sozinho não cobria turno expirado.
Os gates retornam booleano, sem segredo/hash ou expected DTO sensível. O futuro
adapter deve executá-los como finalStatements do lifecycle RR existente antes de
COMMIT; não foram ligados ao runtime nesta fatia. Tais gates não autenticam
request, não provam fresh por JSON e não substituem autoridade canônica.

Purge na fase state expired elimina calls e attempts antes da remoção posterior
do shell conversacional; operações/versões/recibos continuam recuperáveis por
owner enquanto existir a visão. Delete humano existente elimina operações IA por
cascade. Lookup após ausência retorna not_found e não possui efeito de emissão.
Histórico committed retorna a versão exata do recibo, mesmo com cabeça posterior.
Pending histórico retorna application unavailable e não é recibo committed.

**Dependências ainda abertas para B/wiring:** autoridade request-scoped deve
encapsular os bytes da continuação fora de HTTP/modelo/logs; não existe store ou
wiring T09 novo. Claim ocorre somente depois da proteção da pergunta e antes do
provider na futura trilha M3. A referência explícita da visão selecionada
(object_id + base_revision) também deverá integrar o binding da tentativa antes
de apply, para impedir mesma pergunta/outro alvo; isso não está implementado em
0253. O nome da ferramenta futura deve explicitar efeito de aplicação, sem
ocultá-lo como proposal. Artefatos browser-safe serão separados de turnsv1 e não
exporão sessão/grant/manifesto bruto. Manifesto segue ausente e aplicação IA
indisponível. As três ferramentas read-only atuais não foram alteradas.

Prova da rodada efetiva:

`TEST_LOAD_LOCAL_ENV=false T11_GENERATE_TYPES=true pnpm test:db tests/invariants/agrelli-saved-view-call-history.test.ts`

INSTALL e UPDATE passaram, seguidos de **16/16** invariants (inclui typegen
oficial cached). Casos: claim concorrente único fresh; resposta perdida sem
recuperação de segredo; pergunta divergente; tentativa vazia; slots estritos e
conflitantes; actor/org/session; falta de continuação; clocks no gate final com
contexto ainda vivo; recovery histórico após cabeça posterior/purge; expiração
conteúdo antes do shell; delete sem recriação; ACL e ausência de apply RPC.
Nenhum segredo foi impresso ou gravado em artefato: fixtures mantêm bytes apenas
em memória e asserções usam booleanos/recibos sem material sensível.

Uma tentativa anterior usou bash diretamente e terminou exit127 por vitest fora
do PATH: INSTALL/UPDATE passaram, mas **nenhum invariant executou nessa tentativa**.
Isso é falha de invocação, não prova integral de SQL. O comando oficial acima
corrigiu a invocação. Warning preexistente do Vite configLoader e warning do
postgres-meta sobre listeners foram observados; não houve falha de teste.

Typegen: public.ecr.aws/supabase/postgres-meta:v0.99.0, --pull=never, no banco-molde
isolado; AST confirmou preservação dos objetos existentes antes de gravar
lib/database.types.ts. Imagens cached: pgvector/pgvector:pg15
sha256:f115a941954a11bc65040aa0295a4b1849c5ff553df0bb5c7be5e01c6271338a e
postgres-meta sha256:645aad8dfdd7fe43451263cccff8efe01b0b88c684d4d7e309933d76a7a8ea53.
Sem instalação, banco ativo, .env, provider, fullTS ou browser.

Cleanup efetivo: Mounts capturado antecipadamente ligou container
 deskcomm-test-db-1062138 ao volume
4ac415b9b30579cc3b98d0acf0c30862fee1eecb9a9430718030987f4d78ccbe.
Após teardown oficial, container e volume foram conferidos individualmente
ausentes. Container de types também ausente; imagem meta declara Volumes null.
Na tentativa exit127, container deskcomm-test-db-960973 foi conferido ausente,
mas Mounts não foi capturado antes do teardown. Fonte oficial --rm/rm -fv e
metadata sem volumes atuais criados na janela conservadora
2026-10-03T02:09:00Z–03:17:11Z dão evidência limitada por exclusão, não identificação
retrospectiva do volume. Nenhum volume foi removido por varredura global.

Freeze para revisão independente (lote B não autorizado por este resultado):

- 0253: `82016201c59a68cf0a96571db3ed2686d373e0ecec749847af492bc6dac3c9a8`.
- baseline: `b0efb217210785342e7c891a8e4ea84d74790c641ca013b3e25c0726eba3c99d`.
- MANIFEST: `48844fdfb4855e5bc2ae06478550efa28a1bd1cfc0dc9122806bd0befb611857`.
- invariant: `7cac182a8a25a0d53fadc4bc84f603954a7aa0f03445c43404b29b6ffb3bf28c`.
- tipos oficiais: `b3c82672f06f606c3f472aa92e777b52d32a3449fdc8abf62238f840315f265e`.

Prefixo exato anterior a 0253 permanece
`65cda0d6d1b87312c447e471a42fdf3e56401e5f6a9dcc0f08cccf3dad855a3a`.
Slot PG devolvido ao root após cleanup; SQL/invariant/tipos congelados para revisão.

### Lote B inicial: seleção M3, ferramentas e artefatos seguros (2026-10-03)

Após aceite independente do lote A pelo root (38 PG + quatro contraprovas
reportados pela revisão), esta fatia acrescenta somente contratos puros novos:

- m3-selection-contract.ts: versão explícita journey.saved-view.m3.v1, seleção e
  inputs de ferramentas sem alvo/autoridade do modelo.
- m3-attempt-contract.ts: material interno do claim e fingerprint da pergunta
  protegida mais seleção; este módulo usa node:crypto e não é contrato browser.
- m3-artifact-contract.ts: artefatos/recibo/diff/histórico browser-safe, sem import
  do módulo de hashing interno.
- m3-contract.test.ts: negativos estruturais colocados ao lado dos contratos.

application-contract A, transporte SQL A, turnsV1, baseline, migrations, tipos,
HTTP, UI, runtime e TASKS não foram alterados nesta fatia. Não há store B,
aplicação, nova fonte de manifesto ou promoção. M3 é extensão futura explícita,
não relaxamento dos schemas v1 existentes.

**Seleção e claim.** A UI enviará selection null ou object_id + base_revision da
visão aberta. O servidor deve reler ownership/revisão/definição antes do claim e
comparar o contexto analítico autorizado; seleção não concede grant. O material
interno reúne versão, protected_question e seleção explícita. O fingerprint
normaliza os campos pelo schema e inclui pergunta+objeto+revisão; mesma pergunta
com outro alvo/revisão/null conflita antes de replay/provider. A chave durável
org/ator/contexto/turno continua derivada da autoridade fora do DTO. Além do digest,
B deverá persistir a seleção normalizada para comparação explícita; não duplica
texto da pergunta. O SQL deve calcular/verificar o digest independentemente, sem
aceitar hash do browser como certificado. A função pura de comparação não
protege texto, autentica seleção, emite claim ou autoriza replay.

**Workflow aprovado.** saved_view_proposal continua read-only: releitura,
prévia e proposta/diff, sem escrever visão ou consumir grant. saved_view_change
expressa a alteração: recebe somente definição update ou revisão histórica
revert, usa o alvo server-owned e, na MESMA chamada fresh, relê versões, executa
prévia T10, valida manifesto efetivo e grant único, faz CAS/quota/versionamento e
recibo atômicos. Não recebe objeto/base do modelo, proposta antiga, operation_id,
grant, issuer ou continuação. Não haverá saved_view_apply(proposal_id) que
reconstrua fresh de uma chamada antiga. Registro descritivo dos efeitos no
contrato não ativa ferramentas no runtime.

Grant persistente já válido não exige nova confirmação a cada alteração.
Indisponibilidade, ambiguidade ou conflito não são efeitos na visão. A emissão
de chamada/prévia pode existir sem mudança; somente receipt committed mais
readback autoritativo gera artefato changed. A continuação perdida mantém a regra
A: recuperar, nunca reentrar provider/prévia para fabricar operação ausente.

**Artefatos separados de turnsV1.** Um envelope M3 independente contém proposal,
changed ou unavailable. O servidor materializa os objetos a partir dos seus
resultados; prose/model output não pode emitir card de sucesso. Proposal carrega
before, definição proposta e changed_fields, com persistence transient e
application not_applied; não inventa revisão aplicada nem promete recuperação
durável. Changed exige recibo público e diff de versões reais.

O recibo público contém operation_id, object_id, action, base_revision, revision,
restore_revision nullable e committed_at. A projeção vem de operação/recibo
server-owned validados; não reutiliza o DTO privado A. Exclui sessão, org/owner,
grant, manifesto, token/continuação. IDs públicos são referências, não capacidades.
Para revert, restore_revision é anterior à base, mas a nova revisão é base+1.
O servidor ainda precisa provar que a definição copiada corresponde à revisão
restaurada; schema isolado não autentica essa origem.

Diff determinístico compara definições estritas e retorna changed_fields em
ordem fixa name/query. Mostra before/after integrais; mantém ordem de arrays e
representações temporais armazenadas, sem JSON Patch, DSL extra ou código.
Objeto, revisão base, revisão resultante e recibo precisam corresponder. Proposal permite diff vazio; a decisão posterior do root abaixo fixa no_change
para esse caso e changed M3 exige diff não vazio, sem tratamento legado implícito.

**Recuperação pessoal.** Histórico committed pagina por revisão ascendente e
retorna a revisão exata de cada recibo, não a cabeça corrente. Sua leitura exige
freshHuman/membership/ownership atuais no adapter, independentemente do TTL de
conversa/prévia e da vigência do grant. Pending pagina por operation_id e contém
somente referência de operação/seleção com lookup_only/application unavailable;
não oferece botão para retomar continuação. Delete elimina o histórico ligado à
visão; not_found não recria. As propostas transitórias não recebem promessa de
histórico durável por inferência.

**UX para wiring posterior.** Abrir mostra nome e revisão selecionados; executar
produz contexto; conversar exibe esse alvo. Nova consulta/configuração limpa a
seleção. Filtros locais nunca gravam visão; executar rascunho divergente limpa o
alvo de alteração para evitar associação implícita. Sucesso atualiza seleção
pela revisão do recibo; conflito relê a visão sem retry automático com outra base.
Nenhum desses comportamentos de UI foi implementado nesta fatia de contratos.

Limites técnicos reutilizados: pergunta 2000 de ANALYTICS_TURN_LIMITS, ferramentas
24/envelope e contextBytes 250000; histórico 50 por página do catálogo existente;
UUID/revisão segura/nome 160/DSL absoluta permanecem dos contratos proprietários.
Oversize é recusa por limit_exceeded, não aumento de budget. Não foram inventados
prazos, períodos relativos, cotas ou critérios de promoção.

Prova local após root liberar CPU: **29/29** testes puros focados com
TEST_LOAD_LOCAL_ENV=false, ESLint dos quatro arquivos e whitespace aprovados.
Cobrem troca de alvo/revisão/pergunta, canonicalização, campos de autoridade do
modelo, distinção dos efeitos, receipt/diff forjados, revert com nova revisão,
segredos no receipt browser, pending sem aplicação, cursores/página e teto UTF-8.
Não são provas de autoridade, SQL, HTTP, UI, TTL operacional ou implementação B.
Sem PG, fullTS, .env, provider ou runtime.

Freeze para revisão limpa:

- m3-selection-contract.ts: `dd398306b3703d504e7d72501923647d860f49b3bd9ead6368a70f4eb75b28c0`.
- m3-attempt-contract.ts: `b0395298fdf3ac3f6523216454ae1ed31a58650e8cc6a21186ae33d7ddb554d9`.
- m3-artifact-contract.ts: `ff49c4074ab87ea6f1ddfc2dfd5eb6331b3c2a643be65a8a02d633322c9e9420`.
- m3-contract.test.ts: `77825bf3f7c168e69e4df0fd547ab43ad3242f7d9572c2d156a30359b32e33d2`.


### Delta B: no_change e correlação obrigatória (2026-10-03)

Decisão técnica do root: definição estruturalmente idêntica à corrente resulta
em no_change explícito. O servidor relê ownership/revisão e resolve a definição
solicitada (inclusive histórico de revert) antes de comparar. O caminho de early
exit não incrementa revisão, não consome quota e não emite recibo committed; não
precisa fingir avaliação de grant. Seu artefato contém seleção, versão corrente,
grant not_evaluated e quota not_consumed, sem recibo ou nova revisão.

Proposal/preview com diff vazio permanece válido. Changed M3 agora recusa diff
vazio, inclusive no histórico M3: essa extensão nova não representa uma gravação
no-op como efeito. Não altera contratos A/histórico anterior. No_change não
substitui leitura de identidade/ownership e não permite sucesso sobre uma base
obsoleta; definição/revisão atuais precisam coincidir com a seleção antes de
materializar o artefato. O schema isolado não prova que a definição solicitada
foi de fato comparada; isso continua obrigação do serviço confiável futuro.

**Gate duro antes de canal/persistência B:** cada artefato deve estar correlacionado
no envelope externo confiável a context_run_id, turn_id e server_call_id/slot
emitidos pelo servidor, sob o mesmo owner/seleção do claim. O modelo não fornece
essa correlação. Transporte e storage devem validar essa relação antes de
publicar ou recuperar artefatos; array de cards sem esse vínculo não é wiring
aceitável. A correlação pode residir no envelope externo versionado, mas não é
opcional. Esta fatia de schema de conteúdo ainda não implementa tal envelope.

Delta aplicado só em contrato/test/doc. Testes CPU deliberadamente aguardam fim
do slot PG D8; baseline, invariants, tipos, runtime e HTTP permanecem intocados.

## T11-B — candidato SQL 0254, preparação para revisão (2026-10-03)

Este apêndice registra implementação candidata, ainda sem INSTALL/UPDATE/PG/typegen
nesta rodada. Não habilita runtime, provider, HTTP ou UI. A fonte privada
`saved_view_effective_manifests` nasce **vazia**, e o registry TS continua sem
manifesto efetivo. Fixtures owner-only de manifesto são exclusivas do harness
isolado futuro; nenhuma concessão/configuração ativa está autorizada.

### Reconciliação de locks e efeitos

Mapa lido nas migrations 0249, 0250, 0252 e 0253:

- T09 emissão/append e A claim/call: facts ordenados → runs ordenados → conversation
  → turn/attempt/call. Não adquirem capacity de visões.
- Purge T09: facts → runs → conversation → conteúdo do turno e refs → expiração,
  cujo trigger remove calls/attempts → eventual shell. Não adquire capacity/view.
- Humanos 0250: capacity com incremento de `capacity_revision` → coordenação
  advisory do objeto → grants ordenados → view → operação. Não adquirem locks
  analíticos nem conversation.
- B: facts/runs, incluindo preview antes de qualquer conversation → conversation
  → helper humano de capacity/coordenação/grants/view → turn/attempt/call/op.
  Não foi necessário dividir `saved_view_lock_v1` ou alterar a ordem humana.
- Histórico: view → versões/op, sem TTL analítico. Não adquire conversation nem
  capacity depois do view.
- Manutenção owner-only de manifesto: capacity → linha do manifesto; não é
  concedida ao worker e não cria grant. A coordenação de capacity torna snapshots
  RR anteriores a mudanças de manifesto/grants incompatíveis com nova escrita.

A aplicação usa uma RPC `saved_view_change_v2`: operação UUID servidor, versão,
head, consumo e recibo committed são atômicos. Não há pending novo B nem ferramenta
para reaplicar proposta antiga. Pending A permanece somente recuperação.
Ownership e base selecionada são verificados antes de `no_change`; base divergente
é conflito, mesmo que as definições sejam iguais. No-op não cria recibo/versão nem
consome quota ou declara grant avaliado.

A definição update vem exatamente da chamada persistida; revert lê a versão
histórica imutável e cria nova revisão. Grants simultaneamente elegíveis causam
`grant_ambiguous`, inclusive quando um está esgotado: não escolhemos implicitamente
a concessão mais permissiva nem somamos quotas.

### Continuação fresh por tentativa e por chamada

Claim v2 armazena binding M3 com pergunta protegida+seleção, digest calculado no
servidor e apenas hash da continuação da tentativa. Call v2 retorna uma segunda
continuação aleatória **somente no insert fresh**, em coluna interna separada do
receipt. Banco persiste apenas seu hash. Replay e recuperação não devolvem nenhum
segredo. Nova alteração exige ambas as continuações, correspondência de
org/ator/sessão/tentativa/chamada/conteúdo e validade temporal; elas não substituem
autoridade canônica, manifesto, grant, CAS ou quota.

O futuro store deve guardar as capacidades em handle privado/WeakMap vinculado à
invocação, consumível uma única vez **antes** do await de aplicação. Resultado
incerto segue exclusivamente lookup; não reconstruir o handle por DTO. Nenhum
segredo entra HTTP, modelo, provider, logs ou artefatos de teste. Não há transação
mantida aberta durante preview. V1 não emite chamada fresh numa tentativa M3.

### Gate final e recuperação

A coluna privada `applied_transaction` usa `pg_current_xact_id()` para distinguir
escrita própria e leitura histórica; não usa PID ou flag do caller. Gate de escrita
revalida clocks, manifesto, grant e consumo exato pós-incremento. A última unidade
é válida: exige `consumed == consumed_after <= max_applications`, não uma unidade
adicional disponível. No-op é novamente derivado da mesma chamada fresh e definição
persistida, sem confiar no `kind` de entrada. Gate retorna booleano e DTO esperado
não contém segredo/hash de capacidade.

Recibo já committed é recuperado antes de CAS/TTL/grant, apenas como leitura
pessoal sob freshHuman/ownership atual. Isso não permite executar novamente. O
readback é a revisão do recibo, mesmo após outro update. Purga de calls/attempts
não elimina operação/histórico da visão; excluir a visão elimina ambos, e ausência
nunca autoriza recriação. O JSON histórico A é preservado; metadados B ficam em
colunas separadas. A projeção M3 devolve diff/recibo browser-safe e paginação por
revisão, sem sessão/grant/manifesto/continuação.

### Canonicalização e fronteiras ainda abertas

`m3-postgres-ingress.ts` rejeita NUL e surrogate UTF-16 isolado antes de enviar a
pergunta ao PostgreSQL. Não normaliza texto nem muda o fingerprint/versionamento
aceito. SQL usa framing de campos fixos para reproduzir JSON.stringify; os testes
PG preparados comparam Unicode, non-BMP, U+2028/U+2029, controles e escaping. A
normalização de query usa os timestamps absolutos em microssegundos já contratados.

Prova pura executada: 12 testes de ingresso Unicode passaram; lint focal passou.
Invariantes PG são preparados, não executados até revisão e liberação do root.
Ainda faltam adapter canônico e seu lifecycle RR, handle privado de chamada,
correlação obrigatória do envelope contexto/turno/call/slot/seleção, runtime das
tools, HTTP/UI e promoção explícita. Compatibilidade SQL não representa promoção.

### Correções da revisão preparatória B (antes de PG)

- O input modelo é concatenado com `(p_binding->'selection')` explicitamente;
  precedência dos operadores não pode descartar operation/definition. Os casos
  funcionais de update/revert exercitam essa fronteira na rodada PG pendente.
- Claim existente com pergunta+seleção+base idênticas retorna recovery_only mesmo
  se a aplicação anterior avançou o head. Ownership atual continua obrigatório;
  outro binding conflita. Apenas claim novo exige base igual ao head atual.
- Uma chamada ainda sem efeito não pode iniciar alteração após
  `turn.committed_revision` fechar a resposta. Essa regra concretiza a continuidade
  da mesma fresh call já declarada em `m3-selection-contract.ts`, não adiciona TTL.
  O helper de contexto e seu gate final recusam esse estado. Recibo previamente
  committed continua recuperável por ownership humano atual, sem reaplicação.
  Foram adicionadas regressões de replay após avanço, novo claim obsoleto, exclusão
  do alvo e chamada sem efeito após fechamento. São testes preparados, não prova PG.

### Retomada sequencial: ligação M3 no canal e leitura de histórico (2026-10-03)

O canal de conversa agora recebe uma seleção explícita `{object_id, base_revision}`.
Em um turno novo, o core protege a pergunta e revalida histórico/run antes de
criar a autoridade request-scoped M3. A factory lê a emissão T09, o run e a visão
pessoal atual; exige ownership, revisão e digest da query. O claim M3 ocorre antes
do provider. Cada chamada do modelo ocupa slot ordinal registrado no SQL, inclusive
as três ferramentas analíticas; proposta e alteração usam somente o handle privado
daquela chamada. O bridge permite exatamente o conjunto A de três ferramentas ou
o conjunto A+M3 de cinco durante toda a request. Não há executor fornecido pelo
browser, pelo modelo ou por um texto de resposta.

O envelope M3 sai separado de `turnsV1` e somente depois do readback de
`recoverAttempt`, com comparação de contexto, turno, owner, seleção, IDs, slots e
tipo de ferramenta. A conversa exibe proposta como **não aplicada**, `no_change`,
`unavailable` ou alteração com recibo, conforme o artefato confiável. Um replay
de turno M3 já concluído lê o histórico A **antes** de criar M3 de novo e retorna
`conversation_conflict`: `turnsV1` não guarda a seleção, logo não é possível
provar que o novo pedido conserva objeto/revisão. Não reaplica mudança nem cria
nova tentativa. O histórico durável de alterações `committed` foi exposto pela
rota de visões pessoais, com leitura owner-only revalidada e ação explícita na
visão aberta. O histórico pending M3 segue indisponível pelo contrato.

Esta é implementação local de core, canal HTTP, client e UI. O manifesto canônico
continua nulo: proposta pode ser produzida em ambiente compatível; alteração
efetiva segue `unavailable` até promoção separada do manifesto e grants válidos.
Os testes sintéticos, typecheck e lint não demonstram provider real, browser
autenticado ou schema 0246–0254 aplicado no Supabase ativo. Esses gates permanecem
abertos e não devem ser inferidos dos testes de componente.
