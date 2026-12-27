## ADDED Requirements

### Requirement: Recebimento e assinatura em leitura

Rule: BR-STRIPE
Decision: approved

A plataforma SHALL separar valor contratado, recebido, estornado e status da assinatura por moeda e vínculo verificado.

Base: plano aceito por Marcelo, F10.07. A aprovação do contrato não concede execução externa.

Em [Financeiro](../plataforma-agrelli/spec.md#08-financeiro), conciliar em leitura por conta e período; parcela pendente, por si só, não prova inadimplência.

#### Scenario: A mesma liquidação parcial reaparece com outro ID de entrega

Scenario ID: AC-STRIPE-1

- **WHEN** a mesma liquidação parcial reaparece com outro ID de entrega
- **THEN** contar uma vez no caixa do período do recebimento sem alterar o contrato.

#### Scenario: Só existe fatura aberta ou tentativa recusada

Scenario ID: AC-STRIPE-2

- **WHEN** só existe fatura aberta ou tentativa recusada
- **THEN** não contabilizar pagamento nem oferecer estorno pela Yasmim.

#### Scenario: Há estorno de recebimento já reconhecido

Scenario ID: AC-STRIPE-3

- **WHEN** há estorno de recebimento já reconhecido
- **THEN** registrar reversão ligada ao pagamento na mesma moeda, sem apagar a entrada nem executar estorno pela IA.
