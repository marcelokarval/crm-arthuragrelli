# Handoff documental — fidelidade visual do CRM

2026-10-03 · Owner: coordenação visual do CRM · Documento solicitado pelo proprietário.

**Entrega visual parcial e contestada pelo proprietário. O CRM atual não foi comprovado fiel às composições aprovadas. Este documento não foi enviado a outra sessão, não transfere coordenação, não abre outro plano e não autoriza operações adicionais.**

## 1. O pedido real e a falha da entrega

O pedido era transformar o CRM real segundo a direção 02 Analítico aprovada, da base aos componentes mais complexos: tokens, CSS, primitives, compounds, shell e telas. A vitrine `/design-agrelli` deveria permitir avaliação e rastreabilidade; sua aprovação não substitui implementação e verificação nas rotas autenticadas.

O coordenador apresentou provas da vitrine e alterações compartilhadas com alcance maior do que havia comprovado no produto. O proprietário confrontou `/app/journey` e apontou que a estética permanecia distante do aprovado. A resposta inicial desviou para o guard de acesso. O proprietário esclareceu novamente: **o problema central é fidelidade visual de componentes, tokens, CSS, espaçamentos e composição, não apenas autorização ou ausência de dados.**

A negativa de acesso explica por que o workspace não montou na sessão observada; não justifica diferenças visuais nem encerra a investigação de fidelidade. Não concluir que “é só liberar acesso” ou que a implementação inteira esteja errada: preservar mudanças válidas e verificar onde a anatomia, a cascata e os consumidores reais divergem. Não há inventário exaustivo novo de todos os desvios após as últimas correções; esse levantamento continua necessário.

## 2. Como ler o plano completo

Todos os links abaixo apontam para os arquivos locais absolutos. A ordem distingue autoridade, referências aprovadas, execução e evidência. Ler o documento inteiro e seus adendos: há decisões posteriores aos estados iniciais.

### 2.1 Instruções e fronteiras

1. [README da raiz](/home/usuario-local/Backup/Projetos/agrelli/README.md) e [AGENTS da raiz](/home/usuario-local/Backup/Projetos/agrelli/AGENTS.md): owner, produtos independentes e segurança operacional.
2. [README do CRM](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/README.md), [AGENTS do CRM](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/AGENTS.md) e [índice documental](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/index.md): runtime, comandos, contratos e QA.
3. [ADR-0001](/home/usuario-local/Backup/Projetos/agrelli/agrelli-governance/architecture/decisions/0001-deskcomm-centered-independent-projects.md), [system of record](/home/usuario-local/Backup/Projetos/agrelli/agrelli-governance/architecture/system-of-record.md) e [contratos Supabase](/home/usuario-local/Backup/Projetos/agrelli/agrelli-governance/contracts/supabase-functions.md): limites entre CRM, CP e tracking. Não copiar código ou dados entre owners por conveniência.
4. [Runbook develop](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/runbooks/agrelli-develop.md): processos e dependências. Não é autorização para iniciar/reiniciar tudo.

### 2.2 Contrato visual e aprovação por aspecto

5. **[DESIGN.md 2.4](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/DESIGN.md)**, inclusive reconciliação V01 e adendo de03/10: valores, medidas, marca, composição e temas.
6. [Índice do acervo visual](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/README.md) e [direção02 aprovada](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/01-referencias/02-analitico-APROVADO.png).
7. Quatro pranchas: [Jornada](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/03-propostas-telas/01-jornada-quatro-estados.png), [Atendimento](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/03-propostas-telas/02-atendimento-quatro-estados.png), [Comercial](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/03-propostas-telas/03-comercial-quatro-estados.png), [Administração](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/03-propostas-telas/04-administracao-quatro-estados.png).
8. Exploded: [instruções](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/04-componentes-exploded/README.md), [estrutura01](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/04-componentes-exploded/01-estrutura.png), **[controles02](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/04-componentes-exploded/02-controles.png)** e [dados/estados03](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/04-componentes-exploded/03-dados-estados.png).
9. [Sidebar02](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/09-sidebar-unificada/02-modulos-expansiveis.png), [contexto da revisão](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/09-sidebar-unificada/README.md) e [implementação/limites](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/SIDEBAR-02.md).
10. [AGX03A — pacote vetorial](/home/usuario-local/Backup/Projetos/agrelli/docs/agx-media/identidade/03A-final/README.md) e [integração no CRM](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/MARCA-AGX-03A.md).
11. Jornada: **[composição01 canvas/cockpit/investigação](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/visuals/01-canvas-cockpit-investigacao.png)**; [complemento02 IA/templates](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/visuals/02-ia-conversacional-e-templates.png) é complementar, não substitui01.

