## ADDED Requirements

### Requirement: Vocabulário multicanal

Rule: BR-CANAIS
Decision: approved

A plataforma SHALL representar canal distinto do intermediário no schema, no contrato e na apresentação.

Base: plano aceito por Marcelo, F4.01. A aprovação do contrato não concede execução externa.

#### Scenario: Instagram chega por intermediário suportado

Scenario ID: AC-CANAIS-1

- **WHEN** Instagram chega por intermediário suportado
- **THEN** registrar canal Instagram e plataforma separadamente.

#### Scenario: Um canal desconhecido aparece

Scenario ID: AC-CANAIS-2

- **WHEN** um canal desconhecido aparece
- **THEN** não registrá-lo como WhatsApp por valor padrão.

### Requirement: Vínculo de rota efetiva

Rule: BR-CONTAS
Decision: approved

A plataforma SHALL resolver organização, instalação, conta, inbox e canal sem depender de número padrão.

Base: plano aceito por Marcelo, F4.02. A aprovação do contrato não concede execução externa.

#### Scenario: A conta B usa o mesmo ID externo de conversa da A

Scenario ID: AC-CONTAS-1

- **WHEN** a conta B usa o mesmo ID externo de conversa da A
- **THEN** endereçar apenas a conexão vinculada ao evento B.

#### Scenario: A conexão B está arquivada

Scenario ID: AC-CONTAS-2

- **WHEN** a conexão B está arquivada
- **THEN** bloquear sem desviar para a conta A.

### Requirement: Interlocutor sem cadastro

Rule: BR-IDENTIDADES
Decision: approved

A plataforma SHALL separar identidade de canal, pessoa conciliada e oportunidade comercial.

Base: plano aceito por Marcelo, F4.03. A aprovação do contrato não concede execução externa.

#### Scenario: Chega primeira dúvida no direct sem telefone

Scenario ID: AC-IDENTIDADES-1

- **WHEN** chega primeira dúvida no direct sem telefone
- **THEN** criar apenas o vínculo de conversa permitido, sem exigir oferta ou lead.

#### Scenario: Dois cadastros compartilham nome ou telefone

Scenario ID: AC-IDENTIDADES-2

- **WHEN** dois cadastros compartilham nome ou telefone
- **THEN** não fundir nem revelar histórico alheio.

#### Scenario: A pessoa troca de telefone e o anterior passa a terceiro

Scenario ID: AC-IDENTIDADES-3

- **WHEN** a pessoa troca de telefone e o anterior passa a terceiro
- **THEN** encerrar vigência anterior e exigir nova prova antes de reunir o histórico.

### Requirement: Histórico de threads e vigência

Rule: BR-THREADS
Decision: approved

A plataforma SHALL manter relação versionada entre conversa lógica e threads remotas.

Base: plano aceito por Marcelo, F4.04. A aprovação do contrato não concede execução externa.

#### Scenario: Provedor substitui thread com vínculo forte verificado

Scenario ID: AC-THREADS-1

- **WHEN** provedor substitui thread com vínculo forte verificado
- **THEN** preservar histórico e definir a rota vigente, sem apagar a anterior.

#### Scenario: A thread muda e a conta receptora não confere

Scenario ID: AC-THREADS-2

- **WHEN** a thread muda e a conta receptora não confere
- **THEN** isolar o evento e não reutilizar a sessão.

### Requirement: Mensagens, revisões e anexos

Rule: BR-MIDIA
Decision: approved

A plataforma SHALL preservar direção, autoria, revisão, audiência e referência privada de mídia.

Base: plano aceito por Marcelo, F4.05. A aprovação do contrato não concede execução externa.

#### Scenario: O áudio tem derivação pendente

Scenario ID: AC-MIDIA-1

- **WHEN** o áudio tem derivação pendente
- **THEN** aguardar ou sinalizar limitação sem inventar o conteúdo.

#### Scenario: A revisão redigida torna o anexo inelegível

Scenario ID: AC-MIDIA-2

- **WHEN** a revisão redigida torna o anexo inelegível
- **THEN** invalidar acesso e derivados sem ressuscitar conteúdo por replay.

### Requirement: Isolamento das audiências

Rule: BR-AUDIENCIA
Decision: approved

A plataforma SHALL distinguir DM, nota de lead, comentário privado, pedido à equipe e rascunho revisável em todas as projeções.

Base: plano aceito por Marcelo, F4.06. A aprovação do contrato não concede execução externa.

#### Scenario: A nota privada possui autor e audiência válidos

Scenario ID: AC-AUDIENCIA-1

