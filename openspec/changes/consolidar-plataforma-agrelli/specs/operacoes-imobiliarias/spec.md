## ADDED Requirements

### Requirement: Triagem de oportunidades imobiliárias

Rule: BR-IMOVEIS
Decision: approved

A plataforma SHALL separar oportunidade, imóvel, interessado e autorização sem uso cruzado de recursos de outro projeto.

Base: plano aceito por Marcelo, F10.14. A aprovação do contrato não concede execução externa.

A [triagem](../plataforma-agrelli/spec.md#10-operações-imobiliárias) informa pendência e dono para evidência conflitante, sem presumir entrada dedicada.

#### Scenario: Endereço, unidade e parcela coincidem com registro único autorizado

Scenario ID: AC-IMOVEIS-1

- **WHEN** endereço, unidade e parcela coincidem com registro único autorizado
- **THEN** vincular o imóvel existente e preparar nota de triagem interna.

#### Scenario: Há conflito de unidade ou parcela

Scenario ID: AC-IMOVEIS-2

- **WHEN** há conflito de unidade ou parcela
- **THEN** isolar para revisão sem duplicar, fazer avaliação ou iniciar marketing.

#### Scenario: O remetente oferece parceria sem endereço inequívoco

Scenario ID: AC-IMOVEIS-3

- **WHEN** o remetente oferece parceria sem endereço inequívoco
- **THEN** abrir triagem separada sem promessa de avaliação, valor ou vínculo automático com o imóvel.
