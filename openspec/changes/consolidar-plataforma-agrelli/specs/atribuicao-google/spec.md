## ADDED Requirements

### Requirement: Campanha e atribuição Google Ads

Rule: BR-GOOGLE-ADS
Decision: approved

A plataforma SHALL preservar grão, moeda, fuso, janela e origem da métrica sem forçar atribuição.

Base: plano aceito por Marcelo, F10.09. A aprovação do contrato não concede execução externa.

No [percurso de aquisição](../plataforma-agrelli/spec.md#01-aquisição-e-marketing), exposição, evidência de correspondência e resultado de atribuição são distintos; o operador investiga cobertura sem preencher uma lacuna com campanha presumida.

#### Scenario: O mesmo gasto diário é sincronizado novamente

Scenario ID: AC-GOOGLE-ADS-1

- **WHEN** o mesmo gasto diário é sincronizado novamente
- **THEN** manter um valor efetivo com a revisão identificável.

#### Scenario: Não há evidência de correspondência com uma visita

Scenario ID: AC-GOOGLE-ADS-2

- **WHEN** não há evidência de correspondência com uma visita
- **THEN** manter não atribuído, sem escolher a última campanha.

#### Scenario: Dois relatórios usam janelas de conversão incompatíveis

Scenario ID: AC-GOOGLE-ADS-3

- **WHEN** dois relatórios usam janelas de conversão incompatíveis
- **THEN** separar séries e declarar diferença ao invés de somar atribuições.
