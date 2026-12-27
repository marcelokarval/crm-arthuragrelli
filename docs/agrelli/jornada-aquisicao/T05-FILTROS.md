# T05-F — filtros e agregação PostgreSQL

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Catálogo de operadores, correlação e agregação são problemas distintos. Contratos delimitados: [J014](tasks/TASK-J014.md), [J015](tasks/TASK-J015.md), [J016](tasks/TASK-J016.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: candidato implementado e verificado em testes focados e PostgreSQL isolado; pendente revisão independente e aceite root integrado F+S. Dependências T03/T04 e delta T01 aceitos pelo root. Sem implantação, API ou persistência operacional provada por esta fatia.

## Ownership e seam

T05-F possui `lib/agrelli/journey/analytics/{filters,aggregation-query}.ts`, testes adjacentes e `tests/invariants/agrelli-journey-filters.test.ts`. T05-S é o único escritor de configuração, captura, armazenamento, transação, função SQL final, migrations/baseline/MANIFEST e cursores. Não existe segundo plano: ambas são fatias internas de T05 no TASKS.

`compileAnalyticsFilters` valida a query estrita T01 e devolve seus filtros normalizados para `$13::jsonb`. Nunca devolve SQL do cliente. As CTEs são constantes internas. Cinco campos v1: device.device, signal.bot, signal.vpn, identity.confidence.score, campaign.reference. Catálogo de extração FP360 e campos evidence_only não ampliam os filtros.

`JOURNEY_FILTERED_AGGREGATION_CTES` concatena BODY fixo T03, filtros, blocos fixos T04 e agregação. S fornece `WITH RECURSIVE`, `source(doc)` e relações retidas antes do fragmento. `$1..12` permanecem T03/T04; `$13` filtros; `$14` fact_set_id; `$15` digest esperado; `$16` finalization_input estrito `{run_id,query}` pertence a S. A fixture SQL usa `$14` como envelope sintético somente no teste; não é assinatura de produção.

`JOURNEY_ANALYTICS_AGGREGATE_PROJECTION` é expressão JSON com coverage/totals/entry_segments/relations/quality/elapsed, sem run e sem arrays integrais factuais. S acrescenta o run e valida integridade antes de finalizar na mesma transação. `filtered_outcomes`, `memberships` e `selected_filter_episodes` permanecem relações PostgreSQL para preservar evidência completa; não são transportadas integralmente ao Node.

As relações privadas necessárias são `retained_observations` (organization_id/snapshot_id/dimension/field/availability/value), `retained_attributions` (organization_id/context_revision_id/availability/campaign_reference/reference_namespace/identifier_key_version/trust) e `retained_lineage` (organization_id/arrival_id/event_id/snapshot_id/context_revision_id/context_digest/source_record_id/page_source_id). S conserva as demais colunas de catálogo/procedência para Investigator e integridade. O filtro confronta o tuple lineage escolhido por T03; não constrói produto cartesiano de arrays de IDs.

## Semântica

- Episódios são formados antes de filtrar entrada/qualquer ponto. Reentrada qualificada não vira nova âncora por excluir a original.
- Cada grupo requer todos os predicados na mesma chegada/snapshot/revisão contextual. Grupos diferentes podem ter testemunhas distintas, inclusive episode_any.
- Target é filtrado antes do primeiro alcance. Um primeiro alvo não qualificado permite procurar um alvo posterior qualificado; o denominador permanece.

> **Clarificação documental — 2026-12-15.** No relato acima, “o denominador permanece” refere-se ao total de episódios da coorte (`episodes_total`), cuja âncora e composição `target` preserva. O denominador da taxa maturada (`matured_evaluable`) é distinto: se a única testemunha for desqualificada, o episódio continua na coorte, mas fica `indeterminate` e deixa de ser avaliável quando falta cobertura suficiente ou há anomalia que impede classificar a ausência. Com cobertura suficiente e sem anomalias, fica `not_observed` e permanece avaliável. Aplicar `entry` ou `episode_any` só reduz a coorte quando efetivamente exclui episódios; nenhum deles reancora. O teste sintético de [alvo posterior qualificado](../../../tests/invariants/agrelli-journey-filters.test.ts) preserva os totais naquele recorte. O contraste de avaliabilidade é uma leitura da [classificação e contagem vigentes no contrato](CONTRATO-ANALITICO.md#páginas-versões-filtros-e-atribuição), não uma nova execução histórica.

- EXISTS e relações distintas impedem multiplicação por observações repetidas. Campos fora do tenant não satisfazem predicado.
- Estados usam observações explícitas. Linha ausente não fabrica availability=absent. available sem valor projetado satisfaz estado available, nunca comparação do valor ausente. False, zero e JSON null não são coalescidos.
- Campanha compara HMAC somente com namespace arrival_campaign, versão histórica e procedência client_declared comprovados. Não procura a atribuição corrente.
- Totais, segmentos, relações e quantis são agregados integrais no PostgreSQL. Quantis usam episódios maturados alcançados, com semântica temporal T04. Zero denominador produz null.
- Qualidade conserva prefixo analítico conhecido e chegadas sem data, independentemente dos filtros; horário factual não tem teto. known_at é corte de conhecimento. Não apresentar esse contador como exclusão apenas da coorte.
- Cobertura da coorte é unknown sem episódio certificado covered; partial com mistura de cobertura ou motivos relevantes de incompletude nos outcomes; sufficient somente com todos covered e sem esses motivos. clock_tie isolado não é confundido com coleta incompleta. Qualidade do prefixo fora das janelas permanece separada. A classificação foi explicitamente aceita pelo root.

## Prova e limites

Testes unitários cobrem validação de campos/valores/operadores/escopos/autoridade e limite AST. O invariante usa fatos exclusivamente sintéticos em CTEs PostgreSQL, sem fonte ativa, mutação de domínio ou schema próprio. Cobre correlação entre chegadas e snapshots, false/zero/estados/withheld, campanha/versionamento/tenant, reentrada, alvo posterior, contadores, qualidade independente e golden 1000/160/840.

Fixture injetada prova as CTEs, não persistência, RLS do storage, captura ou replay operacional. Esses gates pertencem à integração F+S. F não cria retenção default, não renova TTL e não implementa cursor.

Comandos no CRM, `login:false`, sem leitura de ambiente local:

```sh
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/filters.test.ts lib/agrelli/journey/analytics/aggregation-query.test.ts
pnpm exec eslint lib/agrelli/journey/analytics/filters.ts lib/agrelli/journey/analytics/filters.test.ts lib/agrelli/journey/analytics/aggregation-query.ts lib/agrelli/journey/analytics/aggregation-query.test.ts tests/invariants/agrelli-journey-filters.test.ts
TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-filters.test.ts
```

PostgreSQL: baseline até0246, SHA256 `6cd7af7492a0006b5195e3adf7f312091ac0d2a03e66833d3afc4ce0cb5eaa70`, igual antes/depois. Não prova a migration0247 em preparação por S. INSTALL/UPDATE com ON_ERROR_STOP passaram; 16 testes passaram, exit0, seed1790975190917. Duração global23,70s, testes22,38s; isso não é benchmark de250k nem prova de escala. T07 deverá medir cardinalidades, índices/custo e retenção.

Primeira corrida: 15 testes falharam, exit1, porque a fixture herdou política provider_occurred_at enquanto declarou browser_observation; o SQL corretamente excluiu os episódios. Corrigida somente a política sintética para client_occurred_at. Acrescentado teste de cobertura parcial antes da corrida final. Não houve redução de asserções para obter verde.

Teardown oficial e readback: container `deskcomm-test-db-1698882`, volume `1ef1b1ca16a83cc80774733f67e625e16b4ad99ff0457f9ea0badc8f25e56a25`, e container `deskcomm-test-db-1718108`, volume `35ca2d67aae9cc091465c701faedb3294efc6fa80d5e985323816eef763fa159`, todos ausentes após execução. Nenhuma instalação/download/backup ou serviço persistente criado. Avisos existentes não fatais: wal_level sem logical publication e Vite configLoader futuro.

Rodada final: 9 testes unitários/2 arquivos passaram exit0; ESLint dos cinco arquivos TypeScript exit0; TypeScript focado exit0. TypeScript usa somente as cinco raízes da allowlist e imports, com opções reais do tsconfig.typecheck.json, noEmit/incremental=false. Não equivalem a gov:verify completo, RLS de persistência ou prova browser. Critério de integração: S precisa falhar fechado quando integrity.ok=false, validar configuração/AST, reter dados e finalizar atomicamente antes de servir o agregado.
