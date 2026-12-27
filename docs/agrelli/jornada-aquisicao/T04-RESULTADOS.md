# T04 — alcances e resultados

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Alcance, adjacência e cobertura precisam de aceites diferentes. Contratos delimitados: [J012](tasks/TASK-J012.md), [J013](tasks/TASK-J013.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Candidato de implementação; aceite independente/root pendente. Sem aplicação ativa, UI, endpoint ou prova de produção.

## Fronteira implementada

`outcomes-query.ts` importa as CTEs T03 e acrescenta relações no mesmo statement/snapshot PostgreSQL. Não transfere o prefixo factual integral para Node nem refaz formação de episódios. O adapter `outcomes.ts` valida configuração servidor, políticas, escopo e retorno. A validação de configuração repete o gate T03, não seu motor; teste confronta IDs/âncoras entre ambos. A API autenticada e retenção por run permanecem T06.

Alcance eventual exige alvo elegível no mesmo domínio, estritamente posterior à âncora e anterior ao deadline. Data da coorte seleciona a âncora; não corta alvos posteriores. Maturação é independente, inclusive igualdade no prazo. Cálculos de relação/primeiro alvo/quantis ocorrem no PostgreSQL; BigInt/microssegundos valida bordas no adapter sem Date.parse. `percentile_cont` calcula p50/p90 sobre exatamente episódios maturados alcançados; repetições não pesam novamente, aberto alcançado fica fora. População vazia retorna null/null/n=0.

Alvos distintos empatados no primeiro instante válido comprovam alcance e duração. `target_witnesses` conserva todos, inclusive repetições posteriores; menor arrival UUID escolhe somente representante de transporte. Não afirma precedência/causalidade. `clock_tie` identifica empate; ordem dos fatos de entrada não muda o resultado. Empate alvo/âncora não é alcance.

`adjacency` é relação interna separada, com grão par observado de chegadas. Somente grupos temporais consecutivos unitários, elegíveis e compatíveis produzem pares; não pula um timestamp empatado ou fato inelegível. Incerteza de relógio conhecida suprime a adjacência afetada. A→B→A permanece representável. Esses pares não são cliques nem substituem `eventual_reach` no contrato público; não entram na taxa de episódios.

## Observabilidade e negativos

A fonte T02 não fornece certificação de cobertura. Sem adapter servidor `loadVerifiedCoverage`, cobertura é unknown e ausência de alvo é indeterminate/incomplete_observation. Prefixo íntegro, watermark de recepção e query completa não certificam observação. Um alvo válido continua evidência positiva mesmo com lacunas.

O adapter opcional deve verificar conteúdo recuperável da prova, tenant/conexão/funil/configuração/regra/página/domínio, intervalo contínuo e conhecimento admissível, capacidade de coletar/entregar/extrair/resolver os fatos relevantes e ausência de gaps conhecidos. A prova é sobre capacidade do pipeline, não onisciência sobre navegação. Forma Zod/UUID/digest não certifica a prova; não há implementação operacional desse adapter nesta fatia. Os únicos retornos suficientes dos testes são sintéticos. Nenhum boolean/certificado do cliente é aceito. Intervalos de cobertura são conservadores: um registro deve cobrir toda a janela avaliada; não se unem registros parciais automaticamente.

Mesmo com prova de cobertura, qualidade relevante impede negativo. Relógios ausentes/incompatíveis não podem excluir a própria anomalia usando seu timestamp: inclui horários declarados posteriores ao corte e anteriores à origem analítica. Identidade insuficiente pode afetar conservadoramente várias janelas da conexão; não cria associação fictícia. Razões sobrepostas ficam distintas e ordenadas.

`not_observed` significa ausência observada sob a regra e capacidade suficiente; nunca abandono real. O envelope de proveniência permanece unknown/partial conservador; não promove a coleção inteira a sufficient apenas porque houve alguma prova.

## Evidência, composição T05 e limitações

Item público declara `references_scope=minimal_witnesses`: referências da âncora e do alvo representante sustentam a afirmação, não são o histórico inteiro. Relações internas mantêm todos os alvos/lineages; memberships completos continuam recuperáveis pela fonte/CTEs T03 sem truncamento. Persistência recuperável por run, paginação interna e reautorização ainda exigem T05/T06. Não afirmar replay operacional após expurgo.

Exports estáticos `JOURNEY_OUTCOMES_BEFORE_FILTER_CTES`, `JOURNEY_OUTCOMES_UNFILTERED_TARGET_CTE`, `JOURNEY_OUTCOMES_AFTER_FILTER_CTES` e `JOURNEY_OUTCOMES_PROJECTION_SQL` permitem composição revisável, sem replace e sem fragmentos recebidos do cliente. O bloco de predicados T05 deve produzir `filtered_target_candidates` antes de `first_target`; placeholders T04 permanecem $1..$12, reservando $13..$16 à integração decidida pelo root. O adapter atual rejeita filtros não vazios. T05 deve vincular prova de cobertura à regra efetiva, inclusive capacidade pertinente aos campos usados, sem alterar a regra T01 de que valor indisponível não satisfaz comparação. Availability=absent continua um predicado explícito distinto.

Segmentos de entrada são exclusivos pela página/versão âncora e reconciliam totais. Coortes arbitrárias sobrepostas não são somadas. Os agregados do adapter são provisórios sobre outcomes integrais; T05 compõe agregação/filtros finais no banco. T07 ainda precisa orçamento/medição/paginação: a projeção interna transporta todos os outcomes e alvos, não serve como endpoint ilimitado.

## Prova local

Shell login:false; TEST_LOAD_LOCAL_ENV=false; imagem PG15 já existente `sha256:f115a941954a11bc65040aa0295a4b1849c5ff553df0bb5c7be5e01c6271338a`. Sem pull/instalação, env real, PII ou serviços ativos.

Comandos:

```sh
TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-outcomes.test.ts
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/outcomes.test.ts
TEST_LOAD_LOCAL_ENV=false pnpm exec eslint lib/agrelli/journey/analytics/outcomes.ts lib/agrelli/journey/analytics/outcomes-query.ts lib/agrelli/journey/analytics/outcomes.test.ts tests/invariants/agrelli-journey-outcomes.test.ts
TEST_LOAD_LOCAL_ENV=false pnpm typecheck
```

Casos PG: 1us/strict boundaries, alvo após período, primeiro/empates/repetições/replay, ausência com cobertura unknown/suficiente/parcial/domínio errado, empate na âncora, página não resolvida, relógio futuro/pré-origem incompatível, aberto alcançado e maturação exata, interpolação sem peso por repetição, adjacência/retorno/ambiguidades, correção tardia e corte histórico. Golden 1000 usa documento de fonte sintético expandido a partir de fixture real do harness, substituindo somente a leitura T02 no statement de teste; prova motor relacional, não ingestão de 1000 pessoas. 600=120+480;400=40+360;1000=160+840 com prova sintética suficiente. Sem adapter de cobertura, os mesmos 840 são indeterminados. Permutar a fonte conserva resultado/digest. Mais de 100 repetições continuam recuperáveis sem expandir testemunhas públicas.

Rodadas: primeira 1/10 (delta obrigatório references_scope e limite da fixture de publicação); segunda 10/11 reproduziu relógio futuro produzindo negativo indevido; corrigido antes de 13/13 verde. Extensão pré-origem teve uma fixture rejeitada pelo CHECK do produtor (clock indeterminate exige horário ausente), corrigida para provider_event incompatível com política client. Não enfraqueceu schema nem constraint.

Resultado final: INSTALL/UPDATE + 15/15 invariantes, exit 0, seed1790973765541; 5/5 unitários, exit 0; ESLint dos quatro TS, exit 0; typecheck completo, exit 0. Avisos não fatais existentes: wal_level sem logical e Vite configLoader/CommonJS.

Rodada final `deskcomm-test-db-1491741`, volume observado `e123dc40e10da809cd65c170959d1e8e248711097bfe4388b23110edef789e50`: teardown oficial concluído; inspect de ambos retorna not found. Também conferidos ausentes individualmente: primeira rodada `deskcomm-test-db-1433609`/volume `943d59168ba6a1d2d5f914bf39905444da851f0feef854669d09a83b2d0766b0` e rodada verde intermediária `deskcomm-test-db-1465401`/volume `3e5e99b2dc2d52830c604a032b1b887dd8b3437b9c5c85356d41cb34ae39af05`. Rodadas `1450815` e `1478361` executaram teardown oficial rm-fv e containers ausentes; IDs individuais de volumes dessas duas não foram capturados antes da remoção. Nenhuma instalação, backup, migration, baseline ou serviço persistente foi criado. Sem acesso ao banco ativo.

Self-review: mecanismo real de cobertura, autorização de ator, retenção de run, orçamento/paginação e aplicação de filtros continuam pendentes das fatias proprietárias. A correção conservadora de relógio pode classificar várias janelas como indeterminadas; não inventa que um fato incerto pertence a uma delas. O SQL T03 não foi alterado nesta fatia; seu executor fez export mecânico de source/body durante integração, preservando SQL executado byte-a-byte. T04 entrega código e prova isolada; não declara ativação ou produção.

## Correção incremental — identidade incerta na adjacência

Revisão independente confirmou P2: A@0 e alvo@2 vinculados podiam produzir par direto mesmo com B@1 de identidade ambígua, porque a chegada sem partição não entra em memberships. O alcance eventual era válido; a adjacência não era demonstrável.

O guard de adjacência agora considera `missing_identity` e `ambiguous_identity` das razões relevantes à janela, além de relógios. A correção é deliberadamente conservadora: suprime todos os pares da janela potencialmente afetada, não só o par ao redor do horário declarado, sem associar o fato incerto a uma identidade fictícia. Mantém o alcance eventual comprovado e sua duração. Com relógio utilizável e chegada incerta fora da janela, não suprime seus pares. Anomalias de relógio mantêm a política conservadora já documentada, pois seu horário não prova exclusão temporal.

Regressões separadas para identidade ausente e ambígua alteram a fonte sintética de modo consistente entre evento e chegada: intermediário dentro da janela conserva reached/reason e remove adjacência; o mesmo fato temporalmente fora dela preserva A→alvo. Resultado incremental: mesmos comandos acima, INSTALL/UPDATE + 17/17 PG (seed1790974256196), 5/5 unitários, ESLint e typecheck completo, todos exit 0. Container `deskcomm-test-db-1561881` e volume `2e5a44a8d4266bfefad3b2e01b5246bbe7ab154b6b8d17b0d108afdeb786134b` removidos pelo teardown oficial; ausência de ambos conferida individualmente com inspect. Nenhum arquivo T01/T03 alterado por esta correção.
