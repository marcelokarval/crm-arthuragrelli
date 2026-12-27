## ADDED Requirements

### Requirement: Origem, mídia e limites de conversão

Rule: BR-META
Decision: approved

A plataforma SHALL conservar gasto no grão da conta, anúncio, data e moeda e correlacionar jornada sem promoção indevida.

Base: plano aceito por Marcelo, F10.08. A aprovação do contrato não concede execução externa.

Em [Aquisição](../plataforma-agrelli/spec.md#01-aquisição-e-marketing), mostrar revisão e cobertura do gasto; tráfego residual não integra o denominador e UTM não comprova conversão.

#### Scenario: Dois visitantes derivam do mesmo anúncio no dia

Scenario ID: AC-META-1

- **WHEN** dois visitantes derivam do mesmo anúncio no dia
- **THEN** relacionar ambos sem multiplicar o gasto.

#### Scenario: Existe somente evento pré-formulário ou falta autorização específica

Scenario ID: AC-META-2

- **WHEN** existe somente evento pré-formulário ou falta autorização específica
- **THEN** não publicar CAPI nem criar contato a partir do fingerprint.

#### Scenario: Uma revisão de campanha altera o valor do dia

Scenario ID: AC-META-3

- **WHEN** uma revisão de campanha altera o valor do dia
- **THEN** recalcular o agregado por grão e preservar a versão substituída para auditoria.
