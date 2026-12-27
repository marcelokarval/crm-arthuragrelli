# T07 C1 — componentes retidos, preparação experimental

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. C1/C2 são experimentos pequenos, não adoção nem autorização para repetir. Contratos delimitados: [J046](tasks/TASK-J046.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: preparação autorizada pelo root; sem execução PostgreSQL, prova de desempenho ou adoção. Este packet integra T07 no TASKS existente; não abre outro plano. B e D8 são fatores independentes e não entram nesta fatia.

## Escopo e limites

Novos arquivos permitidos: `tests/fixtures/agrelli-journey-components-experiment.ts`, teste puro adjacente, `tests/invariants/agrelli-journey-components-experiment.test.ts` e este documento. O invariant foi criado somente após liberação explícita do guard de D8 pelo root. Não modificar engines, consumers, migrations, baseline, testes antigos ou documentos de estado compartilhados.

C1 oferece SQL test-only em `c1_components_harness`, sem chamada automática de banco, pool, ambiente ou instalação. Funções são SECURITY INVOKER, privadas por REVOKE, executadas futuramente pelo owner do harness descartável. Isso NÃO prova ACL do worker nem é proposta de SECURITY DEFINER para produção. Tenant é argumento confiável do harness; não há autenticação de usuário final neste helper. A versão de produção exigiria revisão separada de owner/RLS/grants e dispatch de readers.

## Fonte, conhecimento e catálogo

A fonte relacional é extraída do corpo congelado de `source_facts_v1` na migration0246, preservando filtros, joins, revisão e resolução; troca somente o `jsonb_agg` final por linhas event/arrival. SHA256 da migration: `e35ff79c9fa61a2b7b8ce15ff89473e7cb331c863037d87c5eace6653317d6f8`. Hash diferente falha fechado. A captura0251 é âncora de projeções/guards, SHA256 `44b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9`. Não usar source_facts_v1 nem envelope V1 no caminho C de captura.

`as_of` corta fatos/associações pelos mesmos relógios T02. Configuração é lida pela função vigente e retida integralmente. `field_catalog` e as linhas selecionadas de `page_catalog` representam o snapshot RR de captura, assim como V1; não afirmar que são consultas bitemporais retroativas completas. Uma revisão/revogação posterior do catálogo pode mudar uma captura nova com mesmo as_of; jamais altera o componente já retido. A configuração, catálogos, source header, metadados de evento, observações/coverage, attribution e lineage são conteúdo congelado, não ponteiros live.

## Grão físico e relações

`fact_sets(organization_id,id,digest,configuration_id,created_at,expires_at)` tem PK tenant+ID e UNIQUE tenant+digest. Identidade e TTL ficam fora do digest do conteúdo. `components(organization_id,kind,digest,payload)` tem PK tenant+kind+digest; payload é JSONB minimizado por linha (coverage é array vazio), sem dados brutos. `members(organization_id,fact_set_id,kind,ordinal,component_digest)` tem PK tenant+factset+kind+ordinal, FK tenant+factset e FK tenant+kind+digest com RESTRICT. Índice reverso auxilia coleta futura. Nenhum FK para fonte live.

Kinds fechados: source_header, configuration, coverage, event, arrival, observation, attribution, lineage, extraction_manifest, page_catalog, field_catalog. C1 usa uma observation por componente, não array por snapshot: simplifica oracle de multiplicidade e torna o overhead de linhas/índices mensurável; não é escolha final de armazenamento. Identidade/versão/snapshot integram payload quando pertencem ao grão. A versão técnica da projeção integra o framing do componente. Dois membros podem apontar para o mesmo componente; não eliminar ocorrências. Lineage mantém somente o DISTINCT já previsto em0251.

Ordem dos membros: kinds em COLLATE C, por kind ordem de payload JSONB textual COLLATE C, ordinal iniciando em1. Isso é ordem de armazenamento experimental, não ordenação pública do Investigator nem mudança na regra analítica. Oracle normaliza ambos os lados nessa mesma ordem. Empates de conteúdo idêntico mantêm multiplicidade; não existe desempate por UUID gerado.

## Canonicalização e framing exatos

Algoritmo experimental `journey.retained-components.c1`; projeção `journey.retained-projection.c1`; bloco técnico512 membros. Não é configuração de negócio nem limite de API.

Texto canônico de payload = `payload::text` PostgreSQL JSONB, UTF-8, sob TimeZone UTC antes de construir objetos; timestamps projetados pelas fontes são de precisão PostgreSQL. Esta é canonicalização PG15 experimental, não promessa universal de serialização TS/PG nem equivalência com digest V1. O helper JS recebe o texto canônico PG explicitamente: JSON.stringify de objeto JS NÃO é oracle de JSONB. Versão/substrato devem ser congelados para replay.

`F(x)` = uint32 big-endian do número de bytes UTF-8 de x, seguido desses bytes. Contagens/ordinais são strings decimais sem sinal/zeros iniciais; hashes são64hex lowercase. Cada campo é enquadrado separadamente, inclusive strings vazias. Valores null permanecem JSON null no payload, não viram string vazia. Entrada null no framing é erro.

- Componente `Hc = SHA256(F("C1/component") || F(projection_version) || F(organization_id) || F(kind) || F(payload::text))`.
- Folha `Hl = SHA256(F("C1/member") || F(kind) || F(ordinal_decimal) || F(Hc))`.
- Bloco: ordenar folhas pela ordem total kind/ordinal; indexar blocos desde0 com512 folhas. `Hb = SHA256(F("C1/block") || F(block_index) || F(block_count) || concat(F(Hl)))`.
- Raiz inicial `R0 = SHA256(F("C1/root") || F(algorithm_version) || F("512") || F(total_members))`.
- Para cada bloco ordenado `Ri+1 = SHA256(F("C1/root-step") || F(Ri) || F(block_index) || F(Hb))`.
- Digest factual = última raiz; para conjunto vazio = R0. Captura real exige singleton header/configuration/coverage, portanto vazio só é vetor técnico.

Nenhum UUID aleatório de factset, horário de captura, TTL efetivo ou ID físico entra nesses hashes. Tenant, configuração retida, as_of/header, multiplicidade, kinds, valores e versões entram. A cadeia de blocos usa memória limitada para hashes; a ordenação/materialização de linhas continua parte do custo. Não afirmar O(delta): primeira captura e reuso leem/canonicalizam O(N), e ordenação pode custar O(N log N).

## Captura, leitura e falha segura

Capture em RR/SERIALIZABLE preserva guards0251, cria factset provisório na mesma transação, insere componentes/membros de fonte relacional e calcula raiz. Conflito de componente aceita somente payload exatamente igual por trigger de imutabilidade; C1 usa ON CONFLICT DO UPDATE sem mudança de conteúdo para retornar o conjunto reutilizado. Esse mecanismo ainda escreve versões físicas/locks e seu custo de reuso deve ser medido, não chamado de zero-write. UNIQUE tenant+digest resolve concorrência de factsets com falha fechada; não há retry automático. Factset idêntico válido é reutilizado com criação/expiração originais; expirado ainda presente falha. Provisório não é publicado fora do COMMIT; erro faz rollback da chamada/transação. Função chama validação integral de read_rows e revalida TTL no final.

Leitura `read_rows` segura lock do factset, confere tenant/digest/TTL e **recalcula cada digest de componente, todos os ordinais e a raiz inteira por operação** antes de retornar relações. Contagens e singleton metadata são verificadas. Não há partial seal, cache de validação interoperações ou atalho por página. Correções posteriores às fontes não participam da leitura. Payload UPDATE é bloqueado por trigger no experimento; privilégio de superuser não é chamado de imutabilidade absoluta.

Sem purge nesta fatia. Contraprovas futuras de retenção/concorrência precisam de revisão antes de PostgreSQL. Coleta de componentes e integração com purge T09/T11 permanecem pendentes, assim como ACL worker, engine V2, cursores e readers públicos. Factsets experimentais não são inseridos nas tabelas de produção.

## Oracle futuro e sequência de evidência

Oracle recebe envelope V1 SOMENTE no caminho comparativo, decompõe em linhas (kind,payload) e faz EXCEPT ALL nos dois sentidos; compara também enumeração ordenada com ordinal e contagens, sem DISTINCT compensatório. O helper de reconstituição V1 é exclusivamente oracle, nunca chamado pela captura/hash/leitura C cronometrados. Reconstituir configurações/source/catálogos permite confrontar conteúdo, mas não prometer digest V1 byte-idêntico em arrays cujo contrato original deixa empates sem desempate total.

Gates antes de adoção: equivalência com ingresso oficial; diferentes as_of; catálogo/configuração congelados; revisões e late insertion; associações duplicadas legítimas; disponível sem valor; null/false/zero; timestamps microsegundos; tenant; adulteração/omissão/ordem; reuso sem TTL renovado; rollback; conflito concorrente falhando seguro. Medir fonte/projeção, hash, inserts, validação integral e footprint separadamente. B/D8 não entram. Futuros testes PG precisam autorização/slot/harness oficial e cleanup individual. 250k, SLA e economia de espaço não estão provados.

## Registro da preparação

Após D8 liberar slot: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/fixtures/agrelli-journey-components-experiment.test.ts` passou8/8 (exit0). Cobre framing/Unicode/null, hash independente por bytes, tenant/kind/valores/microsegundos, multiplicidade/ordem/blocos, fonte congelada e separação do oracle. Recheck após ORDER BY explícito também passou8/8. ESLint focal dos três arquivos TS passou (exit0). A leitura estática acrescentou parênteses explícitos no operador JSONB do oracle; teste puro guarda a expressão. Freeze final inclui novo recheck desses deltas, comunicado ao root. Typecheck global não executado por esta fatia.

Invariant preparado, NÃO executado. Dois cenários opt-in: ingresso oficial24chegadas revisionadas/replays, oracle integral, hashes PG/JS, reconstituição comparativa, contraprova de observação removida, reuso com mesmo TTL/rollback; field_catalog congelado, tenant/digest, bloqueio de alteração do componente, omissão/duplicação de membro e expiração. Não declarar já cobertos os gates mais amplos enumerados acima: futuras revisões de page_catalog/configuração, mutações de metadados/eventos, microsegundos no SQL e concorrência ainda precisam de contraprovas específicas.

Comando PG SOMENTE após revisão/root: `T07_COMPONENTS_EXPERIMENT=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-components-experiment.test.ts --reporter=verbose`. Não executado por esta preparação. Sem banco/container/temporário novo a limpar. O fluxo experimental é fonte oficial sintética → helper C → oracle comparativo → packet/evidência T07; não há rota, tela, scheduler, concessão ou efeito comercial. Resultado de falha alimenta revisão root, não promoção automática.

## C2 — pacote finito da retomada sequencial

Preparados três cenários adicionais com24 chegadas: commit e releitura em nova transação; oito revisões publicadas posteriormente com recorte de conhecimento anterior preservado; comparação EXCEPT ALL integral e compartilhamento físico sem colapsar membros; sucessor de página e configuração nova imutável; duas transações RR concorrentes com erro40001/23505 aceito e retomada explícita em transação nova; expiração natural de uma fixture com TTL5000ms, sem UPDATE do vencimento. A concorrência é uma contraprova limitada dentro desta tarefa, não delegação ou execução de tarefas paralelas. Test-only, sem adoção do motor, alteração de migration, prova de escala ou ACL de produção. Resultado PG será registrado em TASKS/artifacts.
