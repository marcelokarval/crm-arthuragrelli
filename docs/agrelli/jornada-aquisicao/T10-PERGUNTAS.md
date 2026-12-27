# T10 — Catálogo candidato e preview

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Catálogo/preview candidato e promoção possuem gates separados. Contratos delimitados: [J037](tasks/TASK-J037.md), [J038](tasks/TASK-J038.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Esta fatia implementa um seam tipado de catálogo/execução, ainda sem integração UI/tool e sem promoção. O catálogo de servidor é `standardQuestionsCatalog`; o JSON documental preserva as seis intenções. Estado de cliente não altera disponibilidade ou estado.

`pages_to_form` executa a query analítica v1 pelo adapter confiável de `dispatchAnalytics` T06. Entrega o `AnalyticsResult` intacto e duas ordens de páginas separadas: volume de alcances maturados (`matured_reached`) e taxa maturada (`matured_rate`, denominador `matured_evaluable`). Taxas nulas ficam no fim; empate usa chave site/página/versão crescente. Não mistura episódios abertos com a taxa maturada, não atribui causalidade nem submissão à chegada. O grão implementado é episódio de entrada técnico, refinamento da intenção documental `technical_trajectory`.

Execução técnica determinística significa que o executor não usa LLM para calcular métricas. **Não significa promoção da pergunta como regra validada.** `candidate` é o único estado desta fatia. Mesmo run/query recebido do serviço conserva números e evidências; uma execução nova pode criar outro run e incorporar outros fatos. Reprodução histórica permanece propriedade do serviço de runs/retencão T06.

O request estrito aceita versão de catálogo/pergunta e `AnalyticsQuery`; rejeita tenant, estado, grant, SQL e propriedades adicionais. Dependências e dispatch são código servidor, nunca input. O wrapper fixa a organização da primeira autorização, repete autorização no dispatch e confronta organização/query/versões do resultado. Adapter T06 mantém autorização de conexão/funil e revalidação por operação. Esta unidade sintética não certifica RLS ou acesso real.

Cinco perguntas continuam indisponíveis com códigos explícitos: campanha requer catálogo resolvido e agrupamento (HMAC client_declared não resolve nome); contexto requer agrupamento/contexto aproximado; submissões requerem confirmação Typeform; vídeo requer intervalos observados; resultados comerciais requerem contratos de qualificação/temperatura/regra/instante. Filtros existentes não são groupby.

Promoção depende de revisão semântica independente, casos dourados/negativos, isolamento, custo/frescor T07, equivalência tela/API T08 e IA T09, com versões compatíveis. O modelo não certifica os gates. Sem agendamento, persistência de templates ou escrita comercial. T11 permanece proposta separada.

Prova local: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/standard-questions.test.ts` — 6 testes passaram, sem provider/banco/runtime. Casos: query/run/DTO sem LLM, cinco indisponibilidades, input forjado, tenant divergente/trocado, versões incompatíveis e catálogo sem autopromoção. Prova é de unidade com adapter sintético; integração e revisão independente permanecem pendentes.

## Delta de prova de ordenação

Após revisão independente, três regressões permanentes complementam a suíte: volume 8/100 versus 2/4 produz ordens A,B e B,A respectivamente; taxa nula de A fica depois da taxa zero de B; empate de volume e taxa retorna A,B mesmo recebendo segmentos B,A. As chaves esperadas são explícitas, e a primeira regressão também confere que o DTO preserva sua ordem original. Fixtures mantêm totais e relações consistentes.

Reexecução do comando unitário acima com `TEST_LOAD_LOCAL_ENV=false`: **9 testes passaram**; ESLint focado no teste passou. O código do executor permanece congelado. O aceite é da preparação catálogo/preview: não certifica integração T10, promoção, UI, provider, banco ou T11.

## Integração HTTP preparatória T10

O mesmo POST `/api/v1/acquisition/journey/analytics` compõe as operações existentes T06 com `standard_questions` e `preview_standard_question`. A primeira recebe somente `operation`; a segunda recebe `request` com `catalog_version`, `question_id`, `question_version` e `query`. Catálogo e perguntas futuras exigem autorização atual `agent` pelo adapter canônico da sessão. Nenhuma nova autenticação, endpoint, tool MCP ou operação comercial foi adicionada.

Contrato browser-safe: `standard-questions-transport-contract.ts`. Exporta `standardQuestionOperationSchema`, `standardQuestionsCatalogSchema`, `standardQuestionPreviewResponseSchema` e tipos correspondentes. A resposta usa o envelope `{data}` existente; preview contém `state`, `execution`, `result` e `presentation`. O resultado original T06 permanece intacto; ordens da apresentação são separadas. Falhas específicas de capacidade/compatibilidade usam `error.code=unavailable`, HTTP 503 e `error.details.reason`; a UI deve traduzir o motivo e não mostrar código interno. Os erros canônicos T06 mantêm seu mapeamento.

`standard-questions-transport.ts` valida a união na borda e delega operações T06 sem modificar seu motor/dispatcher. O catálogo não faz query nem invoca LLM. O preview resolve principal, fixa tenant e reutiliza `dispatchAnalytics`; request não promove estado nem declara autoridade. As seis intenções continuam candidatas.

Correção temporal autorizada: teste sintético usando `formatUtcMicroseconds` (o formato canônico T06) reproduziu rejeição de instantes equivalentes: 9 passaram/1 falhou. O executor agora normaliza somente `as_of`, `cohort.from` e `cohort.to` antes da comparação; diferenças reais de 1 microssegundo permanecem rejeitadas. Filtros, políticas, páginas, fuso, knowledge mode e ordem dos arrays não são normalizados/reinterpretados. DTO original não é reescrito.

Validação após integração: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/standard-questions.test.ts lib/agrelli/journey/analytics/standard-questions-transport.test.ts app/api/v1/acquisition/journey/analytics/route.test.ts` — **21 testes passaram**. ESLint nos arquivos T10 e rota passou. Programa TypeScript focal com opções do tsconfig: zero diagnósticos focais e nas dependências incluídas. Sem banco/provider/browser. A composição UI, equivalência browser e promoção continuam pendentes; conexão HTTP testada com dependências sintéticas não equivale a jornada real comprovada.
