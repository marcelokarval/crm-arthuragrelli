## ADDED Requirements

### Requirement: Mensagens, áudio e chamadas Telnyx

Rule: BR-TELNYX
Decision: approved

A plataforma SHALL distinguir SMS, MMS e pernas de voz, validar origem e ordenar efeitos por identificador.

Base: plano aceito por Marcelo, F10.04. A aprovação do contrato não concede execução externa.

Diagnóstico de [Atendimento](../plataforma-agrelli/spec.md#05-atendimento-e-comunicação) liga evento/recibo à conta, canal e perna. Telnyx não define quem realiza SMS DEF.

#### Scenario: Ligação autorizada confirma atendimento e áudio HTTPS elegível

Scenario ID: AC-TELNYX-1

- **WHEN** ligação autorizada confirma atendimento e áudio HTTPS elegível
- **THEN** solicitar reprodução uma vez, aguardar conclusão e registrar encerramento.

#### Scenario: A perna já encerrou quando chega evento de atendimento tardio

Scenario ID: AC-TELNYX-2

- **WHEN** a perna já encerrou quando chega evento de atendimento tardio
- **THEN** não reproduzir áudio nem iniciar outra chamada.

#### Scenario: Um SMS de opt-out válido chega enquanto há MMS em fila na mesma finalidade

Scenario ID: AC-TELNYX-3

- **WHEN** um SMS de opt-out válido chega enquanto há MMS em fila na mesma finalidade
- **THEN** aplicar supressão antes de enviar e manter o cancelamento auditável.
