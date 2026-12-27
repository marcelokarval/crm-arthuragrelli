## ADDED Requirements

### Requirement: Transferência de automação ManyChat

Rule: BR-MANYCHAT
Decision: approved

A plataforma SHALL atribuir um único emissor à automação e ao atendimento por conta e episódio.

Base: plano aceito por Marcelo, F10.11. A aprovação do contrato não concede execução externa.

No [percurso de automações](../plataforma-agrelli/spec.md#11-automações-e-integrações), a confirmação de cessão muda quem pode admitir o turno naquele episódio; não confirma entrega nem libera outro escritor para a conta.

#### Scenario: O fluxo comprova cessão do turno à plataforma

Scenario ID: AC-MANYCHAT-1

- **WHEN** o fluxo comprova cessão do turno à plataforma
- **THEN** permitir admissão uma vez e registrar a última etapa.

#### Scenario: O fluxo anterior ainda pode responder

Scenario ID: AC-MANYCHAT-2

- **WHEN** o fluxo anterior ainda pode responder
- **THEN** somente observar, sem disparar mensagem concorrente.

#### Scenario: O fluxo anterior retorna uma resposta já enviada pelo CRM

Scenario ID: AC-MANYCHAT-3

- **WHEN** o fluxo anterior retorna uma resposta já enviada pelo CRM
- **THEN** reconhecer o eco e não abrir nova jornada de atendimento.
