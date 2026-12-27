## ADDED Requirements

### Requirement: Compatibilidade e substituição n8n

Rule: BR-N8N
Decision: approved

A plataforma SHALL correlacionar cada execução ao efeito de negócio e à versão do fluxo designado.

Base: plano aceito por Marcelo, F10.13. A aprovação do contrato não concede execução externa.

No [percurso de automações](../plataforma-agrelli/spec.md#11-automações-e-integrações), a operação acompanha estado do fluxo e do efeito separadamente; resultado incerto volta à correlação original para conciliação pelo dono do fluxo.

#### Scenario: O fluxo autorizado produz confirmação correlacionada

Scenario ID: AC-N8N-1

- **WHEN** o fluxo autorizado produz confirmação correlacionada
- **THEN** concluir uma intenção no CRM e manter origem da evidência.

#### Scenario: A execução do n8n terminou mas o destino continua incerto

Scenario ID: AC-N8N-2

- **WHEN** a execução do n8n terminou mas o destino continua incerto
- **THEN** não mostrar entrega nem repetir em outro adapter.

#### Scenario: Uma automação de teste está configurada mas inativa

Scenario ID: AC-N8N-3

- **WHEN** uma automação de teste está configurada mas inativa
- **THEN** manter o estado, sem usá-la como prova de tráfego real.
