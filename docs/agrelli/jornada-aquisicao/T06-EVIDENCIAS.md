# T06-Q — evidências retidas e paginação

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. SQL retido, cursor e transporte não são prova única. Contratos delimitados: [J018](tasks/TASK-J018.md), [J028](tasks/TASK-J028.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: candidato implementado e verificado sinteticamente; aceite e revisão independente pertencem ao root.

## Fronteira

`evidence-query.ts` exporta `queryJourneyEvidencePageInTransaction` e
`queryJourneyEpisodeFactsInTransaction`. Ambas recebem client dedicado,
`JourneyEvidenceContext { organization_id, run: AnalyticsResult, configuration }`
e request com seleção/episode_id, limit e lastKey. Retornam somente
`{ items, matched_total, next_key }`, com itens validados pelos contratos T01.
O contexto vem de `read_run_context_v1`, validado por T06M. A consulta Q não
reautoriza, inicia/encerra transação, cria cursor ou finaliza run.

T06M deve executar na mesma transação RR: reautorização, leitura do contexto,
leitura do cursor vinculado, consulta Q, criação do próximo cursor e
`read_run_v1` final antes de commit/retorno. Esse último gate revalida TTL com
`clock_timestamp()` após uma consulta longa; `now()` congelado não serve.

## Fonte, seleção e contagem

SQL fixo compõe `JOURNEY_RETAINED_SOURCE_CTES` e
`JOURNEY_FILTERED_AGGREGATION_CTES`, mantendo parâmetros 1..15. O parâmetro 16 é
request interno desta consulta, não o parâmetro de finalização de T05.
Nenhum fragmento SQL, histórico integral ou documento retido transita pelo Node.
As relações intermediárias ficam no PG. O JSON interno de T05 e o replay integral
continuam com custo a medir em T07; paginação não demonstra desempenho de 250k.

A seleção opera sobre `filtered_outcomes`. Página/relação precisa existir no
resultado retido; episódio factual precisa pertencer à mesma população filtrada.
Filtros de entrada/episode_any continuam posteriores à formação de âncoras; filtro
de alvo continua anterior à primeira chegada-alvo. `matched_total` conta antes
do keyset; `limit + 1` se aplica apenas à projeção final. Não há truncamento dos
totais nem limite sobre o prefixo de formação.

## Identidade e ordenação

Episode UUID reproduz o hash T03 de
`JSON.stringify([query_version, configuration_version, partition_key, anchor])`.
PG serializa cada string com `to_json`, concatena separadores sem espaços e
preserva os espaços internos de partition_key. A formatação UUID é idêntica a T03.

Associações usam namespace `journey.association.v1` com fact-set, episódio,
chegada e tupla completa de linhagem. Observações usam
`journey.observation.v1`, associação, dimensão e ordinal (0245 garante
unicidade snapshot/ordinal por dimensão). Campanhas usam
`journey.campaign.v1`, associação e revisão de contexto. Esses IDs identificam
itens e sustentam referências entre páginas; não representam pessoas.

Keyset de episódios: started_at UTC micros + episode_id.
Keyset factual: `[0, occurred_at UTC micros, association_id, kind_rank, item_id]`.
O primeiro componente é literalmente zero nesta versão. Não há atribuição de
chegada sem data a episódio: a população factual deriva de memberships T03,
que exige ocorrência dentro da janela. Qualidade sem data permanece no escopo
`analytic_prefix_and_undated` do resultado agregado, sem timestamp substituído.
UUID desempata somente transporte estável, nunca causalidade. kind_rank põe a
associação antes das observações do mesmo vínculo; uma observação pode referir
uma associação da página anterior.

## Proveniência e projeção

Cada associação nasce de um join exato entre a tupla lineage T03 e
retained_lineage: tenant, arrival, event, snapshot, context_revision,
context_digest, source_record e page_source. extraction_run_id vem desse vínculo
retido e é conferido com a linha original da fonte, nunca do estado atual.
O gate de integridade compara a quantidade de tuplas esperadas e associações.
Nenhum produto cartesiano de arrays independentes de IDs é usado.

Resumo de episódio fornece `references_scope=minimal_witnesses`: uma testemunha
completa de âncora e uma do alvo representativo, quando alcançado. Snapshot e
contexto são escolhidos do mesmo objeto de linhagem; referências deduplicadas
não alegam conter toda a trajetória. A investigação paginada fornece as demais
associações observadas, inclusive contexto com página não resolvida.

Projeções usam catálogo fechado T01 com source_format e schema_path retidos.
Disponibilidade null preserva value null; ausência/invalid/provider_error não
recebem valor fabricado. false e zero permanecem valores. Disponível não
projetável conserva availability=available e projection=withheld com motivo.
Campanha preserva contexto, HMAC, key_version, namespace organization/connection/
arrival_campaign e proveniência client_declared. Referência sem versão confiável
fica withheld, nunca promovida a identidade de pessoa.

## Prova e limites

As provas desta fatia são sintéticas no harness oficial PostgreSQL 15,
INSTALL e UPDATE, com `TEST_LOAD_LOCAL_ENV=false`; não há prova operacional,
realização de deploy nem uso de dados reais. Evidências e cleanup estão registrados abaixo. Cursor adulterado sintaticamente é recusado por Q; vínculo,
handle, expiração e reautorização pertencem a S/M.

## Freeze de validação (2026-10-02)

- `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-evidence.test.ts`: PostgreSQL 15 INSTALL/UPDATE, 6/6 cenários verdes na rodada final (seed 1790979018812).
- `pnpm test:unit lib/agrelli/journey/analytics/evidence-query.test.ts`: 4/4 verdes, executado sem `TEST_LOAD_LOCAL_ENV=false`. O setup tenta carregar `.env`/`.env.local` salvo quando essa flag está definida como false; o root conferiu o código do setup/teste, sem ler arquivos de env. Não foi verificado o ambiente herdado, portanto esta execução unitária não comprova isolamento de env. Os testes usam mocks e a saída observada não expôs dados; isso não comprova ausência de carregamento de env.
- ESLint dos três arquivos TypeScript da fatia: zero erros.
- `pnpm typecheck`: verde no recheck final, incluindo a integração T06M presente no workspace.

Cobertura: paridade de episode_id SQL/T03; seleção all/página/relação/outcome;
contagens antes do keyset; paginação de tamanho 1 sem perda em episódios e fatos;
1 microssegundo; false/zero/null/withheld; HMAC de campanha escopado/versionado;
metadados de origem e extraction_run; leitura original após revisão; três scopes
de filtro; dois snapshots concordantes da mesma chegada sem misturar vínculos;
página desconhecida; chegadas sem partição ou sem data preservadas apenas na
qualidade; contexto cross-tenant; seleção ausente e keyset malformado.

O ramo defensivo de campanha `reference_version_unavailable` não foi atingido
pela fixture de episódio: a chegada sem page_source também não possuía identidade
escopada e foi corretamente excluída da população factual. Não foi criada uma
associação artificial para atingir esse ramo. Unknown-label é defesa adicional;
a fonte atual rejeita rótulos fora do catálogo antes da captura.

As primeiras falhas da rodada ampliada foram de fixture (dimensão `signals`
em vez de `signal`, valor fora do catálogo, visitor_id sem reference, clock null
sem qualidade indeterminate, e expectativa incorreta de associação sem partição).
Essas fixtures foram corrigidas sem mudar T01/T03/T04/T05.

Cleanup das rodadas necessárias, todas com teardown `docker rm -fv` do harness:

| Container                | Volume capturado                                                 | Readback                                                        |
| ------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| deskcomm-test-db-2176477 | 07bce4d38c66e5b2ed2298c26c781633f0c376ee02cd975ea6ab6cbb0dd48d37 | container e volume ausentes                                     |
| deskcomm-test-db-2202925 | e79b474a1faa37f3e423836f0d57ce439b546dff0fc9bf9ba164eabfacbc8486 | container e volume ausentes                                     |
| deskcomm-test-db-2214961 | 550562713f2d3c3ba26901fba3c56eda1afa8a39948e93d18cae89ca1a2b581d | container e volume ausentes                                     |
| deskcomm-test-db-2229199 | 54aef106b018a100478670ee29a3c37f5afd592d711f870b0afd4981e06dbb43 | container e volume ausentes                                     |
| deskcomm-test-db-2236523 | não capturado antes do teardown                                  | container ausente; ausência individual do volume não verificada |
| deskcomm-test-db-2245514 | encerrou entre docker ps e inspect                               | container ausente; ausência individual do volume não verificada |

Não houve remoção de volume desconhecido nem rodada adicional apenas para obter
mount. Não houve operação em banco ativo, serviço, instalação ou provider. Todas as rodadas DB usaram explicitamente `TEST_LOAD_LOCAL_ENV=false`. A execução unitária sem essa flag tem o limite de isolamento descrito acima; não se afirma ausência de carregamento de env nessa execução.

## Delta de prova integrada M/Q/S

Após PASS independente de Q/M, o root autorizou apenas este documento e o
invariant existente para provar o encadeamento real. Dois cenários adicionais
usam `readJourneyEvidence`, `readJourneyEpisodeFacts` e `dispatchAnalytics`,
com dependencies explícitas e conexões dedicadas ao PostgreSQL do harness.
Nenhum mock substitui resposta de consulta, cursor ou armazenamento.

A prova percorre primeira/próxima/última página, confere totais e IDs contra a
query Q e o run, conta cursores persistidos e verifica reautorização a cada
chamada. O wrapper de instrumentação somente registra e delega SQL ao PG;
confere uma única transação RR por chamada, gate `read_run_v1` imediatamente
antes de commit e release, inclusive na última página. Limite/view de cursor
alterados, handle inexistente, tenant diferente e revogação são recusados.

Uma segunda prova usa retenção sintética de dois segundos e aguarda a expiração
com `pg_sleep` na mesma conexão, depois da consulta factual terminar e antes do
gate final real. Deve retornar `run_expired`, rollback/release e nenhum commit.
Isso exercita `clock_timestamp()` depois de uma consulta concluída, sem substituir
respostas do banco nem modificar o relógio ou o código M/Q/S.

Resultados do delta:

- `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-evidence.test.ts`: INSTALL/UPDATE PG15 e **8/8** verdes (seed 1790979712595), incluindo os dois cenários integrados.
- `TEST_LOAD_LOCAL_ENV=false pnpm exec eslint tests/invariants/agrelli-journey-evidence.test.ts`: verde.
- `TEST_LOAD_LOCAL_ENV=false pnpm typecheck`: o recheck final reportou somente `lib/i18n/dicionario.ts(6318,3) TS1117` (propriedade duplicada), fora da allowlist Q; não foi corrigido por esta fatia. Na primeira tentativa, duas inferências circulares do loop do teste foram corrigidas com tipos explícitos.
- Primeira rodada integrada: 7/8; o cenário TTL foi impedido pela imutabilidade da configuração. A fixture passou a ser criada com TTL curto, sem atualização de configuração persistida. Nenhuma semântica M/Q/S mudou.

Cleanup individual capturado e conferido nas duas rodadas do delta:

| Container                | Volume                                                           | Readback                                  |
| ------------------------ | ---------------------------------------------------------------- | ----------------------------------------- |
| deskcomm-test-db-2326878 | d05c3b60edc2d9a38cab546e6613db72090ef0dfdd133cae5bfea85a06d562f3 | container e volume ausentes após teardown |
| deskcomm-test-db-2333170 | 7f91242e3305e46ce888316ea17a77a8a0e08b4a393ec82d4f92ecc43a22a448 | container e volume ausentes após teardown |

Este delta altera somente o invariant e este documento. Não acrescenta seam de
produção, migração, mock de banco ou acesso a pool/configuração real.
