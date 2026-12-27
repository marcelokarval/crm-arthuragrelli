# PRD — migração da Identidade Analítica do CRM Agrelli

Data: 2026-10-01 · Owner: CRM Agrelli · Versão: 1.1 (reconciliação V01 em 2026-10-02).

**Estado:** plano e execução incremental aprovados pelo proprietário no pedido que originou este pacote PRD/SDD/tasks. A autorização permite avançar no trabalho dentro dos gates existentes; não comprova implementação, aceite visual, instalação ou produção. Este PRD registra requisitos e critérios de aceite, sem declarar as fases executadas.

## 1. Problema e resultado esperado

O CRM possui uma direção visual Analítica aprovada e uma vitrine pública, mas o frontend operacional ainda utiliza a identidade anterior no baseline deste documento. Migrar diretamente páginas produziria divergência entre tokens, primitives, marca e composições, além de propagar mudanças involuntárias para consumidores fora do piloto.

O resultado esperado é um CRM coerente com a direção Analítica e a marca AGX Media 03A, construído **base primeiro**, mantendo os fluxos, contratos, permissões, traduções e preferências existentes. A migração deve permitir ativação gradual e reversão visual no aplicativo atual. Operadores de atendimento, gestores e administradores devem continuar acessando os mesmos destinos e ações permitidos por seu contexto.

A entrega segue a dependência: fundamentos → primitives → compostos → shell → features → páginas → ativação geral. Os critérios abaixo medem conformidade e regressão; não prometem ganhos de conversão, atendimento ou desempenho sem mensuração própria.

## 2. Autoridade e entradas

