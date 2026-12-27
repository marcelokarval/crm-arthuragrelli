# Avaliação Supabase, jornada e modelagem Agrelli

Data: 2026-10-01. Estado: diagnóstico estático do checkout e recomendação; não comprova implantação. O checkout contém alterações locais e arquivos não rastreados, preservados nesta tarefa. Não confundir HEAD com o conjunto completo analisado.

A decisão transversal proposta está em [Plataforma de dados e inteligência](../../../agrelli-governance/architecture/proposals/2026-10-01-plataforma-de-dados-e-inteligencia.md). Esse link depende do workspace com os repositórios irmãos.

## Conclusão

A integração Supabase é suficientemente aberta para evoluir a modelagem sem trocar de plataforma: SQL nativo, schemas privados, funções transacionais, RLS e conexão Postgres direta já aparecem na implementação. Isso não significa que a plataforma analítica pretendida esteja pronta. O estágio atual é uma fundação de jornada e identidade com leitura limitada e capacidades operacionais do CRM reaproveitáveis.

## Evidência por capacidade

| Capacidade | Fonte no checkout | O que sustenta / limite |
| --- | --- | --- |
| SDK Supabase server/browser/admin | `lib/supabase/server.ts`, `browser.ts`, `admin.ts` | Auth, clientes e Realtime; service-role ignora RLS, portanto sua presença exige fronteiras próprias |
| SQL direto | `lib/agent-engine/db/pool.ts` | Uso de `pg` e pool; não está restrito ao query builder/PostgREST |
| SQL e schemas de domínio | `supabase/migrations/20260912180000_0241_agrelli_p1_source_identity_journey.sql` | Source, identity e journey; owners dedicados, grants, RLS, FKs por organização e índices |
| Origem | Mesma migração, `agrelli_source.source_records` | Metadados, hash, revisão, clocks e classificação; **sem coluna para payload bruto** |
| Identidade técnica | Mesma migração, `visitor_identities`, `fingerprint_observations` | Visitor técnico separado de pessoa; request real separado de request recuperado de cache |
| Claims de identidade | Mesma migração, `provider_identifier_claims` | Tipos `linked_id` e `occurrence_id`; não é catálogo genérico de IP/User-Agent |
| Fatos e enriquecimento | Mesma migração, `journey.events`, `enrichment_revisions` | Revisões e eventos pre-Typeform; não representa todo o funil de vendas |
| Projeção operacional | Migrações 0239 e 0243 em `supabase/migrations/` | Application/outbox, leases, funções de promoção/projeção; existência não prova execução em produção |
| Leitura da jornada | `lib/agrelli/journey/persisted-read-model.ts` | Janela de 7 dias, limite 500, somente DB loopback; consolidação em TypeScript. Ao truncar, não apresenta agregados como completos |
| Consumidor da leitura | `app/app/journey/page.tsx` | UI de jornada; não foi identificado consumidor dessa leitura no runtime IA/worker pesquisado |
| Eventos e workers existentes | `lib/event-log/drain.ts`, `drain-loop.ts`, `register-handlers.ts` | Retry e processamento assíncrono existentes; sem handler de análise de aquisição nessa lista |
| Fila Postgres do agente | `lib/agent-engine/queue/queue.ts` | Leases, locks, idempotência e trabalhos por contato; não assumir fila de telemetria pronta |
| Mídia paga | `lib/plataformas-de-anuncio/meta/insights.ts`, `app/api/v1/ads/meta/campaigns/route.ts` | Consulta de campanhas/insights sob demanda; não prova histórico persistido por anúncio/criativo e atribuição da jornada |
| Arquivo de webhook | `lib/channels/arquivo-de-webhook.ts`, `retencao-do-arquivo.ts`, migrações 0151/0163 | Raw e parseado com retenção; gravação best-effort e provedores limitados. Não substituir recibo obrigatório de aquisição por essa função sem redesenho |
| Materialização | Busca por `CREATE MATERIALIZED VIEW` / `REFRESH MATERIALIZED VIEW` em migrations | Nenhum mecanismo de materialized view identificado nessa busca; não há base para afirmar pipeline analítico materializado pronto |
| Exposição de schemas | `supabase/config.toml` | Configuração local expõe public/storage/graphql_public; schemas Agrelli não são automaticamente API pública. Não prova configuração hosted |
| Migração operacional | `package.json`, script `db:migrate` | Script placeholder com TODO/exit 0; não serve como gate de aplicação real. Conferir baseline e fluxo efetivo antes de qualquer mudança de banco |

