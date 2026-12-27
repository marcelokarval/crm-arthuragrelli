## Context

O quadro histórico (`docs/agrelli/identidade-analitica/TASKS.md`), o roteiro anterior (`docs/agrelli/identidade-analitica-migracao.md`) e o mapa de provas (`docs/testing/user-journey-map.md`) registram adoção local do Analítico, Sidebar 02, 03A e fechamento do recorte da missão 24fd8667. Seus anexos primários citados não foram localizados no CRM na preparação. A reconstrução irmã tem o mapa F/V/caixas; ali não há uma segunda tarefa para estas obrigações. Resolva os caminhos literais abaixo a partir da raiz Git do CRM, tanto antes quanto após archive; apenas os links internos são relativos a este arquivo.

## Goals / Non-Goals

Manter o plano residual com critérios positivos, controles negativos, dono e condição de retomada. Consumir os contratos de apresentação da reconstrução, mesmo após o archive, sem reproduzir seus requisitos. Preservar a dispensa histórica de backup e o recorte já verificado. Sem execução funcional ou intervenção operacional por este mandato.

## Decisions

- `1.1` qualifica documentalmente o harness; `1.2` tem a única disposição do incidente. Um ensaio novo demonstravelmente independente do ambiente atingido pode ser analisado sem exigir desfecho do incidente; operar o destino atingido ou de proveniência incerta exige antes `1.2` e mandato próprio. O relato de 03/10 não contém readback: não atribuir destino, extensão dos efeitos, reversão nem causalidade pela negativa da Jornada.
- `2.1` fecha exclusivamente a matriz funcional pendente do piloto. Prova de frontend hidratado e de operações simuladas continua útil; não se reexecutam testes apenas porque o quadro foi reconstruído. `2.2` prova resíduos de composição/acessibilidade e escopo de fachada/plataforma. O [aceite documental `2.3`](plan.md#task-23-aceite-da-ligação-visual-da-jornada) permanece no alcance de apresentação vazia histórica. AS.5/J049 distingue negação de origem em `saved-views/capabilities` de `list_configurations` com `200/items=0`; AS.6/J050 sustenta a composição vazia na rota autenticada. Fixture e negação do guard são outras classes de prova. Para ampliar a alegação, consumir do owner Jornada os readbacks J023/J026–J031 (ver `openspec/changes/concluir-jornada-aquisicao/plan.md` a partir da raiz Git): catálogo, run e ligação navegador–recorte–seleção–fatos, vinculados ao mesmo alvo, autoridade e candidato ou DTO comparável. Não reabrir `2.3` por falta da prova alimentada, nem tornar a prova visual entrada da operação J. A saída vazia pode compor fechamento estritamente visual em `3.2`, sujeito aos demais gates.
- `3.1` é censo e decisão de preservação/retirada, sem edição de código. Default Analítico e redirect do catálogo já são histórico; `legacy` é mecanismo com consumidor. Se o proprietário escolher retirada, a implementação e sua própria prova entram em nova fatia autorizada. `3.2` produz a verificação integrada e reconcilia as referências quando autorizado; não autoriza publicação. `3.3` tem decisão separada sobre instalação; `3.4` dispõe somente de resíduos da rodada a que o recibo se refere. A limpeza antiga e a dispensa não viram novas operações. Uma decisão explícita de não instalar admite disposição documentada sem falso sucesso operacional.
- A fase atual é planejamento. O ADR PGlite e a decisão sucessora (“Janelas e provas independentes”, `openspec/changes/consolidar-plataforma-agrelli/design.md`) definem DEV nativo no PGlite em pasta do projeto, com DataPort via socket Unix privado, sem produção anterior ou dados/contas a importar. Ensaios históricos servem de proveniência, não autorizam recuperar serviços legados nem instalar um segundo banco para QA. Prova de V07 na vitrine antecede T08-I pela Jornada; V09 confere a integração feita, e V10 revisa o conjunto de apresentação. Preservar o aceite histórico local de V06/V07/V09/V10 no seu alcance e o de V08 como acervo, sem usar a vitrine para suprir o run ou um recipiente estreito no desktop como prova de viewport móvel alimentado. Nenhuma prova visual autoriza efeito de domínio.

### Contratos de apresentação consumidos pelo residual

Após sincronização autorizada, as specs principais terão os caminhos da coluna esquerda. Até lá, consultar os deltas com os mesmos nomes sob `openspec/changes/reconstruir-baseline-identidade-analitica/specs/`, sem presumir promoção. Se a reconstrução já estiver arquivada, localizar seu pacote pelo nome de mudança; a revisão da execução fica vinculada ao candidato pré-archive correspondente.

| Spec principal após sincronização | Requisitos consumidos e tarefas residuais |
|---|---|
| `openspec/specs/agrelli-identidade-analitica-base/spec.md` | `BASE-MODO` por `3.1` (censo e rollback); `BASE-MARCA` e `BASE-COMPONENTES` por `2.2` (marca, controles e overlays residuais); `BASE-MODO` e `BASE-MARCA` por `3.2` (concordância de release, instruções e instalação). |
| `openspec/specs/agrelli-navegacao-analitica/spec.md` | `NAV-CATALOGO` e `NAV-FRAME` por `2.2` e `3.2` (alcance de destinos, autoridade, teclado e geometria nas provas e nas entradas documentais). |
| `openspec/specs/agrelli-vitrine-analitica/spec.md` | `VITRINE-ROTA` e `VITRINE-PROVENIENCIA` por `3.2`; `VITRINE-PROVENIENCIA` também delimita em `2.3` o que uma fixture demonstra. |
| `openspec/specs/agrelli-composicoes-analiticas/spec.md` | `COMP-INBOX` por `2.1` (contrato visual de entrada, sem substituir a prova funcional); `COMP-FAMILIAS` por `2.2`; `COMP-JORNADA` por `2.3`. |

## Risks / Trade-offs

| Risco | Tratamento |
|---|---|
| Runner amplo aciona imports com efeitos | 1.1 inspeciona configuração e fronteiras, não confia em nomes/flags; 1.2 conserva o caso operacional único. |
| Nova prova amplia o relato de frontend para domínio | 2.1/2.2/2.3 têm denominadores e recibos diferentes. `200/items0`, mock e screenshot não viram run real, realtime ou prova de permissão. |
| Diagnóstico de marca legado vira mudança de pixels sem evidência | 2.2 compara emissor/alias/seletor/consumidor por modo/tema; sem discrepância comprovada, não propõe correção da paleta. |
| A revisão usa estados desatualizados | Índices antigos dizem 224/64, 08A ou default legado. Após revisão documental autorizada, ambas as rotas de leitura chegam a DESIGN e ao contrato vigente; o registro histórico fica rotulado. |
| Evidência corre atrás de candidato em árvore compartilhada | Conferir fingerprints e base antes de executar; registrar exclusividade e alcance. Não atribuir build histórico aos bytes atuais. |

## Migration Plan

Nenhum deploy nesta etapa. Dependências internas estão no [plano](plan.md). O primeiro passo elegível de conteúdo é a qualificação documental do harness, somente com mandato de aplicação. Planejar recibos separados como entrada para revisão; rotular quando uma decisão ficou retida. `3.2` consome o alinhamento documental pela frente A e confirma a disposição indicada abaixo; não escreve nesses arquivos nem cria segundo dono. Sem o recibo de A, registrar a lacuna; não tratar o alinhamento como aceite geral de F7.3.

| Consumidor | Disposição esperada na rodada de alinhamento |
|---|---|
| `.changes/agrelli-piloto-analitico.md` e `.changes/agx-media-marca.md` | Os dois fragmentos lidos já indicam 03A. A deriva de 08A vigente é um contraste histórico, não discrepância atual nesses dois arquivos. A frente A ainda deve conferir todo o conjunto efetivo e a seção montada em memória, sem operar release: a coleta incorpora todos os fragmentos; 03A vigente e outra nota com 08A vigente não podem coexistir. Confirmar DESIGN §12 e `BASE-MARCA`, com marca explícita de instalação/organização preservada, e sinalizar a linguagem histórica de 08A no roteiro/piloto sem reescrever o relato de origem. |
| `docs/SETUP.md`, `docs/DEPLOY-CHECKLIST.md`, `docs/runbooks/agrelli-develop.md` | Conferir instruções de configuração, instalação/reversão e checklist com o fluxo vigente e `lib/env.ts`: distinguir `analytic-tenant` padrão, `legacy` como opção e alcance dev. A ratificação textual não prova execução, versão do alvo ou F7.4. |
| `docs/agrelli/vitrine-visual-publica.md` e `app/design-agrelli/gallery.json` | 95 é o censo inicial, 97/97 a prova histórica V08 e 99 a presença declarada e contada no manifesto atual. A aprovação dos exploded em F0.6/DESIGN supera a redação antiga “em avaliação”. Separar inventário e proveniência de correspondência dos assets, geometria exercitada e integração real; não extrapolar 97/97 para 99 nem capturas sintéticas para sessão alimentada. |
| `docs/index.md`, `docs/design-system/README.md`, `ARCHITECTURE.md`, `docs/agrelli/identidade-analitica/SDD.md`, `docs/testing/user-journey-map.md` e `docs/architecture/interface-por-vinculo.architecture.json` | Verificar que as entradas convergem para a regra vigente, o mapa distingue projeção de autorização e o registro datado continua histórico. Só ajustar aresta com divergência confirmada e dentro do escopo de A. |

**Catálogo → sidebar**: verificar papel, presets, destino/hub, cookie e foco. **DESIGN → shell, vitrine e páginas**: verificar 03A, 248/64, header contextual e owner único de padding. **Jornada → DTO/operacional**: distinguir a composição aprovada de autoridade sobre métricas, configuração, binds, run e provider. Guardas, acervo e testes ficam no checkout de origem.

## Open Questions

| Questão/entrada | Dono | Efeito e condição de retomada |
|---|---|---|
| Prova do incidente e autorização de apuração, separada de eventual remediação | Proprietário e coordenador da operação | Bloqueia `1.2` e instalações afetadas; fornecer decisão com alvo exato ou registrar permanência aberta. |
| Ambiente isolado e autorizado para prova funcional Inbox e ampliação visual | Responsáveis por QA Inbox/Visual e proprietário | `2.1`/`2.2` dependem de isolamento comprovado; fixtures locais e reuso histórico são insuficientes para ampliar o aceite. |
| Prova consumível de Jornada, sem duplicar J049–J055, J023/J026 | Owner Jornada | `2.3` pode registrar recorte vazio; só recibo compatível permite reivindicar integração com run. |
| Disposição de `legacy` e decisão de instalação | Proprietário | `3.1` recebe somente decisão após censo; `3.3` não atua sem escopo autorizado. |
| Saúde completa do candidato e prova independente | Lead e responsáveis por QA/arquitetura | `3.2` não fecha por `34/9` histórico ou por build isolado. Manter limitações em aberto no candidato certo. |
| Resíduos de operação futura | Operador responsável | `3.4` só dispõe de itens da rodada, com proveniência e autorização; leitura simples não comprova ausência de recurso desconhecido. |
