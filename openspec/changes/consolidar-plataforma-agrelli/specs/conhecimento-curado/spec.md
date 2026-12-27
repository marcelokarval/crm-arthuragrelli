## ADDED Requirements

### Requirement: Publicação de conhecimento curado

Rule: BR-OBSIDIAN
Decision: approved

A plataforma SHALL indexar apenas fontes e versões aprovadas por domínio, com ACL reproduzida na recuperação.

Base: plano aceito por Marcelo, F10.10. A aprovação do contrato não concede execução externa.

No [percurso de IA](../plataforma-agrelli/spec.md#06-inteligência-artificial), devolver referência sanitizada ou lacuna encaminhável à curadoria; publicação da fonte e recuperação para um caso são concessões distintas.

#### Scenario: Documento vigente autorizado responde à dúvida

Scenario ID: AC-OBSIDIAN-1

- **WHEN** documento vigente autorizado responde à dúvida
- **THEN** recuperar trecho mínimo com referência e versão.

#### Scenario: Fonte revogada ainda existe no índice

Scenario ID: AC-OBSIDIAN-2

- **WHEN** fonte revogada ainda existe no índice
- **THEN** impedir uso e invalidar o derivado, sem buscar o acervo bruto.

#### Scenario: Operador propõe correção à resposta institucional

Scenario ID: AC-OBSIDIAN-3

- **WHEN** operador propõe correção à resposta institucional
- **THEN** encaminhar para curadoria sem editar ou publicar a fonte aprovada.
