# Jornada de Aquisição — cockpit, canvas e investigação integrada

Data: 2026-10-02. Owner: CRM / Jornada Agrelli.
Estado deste registro: visão ampliada e arquitetura proposta em 02/10; Insoftex foi selecionado como referência de inspiração. Para capacidades já implementadas no checkout, gates e trabalho restante, seguir o [pacote Jornada](../agrelli/jornada-aquisicao/README.md). A proposta não amplia a autorização de importação ou produção. O [DESIGN.md vigente](../../DESIGN.md) rege a composição e a sidebar.

## 1. Intenção e alcance

Jornada é o espaço contínuo de análise da aquisição, comportamento, inscrição, qualificação e evolução comercial. Cockpit, canvas, investigação individual e comparação de coortes são formas de explorar os mesmos fatos e recortes. Lead Investigator integra a Jornada; antes de vínculo confirmado, investiga um identificador técnico e conserva essa identificação explícita.

A primeira trilha Fingerprint já entregue é fundamento desta experiência. O limite operacional atual pré-formulário não delimita a visão de produto completa. A ampliação documental não ativa ingestão Typeform, criação de contatos, classificação comercial ou envios.

Entradas normativas e evidências:
- Referências do workspace pai, não distribuídas no clone: `agrelli-governance/architecture/decisions/0001-deskcomm-centered-independent-projects.md` e `agrelli-governance/contracts/supabase-functions.md`. Confirmar com o owner antes de inferir contrato transversal. CP continua independente, por contrato; a visão não exige novos imports nem acesso cruzado ao banco.
- [Fase vigente](../agrelli/fase-1-escopo-recuperacao-e-sequencia.md).
- [Modelagem 360](../agrelli/fingerprint/modelagem-360-dag-2026-10-02.md) e [entrega local](../agrelli/fingerprint/entrega-360-2026-10-02.md).
- [Discussão histórica de apps e classificação](../agrelli/discussion-sequencia-apps-e-organograma.md): descreve MQL/MQLS, temperatura, rotas e elegibilidade SQL; não prova essas integrações ativas, nem prevalece sobre contratos atuais.
- [DESIGN.md](../../DESIGN.md): sidebar unificada e header contextual.

## 2. Experiência integrada

Cockpit responde onde estão volume, perdas e resultados. Canvas permite explorar por onde os grupos passam. Investigator mostra quais fatos sustentam a trajetória individual. Comparação responde como coortes diferem. Insights apresentam achados com evidência clicável e limites.

Trocar de visualização mantém consulta, filtros, janela, grão, modelo de atribuição e seleção. Abrir investigador em painel lateral preserva posição/zoom do canvas; abrir uma visão ampla mantém caminho de retorno. Link reproduzível identifica definição/versionamento do recorte, sem PII na URL.

```text
+--------------------------------------------------------------------------------+
| Jornada / Aquisição   Período | Coorte | Comparar | Salvar visão | Qualidade     |
| Cockpit   [Canvas]   Investigar   Comparações   Insights                         |
+-------------------+--------------------------------------+---------------------+
| CAMADAS / BUSCA   | Campanhas -> Páginas -> Vídeos       | SELEÇÃO             |
| Aquisição        |                |          |          | Etapa / conexão     |
| Comportamento    |                +-> Formulários      | Volume / taxa       |
| Inscrições       |                       |              | Tempo / denominador |
| Qualificação     |                 Submissões           | Segmentos / perdas  |
| Temperatura      |                       |              | Abrir registros     |
| Comercial        |                Qualificação          | Investigar trajetória|
|                  |                       |              | Evidências e IA     |
| Expandir grupos  |                Evolução comercial   |                     |
+-------------------+--------------------------------------+---------------------+
| Minimap / zoom / caminho selecionado / atualização / cobertura / truncamento    |
+--------------------------------------------------------------------------------+
```

