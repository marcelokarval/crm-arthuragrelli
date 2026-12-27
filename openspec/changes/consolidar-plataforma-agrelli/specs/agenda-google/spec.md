## ADDED Requirements

### Requirement: Disponibilidade e reserva Google

Rule: BR-CALENDAR
Decision: approved

A plataforma SHALL aproveitar o executor TypeScript, revalidar disponibilidade, fuso e autorização no calendário correto.

Base: plano aceito por Marcelo, F10.02. A aprovação do contrato não concede execução externa.

Calendar não qualifica nem executa SMS DEF. O chamador aplica o [gate Z10K](../plataforma-agrelli/spec.md#07-operação-comercial). Reserva, confirmação e presença são distintas.

#### Scenario: A reserva aprovada retorna ID de evento confirmado

Scenario ID: AC-CALENDAR-1

- **WHEN** a reserva aprovada retorna ID de evento confirmado
- **THEN** vincular a versão e horário local ao compromisso da oportunidade.

#### Scenario: O horário exibido já foi ocupado

Scenario ID: AC-CALENDAR-2

- **WHEN** o horário exibido já foi ocupado
- **THEN** recusar a reserva antiga sem inventar outro horário.

#### Scenario: O mesmo horário local ocorre duas vezes na mudança de horário de verão

Scenario ID: AC-CALENDAR-3

- **WHEN** o mesmo horário local ocorre duas vezes na mudança de horário de verão
- **THEN** exigir instante e deslocamento inequívocos antes de criar o evento.
