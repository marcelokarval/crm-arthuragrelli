# T03 — formação de episódios

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Semântica e deltas de composição coexistem; conferir âncora sem abrir otimização. Contratos delimitados: [J011](tasks/TASK-J011.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Data: 2026-10-02. Estado: implementado e verificado no harness descartável; congelado para revisão independente e aceite root. Não representa ativação, prova de produção, API, resultado T04 ou retenção operacional de runs.

## Fronteira implementada

- [episodes.ts](../../../lib/agrelli/journey/analytics/episodes.ts): adapter interno que valida configuração confiável versus query, rejeita gaps conhecidos e valida saída. Configuração exige tenant/conexão/funil, versão, origem analítica explícita, política, páginas e intervalos conhecidos de supressão/expurgo/integridade. Não há data, janela ou política comercial default. A resolução/autorização efetiva é responsabilidade da integração T06; nenhum DTO de cliente pode fornecer certificado ou fatos.
- [episodes-query.ts](../../../lib/agrelli/journey/analytics/episodes-query.ts): uma instrução PostgreSQL com fonte privada T02 materializada, validação de linhagem por join, redução de revisões, formação recursiva e associações. Worker utiliza somente EXECUTE da fonte existente. Nenhuma tabela, migration, função instalada, grant ou materialização nova.
- [episodes.test.ts](../../../lib/agrelli/journey/analytics/episodes.test.ts) e [invariantes](../../../tests/invariants/agrelli-journey-episodes.test.ts): fixtures exclusivamente sintéticas.

A fonte inteira permanece no PostgreSQL. O Node recebe a projeção interna selecionada e o manifesto, sem transportar o prefixo completo para então devolvê-lo ao banco. A fonte T02 ainda constrói JSON internamente e o replay recursivo tem custo dependente da partição. T07 deve medir memória, planejamento, cardinalidade, serialização e custo para 250k+ fatos; nenhuma alegação de performance ou escala é feita aqui.

## Semântica

Partição: organização + conexão + namespace `agrelli.fingerprint.360.reference.v1` + versão histórica da chave + referência técnica + versão do funil. A versão vem da linhagem preservada de page_source da publicação. Versões/referências conflitantes são qualidade; não se consulta identidade humana nem se fabrica visitor_identity_id.

A origem analítica é configuração versionada do servidor. A leitura T02 não recebe lower bound nem paginação; o replay usa todos os fatos retidos conhecidos desde a origem configurada. Não transforma o mínimo restante em prova de história preservada. Gap conhecido que intercepta origem–conhecimento rejeita leitura. Integridade inválida também rejeita leitura; as relações derivadas ficam vazias e o adapter retorna erro sanitizado, nunca um sucesso com zero.

Supersessão é maior ordinal de snapshot por arrival_id/event_id entre os contextos conhecidos. Snapshot posterior sem contexto daquela chegada não significa exclusão. No snapshot selecionado, context_digest divergente na mesma linhagem permanece ambíguo; não se volta à revisão antiga boa. Múltiplas testemunhas concordantes são preservadas. As escolhas por min só projetam valores concordantes ou valores explicitamente inelegíveis; página conflitante é transportada com IDs null, sem construir página híbrida.

Entradas são agrupadas pelo instante exato antes do replay. Primeira entrada ancora; reentradas não renovam prazo. Grupo empatado de chegadas distintas ocupa janela ambígua, com anchor/episode_id null e clock_tie, sem escolher UUID. Como o instante é conhecido, a próxima entrada em ou após esse deadline pode abrir episódio. Domínios de relógio incompatíveis na mesma partição impedem formação nessa partição; não se criam partições artificiais por domínio.

Somente depois da formação se aplica `[from,to)` às âncoras. Associações usam `[anchor,deadline)` até o corte de conhecimento, incluindo o próprio fato âncora, retornos, repetições e alvos posteriores a `to`. T04 deverá exigir alvo estritamente posterior à âncora, qualificar relógio/observabilidade e produzir reach/outcome. T03 não afirma conversão ou negativo observado.

PostgreSQL opera timestamptz exato; o adapter usa BigInt via time.ts para conferir bordas. Deadline acrescenta window_ms exato. JSON temporal é UTC de seis casas, sem Date.parse para semântica. Ordenações por IDs estabilizam transporte/digest; não fornecem causalidade.

`as_known` lê o corte informado. `corrected` exige novo corte/conjunto no consumidor e não altera run anterior. T03 fornece manifesto, não armazena fact-set/run: digest sozinho não promete reprodução histórica.

## Interface para T04/T05

`JOURNEY_EPISODES_CTES` exporta relações na mesma instrução: source, events, raw, canonical_source, integrity, current_rows, normalized, facts, walk, selected, memberships e quality. Parâmetros documentados no arquivo são tenant, conexão, conhecimento, origem, from/to, janela, páginas de entrada, base temporal e funil.

- `current_rows`: testemunhas exatas após supersessão, antes de colapsar chegada.
- `facts`: uma chegada distinta, página, relógio, identidade/partição, elegibilidade e referências.
- `walk`: janelas formadas sobre prefixo completo; `selected`: janelas com âncora no recorte.
- `memberships`: associações com janela, arrival_id, instante, página, relógio e qualidade. `lineage` preserva tuplas event_id/snapshot_id/context_revision_id/context_digest/source_record_id/page_source_id; os arrays auxiliares **não** autorizam produto cartesiano de testemunhas. T05 usa essas tuplas para same_arrival_snapshot.
- `integrity.ok` precisa ser propagado como erro pelo consumidor. Mesmo com esse gate, validar configuração/autorização do adapter continua obrigatório.

`readJourneyEpisodes` é adapter interno, não endpoint: entrega windows, memberships, quality e provenance. IDs estáveis de episódios vêm da partição/âncora/versão, nunca da posição no relatório. Janelas ambíguas não são episódios. T04/T05 devem compor sobre CTEs para agregar antes de transportar; não enviar essa projeção integral a browser/LLM. Paginação posterior exige run factual preservado, não LIMIT aplicado ao prefixo.

Filtros entry/target/episode_any da query são validados estruturalmente, mas não alteram a formação T03. T05 os aplicará aos contextos selecionados; filtro de alvo não apaga entrada do denominador.

## Qualidade e proveniência

Escopo explícito `analytic_prefix_and_undated`: todas as chegadas distintas da fonte lida com ocorrência >= origem configurada, mais chegadas sem relógio cuja posição temporal é indeterminável. Não é qualidade limitada às âncoras `[from,to)`, nem somente ao horizonte dos episódios selecionados. Ocorrência posterior ao corte conhecido é incompatível e aparece na qualidade, sem associação/âncora. Recepção não substitui ocorrência ausente.

`examined` conta essas chegadas; `excluded_distinct` conta chegadas com ao menos um motivo após normalização/ambiguidade; `eligible=examined-excluded_distinct`. Motivos podem se sobrepor. Eventos distintos, chegadas distintas da fonte inteira e chegadas do prefixo são contagens separadas. Qualidade em T03 é inelegibilidade para formação/associação confiável, não taxa de alcance.

Proveniência contém escopo, origem configurada, versão/digest da configuração, corte/modo de conhecimento, versão da query, digest da fonte canonicalizada e suas contagens distintas. `journey.source-set.canonical.v2` canonicaliza todos os instantes factuais e o corte em UTC de seis casas, depois arrays por IDs/linhagem/conteúdo, sem inferência temporal. A prova de permutação conserva digest e resultado.

`aggregation=complete` declara leitura integral dos fatos retidos conhecidos no escopo, separada de `observations=unknown`. Não certifica toda navegação, inexistência de administrador que apagou história, retenção futura, autenticidade externa do provedor ou retorno de histórico perdido. Nenhum ledger universal foi criado; isso segue a decisão root desta fatia.

## Provas executadas

Todos os comandos com `login:false` e `TEST_LOAD_LOCAL_ENV=false`:

- `pnpm test:db tests/invariants/agrelli-journey-episodes.test.ts`: final **18/18**, exit 0, PostgreSQL 15 oficial descartável, baseline INSTALL e UPDATE verdes. Última rodada container `deskcomm-test-db-1335253`, porta temporária 33000, seed 1790972725321; testes 1,87 s, runner 3,17 s. Não é benchmark.
- `pnpm exec vitest run lib/agrelli/journey/analytics/episodes.test.ts`: **7/7**, exit 0, incluindo delta mecânico de composição.
- ESLint dos quatro arquivos TS: exit 0.
- `pnpm exec tsc --noEmit --incremental false -p tsconfig.typecheck.json`: exit 0. Uma tentativa anterior detectou tipagem do mock sem parâmetros; foi corrigida. Teste puro inicial também revelou nome incorreto do factory da fixture; corrigido antes dos verdes.
- `git diff --check` nos paths da fatia: exit 0; arquivos novos ainda não rastreados, por isso também foi feita inspeção dos arquivos finais.

Cenários: cadeia 0/18/36/54/72 → 0/36/72; chegada tardia -12 → -12/18/54; recortes equivalentes; deadline sem renovação; alvo pós-coorte; replay; múltiplas chegadas por evento e retorno; precisão 1us; empate e permutação de IDs; revisão conhecida/corrigida e ausência de fallback; conflito de contexto; chegada sem relógio; dois tenants e duas conexões no mesmo tenant; gap conhecido; filtros não destroem âncoras; worker sem SELECT; CTE agregada antes do transporte; domínio incompatível; key version conflitante; referência de snapshot sabotada; coleção permutada/digest estável.

Todos os containers das rodadas desta fatia (`1141940`, `1177622`, `1189152`, `1197112`, com prefixo `deskcomm-test-db-`) terminaram pelo cleanup oficial `docker rm -fv`. Readback `docker ps -a` com os quatro nomes não retornou containers. O harness remove volumes anônimos com `-v`; IDs individuais desses volumes não foram capturados e não se alega inventário independente deles. Nenhum serviço ativo/54322, env, raw/PII, instalação, rede de provider ou Git mutável foi usado.

## Freeze e auto-revisão

SHA-256 dos quatro arquivos de implementação/prova:

| Arquivo | SHA-256 |
| --- | --- |
| episodes.ts | ee203dcff5d62fbe67aedaafd4d9d60c5d22887abb014330cfd44349868fb1ab |
| episodes-query.ts | 0ea854f1c3ed704143bfd6e1cf8bddd4ed7ecaf20a2bd94b61fbefa106f17533 |
| episodes.test.ts | bb0c4c3c44936162c9a6ad337aef475698c19024f3af9b0a9e9569c7820918f8 |
| tests/invariants/agrelli-journey-episodes.test.ts | 32507d0e099717ad4ecf5a0843c2a5f3b9038e663e31c4364f8185373c7d9a89 |

Dependências intactas: source.ts `be09c17e42e03d8088abb09a1b5b5cdd320773bc192922e98d05628248e2a9c2`; migration0246 `e35ff79c9fa61a2b7b8ce15ff89473e7cb331c863037d87c5eace6653317d6f8`; time.ts `2835f06ec6963e19b7a0cfc46b3bbc64a0f04a7be010843ee036b1d24f4281d0`.

Auto-revisão: fronteira temporal/canonização, grãos, lineage pareada, ausência de fallback e isolamento revisados; performance, fact-set persistente, reautorização operacional, observabilidade suficiente, API/UI/IA e outcomes continuam fora desta entrega. Os hashes servem ao candidato em revisão, não são assinatura/autoridade.

Sistema Vivo: entrada concreta = função privada source_facts_v1; consumidor atual = adapter/testes desta fatia; T04/T05 são consumidores planejados pelo DAG e ainda não integrados. Saída = relações/proveniência/erro sanitizado; sem mutação/auditoria de negócio, tela ou rota nova. Sem anti-morte por ser leitura pura. Configuração tem interface servidor, com resolução concreta em T06 pendente. Laço atual = regressões sintéticas e revisão independente; mapa de integração deste documento registra essas duas arestas, sem afirmar conexão de produto já existente.


## Correção após revisão independente

Dois P2 aceitos pelo root: representação lexical de timestamps dependia do timezone da sessão no digest; conjuntos de motivos produzidos por DISTINCT/unnest não tinham ordenação explícita. Corrigidos dentro desta fatia, sem alterar T01/T02.

Canonicalização v2 normaliza `known_at`, `occurred_at`, `source_received_at`, `first_received_at`, `revision_recorded_at`, `context_recorded_at` e `page_source_recorded_at` para UTC exato de seis casas antes de ordenar/hash; null permanece null. Não usa alteração de timezone da sessão como solução. As três construções de array derivadas de conjunto agora têm ORDER BY explícito. Lineage também recebeu ORDER BY no agregado DISTINCT como hardening adjacente; não se atribui a ela bug reproduzido.

Nova regressão local reproduziu o P2 temporal antes do patch: 17/18 passaram, um teste falhou por digest distinto da fonte vazia UTC/Bahia. A correção passou com fonte vazia e populada, incluindo microssegundos, e com enable_hashagg on/off sobre qualidade multi-motivo. O segundo P2 foi confirmado pela revisão independente; o fixture local não o reproduziu antes do patch, mas confronta os dois planos e exige motivos ordenados após a correção.

Recheck: 18/18 DB, 6/6 puros e ESLint, todos exit 0. Typecheck global registrado acima pertence ao freeze anterior; não foi repetido nesta correção SQL. Containers das rodadas vermelha/verde `deskcomm-test-db-1325781` e `deskcomm-test-db-1335253` removidos pelo cleanup oficial; readback docker ps -a dos nomes vazio. Hashes da tabela acima substituem o freeze anterior. Predecessores source.ts/time.ts/migration0246 permanecem com hashes anteriores.


## Delta mecânico de composição T05

Após aceite T03, root liberou extração do corpo para consumo de fonte retida. `JOURNEY_EPISODES_LIVE_SOURCE_CTE` contém WITH RECURSIVE e a definição live de source; `JOURNEY_EPISODES_BODY_CTES` começa com `, events ...` e contém as relações posteriores. `JOURNEY_EPISODES_CTES` continua a concatenação dos dois; `JOURNEY_EPISODES_SQL` mantém a mesma projeção. T05 pode definir retained_inputs/source por SQL fixo do servidor e concatenar o corpo; isso não cria executora de SQL arbitrário nem parâmetro de código do cliente.

Prova de preservação byte a byte, SHA-256 capturado por import tsx antes da edição e conferido depois:

| Valor SQL exportado | Bytes UTF-8 | SHA-256 antes = depois |
| --- | --- | --- |
| JOURNEY_EPISODES_CTES | 10601 | 365e6fb014ff4a755c0dad7aaf07f7993140056ac882145846cb6bafdd9c9a30 |
| JOURNEY_EPISODES_SQL | 12007 | 05e20b4aa8d67be17e37f73566a25503795e0562b0df8c7799faade32676c4f4 |

Teste unitário fixa esses digests/tamanhos e a igualdade da concatenação; verifica que o corpo não redefine source/with recursive nem chama source_facts_v1. A composição retida no teste é apenas string sintética, não prova de função T05 instalada. Sem mudança semântica, de query version ou canonical.v2. Validação: 7/7 testes unitários, ESLint dos dois TS alterados, exit 0; nenhum banco/harness executado. Executor T04 avisado antes/depois da preservação do SQL. Somente episodes-query.ts, episodes.test.ts e este documento alterados; episodes.ts, invariantes e predecessores preservados.
