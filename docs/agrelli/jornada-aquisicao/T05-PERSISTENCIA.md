# T05-S — inputs retidos, runs e cursores

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Retenção do run e vínculo dos cursores têm encerramentos distintos. Contratos delimitados: [J017](tasks/TASK-J017.md), [J018](tasks/TASK-J018.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: T05 integrado aceito pelo root após revisão independente e correção do P2 de ordenação de páginas. Recheck PG15: INSTALL/UPDATE e 37/37 testes (19 S, 16 F e duas contraprovas), com hashes do candidato preservados. Nenhuma aplicação em ambiente ativo; registro de execução em TASKS.md. Esta atualização de estado é posterior ao freeze revisado e não altera código ou provas.

## Dono e composição

A migration `20261002210000_0247_agrelli_journey_retained_runs.sql` acrescenta quatro tabelas privadas: `analytics_configurations`, `analytics_fact_sets`, `analytics_runs` e `analytics_cursors`. Configuração não possui seed, API de escrita ou provisioning automático. Requer cadastro confiável posterior e autorizado, com organização/conexão/funil, origem analítica, política, páginas, labels, catálogo e retenção explícitos.

`run-store.ts` recebe conexão dedicada do pool existente por dependency injection. Autoriza o principal atual a cada operação; T06 deve fornecer adaptador real de sessão ou bearer, com revogação/MFA/grants canônicos. O store inicia REPEATABLE READ, assume `agrelli_worker` por SET LOCAL, captura inputs, calcula pelas CTEs fixas e finaliza antes do commit. Erro reverte tudo e libera a conexão. Não lê ambiente, não cria pool e não usa DSN administrativo como fallback.

`storage-query.ts` compõe os exports estáticos originais T03/T04/T05-F. A migration não contém uma cópia desses motores. Não há SQL de cliente, IA, template ou documento em SECURITY DEFINER. O worker recebe somente EXECUTE; tabelas têm RLS habilitado/forçado e owner restrito existente. Expurgo permanece owner-only e sem scheduler instalado.

## Seam de parâmetros e fatos

Parâmetros 1–12 preservam T03/T04: tenant, conexão, conhecimento, origem, início/fim da coorte, janela, páginas de entrada, base temporal, funil, alvo e cobertura. 13 é array de filtros validado, 14 factset UUID, 15 digest esperado, 16 `{run_id,query}`. Versões e TTL não vêm desse último objeto; derivam da configuração retida.

A CTE `retained_inputs` chama `read_retained_inputs_v1` dentro do PostgreSQL. `source` lê `source_document`; relações de observações, atribuições e linhagem são materializadas sem transportar o histórico ao Node. O Node recebe configuração/manifesto minimizados e o resultado agregado. A linhagem conserva tuplas completas, não produtos cartesianos de arrays.

`observations_360` contém todas as revisões. A captura faz JOIN tenant + snapshot exato dos eventos T02. Não usa `events_360`/`arrivals_360`, que escolhem latest. Allowlist inicial: device.device, signal.bot, signal.vpn, identity.confidence.score e device.os; campanha vem de atribuição do contexto exato. Os quatro primeiros e campanha são filtráveis, OS somente evidência.

Disponibilidade original é preservada. `available` sem valor projetável continua available e recebe projeção withheld; não vira absent/invalid e não carrega referência restrita como valor. Comparação de valor não casa sem valor. Campanha só expõe referência quando versão de chave é comprovada pela origem da publicação desse contexto; sem prova, fica withheld. Ausência de observação não fabrica estado absent.

Conteúdo retido inclui documento fonte, observações minimizadas, atribuição, tuplas de linhagem, configuração/catálogo recuperáveis e manifestos de extração/página. Digest valida esse conteúdo; não substitui o conteúdo. Fonte original pode receber revisões posteriores sem alterar o run antigo.

## Versões e reprodução

O registry executável é fechado em `journey.analytics.retained.v1`. Os descritores compostos `journey.retained-extraction-manifest.v1` e `journey.retained-page-catalog.v1` referenciam conteúdo retido, incluindo versões heterogêneas de extrator por snapshot. São descritores da projeção retida, não uma afirmação de que um único extrator gerou todos os fatos. Contrato de extração `fingerprint.extract.360.v1`, formato de origem v3/v4 obtido do metadado api_format do artifact (sem payload/ciphertext) e resolver `journey.page.resolver.v1` são os suportados. Identidade permanece `agrelli.fingerprint.360.reference.v1`; atribuição tem descriptor próprio. Schema de extração e formato desconhecidos falham fechado. `adapter_version` é proveniência recuperável, não whitelist de pares adapter/schema: versões heterogêneas são aceitas sob o mesmo contrato tipado de observações e catálogo, sem executar novamente o adapter.

Replay usa query, factset, configuração e resultado originais. Reexecuta as CTEs compatíveis e compara digest com resultado anterior; não recaptura fonte live, não renova TTL e não substitui metadados. Correção de conhecimento cria outro run. Replay de projeção minimizada não implica reexecutar extrator nem reabrir payload cifrado.

## TTL, locks e leitura

Reuso do mesmo factset ainda válido conserva criação/expiração. UNIQUE(organization_id,digest) impede duplicação concorrente sob snapshot RR antigo; esse conflito falha seguro, e o chamador pode repetir a transação inteira, nunca apenas a captura. Factset expirado ainda retido torna o mesmo conteúdo indisponível até expurgo owner-only. Não há expurgo implícito na captura. Após expurgo, nova análise pode criar novo ID/TTL para o conteúdo; T13 deve considerar esse tradeoff operacional. Run não ultrapassa expiração factual; cursor não ultrapassa run. Leitura verifica conteúdo, metadata e versões; locks seguem factset → run → cursor. Expurgo adquire locks dos mesmos pais com SKIP LOCKED, remove dependentes e depois factset. Não recebe seletor arbitrário de pessoa/tenant.

Gates usam `clock_timestamp()` depois do lock. Igualdade com expiração já está expirada. `now()` congelado no BEGIN não autoriza finalizar depois do prazo. Timestamps públicos têm seis casas UTC, sem passagem por Date do Node. Configuração é imutável; ausência de garantia sobre adulteração por superuser não é promovida a imutabilidade absoluta.

Cursor é handle aleatório de 32 bytes. Banco guarda somente SHA256, tenant, run, factset/digest, resultado/digest, view, seleção/digest, episódio, ordem, limite, última chave e expiração. Read exige o mesmo binding e nova autorização. Handle não concede acesso. T06 ainda implementará paginação de evidência/Investigator a partir das relações retidas, mantendo seleção e snapshots originais.

## Observabilidade e limites

Não existe adapter operacional de comprovação de cobertura. O parâmetro 12 permanece `[]`; configuração/cliente não podem fabricar cobertura. Ausência de alvo resulta indeterminate sem prova. Cobertura de regra sem filtro não será automaticamente aplicada a regra filtrada.

A fixture integrada de 1.000 episódios reconciliou 600/400 e 160 atingidos, conservando 840 indeterminados sem cobertura operacional. O oracle sintético coberto de T05-F é evidência separada. Nenhuma taxa da fixture é afirmação comercial ou prova de produção.

## Verificação e entrega

- `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-storage.test.ts tests/invariants/agrelli-journey-filters.test.ts`: INSTALL/UPDATE idempotentes e 34/34 testes, exit 0, seed 1790977043368, container `deskcomm-test-db-1984179`. Inclui duas conexões RR com reuso concorrente, expiração antes/depois de expurgo, locks leitura/expurgo, rollback, tenant/RLS/privilégios, cursores adulterados/null, integridade/versões, TTL real em transação longa, replay após correção e integração de 1.000 episódios.
- Caminho sintético completo `ingestFingerprint360` → `PostgresFingerprint360Repository` → publicação bridge → captura/run/replay passou com schema e metadados do writer real, incluindo withheld e key version. Nenhum payload real foi usado.
- Unitários de configuração, ciclo transacional e handles: 6/6, exit 0. Typecheck e ESLint focado passaram. A corrida integrada anterior também passou 32/32; a última acrescentou somente os dois gates de reuso.
- Tipos gerados pelo postgres-meta oficial v0.99.0 cached, imagem `sha256:645aad8dfdd7fe43451263cccff8efe01b0b88c684d4d7e309933d76a7a8ea53`, contra harness descartável PG15. Hook temporário removido e ausência conferida. Nenhum pull/install ou edição manual dos tipos. Validação da geração preservou nomes dos schemas/tabelas/views/funções anteriores.
- Harness PG15 cached: `sha256:f115a941954a11bc65040aa0295a4b1849c5ff553df0bb5c7be5e01c6271338a`. O script oficial executou rm -fv no teardown. Containers de todas as rodadas ausentes por readback individual; volumes capturados das rodadas 1754378, 1763191, 1777333, 1876177 e 1959301 também ausentes individualmente.
- Limite de cleanup: IDs dos volumes das rodadas 1918740 e 1984179 não foram capturados antes do teardown. Inventário read-only posterior de 1.728 volumes, todos com CreatedAt, não encontrou volume criado nas respectivas janelas (21:28:30–21:30:15 UTC e desde 21:36 UTC). Isso corrobora o rm -fv, mas não substitui readback por ID histórico. Nenhum volume desconhecido foi excluído por inferência.
- Nenhum banco ativo, serviço, instalação, backup, commit ou provisioning alterado. T06 ainda integra autorização/paginação; T07 cobre escala; T13 provisiona configuração, grants efetivos e ciclo operacional de expurgo. Prova sintética não é prova de produção.

`loadJourneyConfiguration` é leitura tenant-bounded via EXECUTE. Helpers de cursor `*InTransaction` permitem à T06 manter leitura/paginação/emissão na mesma conexão RR, sem BEGIN aninhado. Recordsets retidos expõem source_format/projection/projection_reason e coverage de observação, sem reinferir withheld no consumidor.

## Recheck P2 — ordem das páginas

A revisão independente reproduziu divergência entre validação TS (conjunto de páginas) e comparação SQL (ordem exata do array). Capture e finalize agora comparam arrays agregados em ordem JSONB determinística, preservando cada objeto completo e sua multiplicidade. Nenhuma assinatura ou tipo gerado mudou. Query com entradas invertidas cria run e reproduz o resultado original; site_id, page_id e page_version_id alterados são rejeitados nos dois gates SQL; duplicata também é rejeitada.

Reexecução do mesmo comando integrado: INSTALL/UPDATE + 35/35 (S19+F16), exit 0, seed 1790977844784, duração 45,88s. ESLint do invariant exit 0. Container `deskcomm-test-db-2079862` e volume `e007a955c10f93a416279d0290319f2319e96c5b90f0bc965b6a960825a199d6` capturados durante execução e ausentes por readback individual após teardown. Candidato recongelado para recheck independente.
