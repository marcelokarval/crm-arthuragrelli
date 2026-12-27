# Tarefas — migração Analítico

> **Sucessão de autoridade:** as [tarefas OpenSpec `concluir-identidade-analitica`](../../../openspec/changes/concluir-identidade-analitica/tasks.md) são a fonte do estado atual (nove pendências; incidente de validação com disposição única em `1.2`, consumida pela Jornada quando aplicável). A reconstrução `reconstruir-baseline-identidade-analitica` preserva o mapa de IDs e provas em `design.md`, localizável pelo nome em mudanças ativas ou no archive após o fechamento. Consultar a [entrada OpenSpec](../../index.md#execução-agrelli-no-openspec) para os quatro contratos após sync. O quadro abaixo conserva a história e os limites dos aceites; não atualizar estado em paralelo.
> Os vínculos históricos ao acervo visual do workspace pai foram preservados como proveniência. Resultados, comparações e o relato original do incidente desse acervo não acompanham o clone; o incidente continua sujeito à disposição `1.2`.

Registro de 01/10/2026, anterior ao OpenSpec: o proprietário pediu transformar o plano em PRD/SDD/tasks e autorizou execução paralela naquela etapa, com gates específicos mantidos. Este registro não autoriza nova execução nem altera o mandato vigente.

[PRD](PRD.md) · [SDD](SDD.md) · [Baseline e preservação](BASELINE.md) · [Inventário](INVENTARIO.md) · [Plano original](../identidade-analitica-migracao.md) · [Contrato visual](../../../DESIGN.md)

## Regras do quadro histórico

- `verified`: resultado produzido e conferido; `implemented`: código escrito sem todos os gates; `in_progress`: trabalho ativo; `pending`: dependência ainda aberta; `awaiting_user`: decisão humana específica solicitada.
- Não marcar lote inteiro concluído por captura isolada ou por um unitário verde. Fases superiores dependem das inferiores.
- Na execução original, root integrava e revisava, e agentes tinham ownership exclusivo por arquivo. Nenhum commit, deploy, instalação alternativa, banco ou envio externo fazia parte daquela autorização de código.
- `PRD.md` define requisitos, `SDD.md` define contratos técnicos; DESIGN permanece dono dos valores visuais. Este arquivo substituiu os checkboxes do plano como quadro de estado naquela etapa. Hoje, registrar estado somente nas [tarefas OpenSpec](../../../openspec/changes/concluir-identidade-analitica/tasks.md); IDs, tabelas e evidências abaixo preservam a proveniência.

## Fase 0 — contrato e baseline

### Retomada integrada sob o acordo da missão aprovada

**Fechamento vigente do frontend local:** revisão independente final recebida
na missão24fd8667. R2 encerrado nos três reaceites,sem novo achado material ou
obrigação técnica impeditiva; R1/J055/R3–R5 mantidos resolvidos. V06/V07/V09/V10
verificados no alcance do acordo de redesign frontend,sem ativação do backend.
Evidências: `review-final-independent.md`,`integrated-mobile-acceptance.md` e
`validation-strategy.md` da missão. Não significa116 jornadas executadas,
deploy,suíte geral/E2E com seeds ou resolução do incidente operacional anterior.
Readback final da Jornada real390×852:sem fixture,dialog ou overflow.
Os marcos de espera e limitações superadas abaixo preservam o histórico.

Marco sucessor: viewport real390×852 disponibilizado pelo humano mantendo
painel150%. Seis cenários editor/Inbox/Jornada integrados no shell,claro/escuro,
passaram após build; Sheet dentro390,foco/rascunho/readonly/seleção/rolagem e
ações do editor exercitados sem salvar/enviar. Três RED móveis corrigidos:
abas de papel38→44,resposta22→44,foco Composer1→2. Revisão34/9,Inbox42/9,
tipos,lint0/360 e build54 páginas exit0. Comparação integrada com seis desktop
anteriores e limites registrada em `integrated-mobile-acceptance.md` da missão.
R1/J055/R3–R5 resolvidos focalmente; R2 aguarda apenas reavaliação deste delta,
sem decisão humana pendente. O julgamento foi concluído conforme fechamento acima.

Execução serial no checkout atual, não nas frentes paralelas históricas abaixo.
Jornada: J050 compõe a tela real mesmo com catálogo vazio; J051 corrige leitura
de evidência abortada pela edição do rascunho; J052 completa13 traduções ES.
Configuração fechada da Jornada111/5 e compartilhados94/15 aprovados, sem
ambiente local/serviços nos testes. Inbox42/9,externos/plataforma49/8,
Comercial73/7 e Inteligência12/2 passaram nos runners literais inspecionados.
Não somar contagens sobrepostas como cobertura única do produto.

Expansão de geometria reproduziu padding48px em Perfil, Agents e Desempenho
e dois destaques de rota em Configurações. Corrigir no shell dono, preservando
cards, layouts/estado e guards. Instrumentos de navegação medem somente
geometria/contagens sem texto de conta ou cliente; isso não é comparação visual.
Matriz dos oito hubs executada em360/390/768/1024/1280/1440/1920 nos dois
temas, com exceções de sidebar/Jornada390 explicitadas nos registros.
J054 corrige fit do grafo estreito sem novo layout/DTO. Plataforma recebeu
tokens/tipografia nos componentes reais, sem bypass do guard. Tema/erro global
continuam utilizáveis sem matchMedia. Tipos,lint0/360 e build atual passaram,
Next3020 retomado. A recusa de captura era o estado anterior; agora a aba
está visível e as capturas funcionam. Painel150% confirmado pelo humano;
dpr1/scale1 não identificam o controle externo. Somente200% dispensado.
Censo116 não é116 jornadas verificadas. V09/V10 e verificação integral
continuam abertos pelo julgamento final de cobertura/comparação e revisão.

Revisão independente recebida: promessa ainda não estabelecida por150% e
cobertura das composições/detalhes. Findings concretos de margem Meta Ads,
lista/detalhe de Casos mobile e motivo longo por teclado foram reproduzidos
e corrigidos; revisor confirmou a resolução específica de R3–R5.
Runner externo50/9; runner literal de revisão agora23/8, com seis composições
reais: Jornada,Inbox,dossiê,editor IA,Marca,MFA/onboarding. Testes com transporte
fechado não provam backend/provider. Título IA e e-mail longo no dossiê
corrigidos após RED; tipos completos,lint0/360 e build atualizado passam,
Next3020 retomado. Jornada111/5,Inbox42/9 e Comercial73/7 repetidos,exit0.
Onze rotas reais adicionais de IA medidas em1280×852 escuro, sem overflow.
132 recortes de17 estados HTML nos dois temas são geometria de recipiente,
não viewport móvel hidratado. Reavaliação dos novos deltas recebida:
nenhum bug material identificado no recorte examinado; testes integrados
das seis composições sustentados. Comparação visual/150% e prova responsiva
equivalente continuam sujeitos ao registro sucessor abaixo,sem encerrar V09/V10.

Retomada visível executada: AgentTabs preenchido desktop e Inbox integrado
hidratados com transporte fechado nos dois temas; JourneyAnalytics nativo com
4 nós medidos/fit/seleção/cockpit/Investigator em áreas úteis360/768/1280.
São recipientes no viewport1280×852,painel150% confirmado pelo humano,não
novos viewports móveis.14 capturas de dossiê/Marca/acesso são HTML estático.
Comparação visual encontrou sobreposição do minimapa, corrigida por J055.
Jornada111/5,composições23/8,tipos finais,lint0/360 e build54 páginas exit0.
O primeiro typecheck desta rodada encontrou oito opções getByRole inválidas
nos testes da missão; removidas,sem alterar name ou expectativa. Não estender
o relato anterior de tipos aos bytes que falharam. Nova revisão do mesmo
revisor somente leitura ainda pendente; comparação pareada global,editor
preenchido viewport móvel e portais360 não estabelecidos por esses ensaios.
Argumento e limites em `evidence/visible-continuation.md` da missão24fd8667.

| ID | Tarefa e saída | Dependência | Owner | Estado |
|---|---|---|---|---|
| F0.1 | PRD com escopo, requisitos, aceite e exclusões | plano aprovado | agente prd + revisão root | verified |
| F0.2 | SDD com owners, dependências e ativação/reversão | DESIGN + fonte atual | agente sdd + revisão root | verified |
| F0.3 | Censo de tokens/primitives/compounds/rotas e consumidores | fonte atual | agente inventory + revisão root | verified |
| F0.4 | Medição e proposta de preservação sem cópia | fonte atual | agente baseline + revisão root | verified |
| F0.5 | Baseline typecheck/lint/teste público sem dados locais | ferramentas existentes | root | verified |
| F0.6 | Confirmar exploded como referência subordinada ao DESIGN | aprovação explícita recebida nesta conversa | usuário | verified |
| F0.7 | Autorizar condições do backup ou dispensá-lo explicitamente | dispensa explícita em 2026-10-02 | usuário | verified |
| F0.8 | Criar/verificar backup autorizado e manifesto, ou registrar dispensa | F0.7; backup dispensado | root | verified |
| F0.9 | Revisão cruzada PRD/SDD/TASKS, links, gates e fontes | F0.1–F0.5 | root | verified |

A pergunta F0.7 foi enviada com destino absoluto, teto 16 MiB, exclusões, restauração seletiva e retenção até aceite final com limpeza depois. Sem resposta não significa autorização. F0.6 foi confirmada explicitamente pelo proprietário: exploded, sidebar, conteúdo e header aprovados. Nenhum arquivo operacional deve ser editado antes de F0.6/F0.8.

## Fase 1 — fundamentos

| ID | Tarefa | Depende de | Arquivos / saída | Estado |
|---|---|---|---|---|
| F1.1 | Definir seleção visual validada, default legado e escopo piloto | F0.6/F0.8/F0.9 | owners exatos no SDD; registrar estratégia SSR determinística e provar entrada direta/refresh/transição; bloqueia F1.2–F1.4 | implemented |
| F1.2 | Unificar tokens, aliases, densidade, raios, foco, camadas e movimento | F1.1 | `app/globals.css`, fonte compartilhada e vitrine | implemented |
| F1.3 | Fonte compartilhada Inter/Plex Mono, ícones existentes | F1.1 | `app/layout.tsx`, fontes e `lib/ui/icons.ts` | implemented |
| F1.4 | Integrar geometria 08A no resolvedor, preservar overrides | F1.1 | `lib/branding`, `components/branding/MarcaDoProduto.tsx` | implemented |
| F1.5 | Preparar favicon/metadata nos tamanhos aprovados | F1.4 | `app/icon.tsx`, `app/manifest.ts`; ativação global ainda fechada | implemented |
| F1.6 | Resolver tema dos portals e precedência de marca | F1.2/F1.4 | emissão CSS/contexto conforme SDD, sem segundo provider | implemented |
| F1.7 | Prova de base na vitrine e ausência de vazamento no legado | F1.2–F1.6 | claro/escuro/system, contraste computado, SSR e marca personalizada | implemented |

F1.2, F1.3 e F1.4 podem ser distribuídas após F1.1 com listas de arquivos disjuntas. Como tokens/branding se encontram em CSS, um único integrador aplica a interseção. Não liberar primitives antes de F1.7.

## Fase 2 — primitives

| ID | Grupo real | Depende de | Aceite | Estado |
|---|---|---|---|---|
| F2.1 | card, separator, scroll-area, skeleton, avatar | F1.7 | superfície/overflow/loading/fallback/movimento | implemented |
| F2.2 | button, input, textarea, label, switch, select | F1.7 | APIs, refs, estados, teclado, labels e touch | implemented |
| F2.3 | badge, tabs, table | F1.7 | estado textual, foco, dados longos, scroll local | implemented |
| F2.4 | dialog, alert-dialog, sheet, popover, dropdown-menu, tooltip, sonner | F1.7 | portals, camadas, Escape, foco e anúncios | implemented |
| F2.5 | Revisão integrada dos 21 módulos reais na vitrine | F2.1–F2.4 | ambos temas, variações, comparação com legado e exploded | implemented |

F2.1–F2.4 podem ocorrer em paralelo com um agente por grupo; apenas root integra a vitrine compartilhada. Não copiar primitives nas páginas nem reformular suas APIs por estética.

## Fase 3 — compostos

| ID | Tarefa | Depende de | Saída / aceite | Estado |
|---|---|---|---|---|
| F3.1 | Campos, filtros, toolbars e estados compostos realmente recorrentes | F2.5 + inventário | reuso demonstrado, owner existente, sem abstração especulativa | implemented |
| F3.2 | Busca, comando, tenant, idioma, alertas, usuário e alternância de tema | F2.5 | handlers e acessibilidade preservados | implemented |
| F3.3 | Revisar composições com estados e conteúdo sintético | F3.1/F3.2 | nenhuma correção de primitive em CSS da página | implemented |

## Fase 4 — shell

| ID | Tarefa | Depende de | Saída / aceite | Estado |
|---|---|---|---|---|
| F4.1 | Projeção dos cinco módulos sobre catálogo existente | F3.3 | destinos/guards/presets/deep-links sem duplicação | implemented |
| F4.2 | Header integral, sidebar/trilho/drawer, footer e conteúdo | F3.3 | owners shell existentes, medidas do DESIGN, banners/scroll | implemented |
| F4.3 | Persistência sidebar e transições entre rotas do piloto/legado | F4.1/F4.2 | cookies preservados, sem perda de preferência/dados | implemented |
| F4.4 | Browser claro/escuro × aberto/fechado + responsividade | F4.3 | matriz do piloto e revisão visual antes do Inbox | implemented |

F4.1/F4.2 podem ser paralelas após acordar contrato de navegação; integração em AppShell pertence a um só agente.

## Fase 5 — Inbox

| ID | Tarefa | Depende de | Saída / aceite | Estado |
|---|---|---|---|---|
| F5.1 | Filtros/lista/seleção | F4.4 | busca, abas, unread, paginação, URL preservados | implemented |
| F5.2 | Conversa/contexto/avisos | F4.4 | conteúdo, notas, mídia, retenção, readonly | implemented |
| F5.3 | Composer e geometria integrada | F5.1/F5.2 | rascunho, citação, teclado, bloqueios e colunas adaptativas | implemented |
| F5.4 | Regressão e comparação do piloto completo | F5.3 | testes pertinentes e E2E em ambiente isolado autorizado | pending |
| F5.5 | Ensaiar reversão e apresentar piloto para aceite | F5.4 | legado recuperável pelo fluxo existente; nenhuma escrita comercial real | implemented |

F5.1/F5.2 podem ser paralelas com ownership por arquivo. Não simular aprovação funcional com conversas vazias. Ambiente E2E que exigiria instalação alternativa ou dados não autorizados exige decisão específica.

## Fase 6 — expansão

| ID | Lote | Depende de | Aceite | Estado |
|---|---|---|---|---|
| F6.1 | Jornada/análise | F5.5 e aceite piloto | métricas contratadas, denominadores, sem promoção técnica→pessoa | implemented |
| F6.2 | Comercial/funis/kanban/detalhes | F6.1 | ações e campos atuais, sem funcionalidades inventadas | implemented |
| F6.3 | Atendimento restante/Inteligência | F6.2 | integrações e acessos preservados | implemented |
| F6.4 | Administração tenant | F6.3 | formulários/hubs, sem elevação a plataforma | implemented |
| F6.5 | Entrada/onboarding/público/plataforma autorizada | F6.4 | guards e marca por instalação, inventário integral | implemented |

Lotes seguem ordem do plano; dentro do lote, telas independentes podem ser delegadas após a base comum estar validada. Nova composição sem referência é apresentada para avaliação antes da implementação. Cada lote registra rotas cobertas e excluídas.

## Fase 7 — consolidação

| ID | Tarefa | Depende de | Aceite | Estado |
|---|---|---|---|---|
| F7.1 | Ativar padrão analítico e metadata global Agrelli | F6.5 + aceite | marca correta, readback, cache e overrides | implemented |
| F7.2 | Reconciliar /design e /design-agrelli; remover visual legado sem consumidores | F7.1 | catálogo único, referências históricas preservadas | implemented |
| F7.3 | Checks finais e documentação de instalação/fragmento de mudança | F7.2 | build coordenado, gov:verify, browser; limites explícitos | pending |
| F7.4 | Instalação/deploy, se solicitado separadamente | F7.3 + autorização específica | processo/URL/versão efetivos e readback | pending |
| F7.5 | Limpeza de temporários e backup segundo retenção autorizada | aceite final e política | sem perda de dados únicos; registro do removido | implemented |

## Registro de execução

- 2026-10-01: iniciadas quatro frentes paralelas: PRD, SDD, inventário e baseline/preservação. Root mantém tarefas, integração e revisão.
- `pnpm typecheck`: exit 0 no baseline, antes de alterações operacionais.
- `pnpm exec vitest run --config tests/unit/design-agrelli.vitest.config.mts`: 1 arquivo, 8 testes aprovados; sem setup/env/banco. Prova limitada à fronteira de rotas públicas.
- `pnpm lint`: exit 0, 0 erros e 360 warnings preexistentes (baseline antes de qualquer edição operacional). Não são tratados como regressões desta migração.
- Nenhum backup criado e nenhum runtime alterado até este registro.

## Matriz de rastreabilidade

| Tarefas | Requisitos PRD | Contratos SDD |
|---|---|---|
| F0.1–F0.9 | IA-R01 | SDD-11 |
| F1.1 | IA-R11/IA-R12 | SDD-01/SDD-10 |
| F1.2/F1.6/F1.7 | IA-R02/IA-R09 | SDD-02/SDD-10 |
| F1.3 | IA-R03/IA-R08 | SDD-03 |
| F1.4/F1.5 | IA-R10 | SDD-04 |
| F2.1–F2.5 | IA-R04/IA-R09 | SDD-05 |
| F3.1–F3.3 | IA-R05 | SDD-06 |
| F4.1–F4.4 | IA-R06/IA-R08 | SDD-07 |
| F5.1–F5.5 | IA-R07/IA-R14 | SDD-08/SDD-10 |
| F6.1–F6.5 | IA-R13/IA-R14 | SDD-09 |
| F7.1–F7.5 | IA-R10/IA-R12/IA-R15 | SDD-04/SDD-09/SDD-10 |

- Revisão independente do pacote: quatro achados documentais corrigidos — cobertura da preservação, expansão versionada em F6, alternativa de dispensa humana e gate SSR de F1.1. A proposta de preservação revisada mede 814 arquivos / 5.102.841 bytes (~4,87 MiB), ainda dentro de 16 MiB. Nenhuma cópia realizada.

- Aprovação humana posterior: exploded e composição completa confirmados; novas decomposições estão autorizadas se necessárias. Material atual considerado suficiente. F0.6 concluída; paralelismo de implementação reconfirmado. F0.7 permanece pendente exclusivamente para backup/dispensa.

- 2026-10-02: proprietário declarou “dispenso o backup”. F0.7/F0.8 resolvidas por dispensa, sem qualquer cópia. Execução operacional liberada, F1.1 em andamento; frentes de tokens/fontes/marca preparando contratos em paralelo.

## Entrega incremental em 2026-10-02

[Implementação, comandos, evidências e limites](IMPLEMENTACAO.md). 194 testes focados aprovados e typecheck/ESLint focado sem erros. Estados `implemented` acima registram código e provas locais; não substituem os aceites completos de cada linha. F3.1/F3.3, matriz autenticada F4/F5 e validação operacional permanecem abertas. Os fundamentos foram conferidos na vitrine antes dos grupos de primitives; a composição sintética foi conferida antes da integração do Inbox. System/zoom/coarse e integração autenticada ainda não permitem marcar o conjunto como `verified`. F6/F7 permanecem pendentes. Dispensa de backup definitiva para esta execução.

## Expansão autorizada em 2026-10-02

O proprietário aprovou a entrega anterior, autorizou navegação autenticada com sua conta e pediu prosseguir, usando Sol 6.1 medium nos executores. Tema system confirmado como default; opção explícita Sistema implementada e selecionada na sessão autorizada. Novo modo analytic-tenant é o default em /app; legacy e analytic-pilot permanecem opções explícitas. F6.1–F6.4 registram integração de apresentação, não verificação funcional integral. Rotas de login/onboarding/plataforma e metadata global seguem pendentes. Não confundir navegação autenticada vazia com prova de conversas/realtime/envio.

Prova root: typecheck exit0; 187 testes de tema/modo/marca/shell + 44 de primitives/navegação/equipe passaram. Suítes dos owners: Jornada 8, Comercial 67, Atendimento/IA 12. Revisão independente sem regressão grave estática; sidebar autenticada não refletiu recolhimento e persistência permanece aberta. Testes React de colapso não provam cookie/readback. Reversão unitária passou, ensaio runtime não foi conclusivo; nenhum restart/rebuild realizado.

## Continuidade em 2026-10-02 — entrada e ícones

Login, signup, recuperação e onboarding receberam apresentação Analítica, resolvedor de marca e scopes separados. Leitura de marca da organização no onboarding usa cliente autenticado/RLS e ID resolvido da sessão; nenhuma escrita comercial. Ícones /icon (64 px), /brand-icon/{16,32,48,64,192,512} e /apple-icon (180 px) foram integrados; respostas HTTP 200 e dimensões PNG reais verificadas. Manifest 192/512 conferido.

Sidebar: causa reproduzida no Chrome por elementFromPoint — Next dev indicator cobria botão. next.config.ts reposiciona indicador à direita; ação de persistência intocada. Após ajuste, clique recolheu para 64 px e reload manteve data-collapsed=true. Mobile 390 px: header 64 px, sidebar oculta, drawer 320 px sem overflow. Evidências persistidas na pasta 08-implementacao.

Servidor dev existente apresentou 500 em todas as rotas; reiniciado no mesmo checkout/porta 3020 pelo comando existente, sem novo runtime, remoção de cache ou alteração de banco. Recuperação e ícones 200 confirmados. Navegador interno indisponível por timeout de CDP; prova continuada no Chrome conectado. Typecheck integrado passou após corrigir tipos literais dos ícones; ESLint focado sem erros (um warning pending preexistente).

Readback final: /app/inbox voltou a analytic pelo comando padrão, sidebar expandida preservada e tema Sistema. Ensaio de reversão de desenvolvimento concluído; não equivale à prova de instalação de produção. F6.5 registra entrada/onboarding implementados, mas plataforma e fluxo completo continuam pendentes; F7.1 registra default tenant e ícones globais, não conclusão da migração inteira.

Consolidação posterior: F6.5 inclui agora a casca de plataforma e F7.2 redireciona a árvore /design antes de montar filhos. Conta atual não atende MFA de plataforma; validação dessa casca permanece unitária. Registro detalhado em IMPLEMENTACAO.md.

Estado final desta execução: F3.1/F3.3 e F7.2 implementadas; F7.3 aberto por checks concorrentes de Fingerprint360 e limites de domínio. F7.5 resolve temporários exclusivos desta execução, sem backup. Ver VALIDACAO.md para resultados atuais.

## Revisão de navegação 02 — aprovada em 2026-10-02

O proprietário escolheu módulos expansíveis na sidebar e autorizou implementação e atualização de DESIGN/AGENTS. Esta revisão substitui a divisão header/módulos + sidebar/local anterior. Contrato DESIGN2.2/SDD07, estado e provas em [SIDEBAR-02.md](SIDEBAR-02.md). Gates históricos anteriores não constituem resultado desta revisão.

## Correção de fidelidade — DAG visual V1 para aprovação

2026-10-02. Continuação desta migração, não um plano concorrente. **DAG aprovado pelo proprietário: “Sim, aprovado”. Execução iniciada; código desta revisão ainda não declarado concluído.** O proprietário pediu plano/tasks, pares de agentes por complexidade e apresentação do DAG para aprovação. Preparação e revisão documental concluídas; implementação em andamento, com aceite separado por fatia. As aprovações da composição 01, sidebar 02, exploded, marca AGX Media03A, tema Sistema e dispensa de backup permanecem válidas.

### Entradas, resultado e limites

- Fonte visual: [composição 01](../jornada-aquisicao/visuals/01-canvas-cockpit-investigacao.png), [VISUAL](../jornada-aquisicao/VISUAL.md), [handoff](../jornada-aquisicao/HANDOFF-identidade-visual.md), [inventário recebido](../jornada-aquisicao/INVENTARIO-VISUAL-HANDOFF.md) e [auditoria](AUDITORIA-FIDELIDADE-2026-10-02.md). Imagem02 complementa conversa/perguntas/templates; não substitui a composição01.
- Resultado: corrigir linguagem compartilhada e composição real, com prova lado a lado; logo/favicons03A são reutilizados. Não declarar identidade concluída apenas porque os assets e testes de branding passaram.
- Continuidade Accelerate → ASDS: reaproveitar PRD/SDD/TASKS existentes. `openspec/` ausente nesta inspeção; não inicializado. Proposta: manter a documentação proprietária existente nesta execução. Adoção futura do formato OpenSpec depende de decisão humana; não afirmar validação formal do toolkit ASDS para este quadro legado.
- Baseline inspecionada: branch `main`, HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`, um worktree, árvore suja com alterações compartilhadas. HEAD não identifica sozinho o candidato; cada fatia terá manifesto SHA256 dos arquivos autorizados antes/depois, sem backup, commit ou snapshot de dados.
- A frente de Jornada governa contratos, queries, métricas, API/tools e seus componentes funcionais. [T08-P](../jornada-aquisicao/TASKS.md) está aceita como preparação e congelada; não equivale a integração ou prova de navegador. Não duplicar `JourneyAnalytics` nem calcular métricas na camada visual.
- Não acessar env/PII, semear banco, aplicar migrations, instalar runtime, alterar produção ou executar envios. Banco, Typeform, classificações comerciais e IA ativa não são inferidos da prancha.

### Perfil pedido pelo proprietário

| Classe | Executor novo | Revisor novo e independente |
|---|---|---|
| D — delimitada | `gpt-6-luna`, high | `gpt-6.1-sol`, medium |
| M — média | `gpt-6.1-sol`, medium | `gpt-6-astra`, low |
| A — alta | `gpt-6-astra`, low | `gpt-6-astra`, medium |

Root condensa, reserva escopos, confronta evidências e decide `accepted`, `rework` ou `blocked`. Perfis são seleções solicitadas ao harness, não prova de identidade interna do provedor. Modelo indisponível não será substituído silenciosamente. Executor e revisor recebem `fork_turns=none`, contrato mínimo, referências e skills pertinentes; sem histórico completo. Revisor recebe primeiro contrato/candidato, sem narrativa autoavaliativa do executor. Não reutilizar executor como revisor. Revisões do plano não contam como revisões da implementação.

### DAG canônico desta revisão

Cada aresta exige predecessor revisto, integrado e aceito pelo root. As bifurcações mostram independência lógica, não autorização para escritas simultâneas no checkout compartilhado.

```mermaid
flowchart TD
  G["Aprovação do DAG visual"] --> V00["V00 Baseline e ownership"]
  V00 --> V01["V01 Reconciliação do contrato visual"]
  V01 --> V02["V02 Tokens, marca, fontes e cascade"]
  V02 --> V03["V03 Primitivos e estados"]
  V03 --> V04["V04 Overlays e portals"]
  V03 --> V05["V05 Componentes compostos"]
  V04 --> V05
  V05 --> V06["V06 Sidebar, header e área útil"]
  V06 --> V07["V07 Composição Jornada na vitrine"]
  V01 --> V08["V08 Acervo e catálogo rastreáveis"]
  V07 --> D["T08-I: integração pela frente Jornada"]
  X["T06 + T07 aceitas"] --> D
  D --> V09["V09 Conferência e correções visuais da integração"]
  V08 --> V10["V10 Prova integrada e revisão forense"]
  V09 --> V10
```

### Tasks e microcontratos de resultado

Todos os caminhos abaixo são relativos ao CRM. Naquela execução, as listas indicavam owners candidatos; antes de despachar escrita, root devia gerar a allowlist exata, incluindo testes, a partir do inventário aceito. As listas não conferem permissão para editar toda uma pasta. Nova interface ou achado de autoridade exige revisão da fatia e dos dependentes. Este quadro era a única fonte do status visual naquela execução, e o quadro da Jornada conservava seus próprios Txx. Hoje o estado visual cabe às [tarefas OpenSpec de Identidade](../../../openspec/changes/concluir-identidade-analitica/tasks.md); o estado da Jornada, às [tarefas OpenSpec de Jornada](../../../openspec/changes/concluir-jornada-aquisicao/tasks.md).

| ID / classe / estado | Resultado e inputs | Owners candidatos e exclusões | Aceite e verificação |
|---|---|---|---|
| V00 · M · verified | Captura recente e mapa referência→token→primitive→compound→consumidor; confirmar reservas externas. Inputs: auditoria, runtime autorizado, git atual. | Leitura UI/contratos; evidências sanitizadas em `../docs/crm/identidade-analitica/11-fidelidade/`; root registra ownership aqui. | Identificar viewport/tema/rota/estado; medir CSS computado e padding; separar captura antiga de atual; nenhum arquivo do domínio modificado. |
| V01 · A · verified | Reconciliar DESIGN com composição01, mantendo sidebar02 e AGX03A; fechar decisões de densidade, hierarquia e política da cor. Input V00. | `DESIGN.md`, `docs/agrelli/identidade-analitica/PRD.md`, `docs/agrelli/identidade-analitica/SDD.md`; root mantém este TASKS. | Matriz elemento aprovado→componente→medida→prova; explicar discrepâncias entre prancha e valores anteriores. Não mudar estrutura aprovada. Distinguir verde herdado de override explícito por proveniência; não sobrescrever marca deliberada de tenant. Decisão material sem evidência bloqueia só dependentes. |
| V02 · A · verified | Tokens efetivos coerentes, tipografia e temas, sem segundo sistema. Input V01. | `lib/ui/identidade-analitica.css`, `lib/ui/fonts.ts`, `app/globals.css`, `lib/branding/analitica.ts`, `lib/branding/css.ts`; resolvedor só se causa demonstrada e allowlist revisada. Sem redesenhar assets. | Cobalto padrão onde permitido pelo contrato, personalização preservada, equivalência SSR/cliente, aliases/portals e contraste medidos. Unitários de branding/tema pertinentes, typecheck, CSS computado nos dois temas e System. |
| V03 · M · verified | Superfícies, controles e informação com anatomia/estados coerentes. Input V02. | `lib/ui/analytic-structure.css`, `lib/ui/analytic-controls.css`, `lib/ui/analytic-information.css`; módulos correspondentes de `components/ui` somente enumerados no despacho. | Card, botão, input, textarea, label, switch, select, tabs, badge, table, avatar, skeleton, separator e scroll-area: APIs e ref preservadas; foco/disabled/erro/loading/dados longos; teclado, contraste, toque44 e tipografia mínima. Prova com componentes reais na vitrine. |
| V04 · M · verified | Overlay compartilha tema e contexto correto. Inputs V02/V03, incluindo Select aceito. | `lib/ui/analytic-overlays.css`; módulos dialog, alert-dialog, sheet, popover, dropdown-menu, tooltip e sonner enumerados no despacho. | Portals, sobreposição, Escape, foco inicial/retorno, trap e leitura dos estados nos dois temas. Sem substituir primitives acessíveis por divs. |
| V05 · M · verified | Hubs, busca, toolbar/filtros e estados compostos usam a base aceita. Inputs V03/V04. | `components/shell/NavHub.tsx`, `components/shell/CommandPalette.tsx`, `components/shell/SearchTrigger.tsx`, `components/shell/AlertsBell.tsx`, `components/shell/VersionFooter.tsx`; outros owners só após reuso comprovado. | Hierarquia legível e texto informativo≥12px; foco/labels/handlers preservados; nenhuma abstração especulativa ou override de primitive na página. |
| V06 · M · verified — frontend local, missão24fd8667 | Sidebar unificada e header contextual; espaço útil e padding com owner único. Input V05. | `components/shell/AnalyticShellFrame.tsx`, `components/shell/AnalyticChrome.tsx`, `components/shell/AnalyticNavigation.tsx`, `lib/ui/analytic-shell.css`, `lib/ui/analytic-navigation.css`. | 248/64 e headers64 enquanto contrato mantido; menus/submenus sem perda de destinos; nenhum nome extra sob logo; estado de conteúdo/persistência preservado. Mudança do padding da Jornada exige reserva conjunta da página; não editar `page.tsx` concorrente. |
| V07 · M · verified — frontend local, missão24fd8667 | Composição01 demonstrada com componentes reais da Jornada e estados sintéticos rotulados. Input V06 + versão T08-P aceita e reservada. | `lib/ui/analytic-journey.css`, novo `app/design-agrelli/_components/journey-specimen.tsx`, integração no owner da vitrine. Analytics congelados são read-only; mudança anatômica necessária exige liberação conjunta explícita antes da escrita. | Canvas predominante, seleção/IA à direita, cockpit/investigação abaixo, filtros acima; versão mobile contínua. Preservar APIs/controller, sem recalcular DTO. Fixture não comprova backend/IA ativa. Estados vazio/parcial/erro/sem acesso não recebem números inventados. |
| V08 · D · verified | Acervo e catálogo com proveniência e referência canônica alcançável. Input V01. | `app/design-agrelli/gallery.json`, índice `../docs/crm/identidade-analitica/README.md`; links pontuais acordados com owner Jornada. | Distinguir referência, gerado, aprovado, captura real e histórico; marca03A vigente identificada. Não mover acervo para docs/ux nem reescrever históricos por inferência. Links e imagens conferidos. |
| V09 · A · verified — frontend local, missão24fd8667 | Conferir e corrigir o visual integrado pelo owner Jornada. Inputs V07 + T06/T07/T08-I aceitas. V07 é a entrega visual que libera T08-I; V09 nunca é pré-requisito de T08-I. | Writer único acordado para `app/app/journey/page.tsx`, componentes analytics e i18n necessários; allowlist final depende da entrega externa. | Sem duplicar T08-I; seleção, filtros, zoom, investigação e estados mantêm contrato. Remover padding duplicado no owner correto. Captura da vitrine não fecha este gate. Ausência de catálogo não impede a composição frontend verificada; ativação/prova do motor permanece separada e não alegada. |
| V10 · A · verified — frontend local, missão24fd8667 | Regressão integrada, confronto referência/runtime e fechamento com limites. Inputs V08/V09. | Testes focados aprovados por owner, evidências em `../docs/crm/identidade-analitica/11-fidelidade/`, `docs/testing/user-journey-map.md`, fragmento `.changes` e registros deste pacote. | Mesma viewport/estado em antes/depois; claro/escuro/System, sidebar aberta/recolhida, 360/390/768/1024/1280/1440/1920, painel150% (prova200% dispensada pelo humano nesta entrega), teclado e overflow. Regressão Inbox, hubs/settings, login e shell administrativo no alcance autorizado. Sem declarar telas não acessíveis verificadas. |

### Sequenciamento e paralelismo efetivo

1. Agora: investigação e revisão do plano somente leitura, em sessões limpas. Root prepara esta revisão documental. Aprovação explícita recebida; implementação liberada por dependência aceita.
2. Após aprovação: V00→V01→V02; não liberar primitives com fundamentos apenas escritos, sem prova.
3. V03→V04 considera Select e controles consumidos pelos portals; haverá revisão conjunta antes de V05. No checkout atual, executar um escritor por vez, com revisão do candidato congelado antes da próxima mutação que afete seus inputs. V08 pode ter leitura/link-audit em paralelo; sua edição é serializada.
4. V05→V06→V07. Investigação de consumidores estáveis pode ocorrer em paralelo; `.next`, `tsbuildinfo`, testes/browser, porta3020 e vitrine têm reserva exclusiva. Nenhum build concorrente ao dev usando o mesmo output; não parar processo para conveniência sem verificar owner.
5. V09 aguarda a frente de domínio. Não tomar a ausência dessa dependência como licença para inventar API ou publicar fixture no produto. V10 fecha o resultado combinado; marcos parciais permanecem explicitamente parciais.
6. Paralelismo de escrita exige isolamento real e autorização específica para qualquer worktree/instalação alternativa. Não proposto nesta rodada. Allowlists no mesmo filesystem ajudam ownership, mas não são isolamento fornecido pelo harness.

### Protocolo de candidato e decisão

- Contrato antes do spawn: objetivo observável, inputs aceitos, paths exatos, exclusões, recursos, cenários, comandos permitidos e DoD. Skills apenas pertinentes: visual-redesign-workflow e DESIGN para visual; frontend-component-hierarchy/react-best-practices para componentes; skill local da Jornada para V07/V09; browser para provas; code-audit/product-runtime-review para revisão.
- Executor entrega manifesto/diff delimitado, comandos/exit codes e limitações; root congela a fatia e confirma escritor parado. Código sujo preexistente é baseline, não entrega atribuída ao agente.
- Revisor limpo examina primeiro fontes/candidato e tenta produzir contraprovas de especificação e qualidade. Depois confronta evidências do executor. Revisor não corrige o que audita.
- Root reproduz provas relevantes, confere scope e decide aceite/retrabalho/bloqueio. Candidato alterado perde a revisão afetada. Não chamar relatório verde de evidência runtime.
- Após integração, nova revisão limpa do estado combinado e checks pertinentes; candidato revisto não é automaticamente integração revista. Somente root altera status/checkoff.
- Checks: focused Vitest sem setup de serviços/segredos, ESLint, `pnpm typecheck`; `pnpm gov:verify` e build somente após revisar efeitos e coordenar recursos. E2E/banco que exijam ambiente não autorizado permanecem gate explícito. Sem instalar dependências nem criar outro runtime para obter verde.
- DoD visual: confronto lado a lado com desvios resolvidos ou explicitamente pendentes; navegação/temas/estados preservados; prova autenticada distinta da vitrine; nenhuma alegação de produção. Limpeza apenas de temporários exclusivos comprovados, mantendo assets/evidências aprovados.

### Preparação observada nesta rodada

- Accelerate e ASDS relidos; fluxo de continuação preservado. Uso de ASDS aqui é metodológico sobre documentos existentes, sem execução alegada do toolkit formal.
- Executor de investigação M: `/root/visual_plan_inventory`, Sol6.1 medium, contexto limpo, somente leitura.
- Revisor de prontidão M: `/root/visual_plan_review`, Astra6 low, contexto limpo, somente leitura. Parecer recebido: sequência viável com fronteiras condicionais. Root incorporou ciclo evitado V07→T08-I→V09, congelamento T08-P, precedência de override e revisão integrada de primitives. Não é aceite de código.
- Não houve mudança em tokens, CSS, componentes, banco ou runtime nesta preparação. Este DAG não marca tarefas históricas como verificadas retroativamente.

### Disposição forense da preparação

Executor de investigação concluiu sem mutações; revisor independente confirmou as fronteiras acima. Root conferiu em fonte o CSS da Jornada, o resolvedor analítico e os componentes analytics existentes. O inventário reportado é insumo, não prova de runtime atual. A revisão desta versão documental foi feita pelo root após os achados; ainda não existe candidato de implementação.

V01 deve reconciliar explicitamente período de relatório, janela de avanço e política do DTO: sete dias e exemplo sintético24h não são regras intercambiáveis. Não alterar políticas de domínio. A cor não será inferida do nome/logo; provar proveniência ou manter decisão pendente. Revisões/leitura paralelas exigem hash estável dos inputs antes/depois; mudança concorrente invalida a observação afetada.

Correspondência com o quadro existente: V00/V01→F0; V02→F1; V03/V04→F2; V05→F3; V06→F4; V07/V09→F6.1 e interface T08; V08/V10→F7. São correções e ampliação de prova, não repetição de entregas já válidas.

### Início após aprovação humana

Proprietário aprovou o DAG V1 e continuidade no SDD/PRD/TASKS existente, sem OpenSpec. V00 em execução. Frente Jornada mantém T08-P congelada; T04 e delta de contrato analítico em andamento em seus owners. Nenhuma escrita nesses arquivos está reservada à frente visual.

- V00 aceita pelo root: baseline browser claro/escuro1280×720, mapa6famílias, manifesto10arquivos conferido pelo revisor /root/v00_review. Branding40/40 exit0 root. Proveniência inicial desconhecida preservada como limite.
- Autorização específica posterior: proprietário respondeu “Sim, usar cobalto neste ambiente”. Root usou formulário oficial /app/settings/marca na sessão Chrome autorizada; origem visível era instalação, campo de cor tenant vazio. Salvou somente accent #155EEF na organização atual; reload confirmou #155eef. Instalação e outras organizações não alteradas. Claro accent/link #155eef; escuro accent #3b7dff/link #6499ff derivados. Prova em 11-fidelidade/cobalto-jornada-light.png e dark.png.
- V01 entregue pelo executor Astra6low; candidato3docs congelado para revisor novo /root/v01_review Astra6medium.

- V01 aceita: revisor limpo Astra6medium conferiu hashes3/3,38links e prancha01, sem findings. Root revisou anatomy/padding/contraste e fronteira T08-P. V02 liberada; corpersistida járesolvida por autorização específica, sem necessidade de alterar heurística do resolvedor.

- V02 aceita: único delta em app/globals.css usa foco semântico com fallback legado. Teste textual novo descartado; suíte original40/40 exit0. Root comprovou foco nativo2px #155EEF claro/#3B7DFF escuro e retornou Sistema. Revisor Astra6medium confirmou CSS SHA256 d8dbcd6597e2f6fc7694184c1055a90f5d8e5ae864d1a903bf282ec78623d23a estável e manutenção do aceite. V03 liberada para runner isolado e validação dos primitives existentes.

- V03 aceita: runner isolado5suítes/24testes; achado Phosphor no Select corrigido e revisor Astra6low reconferiu hash91095772c63d850b1f1c85efec6d06cbad4d70e14ce3b8fb15f6b5ad3ea170d9. Root observou controles36px desktop/44px em390px, texto14px, foco/tab, Select escuro com opções44px. Demais primitives preservados.
- V08 aceita após revisão Sol6.1medium e correção da frase histórica de status no índice. Galeria97entradas,97assets válidos; root abriu composição01 por filtroJornada e capturou v08-galeria-composicao.png. Cópias públicas têm hashes idênticos às fontes; nenhum conceito alegado como runtime.
- V04 em revisão: seis arquivos reservados (CSSoverlays,dialog,sheet,dropdown,mapaicons,overlay-specimens). Prova inicial do root encontrou fechamento Sonner20px; correção usa control-height. V05 aguarda aceite.
- V07 preparação detectou T08-P2 ativo mudando JourneyAnalytics/types; antigo manifestoT08-P não identifica a versão atual. Escrita do adaptador espera seam estável e aceito pela frente Jornada, sem congelar nem modificar owner externo.

- V04 aceita no recorte: revisor Astra6low sem bloqueios estáticos,24/24 testes e eslint0. Root confirmou dialog/alertdialog/sheet foco e Escape, menu/popover escuros, Select/menu44px em390; toast ação e fechar36px desktop/44px mobile, callback local e sem overflow em360(client=scroll316). Cenário toast com action+cancel simultâneos e labels extensos permanece ampliação V10, não alegado testado.
- V05 reserva exata: NavHub,CommandPalette,SearchTrigger,AlertsBell,VersionFooter; lib/ui/analytic-navigation.css emprestado temporariamente sem regras sidebar; InboxFiltersView e inbox-analytic.css; config analytic-compounds existente. Sem testes textuais novos nem alteração em primitives/domínio.

- V05 aceita após contraprova root: primeira revisão verde não detectou contadores11px na vitrine fora inbox-grid. Executor corrigiu marcador próprio e escopo; revisor retificou parecer. Root confirmou12/16 nos quatro contadores,14px/44px nas abas e client=scroll290 em390px; selecionar Automático e Home preservam seleção/foco. Hub autenticado h124/32/700,h218/26/600,h316/24/600,padding0 dentro shell24. Testes36+4 e eslint0. Capturas v05-hub-dark.png e v05-inbox-tabs-mobile.png.
- V06 reserva mínima: shell-specimen.tsx,review-studio.tsx,page.tsx da vitrine e lib/ui/analytic-shell.css; nomes atuais AGX Media03A, símbolo32 e caption>=12. Estrutura/rotas atuais corretas serão preservadas; página Jornada segue externa.

- V06 aceita após residual tipográfico corrigido: reviewer Astra6low confirmou cinco hashes,94 testes únicos entre os dois runners e eslint0. Root mediu marca acessível AGX Media, símbolo32/rail64/header64 e rascunho preservado ao recolher; captions12/16. CSS final studio193d458314b9ea123c1bfcfb4f6d037786962d1a18b1898fd0108a3fef294693. AGENTS raiz/local apontam DESIGN2.4.
- Gate integrado local: pnpm typecheck --incremental false passou exit0, sem gerar cache incremental. Não equivale a build/E2E ou aceite da frente Jornada em edição.

- V07 implementada após aceite externo T08-P2. Quatro paths visuais: journey-specimen, review-studio, studio.css e analytic-journey.css; componentes analytics/contratos permanecem read-only. DTO golden validado por schema, sem recalcular métricas, conectar API ou ativar IA. Sete estados exercitados pelo root; paginação sintética de duas páginas e cursor posterior indisponível. Revisor Astra6low aceitou CSS final461aa3c56479ba478c23b211b3089d032510381f840a5d147b8d4a7b04303848; 63 testes existentes, lint e typecheck exit0 pelo executor. Root confirmou cockpit1/2 colunas conforme área útil e ausência de overflow na matriz. Não aceito como fidelidade integral: filtros densos e minimapa sem nós permanecem no owner congelado. Ver HANDOFF-V07.md; V09/V10 continuam dependentes da integração externa.

### Correções após auditoria dark — 2026-10-02

Pedido aprovado: sete blocos da auditoria12, como continuação V02–V10. Blocos1–6 implementados: contrato/paleta cobalto, estados dos primitives, vitrine e acervo, composição Administração/Funis e faixa de filtros Inbox. Jornada (bloco7) permanece sob coordenação externa. Não marcar V09/V10 encerradas.

- Sol6.1 medium executou lotes delimitados; Astra6 low revisou em contextos novos. Escritores serializados. Root rejeitou dois resíduos após review: padding duplicado mobile e paleta Sage no portal do tema; corrigidos e reconferidos.
- Root: typecheck exit0; runner durável com allowlist14 previamente listada, envDir:false e setup mínimo: **89/89 testes**, exit0. Runtime claro/escuro e390px/intermediário conferidos de forma delimitada. Evidência e mapping proprietário no acervo externo: resultado `../../../../docs/crm/identidade-analitica/13-correcao-fidelidade/RESULTADO.md`, comparação `../../../../docs/crm/identidade-analitica/13-correcao-fidelidade/comparacao.html`.
- **Incidente operacional aberto:** tentativa anterior de runner via API coletou suites fora do escopo e acionou seeds durante imports. Processo interrompido; logs reportam dados sintéticos e reset de system_version/system_update_runs. Não houve reversão. Registro e limites no acervo externo: `../../../../docs/crm/identidade-analitica/13-correcao-fidelidade/INCIDENTE-VALIDACAO.md`. Usuário informado e autorização de auditoria somente leitura solicitada. Os checks verdes posteriores não apagam esse efeito nem autorizam encerramento operacional.

### Retomada autorizada dos sete blocos — 2026-10-03

A aprovação foi reafirmada pelo proprietário; não abriu novo plano ou tracker. A sessão Jornada confirmou ausência de escrita ativa nos quatro owners e a frente visual assumiu o slot. Escritores Sol6.1 medium e revisores limpos Astra6 low; root integra e verifica. Comunicação entre sessões encerrada após essa coordenação; a frente visual segue sua autorização direta.

- Blocos1–6: execução anterior preservada; complemento disabled Input/Textarea/Select/Switch e forced-colors revisado, com demonstração real na vitrine.
- Bloco7 visual: implementado e revisado. Minimapa passou de0 para4 nós com dimensões reais; filtros recolhidos de335 para122px na área medida. Rota com main único, shell24px/página0; legado preservado.
- Runner fechado de Jornada: quatro suites diretamente afetadas52/52; gate ampliado Workspace29/30, com uma incompatibilidade de expectativa versus invalidação do controller fora do lote visual. Não alterar regra de domínio ou enfraquecer teste nesta entrega.
- Runner fechado de fidelidade14files:88/89; scannerES detectou13chavesnovas de outra frente sem tradução. Teste dos specimens2/2; lint focal e typecheck exit0.
- Browser sintético: claro/escuro,4formas de minimapa, disclosure e composição390px sem overflow global. Rota autenticada retorna Sem acesso a esta análise: prova de composição/guard, sem canvas real nem API/PG aceitos.
- V09/V10 e o incidente operacional anterior permanecem abertos nos seus gates; não chamar implementação visual de produção comprovada. Capturas e hashes delimitados no registro13.

### Retificação da entrega autenticada — 2026-10-03

Reconfirmação em `http://127.0.0.1:3020/app/journey`: Analítico/escuro ativos; guard retorna estado “Sem acesso a esta análise.” e não monta AnalyticsWorkspaceClient. Bloco7 tem alterações implementadas em componentes, mas entrega na Jornada autenticada permanece pendente. Capturas sintéticas não encerram V09/V10. A causa específica da negação não foi estabelecida e permissões não foram alteradas. Evidência: registro13/jornada-127-estado-real.png.

### Retomada de fidelidade — 2026-11-16

O proprietário contestou a qualidade da implementação, especialmente a sidebar. V06 foi reaberta; os registros históricos não constituem aceite do candidato atual. Reutilizados DESIGN2.4, sidebar02 e AGX03A, sem nova direção visual.

- Dependências restauradas no checkout existente com `corepack pnpm@9.15.9 install --frozen-lockfile`; manifest/lockfile inalterados. Next somente em `127.0.0.1:3020`. Sem instalação paralela, upgrade, seeds, migração, worker ou deploy.
- Primeira fatia implementada no menu compartilhado e nos dois consumidores (CRM/vitrine): página atual única, sem repetir o título do módulo, hierarquia sem linha de árvore e destaque lateral de 2px. Drawer compartilhado de 320px, navegação com rolagem própria, footer fora da rolagem e seletor sintético com alvo de toque de 44px. Catálogo, filtros de acesso, links, handlers e ação existente de recolhimento preservados.
- RED observado: dois unitários falharam por seleção duplicada/título repetido; navegador confirmou oito desvios. GREEN: navegação87/87 e shell13/13 (quatro testes compartilhados), typecheck sem incremental e ESLint focado sem warnings.
- Prova sintética em 733×940: claro e escuro, seleção única, controles44, catálogo longo rolável e footer estável; Escape devolve foco. A captura escura final mostra Inbox aberto. A captura clara disponível mostra módulos recolhidos, portanto não fecha comparação no mesmo estado. Repetição da captura clara final bloqueada quando a aba deixou de estar visível.
- Regressão ampliada isolada: 88/89, mesma falha histórica em `i18n-espanhol-cobre-a-tela.test.ts` por 13 chaves da Jornada sem espanhol; warnings `act` em testes de tema. Não enfraquecidos nem promovidos a verde.
- `/app/journey` agora redireciona para `/login`; não foi inspecionado conteúdo autenticado nem alterada permissão. A pane733px não prova sidebar desktop248/64. Validação desktop e autenticada aguardam aba visível/ampliada e sessão sintética autorizada. V06/V09/V10 continuam abertas; não declarar frontend completo ou produção comprovada.

Continuidade após resposta humana: pane ampliada para1500×940 e login autorizado realizado. CRM real: sidebar248/64, header64, seleção única nos dois temas, cookie de recolhimento relido ao reabrir a rota e Escape do trilho devolve foco. Estado expandido e tema Sistema originais restaurados. Perfil temporário de credencial removido; capturas reais limitadas ao menu, sem conta/organização/conteúdo. Harness final desktop claro/escuro exit0 e rascunho sintético preservado. Duas capturas planas do frame foram descartadas e substituídas por capturas visíveis revisadas, não promovidas a evidência.

A primeira leitura da Jornada autenticada encontrou “Sem acesso a esta análise.”.
**Diagnóstico corrigido pela investigação J049:** o workspace estava montado;
a consulta de capacidades pessoais, não o guard da página, recebia403 por
divergência da origem local. Após autorização humana específica, somente
NEXT_PUBLIC_APP_URL foi alinhada a127.0.0.1:3020 e somente o Next existente
foi reiniciado. Harness RED403→GREEN200, seletor visível e negação ausente.
Catálogo real retorna200/items0: não há configuração/run para validar canvas.
Captura final restrita ao estado vazio na pane1280×940, inspecionada sem PII.
Guard/CSRF, role, MFA e banco intactos. [J049](../jornada-aquisicao/tasks/TASK-J049.md)
conclui a correção local; não encerra J026 nem V06/V09/V10. O redraw completo
das composições não foi declarado entregue.

Evidência e comandos no acervo externo (registro14): `../../../../docs/crm/identidade-analitica/14-retomada-fidelidade/RESULTADO.md`. O incidente operacional do registro13 permanece aberto e não foi investigado nem revertido nesta fatia.