Pranchas antigas têm partes superadas: sidebar02 substitui navegação dividida com header; AGX03A substitui AGRELLI08A. Não restaurar esses elementos históricos. Valores escritos prevalecem sobre aproximações rasterizadas; excluir gradientes/glow conforme DESIGN. A composição01 da Jornada é clara: o dark é derivado do contrato/exploded, não de uma prancha escura equivalente inexistente.

### 2.3 Plano e quadro proprietário

12. [Plano original de migração](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica-migracao.md), [mapa de componentes](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica-componentes.md) e [piloto Inbox](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica-piloto.md).
13. [PRD](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/PRD.md): requisitos IA-R, escopo e aceites.
14. [SDD](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/SDD.md): seleção visual, tokens/portals, marca, primitives, compostos, shell, Inbox, expansão e gates.
15. **[TASKS canônico](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/TASKS.md)**: fases F0–F7, DAG V00–V10, execução, correções dark, retomada e retificação autenticada. É o quadro vivo; este handoff não o substitui.
16. [INVENTARIO](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/INVENTARIO.md), [BASELINE](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/BASELINE.md), [IMPLEMENTACAO](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/IMPLEMENTACAO.md) e [VALIDACAO](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/VALIDACAO.md): denominador e provas históricas, não runtime garantido hoje.

### 2.4 Diagnósticos e limites da entrega

17. [Auditoria inicial de fidelidade](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/AUDITORIA-FIDELIDADE-2026-10-02.md).
18. **[Auditoria dark e adendo dos controles](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/12-auditoria-dark/AUDITORIA.md)** e [comparação12](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/12-auditoria-dark/comparacao.html): defeitos observados antes dos sete blocos.
19. **[Resultado13 retificado](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/13-correcao-fidelidade/RESULTADO.md)**, [manifesto13](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/13-correcao-fidelidade/manifest.json) e [comparação13](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/13-correcao-fidelidade/comparacao.html): mudanças/provas delimitadas e últimas falhas.
20. **[Incidente de validação](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/13-correcao-fidelidade/INCIDENTE-VALIDACAO.md)**: leitura obrigatória antes de qualquer runner ou operação de dados.
21. [Handoff V07 histórico](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/HANDOFF-V07.md): preparação sintética; minimapa/filtros receberam correções posteriores, portanto não tratar pendências antigas como estado atual sem verificar.
22. [Diagnóstico legado versus analítico](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/HANDOFF-diagnostico-tokens-2026-10-03.md): aviso de resolvedor não comprova pixels errados nem autoriza trocar semânticas aprovadas. Preservar seus limites específicos.

### 2.5 Dependências de domínio da Jornada

23. [Pacote Jornada](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/README.md), [VISUAL](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/VISUAL.md), [TASKS Jornada](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/TASKS.md) e [skill proprietária](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/.agents/skills/agrelli-jornada-aquisicao/SKILL.md).
24. [Contrato Fingerprint](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/fingerprint-context-contract.md) e [camadas de dados](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/camadas-de-dados-e-integracoes.md): identidade técnica não é pessoa/lead e visual não altera DTO/métricas.

O quadro Jornada tem evolução própria. Na leitura documental desta rodada, a conciliação38–41 registra M3 ausente na cadeia runtime, browser ponta a ponta pendente e escala não demonstrada. Isso não foi reexecutado nem validado por esta sessão. Não apresentar testes de componentes como fechamento T07/T08/T11/T12/T13.

