## ADDED Requirements

### Requirement: Rascunho de e-mail em thread verificada

Rule: BR-GMAIL
Decision: approved

A plataforma SHALL preparar por padrão rascunho limitado à caixa e thread da solicitação.

Base: plano aceito por Marcelo, F10.05. A aprovação do contrato não concede execução externa.

No [Atendimento](../plataforma-agrelli/spec.md#05-atendimento-e-comunicação), devolver rascunho ou pendência de conciliação. Diagnóstico não concede outra caixa ou envio.

#### Scenario: Operador autorizado pede resposta a parceria

Scenario ID: AC-GMAIL-1

- **WHEN** operador autorizado pede resposta a parceria
- **THEN** produzir rascunho revisável e correlacionado sem enviar.

#### Scenario: Encaminhamento inclui terceiros não confirmados

Scenario ID: AC-GMAIL-2

- **WHEN** encaminhamento inclui terceiros não confirmados
- **THEN** não ampliar destinatários automaticamente nem revelar outra thread.

#### Scenario: A API perde o retorno após salvar rascunho

Scenario ID: AC-GMAIL-3

- **WHEN** a API perde o retorno após salvar rascunho
- **THEN** reconciliar no mesmo mailbox e thread antes de gerar duplicata.
