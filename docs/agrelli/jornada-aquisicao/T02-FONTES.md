# T02 — fontes, relógios e páginas

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Mistura extração histórica, catálogo, bridge, relógios e ACL. Contratos delimitados: [J005](tasks/TASK-J005.md), [J006](tasks/TASK-J006.md), [J007](tasks/TASK-J007.md), [J008](tasks/TASK-J008.md), [J009](tasks/TASK-J009.md), [J010](tasks/TASK-J010.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Candidato de implementação; revisão independente e aceite root pendentes. Nenhuma aplicação em banco ativo, dado real ou alteração do relatório360/v1.

## DIRC e origem

Não há cópia nova de eventos/identidades. `agrelli_analytics.journey_event_revisions_v1` deriva cada snapshot360 de `source_records` + `extraction_runs` + `identity_observations.visitor_id`. O horário histórico vem da fonte; identidade histórica vem da observação dessa revisão, nunca do evento canônico enriquecido posteriormente. Falta de observação continua null. O DTO distingue `missing_identity`, `resolved` e `ambiguous_identity`: zero/uma/múltiplas referências distintas na revisão; conflito não vira ausência e referências adicionais não são expostas. A primeira recepção demonstrável do evento é o mínimo de `source_records.received_at` entre suas revisões conhecidas no corte; não é a criação do snapshot nem uma promessa de recepção anterior à fonte retida. A revisão tem relógio próprio `revision_recorded_at`. O corte exige **ambos** `revision_recorded_at <= known_at` e `source_received_at <= known_at`. O writer360 usa o relógio do recibo capturado antes de inserir fonte/extração/snapshot; o segundo predicado mantém a fronteira mesmo sem presumir monotonicidade do relógio de parede.

Chegadas conservam seu `received_at` original de persistência como `first_received_at`, além do horário de ocorrência e da revisão contextual. A leitura parte de `arrivals` com LEFT JOIN: sem contexto existe linha `missing_context`; não nasce identidade, site ou episódio fictício. Fatos anteriores ao corte sem revisão contextual conhecida permanecem visíveis como qualidade.

A consulta retorna **todas as revisões retidas**, não uma linha por chegada/episódio. Consumidores devem selecionar a revisão admissível no mesmo corte e deduplicar por arrival_id antes de contar chegadas. Ordenação de transporte não certifica sequência temporal. Strings de timestamp mantêm precisão PostgreSQL; converter/arredondar para milissegundos não é autorização para desempatar fatos.

## Catálogo confiável e bridge

Migration `20261002200000_0246_agrelli_journey_source_facts.sql` cria sites, vínculos conexão/site, páginas, versões e `arrival_page_sources`. Catálogos não possuem seeds nem API de publicação; provisionamento requer configuração/cadastro confiável autorizado. Site não é inferido de host/path. FKs compostas vinculam tenant, conexão, site e versão. Catálogos e novas observações rejeitam UPDATE/DELETE; revisão é aditiva. Expurgo futuro exige operação governada, não permissão automática ao worker.

A única nova persistência factual atende uma lacuna comprovada: v1 guardava seis paths, sem namespace de site nem origem de rota desconhecida. `pageSource` opcional do ingress recebe binding configurado pelo caller confiável e rota transitória. Antes de persistir, a rota vira HMAC no domínio `arrival_route`, escopado por organização/conexão/versão de chave. Ausência de binding conserva referência e `unknown_site`. Nunca promover string de browser a binding autorizado. O SQL verifica vínculo do binding à conexão/tenant.

O bridge usa função privada `agrelli_journey.publish_source_v1`, em uma transação que chama writer360/v1 e acrescenta origem à revisão exata. Falha reverte publicação; o recibo cifrado capturado anteriormente permanece. Replay não cria novas chegadas; duplicata do contexto é idempotente. O payload antigo e sua allowlist TS/SQL permanecem iguais: novas rotas seguem o canal opcional minimizado, sem ampliar texto livre no v1. Nenhum report/RPC360/v1 foi alterado.

Resolução temporal exige binding com domínio de relógio confiável cadastrado e chegada `browser_observation`. Sem isso a versão fica desconhecida. Versão válida obedece `[valid_from,valid_to)` e ao corte de conhecimento do catálogo. Zero candidatos produz `unknown_page`; múltiplos produzem `ambiguous_page`, nunca escolha por UUID. A resolução é derivada de referências imutáveis e literal `journey.page.resolver.v1`, preservando snapshot, revisão contextual, origem e versões de catálogo/binding. Não reinterpreta cortes passados com páginas cadastradas depois deles.

**Correção e revogação imutáveis:** `supersedes_version_id` substitui explicitamente a definição inteira anterior. FK composta conserva tenant/binding/rota/versão de chave, permitindo corrigir page_id dentro do mesmo site. Um índice único admite no máximo um sucessor por versão, inclusive sob concorrência. Trigger exige predecessor já existente e conhecimento estritamente posterior; ciclos, predecessor futuro/inexistente e forks são rejeitados. `recorded_at` usa relógio DB; timestamp enviado anterior ao statement ou futuro é rejeitado, e igualdade/inversão em relação ao predecessor falha explicitamente, sem fabricar precisão para desempate. O caller pode repetir a operação após resolver essa falha.

A consulta seleciona folhas da cadeia **conhecida no corte**, por aresta explícita, não maior UUID ou timestamp. Uma substituição fora do intervalo da chegada também retira a definição anterior inteira. `revoked=true` é tombstone com predecessor obrigatório: corte posterior retorna `unknown_page`, corte anterior preserva a versão anterior. Reativação exige outra substituição explícita do tombstone. Roots independentes que ainda se sobreponham permanecem `ambiguous_page`.

Para encerrar uma versão aberta e começar nova fase, o provisionamento confiável insere, **na mesma transação**, (1) substituição da definição original com valid_to delimitado e (2) root para a nova fase, com valid_from correspondente. Não faz UPDATE, não apaga predecessor e não promove automaticamente o mais recente. A prova usa transação real de fixture, preserva cortes anteriores e inclui cadeia posterior de correção, revogação e reativação. Não existe endpoint público de provisionamento; o mecanismo exige cadastro autorizado.

O DTO inclui `context_digest` minimizado para distinguir revisões contextuais divergentes ligadas ao mesmo snapshot. IDs de contexto e digest continuam distintos; nenhum raw é incluído.

## Autoridade e consumidores

`agrelli_journey.source_facts_v1` e `publish_source_v1` são privadas, EXECUTE somente ao worker confiável. PUBLIC, anon, authenticated e service_role não recebem EXECUTE, nem acesso direto aos catálogos. Owner sem login/bypass segue FP360; RLS habilitado/forçado e políticas do owner explícitas. A função verifica organização/conexão; worker é caller confiável, não identidade de browser.

`lib/agrelli/journey/analytics/source.ts` valida DTO estrito e escopo do retorno usando pg parametrizado. T06 ainda deve autenticar/reautorizar ator e resolver tenant antes de invocar esse adapter; este helper não substitui RBAC/MFA. Não há endpoint público, coorte, taxa, UI ou tool nova.

## Limites de reprodução

T02 conserva referências, fatos minimizados existentes e versões novas de páginas. Não entrega retenção de run/checkpoint, preservação executável de catálogos de campos ou garantia de inputs após expurgo. Fatos/revisões ausentes significam histórico desconhecido ou reprodução indisponível; não existe backfill inferido. T03–T06 precisam manter seleção factual imutável/retida e falhar fechado quando referências ou versões necessárias não estiverem disponíveis. Domínio de relógio precisa certificação real na configuração, não um literal escolhido pelo cliente.

## Prova

Harness oficial PG15, imagem já presente `sha256:f115a941954a11bc65040aa0295a4b1849c5ff553df0bb5c7be5e01c6271338a`, sem download/instalação. Fixtures exclusivamente no descartável, sem banco ativo.

- `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/source.test.ts lib/agrelli/fingerprint/360/ingest.test.ts`: 18 testes aprovados, exit 0, após código corrigido e antes da regeneração incremental de tipos; tipos não alteram comportamento.
- `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-source-facts.test.ts tests/invariants/agrelli-fingerprint-360.test.ts tests/invariants/agrelli-fingerprint-360-pipeline.test.ts`: INSTALL/UPDATE com ON_ERROR_STOP, 28 testes aprovados (14 T02 + 14 legado), exit 0, árvore estável, rodada final com fonte/fixture corrigidas. Uma rodada anterior detectou USAGE ausente ao worker; corrigida somente essa permissão e repetidas as provas. Guards TypeScript, conflito de identidade, corte duplo, supersessão/revogação, divergência contextual, rollback e recepção futura incluídos no candidato revisado.
- `TEST_LOAD_LOCAL_ENV=false pnpm typecheck`: exit 0.
- ESLint focado nos seis arquivos TypeScript afetados: exit 0.
- Container `deskcomm-test-db-822736` e volume `6e8dd940269be63caa6ce60cc14bb6b2bf511f8319bd4e7216edd2a6bd0a7182` removidos e ausência conferida. Rodada posterior `deskcomm-test-db-841469`: teardown oficial concluído e ausência do container conferida.

`lib/database.types.ts` regenerado sem edição manual pelo postgres-meta oficial v0.99.0 já presente (`sha256:645aad8dfdd7fe43451263cccff8efe01b0b88c684d4d7e309933d76a7a8ea53`). O hook temporário `tests/invariants/agrelli-journey-types-generation.test.ts` rodou exclusivamente via `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-types-generation.test.ts`, exit 0, com INSTALL/UPDATE do harness. O gerador validou saída TypeScript e comparou por AST os nomes de schemas/tabelas/views/funções existentes: nenhum removido antes de escrever a saída. O hook foi removido e a suíte final rodou sem ele.

Comando do gerador (valores de PostgreSQL estritamente sintéticos do harness):

```sh
docker run --rm --pull=never --name "$TEST_DB_CONTAINER-types" \
  --network "container:$TEST_DB_CONTAINER" \
  -e PG_META_DB_HOST=127.0.0.1 -e PG_META_DB_PORT=5432 \
  -e PG_META_DB_NAME=inv_baseline -e PG_META_DB_USER=postgres \
  -e PG_META_DB_PASSWORD=postgres -e PG_META_DB_SSL_MODE=disable \
  -e PG_META_GENERATE_TYPES=typescript \
  -e PG_META_GENERATE_TYPES_INCLUDED_SCHEMAS=public,agrelli_analytics,agrelli_identity,agrelli_journey,agrelli_source,application,integration \
  -e PG_META_GENERATE_TYPES_DETECT_ONE_TO_ONE_RELATIONSHIPS=true \
  public.ecr.aws/supabase/postgres-meta:v0.99.0
```

O one-shot `deskcomm-test-db-894681-types` e seu harness foram removidos. Rodada final: `deskcomm-test-db-905476`, volume observado `ca29ddbcbb1a0e924b31836f6290606a18c12e52a1215bfc29efce62baa5059b`; teardown concluído e ausência conferida. Nenhuma instalação, serviço persistente, backup ou cópia de baseline foi criado. Avisos não fatais do harness: wal_level sem logical publication, Vite CJS e MaxListeners do gerador oficial.


## Revisão incremental P1/P2

Revisão independente exigiu mecanismo real de correção de versão aberta e procedência contextual suficiente. Ambos estão implementados no candidato, mantendo a migration0246 ainda não aplicada como única migration desta fatia. Nenhuma migration0244/0245 foi editada. Provas adicionais: histórico antes/depois da correção e revogação; cadeia de correções; nova fase provisionada atomicamente; fork concorrente com exatamente um vencedor; predecessor ausente, autorreferência, namespace incompatível, backdating e UPDATE recusados; contexto distinto com mesmo snapshot; rollback de publicação com recibo capturado preservado; revisão conhecida com recepção futura excluída.

Prova incremental de comportamento: comando exato das três suítes, container `deskcomm-test-db-985436`, seed `1790970301682`, INSTALL/UPDATE + 28/28, exit 0. Nenhum SQL/baseline/invariante foi alterado depois dessa corrida. O harness removeu seu container com `rm -fv`; ausência do container conferida.

Corrida separada exclusivamente de geração: hook oficial no container `deskcomm-test-db-1004602`, seed `1790970423142`, INSTALL/UPDATE + 1/1 geração, exit 0. Não representa novos testes de comportamento nem modifica schema adicional. Imagem/flags iguais ao comando documentado acima. Hook removido; container gerador, container DB e volume `daab49729d6c3bada38493697ab87e7e12726fb636d555627bc297c7a8486586` ausentes após teardown, conferidos. Typecheck completo e ESLint focado após os tipos regenerados: exit 0. Whitespace limpo e baseline termina exatamente no conteúdo da migration0246. Não houve backup, instalação ou aplicação ativa.
