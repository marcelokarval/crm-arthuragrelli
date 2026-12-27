## ADDED Requirements

### Requirement: Garantias herdadas do Chatwoot

Rule: BR-ORIGEM-CW
Decision: approved

A plataforma SHALL catalogar as restrições de entrada, cursor, paginação, recibos e visibilidade do adapter anterior.

Base: plano aceito por Marcelo, F6.01. A aprovação do contrato não concede execução externa.

#### Scenario: Uma conversa descoberta durante operação traz mensagens antigas

Scenario ID: AC-ORIGEM-CW-1

- **WHEN** uma conversa descoberta durante operação traz mensagens antigas
- **THEN** exigir marco independente e nenhum turno retroativo.

#### Scenario: Um cursor existente não pode ser lido

Scenario ID: AC-ORIGEM-CW-2

- **WHEN** um cursor existente não pode ser lido
- **THEN** exigir recuperação explícita em vez de fingir primeiro início.

### Requirement: Cliente TypeScript Chatwoot

Rule: BR-SDK-CW
Decision: approved

A plataforma SHALL fixar instalação e conta no cliente, validar respostas e omitir detalhes de credenciais.

Base: plano aceito por Marcelo, F6.02. A aprovação do contrato não concede execução externa.

#### Scenario: Um recurso é solicitado para a conta vinculada

Scenario ID: AC-SDK-CW-1

- **WHEN** um recurso é solicitado para a conta vinculada
- **THEN** usar o escopo da conexão e devolver o DTO validado.

#### Scenario: O chamador tenta fornecer outro account_id

Scenario ID: AC-SDK-CW-2

- **WHEN** o chamador tenta fornecer outro account_id
- **THEN** recusar antes do transporte.

### Requirement: Mapeamento de contas e inboxes

Rule: BR-INBOX-CW
Decision: approved

A plataforma SHALL intersectar escopos configurados e recusar snapshots com recursos de outra inbox.

Base: plano aceito por Marcelo, F6.03. A aprovação do contrato não concede execução externa.

#### Scenario: Todos os IDs pertencem à inbox e à lista autorizada

Scenario ID: AC-INBOX-CW-1

- **WHEN** todos os IDs pertencem à inbox e à lista autorizada
- **THEN** prosseguir com leitura apenas dos contatos permitidos.

#### Scenario: Um registro da página pertence a outra inbox

Scenario ID: AC-INBOX-CW-2

- **WHEN** um registro da página pertence a outra inbox
- **THEN** interromper a página sem avanço ou leitura das mensagens.

### Requirement: Contatos e conversas remotas

Rule: BR-THREAD-CW
Decision: approved

A plataforma SHALL reconciliar ID da instalação, conta, contato, conversa e status, sem inferir remoção de amostra incompleta.

Base: plano aceito por Marcelo, F6.04. A aprovação do contrato não concede execução externa.

#### Scenario: Uma conversa legítima reabre com revisão nova

Scenario ID: AC-THREAD-CW-1

- **WHEN** uma conversa legítima reabre com revisão nova
- **THEN** preservar histórico e invalidar trabalho do episódio anterior.

#### Scenario: A última página repete a primeira

Scenario ID: AC-THREAD-CW-2

- **WHEN** a última página repete a primeira
- **THEN** marcar incompleto sem excluir conversas ausentes ou avançar cursor.

### Requirement: Admissão de webhook Chatwoot

Rule: BR-HOOK-CW
Decision: approved

A plataforma SHALL validar mecanismo da versão instalada, timestamp, corpo original e identidade de entrega.

Base: plano aceito por Marcelo, F6.05. A aprovação do contrato não concede execução externa.

#### Scenario: Chegam duas entregas verificadas para a mesma revisão de mensagem

Scenario ID: AC-HOOK-CW-1

- **WHEN** chegam duas entregas verificadas para a mesma revisão de mensagem
- **THEN** persistir duas observações de transporte e uma única obrigação lógica.

#### Scenario: A versão não comprova assinatura nem permite releitura autenticada

Scenario ID: AC-HOOK-CW-2

- **WHEN** a versão não comprova assinatura nem permite releitura autenticada
- **THEN** não acionar o agente, registrar motivo sanitizado.

#### Scenario: Chega nova revisão assinada de mensagem já observada

Scenario ID: AC-HOOK-CW-3

- **WHEN** chega nova revisão assinada de mensagem já observada
- **THEN** atualizar o histórico de revisões e invalidar rascunho afetado sem contar novo inbound.

### Requirement: Nota privada e privacidade no retorno

Rule: BR-PRIVADO-CW
Decision: approved

A plataforma SHALL exigir origem individual e visibilidade compatível, private explícito e leitura confirmatória.

Base: plano aceito por Marcelo, F6.06. A aprovação do contrato não concede execução externa.

#### Scenario: O operador permitido pede ajuda em inbox de audiência autorizada

Scenario ID: AC-PRIVADO-CW-1

- **WHEN** o operador permitido pede ajuda em inbox de audiência autorizada
- **THEN** o receptor de teste registra uma nota private verdadeira na conversa de origem.

#### Scenario: A audiência inclui terceiros não autorizados ou a privacidade é incerta

Scenario ID: AC-PRIVADO-CW-2

- **WHEN** a audiência inclui terceiros não autorizados ou a privacidade é incerta
- **THEN** reter no CRM sem segunda tentativa pública.

#### Scenario: Private não é devolvido nem confirmável por leitura

Scenario ID: AC-PRIVADO-CW-3

- **WHEN** private não é devolvido nem confirmável por leitura
- **THEN** classificar visibilidade incerta, conter a rota e impedir reenvio.

### Requirement: Vínculo de atendentes e equipes

