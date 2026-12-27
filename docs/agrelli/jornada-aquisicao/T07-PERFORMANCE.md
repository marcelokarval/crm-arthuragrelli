# T07 — medição de escala

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. D1–D9 acumulam refinamentos; encerrar avaliação existente sem novo benchmark. Contratos delimitados: [J046](tasks/TASK-J046.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado atual: **T07 aberto por desempenho**. Após0251/0252, piloto500 passou os gates nas três distribuições; piloto1000 passou semântica, mas cadeia reprovou create2s e evidence/facts1s. D6 cadeia1000 confirmou trabalho repetido nos planos e mediu componentes do documento retido; D7 test-only48 passou igualdade mas reprovou gate de plano por rescan dos links; não prova p95/SLA nem capacidade250k. Consulte as seções finais pós0252, D6 e D7 e seus freezes em `artifacts/t07/`. Esta é a evidência do [plano único](TASKS.md#t07--escala-e-materializações-justificadas). O timeout500 abaixo é histórico anterior às otimizações aceitas; suas rodadas e freezes permanecem preservados. Nenhuma execução250.000 foi realizada.

## Escopo e reprodução

Gerador: `tests/fixtures/agrelli-journey-performance.ts`; teste puro adjacente. Entrada é JSON FP v4 sintético + chegadas CP explícitas, destinado a `ingestFingerprint360` com `PostgresFingerprint360Repository`. O benchmark não insere documentos diretamente em `analytics_fact_sets`, nem simula captura omitindo ingestão/canonicalização. Configuração, conexão e páginas sintéticas são pré-requisitos separados do custo de ingestão.

O gerador é streaming com memória proporcional às identidades. `seed`, versão e opções determinam os bytes da entrada, ocorrências, identidade, revisões e distribuição; AES-GCM usa aleatoriedade legítima e IDs internos do banco não são prometidos como determinísticos. O digest da definição não é digest do conteúdo retido.

Denominador de escala: **250.000 chegadas distintas**. Eventos, snapshots, contextos, page sources, observações, associações, episódios, entregas e bytes serão reportados separadamente por readback. Manifesto puro contém contagens esperadas de entrada; não prova persistência. Cinco campos FP projetáveis (`device.device`, `device.os`, `signal.bot`, `signal.vpn`, `identity.confidence.score`) + campanha contextual constituem os seis campos do Investigator. Identidade/evento/relógio e observações ausentes geradas pelo extrator são adicionais e contam no footprint real.

Distribuições disponíveis:

- Uniforme por identidade; até quatro chegadas por evento, padrão A→B→A→alvo, retornos/repetições preservados.
- Skew: metade das chegadas nos primeiros 1% das identidades, restante nas demais; percentuais arredondados declarados pelo gerador. Para 250k/1.000 identidades: 125k chegadas em dez identidades, 125k em 990.
- Cadeia longa: uma identidade, chegada a cada 18h, janela 24h, até 10.000 chegadas históricas desde 2000. É cenário adversarial separado, não descrição de tráfego real. Contraprova tardia −12h modifica âncoras 0/36/72 para −12/18/54; invalidação não se limita a uma janela.

Revisões adicionais a cada N eventos preservam ocorrências e alteram uma observação; replay repete delivery/body/adapter. Os parâmetros podem desligar cada componente. A prova de idempotência/revisão real depende do readback no harness.

O gerador atual tem uma revisão adicional nos eventos selecionados (1/2 snapshots). Matriz de 1/2/5 revisões e inserção tardia −12h **no banco** continuam pendentes; a contraprova −12h existe somente no teste puro do modelo. Essas extensões serão dimensionadas após custo do piloto. O modelo de referência não filtrado cobre fatos resolvidos/ordenados; demais semânticas permanecem nos invariantes proprietários T01–T06, sem alegar matriz completa.

## Piloto limitado aprovado conceitualmente

Após liberação do slot: 100 → 500 → 1.000 chegadas, primeira passagem por etapa com timeout SQL de **30s por instrução**, timeout de lock menor e orçamento de etapa global declarado no runner. Registrar todas as tentativas; qualquer timeout/erro ou query acima de 2s pausa escalada para inspeção. Planos sem ANALYZE podem ser registrados antes de executar; `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` tem a mesma proteção de timeout e ocorre fora da amostra de latência. Timeout de ANALYZE pode não devolver plano parcial: conservar plano estimado e timeout, sem inventar nós medidos.

Não executar 100×3 cegamente. Primeiro medir ingestão total, captura, run/query, evidência e bytes; comunicar recursos/estimativa e comandos ao root antes do caso pesado. Uma ou três observações não constituem p95 robusto. O helper de resumo distingue p95 somente de sucessos de p95 elegível para aceite; havendo qualquer falha, este último é null.

Comando puro (sem DB, setup com env local desativado):

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/fixtures/agrelli-journey-performance.test.ts --reporter=verbose
```

Comando do piloto autorizado, opt-in para não entrar automaticamente na suíte habitual:

```bash
T07_PERFORMANCE_PILOT=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose
```

Não substituir o harness por container ad hoc. `scripts/test-db.sh` usa imagem pgvector/pgvector:pg15, baseline INSTALL/UPDATE, banco novo por arquivo, porta dinâmica e teardown com volume; confirmar imagem já cached e ownership antes de liberar. Não instalar/puxar imagem. Não alterar paralelismo global: concorrência controlada ocorre dentro de um único arquivo. Manifesto SHA256 pré/pós deve incluir T01–T06, fixture, invariant, baseline e harness: detector nativo não cobre todas as fontes TypeScript.

Limites deste runner: pool 2, casos seriais, ingestão até120s/caso, teste até600s mais bootstrap, antes de cada caso exige restarem pelo menos120s do orçamento. Query >2s encerra crescimento após diagnóstico do mesmo caso. Um plano estimado e um ANALYZE da consulta agregada (ou captura/fonte disponível em caso de falha) são registrados separadamente; nenhuma repetição estatística é alegada. Configuração sintética mantém run1h/cursor10min, exclusivamente neste banco descartável. Transporte T06 é exercitado com autoridade sintética injetada: não mede login real, HTTP ou navegador.

## Custos a discriminar

1. Ingestão oficial completa: geração/serialização, criptografia/extração e receive/publish; número de chamadas e bytes de entrada, duração total e falhas. Preparo de catálogo/configuração separado.
2. Fonte T02: custo e bytes do JSON `source_facts_v1` para conexão inteira até corte de conhecimento, sem pressupor pushdown do filtro da coorte.
3. Captura T05: JSON, canonicalização/digest, observações, lineage, catálogos e gravação do conjunto factual imutável. Tempo/bytes e tamanho físico/TOAST/índices separados.
4. Query: fonte retida → normalização → `ordered` materializado → `walk` recursivo com LATERAL por âncora/partição → agregados/filtros. Prioridade de investigação: scans repetidos sem índice intermediário, skew e profundidade da cadeia. É hipótese, não diagnóstico medido.
5. Run end-to-end: autorização, transação, captura, finalização, validação/serialização; recuperação/replay e estabilidade do resultado original. Captura isolada não substitui create real.
6. Expansão: primeira/próxima página por cursor e fatos do episódio via adaptador integrado T06. Contagens totais permanecem independentes da paginação; medir reexecução do replay se ocorrer, e revalidação de autorização.
7. Concorrência e retenção: somente após piloto viável; filas/pool, clientes, p95/throughput/timeouts, criação simultânea e leitura, isolamento. Medir custo incremental de runs/factsets, reuso permitido e expiração sem ampliar TTL implicitamente. Não mudar política para sustentar benchmark.

Registrar versão de CPU/cores/RAM/disco/kernel, Docker/image digest/PG/settings relevantes/Node/pnpm, recursos e carga concorrente conhecidos. Primeira execução em banco recriado **não é cache frio do SO**; não limpar cache global/reiniciar serviços. Separar primeira execução de warm e declarar impossibilidade de provar cold real.

## Aceite e limites

Metas do TASKS: agregado comum p95 ≤2s; expansão p95 ≤1s no dataset/máquina declarados. Após piloto, root fixa matriz e amostragem com o custo observado. Nenhum resultado reduzido pelo tamanho de lote/UI. Otimizações de índices/MVs/core só após gargalo medido e nova allowlist; resultados devem permanecer exatamente equivalentes, inclusive correções até convergência, retenção e concorrência.

Resultados sanitizados: `artifacts/t07/` sob esta pasta. Não armazenar ambiente, credenciais, payloads reais ou PII. Status atual não comprova escala, frontend, banco ativo ou produção.

## Evidência executada — preparação pura

- Vitest no arquivo adjacente: inicialmente9/9; após incluir teste do limite de coorte,10/10, exit0, ambiente Node, `TEST_LOAD_LOCAL_ENV=false` (02/10/2026). O primeiro teste do extrator revelou uso incorreto de `projection` no teste; corrigido para os grupos reais device/signals/identity e rerun verde.
- ESLint dos arquivos do gerador/teste/invariant: exit0.
- Modelo de referência verifica somente entradas sintéticas resolvidas, sem empates, em precisão de milissegundos gerada pela fixture. Não substitui invariantes T01–T06 de microssegundos, identidade/clock ambíguos, ACL ou retenção.
- Full typecheck pré-piloto executado com incremental=false, exit2: único erro reportado em `lib/agent-engine/agent/analytics-turn.test.ts:388`, TS2556, fora da allowlist. Nenhum erro T07 nesse readback; isso não é claim de typecheck global verde. Revisão independente T07 pendente.

## Rodadas do piloto e resultado

Histórico preservado sem substituir falha por verde:

| Rodada | Resultado | Disposição |
| --- | --- | --- |
| 01 | Setup23514 antes da ingestão | Fixture usava owner_key`t07.synthetic`, incompatível com regex do schema; corrigido para`t07-synthetic`. Não é falha do motor nem medição de latência. |
| 02 | Ingestão100 funcionou; execute rejeitado antes da captura | Coorte1999–2026 violava limite366dias; corrigido para coorte legal, preservando prefixo histórico completo e filtrando âncoras do oracle. Não é timeout nem falha de desempenho. |
| 03 | Cinco casos completos; captura do sexto atingiu30s | Cadeia longa500, SQLSTATE57014; crescimento interrompido conforme protocolo. Exit1 do invariant mantém a falha visível. |

Artefato canônico da rodada03: [JSON completo de medições, planos e hashes](artifacts/t07/pilot-2026-10-02T22-55-08-777Z-2615319.json), [log completo](artifacts/t07/pilot-harness-03.log), [container/mount](artifacts/t07/pilot-container-03.json), [cleanup](artifacts/t07/pilot-cleanup-03.json). O piloto propriamente dito durou99,09s; bootstrap INSTALL/UPDATE é adicional. `source_hashes_unchanged=true`.

Máquina: Xeon E5-2683v4 2,10GHz,64 CPUs lógicas,134.917.246.976bytes RAM,~14,18GB livres no início; Linux7.0.0-34-generic, Node24.20.0. PG15.19, shared_buffers128MB, work_mem4MB, JITon,2 parallel workers/gather. Container sem quota CPU/RAM. Máquina compartilhada, sem isolamento de carga ou prova coldOS. Imagem cached SHA256`f115a941954a11bc65040aa0295a4b1849c5ff553df0bb5c7be5e01c6271338a`.

**Uma observação por operação; valores abaixo em milissegundos, não percentis.** Create inclui captura/finalização/validação pelo transporteT06 com autoridade sintética. Ingestão inclui criptografia/extração/publicação oficiais e replays/revisões, não preparação do catálogo.

| Distribuição/chegadas | Ingestão total | Fonte JSON | Captura SQL | Create end-to-end | Evidência primeira | Próximo cursor | Fatos episódio | Replay run |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniforme100 | 2115,85 | 40,69 | 102,94 | 262,03 | 139,23 | 120,95 | 163,44 | 109,77 |
| Skew100 | 2143,41 | 30,96 | 85,84 | 151,46 | 109,45 | 86,83 | 110,98 | 71,40 |
| Cadeia100 | 6104,90 | 44,70 | 222,54 | 328,60 | 154,16 | 170,66 | 183,25 | 121,15 |
| Uniforme500 | 9010,30 | 413,93 | 672,45 | 880,71 | 346,89 | 380,53 | 591,00 | 365,10 |
| Skew500 | 8791,30 | 74,86 | 298,89 | 550,22 | 393,56 | 345,31 | 372,43 | 249,57 |
| Cadeia500 | 30648,37 | 91,65 | **timeout30002,65** | **timeout30035,81** | não alcançada | não alcançado | não alcançados | não alcançado |

Nos cinco casos completos, totais/reached reconciliaram com o oracle restrito, cursor manteve matched_total sem sobrepor os episódios das duas páginas e replay retornou exatamente o run original. Isso não cobre matriz de filtros/negativos ou concorrência.

Footprint recuperado pela consulta de metadados do próprio factset:

| Distribuição/chegadas | Snapshots | Linhas de chegadas revisionadas | Observações retidas | JSON fonte bytes | JSON factset bytes | pg_column_size(content) bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Uniforme100 | 36 | 120 | 252 | 227811 | 520686 | 143348 |
| Skew100 | 37 | 119 | 259 | 227121 | 523771 | 141286 |
| Cadeia100 | 120 | 120 | 840 | 304428 | 996733 | 196286 |
| Uniforme500 | 156 | 600 | 1092 | 1117245 | 2438184 | 688143 |
| Skew500 | 151 | 600 | 1057 | 1112655 | 2409543 | 668785 |
| Cadeia500 | 600 | 600 | não recuperado | 1521651 | não recuperado | não recuperado |

Os cinco campos FP têm também caminhos ausentes preservados pelo extrator: neste payload resultam em7 observações retidas/snapshot, não5 linhas totais. Campanhas e lineage são contados separadamente no JSON. `pg_column_size` não é tamanho total da relação/TOAST/índices. Snapshot durante a rodada mostrou PGDATA193608KiB e memória184,7MiB; tentativa posterior de coletar tamanho total ocorreu após teardown e falhou, registrada em`pilot-footprint-03.json`, sem valor inventado.

## Achado que interrompeu a escalada

`capture_inputs_v1` da cadeia500 atingiu30s antes de executar finalize/ordered/walk. A captura posterior da **mesma instrução/argumentos**, em transação diagnóstica com rollback e EXPLAIN ANALYZE, concluiu em646,893ms. Plano estimado PL/pgSQL externo contém apenas Result; o analisado mostra17978 shared-hit blocks e zero shared-read. Essa discrepância exige diagnóstico de estado/plano/cache e reprodução limitada; não demonstra causa no replay nem permite atribuir O(n²) à captura. Timeout permanece no histórico; execução posterior rápida não o apaga. Nenhuma otimização foi aplicada.

Os planos completos dos casos bem-sucedidos confirmam scans repetidos de`ordered` no LATERAL: cadeia100 tem50 loops, média49 linhas retornadas/51 removidas por loop, sobre100 entradas; uniforme500 tem10 loops que removem380 linhas cada. Isso sustenta a hipótese estrutural de trabalho repetido, mas a pequena amostra não prova gargalo dominante em250k. A medição da cadeia500 não alcançou esse trecho.

Próximo passo requer disposição root: diagnóstico limitado da discrepância de captura e avaliação do plano interno, antes de aumentar volume. Permanecem pendentes1.000/250k, concorrência, cold/warm controlados, p95 robusto,1/2/5 revisões, late insertion no banco, reuso/expiração sob carga e footprint físico completo. Revisão independente ainda pendente.

Cleanup das três rodadas confirmado por identidade exata: containers e volumes anônimos próprios ausentes (`pilot-cleanup-01/02/03.json`). Não houve instalação, índice/MV, mudança de core/harness/baseline ou acesso a DB ativo. Arquivos de evidência são entrega da tarefa, não backups.

## D1 — comparação controlada de modos de plano

Autorizado pelo root após o freeze do piloto em [pilot-freeze.json](artifacts/t07/pilot-freeze.json). O manifesto preserva os hashes daquela versão; o invariant/documento evoluíram para D1. Logs/JSON/container/cleanup das rodadas anteriores continuam intactos.

Comando executado:

```bash
T07_CAPTURE_DIAGNOSTIC=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose
```

Protocolo: uma fixturelong_chain500 (500eventos,600snapshots,671deliveries), argumentos/corte fixos, conexão alvo exclusiva com PID137, seis capturasauto, umaforce_custom_plan e umaforce_generic_plan. Cada transação REPEATABLE READ usa SETLOCAL plan_cache_mode, roleagrelli_worker, JITon, timeout30s e lock5s; nenhuma configuração global ou código de produção alterado. O readback do footprint usa privilégio de observação do harness somente depois do trecho cronometrado. Cada chamada insere um factset novo e faz rollback; observer separado confirmazero antes/depois,1 dentro da transação. O digest factual foi idêntico nos oito sucessos. Esta sequência **não reproduz o histórico de chamadas SPI do piloto original**.

Resultados de uma chamada por posição/modo, emms:

| Ordem | Modo | Captura SQL |
| --- | --- | ---: |
| 1 | auto | 750,699 |
| 2 | auto | 658,892 |
| 3 | auto | 567,004 |
| 4 | auto | 567,183 |
| 5 | auto | 551,378 |
| 6 | auto | 624,565 |
| 7 | force_custom_plan | 575,281 |
| 8 | force_generic_plan | 649,369 |

**D1 não reproduziu o timeout.** Teste1passed/1skipped, exit0, duração do experimento40,85s (ingestão34,44s, fonteobserver122,62ms; bootstrap adicional). Nenhum percentil calculado. O sucesso diagnóstico não aprova escala e não elimina o timeout preservado da rodada03.

`pg_stat_user_tables` foi registrado antes/depois de cada chamada com last_analyze, last_autoanalyze, n_mod_since_analyze e n_live_tup. Autoanalyze já havia ocorrido em relações de origem/identidade/jornada perto de23:06:15UTC, antes da primeira captura23:06:20UTC; não houve mudança de last_analyze/last_autoanalyze durante as oito chamadas. Contadores do collector podem ter defasagem, explicitada no JSON. Esse estado de estatísticas não foi registrado na rodada03; não é possível equipará-lo ao estado do timeout original nem isolar causalidade por ausência de reprodução.

Footprint da fixtureD1, obtido da captura real antes do rollback:

- `source_document`:1.521.224bytes serializados,600linhas de revisão de evento/600linhas de revisão de chegada/500chegadas distintas.
- Documento retido completo:4.956.249bytes serializados; `pg_column_size(content)`961.438bytes;4.200observações,600associações de linhagem e600atribuições.
- Relação factsets total dentro da primeira transação:1.105.920bytes (heap8192,index49152,restante incluiTOAST). Na oitava:8.085.504bytes. A diferença resulta das inserções abortadas acumuladas no experimento; **não representa oito factsets válidos retidos**. Zero factsets/run após cada rollback. Retenção configurada1h permaneceu idêntica.
- A quantidade de bytes justifica dimensionar captura/canonicalização/documento monolítico antes de250k. Nenhum limite JSONB ou falha de capacidade em250k foi demonstrado; não extrapolar esse caso como prova, nem assumir que índice/MV resolveria o custo do documento.

Artefatos: [D1 completo](artifacts/t07/d1-2026-10-02T23-05-45-635Z-2706171.json), [log](artifacts/t07/d1-harness-01.log), [container/mount](artifacts/t07/d1-container-01.json), [cleanup](artifacts/t07/d1-cleanup-01.json). Hashes de fontes pré/pós iguais; container e volume exatos ausentes. ESLint do invariant após implementaçãoD1: exit0. Revisão independente pendente.

Typecheck focado dos três arquivosT07 e imports transitivos: exit0 com `TEST_LOAD_LOCAL_ENV=false pnpm exec tsc --ignoreConfig --noEmit --incremental false --strict --target ES2022 --module ESNext --moduleResolution Bundler --esModuleInterop --skipLibCheck tests/fixtures/agrelli-journey-performance.ts tests/fixtures/agrelli-journey-performance.test.ts tests/invariants/agrelli-journey-performance.test.ts`. TypeScript6 exigiu`--ignoreConfig` na primeira tentativa com arquivos explícitos; corrigida a invocação. Esse recorte não substitui o typecheck global previamente reportado.

Disposição: hipótese de plan_cache isolado não reproduzida neste estado controlado. Nenhuma causa fechada para30s→0,65s; necessário decidir diagnóstico adicional de estatísticas/estado/statement interno antes de crescimento. T07 permanece aberto, sem nova execução autorizada inferida do resultado.

## D2 — sequência original instrumentada até 500

Executada uma vez com `T07_SEQUENCE_DIAGNOSTIC=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose`. Limites: SQL30s, lock5s, ingestão120s/célula, teste480s além do bootstrap. Nenhum ANALYZE manual. Baseline agora inclui0249 (schema B); contador de conversas zero durante toda observação. Delta de fontes vsD1: baseline.sql, migration0249 e invariantT07; hashes pré/pós desta rodada iguais.

D2 reproduziu o timeout na sexta célula long_chain500: captura SQL30.002,090ms, SQLSTATE57014; create_run instrumentado30.096,804ms, incluindo78,316ms de flush síncrono e2,643ms de processamento de notices. Ingestão31.058,3ms; fonte/cardinalidade669,0ms. Rodada104,078s, exit1 por cutoff; cinco primeiras células passaram semântica, sem executar1000. O EXPLAIN ANALYZE posterior dos mesmos argumentos, mesmo PID135 e nova transação, completou587,599ms (tempo cliente600,338ms). Isso é reprodução do padrão de variação, não causa fechada.

O observerPID134 registrou settings, role, transação e pg_stat_user_tables antes/depois por operação. Todas operações SQL medidas usaramPID135, roleagrelli_worker, REPEATABLE READ, plan_cache_modeauto e JITon. A captura falhou em contexto classificado `capture_observations`; texto bruto não foi persistido, somente classe e SHA256. O statement interno de eventos/chegadas completou778,843ms. Não foi emitido plano concluído do statement cancelado; não atribuir custo ao CTEordered/walk ou ao JSON somente com essa evidência.

Auto_explain já existia na imagem oficial e foi carregado por sessão; nested_statements/analyze/buffers, timingoff, limiar100ms somente durante create_run. Artefatos guardam estrutura dos planos e hash do SQL, removendo Query Text, expressões e constantes. Isso muda a instrumentação frente ao piloto; tempos não são SLA. Durante o timeout,21relações receberam autoanalyze às23:40:16–17UTC; antes da captura23:39:57, as estatísticas eram de23:39:16 e acumulavam modificações. O EXPLAIN posterior começou23:40:27 com estatísticas renovadas. É associação temporal que justifica contraste controlado; não prova causalidade. Collector pode ter defasagem.

Correção metodológicaP3: o flush JSON síncrono permanece dentro do caminho externo para preservar a sequência, mas agora seu tempo é separado em `artifact_flush_ms_inside`. O elapsed externo também inclui controles/notice parsing. Valores históricos externos do piloto/D1 também são instrumentados e não demonstram SLA; não subtrair overhead para inventar latência de produção. O total de flush persistido exclui a própria última escrita, conforme nome do campo.

Footprint real nos cinco sucessos (bytes source_document / retido completo / pg_column_size): uniform100227816/520691/140647; skew100227131/523781/139490; chain100304430/996735/195969; uniform5001117215/2438154/687236; skew5001112686/2409574/666355. Chain500: fonte1521630bytes,600revisões/500chegadas; retido não medido nesta célula cancelada. D1 permanece evidência separada do documento completo (~4,96MB), não substitui medição D2. Cinco factsets/runs válidos permaneceram durante observação, sem reuso para a sexta captura; após EXPLAIN abortado, bytes físicos adicionais não significam outro factset válido. Retenção1h não foi estendida. Antes de250k, dimensionar documento/canonicalização/TOAST e memória; nenhuma falha de limite JSONB em250k foi demonstrada.

Artefatos: [D2](artifacts/t07/d2-2026-10-02T23-38-44-615Z-2972617.json), [log](artifacts/t07/d2-harness-01.log), [container](artifacts/t07/d2-container-01.json), [cleanup](artifacts/t07/d2-cleanup-01.json). Container e volume próprios ausentes, confirmado individualmente. Typecheck focado e ESLint passaram; TS18048 corrigido antes do início do harness. Piloto/D1 históricos preservados. Sem percentis, otimização, índice/MV ou aprovação de escala.

Próximo contraste proposto, ainda não executado: repetir uma sequência bounded até500 para preservar histórico, observar falha/sucesso e então comparar uma captura nova em rollback na sessão existente e uma sessão nova, mesmos argumentos/corte, role/settings e zero factsets da célula alvo. Registrar stats antes/depois e todos os planos internos concluídos. Se stats já mudaram espontaneamente, rotular contraste pós-autoanalyze e não atribuir ganho à sessão. Só depois, intervenção ANALYZE explícita das relações de origem em etapa separada, com snapshots anteriores preservados, repetir uma chamada por sessão; orçamento30s/query e480s total+bootstrap. Se o objetivo for isolar estatísticas stale antes de autoanalyze, este desenho não basta: requer proposta adicional, sem desabilitar manutenção por inferência. Não avançar1000/250k nesse contraste.

## D3 — desenho aprovado; implementação e execução pendentes

D2 foi aceito como diagnóstico restrito após revisão independente dos28hashes. Seu freeze permanece histórico. Este acréscimo documental não modifica o invariant nem autoriza execução enquanto o slot MEDIDOS estiver comT12.

O desenho D3 substitui a proposta exploratória anterior por quatro capturas alvo em modoauto. No banco descartável do harness, registrar as opções originais e definir `autovacuum_enabled=false` somente nas relações envolvidas antes da ingestão. Isso também suspende vacuum automático nessas relações durante o experimento; não é mudança global, de produção ou recomendação operacional. Verificar manutenção em curso e estabilidade de `last_analyze`/`last_autoanalyze` antes de estabelecer o checkpoint; se houver manutenção concorrente que impeça a estabilidade, registrar e encerrar, sem cancelar processos por inferência.

Ingerir as três fixtures100, executar ANALYZE explícito de referência no conjunto e preservar os metadados das estatísticas. Completar uniform500/skew500 e cinco capturas de aquecimento na sessãoE, com rollback; depois ingerir long_chain500. As estatísticas do checkpoint ficam deliberadamente desatualizadas. Registrar a sequência exata, PIDs, roles, transações, settings, contagens e timestamps. O conjunto de tabelas está limitado às dependências da captura: as dez tabelas deobservations_360; fingerprint_context_snapshots; source_records, extraction_runs, payload_artifacts, field_catalog; arrivals, arrival_context_revisions, arrival_page_sources, site_connection_bindings, page_versions, attribution_observations, analytics_configurations, analytics_fact_sets; integration.provider_connections. Usar nomes qualificados dos respectivos schemas. Nenhuma tabela de conversasB integra a intervenção.

| Condição | Sessão | Modo |
| --- | --- | --- |
| Estatísticas do checkpoint antigo | E, com histórico | auto |
| Estatísticas do checkpoint antigo | N1, nova | auto |
| Após ANALYZE explícito do mesmo conjunto | E | auto |
| Após ANALYZE explícito do mesmo conjunto | N2, nova | auto |

As quatro capturas usam exatamente o mesmo SQL, bindings, corte temporal, role e isolamento; cada tentativa faz rollback. Observer confirma zero factsets antes/depois e um dentro dos sucessos; comparar digest e footprint dos sucessos. Timeout é resultado censurado, preservado com SQLSTATE/contexto sanitizado, nunca removido da amostra. Capturar planos internos concluídos com a mesma instrumentação em todas as condições; planos de statements cancelados podem não estar disponíveis. Separar tempoSQL, overhead de controles/notices e flush síncrono; nenhum tempo instrumentado implica SLA.

Preservar `reloptions`, `reltuples`, `relpages`, contagens e metadados de distribuição/estatísticas sem persistir valores de payload, MCVs ou histogramas que possam conter dados. Embora as fixtures sejam sintéticas, manter a sanitização. Revalidar timestamps e ausência de manutenção em cada fronteira; distinguir estatísticas conhecidas de contadores que podem ter defasagem.

Limites:30s por captura, lock5s, ingestão120s/célula e480s total após bootstrap. No máximo cinco capturas de aquecimento e quatro alvo nesta rodada. Falha de preparação/aquecimento ou orçamento insuficiente encerra sem aumentar a matriz. `force_custom_plan` só poderá ser proposto como follow-up se os quatro resultados justificarem; não faz parte desta execução. Não executar1000/250k, alterar core, criar índice/MV ou modificar harness/baseline.

Este é um contraste controlado, não reprodução exata deD2: há estatísticas congeladas/checkpoint explícito e capturas abortadas em vez de cinco factsets persistidos. ANALYZE também invalida planos; o desenho não prova causalidade exclusiva das estatísticas nem isola definitivamente todo históricoSPI. Ao terminar, confirmar individualmente a remoção do container e volume próprios. Implementação/corrida aguardam liberação explícita do coordenador após revisãoT12.

## D3 — resultado da matriz controlada

Executado após liberação do slot com `T07_STATISTICS_DIAGNOSTIC=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose`. O teste completou em139,299s, exit0, incluindo dois timeouts esperados como resultados diagnósticos. Não houve crescimento para1000/250k nem customplan.

As24relações receberam opção por tabela apenas no banco descartável. Checkpoint ANALYZE após300chegadas; ingestão total posterior1800chegadas nos seis datasets. Nenhuma manutenção nas relações envolvidas apareceu nas fronteiras observadas; timestamps de estatísticas permaneceram iguais dentro de cada condição. `pg_stat_force_next_flush()` foi usado no observer após ANALYZE para publicar seus contadores, sem alterar configurações globais. Não se persistiram MCVs, histogramas nem valores de payload. Capturas dos cinco warmups:132,480/90,424/150,914/9412,747/8883,498ms. Nos dois warmups500, statements internos capture_observations consumiram8662,152/8194,649ms.

| Condição alvo | PID | Resultado | Captura SQL instrumentada |
| --- | ---: | --- | ---: |
| Estatísticas antigas, sessão existente |136| timeout57014 emcapture_observations |30002,020ms|
| Estatísticas antigas, sessão nova |143| timeout57014 emcapture_observations |30001,060ms|
| Após ANALYZE, sessão existente |136| sucesso |706,120ms|
| Após ANALYZE, sessão nova |146| sucesso |654,750ms|

As quatro capturas tiveram hash de argumentos idêntico; REPEATABLE READ, roleagrelli_worker, plan_cache_modeauto e JITon. Factsets/runs zero nas observações antes/depois; um factset dentro de cada sucesso, seguido de rollback. Digests dos dois sucessos idênticos. Os statements completos de observações após ANALYZE levaram208,240/173,567ms; statements cancelados não forneceram plano concluído. Os resultados enfraquecem a explicação de históricoSPI como causa isolada, pois a sessão nova também falhou sob estatísticas antigas. A intervenção ANALYZE e a invalidação/recompilação de planos continuam acopladas; não é prova causal exclusiva, reprodução exata deD2 nem aceitação deSLA. Customplan permanece apenas possível follow-up, não executado.

Ingestão oficial por cenário uniform100/skew100/chain100/uniform500/skew500/chain500:1965,18/1696,16/5877,00/7754,25/8421,33/30280,62ms. Cada sucesso alvo reteve documento de4956676bytes, source_document1521652bytes e pg_column_size960977bytes. Factsets abortados podem aumentar footprint físico sem representar retenção válida. Nenhuma extrapolação de capacidade JSONB em250k é demonstrada.

O trecho SQL não inclui flush do artefato; processamento de notices é registrado separadamente e permanece dentro da duração cliente. Flush acumulado antes da última escrita340,602ms. Instrumentação foi igual nas quatro condições. Dependências tiveram hashes pré/pós idênticos. Container e volume próprios ausentes, conferidos individualmente; opções por tabela desapareceram com o banco descartável. Typecheck focado passou; nenhuma mudança core/schema/harness realizada.

Artefatos: [D3](artifacts/t07/d3-2026-10-03T00-00-17-970Z-3183819.json), [log](artifacts/t07/d3-harness-01.log), [container](artifacts/t07/d3-container-01.json), [cleanup](artifacts/t07/d3-cleanup-01.json). Matriz entregue para revisão; T07 e decisão arquitetural permanecem abertos, sem otimização autorizada por inferência.

## D4 — helper experimental preparado, sem execução

Preparação autorizada somente em `tests/fixtures/agrelli-journey-capture-experiment.ts`, teste unitário adjacente e este documento. Não houve alteração do invariant, migration, produção ou banco. O helper não importa runtime de produção nem executa SQL ao carregar. Ancora o arquivo0247 inteiro pelo SHA256ddc4c61a29ca08966f8693028dfdd10f87bbbfd9d3bb6cdacdd01c8388b968bb e o statement original por hash separado; qualquer deriva rejeita a geração.

O statement original é extraído literalmente e adaptado apenas de variáveis PLpgSQL para parâmetros e de `INTO obs` para resultadoSQL. A variante introduz `event_metadata AS MATERIALIZED`, juntando cada item JSON a extraction_runs, source_records e payload_artifacts antes de observações. Não adiciona DISTINCT, GROUP BY, deduplicação ou vínculo semântico novo: preserva os joins existentes, multiplicidades, projeção/withheld, coverage, ordering e shape. Isso é hipótese de plano melhor, ainda sem prova SQL de equivalência ou desempenho.

O helper prepara EXPLAIN estimado com verbose/formatJSON e sem ANALYZE, bem como comparação JSONB/digest/cardinalidade. Parâmetros são organização, configuração congelada e source_document congelado; nenhum deles é interpolado noSQL. D4 deverá capturar os documentos uma vez por dataset e manter as mesmas fontes/corte em original/variante, sob estatísticas antigas e novas. Usar dois datasets comparáveis por pares: uniform500 original versus variante nos mesmos fatos; long_chain500 original versus variante nos mesmos fatos. Não comparar uniform antigo com chain novo como se fossem a mesma população.

Antes de executar cada alternativa, guardar plano estimado completo somente em memória e persistir estrutura/condições sanitizadas que permitam identificar joins sem publicar constantes/documentos. IgualdadeJSONB e digest precisam ser demonstrados nos mesmos bindings; timeout da referência significa equivalência ainda não demonstrada naquela condição, nunca autorização para omitir a referência. A comparação executa ambos os statements e deve obedecer ao orçamento, não servir como chamada adicional ilimitada. Complementar pares com casos sintéticos vazios, duplicatas, ausência de metadados/coverage e available+null para withheld. Testes unitários preparados verificam ancoragem/bindings/forma doSQL; não provam semântica PostgreSQL.

D4 permanece preparado e não executado; limites de rodada/slot e autorização para integrar o runner serão definidos pelo coordenador. Sem índice/MV, configuração global, ANALYZE por request ou desligamento deJIT. A dimensão retida de4,96MB/500 continua motivando avaliação específica de memória/JSONB antes de250k; projeção linear não é capacidade comprovada.

Validação preparatóriaD4 posteriormente autorizada: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/fixtures/agrelli-journey-capture-experiment.test.ts` passou4/4; ESLint focal dos dois arquivos passou. O quarto teste reconcilia extração literal/hash da migration, reverte as substituições declaradas do original e compara projeção/coverage/filtro/ordenação da variante com o original. Estes são checks puros de fidelidade textual, não equivalência executada noPostgreSQL. Nenhum fulltypecheck, invariant ou banco executado nesta preparação. O freeze preparatório registra somente helper, teste e este documento; dependências medidasD3 continuam históricas.

## D4 — execução dos pares congelados

Executado com `T07_CAPTURE_EXPERIMENT=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose`, após término confirmado do typecheck concorrente. Rodada114,871s, exit0 incluindo timeout censurado. Mesmos seis datasets/checkpoint300 doD3; apenas uniform500 e long_chain500 são pares comparados. Nenhuma função de produção, grant, schema ou índice alterado.

| Estatísticas | Dataset | Original | Variante |
| --- | --- | ---: | ---: |
| Antigas | uniform500 |8871,60ms|961,19ms|
| Antigas | long_chain500 |timeout57014:30004,68ms|13816,98ms|
| Novas | uniform500 |99,77ms|105,35ms|
| Novas | long_chain500 |292,10ms|285,32ms|

A variante ainda excede o guardruntime10s no chain antigo; não é correção suficiente nem solução de escala. Ordem original→variante fixa, cache aquecido e aproximação standalone/SPI impedem atribuir exclusivamente aoSQL qualquer diferença de milissegundos. Carga inicial15,83/17,03/17,59 em64CPUs, registrada novamente nas fronteiras; host compartilhado, sem SLA.

EXPLAIN verbose sem ANALYZE precedeu cada execução. Somente estrutura sanitizada foi persistida: sem Query Text, Output, qual/filter/join expressions ou bindings. Owner da função confirmado `agrelli_fingerprint_owner`, SECURITYDEFINER, search_path `pg_catalog, agrelli_journey, extensions`, UTC; os statements standalone usaram esse papel/contexto dentro de REPEATABLE READ, sem conceder DML ao worker. O planejamento standalone é aproximação do statementSPI, explicitamente não idêntico ao cachePLpgSQL.

Configuração/source_document foram congelados uma vez por dataset e usados nos dois lados/estados; watermark não mudou. Nos paresfresh, comparaçãoSQL `IS NOT DISTINCT FROM` dosJSONB, SHA256 deJSONBtexto e cardinalidade passou:1092observaçõesuniform,4200chain. No uniformold os digests de serialização cliente coincidiram; equivalênciaSQL foi comprovada no parfresh com os mesmos bindings. No chainold, a igualdade daquela execução continua indemonstrada porque original foi cancelado; não tratar ausência de resultado como igualdade.

Casos pequenos passaram comparaçãoSQLJSONB/digest/count: vazio0linhas; evento duplicado14linhas (duplicatas preservadas); coveragevazio+available/null7linhas, todas comcoveragevazio e2withheld. O último caso alterou somente fixture sintética dentro de transação abortada, antes dos dois lados; nenhum dado medido posterior depende dessa alteração. Factsets/runs permaneceramzero; este diagnóstico compara o componente de observações, não capture/run/replay completo ou retenção.

Dependências pré/pós iguais. Delta histórico vsD3: consumersS run-store/evidence-store/cursor-store e instrumentaçãoT07; baseline não mudou. Migration0247/helper aparecem na lista por inclusão nova no denominador, não prova de mudança0247; hash0247 confere com a âncora preparatória. Artefatos novos usam4espaços; freezes históricos não foram reformatados.

Artefatos: [D4](artifacts/t07/d4-2026-10-03T00-40-19-165Z-3517547.json), [log](artifacts/t07/d4-harness-01.log), [container](artifacts/t07/d4-container-01.json), [cleanup](artifacts/t07/d4-cleanup-01.json). Container e volume próprios ausentes, confirmados individualmente. D3/desenhos anteriores são registros históricos, com revisões e autorizações posteriores descritas cronologicamente. D4 será revisado antes de qualquer nova variante; nenhuma promoção ou escala1000/250k autorizada pelo sucesso deste teste. Footprint monolítico de4,96MB/500 e semântica de prefixo completo/revisões continuam problemas separados a dimensionar, sem extrapolar capacidade.

## D5 — interrompido pelo gate estimado, sem executar candidata

Variante test-only com JSONevents como outer e três JOINLATERAL separados, cada um com OFFSET0: extraction por organização/extraction_run_id, source por organização/source_record_id e artifact por organização/payload_artifact_id. Sem LIMIT/DISTINCT, mesma projeção/coverage/ordering. Unithelper5/5, lint e typecheck focal passaram antes da rodada. Nenhuma alteração SQL de produção.

Executado `T07_LATERAL_EXPERIMENT=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose` no harnesscached. Preservados checkpoint300 e seis datasets para o estado antigo; somente long_chain500 foi apresentado ao gate. Original recebeu apenas EXPLAIN estimado, sem repetir o timeout. O gate inspecionou predicates apenas em memória e exigiu IndexScan com referência do ID na IndexCond e organização na condição/filtro.

Resultado: extraction_runs=false, source_records=false, payload_artifacts=true. Rodada60,460s, exit1 por `D5_estimated_probe_gate_failed_no_execution`. **Nenhuma execução da candidata, comparação fresh ou teste PostgreSQL de bordas ocorreu.** Não há nova latência, equivalência ou capacidade demonstrada. False significa que o critério do gate não foi satisfeito; sem plano preservado não permite determinar aqui se a falha foi acesso por índice inadequado ou insuficiência do reconhecedor.

Lacuna de instrumentação explicitada: o plano sanitizado da candidata estava no objeto local que seria atribuído ao resultado após retorno; a interrupção do gate persistiu seus booleanos e o plano original, mas não esse objeto candidato. O plano bruto não foi persistido, conforme contrato, e não pode ser recuperado depois da remoção do container. Nenhum plano foi fabricado ou reconstruído como se fosse observado. Uma correção de persistência antes do guard e eventual rodada somente estimada dependem de decisão do coordenador; não afrouxar o gate para executar por conveniência.

Dependências pré/pós iguais. Container e volume próprios ausentes, conferidos individualmente; slot liberado. Artefatos: [D5](artifacts/t07/d5-2026-10-03T00-49-39-069Z-3594839.json), [log](artifacts/t07/d5-harness-01.log), [container](artifacts/t07/d5-container-01.json), [cleanup](artifacts/t07/d5-cleanup-01.json). O nome exato do JSON deve ser conferido no manifestoD5. Comparações de metadata ausente por DTO (source/extraction inexistentes), duplicatas, vazio e coverage/null foram preparadas, mas permanecem não executadas neste D5.

## D5 estimated-only — explicação do gate sem executar candidata

Após autorização específica, corrigida a persistência do plano estrutural antes do guard. A flag `T07_ESTIMATED_ONLY=1` exige `T07_LATERAL_EXPERIMENT=1` e retorna incondicionalmente após os planos estimados, mesmo se o gate passar. Comando: `T07_ESTIMATED_ONLY=1 T07_LATERAL_EXPERIMENT=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose`. Rodada59,049s, exit0, checkpoint/datasets preservados. Nenhuma execução original/candidata, ANALYZEfresh ou comparação de bordas.

Diagnóstico por nó, sem persistir predicates/valores:

| Relação | Índice escolhido | Index Cond | Filter |
| --- | --- | --- | --- |
| extraction_runs | extraction_runs_organization_id_source_record_id_adapter_ve_key | organização | IDcorrelacionado |
| source_records | source_records_org_received_idx | organização | IDcorrelacionado |
| payload_artifacts | payload_artifacts_org_connection_id_uq | organização+IDcorrelacionado | nenhum desses |

Todos são IndexScan. Portanto, a correlação existe nos dois primeiros, mas apenas como filtro após acesso por organização; o critério de probeID indexado não foi satisfeito. Não concluir ausência semântica de correlação nem ineficácia de desempenho sem execução. Planos estruturais original/candidata e booleanos por IndexCond/Filter/RecheckCond estão preservados agora. O gate original permanece estrito; nenhuma expansão de autorização para medir foi inferida.

Dependências pré/pós iguais, estatísticas estáveis nas fronteiras, container/volume próprios ausentes. Typecheck focal passou antes da rodada. Artefatos: [estimated-only](artifacts/t07/d5e-2026-10-03T00-53-29-494Z-3621330.json), [log](artifacts/t07/d5e-harness-01.log), [container](artifacts/t07/d5e-container-01.json), [cleanup](artifacts/t07/d5e-cleanup-01.json). D5 anterior e seu freeze permanecem históricos, incluindo a lacuna de plano não persistido. Próxima medição aguarda liberação do coordenador após atividade de navegador/compilação; nenhuma otimização de produção.

## D5 execução02 — guard de correlação interrompeu por alias

O coordenador autorizou substituir o requisito experimental de lookupID indexado pela confirmação de correlaçãoID+organização em IndexCond/Filter/RecheckCond, mantendo3LATERAL/OFFSET0 e limites. A motivação foi separar escolha de acesso por índice de segurança/equivalência; PKlookup permaneceu reportado como não obtido, sem promessa de escala.

Rodada02 com o mesmo comandoD5:66,627s, exit1 antes de executar candidata/fresh/bordas. Extraction/source satisfizeram o reconhecedor de correlação. Artifact tinha ID+organização naIndexCond, porém a verificação adicional exigia literalmente `sr.payload_artifact_id`; o plano estrutural preserva o alias base `sr0` de source_records. O reconhecedor rejeitou o terceiro nó. Isso aponta restrição do runner quanto ao alias e não ineficácia medida doSQL. Não há latência nova da candidata ou equivalência demonstrada nesta rodada.

Dados e plano foram preservados: [JSON](artifacts/t07/d5-2026-10-03T01-00-01-026Z-3678914.json), [log](artifacts/t07/d5-harness-02.log), [container](artifacts/t07/d5-container-02.json), [cleanup](artifacts/t07/d5-cleanup-02.json). Dependências pré/pós iguais, container/volume próprios ausentes. Proposta ao coordenador: reconhecer referência qualificada usando o alias efetivo do nó source_records e persistir cada componente do gate separadamente, antes de nova execução autorizada. Não afrouxar a necessidade de correlação real nem repetir silenciosamente a rodada.

## D5 execução03 — uma amostra candidata e equivalência fresh

Correção autorizada do reconhecedor: usar alias efetivamente declarado no nó RelationName=source_records, preservando checks separados deID, tenant e referência externa. SQL candidato não mudou. Testes puros9/9 passaram antes da rodada, incluindo positivo sr0 e negativos vínculo errado/ID ausente/tenant ausente. Como o plano histórico foi sanitizado, os testes usam sua estrutura real de nós/aliases com expressões sintéticas explicitamente declaradas; não pretendem recuperar predicates brutos apagados. Lint e typecheck focal passaram.

Executado o comandoD5 com log03. Rodada66,467s, exit0; ingestão oficial dos seis datasets61,279s. Somente uma execução candidata long_chain500 sob estatísticas antigas:1197,445ms,4200observações, resultado serializado cliente2511601bytes. O documento fonte enviado como parâmetro serializado cliente tinha1464051bytes; essa representação não deve ser confundida com octet_length(jsonb::text) medido nos diagnósticos anteriores. Originalold recebeu apenas plano estimado, sem reexecutar o timeout.

Plano/guard confirmaram referência externa e organização nos três joins, três barreirasLATERAL/OFFSET0 e FunctionScanoutere. LookupID indexado continuou false emextraction_runs/source_records e true emartifact; a amostra não prova robustez de índices ou capacidade250k. SessãoPID133, owneragrelli_fingerprint_owner, search_path original, UTC, plan_cacheauto e JITon. Carga inicial16,75/15,41/16,62; host compartilhado. Uma amostra1,20s não é p95 nem comprova os limites de2s/10s para tráfego/runtime completo.

Depois de ANALYZE explícito, comparaçãoSQL original versus candidata nos mesmos bindings passou JSONB/digest/count:4200linhas em ambos; o statement de igualdade levou630,817ms incluindo ambos os lados, não latência isolada de qualquer lado. Cinco bordas passaram: vazio0; duplicata14; coveragevazio+available/null7 com2withheld; source_record_id inexistente0; extraction_run_id inexistente0. Metadados ausentes foram produzidos em DTO sintético, sem apagar registros. Alterações do caso coverage/null ficaram na transação abortada. A igualdadeSQL foi executadafresh, não no estadoold; os bindings congelados permaneceram iguais.

Dependências pré/pós iguais, nenhum factset/run criado pelo componente, container e volume próprios ausentes. Artefatos: [D5 execução03](artifacts/t07/d5-2026-10-03T01-12-23-101Z-3781657.json), [log](artifacts/t07/d5-harness-03.log), [container](artifacts/t07/d5-container-03.json), [cleanup](artifacts/t07/d5-cleanup-03.json). Rodadas01/02/estimated-only e respectivas limitações permanecem preservadas. Este resultado justifica revisão da variante; não promove SQL, não mede capture/run/replay completo nem resolve footprint monolítico/prefixo completo/revisões. Nenhuma escala1000/250k executada.

## Candidata0251 — implementação preparada, PostgreSQL ainda pendente

Criados somente `supabase/migrations/20261003010000_0251_agrelli_journey_capture_observations.sql` e `tests/invariants/agrelli-journey-capture-candidate.test.ts`. Migration0251 SHA25644b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9. Uma verificação estática executada com oTSX já instalado confirmou que o corpo0247 é idêntico exceto pela substituição exata do blocoobs pela varianteLATERALD5; não há alteração ACL/schema. Typecheck focal e ESLint do teste passaram. Baseline/MANIFEST/harness não foram alterados nesta preparação; execução aguarda handoff e integração coordenados.

O teste exige que a candidata já esteja instalada pelo baseline. A prova pequena troca original/candidata somente em savepoints descartáveis, compara documento retido completo/digest/TTL e metadadospg_proc (OID/owner/ACL/SECURITYDEFINER/config/signature); não muda a função durante a amostra de desempenho. Inclui ingresso oficial com revisões/replay e comparação componente de observações para duplicatas/vazio/metadados ausentes/coverage+null. Wrappers reais exercitam create/read/replay/evidências/cursor/fatos, tenant estrangeiro, reuso sem extensãoTTL e expiração. Esses asserts foram preparados, não executados emPG ainda.

O diagnóstico opt-in `T07_CAPTURE_CANDIDATE_PERFORMANCE=1` prepara checkpoint antigo e datasets500, preservando o guardruntime10s por statement. A amostraold executa create_run real e todos os guards, mas o adaptador do harness troca o COMMIT final por ROLLBACK para impedir reuso do factset na amostrafresh. Readback de footprint ocorre depois dos guards, fora da captura cronometrada. A amostrafresh usa commits e wrappers normais, seguida de replay/paginação. Não se repetirá capturaoriginalold já censurada.

Métricas distinguem capturaSQL completa, finalize, wrappers, chamadas diretas do caminho de fullhash e probes laterais de serialização/hash. Auto_explain, se disponível na imagem, observa statements internos acima100ms sem persistir SQL/expressões; duração de atribuiçõesPLpgSQL e componentes não observados não será fabricada. Contagem estática de hashes não é custo medido; probes deJSONBtexto/SHA256 não são custos exclusivos para subtrair do total. A prova também registra bytes reais/coluna/relação, retenção, carga, fontes pré/pós e limites480s/120singestão. Nada disso autoriza250k ou promove conclusão deSLA antes da execução/revisão.

Handoff posterior autorizado pelo coordenador:0251 anexada ao baseline e linha adicionada aoMANIFEST após freeze0250. Prefixos anteriores preservados byte a byte; sufixo do baseline idêntico à migration0251. Baseline resultante SHA25677a1d28b863cbb2cf66d00d114bef5a36175844886c04ad2ca449c2d08fbe675; MANIFEST0267a00e2c04b68e4af81726246a2958c56cda138fe6b9ab9aa53bb8d36ed83b. Nenhum DB/typegen executado porT07 nesse handoff. T11 executará primeiro; prova0251 continua pendente de slot/liberação.

## Candidata0251 — função real e pipeline executados

ApósT11 encerrar seu harness/cleanup, revalidados baseline72be3cb1f37a7270e13456ae363572b0bdff61a51d8add2e93e253512dae376c,02503160bf0acf775d82f4836830ab8dbb6083507c2f6ffac309f9321ac1517df5d8,025144b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9 eMANIFEST0267a00e2c04b68e4af81726246a2958c56cda138fe6b9ab9aa53bb8d36ed83b. O baseline anterior77a1d28 é histórico, anterior ao ajuste final0250. Sufixo0251 permaneceu exato.

Comando executado: `T07_CAPTURE_CANDIDATE_PERFORMANCE=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-capture-candidate.test.ts --reporter=verbose`. Harness oficial INSTALL/UPDATE e quatro testes passaram, exit0. Duração do diagnóstico500:68,451s; arquivo de testes72,19s, bootstrap adicional. Guardruntime10s/statement e15s/helper não foram ampliados. Comparação pequena confirmou conteúdo retido completo/digest/TTL e igualdade dos metadadospg_proc antes/depois, incluindo owner/ACL/SECURITYDEFINER/config/signature/OID. Wrappers e gates de tenant, reuso, expiração e bordas passaram. Não houve correção adicional SQL.

| Caminho medido | Estatísticas antigas | Estatísticas novas |
| --- | ---: | ---: |
| capture_inputs_v1 completa |2159,44ms|646,63ms|
| finalize/engine SQL |489,60ms|458,91ms|
| create_run completo |2826,34ms (rollback final diagnóstico)|1209,76ms|
| read_run completo |—|195,71ms|
| replay completo |—|786,72ms|
| primeira página de evidências |—|870,06ms|
| página seguinte/cursor |—|1207,39ms|
| fatos do episódio |—|1003,12ms|

São amostras únicas instrumentadas, não percentis: oldcapture ultrapassou2s; paginação e fatos ultrapassaram1s. Não declarar metas2s/1s atingidas nem SLA. Nenhuma capturaoriginalold foi repetida. A candidata real foi medida com source/config/corte fixos; old foi abortado após todos os guards para impedir reuso nofresh. Freshcommit permitiu run/replay/evidências recuperáveis. Não há comparação equivalente de latência oldcommit versusfreshcommit, pois rollback/readback diagnóstico difere.

Auto_explain existente na imagem observou, dentro da capturaold, source705,428ms e observações792,560ms; nofresh, source115,155ms e observações185,658ms. Outras durações internas podem conter statements filhos: não somar duração de árvore como parcelas independentes. Atribuições/hash/canonicalização não foram instrumentalizados de modo a provar custo exclusivo. Probes laterais separados mediramJSONB→texto64,84ms eJSONB→texto+SHA25677,88ms; não usar a diferença como custo puro do hash nem atribuir paginação inteira por contagem estática. O adaptador registra chamadas diretas; não é contador completo de invocações aninhadas.

Footprint old/fresh idêntico: conteúdo retido4956729bytes, source_document1521704bytes, pg_column_size962248bytes,4200observações, retenção1h. Relação acumulada2220032bytes inclui fixtures anteriores e inserção abortada; não é tamanho exclusivo de um factset. Nada aqui demonstra capacidade de250k, resolve o buffer/documento monolítico ou autoriza perda de prefixo/revisões.

Artefatos: [diagnóstico completo](artifacts/t07/capture-candidate-2026-10-03T01-39-41-004Z.json), [log4/4](artifacts/t07/candidate-harness-01.log), [container/mount](artifacts/t07/candidate-container-01.json), [cleanup](artifacts/t07/candidate-cleanup-01.json). Hashes do denominador declarado pré/pós iguais; container e volume próprios ausentes, conferidos individualmente. MEDIDOS liberado; próxima otimização ou escala exige decisão/revisão, não decorre do verde dos testes.

## Pós0252 — preparação da progressão500→1000, sem execução ainda

Lido o packetT07-VALIDACAO-INTEGRAL-A e conferido o freezeA SHA25614a9a3ee76a47c3ac37b188683d724b696cbb2d0a7c9288eeab837a66ea973e1. Aceite funcional informado pelo coordenador:25PG/8unit; redução de contagens não implica ganho temporal. Packet/freezeA históricos não foram alterados. O ajuste posterior de narrowing no capture-candidate.test.ts pertence ao coordenador e não modifica0251SQL.

Runner agora aceita seleção explícita opt-in, sem repetir100:

```bash
T07_PERFORMANCE_PILOT=1 T07_PROGRESSIVE_STAGES=500,1000 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose
```

`T07_PROGRESSIVE_STAGES=500` permite limitar a mesma rodada ao primeiro estágio. Outros valores são rejeitados. Ordem uniforme/skew/cadeia em500;1000 só é alcançado se todas as células500 passarem. Cada célula usa geração/ingestão oficial, create_run, referência de contagens de episódios/alcance, evidência inicial/cursor sem duplicação, fatos do episódio e replay idêntico. Fontes e dados retidos permanecem reais do contrato sintético; não se altera engine/policy/TTL. Históricos e modosD1–D5 permanecem disponíveis.

Gates de progressão propostos no runner: consultas/caminho agregado até2s; evidências/cursor/fatos até1s. Uma falha apenas temporal em500 permite completar os demais cenários500 para obter o perfil, mas bloqueia1000. Erro/timeout ou limite de recurso encerra imediatamente; nenhuma amostra é descartada. Limites de recurso conservadores: banco descartável512MiB, RSSNode1GiB, RAMlivrehost mínima1GiB e documento retido32MiB por célula. Registrar valores reais/carga; esses limites são orçamento experimental, não capacidade do produto. Recurso é verificado após cada célula antes de permitir crescimento. SQLdiagnóstico permanece limitado30s; wrappers conservam10s/statement e15s/helper. Ingestão120s/célula; rodada480s após bootstrap, sem começar nova célula após360s. Estimativa operacional baseada nas rodadas anteriores: aproximadamente1–4min maisbootstrap, sujeita aos gates.

Não se executa EXPLAINANALYZE adicional no modo progressivo: os planos históricos já localizam hipóteses e a nova rodada mede o fluxo real uma vez por célula. Duração externa ainda separa overhead de flush/notices e não demonstra SLA/p95. Captura de container/mount, load/footprint e cleanup individual serão feitos após liberação. A preparação não usou banco e aguarda T13 encerrar o slot, atualização legítima doMANIFEST pelo coordenador e freeze do denominador vigente.

### Pós-0252 — estágio 500 executado (2026-10-03 UTC)

Autorização root restrita a `T07_PROGRESSIVE_STAGES=500`. O comando preparado acima foi executado com essa seleção: uniforme, skew, cadeia; nenhum 1000. INSTALL/UPDATE e invariant passaram (1 teste selecionado; 3 modos diagnósticos skipped). Medição total 61,112s; dependências medidas idênticas antes/depois, baseline `65cda0d6d1b87312c447e471a42fdf3e56401e5f6a9dcc0f08cccf3dad855a3a`.

| ms instrumentados, uma amostra | uniforme | skew | cadeia |
| --- | ---: | ---: | ---: |
| Ingresso oficial | 10352,74 | 8883,77 | 32671,86 |
| Captura completa SQL | 703,96 | 385,77 | 608,90 |
| Create completo | 1022,94 | 607,73 | 1225,68 |
| Evidence primeira | 316,09 | 242,70 | 568,04 |
| Evidence cursor | 332,54 | 214,67 | 836,91 |
| Episode facts | 393,19 | 434,49 | 751,33 |
| Replay completo | 286,75 | 255,58 | 592,61 |

As três células passaram referência não filtrada, replay e contagens, sem timeout ou bloqueio de escalada. Documento retido: 2.437.658 / 2.409.584 / 4.956.465 bytes; source: 1.116.719 / 1.112.696 / 1.521.440 bytes. Cadeia: 500 chegadas distintas, 600 revisões de chegada, 600 snapshots, 4200 observações, 671 entregas com 71 replays exatos; TTL preservado em uma hora. DB acumulado ao final 78.544.231 bytes; RSS Node 191.619.072; RAM livre 41.566.195.712. Load average final 22,96 / 26,66 / 30,69: host compartilhado, ordem fixa e aquecimento confundem comparação.

São amostras instrumentadas, sem p95/SLA ou prova de capacidade 1000/250k. Não se atribui diferença exclusivamente à 0252 por comparação histórica. O runner inclui flush na duração externa e reporta overhead separadamente. Container e volume próprios foram removidos pelo harness e tiveram ausência confirmada em `progressive-0252-cleanup-01.json`. Artefato de dados: `progressive-0252-2026-10-03T02-28-19-442Z-366256.json`. Próximo estágio depende de novo despacho root.

### Pós-0252 — estágio 1000: gate temporal reprovado (2026-10-03 UTC)

Após leitura e autorização root do resultado 500, a seleção passou a aceitar `1000` isolado (única mudança do runner). Comando: `T07_PERFORMANCE_PILOT=1 T07_PROGRESSIVE_STAGES=1000 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose`. Não repetiu 500. INSTALL/UPDATE passou; o invariant terminou **exit1**, pelo gate temporal da cadeia, sem timeout SQL/helper ou falha semântica. Nenhuma escala adicional foi executada.

| ms instrumentados, uma amostra | uniforme | skew | cadeia |
| --- | ---: | ---: | ---: |
| Ingresso oficial | 19224,80 | 18258,31 | 70080,89 |
| Captura completa SQL | 873,49 | 658,13 | 1747,92 |
| Finalização SQL no create | 416,18 | 358,27 | 1230,55 |
| Create completo | 1361,00 | 1044,46 | **3048,60** |
| Evidence primeira | 497,20 | 564,08 | **1403,59** |
| Evidence cursor | 436,43 | 452,23 | **1780,55** |
| Episode facts | 723,23 | 711,96 | **1389,59** |
| Replay completo | 565,74 | 483,38 | 1314,57 |

O primeiro gate registrado foi `query_gate:long_chain:1000:create_run_end_to_end`: 3,049s versus 2s. As três chamadas evidence/facts também excederam 1s. O runner avalia gates após completar cada célula; portanto preservou o pipeline completo da cadeia e interrompeu crescimento ao fechar essa célula. Isso não é cancelamento imediato da primeira operação lenta. Semântica não filtrada, replay e contagens passaram nos três cenários; a afirmação de desempenho continua reprovada.

Retidos uniforme/skew/cadeia: 4.800.209 / 4.805.998 / 9.907.644 bytes. Cadeia source 3.044.219 bytes, armazenamento da coluna 1.920.832 bytes, 1000 chegadas, 1200 revisões/snapshots, 8400 observações, 1342 entregas e 142 replays exatos; TTL uma hora preservado. DB acumulado final 129.334.631 bytes, RSS Node 157.196.288, RAM livre 39.778.488.320. Recursos permaneceram dentro dos limites propostos.

Total medido 124,871s. Host compartilhado, carga final 24,51 / 24,30 / 28,46 em 64 CPUs lógicas, ordem fixa e aquecimento não controlado. Flush síncrono acumulado reportado 38,193ms integra durações externas; não inferir p95, SLA ou causalidade exclusiva da 0252. Captura completa e finalização crescem nesta amostra; não isolam custo exclusivo de hash, JSON ou engine. Nenhuma alteração de schema/motor/policy/TTL foi feita para caber.

Fontes pré/pós iguais. Container `9a3f821b74046dc49329aa53e909e66d3009844d93d14a464ebfb775e0272e00` e volume próprios removidos pelo harness, ausência confirmada em `progressive-0252-cleanup-02.json`. Dados completos em `progressive-0252-2026-10-03T02-32-21-997Z-414666.json`; logs preservam exit1. Freeze500 permanece histórico, com hash do runner anterior à aceitação exclusiva de1000; nenhum artefato histórico foi reescrito. Próxima decisão depende de root/revisão, não autoriza repetir nem ampliar escala.

### D6 preparado — diagnóstico cadeia1000 pós0252, ainda sem execução

Seleção dedicada validada: `T07_POST0252_DIAGNOSTIC=1` exige `T07_PERFORMANCE_PILOT=1` e `T07_PROGRESSIVE_STAGES=1000`; seleciona apenas `long_chain`. Comando aguardando liberação MEDIDOS: `T07_POST0252_DIAGNOSTIC=1 T07_PERFORMANCE_PILOT=1 T07_PROGRESSIVE_STAGES=1000 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose`.

Mesmo ingresso oficial e wrappers pós0252, 120s ingresso / 480s total / 10s statement e 15s helper reais, sem alteração manual de estatísticas ou TTL. Reutiliza auto_explain da imagem existente, LOAD por sessão e log_min_duration SET LOCAL100ms em transações medidas (create, evidence/facts, replay); analyze/buffers ligados, timing por nó desligado. Query Text somente SHA256, expressões e parâmetros removidos pelo sanitizador estrutural. PID, settings e stats antes/depois preservados; unavailable registra diagnóstico sem instalação. Nenhum EXPLAIN adicional planejado: planos nested incluem statement real em execução, evitando repetir agregado apenas por ritual.

Tamanhos serializados e contagens separadas para source_document, seus events/arrivals, observations, lineage e attributions, sem payload. Filhos source sobrepõem documento pai; não somar como armazenamento exclusivo. Nested timings também se sobrepõem: classificação textual/hash não prova custo exclusivo de canonicalização/hash. Operações abaixo100ms podem não produzir plano. Mesmo gate temporal permanece ao fim da célula, podendo produzir exit1 diagnóstico; não se busca verde nem nova amostra SLA. O coletor e as consultas stats adicionam overhead reportado: comparação direta com piloto1000 não é causal. Históricos500/1000 e exit1 preservados.

### D6 executado — planos e componentes pós0252 (2026-10-03 UTC)

Uma cadeia1000 em banco novo, sem checkpoint/ANALYZE manual. INSTALL/UPDATE passou; invariant **exit1 pelo gate temporal**, sem timeout SQL/helper, semântica passou. Medição80,033s, ingresso69,713s. Fontes medidas antes/depois idênticas. Os planos mostram o caminho pós0252 efetivo, mas a rodada tem estado de cache/stats distinto da matriz1000 e instrumentação adicional: não comparar diferenças em ms como efeito causal.

| operação | SQL medido ms | completo instrumentado ms |
| --- | ---: | ---: |
| capture_inputs | 1646,63 | create2870,59 inclui também finalize |
| finalize/create | 1064,40 | — |
| evidence primeira | 751,23 | 1206,04 |
| evidence cursor | 866,25 | 1479,74 |
| episode facts | 1433,67 | 2090,66 |
| finalize/replay | 1112,08 | replay1508,30 |

20 planos auto_explain nested >=100ms foram capturados, timing por nó off. Source interno226,915ms; observações539,153ms; insert do factset188,605ms; captura externa1644,836ms. Estes tempos são inclusivos e não podem ser somados como exclusivos. Dois outros statements de captura111,836/176,472ms permanecem classificados somente por hash; não rebatizados como hash/canonicalização sem prova. Chamadas Result externas de leitura aparecem entre175,783 e304,275ms; não demonstram sozinhas custo exclusivo do SHA.

Finalize, evidence e facts contêm Recursive Union e scans repetidos: alias `o_1` em CTE Scan tem499 linhas retornadas e501 removidas por filtro,500 loops (aproximadamente500 mil posições examinadas); aliases `f` e `a_3` têm1000 linhas×243 loops cada; `s_3` tem243×243. Isso prova revisita estrutural no caminho repetido em create/replay/paginação; timing off não localiza fração exclusiva da latência. Cardinalidade estimada nesses scans é1, muito abaixo das linhas efetivas, sem inferir causa única ou recomendar ANALYZE por request. O plano de observações D5/0251 não exibe a antiga expansão metadata×todos eventos: Hash Join retorna8400 linhas uma vez, metadata usa probes; subplan de cobertura faz8400 chamadas pequenas. O plano externo capture registra735 blocos temporários escritos, sem atribuição exclusiva a JSON/hash.

| componente serializado | bytes | itens |
| --- | ---: | ---: |
| documento completo | 9906292 | — |
| observations | 5406000 | 8400 |
| source_document | 3042867 | — |
| source_arrivals (incluído no source) | 1944901 | 1200 |
| source_events (incluído no source) | 1097726 | 1200 |
| lineage | 660000 | 1200 |
| attributions | 480000 | 1200 |

Observations ocupa aproximadamente55% e source31% do documento textual; coluna armazenada1.918.770 bytes. Dimensão textual não equivale a memória/TOAST ou capacidade máxima. DB final91.225.447 bytes, RSS103.051.264, RAM livre39.735.541.760, carga26,18/22,44/24,91 em64 CPUs lógicas. Flush acumulado208,513ms e parsing38,440ms estão nas durações instrumentadas. TTL uma hora,1000 chegadas/1200 snapshots/1342 entregas preservados.

**Conclusão limitada:** D6 sustenta investigar B (projeção por run+query+config+engine) para evitar replaywalk/joins repetidos nas páginas, enquanto C (storage por componentes) trata um problema independente e real de volume documental, dominado por observations/source. D6 não prova que B sozinho cumpra metas ou resolva captura, nem que C elimine o custo do replay. Não escolher vencedor por soma de nested ou extrapolação1000→250k; hash/canonicalização exclusivos ainda não isolados. Nenhuma otimização aplicada nesta rodada.

Não houve EXPLAIN extra/reexecução, payload ou bindings persistidos. Planos e traces estão em `d6-2026-10-03T02-46-08-314Z-595880.json`; `d6-plan-summary.json` apenas deriva estruturas sanitizadas. Gate continua avaliado ao fim da célula, e exit1 foi preservado. Container e volume próprios ausentes comprovados em `d6-cleanup-01.json`; nenhum recurso residual desta rodada.

### D7 preparação test-only — sucessor por entry_group

Helper novo `tests/fixtures/agrelli-journey-walk-experiment.ts`, unit adjacente9/9. Âncora SHA256 do arquivo episodes-query inteiro e substituição única do bloco walk em SQL completo episodes/finalize/evidence/facts; reversão da substituição é byte-idêntica ao original. Nenhum consumer/engine/migration/DTO alterado. Preparação ainda sem PostgreSQL, aguardando root após lote T11A. Parecer solicitado ao executor T05 storage; nenhuma resposta presumida.

Candidato: timeline com evento entry (kind1) e consulta no deadline (kind0) por grupo. Varredura reversa por instante DESC, kind DESC mantém entry visível antes de consulta no mesmo instante, equivalente à consulta antes da entry em ordem ascendente. `min(entry_ordinal)` com `ROWS UNBOUNDED PRECEDING` calcula sucessor >=deadline sem epsilon ou truncamento. Janela positiva é contrato existente; impede autoelo. O prefixo inteiro continua formando grupos antes da coorte. Recursão segue vínculo ordinal materializado; memberships/outros joins não foram alterados. **Gate aberto:** join recursivo de links ainda pode produzir scans repetidos; remover LATERAL textual não prova melhora.

Pure model em bigint preserva microsegundos e cobre deadline exato, simultâneas, partições independentes, late entry alterando sufixo, ausência de sucessor, janela maior que história e vazio. Isso não é equivalência SQL: simultâneas no banco devem preservar cardinalidade/anchor null/clock_tie, além dos timestamps.

Prova PG proposta (invariant D7 ainda a preparar antes de execução): mesma fonte retida oficial e mesmos bindings/knowledge/config, original e candidato em savepoints rollback no mesmo snapshot. Igualdade JSONB completa e digest dos intermediários entry_groups/ordered/walk/selected/memberships/quality via `walkIntermediateProbe`, sem DISTINCT para esconder multiplicidade. Comparar também projeções completas aggregate/finalize, evidence primeira e cursor, episodefacts; assert igualdade de conteúdo, ordenação, contagens/digests e cursor lógico, mantendo IDs/horários fixos. Não aceitar apenas totais iguais. Edges SQL pequenos: microsegundos ±1us em deadline, entradas simultâneas, múltiplaspartições/chaves, late insertion anterior à âncora propagando até convergência, nenhum sucessor, janela maiorhistória e vazio; retenção e filtros não modificados.

Plano estimado sanitizado antes de candidato; uma execução pequena com ANALYZE para examinar sucessores. Depois, somente se semântica/gate de plano aprovados e root liberar, cadeia1000 existente como alvo bounded, sem repetir original timeout e sem crescimento. Deve desaparecer o scan filtrado de ordered por âncora; se link CTE volta a ser varrido a cada recursão, registrar falha de mecanismo e não prometer solução. HashJoin/reuso só serão aceitos pelo plano real, não inferidos do SQL. Preservar 10s/15s,120s ingresso/480s total, sem statsmanual. O experimento isola walk: não promete resolver captura, joins de memberships/outcomes nem volumeJSON.

### D7 invariant comparativo preparado — sem execução PG

Consultoria T05 recebida: sweep coerente para janela positiva, deadline igual incluído, prefixo preservado; não é aceite independente. Risco de scans/hash rebuilds da CTE materializada permanece gate obrigatório.

Novo `tests/invariants/agrelli-journey-walk-experiment.test.ts` opt-in `T07_WALK_EXPERIMENT=1`. Comando preparado: `T07_WALK_EXPERIMENT=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-walk-experiment.test.ts --reporter=verbose`. Não executado nesta preparação. Usa48 chegadas cadeia com ingresso oficial, revisões e replays; sem1000 nesta primeira prova. Configuração/retido originais e wrappers reais; interceptor test-only compara SQL original/candidato antes de retornar a consulta candidata. Não substitui função de produção nem grava fatos retidos fabricados.

Compara JSONB completo+SHA dos intermediários, projeção aggregate e resultados completos evidence/facts com bindings iguais, incluindo consultas geradas pelos cursores reais. O create usa finalize real após igualdade da projeção, e replay deve igualar resultado integral. Sete edges adicionais usam source DTO em memória substituído somente na CTE read-only, nunca no armazenamento: microsegundos, empate cardinality>1, duaspartições, lateprefix, semsucessor, janela maiorhistória e vazio. Todos repetem pares dos intermediários/aggregate/evidence/facts capturados; assertions contra walk vazio indevido, tie e duaspartições evitam igualdade vazia. Não é prova de ingresso desses edges transformados; o ingresso oficial foi validado na fixture base.

Plano original estimado e exatamente um candidato ANALYZE do aggregate puro (sem finalize side effect), com 10s statement e sanitização allowlist sem expressões/parâmetros. Gate exige Recursive Union único e rejeita CTE Scan successor_links com loops>1 ou hash sobre essa CTE reconstruído por iteração. Inclui timeline/sort no plano completo; hash apenas do worktable não é tratado como reconstrução de links. Falha de gate preserva planos, igualdade e exit1. Plano de48 não prova escala; eventual1000 depende novo despacho.

10s statement/15s helper real,120s ingresso,480s teste; comparações dentro da transação aumentam overhead e não são benchmark. Resultado sanitizado grava hashes antes/depois, carga, métricas e planos em artifacts/t07/d7-*.json. Histórico do primeiro freeze preparação permanece inalterado. ESLint focal passou; PG e equivalência SQL continuam não verificados até liberação root.

### D7 correções da revisão — recheck preparado, sem PG

Três P2 tratados: (1) gate puro `walkPlanGate` rejeita Materialize com loops>1 contendo successor_links mesmo que o CTE Scan filho tenha loops1; contraprovas negativas Materialize40×1000, Hash reconstruído e scan repetido, e positivas hash único/hash só worktable. (2) lateprefix usa horas reais: antes0/18/36/54/72h gera âncoras0/36/72; inserção−12h gera−12/18/54. Coorte24..96h exclui âncoras prefixais necessárias: seleção correta54, versus36/72 quando a fonte é ilicitamente recortada. Modelo puro e assertions SQL exigem esses resultados, além igualdade original/candidato. (3) adicionada comparação integral de JOURNEY_EPISODES_SQL e retorno finalize, além intermediários/aggregate.

Finalize completo é verificado no mesmo run_id: SQL original cria o resultado e candidato recomputa o agregado/digest, que a função real exige idêntico antes de devolver o resultado completo armazenado. Isso compara retorno integral sem mascarar timestamps com normalização, mas **não** são duas criações independentes com clock congelado. Igualdade da projeção é verificada separadamente antes desse caminho idempotente.

Wrappers percorrem evidence e facts atécursor terminal, validando matched_total, completude e ausência de IDs duplicados; os pares de SQL de cada página são comparados. Nas bordas, percorrem SQL de paginação completo por lastKey; cada episode_id de facts vem da evidência da própria borda, com existência, integridade e factsnão vazios exigidos para episódios existentes. Fonte vazia deve produzir zeroepisódios. Retorno finalize modificado não é chamado nas bordas read-only (policy e fonte variantes não pertencem ao run real); a prova finalize integral é da fixture oficial base. Unit11/11, lint focal e whitespace aprovados. NenhumPG; freezes anteriores preservados.

Alternativa C futura, consultoria T05/root:32MiB é gate conservador do piloto, não limite PostgreSQL. Envelope atual lê/hash O(N) antes de dedupe. SnapshotsFP são revisionados, mas events enriquecidos/catalog podem mudar e não têm pinning até expiração do factset; manifesto de IDs vivos sozinho não garante replay. Alternativa ainda não implementada: componentes minimizados retidos por revisão+manifesto, readersv1 preservados e sem reagregar JSON completo. Manifesto continua O(N); dedupe de blob não prova captura incremental. D7 trata somente walk e não elimina custo de captura.

### D7 executado — equivalência passou, mecanismo de plano rejeitado

Comando autorizado executado uma vez,48 chegadas e edges, sobre baseline0253 `b0efb217210785342e7c891a8e4ea84d74790c641ca013b3e25c0726eba3c99d` (delta ambiental T11A, revisão independente dessa migration ainda pendente no despacho). INSTALL/UPDATE passou. Invariant terminou **exit1**,28,12s de teste, exatamente no gate estrutural; nenhum1000 ou crescimento.

240 pares JSONB completos/SHA iguais registrados:2 intermediários,2 episodes completos,2 aggregate,2 finalize completos,24 páginas evidence,18 páginas facts e190 pares das bordas. Checks de prefixo/coorte antes/depoislate−12, empate, duaspartições, vazio, factsnão vazios onde pertinente, paginação terminal/totais/semduplicatas passaram antes do gate. Limite metodológico do retorno finalize idempotente descrito acima permanece.

Plano candidato real: Recursive Union único, porém **CTE Scan successor_links48 linhas×1152 loops** dentro da recursão. O sweep pré-calculou sucessores, mas os dois joins materializados voltaram a varrer links repetidamente. Este candidato falhou o mecanismo de otimização exigido; a igualdade funcional não o promove nem justifica medir1000. Plano original estimado e candidato ANALYZE sanitizados estão no artefato, sem parâmetros/expressões. Não inferir distribuição de tempo por nó com timing off. Nenhum ajuste de gate/engine/schema/TTL/estatística foi feito.

Dados `d7-2026-10-03T03-23-14-738Z.json`; log `d7-harness-01.log` preserva exit1. Fontes medidas antes/depois idênticas. Container `426302316ce9c44d4daf808b6b47142083c691a46e710adcd8e9fed9be7aec10` e volume próprios ausentes conforme `d7-cleanup-01.json`. Slot liberado após freeze. Próximo desenho exige despacho; não houve rerun para buscar verde.

### D8 preparado — passagem única em arrays estreitos, sem execução PG

Arquivos novos: `tests/fixtures/agrelli-journey-array-walk-experiment.ts`, teste puro adjacente e `tests/invariants/agrelli-journey-array-walk-experiment.test.ts`. D7 e sua reprovação permanecem intactos. Comando somente após revisão/root: `T07_ARRAY_WALK_EXPERIMENT=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-array-walk-experiment.test.ts --reporter=verbose`. Nenhuma execução D8 realizada.

A substituição continua única, ancorada no SHA do episodes-query e no bloco original; quatro consumers revertem byte a byte. Candidato agrupa arrays ordinal/timestamptz/anchor_id/cardinality por partition_key, todos ORDER BY ordinal. Função PL/pgSQL built-in percorre índices1..N uma vez, emite primeira entrada e ocorrências>=deadline da última âncora, usando exatamente `p_window_ms::text||' milliseconds'`. Não usa recursão, successor lookup, JSONfacts ou lineage. O walk externo projeta exatamente as seis colunas originais e anexa partition_key.

Função pura retorna K linhas+uma linha diagnóstica terminal contendo visited=N/emitted=K; walk filtra diagnostic. Esse canal test-only permite provar contadores da própria passagem sem GUC, tabela, NOTICE ou payload persistido. Arrays e SRF consomem memória O(N)/O(K); SRF pode materializar. As visitas não provam custo constante de toda operação ou ausência de spill; plano completo inclui agregação, sort e FunctionScan.

Setup exclusivamente no banco descartável: schema `d8_walk_harness` ownerpostgres, função `walk_arrays` SECURITY INVOKER IMMUTABLE com search_path=pg_catalog, SQLSHA literal pinado. PUBLIC perde acesso ao schema/função; agrelli_worker recebe somente USAGE/EXECUTE nessa função de teste, nenhum privilégio novo de produção. Invariant verifica owner/volatility/securitydefiner/prosrc idêntico à definição fixada. Função não vira migration/extensão e nenhuma função existente é substituída. Remoção é pelo teardown oficial do container/volume, com inspeção individual apósrun.

Provas D7 preservadas por implementação test-only separada, sem importar invariant que registra testes: retorno completo episodes/finalize (limite idempotente mantido), intermediários/aggregate/evidence/facts/cursor atécursor terminal, contagens/semduplicatas, bordas µs/tie/duaspartições/lateprefixverdadeiro/nenhumsucessor/janelamaiorhistória/vazio. Negativos SQL adicionais: arrays desalinhados, janela0/negativa; vazio retorna só diagnóstico0/0. Guard também valida arrays1D lowerbound1, ordinais consecutivos, timestamps não nulos e estritamente crescentes, cardinalidadepositiva.

Dois tamanhos oficiais24→48, ambos cadeia, antes de qualquer1000. Cada um tem igualdade completa no create e prova contadores: inputN=visited, calls=partições, emitted=K. Plano real de aggregate para cada tamanho deve ter FunctionScan walk_arrays uma vez por partição, sem RecursiveUnion e sem Materialize/Hash repetindo a função. Contador visits48 deve ser2×visits24. Esses são contadores de trabalho, não SLA. SQL10s/helper15s, ingresso120s porfixture/480steste mantidos; nenhum statsmanual.

Preparação passou4unit e lint focal antes da pausa de coordenação; PG continua pendente de revisão limpa/liberação. Consulta T05 requisitada para detalhes finais; retorno não presumido. Root corrigiu coordenação após guard T13 detectar escrita D8 durante harness não relacionado: nenhumrollback de arquivos; T13 foi reexecutado peloowner. Regra vigente: durante QUALQUER harnessPG, toda `tests/invariants`, baseline, scripts/test-db.sh e vitest.db.config.ts ficam congelados, inclusive arquivos de outros owners. Não há testeCPU pesado ou PG nesta conclusão de packet.

### D8 recheck de instrumentação — ainda sem PG

P2 de observabilidade tratado. Allowlist do plano mantém Execution/Planning Time, Startup/Total Cost, tempos por nó, Sort Method/Space Used/Type, memória, batches/buckets, disco, buffers e I/O temporário, sem SQL/expressões/bindings. Cada um dos dois EXPLAIN ANALYZE captura duração externa separada; **timing ON** somente nesses planos diagnósticos para observar produtores/função/retained, com overhead declarado. Tempos/custos de nós são inclusivos e aninhados: não somar componentes como exclusivos, nem impor razão temporal rígida24→48. Planos anteriores timingoff permanecem históricos.

Gate cobre produtor CTE walk_arrays e construção ordered (CTE ou WindowAgg inlined), exigindo loops1 e registrando linhas×loops. Rejeita scans/reconstrução por repetição nos produtores e Materialize/Hash que os contenham, além da FunctionScan uma vez porpartição e ausência de RecursiveUnion. Resumo separa produtoresarrays/ordered, função e retained_inputs com custos/tempos inclusivos e spill; outras etapas permanecem visíveis no plano completo. Contadores da própria função continuam visitsN/callsP/emittedK. Unit negativo prova produtorrepetido, WindowAggrepetido, Materialize deconstrução e função, além positivo.

Readback de acesso agora exige ownerpostgres do schema/função, search_path exato pg_catalog e SECURITYINVOKER/IMMUTABLE; aclexplode deve mostrar zeroentradas PUBLIC. Roles existentes anon/authenticated/service_role não podem USAGE/EXECUTE, worker pode ambos mas nenhum desses recebe CREATE no schema. Roles ausentes são registradas, worker é obrigatório. Nenhumgrant deprodução. Revisão apontou arraydecomposto no PLpgSQL PG15, sem findingO(N²) por text[]; nenhumworkaround foi introduzido. MemóriaO(N)/materializaçãoSRF continuam limitações.

Checks atuais4unit (assertions ampliadas) e lint focal aprovados; nenhumPG. Novo freeze de recheck preserva o freeze anterior.

### D8 cadeia1000 — variante progressiva preparada, sem execução

Após aceite independente da prova24→48 (244 pares iguais, INSTALL/UPDATE e contadores corretos), o walk pequeno está validado como candidato test-only; não é aceite de toda query: downstream ainda há scans de selected12×24→24×48. Sem adoção em lib/migration.

Reutiliza `tests/invariants/agrelli-journey-performance.test.ts`, sem copiar harness. Comando aguardando revisão/root/slotCPU+PG: `T07_ARRAY_WALK_PERFORMANCE=1 T07_PERFORMANCE_PILOT=1 T07_PROGRESSIVE_STAGES=1000 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose`. Flag requer exatamente1000, seleciona somentecadeia e proíbe D6 simultâneo. Captura/ingresso/source/retained/policy/TTL são originais. Somente SQLfinalize/evidence/facts passa pela substituição única D8, fail-closed se âncora não existir, com contagem explícita de substituições.

Setup do schema/função ACLtest-only já aprovado, com readback de owner/security/searchpath/prosrcSHA/PUBLIC/roles. Snapshots das funções agrelli_journey antes/depois (definiçãoSHA,bodySHA,owner,ACL/config) devem ser idênticos; mesmo parafunçãoD8. Baseline e fontes executadas entram nos hashes pré/pós. Artefato prefixo `d8-performance` declara candidato test-only e versõesdeprodução intencionalmente inalteradas, registra digests de fatos/resultado e versões efetivas sem alegar execução do engine original.

Latência primária executa apenas candidato: nenhuma comparação original/candidato, auto_explain, EXPLAIN ou contador de trabalho dentro dessas medições. TransformaçãoSQL está na duração externa do wrapper, não na duraçãoSQL iniciada depois; flush instrumentado permanece discriminado. Modelo referência nãofiltrado, replay, primeiraevidência/cursor e facts são os checks originais do piloto. Não é repetição da prova completa de paginaçãoD8pequena nem p95.

Mesmos guards10sSQL/15shelper,120singresso/480stotal, cutoff360s para iniciar célula; criação2s e páginas/facts1s. Nesta variante todos gates de stages são reportados no fim da única célula, inclusive múltiplas reprovações; falha operacional interrompe imediatamente. Documento32MiB, DB512MiB, RSS1GiB e RAMlivre mínima1GiB mantidos. Nenhum1000 adicional após a célula nem250k.

Planos/contadores downstream disponíveis no D6/D8pequeno são históricos e justificam medir caminho completo; não os rotular como plano1000 atual. Diagnóstico adicional, se necessário, será fase separada autorizada, sem misturar custoEXPLAIN à latência primária. Lint focal passou; nenhumPG realizado. Congelar toda árvore de invariants/baseline/harness/config antesliberação de medição, inclusive C1 de outro owner.

### D8 cadeia1000 encerrado; D9 associação preparado sem PG

Readback do artefato independente `d8-performance-2026-10-03T04-00-56-674Z-1595192.json`: semântica243episódios/0reach, replay/evidence/facts e recursos passaram; create2386,62ms,evidence1037,54ms,cursor1071,80ms,facts1252,04ms reprovaram os gates, replay1141,26ms. Documento retido9.906.285 bytes. Fontes pré/pós estáveis; revisão/root reportaram cleanup. D8 é experimento correto insuficiente, sem promoção/escala.

D9 autorizado somente preparação: novos `tests/fixtures/agrelli-journey-membership-experiment.ts`, unitadjacente e `tests/invariants/agrelli-journey-membership-experiment.test.ts`. Comando preparado, não executado: `T07_MEMBERSHIP_EXPERIMENT=1 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-membership-experiment.test.ts --reporter=verbose`. Aguarda baseline0254 e C1 congelados, revisão limpa e liberação root.

Comparação original **D8-only** versus D8+streamD9: D8 é fator explícito idêntico nos dois lados, com função fixa/ACL test-only aceita. Âncoras SHA do episodes-query e outcomes-query; substituição única de memberships e outcome_episodes, além aplicação D8 comum. Nenhum filtro, quality, regra de target, engineversion, TTL, migration ou DTO alterado.

Stream materializado une K marcadoresselected e N fatos com partição e occurred_at<=as_of. Marcador kind0 precede fato kind1 no mesmo instante; contagemcumulativa define grupo e first_value carrega campos da âncora respeitandoNULL. assignedfacts retém só `[start,deadline)`; gaps ficam fora, empates mantêmanchorNULL e clock_tie, fatos inelegíveis não são descartados. Essa associação compartilhada produz memberships e fatoâncora de outcome_episodes sem selected×facts. Prefixo ainda formawalk antescoorte. Stream usa campos necessários/lineage existentes, sem dedupe semântico ou produto cartesiano; sort/materialização podem consumir memória e spill, explicitamente observados.

Invariant24→48 mantém provas completasD8 e acrescenta igualdade multiconjuntos de outcome_episodes, target_candidates/filtered_target_candidates/outcomes e quality. Cases microsegundos/gaps, tiesNULL, partições, latebefore/after comcontraprovarecorte, future/unknown/ineligible, targetfilters pass/reject, semsucessor/janelamaiorhistória/vazio. Gap deve excluirfato fora janela; ineligible devecontinuarpresente/false; futuro e relógionulo devemficarfora memberships mas manterquality. Targetfixture altera apenas sourceDTO read-only paraintroduziralvo999µs dentrojanela1ms, predicateiphonepassa/desktopprefiltra; exigir candidatos>0 e filteredpass>0/reject0 evita igualdadevazia. NenhumDTO é gravado como retained.

Gate real exige produtorstream único com rows=N+K/loops1, produtorassociatedfacts único e produtoresmemberships/outcomeepisodes observáveis, sem scans repetidos de selected/facts/associatedfacts nesses doisconsumidores nem repetição dos sorts/window/materialize/construção. Preserva gateD8 de função/arrays. Registra custos inclusivos, tempos, rows×loops, memória/spill viainstrumentaçãoD8; não somar nested nem impor razãoSLA24→48. Outros custos correlacionados de quality/target/filtros permanecem fora da alteração; D9 não promete resolvercapturaJSON.

3unit e lint focal aprovados; fontes D7/D8 históricas intactas. NenhumPG D9 nem1000 executado. Freeze de preparação entregue para revisão.

### D9 recheck — subárvore do stream e orçamento de leitura

Parecer final da preparação identificou apenas P2 do gate: raizstreamN+K não impedia um scanfacts repetido nos filhos. Corrigido traversal recursivo completo do produtor association_stream, incluindo CTE Scan facts/selected, Materialize/Hash e construção/sorts/windows. Unit reproduz rootN+K com factsloops12 e exige reprovação; também Materialize/Hash repetidos.

Orçamento de folhas mede rows×loops emitidos e (rows+RowsRemovedFilter)×loops examinados. Fatos filtrados por ocorrência desconhecida/futura/partiçãonula tornam facts_total maior que stream_n; contador separado evita chamar descarte legítimo de expansão. Selected exige leituraK. Várias folhas disjuntas podem somar o orçamento (contraprova12+12=24), sem exigir alias ou multiplicidade única arbitrária; pais/filhos inclusivos não são somados. Gate permanece estrutural, sem razão de latência.

4unit/lint aprovados. Limite explícito: EXPLAIN planejado somente para aggregate24→48; igualdade completa cobre outras superfícies, mas seus planos/latências não ficam provados por esses EXPLAIN. NenhumPG e nenhum1000 nesta preparação. Freeze novo preserva anteriores; recheck independente antes de rootliberar execução.

### D9 pequeno aceito; D8+D9 cadeia1000 preparado sem PG

Readback `d9-2026-10-03T04-31-17-629Z.json`, SHA `d63933484a4df188272f650c816e6318d2cd7ccf71644c1f74dddfad73a2e26e`:443 pares iguais, fontesestáveis e gateaggregate24→48 aprovado; stream36→72loops1. Isso não elimina scans correlacionados downstream de facts/memberships288→1152, nem prova latência1000.

Modo separado no runner existente: `T07_MEMBERSHIP_PERFORMANCE=1 T07_PERFORMANCE_PILOT=1 T07_PROGRESSIVE_STAGES=1000 TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-performance.test.ts --reporter=verbose`. Apenas cadeia1000 candidataD8+D9, rejeita D8-only/D6 simultâneos e estágios diferentes. Flag inválida falha. Sem C1 ou outro otimizador. Reutiliza setup/ACL/snapshotsfunçãoD8, ingresso/capturaoriginais, digests, oracle/replay/evidence/cursor/facts e todos gates de recursos/tempos. Todas reprovações porstage são reportadas após célula; guards10sSQL/15shelper e120singresso/480stotal preservados.

Primarylatency executa sócandidata, semoriginalcomparativo, EXPLAIN, auto_explain ou contadores adicionais. Fonte e outcomes ancorados, substituição única D8+D9 apenasnas consultas jáprevistas; versõesretidas permanecem intencionalmenteinalteradas, artefato `d9-performance` rotulado test-only/nãoprodução. Não háadoção em engine/migration,1000 extra ou250k. Scansresiduais históricos continuam riscoaberto, não presumir resolvidos pelaassociação.

Correção do boundary no-env: root identificou que TEST_LOAD_LOCAL_ENV=false sozinho não impedia Vite loadEnv. Provas funcionais históricas preservadas, mas seu boundary no-env não é comprovado por essa variável; não se afirma exposição de valores. Nenhum.env foi lido para investigação. Nesta preparação conferidos configs: vitest.config envDir=false quando flagfalse e vitest.db.config envDir=false fixo. Testespuros atuais executados após essa correção,5/5 e lint focal aprovado. NenhumPG desta variante; aguardareview+root/slot e congelamento de todaárvoreguard.