- [DESIGN.md](../../../DESIGN.md): autoridade visual, tokens, medidas, temas, comportamento responsivo e marca AGX Media 03A.
- [Plano aprovado](../identidade-analitica-migracao.md): sequência de fases 0–7 e gates. Sua redação anterior de “aguardando aprovação” registra o estado antes do pedido atual.
- [Mapa de componentes](../identidade-analitica-componentes.md): owners e rastreabilidade T/S/C/D/F, preservados sem renumeração histórica.
- [Aceite do piloto](../identidade-analitica-piloto.md): matriz de prova do Inbox e limites operacionais.
- [Vitrine pública](../vitrine-visual-publica.md): alcance da demonstração sintética existente.
- [AGENTS do CRM](../../../AGENTS.md), [fase vigente](../fase-1-escopo-recuperacao-e-sequencia.md), [contrato Fingerprint](../fingerprint-context-contract.md) e [camadas de dados](../camadas-de-dados-e-integracoes.md): invariantes de segurança e domínio.
- ADR de independência em `agrelli-governance/architecture/decisions/0001-deskcomm-centered-independent-projects.md`: fonte transversal do workspace pai, não incluída no clone. Este PRD não autoriza cutover.
- [Tarefas OpenSpec ativas](../../../openspec/changes/concluir-identidade-analitica/tasks.md) e [mapa por domínio](../../index.md#execução-agrelli-no-openspec): estado atual e localização dos contratos reconstruídos. O quadro predecessor preserva a evidência.

ADR e contratos de domínio prevalecem; DESIGN rege os novos pixels; PRD define o que deve ser entregue, e SDD/tasks detalham como e em qual ordem. Imagens não criam funcionalidades, métricas ou permissões. Conflitos normativos devem ser registrados e resolvidos antes da ação afetada.

## 3. Baseline e decisões

Baseline de entrada reconfirmado em 2026-10-01: checkout `main`, commit `b1de2084`, um worktree existente, com alterações locais e arquivos não rastreados. Não é uma árvore limpa nem uma fotografia de produção. A descrição de runtime abaixo vem do diagnóstico do plano e não substitui sua inspeção antes de editar.

| Item | Estado de entrada | O que ainda não está provado |
| --- | --- | --- |
| Direção 2 Analítico e quatro telas | aprovação humana anterior registrada | aplicação às telas reais |
| Marca 08A e assets | aprovados e preparados | integração global com todos os overrides |
| Plano base primeiro | aprovação e pedido de execução recebidos nesta rodada | execução das fases e seus aceites |
| Três pranchas exploded | material existente para avaliação | aceite específico e correções incorporadas |
| Vitrine `/design-agrelli` | implementação local documentada; 21 módulos UI existentes reconfirmados na árvore | Inbox autenticado, prova móvel completa e comportamento real |
| Tokens e shell operacionais | diagnóstico anterior registra Sage/greige e shell anterior | migração Analítica completa |
| Backup delimitado | nenhuma autorização específica comprovada neste PRD | destino, tamanho, conteúdo, retenção, restauração e limpeza autorizados |
| Instalação/produção | fora da entrega documental | deploy, cutover e readback operacional |

Os itens pendentes da tabela descrevem o baseline original. Os exploded foram aprovados e o backup foi dispensado pelo proprietário em 02/10/2026 para aquela execução. Ver [atualização de aprovação visual](#atualização-de-aprovação-visual). Preparação documental e inspeção não autorizam operação, backup ou instalação alternativa; para trabalho novo, consultar os gates e tarefas vigentes.

## 4. Requisitos e aceitação

Os IDs `IA-Rxx` são estáveis para vínculo com SDD, tarefas e evidências. Todos os requisitos são pendentes de prova desta migração, salvo os artefatos de entrada explicitamente descritos acima.

| ID | Requisito | Critério mensurável de aceite |
| --- | --- | --- |
| IA-R01 | Preparar execução e inventário | Registrar consumidores de CSS, fonts, 21 módulos UI, ramps accent/neutral, branding e metadata, incluindo login/onboarding/admin/público e `/design`; atribuir alterações locais; registrar baseline dos checks, rotas do piloto, mecanismo de ativação e fixtures. Gates exploded/backup com decisão identificável. |
| IA-R02 | Fundamentos semânticos únicos | Tokens e aliases Tailwind 4/shadcn seguem DESIGN nos dois temas; vitrine e runtime consomem a mesma fonte implementada. Registrar valores computados de fundo/texto/borda/ação/link/foco e estados; zero override corretivo por página necessário para peças migradas. |
| IA-R03 | Tipografia, medidas, ícones e movimento | Inter 400/500/600/700 e Plex Mono 400/500 pelo mecanismo existente, sem CDN no cliente ou import de página em primitive; texto informativo mínimo 12px; ícones pelo mapa Phosphor; controles 36px, compactos 32px e toque mínimo 44px abaixo de 1024px ou com ponteiro coarse. Comprovar redução de movimento e ausência de texto cortado a 200% de zoom. |
| IA-R04 | Migrar os 21 primitives preservando contratos | Inventário 21/21 com API/props/refs/asChild/variants preservados, consumidores e estados pertinentes demonstrados em claro/escuro; mesmas props continuam válidas no legado e no Analítico. Overlays incluídos, sem substituir primitive acessível por div. |
| IA-R05 | Compostos reutilizáveis | Campos label/helper/erro, ações, filtros, linhas e feedback recorrentes usam base aprovada; cada extração tem repetição demonstrada e owner. Ferramentas globais mantêm handlers/atalhos, labels e permissões. Nenhuma regra de conversa incorporada ao shell. |
| IA-R06 | Shell e navegação por catálogo | Header integral medido em 64px e sidebar em 248/64px; cinco módulos derivados de catálogo/presets/permissões; hubs e deep-links preservados; rota mais específica ativa; fallback para primeiro destino permitido. Matriz por papel não perde destino permitido nem revela destino proibido. Preferência desktop persiste após ida/volta ao mobile. |
| IA-R07 | Piloto funcional Inbox | Shell + Inbox ativados como conjunto; preservar Fila/Minhas/Todas/Fechadas/Automático, filtros, URL/selectedId, unread, J/K, realtime, rascunhos, readonly, janela, retenção, citação e mídia. Exercitar dado sintético, vazio, loading, erro, sem resultado e inacessível. Nenhum envio real ou criação comercial para produzir prova. |
| IA-R08 | Responsividade e rolagem | Validar 390/768/1024/1280/1440/1920px e zoom 200%; sem overflow horizontal da página a 360px. Inbox de três colunas só com área útil ≥1000px e duas só com ≥680px; contexto em Sheet quando necessário; lista/conversa mobile com voltar inclusive loading/404. Header, filtros e composer alcançáveis com rolagem independente e teclado mobile. |
| IA-R09 | Temas e acessibilidade | Preservar light/dark/system, armazenamento, script pré-hidratação e data-theme; SSR/primeiro cliente concordam, alternância não perde filtros/rascunho. Medir texto normal ≥4,5:1, grande ≥3:1 e foco/limites essenciais ≥3:1 nos pares renderizados; testar teclado, labels, estados anunciados, Escape, trap/retorno de foco, tooltip por foco e portals. |
| IA-R10 | Marca AGX Media 03A e personalização | Usar assinatura SVG completa em paths, viewBox 561×108, altura 28px; X viewBox 112×108, largura 32px no espaço compacto. Marca/nome continuam resolvidos por instalação/organização, inclusive saídas não DOM e metadata. Fixtures Agrelli, instalação personalizada e organização personalizada passam; Escrita de cor limitada à autorização deste ambiente registrada em DESIGN, executada pelo root no fluxo existente; outras organizações preservadas. Favicon segue DESIGN seção 12. |
| IA-R11 | Ativação suave | Seleção interna legado/analítico, padrão legado na transição; versão visual independente do tema. Escopo atualizado em navegação cliente, inclusive portals; zero vazamento de tokens/fontes/geometria para rotas não liberadas, sem árvores/listeners de Inbox duplicados ou remount que apague estado. |
| IA-R12 | Rollback visual | Documentar configuração e eventual rebuild/restart necessários; ensaiar retorno ao legado no ambiente autorizado antes de ativação operacional. Confirmar rotas, marca, tema e fluxos após reversão. Não prometer desfazer efeitos de negócio nem reversão instantânea sem prova. |
| IA-R13 | Expansão por famílias | Após piloto aprovado, executar lotes Jornada, Comercial, Atendimento restante/Inteligência, Administração tenant e Entrada/plataforma. Cada lote registra rotas incluídas/excluídas, fixtures, regressões e aceite; composição nova requer proposta antes de implementação. |
| IA-R14 | Preservar domínio e segurança | Diff e testes pertinentes mostram contratos HTTP/Supabase, guards/RBAC, i18n, filtros, paginação, realtime e regras de envio preservados. Zero alteração de schema/RLS, promoção de identidade técnica, importação Typeform ou nova funcionalidade inferida de imagens nesta migração. |
| IA-R15 | Consolidar catálogo e encerrar transição | Reconciliar `/design` e `/design-agrelli` em catálogo canônico de componentes reais; registrar destino da rota anterior e histórico. Remover seletores/CSS legados somente após censo sem consumidores. Ativação padrão, metadata global e instalação final exigem respectivos aceites; anexar readback pertinente e limpeza de resíduos autorizados. |

### IA-R04 — denominador fechado dos primitives

| Grupo | Módulos | Quantidade |
| --- | --- | --- |
| Estrutura | card, separator, scroll-area, skeleton, avatar | 5 |
| Controles | button, input, textarea, label, switch, select | 6 |
| Informação | badge, tabs, table | 3 |
| Overlays/feedback | dialog, alert-dialog, sheet, popover, dropdown-menu, tooltip, sonner | 7 |
| Total | módulos reais de `components/ui` | 21 |

Estado de botão inclui hover/pressed/focus/disabled/busy quando aplicável; campos incluem erro/readonly; dados incluem loading/vazio/sem resultado/erro/seleção. Não adicionar uma capacidade apenas para preencher uma célula de avaliação. Toast não rouba foco; erro persistente permanece junto da ação; atualização em background não apaga dados válidos.

### IA-R13 — limites das famílias

Jornada distingue período de relatório (sete dias no exemplo) de janela de avanço (24 h na fixture maturada); o DTO e o contrato de domínio governam ambos e as métricas contratadas, denominador/amostra/proveniência e valores desconhecidos. Observação técnica nunca vira pessoa, lead, inscrição ou conversão por visualização. Funis conservam lista/ações; checkbox ilustrado não cria seleção em lote. Configurações mantêm grupos, permissões e descrições traduzidas, com foco e sem links aninhados. Administração tenant não concede acesso de plataforma. Login/onboarding e público têm inventário próprio para não sofrer propagação implícita dos tokens do piloto.

## 5. Exclusões e efeitos proibidos

- Nenhuma troca de framework, transporte, banco ou biblioteca de ícones; nenhuma dependência nova prevista.
- Nenhuma mudança de modelo de dados, schema/RLS, identidade, regras comerciais, APIs ou canais. Nada de inferir dados ausentes ou transformar desconhecido em zero.
- Nenhuma leitura/cópia/publicação de segredos, sessões, dumps, PII ou payloads protegidos. Provas usam conteúdo sintético autorizado.
- Nenhuma importação Typeform, criação/alteração de Contacts, Applications, leads ou conversas reais; nenhum envio CAPI, WhatsApp, SMS, e-mail ou outra entrega externa.
- Nenhum deploy, cutover, DNS, commit/push, reset/clean/stash ou remoção de trabalho local por inferência.
- Nenhum clone, worktree de instalação, runtime paralelo, staging de instalação ou backup sem autorização humana prévia e específica, com caminhos, espaço e remoção. O fluxo oficial e a instalação existente permanecem a base.
- Não iniciar/reiniciar/parar processos nem apagar caches sem identificar consumidores, porta e gerenciador e respeitar a autorização operacional. Não interromper CP ao trabalhar no CRM.

## 6. Gates e evidência de entrega

A matriz conserva os critérios originalmente definidos. Em G0, o aceite dos exploded e a decisão explícita de dispensar backup estão no [registro sucessor](#atualização-de-aprovação-visual). A dispensa não substitui os outros gates nem cobre nova operação.

| Gate | Dependência | Evidência para avançar |
| --- | --- | --- |
| G0 — execução preparada | IA-R01 | exploded avaliados; censo e baseline; decisão específica do backup solicitado (conteúdo, destino, tamanho, retenção, restauração e limpeza); escopo/fixtures/ativação definidos |
| G1 — base | IA-R02/03/09/10 | valores computados, fontes reais, contraste, branding e isolamento visual; SSR sem divergência |
| G2 — primitives | IA-R04 | cobertura 21/21, estados, overlays e compatibilidade legado/Analítico |
| G3 — compostos | IA-R05 | recorrências/owners e ações acessíveis sem correção por página |
| G4 — shell | IA-R06/08/11 | geometria/navegação/teclado, papéis/presets, ida/volta entre escopos e matriz responsiva |
| G5 — Inbox | IA-R07/09/12/14 | matriz do piloto, regressões funcionais, browser sintético e reversão ensaiada |
| G6 — famílias | IA-R13/14 | aceite por lote e rota, sem antecipar consumidor de base defeituosa |
| G7 — consolidação | IA-R15 | censo final, catálogo, remoção de transição, gates de ativação e readback da instalação quando autorizado |

Usar os scripts reais do package.json do CRM: `pnpm typecheck`, `pnpm lint`, unitários pertinentes; `pnpm gov:verify` nos marcos shell/piloto; `pnpm test:e2e` no ambiente isolado autorizado e `pnpm build` nos marcos de integração com coordenação de cache/processo. Reconferir configuração do runner e efeitos antes de executar, inclusive leitura de ambientes locais. Não executar `test:db` ou reset para validar estilo. Se houver necessidade real de alterar domínio/banco, interromper esse desvio e redefinir seu escopo; este PRD não o autoriza.

Cada evidência registra requisito, owner/consumidores, estado do checkout, comando e exit code quando aplicável, rota, fixture/papel, tema, viewport, sidebar, estado exibido, comparação visual, medidas DOM, resultado e limitações. Falha preexistente fica identificada separadamente. HTTP 200, teste unitário ou build isolado não provam UX. Captura vazia não prova composer, realtime ou regras de envio.

## 7. Interrupção, reversão e conclusão

Perda de rota/acesso, foco inacessível, rascunho/envio regressivo, marca incorreta, vazamento visual, divergência SSR ou overflow que impeça uso interrompem o avanço. Reverter ativação conforme IA-R12, registrar causa e corrigir no owner antes de repetir o gate afetado.

Usar estados `planned`, `scaffolded`, `implemented`, `verified` e `production-proven` sem equivalência automática. Um pacote documental pode estar verificado documentalmente enquanto a migração permanece planned. A migração completa só encerra após gates pertinentes, readback autorizado da instalação e limpeza de resíduos produzidos/substituídos, respeitando retenção explicitamente aprovada e dados únicos do usuário. Este PRD não registra nenhum desses gates como concluído.

### Condição de preservação

A solicitação original de esclarecimento ficou pendente até a dispensa expressa de 02/10/2026, registrada abaixo. A dispensa vale para aquela execução. Para qualquer backup novo, conteúdo/destino/tamanho/retenção/restauração/limpeza precisam de autorização específica antes da cópia.

## Atualização de aprovação visual

O proprietário confirmou explicitamente os exploded, sidebar, conteúdo, header e demais componentes dentro do design aprovado, e reconfirmou a execução paralela daquela etapa. O gate de aprovação visual daquele desenho foi fechado; isso não substitui provas funcionais ou de navegador. As referências anteriores a avaliação pendente são superadas por este registro.

Atualização de 2026-10-02: o proprietário dispensou explicitamente o backup. A proposta de preservação permanece apenas como histórico, não será executada. Gate de preservação fechado por dispensa; nenhuma cópia criada.

## V01 — reconciliação visual vigente

A seção “Reconciliação V01” de [DESIGN](../../../DESIGN.md) governa a composição 01: título/filtros → canvas predominante e contexto/IA à direita → cockpit e investigação abaixo; no espaço estreito, sequência contínua e controles legíveis. Mantém navegação lateral unificada 248/64px e header contextual 64px. Substitui a geometria 224px e as instruções normativas 08A desta versão inicial; linhas do baseline de 01/10 permanecem históricas.

Aceite V01: matriz elemento→componente→medida→prova escrita, padding de página único 24/16px, densidade e bordas acessíveis reconciliadas com a aproximação raster. Não reduzir contraste de limites essenciais abaixo de 3:1. O acento cobalto #155EEF tem autorização humana específica para a configuração deste ambiente; o root informou a alteração somente no tenant atual pelo formulário existente, com readback e preservação da instalação/outros tenants (detalhes em DESIGN), sem heurística de nome/logo ou default novo no resolvedor.

Aceite posterior V07/V09: reutilizar analytics T08-P congelados, sem duplicar cálculo/DTO/controller; rotular fixtures e capacidades indisponíveis, sem backend mock ativo. A composição precisa de prova responsiva, temas, foco e integração pelos gates do DAG; este contrato não declara backend, IA ou runtime completos. Sete dias de relatório e 24 h de avanço sintético não são políticas intercambiáveis. Mudança de domínio fica com o owner Jornada.
