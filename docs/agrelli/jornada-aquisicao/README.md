# Jornada de Aquisição — especificação de produto

> **[DEV nativo em PGlite](../plataforma/README.md#dev-nativo-em-pglite)** — Reaproveitar o dashboard sem importar dados ou contas. Para a Jornada, seguir [paridade por capacidade](#paridade-por-capacidade); SQL, packets e recibos de origem preservam somente seus recortes datados.

Formalização de 02/10/2026 solicitada pelo proprietário. Visão registrada e composição visual 01 validada como base evolutiva; implementação por capacidades, sem presumir integrações futuras ativas.

**Retomada:** [tarefas ativas `concluir-jornada-aquisicao`](../../../openspec/changes/concluir-jornada-aquisicao/tasks.md). Para o mapa por ID, localizar `reconstruir-baseline-jornada-aquisicao` e seu `design.md` em mudanças ativas ou no archive após o fechamento. Os caminhos canônicos após sync estão na [entrada OpenSpec](../../index.md#execução-agrelli-no-openspec).

- [PRD](PRD.md): propósito, experiência e fronteiras.
- [Modelagem analítica: estado atual e delta da camada 1](MODELAGEM-ANALITICA.md).
- [Contrato analítico implementado e limites](CONTRATO-ANALITICO.md): schemas/helpers T01; adapters e integrações seguem o DAG.
- [Fontes históricas, relógios e versões de páginas](T02-FONTES.md): prova original de T02 em banco descartável. O [recibo J021, de 03/10/2026](TASKS.md#j021--aplicação-concluída-após-autorização-adicional-2026-10-03), registra a aplicação local de cinco deltas (0246/0247/0248/0251/0252) para o motor, com catálogos vazios e sem ingestão.
- [Coortes e episódios](T03-EPISODIOS.md) e [alcances e resultados](T04-RESULTADOS.md): semântica e provas em PostgreSQL descartável.
- [Filtros e agregação](T05-FILTROS.md): [persistência e reprodução](T05-PERSISTENCIA.md) verificadas originalmente em banco descartável. A aplicação limitada de J021 não comprova execução ou reprodução de um run no tenant alvo.
- [API e ferramentas](T06-API.md) e [evidências paginadas](T06-EVIDENCIAS.md): núcleo integrado verificado em PostgreSQL descartável. Após J021, ainda faltam as provas de catálogo cadastrado, execução e paginação na sessão alvo (J026–J028).
- [Descoberta de configurações](T06-CONFIGURACOES.md): isolamento do catálogo verificado em banco descartável, sem provisionamento ou configuração padrão. A sessão local posteriormente retornou `200/items=0`; esse resultado não encerra J026.
- [Apresentação da composição](T08-APRESENTACAO.md) e [paridade de idioma](T08-I18N.md): componentes e tradução foram verificados com dados sintéticos. O [fechamento local do redesign](../../testing/user-journey-map.md#agrelli--redesign-frontend-integrado-fechamento-local) registra as provas de frontend posteriores e o alcance de cada recorte.
- [Integração da página principal](T08-INTEGRACAO-PAGINA.md): à prova inicial de composição e autorização sucedeu a verificação da Jornada real vazia em sessão local, com as quatro regiões e sem grafo ou run fabricado (J050, AS.6 do mapa de testes). O fluxo com configuração, dados e run no tenant alvo segue pendente (J022–J033).
- [IA conversacional](T09-IA.md): núcleo com referências verificáveis e [persistência pessoal](T09-PERSISTENCIA.md) revisados; canal e provider em integração.
- [Desempenho](T07-PERFORMANCE.md): piloto e diagnóstico controlado, sem aceite de escala.
- [Fixture analítica sintética](examples/analytics-golden-v1.json): referência de 1.000 episódios, com agregados e exemplos; JSON de quatro espaços.
- [Inventário estático verificado](T00-INVENTARIO.md): consumidores e fronteiras atuais.
- [SDD](SDD.md): contrato de desenho, dados, consultas e evolução assistida por IA.
- [Quadro de origem e contratos J](TASKS.md): versão 4, IDs, trilha de aceite e referências; T00–T13 são pacotes históricos. Preservar execução sequencial das tarefas funcionais, sem agentes ou comunicação entre sessões, e reaproveitar provas válidas sem confundir preparação com disponibilidade no tenant alvo.
- [Schema de artefato analítico](schemas/analysis-artifact.schema.json) e [exemplo sintético](examples/camada-1.json).
- [Perguntas padrão](default-questions.json) e [execução candidata](T10-PERGUNTAS.md): `pages_to_form` calcula a prévia sem LLM. À prova inicial sucedeu a [integração local de HTTP, cliente e UI](T08-INTEGRACAO-PERGUNTAS.md), verificada com entradas sintéticas. Permanece `candidate`, sem prova operacional no run alvo ou promoção (J037/J038); as demais perguntas seguem indisponíveis com motivo.
- [Propostas visuais](VISUAL.md): primeira camada FPJS até chegada ao formulário.
- [Skill local](../../../.agents/skills/agrelli-jornada-aquisicao/SKILL.md): procedimento para agentes de desenvolvimento.
- [Visão arquitetural antecedente](../../architecture/agrelli-jornada-canvas.md).

Precedência: ADR aceito → contratos proprietários e SDD aplicável → especificações de execução → evidências. Este pacote detalha a visão autorizada, preserva DESIGN.md e não revoga a fronteira operacional de Typeform/CRM/produção. Divergências de contrato devem ser reconciliadas na fonte.

## Paridade por capacidade

A [matriz F2.10 da Plataforma](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#matriz-de-paridade-da-jornada-para-f210) identifica recibos sintéticos separados de FP v1, FP360, catálogo/run/preview, evidências/paginação, conversa e visões/M3. Cada recibo vincula a entrada exercitada, versão, candidato/composição, autoridade, esperado, negativas e limites. A Plataforma não depende de aceite da Jornada ou visual para qualificar suas interfaces.

J022 pode preparar sem esses recibos. Para operação, a Jornada consome a prova pertinente e produz readback no próprio alvo e sessão autorizados, conforme o [contrato ativo](../../../openspec/changes/concluir-jornada-aquisicao/design.md#autoridade-e-alvo). A Identidade Analítica usa J023/J026–J031 para alegar apresentação alimentada somente com alvo, candidato/DTO, configuração, recorte/run, seleção e fatos comparáveis e prova no navegador. `200/items=0`, negação, fixture e run alimentado são provas distintas. A disposição Visual 1.2 condiciona apenas alvo atingido ou de proveniência incerta; o gate visual não condiciona a operação J.

## Testes sintéticos sem ambiente protegido

Na raiz do CRM, antes do Vitest, executar `TEST_LOAD_LOCAL_ENV=false node scripts/check-test-env-isolation.mjs`. Conferir `envDir: false` e ausência de tentativas de ler arquivos protegidos; desligar só o setup do runner é insuficiente. O guard verifica as duas configurações conhecidas, não limpa o ambiente herdado nem substitui o sandbox. Limitar a execução autorizada aos arquivos de teste declarados, sem E2E/seed ou banco real por conveniência.
