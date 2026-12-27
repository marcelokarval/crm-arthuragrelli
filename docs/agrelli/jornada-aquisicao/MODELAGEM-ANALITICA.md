# Modelagem analítica — primeira camada da Jornada

Data: 2026-10-02. Estado: diagnóstico estático do checkout e desenho proposto; nenhuma migration ou consulta a dados privados executada nesta revisão. Implementação local FP360 previamente comprovada tem evidência própria; não foi revalidada operacionalmente aqui.

## 1. Ponto de partida

A composição validada em VISUAL.md pede um contrato numérico único entre cockpit, canvas, Investigator e IA. A base FP360 é fonte de fatos/contexto, mas não é ainda o motor de coortes/transições ilustrado. Evoluir por adição, sem apagar fontes, copiar pessoas ou reescrever migrations 0244/0245 já aplicadas.

## 2. O que existe no código

| Camada | Implementação inspecionada | Limite para a tela aprovada |
| --- | --- | --- |
| Fonte | provider_connections, payload_artifacts, ingestion_receipts, source_records, extraction_runs | Conservam recepção, corpo cifrado e derivação; não representam tráfego convertido. |
| Identidade/evento | visitor_identities, fingerprint_events, fingerprint_context_snapshots | Identidade técnica escopada; eventos podem não ter identidade/horário. Último snapshot não é histórico “como conhecido então”. |
| Contexto | field_catalog e dez famílias de observations | Filtro tipado por snapshot; não define entrada, trajetória ou avanço. |
| Chegada | arrivals, arrival_evidence, arrival_context_revisions | Chegada demonstrada; ligação a evento não implica navegação entre páginas. |
| Atribuição | attribution_observations | source/medium controlados e referência de campanha declarada; não equivale a cadastro resolvido de mídia. |
| Views | observations_360, events_360, arrivals_360 | Leituras correntes; arrivals_360 exige revisão de contexto via inner lateral join. arrivals sem contexto podem não aparecer nesta view, embora existam na tabela. |
| MVs | fingerprint_event_360_mv, arrival_360_mv | Agregados diários UTC por recebimento; sem coorte, transição, taxa de avanço ou mediana de tempo entre etapas. |
| RPC explorer | agrelli_fingerprint_explorer_360_v1 | Totais no recorte completo, fatos paginados; apenas grãos fingerprint_event/arrival; janela máxima 31 dias no SQL. |
| Leitura legada | lib/agrelli/journey/persisted-read-model.ts | Até 500 observações/7 dias, processamento TS, pares consecutivos por identidade. Se truncada, remove agregados. Não é cálculo de conversão de coorte. |
| Contrato de grafo | lib/agrelli/journey/read-model.ts e fixture.ts | Schema e exemplo de grafo versionado já existem; não provam consulta populada por fatos360. Reconciliar antes de criar outro DTO. |

Fontes: [migration0245](../../../supabase/migrations/20261002120000_0245_agrelli_fingerprint_360.sql), [leitura legada](../../../lib/agrelli/journey/persisted-read-model.ts), [contrato de grafo](../../../lib/agrelli/journey/read-model.ts), [ingestão360](../../../lib/agrelli/fingerprint/360/ingest.ts).

Detalhes relevantes:
- Page_path em events_360 é null deliberadamente: página pertence ao contexto demonstrado da chegada, não a qualquer evento FP.
- arrival_context_revisions aceita lista fixa de seis caminhos no SQL; ingest.ts também valida allowlist. Expansão para todas as páginas requer contrato de resolução de páginas, não texto livre irrestrito.
- received_at de events_360 vem do snapshot selecionado; nova revisão pode mudar o dia contado pela view/MV. Para volume histórico de eventos, separar primeira recepção de atualização/enriquecimento. Isso é escolha semântica pendente, não afirmar que a recepção atual seja relógio imutável.
- Filtros atuais consultam observations_360 do snapshot, não todos os campos da chegada/atribuição. Dropdown de campanha da imagem não está automaticamente implementado pelo catálogo FP.
- Cobertura da extração é por run/snapshot; repetir essa cobertura por chegadas relacionadas não mede número de payloads únicos. Painel de qualidade precisa declarar grão próprio.
- Pares legados são sequência observada, não clique, sessão nem “tempo de decisão”. Não migrar rótulo do mockup sem corrigir semântica.

## 3. Quatro grãos obrigatórios

1. Evento FP: fato técnico do provedor.
2. Chegada: ocorrência em página/contexto sustentada por evidência.
3. Unidade de coorte: episódio de entrada definido por política versionada para analisar progresso. É derivado; não é uma nova fonte antes do FPJS e não é sessão do navegador por suposição.
4. Identificador técnico distinto: identidade no escopo autorizado, sem representar pessoas distintas.

