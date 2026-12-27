# T09 — apresentação isolada de respostas analíticas

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Presenter não comprova origem e valor da resposta live. Contratos delimitados: [J035](tasks/TASK-J035.md), [J036](tasks/TASK-J036.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Data: 2026-10-02. Estado: implementada e verificada em testes locais; integração, revisão independente e navegador pendentes. Owner: Jornada/frontend. Não fecha T09 nem M3.

## Contrato e integração

`app/app/journey/_components/analytics/analytics-answer-presentation.ts` exporta `presentAnalyticsAnswer(answer, labels, locale, t, labelsByRun?)`. `AnalyticsAnswerBlocks.tsx` recebe `answer: AnalyticsAnswer` do núcleo `lib/agent-engine/agent/analytics-contract.ts`, `labels: AnalyticsPageLabels`, `labelsByRun?: AnalyticsAnswerLabelsByRun`, `locale`, `t` e `onEvidence?: (reference: AnalyticsEvidenceReference) => void`.

`AnalyticsAnswerLabelsByRun` é `Readonly<Record<string, AnalyticsPageLabels>>`: o catálogo de rótulos pertence à execução citada. Quando fornecido, cada execução usada por bloco de métrica ou evidência deve ter uma entrada própria no mapa; ausência fecha todo o turno, sem aproveitar silenciosamente `labels` do contexto original. Um mapa por execução vazio continua fornecido e não habilita compatibilidade. Quando o mapa inteiro está ausente, a assinatura anterior usa `labels`. Entradas presentes mas sem rótulo de uma página mantêm o comportamento proprietário de `analyticsPageLabel` (identificador completo da página). Essa resolução é apresentação de metadata reautorizada pelo servidor, não autorização frontend.

O componente não busca dados nem resolve autorização. O servidor deve reautorizar todos os resultados citados antes de liberar resposta ou histórico e antes de carregar evidência, incluindo retenção/tenant/ator. O callback recebe run e seleção completos; o root conecta o fluxo existente de investigação na integração posterior. A ausência de callback desabilita a ação.

O presenter confere referências fechadas, resultado T01, identidade da execução, segmento de página completo, igualdade entre valor materializado e valor DTO e pertença da seleção às referências de evidência da resposta. Execução ausente, duplicada, tenant inconsistente, página ausente, seleção inválida ou valor divergente oculta conservadoramente todo o turno, inclusive narrativa. Essa conferência não comprova autoridade, retenção vigente ou verdade semântica de texto.

Taxa usa `Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 })`, sem recalcular taxas. Numerador e denominador vêm do mesmo segmento e execução citados. Contagens mantêm zero; valores nulos mostram indisponibilidade. Tempo permanece em milissegundos com amostra de episódios maturados alcançados com relógio compatível. Qualidade mostra chegadas examinadas, prefixo, corte e inclusão de chegadas sem data; não mistura grão de chegada e episódio. Proveniência mostra execução citada, período, fuso, corte, modo de conhecimento, janela, política, relógio, alvo, cobertura e watermark disponível. Comparação por páginas não recebe significado de clique ou conversão.

Interpretação não verificada, hipótese não verificada e esclarecimento são blocos distintos. O texto de compatibilidade `answer.text`, que pode conter caminhos técnicos, nunca é renderizado. Texto de blocos e labels de catálogo são filhos React simples; nenhum HTML ou Markdown é executado. Identificadores/proveniência continuam dados, não chaves de tradução.

## Packet i18n para owner D

Convenção ativa: frases PT como chaves de `t()` em `lib/i18n/dicionario.ts`; idiomas de `lib/i18n/idiomas.ts`: `pt-BR` (padrão) e `es`. Nenhum dicionário ou provider foi editado nesta fatia. Todas as frases abaixo precisam ser verificadas/inseridas pelo owner D no dicionário existente, sem namespace novo. A listagem é uma entrega de dependência, não prova de tradução espanhola completa:

- Abrir evidências citadas
- Alcance observado entre páginas não equivale a clique ou conversão.
- Alcançaram o alvo / episódios maturados avaliáveis
- Base temporal
- Chegadas
- Chegadas elegíveis · prefixo analítico e sem data
- Chegadas examinadas · prefixo analítico e sem data
- Cobertura da observação
- Cobertura de observação desconhecida
- Corte de conhecimento
- Dados disponíveis até
- Episódios com janela aberta
- Episódios maturados
- Episódios maturados avaliáveis
- Esclarecimento
- Execução citada
- Hipótese não verificada
- Horário de ocorrência do cliente
- Horário de ocorrência do provedor
- Inclui chegadas sem data
- Interpretação não verificada
- Limite da população de qualidade
- Limite da taxa
- Milissegundos (ms)
- Observação parcial
- Observação suficiente
- Período de entrada da coorte
- Proporção de episódios maturados avaliáveis
- Página de entrada
- Páginas da relação observada
- Resposta analítica
- Resposta analítica indisponível
- Seleção de evidências
- Tempo até o primeiro alcance · p50
- Tempo até o primeiro alcance · p90
- Todos os episódios
- Versão da política

Rótulos já existentes de cockpit, conhecimento, maturação, alcance e booleanos são reutilizados. Paridade deverá usar o gate AST do owner D e prova de idioma espanhol na tela integrada. Testes desta fatia provam fronteira `t()` e formatação PT/ES; translator sintético não prova conteúdo real do dicionário.

## Prova local e limites

Checks com `login:false` e `TEST_LOAD_LOCAL_ENV=false`:

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run app/app/journey/_components/analytics/analytics-answer-presentation.test.ts app/app/journey/_components/analytics/AnalyticsAnswerBlocks.test.tsx --reporter=verbose
TEST_LOAD_LOCAL_ENV=false pnpm typecheck
TEST_LOAD_LOCAL_ENV=false pnpm exec eslint app/app/journey/_components/analytics/analytics-answer-presentation.ts app/app/journey/_components/analytics/analytics-answer-presentation.test.ts app/app/journey/_components/analytics/AnalyticsAnswerBlocks.tsx app/app/journey/_components/analytics/AnalyticsAnswerBlocks.test.tsx
```

29 testes focados passam: caminhos de métricas fechados, percentual/denominador do segmento e run correto, ms/amostra, null/zero, qualidade e booleano, falha fechada de referências, quatro seleções tipadas no callback, ausência de callback, rótulos traduzíveis e HTML/Markdown como texto. O delta por execução prova A/B com a mesma chave de página e nomes diferentes, rótulos de alvo/entrada/evidência, callback B preservado, ausência de mapa B fechando o turno e compatibilidade somente sem mapa inteiro. Typecheck completo e lint focado passam. A primeira execução do typecheck detectou estreitamento insuficiente da união do núcleo, corrigido no presenter e repetido com sucesso.

Somente os quatro arquivos de código/teste acima e este documento foram criados. Núcleo, tipos T08, painel, workspace, página, cliente e dicionário estão fora da allowlist. Nenhum banco, invariant, provider, rede, instalação, servidor, commit ou integração foi executado. Sem evidência de navegador, runtime autenticado, produção ou escala. Revisão limpa e integração posterior pertencem ao root.
