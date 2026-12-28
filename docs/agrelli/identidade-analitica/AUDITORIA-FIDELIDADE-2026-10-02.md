# Auditoria de fidelidade visual — 2026-10-02

## Veredito

**Fidelidade parcial. Não aprovar como reprodução visual concluída.** A base semântica e primitives receberam adaptação real, porém a composição e a aplicação dos tokens ainda apresentam desvios. Auditoria sem alteração de código, banco, configuração de marca ou serviço; somente este relatório e capturas. Checkout main b1de2084 com alterações locais extensas e trabalho concorrente; achados correspondem aos arquivos/DOM observados nesta leitura, não a um commit publicado.

## Autoridades e amostra

- Conceito inicial: `../../../../docs/crm/identidade-analitica/01-referencias/02-analitico-APROVADO.png`.
- Atendimento quatro estados e exploded Controles em `../../../../docs/crm/identidade-analitica/`.
- DESIGN.md 2.2 governa medidas, cores e comportamento; sidebar unificada e logo 08A são revisões aprovadas, não regressões em relação ao primeiro conceito.
- Inspeção de CSS/tokens, primitives Button/Input/Card/Tabs, shell, Inbox, Jornada e NavHub; DOM autenticado de Jornada, Inbox, Configurações, busca global e formulário Meta Ads. Claro/escuro observados; capturas novas em 1440×960. Não é varredura de todas as rotas/estados.
- Acervo externo ao clone, em `docs/crm/identidade-analitica/` do workspace: (`10-auditoria-fidelidade/jornada-real-light.png`, `10-auditoria-fidelidade/inbox-real-light.png`, `10-auditoria-fidelidade/configuracoes-real-light.png`). Somente telas sem registros de clientes.

## Achados

### A1 — Alta prioridade visual: acento efetivo verde

DESIGN e tokens definem cobalto #155EEF. O body real resolve accent/link #246b45 no claro; no escuro accent #39885c e link #5ba278. Fundos e texto mantêm os valores Analíticos, formando uma combinação de logo azul e interação verde. Causa: `lib/branding/analitica.ts:35` deriva a cor explícita recebida; `lib/branding/css.ts:325` emite regras mais específicas no body. Não é ausência do token-base nem bug de ordem de importação. O DESIGN preserva overrides explícitos, portanto existe uma divergência entre a identidade que se quer demonstrar e a configuração efetiva, não autorização para apagar marcas de terceiros. Corrigir o contexto Agrelli na origem/política de apresentação apropriada, preservando white-label e sem editar banco por inferência.

### A2 — Média: padding de página aplicado duas vezes

`lib/ui/analytic-shell.css:15` aplica 24px; `app/app/journey/page.tsx:21` adiciona p-4/md:p-6. DOM confirmou dois mains com 24px, totalizando 48px de afastamento no desktop. `components/shell/NavHub.tsx:64` também usa p-6 dentro do frame. O contrato pede 24px desktop/16px mobile. Definir um único owner do padding antes de ajustar cada tela.

### A3 — Média: hierarquia dos hubs não segue a escala

Configurações usa NavHub: título 24/32/600 (contrato 700), seção 12/16/500 (contrato de título de seção 18/26/600), título de card 14/20/600 (contrato 16/24/600). Confirmado em computed styles. Fonte Inter está correta. O CSS de CardTitle não alcança h3 escrito diretamente. Referência: `components/shell/NavHub.tsx:66-96`. Também há gap-8/gap-3 onde o contrato propõe seções 24px/grid 16px. Migrar a composição para papéis compartilhados, sem uma regra global arbitrária para todo h2.

### A4 — Média: textos informativos de 11px continuam visíveis

Busca global: rótulos de grupo “Atendimento” computados em 11px dentro do dialog. `components/shell/CommandPalette.tsx:157` usa text-[11px], contra piso 12px do DESIGN. Há candidatos adicionais no código (VersionFooter/AlertsBell e templates de canais), mas não foram provados visíveis nesta amostra; não confundir ocorrência textual com bug runtime universal.

### A5 — Média: densidade de abas do Inbox diverge da prancha

Em 1440px, sidebar aberta, as colunas medem 320/502/320px. Lista de abas tem largura útil 295px e scrollWidth 398px; “Automático” fica além da área visível. A rolagem existe (overflow auto): não é destino removido, mas a visibilidade das cinco opções não corresponde ao conceito. `lib/ui/analytic-information.css:47-57` impõe padding 12px e fonte 14px em cada aba; `components/inbox/InboxFiltersView.tsx:216` usa faixa única. Resolver composição/descoberta da rolagem sem diminuir texto abaixo do contrato.

### A6 — Documentação de estado desatualizada

README do pacote visual ainda afirma “Frontend ainda não migrado”, exploded aguardando avaliação e logos em avaliação, embora as aprovações e entregas estejam registradas no TASKS e DESIGN. JSON de intercâmbio também diz “não aplicado ao runtime”. Seus valores estão corretos, seu estado não está reconciliado. Atualizar índices de estado sem reescrever snapshots históricos.

## O que está correto nesta amostra

- 28 pares de cores: tabela DESIGN → JSON proposto → CSS runtime, sem divergências de valores nos dois temas (comparação automatizada textual).
- Inter computada no body; fundamentos de raios, alturas e cores semânticas presentes.
- Controles observados 36px/14px; tabs usam sublinhado; cards possuem estilos Analíticos sem sombra.
- Header global e área de marca: ambos 64px; navegação lateral conforme revisão aprovada; logo 08A proporcional.
- Primitives mantêm APIs/Radix e recebem data-ui + estilos por escopo. Isso é uma estratégia válida de migração, mas não significa que todos os compostos foram redesenhados ou provados.

## Conceito versus dados e limites

Jornada estava vazia. Não há base para exigir que gráficos, origens e taxas ilustrativas apareçam com valores reais. Mesmo o ramo com dados no código usa quatro métricas, painéis, radar e grafo expansível; não replica a composição inicial. A solução precisa traduzir dados contratados para uma composição equivalente, com fixtures sintéticas isoladas para avaliação visual. Não semear o banco ativo nem inventar conversões.

Não foram certificados: conversas preenchidas/composer, todos os estados de erro/loading, todas as rotas, zoom 200%, matriz completa mobile/coarse, contraste de cada consumidor ou plataforma com MFA. Não foram executadas suítes funcionais: este pedido foi auditoria visual/documental, e testes de lógica verdes não provariam fidelidade. O indicador de desenvolvimento presente nas capturas não faz parte do design do produto.

## Sequência recomendada — base primeiro

1. Reconciliar identidade Agrelli efetiva com o cobalto aprovado, conservando overrides de terceiros.
2. Unificar ownership de padding e papéis tipográficos; eliminar exceções visíveis abaixo de 12px.
3. Revisar compostos (NavHub, filtros/abas, toolbars e estados vazios) com os primitives reais.
4. Avaliar Jornada/Inbox/Comercial com dados sintéticos na vitrine/ambiente isolado, preservando contratos e revisões aprovadas.
5. Comparar cada família na mesma viewport, tema e estado; fechar matriz visual e atualizar documentação somente com evidência correspondente.

Não reiniciar o design nem reescrever domínio: concluir a camada visual que ficou parcial.