O termo “trajetória” na imagem passa a significar a unidade 3 com definição exposta. Até implementá-la e validá-la, usar “observações/chegadas” nos consumidores atuais. Não renomear contagem de evento como trajetória.

## 4. Modelo lógico proposto por relação

Nomes abaixo são candidatos, sujeitos à reconciliação de schemas/owners; não são tabelas criadas.

| Relação | Uma linha representa | Chaves, vínculos e campos essenciais |
| --- | --- | --- |
| page_definitions | Página lógica do owner/site | organization_id, site_id, page_id, safe_label; não identificar página só pelo path global. |
| page_versions | Versão da página/variante | page_version_id, page_id, route_binding, validity; versão desconhecida não é adivinhada. |
| page_resolution_evidence | Resolução de contexto para página | arrival_context_revision_id, page_version_id nullable, resolver_version, status, evidence. Fonte original preservada. |
| funnel_versions | Definição publicada do funil | funnel_id/version, entry_policy, reentry_policy, time_basis, conversion_window, identity_scope. |
| funnel_steps | Predicado de uma etapa | funnel_version_id, step_id, predicate_version, typed_predicate. Layout separado. |
| analysis_runs | Execução reproduzível da consulta | query_hash, versões, período, as_of/data_through, policy, result_digest, coverage. Escopo/tenant autenticado. |
| cohort_entries | Entrada elegível sob política | run/generation, entry_id, anchor_arrival_id, scoped_identity, started_at, deadline_at, eligibility/status. Não duplicar chegada original. |
| cohort_arrival_memberships | Chegada associada a episódio | entry_id, arrival_id, relation/evidence, policy_version; política resolve reutilização e ambiguidade. |
| step_reach_evidence | Atingimento da etapa no episódio | entry_id, step_id, arrival_id, reached_at, rank, evidence; distinguir primeiro atingimento de repetições. |
| transition_evidence | Par observado sob regra | source/target arrival e steps, entry_id, transition_kind, delta, clock_quality, derivation_version. |
| cohort_outcomes | Resultado da entrada para alvo | reached, matured_without_observed_reach, pending_window, indeterminate; exclusão de elegibilidade registrada separadamente. |
| attribution_resolutions | Ligação autorizada a mídia | observed reference, scope/key version, campaign/ad/creative IDs, model/window/version, validity, evidence. Sem re-HMAC incompatível por conveniência. |

Cohort_entries/memberships/reaches podem começar como relações de consulta (CTEs/views), persistidas por run somente quando custo/reprodução justificarem. Não criar todas as tabelas antes de medir. Fatos de entrada continuam nos owners atuais. Granularidade lógica vem antes da escolha de materialização.

```text
provider_connection → evento FP → snapshot → observations
                          ↑
                  arrival_evidence
                          ↓
                       chegada → revisão de contexto → página resolvida
                          │                           → atribuição declarada
                          │
funil/etapas versionados ──┼── política/coorte/run
                          ↓
                    entrada elegível
                          │
            membership de chegadas / alcance de etapas
                          │
              pares observados + resultado da janela
                          │
     consulta semântica → canvas / cockpit / Investigator / IA
```

## 5. Política inicial recomendada — explícita e versionada

Para o primeiro funil analítico, usar uma entrada por identidade técnica escopada e versão do funil enquanto a janela estiver aberta; primeira chegada elegível ancora o episódio. Reentradas dentro dessa janela permanecem no mesmo episódio. Próxima chegada após o encerramento abre outro. Trata-se de política recomendada, não fato natural sobre o visitante.

Janela de 24 h nas imagens é fixture; manter configurável e só promover como padrão de negócio com decisão registrada. Carregar contexto anterior ao início do relatório para saber se uma chegada pertence a episódio já aberto. Buscar resultados até o prazo de cada episódio, mesmo após o fim do período de entrada do relatório. Não truncar ambos aos mesmos sete dias.

Identidade de partição usa organization + connection + visitor_identity_id; nunca somente HMAC textual solto. Sem identidade/vínculo suficiente, preservar chegada em volume e qualidade, mas não inventar ligação entre páginas. Sessões simultâneas/abas e horários iguais podem tornar sequência direta indeterminada; ID crescente não prova ordem temporal. Registrar gaps/qualidade de relógio e não usar recebimento como tempo de navegação silenciosamente.

Duas métricas independentes:
- Adjacência observada: próxima página não ambígua dentro do episódio; rótulo não afirma clique.
- Alcance eventual: etapa alvo atingida depois da entrada e antes do prazo, admitindo etapas intermediárias.

Um formulário pode pertencer a mais de uma análise de funil, mas somar essas análises como total global exige regra de deduplicação. Na comparação A/B da imagem, classificar cada entrada pela página âncora: classes exclusivas, A+B=total. Coortes arbitrárias podem se sobrepor e devem informar isso.