Representação conceitual: não afirma implantação nem ordem universal dos eventos. Vídeos podem estar antes, dentro ou depois de formulários conforme a experiência real. Sidebar principal do CRM continua única; o painel de camadas é ferramenta contextual do canvas.

## 3. Três significados distintos de grafo

1. Desenhado: funil esperado, etapas e critérios versionados pelo operador. Aresta manual descreve hipótese/definição; nunca cria conversão observada.
2. Observado: agregação de transições demonstradas. Tem retornos, desvios, saltos e múltiplas entradas. Uma pessoa pode passar por vários funis. Não precisa ser DAG.
3. Processamento: dependências de ingestão, normalização, projeção e agregação. Este pode ser DAG e pertence à operação técnica.

Na interface, modos explícitos Desenhar / Explorar / Comparar. Sobrepor esperado e observado requer legenda; previsto sem dados continua sem dados. Mover nós altera disposição visual, não fatos, atribuição ou status. Salvar definição analítica não publica automação.

## 4. Entidades, dimensões e história

| Dimensão | Fatos e relações necessários | Regra |
| --- | --- | --- |
| Aquisição | Canal, campanha, conjunto, anúncio, criativo, página/versão | Custos em grão próprio; joins não multiplicam spend. Nomes só quando resolvidos por fonte autorizada. |
| Comportamento | Chegada, página, clique, playback, progresso e intervalos | Evento FP não demonstra todos esses fatos. Cobertura do coletor deve ser comprovada. |
| Formulário | Formulário/versão, início quando disponível, submissão/response | Página do formulário, formulário aberto e submissão confirmada são etapas distintas. |
| Application | Ocorrência confirmada, origem e respostas autorizadas | Replay não duplica; reaplicação legítima preserva nova ocorrência. |
| Identidade | Identificador técnico, vínculo, contato e evidência temporal | Sem vínculo demonstrado, não inferir pessoa. Desvinculação e correção são rastreáveis. |
| Qualificação | Avaliação, classe, regra/versão, evidência e vigência | MQL/MQLS/SQL e outras siglas dependem do dicionário de negócio. Não constituem automaticamente uma escada. |
| Temperatura | Avaliação FRIO/MORNO/QUENTE, autor/modelo, regra e vigência | Independente da classe de qualificação; pode mudar ao longo do tempo. |
| Rota comercial | Destino, oportunidade, etapa e resultado | Rota, pessoa, Application e negócio não são a mesma entidade. |

DS e SQS não tiveram definição canônica localizada nesta inspeção. DS não será automaticamente traduzido para downsell ou desqualificado; SQS não será corrigido silenciosamente para SQL. O usuário citou SQS e SQL: registrar ambos como termos a reconciliar. A documentação histórica menciona MQLS, mas critérios exatos precisam apontar para regras proprietárias versionadas.

Cada avaliação futura preserva alvo (Application, contato ou negócio conforme contrato), effective_at, recorded_at, origem, versão da regra, justificativa e supersessão. Consultas distinguem estado na época do fato e conhecimento atual. Uma classificação posterior não altera retroativamente o funil histórico por padrão.

## 5. Perguntas e métricas

| Pergunta | Numerador / denominador propostos | Condições de interpretação |
| --- | --- | --- |
| Página que mais leva ao formulário | Trajetórias elegíveis que atingem o formulário / trajetórias que entraram na página | Mostrar volume e taxa; janela de conversão, identidade e relação temporal explícitas. |
| Formulário que mais gera envios | Submissões confirmadas ou trajetórias com envio / entradas ou inícios elegíveis | Escolher grão; não dividir Applications repetidas por pessoas sem explicitar. |
| Formulário associado a mais visualizações de vídeo | Trajetórias com reprodução depois do formulário / trajetórias elegíveis dessa coorte | Informar se após acesso, início ou envio; associação não comprova causalidade. |
| Retenção de vídeo | Segundos únicos observados, cobertura %, marcos 25/50/75/90 e conclusão | Separar tempo reproduzido, tempo único e maior posição alcançada. Seek não prova tempo assistido; replays não dobram cobertura única. |
| Campanhas com mais DS/SQL/MQL etc. | Entidades qualificadas sob regra explícita / entidades elegíveis atribuídas | Mostrar quantidade, taxa, maturação e cobertura de classificação. Sem classificação é desconhecido. |
| Campanhas com mais quentes | Avaliações quentes no instante escolhido / avaliados elegíveis | Informar regra, instante, avaliações ausentes e evolução de temperatura. |
| Melhor retorno de mídia | Gasto no grão reconciliado / resultado válido atribuído | Modelo/janela de atribuição explícitos; custos não disponíveis não viram zero. |

