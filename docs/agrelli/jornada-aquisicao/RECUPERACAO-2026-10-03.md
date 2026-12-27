# Reconciliação da entrega — 2026-10-03

Este registro reconcilia o TASKS.md existente; não cria outro plano. O usuário relata que a Jornada esperada não está disponível em sua sessão. Inspeção sequencial, somente leitura de código e banco, sem agentes, migrations, fixtures ou importação.

## Evidência atual

- `/app/journey` monta AnalyticsWorkspaceClient quando requireRole autoriza. O cliente consulta `/api/v1/acquisition/journey/analytics`; o catálogo usa `agrelli_journey.list_configurations_v1`. A existência dessa implementação não comprova uma tela funcional na sessão do usuário.
- No banco `supabase_db_deskcomm-crm`, consultado diretamente: dois fingerprint_events, três arrivals e dois payload_artifacts, todos em uma única organização cujo slug corresponde à fixture fp360-browser. Nenhum desses eventos está associado às organizações de que o usuário informado é membro.
- Nesse banco não existem `agrelli_journey.page_definitions` nem `agrelli_journey.analytics_configurations`; a função list_configurations_v1 também não existe.
- As migrations 0246–0254 existem em arquivos, mas isso não comprova aplicação. A ausência dos objetos acima prova que a base local não contém o modelo necessário ao catálogo atual. O histórico de migrations não é usado como única prova: mudanças manuais podem não constar nele.
- TASKS.md registra implementação e testes isolados, T07 ainda com metas de desempenho pendentes e T13 sem aplicação de 0246+. A prova FP360 documentada é de outra organização sintética e não comprova os marcos do motor analítico.
- Não foi inspecionada uma sessão autenticada atual nem resolvido o destino efetivo do pool do processo Next. O código depende de SUPABASE_DB_URL; não se presume que toda configuração de runtime corresponda ao banco inspecionado.

## Falha de entrega

Preparação de código, prova em banco isolado, demonstração em tenant sintético e disponibilidade no tenant do proprietário foram tratadas sem um fechamento operacional comum. A sequência avançou para escala e autoridade de templates enquanto o percurso visível permanecia sem ativação. Os registros sustentam essa separação; não permitem quantificar retrospectivamente todo o consumo ou atribuir cada repetição a uma causa sem auditoria de execução.

## Percurso a fechar no plano existente

1. Confirmar o destino efetivo do runtime e reconciliar o delta de schema com o estado atual, incluindo permissões; preparar o pacote exato antes de pedir autorização operacional.
2. Fechar o mapa proprietário de campos FPJS: caminho de origem, tipo, presença/erro, destino, política de exposição e filtro. Preservar payload bruto, versões e distinção entre evento, identidade técnica e chegada.
3. Definir catálogo das páginas reais e a configuração entrada → página do formulário na organização alvo. Não fabricar páginas, vínculo ou cobertura histórica.
4. Provisionar apenas o delta autorizado e inserir dados pelo ingresso contratado. Fixture sintética e importação real são operações distintas e devem ser identificadas como tais.
5. Reconciliar banco → resposta da API → cockpit → canvas → Investigator na sessão alvo. Explicitar ausência de histórico/cobertura em vez de apresentar abandono como fato.
6. Integrar a IA às mesmas consultas e evidências. Conversa real, perguntas padrão e templates têm provas próprias; existência de componentes não as fecha.

T07 e T11 mantêm suas pendências registradas. Não ampliar refinamentos de performance/templates antes de fechar esse percurso, nem declarar os marcos M1–M3 completos. A escala de 250 mil não está comprovada; a ativação de uma fatia deve declarar esse limite.

## Destinos dos dados

| Camada | Destino | Responsabilidade |
| --- | --- | --- |
| Fonte preservada | agrelli_source.payload_artifacts, ingestion_receipts, source_records | Artefato criptografado, recebimento e referência de origem; não expor corpo protegido na UI |
| Extração | agrelli_source.extraction_runs, field_catalog | Versão de extração e catálogo de campos; registrar cobertura e campos desconhecidos |
| Identidade e evento | agrelli_identity.visitor_identities, fingerprint_events | Identidade técnica e ocorrência do provedor; não promover para pessoa/lead |
| Contexto | fingerprint_context_snapshots e famílias *_observations | Device, rede, geografia, sinais e demais observações com proveniência e estado |
| Chegada e atribuição | agrelli_journey.arrivals, arrival_evidence, arrival_context_revisions, attribution_observations | Relação observada com chegada/página e contexto; evento FPJS sozinho não cria chegada por inferência |
| Páginas — schema pendente localmente | agrelli_journey.sites, site_connection_bindings, page_definitions, page_versions, arrival_page_sources | Resolver as páginas e sua relação com as fontes |
| Análise — schema pendente localmente | agrelli_journey.analytics_configurations, analytics_fact_sets, analytics_runs, analytics_cursors | Política/versionamento, fatos congelados, resultados reconciliáveis e evidências paginadas |
| Projeções 360 | agrelli_analytics.events_360, observations_360, arrivals_360; MVs diárias | Consulta técnica e agregações 360; não equivalem automaticamente ao funil/coorte |

Campanhas, criativos e páginas dependem dos dados de atribuição coletados pelo CP e de sua ligação comprovada ao contexto. O Fingerprint não deve ser descrito como fonte universal desses campos. Chegada à página do formulário não significa envio Typeform, classificação DS/SQL ou conversão comercial.