## O que manter e evoluir

Manter isolamento por organização, IDs compostos/FKs, separação de identidade técnica e pessoa, revisões de enriquecimento, linhagem, transações de projeção e outbox. Manter SDK e conexão SQL direta em fronteiras claras. Não introduzir ORM apenas para centralizar migrations que já são SQL nativo.

Evoluir a entrada para recibo durável, política explícita de raw, ocorrências independentes de FP, adaptadores versionados e reprocessamento. Acrescentar modelo analítico que cubra conversões, gasto e atribuição histórica. A consulta limitada atual pode continuar atendendo uma tela operacional, mas não deve ser fonte dos totais de todo o negócio.

A política atual minimiza dados e usa HMAC em contexto de campanha/geografia. Isso precisa ser reconciliado com os agrupamentos, nomes e enriquecimentos desejados. Hash não recupera um texto arbitrário. Mudança de política deve ocorrer no contrato proprietário; este relatório não a aplica.

## Divergências documentais a reconciliar

O documento [camadas de dados](camadas-de-dados-e-integracoes.md) mistura visão futura, implementação parcial e integração potencial. Sua classificação “canônico” não torna essas afirmações prova operacional.

| Afirmação problemática | Evidência e tratamento necessário |
| --- | --- |
| Source descrito como dados brutos/payloads | `source_records` não armazena o corpo. Definir armazenamento e recibo antes de prometer replay integral |
| Fingerprint como indivíduo/hardware único | É evidência técnica probabilística de navegador/dispositivo; preservar distinção explícita já presente na fronteira da fase 1 |
| Claims descritos como IP/User-Agent | Enum implementado aceita linked_id/occurrence_id; corrigir inventário, sem ampliar coleta por inferência |
| FP/contexto como criativo exato | Precisa de IDs e relacionamento confirmado com mídia; manter origem/qualidade da atribuição |
| Ferramentas configuradas como integrações ativas | Variável de ambiente não prova endpoint, fluxo, persistência nem contrato implantado |
| IA já consulta a jornada completa | Não provado pelos consumidores pesquisados; criar ferramenta analítica explícita e validar seu uso |
| Promoção de Contact como sinônimo de lead/oportunidade | Manter pessoa, aplicação, qualificação e oportunidade como conceitos separados |
| CAPI condicionado de forma diferente em documentos | O PRD de centralização distingue evento Contato de SQL e casos desqualificados/nutrição; o resumo de camadas usa condição de qualificação. Resolver a semântica no documento proprietário antes de qualquer envio |
| HMAC apresentado como garantia suficiente | Não substitui unique constraints, grão correto, transação, tenant ou política de acesso |

Nenhuma regra de CAPI, promoção ou classificação de dados foi alterada neste estudo. Nenhuma resposta Typeform foi importada para o CRM.

## Próximos contratos e provas

- Contrato de ocorrência browser: quando começa outra visita, como distinguir reload, retorno, navegação e reenvio; vínculo opcional com FP.
- Contrato por provedor: IDs, revisões, assinatura, ordenação, campos permitidos, raw/retention, forma de erro e retry.
- Modelo canônico: grãos, relacionamentos, clocks, identidade e versões de regras de qualificação/atribuição.
- Catálogo de métricas: denominadores, coortes, janelas, não atribuídos, gasto, receita e defasagem.
- Fronteira analítica da IA: ferramentas por tenant, resultados verificáveis, evidência, registro de decisões e restrições de ação.
- Gates em ambiente autorizado: replay, atraso, concorrência, isolamento, consulta/projeção, planos SQL e carga representativa. Não executar importação ou produção como teste implícito.

Este relatório documenta inspeção de fonte. Não foram iniciados serviços, aplicadas migrations, alterados dados ou executados testes de banco nesta tarefa de arquitetura.