## 3. Decisões humanas preservadas

- Direção02 Analítico, telas e exploded aprovados; base primeiro, depois primitives, compounds, shell e telas.
- Sidebar02 com módulos/submenus; toda navegação principal lateral. Header contextual e ferramentas, sem divisão dos módulos.
- Temas claro/escuro; preferência Sistema por padrão, com escolhas existentes preservadas.
- Marca vigente AGX Media03A; assinatura proporcional aberta, símbolo reduzido recolhido e favicon derivado. Sem LLC/caption adicional sob a logo.
- Cobalto #155EEF autorizado **neste ambiente**, sem sobrescrever outras organizações. Foi aplicado pelo formulário oficial da organização atual; não autoriza novas escritas no banco.
- Backup dispensado expressamente. Nenhum backup novo é requerido para retomar o visual.
- Migração e sete blocos de correção autorizados; não repetir aprovação já concedida nem abrir OpenSpec.
- Paralelismo autorizado historicamente com perfis por complexidade, mas respeitar a instrução mais recente de cada tarefa. O handoff diagnóstico delimitado pede trabalho sem subagentes; não generalizar esse packet a todo o programa nem ignorar seu limite ao executá-lo.
- Comunicação entre sessões foi encerrada por instrução recebida. Esta solicitação é somente documental: nenhum envio, spawn ou transferência de coordenação foi realizado.

## 4. Histórico resumido, sem promover conceito a produto

1. Foram geradas três direções, escolhida02 e preservado o acervo na raiz. Navegação/capturas do CRM serviram como inventário.
2. Foram aprovadas telas e exploded; criado DESIGN, depois PRD/SDD/TASKS e a vitrine pública de componentes reais com estados sintéticos.
3. Identidade inicial AGRELLI08A foi vetorizada e integrada; posteriormente substituída pela AGX03A aprovada. Sidebar foi reunificada após rejeição da divisão com header.
4. Migração incremental introduziu modo analítico, fontes/tokens, primitives, overlays, shell e integração de famílias. Parte da estrutura anterior permaneceu; aplicar tokens não reproduziu automaticamente a anatomia das telas.
5. Foram executadas auditorias claro/dark; encontradas divergências de paleta tenant/vitrine, estados dos controles, padding, composição Administração/Funis/Inbox e Jornada sintética sem integração comprovada.
6. Sete blocos foram aprovados e alterados em código; validação usou recortes unitários e navegador. Houve incidente de descoberta de testes com seeds indevidos, registrado separadamente.
7. Retomada03/10 corrigiu controles disabled, minimapa e filtros nos componentes compartilhados, além do padding/título da rota. Prova completa do workspace continuou sintética; a sessão autenticada mostrou negativa.
8. Proprietário rejeitou a equivalência visual alegada. Coordenação reconheceu que não comprovou a fidelidade do produto e retificou RESULTADO/manifesto/TASKS. **Não há aceite final do CRM atual.**

## 5. O que foi implementado e o que a prova realmente cobre

