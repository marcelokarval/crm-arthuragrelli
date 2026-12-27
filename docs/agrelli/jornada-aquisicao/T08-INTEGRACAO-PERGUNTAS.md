# T08 — perguntas padrão e comparação

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Preview de pergunta não equivale a promoção determinística. Contratos delimitados: [J037](tasks/TASK-J037.md), [J038](tasks/TASK-J038.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: implementação candidata de UI, cliente HTTP e controller. Backend T10 aceito preparatório pelo coordenador; não equivale a operação em banco ativo ou navegador.

## Contrato e fluxo

Consume schemas browser-safe de `standard-questions-contract.ts` e `standard-questions-transport-contract.ts` (SHA-256 deste último `a5a82428220d6e132643c6e878dafea77dd64642a39eb10b8f991509712fdf9a`). POST real ao endpoint analytics já existente: `standard_questions` e `preview_standard_question`. Não envia organização/papel/estado/promoção como autoridade. Cliente valida wrapper/schema, query equivalente com precisão temporal e namespace da resposta.

Catálogo traz seis definições: somente comparação por páginas pode calcular preview nesta versão. Cinco capacidades indisponíveis recebem labels e razões humanas tipadas/exaustivas; não há SQL, field livre, resposta fixa ou simulação. Catálogo não restringe conversa livre. Perguntas e comparação ficam após a composição principal; indisponíveis ficam em details nativo recolhível para manter canvas predominante. IA/canal/renderer de respostas permanecem nos owners separados.

Comparar exige configuração, período UTC/data de conhecimento, fuso e modo explícitos. Query deriva do draft vigente e dos filtros já aplicados; alterações não aplicadas do editor não são inferidas. Antes do preview, controller relê configuração autorizada, valida policy/pages/namespace e invalida reads do run anterior. Resultado aceito substitui a mesma `surface` usada por canvas, cockpit, contexto e Investigator; callbacks evidence/facts ficam vinculados a esse novo run. Metadados de comparação são separados do DTO e removidos ao trocar run/configuração/organização ou bloquear acesso.

Preview é apresentado como comparação calculada, sem exibir `candidate`, execution codes ou IDs de catálogo como conteúdo principal. Não promove regra/template nem alega causalidade. Ordem por volume usa somente `matured_reached` (episódios maduros que chegaram); ordem por taxa usa a taxa retornada, denominador `matured_evaluable`. Não significa todas as chegadas, total de entradas ou taxa de maturação. Valores null permanecem indisponíveis. `open_total`, `matured_indeterminate` e `open_indeterminate` aparecem separados; contagens/coortes não são recalculadas no presenter.

## Ciclo de vida e prova

Catálogo de perguntas possui AbortController/geração próprios, independentes do catálogo de configurações e das consultas. Consulta nova não cancela catálogo; troca de org/client/unmount cancela e invalida respostas atrasadas inclusive denied/error. Negação corrente oculta o run. Preview compartilha geração de query/evidence/facts: troca de configuração/consulta invalida preview e não admite retorno antigo com acesso negado sobre run novo.

Testes locais usam HTTP/fixtures explicitamente sintéticos com `TEST_LOAD_LOCAL_ENV=false`. Casos: schema/catálogo inválidos, tenant/query/metadados divergentes; ordens separadas e DTO preservado; null/volume maduro/denominador/abertos/indeterminados; query draft+VPNfalse aplicado; reautorização; callbacks para run novo; negado/expirado/indisponível; preview atrasado após troca; catálogo independente e crossnamespace success/denied/error. Mantém regressões I/P3/página e links de navegação. Checks e hashes finais acompanham o freeze ao root.

Allowlist: seis arquivos I, `AnalyticsStandardQuestions.tsx/test`, `standard-questions-presentation.ts/test` e este documento. Sem page/wrapper/P3/types/ContextPanel/dicionário/CSS/tokens/primitives/SQL/backend/canal/renderer IA editados. Sem env/PII/banco/browser/runtime/build/serviço/install/Git mutation. Revisão independente e reconciliação D antecedem gate operacional T07/T12.

Pendência futura T09: abrir evidência de resposta que cite run B requer reautorizar B, exibir proveniência B e oferecer retorno A; conversa permanece ancorada A. Não conectar onEvidence à seleção de A por inferência. Fora desta fatia.

## Textos PT para owner D após freeze

Lista de textos usados na nova superfície; inclui chaves existentes para facilitar reconciliação. Dados de páginas/campanhas, versões e IDs não são traduzidos.

- "Abertos indeterminados"
- "Agrupamento de contexto técnico e contexto aproximado indisponíveis."
- "Carregando perguntas padrão"
- "Catálogo resolvido e agrupamento de campanhas indisponíveis."
- "Comparar alcance das páginas de entrada"
- "Comparar alcance por campanha"
- "Comparar alcance por contexto técnico"
- "Comparar qualificação por campanha"
- "Comparações usam a configuração, o período e os filtros aplicados. Perguntas padrão complementam a conversa livre quando disponível."
- "Consultar intervalos observados de reprodução"
- "Consultar submissões confirmadas do formulário"
- "Episódios abertos"
- "Episódios maduros avaliáveis"
- "Episódios maduros que chegaram"
- "Intervalos observados de reprodução indisponíveis."
- "Maduros indeterminados"
- "Não disponível"
- "Ordem por taxa de alcance maduro"
- "Ordem por volume maduro"
- "Outras perguntas e disponibilidade"
- "Perguntas padrão"
- "Análise em validação. Confira a cobertura e as evidências do recorte selecionado."
- "Página de entrada"
- "Página desconhecida"
- "Qualificação, temperatura e regra histórica indisponíveis."
- "Recarregar perguntas padrão"
- "Submissões confirmadas do formulário indisponíveis."
- "Taxa de alcance maduro"
- "Volume conta episódios maduros que chegaram ao alvo. Taxa divide esse volume pelos episódios maduros avaliáveis; não mede causalidade."