Cada métrica declara grain, distinct_key, numerator, denominator, time_basis, timezone, conversion_window, sequence_policy (direta ou eventual), identity_mode, attribution_model/version, eligibility, coverage, rule_version, as_of e data_through. São campos de contrato propostos, não RPC existente.

Coortes recentes podem ainda converter; separar abandono comprovado, não avanço observado e janela não maturada. Tráfego sem tracking/consentimento ou com vínculo ausente afeta cobertura. Denominadores adjacentes só formam um funil quando a mesma coorte e as regras de sequência são compatíveis. Ramos sobrepostos não somam necessariamente 100%.

## 6. Canvas de grande escala

Não desenhar centenas de milhares de ocorrências como nós individuais. O banco conserva os fatos; o canvas recebe agregações e expande sob demanda.

- Nível 1: canais/funis e macroetapas.
- Nível 2: campanhas, páginas, vídeos e formulários dentro do caminho escolhido.
- Nível 3: transições e distribuição de qualificação/temperatura da coorte.
- Nível 4: trajetória individual no Investigator, com fatos paginados.
- Agrupar/recolher, focar vizinhança, buscar nó, fixar caminho, ocultar camadas e comparar coortes.
- Limites de nós/arestas por consulta, cache por versão/tenant, cancelamento de consultas antigas e indicação de truncamento. Outros/agrupados sempre quantificados.
- Layout manual salvo separado da definição semântica. Auto-layout é decisão adicional, não recurso analítico entregue pelo React Flow.
- Acessibilidade por teclado e alternativa tabular; no celular, resumo/lista e detalhe priorizados sobre um canvas gigantesco.

React Flow é adequado à interação: nós/arestas personalizados, zoom, seleção e agrupamentos. O projeto já declara `@xyflow/react` ^12.11.6 e usa a biblioteca em `app/app/ai/followups/[id]/_components/FlowCanvas.tsx`. Reusar padrões visuais/comportamentais avaliados, sem acoplar o grafo de automação ao modelo analítico. A biblioteca não fornece nossas métricas, identidade, atribuição nem regras de negócio.

Alternativas: cards estáticos têm baixa complexidade, mas limitam exploração; React Flow existente oferece composição e interação com custo moderado de estado/layout; infraestrutura dedicada de banco de grafos adicionaria operação e duplicação sem necessidade demonstrada. Recomenda-se React Flow com Postgres/Supabase e medição antes de outra infraestrutura.

## 7. Persistência e leitura propostas

| Família lógica proposta | Papel |
| --- | --- |
| journey_definitions / versions | Funil esperado, etapas, predicados e vínculos tipados versionados. |
| journey_canvas_layouts | Posições, grupos, viewport e preferências; independente dos fatos. |
| journey_saved_views / cohorts | AST de filtros autorizados, comparações, grão e parâmetros de métricas. |
| qualification_assessments / temperature_assessments | Histórico de avaliações por alvo e regra, evitando sobrescrever fatos. |
| journey_analysis_runs / insight_records | Consulta reproduzível, versões, achados, evidências e limites. |

Nomes são candidatos para reconciliação com o schema existente antes de migrations. Não criar outra tabela de pessoa, resposta Typeform ou evento FP se o owner já existir.

