## ADDED Requirements

### Requirement: Matrícula, produto e módulo

Rule: BR-CURSEDUCA
Decision: approved

A plataforma SHALL consultar vínculo e conteúdo permitido somente em superfície de aluno autorizada.

Base: plano aceito por Marcelo, F10.06. A aprovação do contrato não concede execução externa.

O [suporte](../plataforma-agrelli/spec.md#09-alunos-e-suporte) distingue acesso verificado de pendência de titularidade, produto ou módulo. Pagamento não comprova acesso.

#### Scenario: Titular verificado pede orientação sobre módulo matriculado

Scenario ID: AC-CURSEDUCA-1

- **WHEN** titular verificado pede orientação sobre módulo matriculado
- **THEN** fornecer orientação aprovada inicialmente em rascunho.

#### Scenario: O mesmo pedido chega no Instagram público

Scenario ID: AC-CURSEDUCA-2

- **WHEN** o mesmo pedido chega no Instagram público
- **THEN** encaminhar a contato-omitido@example.invalid sem revelar matrícula ou abrir consulta.

#### Scenario: O aluno está matriculado em outro produto

Scenario ID: AC-CURSEDUCA-3

- **WHEN** o aluno está matriculado em outro produto
- **THEN** não liberar o módulo pedido nem inferir acesso por semelhança do título.