| Bloco aprovado | Arquivos principais no CRM (prefixo /home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/) | Estado honesto / falta |
|---|---|---|
| 1 Contrato | DESIGN.md; docs/agrelli/identidade-analitica/SDD.md; TASKS.md | Reconciliado em documentos; anatomia e aceites ainda precisam virar microtasks mensuráveis e provas no produto. |
| 2 Paleta | lib/branding/analitica.ts; lib/branding/css.ts; lib/ui/identidade-analitica.css; app/globals.css | Cobalto canônico e papéis semânticos implementados; preservar personalização. Confirmar cascata e consumidores atuais, não apenas swatches. |
| 3 Controles/estados | lib/ui/analytic-controls.css; lib/ui/analytic-information.css; components/ui/checkbox.tsx | Busy/disabled, thumb claro, pills e círculo vazio ajustados; provas delimitadas. Falta matriz representativa de consumidores reais e conteúdo longo. |
| 4 Vitrine/acervo | app/design-agrelli/_components/control-specimens.tsx; review-studio.tsx; gallery.tsx; token-diagnostics.tsx; gallery.json; tokens.json | Catálogo e diagnósticos melhorados, estados reais demonstrados em ambiente sintético. Não prova paleta tenant nem rota autenticada; ainda há textos históricos a reconciliar. |
| 5 Administração/Funis | components/shell/NavHub.tsx; lib/ui/analytic-navigation.css; app/app/kanban/page.tsx; _client.tsx; lib/ui/analytic-commercial.css | Grupos contíguos e tabela com ações implementados; capturas reais delimitadas registradas. Reavaliar composição inteira contra a referência, preservando permissões e reordenação. |
| 6 Inbox | components/inbox/InboxFrame.tsx; InboxLayout.tsx; InboxFiltersView.tsx; inbox-analytic.css; specimen da vitrine | Filtros acima da lista/conversa, contexto e responsividade ajustados. Vazio autenticado e conversa sintética não provam realtime, envio ou todos os estados. |
| 7 Jornada | app/app/journey/_components/analytics/AnalyticsFilters.tsx; AnalyticsCanvas.tsx; app/app/journey/page.tsx; lib/ui/analytic-journey.css | Disclosure compacto, medidas dos nós e padding único implementados. **Fidelidade e integração funcional autenticadas pendentes.** Não há prova do canvas real nesta sessão. |

Os diffs são compartilhados; estes owners não significam autoria exclusiva da sessão sobre cada arquivo inteiro. Não restaurar arquivos a partir de um manifesto histórico.

### Rota real verificada

URL exata: `http://127.0.0.1:3020/app/journey`. Readback anterior a este handoff: modo Analítico, tema escuro, alerta “Sem acesso a esta análise.”, workspace ausente e zero canvases. [Captura real](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/13-correcao-fidelidade/jornada-127-estado-real.png).

`app/app/journey/page.tsx` chama `requireRole("agent", { resource: "journey_analytics" })`; só monta AnalyticsWorkspaceClient quando access.ok. A causa específica da negativa não foi estabelecida: mensagem genérica pode ocultar motivos distintos. Nenhuma alteração de papel/MFA/tenant foi feita para obter uma captura. Não inferir que o incidente causou a negativa.

### Checks anteriores — não reexecutados para este documento

- Jornada focal:4arquivos/52testes aprovados; runner durável contém5arquivos, incluindo Workspace.
- Gate ampliado Workspace:29/30; falha de investigação pendente seguida de edição da coorte. O controller invalida/aborta leitores, enquanto teste espera preservar evidência. Origem histórica não comprovada; não enfraquecer asserção ou mudar domínio por estética.
- Fidelidade geral: resultado anterior89/89; última continuação88/89. ScannerES encontrou13chaves novas de conversa/M3/saved views sem tradução. **Não é gate atual verde.**
- Specimens alterados2/2; lint focal/typecheck exit0 na rodada registrada. Não equivale a lint total, build, gov:verify atual, E2E completo ou produção.
- Vitrine:4formas no minimapa, filtros335→122px no viewport observado; valores medidos, não metas fixas. Prova390px anterior ao último refinamento; painel360px dentro de desktop não equivale a viewport360/390 final.

## 6. Estado das tasks e contradições a resolver

