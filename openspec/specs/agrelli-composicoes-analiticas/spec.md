# agrelli-composicoes-analiticas Specification

## Purpose

Preservar a composição operacional da Identidade Analítica e a distinção entre dados autorizados, estados de indisponibilidade e ações existentes no Inbox, na Jornada e nas demais famílias.

## Requirements

### Requirement: COMP-INBOX — Layout adaptativo e continuidade do Inbox

O Inbox MUST preservar transporte, ações, permissões e seleção. Três colunas exigem viewport ≥1280 px **e** largura útil ≥1000 px; duas exigem viewport ≥768 px **e** largura útil ≥680 px, sem atender à terceira coluna. Nos demais casos há uma coluna. Sem terceira coluna, a ficha permanece em Sheet, inclusive em viewport 1024–1279 px com sidebar recolhida. Filtros, seleção por URL, readonly e retorno permanecem acessíveis. DESIGN §§6 e 8; SDD-08.

Rule: BR-IA-COMP-INBOX
Decision: approved

#### Scenario: Terceira coluna depende de viewport e largura útil
Scenario ID: AC-IA-COMP-INBOX-LARGO
- **WHEN** há conversa permitida selecionada e a largura útil é 1000 px em viewport de 1280 px
- **THEN** lista, conversa e ficha ficam em três colunas; em viewport de 1279 px com os mesmos 1000 px úteis, mesmo recolhida a sidebar, são duas colunas e ficha em Sheet. Em 1280/999 também são duas colunas e Sheet. A mudança não apaga rascunho.

#### Scenario: Segunda coluna depende de viewport e largura útil
Scenario ID: AC-IA-COMP-INBOX-DUAS
- **WHEN** viewport e largura útil medem respectivamente 768 e 680 px
- **THEN** lista e conversa ficam em duas colunas, com ficha em Sheet; 767/680 e 768/679 mantêm uma coluna com lista ou conversa conforme a seleção, ficha em Sheet e retorno à lista disponível.

#### Scenario: Retorno acessível com conversa indisponível
Scenario ID: AC-IA-COMP-INBOX-ESTREITO
- **WHEN** em mobile a conversa selecionada está carregando, não é encontrada ou não admite resposta
- **THEN** voltar permanece acessível; indisponibilidade não vira mensagem fictícia, readonly não ganha envio, e ações de resposta continuam subordinadas ao owner de domínio.

### Requirement: COMP-JORNADA — Apresentação operacional sem fabricar dado

A Jornada MUST manter guard, controller e DTO de domínio: filtros acima, canvas com contexto ao lado, cockpit/investigação abaixo; empilhar em área estreita. Editor recolhe sem apagar rascunho, minimapa usa medidas reais e a UI não recalcula o relatório. DESIGN §8 e V01, SDD-13 e contrato analítico da Jornada. Vitrine tratada em VITRINE-PROVENIENCIA.

Rule: BR-IA-COMP-JORNADA
Decision: approved

#### Scenario: Resultado autorizado preserva recorte aplicado
Scenario ID: AC-IA-COMP-JORNADA-RESULTADO
- **WHEN** o DTO autorizado informa resultado e o usuário edita o rascunho sem aplicar novo recorte
- **THEN** seleção, investigação e resultado aplicados continuam associados ao run atual; período, janela, maturação, denominador e proveniência seguem o DTO, não uma equivalência de sete dias e 24 horas.

#### Scenario: Vazio explícito não esconde negação
Scenario ID: AC-IA-COMP-JORNADA-VAZIO
- **WHEN** a rota autorizada recebe catálogo vazio ou, em caso distinto, recebe uma negação de acesso
- **THEN** no vazio preserva as regiões sem grafo/números fabricados; na negação mostra o estado de acesso correspondente, sem abrir o workspace por bypass nem apresentar zero como resposta.

### Requirement: COMP-FAMILIAS — Apresentação não concede novas ações

Comercial, Atendimento/Inteligência, Administração tenant, entrada/onboarding e casca de plataforma MUST preservar ações e a separação de autoridade, com loading, erro e indisponibilidade explícitos. DESIGN §§7–8 e SDD-09/12; provas amostrais em `tests/unit/analytic-review-*.test.tsx`.

Rule: BR-IA-COMP-FAMILIAS
Decision: approved

#### Scenario: Layout melhora sem mudar a ação permitida
Scenario ID: AC-IA-COMP-FAMILIAS-CONTROLE
- **WHEN** Comercial exibe Funis ou Desempenho aguarda a leitura
- **THEN** as ações existentes permanecem nos seus owners, o layout não cria seleção em lote por causa de uma prancha, e o loading não apresenta números como se a leitura tivesse terminado.

#### Scenario: Administração e indisponibilidade conservam fronteiras
Scenario ID: AC-IA-COMP-FAMILIAS-GUARD
- **WHEN** uma conta de tenant sem vínculo de plataforma abre `/admin`, ou uma sessão ativa abre Meta Ads em uma organização sem conexão, com ou sem suporte
- **THEN** `/admin` mantém a negação por falta de vínculo de plataforma. Em Meta Ads, `resolveActiveOrg` resolve suporte ativo antes do vínculo: `full` projeta `admin` e oferece o link pela via do papel efetivo; `support_readonly` projeta `viewer` e redireciona para `/403` antes do estado sem conexão. Fora de suporte, `admin` do tenant ou administrador de plataforma recebe o link; `manager` sem autoridade de plataforma vê o estado sem conexão, sem link. Marca/topologia comuns não concedem poder adicional.
