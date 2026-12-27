## ADDED Requirements

### Requirement: Reunião ligada ao evento correto

Rule: BR-MEET
Decision: approved

A plataforma SHALL vincular conferência ao calendário e evento confirmados com controle de versão.

Base: plano aceito por Marcelo, F10.03. A aprovação do contrato não concede execução externa.

No [percurso comercial](../plataforma-agrelli/spec.md#07-operação-comercial), o link corresponde ao evento Calendar confirmado e à versão atual do compromisso; remarcar não reaproveita confirmação da versão substituída nem permite reabri-la.

#### Scenario: O mesmo retorno de criação é entregue duas vezes

Scenario ID: AC-MEET-1

- **WHEN** o mesmo retorno de criação é entregue duas vezes
- **THEN** associar uma única reunião à versão autorizada.

#### Scenario: O compromisso foi cancelado antes do retorno

Scenario ID: AC-MEET-2

- **WHEN** o compromisso foi cancelado antes do retorno
- **THEN** não distribuir o link nem reabrir a reunião.

#### Scenario: O provedor aceitou o evento mas a conferência ainda está em criação

Scenario ID: AC-MEET-3

- **WHEN** o provedor aceitou o evento mas a conferência ainda está em criação
- **THEN** mostrar link pendente sem enviar URL provisória ou criar outra conferência.
