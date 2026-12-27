# agrelli-identidade-analitica-base Specification

## Purpose

Preservar modo visual, tema, marca resolvida e componentes semânticos da Identidade Analítica sem degradar as preferências, os overrides ou os contratos do legado.

## Requirements

### Requirement: BASE-MODO — Escopo visual por segmento e tema independente

O shell MUST resolver o modo por segmento a partir de `CRM_VISUAL_MODE` validado no servidor: `analytic-tenant` é o padrão de `/app` e descendentes; `analytic-pilot` abrange só `/app/inbox` e descendentes; `legacy` conserva o visual anterior. `light`, `dark` e `system` são independentes, com Sistema por padrão. Modo não autoriza rota. DESIGN §§1 e 3; SDD-01 e SDD-12. A prova de rollback é dev local.

Rule: BR-IA-MODO
Decision: approved

#### Scenario: Padrão e transição sem perda do conteúdo
Scenario ID: AC-IA-MODO-TENANT
- **WHEN** o modo está ausente e o usuário autorizado abre o Inbox ou navega no tenant
- **THEN** o shell converte o modo em Analítico e mudar tema sem trocar de página preserva o conteúdo e seu estado; retornar a Sistema segue a preferência efetiva do dispositivo.

#### Scenario: Limite de segmento e retorno explícito
Scenario ID: AC-IA-MODO-LIMITE
- **WHEN** o modo é `analytic-pilot` e o caminho é `/app/inbox-other`, ou o modo é `legacy` no Inbox
- **THEN** o shell não ativa o Analítico; query, nome parecido e modo visual não convertem uma rota negada em permitida.

### Requirement: BASE-MARCA — 03A, precedência e metadata

A apresentação MUST usar AGX Media 03A no padrão elegível e preservar nome/logo/cor explícitos do resolvedor por instalação e organização. Cobalto explícito normalizado usa a paleta base; outras sementes preservam sua derivação; nome/logo não decidem cor. Favicon da aba acompanha tema; Apple/manifest usam claro universal no padrão 03A. DESIGN §§3 e 12; SDD-02/04 e MARCA-AGX-03A.

Rule: BR-IA-MARCA
Decision: approved

#### Scenario: Marca padrão e ícones anunciados
Scenario ID: AC-IA-MARCA-PADRAO
- **WHEN** o resolvedor entrega o padrão 03A sem logo explícito e o tema da aba muda para escuro
- **THEN** a marca da sidebar usa a assinatura ou o X conforme o espaço, a aba seleciona PNG escuro aprovado sem duplicar o link, e Apple 180/manifest 192 e 512 conservam a variante clara.

#### Scenario: Identidade personalizada mantém precedência
Scenario ID: AC-IA-MARCA-OVERRIDE
- **WHEN** a marca traz logo explícito ou outra semente cromática elegível, inclusive sob um nome Agrelli
- **THEN** essa personalização vence no campo aplicável; o render não busca logo remoto no servidor para produzir o ícone nem converte a semente em cobalto pelo nome.

### Requirement: BASE-COMPONENTES — Base semântica e contratos de interação preservados

Os consumidores MUST reutilizar tokens semânticos e primitives/compostos compartilhados; preservar variantes, refs, semântica e handlers, sem remontagem, ação comercial ou acessibilidade inferida de prancha. Inter/Plex Mono, estados, medidas, foco, contraste e movimento seguem DESIGN §§3–7 e SDD-02/03/05/06.

Rule: BR-IA-COMPONENTES
Decision: approved

#### Scenario: Busy e disabled mantêm semânticas diferentes
Scenario ID: AC-IA-COMPONENTES-ESTADOS
- **WHEN** o Button está busy e bloqueado ou o mesmo controle está desabilitado sem busy
- **THEN** busy conserva variante, label e anúncio e bloqueia duplicação; disabled sem busy usa estado neutro sem habilitar interação. Erro de campo permanece associado ao controle e texto/ícone distinguem os estados.

#### Scenario: Portal usa o contexto sem mudar o proprietário
Scenario ID: AC-IA-COMPONENTES-PORTAL
- **WHEN** o usuário abre um Sheet por teclado em Analítico escuro e pressiona Escape
- **THEN** o portal usa os papéis de tema corretos e devolve foco ao disparador; uma rota legada não ganha paleta Analítica por abrir o mesmo primitive. Texto informativo e indicadores funcionais mantêm as regras do DESIGN; overlay não é reparado na página consumidora.
