## ADDED Requirements

### Requirement: Observação sem intervenção

Rule: BR-OBSERVACAO
Decision: approved

A plataforma SHALL avaliar a política publicada em conjunto sintético sem colocar efeito no transporte.

Base: plano aceito por Marcelo, F11.01. A aprovação do contrato não concede execução externa.

#### Scenario: O agente propõe uma mensagem durante a observação

Scenario ID: AC-OBSERVACAO-1

- **WHEN** o agente propõe uma mensagem durante a observação
- **THEN** registrar candidato isolado e zero envios ou mudanças comerciais.

#### Scenario: A mesma mensagem histórica é reprocessada

Scenario ID: AC-OBSERVACAO-2

- **WHEN** a mesma mensagem histórica é reprocessada
- **THEN** não criar tarefa pública nem duplicar métrica do turno.

### Requirement: Comparação com atendimento humano

Rule: BR-AVALIACAO
Decision: approved

A plataforma SHALL comparar contexto idêntico e amostras por domínio e idioma incluindo falhas e abstenções.

Base: plano aceito por Marcelo, F11.02. A aprovação do contrato não concede execução externa.

#### Scenario: Há referência humana autorizada e caso elegível

Scenario ID: AC-AVALIACAO-1

- **WHEN** há referência humana autorizada e caso elegível
- **THEN** medir correção, repetição e adequação sem confundir edição com envio.

#### Scenario: Falta cobertura de um canal

Scenario ID: AC-AVALIACAO-2

- **WHEN** falta cobertura de um canal
- **THEN** reportar lacuna e não estender o resultado de outro canal.

### Requirement: Atendimento assistido

Rule: BR-ASSISTIDA
Decision: approved

A plataforma SHALL limitar o modo assistido a sugestão para revisão explícita.

Base: plano aceito por Marcelo, F11.03. A aprovação do contrato não concede execução externa.

#### Scenario: Chega pergunta elegível durante atendimento assistido

Scenario ID: AC-ASSISTIDA-1

- **WHEN** chega pergunta elegível durante atendimento assistido
- **THEN** exibir rascunho sem chamada externa.

#### Scenario: A conversa está sob responsabilidade humana sem solicitação de ajuda

Scenario ID: AC-ASSISTIDA-2

- **WHEN** a conversa está sob responsabilidade humana sem solicitação de ajuda
- **THEN** não iniciar turno automático.

### Requirement: Autorização humana da entrega

Rule: BR-APROVACAO
Decision: approved

A plataforma SHALL exigir decisão para a versão exata e reavaliar a rota na saída.

Base: plano aceito por Marcelo, F11.04. A aprovação do contrato não concede execução externa.

#### Scenario: A versão atual é aprovada por operador habilitado

Scenario ID: AC-APROVACAO-1

- **WHEN** a versão atual é aprovada por operador habilitado
- **THEN** simular entrega somente na conta e canal daquele episódio.

#### Scenario: O operador tenta aprovar em massa por aprovação anterior

Scenario ID: AC-APROVACAO-2

- **WHEN** o operador tenta aprovar em massa por aprovação anterior
- **THEN** negar extensão a outros clientes.

### Requirement: Piloto delimitado

Rule: BR-PILOTO
Decision: blocked

A plataforma SHALL exigir escopo explícito de teste por ambiente, conta, canal, destinatário, agente e prazo.