## 6. Métricas que alimentam a composição aprovada

| Elemento | Regra |
| --- | --- |
| Nó página | Mostrar contagem com grão rotulado: chegadas ou episódios ancorados; não trocar conforme conveniência. |
| Aresta A→Form | Episódios de A que atingiram Form segundo regra selecionada. |
| Taxa | Episódios que atingiram alvo / entradas elegíveis da mesma coorte e política. |
| Taxa maturada | Atingimentos entre entradas com janela encerrada / entradas com janela encerrada; não misturar numerador recente com denominador maturado. |
| Sem avanço observado | Janela encerrada, leitura suficiente para avaliar a regra e ausência de alvo observado; não prova ausência real de navegação. |
| Janela aberta | Pending explícito; pode haver avanço já observado, mostrado separadamente sem contaminar taxa maturada. |
| Intervalo até Form | Primeiro alvo válido menos âncora; p50/p90 somente de episódios convertidos com relógios compatíveis, informando n. Não é atenção ou decisão. |
| Qualidade | Contagens por falha de vínculo, página, relógio, extração e cobertura. Motivos podem se sobrepor; total excluído usa distinct ou precedência explícita. |
| Investigator | Fatos ordenados com origem, chegada, snapshot, resolução e regra que sustentam a associação. Não inventar identidade humana. |
| IA | Consulta exatamente esses contratos; insight aponta run/coorte/evidência. Não recalcula taxa por amostra do chat. |

No exemplo aprovado, todas as janelas estão encerradas, não há casos indeterminados dentro dos 1.000 elegíveis: 600=120+480, 400=40+360; 1.000=160+840. Os 80 registros sem vínculo suficiente estão fora da unidade de coorte e não devem ser simplesmente somados como “1.080 trajetórias”. Contagens são de grãos diferentes.

## 7. Semântica de filtros

Local do filtro é parte do contrato: contexto na entrada, contexto no alvo, qualquer momento do episódio ou estado atual. Exemplo: “mobile na entrada” difere de “teve observação mobile em algum ponto”. Preservar filtros no mesmo snapshot para atributos simultâneos; correlação por elemento de array exige suporte próprio.

Separar filtro de coorte (denominador), predicado de alvo (numerador) e segmento de comparação. Filtrar dataset inteiro por page=form antes de calcular taxa eliminaria as entradas e produziria denominador errado. A IA deve gerar AST com esses escopos, não lista indiferenciada de filtros.

## 8. Views e materialização

- Views de fatos: chegadas resolvidas/contexto e qualidade, sem descartar silenciosamente o que não pode entrar no funil; qualidade total pode precisar partir de arrivals com LEFT JOIN.
- Funções parametrizadas: formação de episódio, alcance, transições e coortes. Views não recebem parâmetros.
- MVs atuais preservadas para o significado atual de recepção, com rótulos claros.
- Agregados candidatos: fatos de página por dia, transições por política/dia, outcomes por coorte de entrada/versão. Não materializar cada combinação de filtro FP.
- Não somar percentuais, medianas ou distinct diários. Recalcular no grão correto ou usar estruturas agregáveis explicitamente contratadas; aproximações devem ser identificadas.
- Late arrivals, revisões e mudança de resolução exigem invalidar/reprocessar as coortes afetadas, incluindo intervalo anterior/posterior das janelas. Watermark de recepção não certifica completude do comportamento.
- Índices candidatos: organização/conexão/identidade/occurred_at/id, contexto por arrival e ordem de revisão, membership por entry, outcome por versão/coorte. Confirmar pelo plano de execução e cardinalidade real antes de aplicar.

## 9. Sequência de reconciliação

1. Fixar contrato de unidade de coorte, reentrada, sequência e relógio. Isso transforma “trajetória” em conceito computável.
2. Evoluir catálogo de páginas e separar recepção inicial de revisão; manter compatibilidade com allowlists e DTO v1.
3. Construir read model analítico FP360 com totais integrais, expansão paginada e cobertura. Reusar/reconciliar schema de grafo existente.
4. Validar casos: replay; duas chegadas/um evento; retorno à página; duas abas; empate de relógio; página/identidade desconhecida; entrada antes da janela; resultado depois do fim do relatório; caso pendente; vínculo corrigido tardiamente; conexão distinta; coortes sobrepostas.
5. Ligar composição aprovada e ferramentas de IA ao mesmo resultado; comparar cockpit/canvas/Investigator/tabela.
6. Medir volume representativo para escolher índices e materializações. Depois estender pelas fronteiras Typeform/vídeo/qualificação já documentadas.

Esta revisão define o delta analítico, sem reabrir o desenho de hits. Se uma associação não é demonstrável pelos dados disponíveis, o modelo deve exibir a lacuna; não fabricar eventos para completar o canvas.