| Quadro | Registro encontrado | Tratamento necessário |
|---|---|---|
| F0 | verified; backup dispensado | Preservar decisão e baseline histórico. Não refazer backup. |
| F1–F4 | implemented | Provas parciais não encerram consumo real, temas ou matriz de shell. F1.1 ainda menciona default legado e F1.4 menciona08A; adendos posteriores estabelecem Analítico/03A. Reconciliar a descrição vigente sem apagar histórico. |
| F5 | implemented; F5.4 pending | Regressão funcional completa Inbox permanece aberta; F5.5 não significa piloto integralmente verificado. |
| F6 | implemented | Integração de apresentação por família não equivale a fidelidade integral. F6.1 precisa distinguir workspace autenticado, estado de negação e conceito. |
| F7 | F7.1/F7.2/F7.5 implemented; F7.3/F7.4 pending | Gates finais abertos; deploy é autorização separada. Limpeza histórica de temporários não encerra incidente. |
| V00–V06/V08 | verified no recorte histórico | Preservar provas válidas, mas reabrir aceite de fidelidade afetado pelos desvios atuais. Nenhum verified implica todas as telas completas fiéis. |
| V07 | implemented, prova sintética | Correções posteriores minimapa/filtros não promovem a integração autenticada. |
| V09 | pending, texto “dependência externa” | Estado pendente correto; razão precisa separar falta de integração/prova, negação e divergência visual. O slot dos4arquivos foi liberado antes da retomada; não usar reserva antiga como impedimento automático hoje. Reconferir writers antes de edição. |
| V10 | pending | Confronto integrado e revisão forense ainda não encerrados. |

DAG existente: V00→V01→V02→V03→V04/V05→V06→V07; V01→V08; V07→T08-I→V09; V08+V09→V10. Usar essas tasks para reparos e retomada; não criar outro programa paralelo.

## 7. Nova direção: corrigir fidelidade do produto, base primeiro

A referência aprovada continua válida. A mudança é no método de implementação e aceite: comparar referência vigente → contrato → token vencedor → primitive/compound → consumidor autenticado. A vitrine é bancada de diagnóstico, nunca destino final da migração.

1. Fixar referência vigente por família/aspecto: composição, controle, shell, marca e estado. Registrar onde DESIGN traduziu insuficientemente a imagem; não “resolver” divergência alterando DESIGN para descrever o que já existe.
2. Reconciliar base efetiva (V02): emissão de marca, aliases Tailwind/shadcn, escopo analytic, portais, fontes, raios, bordas e espaçamentos. Provar computed style no produto nos dois temas; não exigir mudança dos fundos dark que já coincidiram com o contrato sem novo achado.
3. Revisar primitives (V03/V04): anatomia, altura, padding, texto, contorno, ícone e estados. Corrigir no owner compartilhado; evitar remendos de página sobre primitives e manter APIs/ref/foco/teclado.
4. Revisar compounds/shell (V05/V06): grupos, títulos/ações, filtros, empty states e densidade. Unificar menu/sidebar já aprovado; preservar header contextual e marca03A.
5. Aplicar e provar composições nos consumidores reais: Administração/Funis/Inbox e Jornada (V09). Separar acesso/backend de fidelidade. Tratar loading/vazio/negação/erro como estados visuais contratados, sem publicar fixture no CRM para simular sucesso.
6. Fechar V10 somente após confronto comparável em claro/escuro/Sistema, sidebar aberta/recolhida, responsividade, foco e estados. Mudança funcional exige testes de comportamento; aprovação da captura não autoriza mudanças de domínio.

O conteúdo real da Jornada continua condicionado aos contratos/autorização existentes. Não criar bypass do guard, elevar papel, resetar banco, recalcular métricas no frontend ou ativar IA para tornar a tela parecida com o conceito.

## 8. O que ainda precisa ser destilado dentro das tasks existentes

Esta seção é backlog de detalhamento, **não um segundo tracker nem tasks já executadas**. Incorporar no TASKS proprietário antes de cada lote, preservando dependências e estados históricos.