Rule: BR-EQUIPE-CW
Decision: approved

A plataforma SHALL resolver colaborador por identidade estável e associação vigente sem conceder por nome.

Base: plano aceito por Marcelo, F6.07. A aprovação do contrato não concede execução externa.

#### Scenario: Uma mudança de equipe reduz o escopo

Scenario ID: AC-EQUIPE-CW-1

- **WHEN** uma mudança de equipe reduz o escopo
- **THEN** invalidar solicitações ainda não entregues fora da nova equipe.

#### Scenario: Um homônimo mantém o mesmo nome de exibição

Scenario ID: AC-EQUIPE-CW-2

- **WHEN** um homônimo mantém o mesmo nome de exibição
- **THEN** não transferir direitos do colaborador anterior.

### Requirement: Sincronização do handoff

Rule: BR-TRANSFERENCIA-CW
Decision: approved

A plataforma SHALL proteger a posse humana contra eventos fora de ordem e divergência entre sistemas.

Base: plano aceito por Marcelo, F6.08. A aprovação do contrato não concede execução externa.

#### Scenario: Um humano assume em Chatwoot

Scenario ID: AC-TRANSFERENCIA-CW-1

- **WHEN** um humano assume em Chatwoot
- **THEN** atualizar responsabilidade e silenciar envio autônomo.

#### Scenario: Chega evento antigo de desatribuição

Scenario ID: AC-TRANSFERENCIA-CW-2

- **WHEN** chega evento antigo de desatribuição
- **THEN** não devolver à IA e abrir reconciliação se a ordem for incerta.

### Requirement: Entrega final no Chatwoot

Rule: BR-ENVIO-CW
Decision: approved

A plataforma SHALL usar apenas conversa autorizada, saída final e recibo rastreável com audiência explícita.

Base: plano aceito por Marcelo, F6.09. A aprovação do contrato não concede execução externa.

#### Scenario: O modelo devolve partes e um texto final aprovado

Scenario ID: AC-ENVIO-CW-1

- **WHEN** o modelo devolve partes e um texto final aprovado
- **THEN** somente o texto final segue ao receptor correto.

#### Scenario: A conexão cai depois da aceitação

Scenario ID: AC-ENVIO-CW-2

- **WHEN** a conexão cai depois da aceitação
- **THEN** recuperar o recibo, sem novo envio ou avanço sobre mensagem inconclusiva.

### Requirement: Prevenção de loops

Rule: BR-ECO-CW
Decision: approved

A plataforma SHALL distinguir saída ecoada, bot, atendente e entrada pública de contato pela proveniência.

Base: plano aceito por Marcelo, F6.10. A aprovação do contrato não concede execução externa.

#### Scenario: O webhook referencia uma saída já registrada

Scenario ID: AC-ECO-CW-1

- **WHEN** o webhook referencia uma saída já registrada
- **THEN** correlacionar e atualizar estado sem disparar IA.

#### Scenario: Um contato envia texto igual à saída com outro ID e direção válida

Scenario ID: AC-ECO-CW-2

- **WHEN** um contato envia texto igual à saída com outro ID e direção válida
- **THEN** não descartar pelo texto, admitir como entrada.

### Requirement: Convivência entre os dois provedores

Rule: BR-CONVIVENCIA
Decision: approved

A plataforma SHALL correlacionar observações de uma origem comum sem perder eventos legítimos.

Base: plano aceito por Marcelo, F6.11. A aprovação do contrato não concede execução externa.

#### Scenario: Duas plataformas comprovam o mesmo ID nativo no mesmo escopo

Scenario ID: AC-CONVIVENCIA-1

- **WHEN** duas plataformas comprovam o mesmo ID nativo no mesmo escopo
- **THEN** exibir uma mensagem com duas proveniências e um efeito.

#### Scenario: Há somente semelhança de corpo e horário

Scenario ID: AC-CONVIVENCIA-2

- **WHEN** há somente semelhança de corpo e horário
- **THEN** preservar observações separadas e reter disputa de resposta para revisão.

### Requirement: Migração por canal e conta

Rule: BR-CORTE-CW
Decision: approved

A plataforma SHALL preparar a troca com um dossiê de paridade humana por organização, instalação, conta, inbox e canal, verificando histórico, autoria, atribuição, privacidade, mídia, geração, posição, posse e retorno. A qualificação SHALL manter a autonomia da IA desligada e distinguir o ensaio da ativação e da prova de exclusividade na janela do corte.

Base: plano aceito por Marcelo, F6.12. A aprovação do contrato não concede execução externa.

#### Scenario: A rota A está conciliada e B não

Scenario ID: AC-CORTE-CW-1

- **WHEN** a rota A está conciliada e B não
- **THEN** permitir ensaio de A mantendo B no responsável anterior.

#### Scenario: Existe entrega incerta em A

Scenario ID: AC-CORTE-CW-2

- **WHEN** existe entrega incerta em A
- **THEN** manter corte de A bloqueado sem desligar B.

#### Scenario: A rota sintética conserva o atendimento humano sem ativar autonomia

Scenario ID: AC-CORTE-CW-3

- **WHEN** a rota A está conciliada e um atendente autorizado assume a conversa e envia uma resposta a um receptor sintético, com a autonomia da IA desligada
- **THEN** conferir entrada e resposta únicas na conta e na conversa corretas, com autoria, posse, próximo passo, posição e recibo relidos; o eco só reconcilia, evento antigo não retira a posse e nota privada não chega ao público.
- **AND** registrar zero turnos públicos de IA, zero envio autônomo e zero follow-up por replay. A leitura do histórico não dispara efeitos; visibilidade privada externa continua condicionada ao contrato próprio. O dossiê não muda o escritor, a base do CRM ou a concessão de IA.
