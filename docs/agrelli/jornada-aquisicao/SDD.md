# SDD — Jornada de Aquisição, canvas e IA evolutiva

Versão 1.0 · 2026-10-02 · Owner CRM/Jornada.
Este SDD registra o desenho da evolução; propostas e exemplos não provam runtime. [PRD](PRD.md) define propósito; a [entrada da Jornada](README.md) liga os contratos reconstruídos, as tarefas OpenSpec ativas e as evidências do [quadro predecessor](TASKS.md).

## 1. Autoridade e invariantes

Preservar [fase vigente](../fase-1-escopo-recuperacao-e-sequencia.md), [contrato FP360](../fingerprint-context-contract.md#evolução-360-autorizada--02102026) e [DESIGN](../../../DESIGN.md). O ADR de independência e o contrato de funções em `agrelli-governance` pertencem ao workspace pai; sem essas fontes, não inferir alterações de contrato. Não substituir contratos por mockups ou texto gerado.

Jornada unifica leitura; owners e entidades permanecem independentes. Captura bruta privada, fatos normalizados, projeções, semântica analítica e apresentação são camadas distintas. Identidade técnica não é pessoa, página do formulário não é submissão, score técnico não é intenção comercial. Preservar ausente/null/false/zero/erro e a qualidade dos vínculos.

## 2. Superfícies e estado compartilhado

Cockpit, canvas, tabela, Investigator e IA usam a mesma definição de consulta: organização autenticada, período, timezone, grão, identidade, sequência, janela de conversão, atribuição, filtros tipados, regras/versionamento e instante de conhecimento. Consulta retornada inclui as_of, data_through, cobertura, denominadores e truncamento. A URL não recebe PII; consulta salva tem ACL.

SelectionContext referencia definição de consulta e entidade/transição/coorte selecionada. CanvasViewState mantém posições, grupos, seleção, viewport e camada visível. Mudar layout não muda dados; mudar recorte invalida resultados dependentes. Respostas antigas não sobrescrevem consulta nova.

Esperado: grafo versionado de etapas/predicados. Observado: conexões demonstradas, inclusive ciclos. Processamento: DAG técnica separada. Nunca converter aresta desenhada em fato. Qualificação e temperatura são avaliações temporais por alvo e regra, não nós obrigatoriamente sucessivos.

## 3. Fluxo lógico da primeira camada

```text
FPJS + contexto demonstrável
  → recibo/artefato privado → extração tipada → evento e identidade técnica
  → evidência de chegada/contexto → transições demonstráveis
  → consultas/agregados → cockpit + canvas + Investigator + IA
```

Ingestão FP360 já possui entrega local própria; transições agregadas e o novo canvas precisam de implementação/prova. Fonte sem vínculo temporal suficiente permanece consultável na qualidade, fora de taxas que exijam trajetória. Sem hit confiável de saída, usar “sem avanço observado”, não abandono comprovado.

## 4. Contrato semântico das métricas

Cada métrica declara grão/chave distinta, numerador, denominador, eligibility, relógio, timezone, janela de conversão, relação direta/eventual, modelo de identidade, atribuição e versão, cobertura e maturação. Período de entrada da coorte difere de período de ocorrência do resultado. Reaplicação legítima difere de replay. Agregados diários de distinct não são somáveis como pessoas únicas.

Comparação usa definições compatíveis; classes posteriores não reescrevem o estado na época. Custos vêm de mídia em grão próprio; joins não duplicam spend. Vídeo requer intervalos observados, deduplicação e distinção entre posição máxima, tempo reproduzido e tempo único. FPJS não fornece implicitamente essa telemetria.

## 5. IA: três trilhas coexistentes

### 5.1 Conversa exploratória

Linguagem natural → resolução de intenção no catálogo → plano declarativo tipado → validação/autorização → execução por ferramentas → resultado com evidências → narrativa/relatório. Aceitar perguntas inéditas combinando dimensões e operadores autorizados. Quando um termo não estiver definido, explicitar interpretação ou solicitar definição se ela alterar materialmente a resposta. Falta de campo ou ferramenta gera lacuna, não dado inventado.

A IA pode propor comparação, relatório e visão do canvas usando resultados autorizados. Texto de fonte, resposta de formulário e conteúdo de nó são dados não confiáveis, nunca novas instruções de ferramenta. Nenhuma execução arbitrária de SQL, JS ou React proveniente de prompts/templates.

### 5.2 Perguntas padrão e determinização

Catálogo de perguntas possui ID/versão, parâmetros, grão, métricas, filtros permitidos, maturação, fonte e estado. [Catálogo inicial](default-questions.json) não é lista exclusiva do que a IA pode perguntar.

Ciclo: exploratory → candidate → validated → deterministic → deprecated. Para promoção: revisão semântica, casos dourados, negativos/limites, equivalência entre tela/API/IA, isolamento entre organizações, cobertura/frescor, determinismo e custo medido. Nova versão de regra/schema invalida ou revalida dependentes. O modelo não certifica sua própria resposta como regra de negócio.

Após promoção, mesma entrada + mesmos dados/versionamentos produz mesma métrica via serviço determinístico. Narrativa de IA é opcional e não muda números. Alterações nos fatos mudam resultados legitimamente; reprodução histórica exige snapshot/run/versionamento suficiente. Agendamento é outra autorização, não consequência de salvar pergunta.

### 5.3 Evolução autorizada do sistema

Objetos inicialmente elegíveis a proposta: filtros salvos, relatórios, perguntas padrão e templates declarativos de canvas. Extensões de schema, conectores, regras comerciais e código executável são classes distintas, com autoridade própria.

Autorização pode ser persistente e delimitada: autorizar uma classe de mudanças dentro de limites permite evoluções subsequentes sem repetir confirmação a cada ação. Deve especificar quem/tenant, objeto/IDs, operações, versão/base, ambientes, limites, validade/revogação e provas obrigatórias. Ausência de autorização para aplicar não impede gerar candidato revisável.

Ciclo: gerar candidato → validar schema/catálogo → resolver permissões no servidor → prévia/diff → testes/avaliação → aplicar somente dentro da autoridade efetiva → readback/auditoria → monitorar e reverter versão quando aplicável. Candidato nunca concede privilégios por declarar uma capability no próprio JSON. Autorização revogada ou versão base divergente impede aplicação e preserva candidato.

Publicar um relatório/template não equivale a mudar status comercial, escrever em produção, enviar mensagem, migrar banco ou instalar runtime. Essas operações seguem contratos/autorizações específicos. A IA é livre para raciocinar e propor; a execução usa o conjunto de capacidades efetivamente concedido pelo sistema.

## 6. Templates e schemas

[Schema de artefato v1](schemas/analysis-artifact.schema.json) define envelope mínimo de candidato: tipo, origem, versão, pergunta, recorte, consulta de catálogo, filtros e referências. Preview do canvas usa tipos de nós/arestas registrados, IDs semânticos e binding de consulta. Layout separado dos fatos. Nunca persistir JSX/código/segredo como template.

Validação JSON é estrutural. Validação semântica posterior verifica métrica existente, tipo de campo, operador, compatibilidade de grãos, coorte/denominador, referências, DAG somente quando aplicável, ciclo permitido em jornada observada, limites de complexidade e ACL. Schema válido não é artefato aprovado nem prova de implementação.

Registro de execução proposto: query_definition/version, parâmetros normalizados, policy_version, catalog_version, rule_versions, input_watermark, result_digest, evidence_refs, actor/model, status, erro e supersessão. Guardar somente conteúdo autorizado; dados brutos/PII não entram automaticamente em prompts ou evidência pública.

## 7. Dados e infraestrutura

Reutilizar fatos FP360 e entidades dos owners. Novas famílias lógicas candidatas: journey_definitions/versions, canvas_layouts, saved_views/cohorts, metric_definitions, standard_questions/versions, analysis_runs, insight_records, template_versions e capability_grants/references. Reconciliar mecanismos existentes antes de criar tabelas. Avaliações de qualificação/temperatura têm alvo, effective_at, recorded_at, regra, origem e supersessão.

Postgres/Supabase é o caminho de origem das consultas parametrizadas e agregados. No [DEV nativo](../plataforma/README.md#dev-nativo-em-pglite), qualificar os consumidores sobre a DataPort tipada em PGlite pela [paridade por capacidade](README.md#paridade-por-capacidade), sem transpor o adapter de origem por reflexo. MVs só para recortes recorrentes medidos, com watermark e refresh consistente. Não materializar o produto cartesiano dos filtros. React Flow recebe grafo agregado limitado, expande grupos sob demanda; não renderiza cada evento da base. Reutilização da biblioteca já presente não implica reutilizar regras de execução do editor de follow-ups.

## 8. UX e visualização

Base visual 01 validada em 02/10/2026: seguir o [registro de composição e evolução incremental](VISUAL.md#decisão-humana--base-evolutiva-validada). Preservar canvas predominante, painéis contextuais e composição de cockpit/Investigação. IA conversacional, perguntas padrão e templates são complementares e permanecem no escopo; imagem 02 não substitui a estrutura aprovada. Novas imagens usam a referência original e registram mudanças. Dados verificados substituem fixtures somente sob autorização e com proveniência explícita.

Sidebar global conforme DESIGN. Controles de cockpit/canvas/Investigação são locais à Jornada. Mostrar filtros ativos, seleção, qualidade e atualização. IA abre painel contextual e preserva histórico/recorte de cada resposta; mudar filtro atual não reescreve uma resposta anterior. Ações: abrir evidência, comparar, salvar análise, propor template. Estados proposto/validado/determinístico são identificáveis.

Camada 1 termina visualmente na chegada à página do formulário. Dimensões futuras não aparecem com números fabricados ou botões que pareçam integrações ativas. Conceitos usam exemplos sintéticos rotulados; não substituem testes de navegador.

## 9. Critérios de aceite

- Uma consulta reconciliada em cockpit, canvas, tabela, Investigator e IA.
- Seleção e retorno preservam filtros; paginação não altera totais.
- Replays, vínculos ausentes, janela não maturada e alterações de regra têm provas próprias.
- IA exploratória continua funcionando fora das perguntas padrão dentro do catálogo permitido.
- Pergunta promovida executa sem LLM para produzir métricas; narrativa opcional mantém números.
- Template inválido/referência inexistente/operação não autorizada é rejeitado; nenhuma aplicação por capability autodeclarada.
- Aplicação autorizada registra diff, versão e readback; revogação e concorrência testadas.
- Grafo representativo testado em performance, teclado, mobile e visual; dataset pequeno não comprova escala.

## 10. Pendências explícitas

Permanecem pendentes as definições DS/SQS e critérios exatos MQL/MQLS/SQL, fontes de vídeo e seus contratos e a ativação das capacidades futuras. Para a camada 1, grãos, janelas e relógios foram fechados no [contrato analítico](CONTRATO-ANALITICO.md); retenção e reprodução usam configurações explícitas e conjuntos factuais imutáveis conforme [T05](T05-PERSISTENCIA.md), sem TTL de negócio inferido. Acesso analítico exige papel agent revalidado e isolamento por organização conforme [T06](T06-API.md). Histórico pessoal e evolução autorizada de templates permanecem sujeitos aos gates T09/T11 do [plano](TASKS.md). Implementação e testes em banco descartável não significam ativação no banco existente.

## Revisão analítica do checkout

A [modelagem analítica](MODELAGEM-ANALITICA.md) confronta fonte360, leitura legada, coortes, transições, filtros e MVs com a composição aprovada. Políticas recomendadas permanecem propostas até implementação e prova; não considerar schema/fixture de grafo como motor analítico ativo.