Views relacionais compõem fatos normalizados, vínculos válidos e histórico. Consultas parametrizadas calculam recortes exatos. MVs agregam dimensões frequentes por dia/coorte/modelo com refresh e watermark; não materializar toda combinação possível de filtros. Distinct diário não é somável como pessoa única no período. Benchmark e EXPLAIN com volume representativo decidem agregados/indexação.

Resposta do canvas contém nós/arestas agregados, métricas tipadas, cobertura, semântica temporal e token de aprofundamento autorizado. RLS e autorização valem em cada expansão. UI, REST e IA consultam o mesmo serviço semântico. DTOs limitados, sem SQL livre ou raw indiscriminado.

## 8. IA integrada à exploração

Exemplo: “compare campanhas que geraram SQL quente após assistir a pelo menos 75% do vídeo”. O serviço resolve catálogo, regra, janela, ordem dos fatos e grão; solicita somente decisões ausentes que alterem materialmente a pergunta. IA propõe recorte e narra evidências, não inventa classificação.

Cada insight traz: conclusão, comparação/base, efeito absoluto e relativo, tamanho/maturação das coortes, cobertura, regra/modelo, evidência clicável, data e limitações. Distinguir descrição, associação, hipótese e efeito causal demonstrado. Ranking usa volume mínimo explícito e incerteza; busca exploratória em muitos segmentos precisa controlar falsos achados. Recomendação de IA não muda qualificação nem dispara ação automaticamente.

No canvas, insight destaca caminho e abre comparador/Investigator com o mesmo recorte. Anotações humanas e insights da IA têm autoria e histórico próprios.

## 9. Direção visual

[Insoftex — Conversion Funnel Analytics](https://dribbble.com/shots/27503641-Conversion-Funnel-Analytics-Dashboard-for-SaaS-Growth-Teams) é a referência escolhida para explorar hierarquia analítica, conversão e integração de insights. O cockpit unificado local fornece composição inicial; DESIGN.md governa marca, cores, sidebar e acessibilidade. Não copiar scores, números ou semântica de mockups como regras reais.

## 10. Sequência proposta e critérios de aceite

1. Consolidar dicionário de qualificação/temperatura/rotas e contratos de métricas. Produzir wireframes do cockpit, canvas, Investigator e comparação com uma mesma coorte sintética.
2. Provar canvas de leitura ligado à trilha FP360 atual: agregação, expansão, filtros, retorno da investigação e estados sem dados. Nada deve sugerir Typeform ativo.
3. Especificar fronteira Typeform e confirmação de Application; execução real depende de pedido específico. Versionar formulário, replay e reaplicação, identidade e qualificação.
4. Integrar vídeo e mídia conforme contratos/cobertura comprovados. Ativar métricas somente com fontes e denominadores válidos.
5. Acrescentar comparações e insights reproduzíveis; manter síntese e exploração sincronizadas.

Aceite: mesmo recorte produz números reconciliáveis em cockpit/canvas/tabela/IA; totais não dependem da página renderizada; cliques aprofundam sem perder filtros; regras históricas reproduzem classificações; submissão repetida não duplica; coortes recentes e dados desconhecidos aparecem corretamente; desempenho medido com distribuição representativa; navegação desktop/mobile/teclado comprovada.

## Fontes técnicas consultadas

- https://reactflow.dev/ — biblioteca e recursos de interação.
- https://reactflow.dev/learn/advanced-use/performance — custo de renderização e simplificação de grandes grafos.
- https://reactflow.dev/learn/advanced-use/computing-flows — recursos de fluxo de dados; não substituem contratos analíticos do backend.

## Formalização posterior na mesma data

O [pacote PRD/SDD e skill](../agrelli/jornada-aquisicao/README.md) detalha esta visão, incluindo conversa livre, perguntas padrão promovíveis a determinísticas e evolução autorizada de relatórios/templates. Esta proposta permanece como racional; o SDD concentra os requisitos de execução.
