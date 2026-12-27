# jornada-inteligencia-e-visoes Specification

## Purpose

Preservar a exploração analítica autorizada, a prévia sem promoção e a separação entre persistência humana, proposta e efeito M3, sem ampliar a autoridade do runtime.

## Requirements

### Requirement: Ancorar conversa e recuperação em resultados autorizados

O canal analítico SHALL aceitar pergunta livre no catálogo autorizado, ancorar a conversa no contexto original e tratar referências a outros runs com reautorização, versões e proveniência próprias. Histórico recuperado não dispara novo turno nem reusa evidência expirada. Fonte: T09 e T08 integração de conversa; as provas desta baseline são localmente delimitadas, sem provider real.

Rule: BR-J-CONVERSA
Decision: approved

#### Scenario: Pergunta livre produz referência a outro run autorizado

Scenario ID: AC-J-CONVERSA-CITACAO
- **WHEN** uma pergunta fora dos botões no contexto A produz evidência autorizada do run B
- **THEN** métricas e labels citam B. A abertura da evidência relê `read_run(B)` e usa `B.run` no pedido de evidência; seleção e cursores mantêm esse binding. A conversa permanece em A. O retorno relê `read_run(A)` e o histórico de A antes de renderizar.

#### Scenario: Recuperação com dependência vencida ou negada

Scenario ID: AC-J-CONVERSA-RECUSA
- **WHEN** o turno é recuperado com acesso vigente, ou a recuperação encontra referência necessária vencida ou negada
- **THEN** com acesso vigente, recuperar histórico sem nova chamada ao modelo; com referência expirada ou negada, ocultar a narrativa dependente, sem regenerá-la.

### Requirement: Calcular a prévia candidata sem promover regra

O catálogo SHALL oferecer `pages_to_form` como preview `candidate`, com ordem por `matured_reached` ou taxa de alcance cujo denominador é `matured_evaluable`, preservando o DTO do serviço e campos indisponíveis. Fonte: T10 e SDD §5.2. Não há autorização de agendamento ou promoção nesta baseline.

Rule: BR-J-PREVIEW
Decision: approved

#### Scenario: Consulta candidata suportada

Scenario ID: AC-J-PREVIEW-CALCULO
- **WHEN** versões/autorização e query são compatíveis
- **THEN** o executor sem LLM conserva o resultado retornado e ordena separadamente por volume e taxa; taxa nula não é zero e fica depois das taxas calculadas.

#### Scenario: Preview verde ou intenção sem fonte

Scenario ID: AC-J-PREVIEW-LIMITE
- **WHEN** o preview passa, mas faltam os gates de custo/frescor/equivalência, ou a pergunta depende de um dado indisponível
- **THEN** preview válido sem gates satisfeitos permanece `candidate`; uma intenção que depende de dado indisponível retorna indisponibilidade tipada, sem dispatch. Não autodeterminar promoção, inventar dados, limitar a conversa livre aos botões ou agendar execução.

### Requirement: Separar visão humana, proposta e aplicação M3

Visões pessoais e o canal M3 SHALL preservar proprietário, revisão e capacidade efetiva, com claim antes do provider. Aplicação exige manifesto canônico e grant resolvidos pelo servidor. Fonte: T11, continuação dos itens 38/39 e `lib/agrelli/journey/saved-views/registry.ts`.

Rule: BR-J-VISAO
Decision: approved

#### Scenario: Visão do proprietário e proposta correlacionada

Scenario ID: AC-J-VISAO-PROPOSTA
- **WHEN** ator, tenant, revisão, run e emissão coincidem na seleção explícita
- **THEN** claim precede provider e o slot é emitido antes da execução; somente handles privados do slot são aceitos. Apresentar a proposta como não aplicada, a partir de envelope revalidado e distinto de alteração confirmada. Revisão divergente é recusada antes do claim.

O envelope M3 é servidor, separado de `turnsV1`. A leitura do histórico `committed` é explícita, owner-only e não publica pending. A fonte canônica de manifesto continua nula.

#### Scenario: Manifesto ausente, tentativa repetida ou autoridade perdida

Scenario ID: AC-J-VISAO-RECUSA
- **WHEN** a seleção diverge, a definição é idêntica, a alteração efetiva depende de manifesto e grants, ou um turno M3 finalizado reaparece sem binding recuperável em `turnsV1`
- **THEN** negar o efeito se a seleção divergir. Definição idêntica retorna `no_change`, sem avaliar grant nem consumir quota. Alteração efetiva sem manifesto canônico retorna `unavailable`; no SQL 0254, com manifesto válido, zero grants elegíveis retorna `forbidden` e múltiplos retornam `grant_ambiguous`. Replay M3 finalizado sem binding retorna `conversation_conflict`, sem reaplicar. Não conceder autoridade por texto livre: histórico `committed` tem leitura explícita e separada e não expõe pending.