O piloto público de Yasmim SHALL exigir a prova privada de [D4](../../design.md#d4--colaboração-não-é-autonomia) além dos gates próprios.

Base: plano aceito por Marcelo, F11.05. Condição adicional: G6 no desenho. Não promover por inferência.

#### Scenario: A fixture cumpre todas as dimensões definidas

Scenario ID: AC-PILOTO-1

- **WHEN** a fixture cumpre todas as dimensões definidas
- **THEN** permitir o ensaio com receptor controlado e registrar evidência.
- **AND** a prova privada integra Administração autenticada e Inbox sintética; não autoriza teste com destinatário nem aprova conta, canal ou janela. A independência da prova interna em relação a G4 não aprova autoria, audiência ou leitura de retorno em provedor.

#### Scenario: Só o nome de exibição corresponde

Scenario ID: AC-PILOTO-2

- **WHEN** só o nome de exibição corresponde
- **THEN** não chamar transporte nem usar uma rota alternativa.

### Requirement: Concessão restrita por capacidade

Rule: BR-NIVEL
Decision: approved

A plataforma SHALL promover uma única classe de atendimento por decisão versionada e revogável.

Base: plano aceito por Marcelo, F11.06. A aprovação do contrato não concede execução externa.

#### Scenario: Aprovação específica libera perguntas gerais no direct

Scenario ID: AC-NIVEL-1

- **WHEN** aprovação específica libera perguntas gerais no direct
- **THEN** não ampliar para SMS, envio de cobrança ou alteração cadastral.

#### Scenario: O prazo da decisão expira

Scenario ID: AC-NIVEL-2

- **WHEN** o prazo da decisão expira
- **THEN** interromper a classe elevada sem renovar pelo uso.

### Requirement: Resposta pública contextual

Rule: BR-AUTOMATICO
Decision: approved

A plataforma SHALL responder no idioma do contato, com uma micropergunta quando necessária e sem prometer fatos não verificados.

Base: plano aceito por Marcelo, F11.07. A aprovação do contrato não concede execução externa.

#### Scenario: Há dúvida geral no Instagram

Scenario ID: AC-AUTOMATICO-1

- **WHEN** há dúvida geral no Instagram
- **THEN** orientar sobre Captador e bio quando pertinente, sem exigir cadastro ou enviar formulário bruto.

#### Scenario: É pedido de aluno por cobrança em SMS

Scenario ID: AC-AUTOMATICO-2

- **WHEN** é pedido de aluno por cobrança em SMS
- **THEN** orientar apenas ao canal autorizado sem consultar cadastro financeiro.

#### Scenario: O fluxo Z10K de MQL ou MQLS exige SMS DEF ainda não confirmado

Scenario ID: AC-AUTOMATICO-3

- **WHEN** o fluxo Z10K de MQL ou MQLS exige SMS DEF ainda não confirmado
- **THEN** preservar pendência antes da etapa de agenda, sem improvisar disparo.

### Requirement: Intervenção e retomada pública

Rule: BR-HUMANO
Decision: approved

A plataforma SHALL interromper automação em pedido de humano, bloqueio ou nova posse incompatível.

Base: plano aceito por Marcelo, F11.08. A aprovação do contrato não concede execução externa.

#### Scenario: Uma pessoa pede atendimento humano

Scenario ID: AC-HUMANO-1

- **WHEN** uma pessoa pede atendimento humano
- **THEN** emitir uma transferência com resumo privado e cancelar retorno automático conflitante.

#### Scenario: O responsável devolve o caso por ação vigente

Scenario ID: AC-HUMANO-2

- **WHEN** o responsável devolve o caso por ação vigente
- **THEN** revalidar escopo antes de admitir nova fala, sem repetir a anterior.

### Requirement: Qualidade e incidentes

Rule: BR-QUALIDADE
Decision: approved

A plataforma SHALL medir integridade, atraso, edição, demandas vencidas e custo com cobertura e versão explícitas.

Base: plano aceito por Marcelo, F11.09. A aprovação do contrato não concede execução externa.

#### Scenario: Revisão detecta publicação privada indevida mesmo com alta taxa de aceitação

Scenario ID: AC-QUALIDADE-1

- **WHEN** revisão detecta publicação privada indevida mesmo com alta taxa de aceitação
- **THEN** bloquear expansão, preservar evidência e acionar responsável.

#### Scenario: Uma resposta foi apenas editada sem incidente

Scenario ID: AC-QUALIDADE-2

- **WHEN** uma resposta foi apenas editada sem incidente
- **THEN** contar edição separadamente e não registrar vazamento.

### Requirement: Expansão por domínio e canal

Rule: BR-EXPANSAO
Decision: blocked

A expansão SHALL exigir critérios aceitos, ensaio de reversão, autorização e, para Yasmim, as provas de [D4](../../design.md#d4--colaboração-não-é-autonomia). Exigir F12.09 da mesma rota e geração se transferida; caso contrário, exigir qualificação e gates próprios da rota vigente.

Base: plano aceito por Marcelo, F11.10. Condição adicional: G6 no desenho. Não promover por inferência.

#### Scenario: Um recorte cumpre critérios, decisão e vigência

Scenario ID: AC-EXPANSAO-1

- **WHEN** um recorte cumpre critérios, decisão e vigência
- **THEN** liberar somente a combinação identificada.
- **AND** para Yasmim, consumir `rota-direta-yasmim` (F8.12), `prova-copiloto-privado` (F9.12, com `admin-agente` de F8.10) e `veto-entrega-piloto` (F9.13, AC-REVISAO-2/3) nos mesmos bytes, com perfil, versão efetiva e escopo identificados. Confirmar zero trabalho de entrega, despacho de entrega e envio para peça vigente e obsoleta no privado, sem exigir AC-REVISAO-1 nessa prova.

#### Scenario: Um canal similar não possui aprovação própria

Scenario ID: AC-EXPANSAO-2

- **WHEN** um canal similar não possui aprovação própria
- **THEN** manter o nível anterior sem promoção automática.
- **AND** bloquear expansão com prova privada ausente ou divergente, mesmo com qualidade pública satisfatória. Recibos privados não autorizam corte de banco ou canal nem substituem G5, G6, reversão e validação do novo escopo.

#### Scenario: O recorte proposto usa uma rota já transferida

Scenario ID: AC-EXPANSAO-3

- **WHEN** há prova posterior de F12.09 de exclusividade e paridade humana para a mesma organização, instalação, conta, inbox, canal e geração, e os demais critérios de expansão estão satisfeitos
- **THEN** a prova é elegível para a decisão daquela combinação. Prova ausente, expirada ou de outra rota ou geração mantém o nível anterior; em revogação, vetar novos efeitos e retornos obsoletos e conservar a posse humana, a autoridade do canal e a da base.

#### Scenario: O recorte proposto usa a rota vigente sem transferência

Scenario ID: AC-EXPANSAO-4

- **WHEN** a rota não foi transferida e há evidência própria de qualificação do caminho vigente, com seus gates satisfeitos
- **THEN** avaliar a autorização daquela combinação sem exigir F12.08 ou F12.09. Sem a prova própria, manter o nível anterior sem substituir a rota.