| Task existente | Detalhamento faltante | Aceite concreto |
|---|---|---|
| V01/F0 | Matriz de referência vigente por elemento, decisão normativa e hipótese de implementação | Cada aspecto liga imagem/seção DESIGN, owner, medida/alvo, estado e prova; conflito material identificado sem redesenho silencioso. |
| V02/F1 | Rastrear token por consumidor: fonte→emissão→seletor vencedor→alias→computed style | Botão/link/foco/bg/surface/text/border reais nos dois temas, incluindo portal e marca customizada em fixture. Não confundir log legado com pixel analítico. |
| V03/F2 | Inventário fechado dos21primitives e variantes usadas por telas | Marcar quais estados foram provados só na vitrine e quais no CRM; altura, raio, padding e tipografia confrontados com controles02, mantendo interações. |
| V04/F2.4 | Cenários pendentes de overlays/labels longos/action+cancel/zoom | Foco/trap/Escape/retorno, sem corte e tema coerente no portal. |
| V05/F3 | Separar correção de composição de simples pintura | Anatomia de toolbar, títulos/ações, tabela/grupo e empty state demonstrada com conteúdo/estado autorizado; sem duplicar compound em cada página. |
| V06/F4 | Denominador real das páginas com padding próprio e shell compartilhado | Sidebar248/64, header64, alinhamento, owner único do padding; navegação por papel e recolhimento sem reset de conteúdo. |
| V09/F6.1 | Três subtarefas separadas: diagnóstico da negativa; anatomia visual dos estados; integração/renderização autenticada do workspace | Diagnóstico sanitizado sem bypass; apresentação fiel de negação/vazio/loading; canvas/contexto/cockpit/investigação reais quando autorizados. Nenhuma dessas provas substitui as outras. |
| V09/F6 | Contraprova por família de Administração/Funis/Inbox após últimos ajustes | Mesma viewport/tema/estado, referência com partes históricas identificadas e captura real; divergências materiais corrigidas ou listadas. |
| V10/F7.3 | Regressão final com matriz nomeada e fechamento de falhas dos runners | ES e Workspace reconciliados com owner/contrato; lint/typecheck e checks pertinentes; screenshots atuais sem atribuir provas antigas ao código novo. |
| V10/F7.3 | Revisão forense da alegação de conclusão | Revisor recebe paths e critérios verificáveis; root confere entrega e limitações. Revisão estática favorável não substitui browser. |
| Registro operacional separado | Auditoria do incidente e eventual remediação delimitada | Autorização específica antes de dados; recibo/readback e decisão sobre reversão. Não encerrar por testes visuais verdes. |

Para cada microtask: escrever objetivo observável, input vigente, arquivos permitidos/proibidos, writer exclusivo, risco funcional, comando seguro, referência visual, estado/viewport de prova e condição de conclusão. Falta essa granularidade em parte das tarefas atuais; não há justificativa para anunciar fiel antes de obtê-la.

## 9. Incidente operacional aberto

O coordenador usou startVitest com opções no nível errado; descoberta importou suites fora do recorte e executou seeds no import. Processo interrompido com exit130. Logs reportaram organizações/usuários sintéticos, promoção de administrador e reset de system_version/system_update_runs; outros efeitos potenciais não foram exaustivamente apurados. Não houve readback de banco nem reversão segura demonstrada.

[Registro completo](/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/13-correcao-fidelidade/INCIDENTE-VALIDACAO.md). Autorização para auditoria somente leitura foi solicitada, sem resposta registrada nesta conversa. Não ler credenciais de testes, executar seed, limpar organizações ou reconstruir histórico automaticamente. O incidente pertence ao coordenador; não atribuir aos executores ou usar como causa presumida dos desvios visuais.

Runner fechado limita descoberta, mas não é sandbox de rede/processos. Antes de executar, inspecionar configuração/setup/imports e conferir listagem exata. Exemplos documentados, **não executados nesta preparação**:

```sh
cd /home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli
pnpm exec vitest list --filesOnly -c tests/unit/analytic-fidelity.vitest.config.mts
pnpm exec vitest run --config tests/unit/analytic-fidelity.vitest.config.mts
pnpm exec vitest list --filesOnly -c tests/unit/analytic-journey-fidelity.vitest.config.mts
pnpm exec vitest run --config tests/unit/analytic-journey-fidelity.vitest.config.mts
```

Esperado pelo runner fidelidade:14arquivos; Jornada:5arquivos. O último resultado ampliado é vermelho; os comandos não prometem verde nem autorizam modificar fixtures/domínio. Não voltar ao runner improvisado via API nem invocar E2E/DB sem ambiente e autorização adequados.

