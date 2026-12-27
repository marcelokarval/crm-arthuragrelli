## ADDED Requirements

### Requirement: Nutrição com supressão

Rule: BR-MAUTIC
Decision: approved

A plataforma SHALL confirmar finalidade, elegibilidade e supressão imediatamente antes da inscrição autorizada.

Base: plano aceito por Marcelo, F10.12. A aprovação do contrato não concede execução externa.

No [percurso de automações](../plataforma-agrelli/spec.md#11-automações-e-integrações), o resultado é o recibo de inscrição da finalidade aprovada ou seu veto; cadência comercial e entrega de mensagem não decorrem desse recibo.

#### Scenario: A audiência elegível foi aprovada para campanha e finalidade específicas

Scenario ID: AC-MAUTIC-1

- **WHEN** a audiência elegível foi aprovada para campanha e finalidade específicas
- **THEN** registrar um pedido de inscrição e reconciliar o aceite.

#### Scenario: O contato revogou consentimento após a seleção

Scenario ID: AC-MAUTIC-2

- **WHEN** o contato revogou consentimento após a seleção
- **THEN** vetar inscrição e impedir novo disparo pelo mesmo fluxo.

#### Scenario: A mesma inclusão de campanha reaparece após reinício

Scenario ID: AC-MAUTIC-3

- **WHEN** a mesma inclusão de campanha reaparece após reinício
- **THEN** reusar recibo sem repetir inscrição nem inferir que um e-mail foi entregue.
