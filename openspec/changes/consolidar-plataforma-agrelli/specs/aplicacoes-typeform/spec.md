## ADDED Requirements

### Requirement: Submissão verificável e reaplicação

Rule: BR-TYPEFORM
Decision: approved

A plataforma SHALL verificar assinatura sobre bytes originais, mapear produto e versão do formulário de fonte admitida e distinguir token de resposta de ID de entrega. Uma Application é um fato imutável de submissão, independente da [avaliação](../contexto-relacionamento/spec.md#requirement-classificação-com-evidência).

Base: plano aceito por Marcelo, F10.01. A aprovação do contrato não concede execução externa.

#### Scenario: Um novo token chega para pessoa vinculada no mesmo formulário

Scenario ID: AC-TYPEFORM-1

- **WHEN** um novo token chega para pessoa vinculada no mesmo formulário
- **THEN** registrar outra aplicação sem sobrescrever a anterior ou promover SQL.

#### Scenario: A mesma submissão assinada chega novamente

Scenario ID: AC-TYPEFORM-2

- **WHEN** a mesma submissão assinada chega novamente
- **THEN** reusar o fato sem duplicar lead, SMS ou mudança de etapa.

#### Scenario: A assinatura não confere com os bytes recebidos

Scenario ID: AC-TYPEFORM-3

- **WHEN** a assinatura não confere com os bytes recebidos
- **THEN** recusar antes da ingestão, sem armazenar respostas ou iniciar a jornada comercial.

#### Scenario: A submissão autorizada não tem vínculo humano sustentado

Scenario ID: AC-TYPEFORM-4

- **WHEN** chega uma submissão nova e autorizada, com assinatura válida, mapeamento admitido de produto, formulário e versão, e sem evidência elegível para vínculo nominal
- **THEN** registrar somente a Application no escopo admitido, com vínculo pendente, sem fundir pessoas, revelar histórico ou iniciar qualificação, SMS ou agenda.

**Contraste:** assinatura válida sem mapeamento admitido de produto, formulário e versão não cria Application nem inicia esses efeitos. Vínculo humano pendente, por si, não impede o fato autorizado e mapeado.

O [percurso de aplicações](../plataforma-agrelli/spec.md#03-aplicações-e-qualificação) distingue chegada ao formulário, submissão e avaliação. Mapeamento real e ingestão seguem [G5](../../design.md#decisões-comerciais-e-operacionais-pendentes); não reutilizar o importador histórico como ingresso.