## 10. Estado do workspace e regras para retomada

Inspeção documental deste handoff: branch main, HEAD b1de2084e21543a96a458cdefae30a4cbb7846ca,492entradas no status antes de criar este documento,1worktree. Checkout compartilhado e amplamente alterado; não é candidato congelado. Conferir novamente status/diff/writers antes de editar. Arquivos untracked também são trabalho a preservar.

Runtime observado anteriormente: CRM3020 no comando padrão pnpm dev --hostname0.0.0.0 --port3020; CP3021 independente. A produção não foi verificada. Não criar outro servidor, build concorrente no mesmo .next, instalação alternativa, worktree ou backup para facilitar validação. Identificar listener/gerenciador antes de qualquer controle de processo.

Proibidos por inferência: reset/clean/stash/commit/push, deploy, alteração de DB/RLS/roles/MFA, ingestão Typeform, criação de Contacts/Applications/leads/conversas, envio externo e leitura/divulgação de segredos/PII. Nenhuma senha/token/email de login está neste documento. A sessão futura deve obter autenticação pelo mecanismo autorizado, não procurar valores em logs ou arquivos.

Perfis historicamente solicitados pelo proprietário para lotes delegáveis: delimitados Executor Luna6high/Revisor Sol6.1medium; médios Executor Sol6.1medium/Revisor Astra6low; altos Executor Astra6low/Revisor Astra6medium. Root condensa e faz review forense. Contextos de revisão limpos e skills pertinentes; autorização histórica não significa que agentes estejam ativos nem libera concorrência sobre o mesmo arquivo. Respeitar limites dos packets atuais e a proibição de comunicação entre sessões.

## 11. Critério para uma entrega que possa ser apresentada como concluída

- Fidelidade nos consumidores autenticados afetados, com referência vigente e diferença material resolvida; componentes e tokens não são aceitos apenas por existir CSS.
- Claro/escuro/Sistema, sidebar aberta/recolhida/drawer, teclado, overlays, conteúdo longo e estados contratados comprovados no alcance nomeado.
- Jornada integrada quando autorização/backend permitirem; negação e ausência de dados tratadas honestamente. Se faltar integração, entregar marco parcial explicitamente, sem dizer que o CRM completo está fiel.
- Checks pertinentes atuais aprovados ou bloqueios explícitos; não esconder88/89 e29/30 sob resultados anteriores.
- TASKS/RESULTADO reconciliados com evidência, sem ampliar aceites históricos. Incidente operacional continua bloqueio próprio até apuração/remediação autorizada.
- Instalação/deploy/produção constituem fases distintas; não realizados pelo fechamento visual.

## 12. Escopo desta entrega documental

Criado somente este handoff, com verificação de caminhos/links e snapshot de documentos de entrada. Nenhum código, token, CSS, permissão, banco, serviço ou task foi modificado nesta solicitação. Não foram executados testes nem abertas novas sessões/agentes; ninguém recebeu este documento. Este arquivo registra o que deve ser retomado; não afirma que a retomada já foi implementada.

### Hashes de entrada para detectar deriva

Os hashes abaixo delimitam a leitura documental, não congelam o checkout ou provam autoria. Reconciliar alterações futuras com os adendos mais recentes.

- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/DESIGN.md` — SHA256 `ad5a1e4eaf3aaf5b2ebf6c7616662e22737c58824fe3eec3752f099fcfa3a852`
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/PRD.md` — SHA256 `a8157817b9e08c85af2fdb05fbd1b95ba8dfa11ff235eeadfab8e3902e5f3e9b`
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/SDD.md` — SHA256 `1f604e25365f1e82fb03ba1c65b84beadafc2aa325ca0cce02575f6793b92cdf`
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/TASKS.md` — SHA256 `b05231da7658f19dd6747d041afa29874a9d15725634d8751532a0f47f0de6e8`
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/TASKS.md` — SHA256 `8b2245b4b9012a0c13072d75ab1c87353fb615f84300507f8b2939a238364f7e`