- **WHEN** a nota privada possui autor e audiência válidos
- **THEN** disponibilizar somente a participantes autorizados.

#### Scenario: Uma mensagem pública contém o mesmo texto e prefixo

Scenario ID: AC-AUDIENCIA-2

- **WHEN** uma mensagem pública contém o mesmo texto e prefixo
- **THEN** mantê-la pública sem chamar o copiloto ou exibir nota.

### Requirement: Agrupamento por conversa

Rule: BR-RAJADA
Decision: approved

A plataforma SHALL agrupar apenas mensagens elegíveis do mesmo episódio, canal, conexão, conversa e audiência.

Base: plano aceito por Marcelo, F4.07. A aprovação do contrato não concede execução externa.

#### Scenario: Duas mensagens da mesma conversa entram na janela de espera

Scenario ID: AC-RAJADA-1

- **WHEN** duas mensagens da mesma conversa entram na janela de espera
- **THEN** admitir ambas e gerar um turno que cobre os dois IDs.

#### Scenario: O mesmo contato usa SMS durante a rajada de Instagram

Scenario ID: AC-RAJADA-2

- **WHEN** o mesmo contato usa SMS durante a rajada de Instagram
- **THEN** manter dois trabalhos e responder na rota correspondente.

### Requirement: Fronteira e responsabilidade da demanda

Rule: BR-DEMANDA
Decision: approved

A plataforma SHALL permitir vínculo N:N de demandas e conversas com dono, próximo passo, histórico e desfecho.

Base: plano aceito por Marcelo, F4.08. A aprovação do contrato não concede execução externa.

Na [Inbox](../plataforma-agrelli/spec.md#05-atendimento-e-comunicação), usar o mesmo ID de demanda do CRM. Abrir thread não cria lead; fechá-la não quita obrigação.

#### Scenario: Abre-se a primeira demanda na revisão inicial da conversa

Scenario ID: AC-DEMANDA-1

- **WHEN** abre-se a primeira demanda na revisão inicial da conversa
- **THEN** preservar o atendimento e vincular obrigação em curso.

#### Scenario: A demanda é trocada ou encerrada antes do efeito

Scenario ID: AC-DEMANDA-2

- **WHEN** a demanda é trocada ou encerrada antes do efeito
- **THEN** vetar trabalho antigo sem transferi-lo à nova demanda.

### Requirement: Transferência e retomada

Rule: BR-HANDOFF
Decision: approved

A plataforma SHALL silenciar a fala autônoma e cancelar retornos incompatíveis durante intervenção humana sem vedar assistência privada.

Base: plano aceito por Marcelo, F4.09. A aprovação do contrato não concede execução externa.

Claim atômico por revisão vigente. Supervisão em leitura não assume posse; retorno obsoleto não sai. Assistência privada segue [D4](../../design.md#d4--colaboração-não-é-autonomia).

#### Scenario: O operador assume no meio da geração

Scenario ID: AC-HANDOFF-1

- **WHEN** o operador assume no meio da geração
- **THEN** impedir saída autônoma e manter dono humano.

#### Scenario: O mesmo operador pede ajuda privada autorizada

Scenario ID: AC-HANDOFF-2

- **WHEN** o mesmo operador pede ajuda privada autorizada
- **THEN** permitir rascunho sem reativar a automação.

#### Scenario: Um pedido de humano é repetido durante um caso já aberto

Scenario ID: AC-HANDOFF-3

- **WHEN** um pedido de humano é repetido durante um caso já aberto
- **THEN** atualizar a demanda existente sem duplicar o chamado ou perder a nova mensagem.

### Requirement: Veto final por política vigente

Rule: BR-ENTREGA
Decision: approved

A plataforma SHALL revalidar conta, consentimento, bloqueio, revisão, destinatário, limite e concessão no executor.

Base: plano aceito por Marcelo, F4.10. A aprovação do contrato não concede execução externa.

O veto vale também para follow-up preparado ou reservado; preservar a obrigação pertinente quando há ação humana ou reconciliação pendente, sem mudar de conta ou escritor para tentar concluir o efeito.

#### Scenario: O texto aprovado permanece válido e existe escritor único

Scenario ID: AC-ENTREGA-1

- **WHEN** o texto aprovado permanece válido e existe escritor único
- **THEN** entregar só o corpo aprovado e registrar aceite separadamente.

#### Scenario: Chega STOP inequívoco antes da chamada externa

Scenario ID: AC-ENTREGA-2

- **WHEN** chega STOP inequívoco antes da chamada externa
- **THEN** cancelar saída e o follow-up correspondente, sem ignorar a mudança.
