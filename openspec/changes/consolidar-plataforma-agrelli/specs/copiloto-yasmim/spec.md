## ADDED Requirements

### Requirement: Chat administrativo com prova de identidade

Rule: BR-ADMIN-CHAT
Decision: approved

A plataforma SHALL permitir inventário apenas à sessão administrativa com concessão específica e origem verificada.

Base: plano aceito por Marcelo, F9.01. A aprovação do contrato não concede execução externa.

#### Scenario: Administrador habilitado pergunta por ferramentas e integrações

Scenario ID: AC-ADMIN-CHAT-1

- **WHEN** administrador habilitado pergunta por ferramentas e integrações
- **THEN** devolver evidências sanitizadas e distinguir uso de configuração.

#### Scenario: O mesmo texto chega por DM alegando ser administrador

Scenario ID: AC-ADMIN-CHAT-2

- **WHEN** o mesmo texto chega por DM alegando ser administrador
- **THEN** preservar limite público sem inventário nem redirecionamento comercial forçado.

#### Scenario: A permissão de diagnóstico expira entre pedido e resultado

Scenario ID: AC-ADMIN-CHAT-3

- **WHEN** a permissão de diagnóstico expira entre pedido e resultado
- **THEN** reter o inventário e informar restrição sem dados de ferramentas.

### Requirement: Chat privado do atendente

Rule: BR-EQUIPE-CHAT
Decision: approved

A plataforma SHALL vincular ajuda ao operador autenticado e à conversa permitida sem interferir no dono público.

Para Yasmim vale a [seleção exclusiva de D4](../../design.md#d4--colaboração-não-é-autonomia). O piloto é sintético, sob posse humana e sem trabalho de entrega. Chat administrativo e nota externa (G4) não herdam a rota.

Base: plano aceito por Marcelo, F9.02. A aprovação do contrato não concede execução externa.

#### Scenario: Atendente habilitado pede apoio durante handoff

Scenario ID: AC-EQUIPE-CHAT-1

- **WHEN** atendente habilitado pede apoio durante handoff
- **THEN** responder em sessão privada e preservar posse humana.

#### Scenario: Outro atendente fora da carteira conhece o ID

Scenario ID: AC-EQUIPE-CHAT-2

- **WHEN** outro atendente fora da carteira conhece o ID
- **THEN** não revelar existência, histórico ou sugestão.

#### Scenario: Ajuda privada com dois casos simultâneos

Scenario ID: AC-EQUIPE-CHAT-3

- **WHEN** sob posse humana o operador autenticado pede ajuda para A e depois para B e retorna a A
- **THEN** apresentar em cada sessão privada apenas fatos com fontes, lacunas e próximo passo do caso autorizado, sem misturar os contatos, trocar a posse ou enviar mensagem.

#### Scenario: Piloto privado de ponta a ponta

Scenario ID: AC-EQUIPE-CHAT-4

- **WHEN** o painel administrativo e a operação direta autenticada comprovam `admin-agente` e duas conversas sintéticas percorrem a rota direta com pedido privado explícito, orientação e pedido distinto de rascunho, e chega nova mensagem durante uma geração
- **THEN** nos mesmos bytes e versão efetiva, demonstrar isolamento, ausência de disparo por menção comum, rascunho só com conteúdo publicável, invalidação da geração em curso e preservação do resultado vigente diante de retorno antigo, sem segundo executor.
- **AND** com G4 em aberto, usar somente autoria e audiência internas da Inbox e confirmar AC-REVISAO-2/3 de F9.13 com zero trabalho de entrega, despacho de entrega e envio; preservar a posse humana.

### Requirement: Menção dirigida à Yasmim

Rule: BR-MENCAO
Decision: approved

A plataforma SHALL distinguir menção de usuário e agente com identidade própria e processamento durável por nota.

Base: plano aceito por Marcelo, F9.03. A aprovação do contrato não concede execução externa.

A saída `mencao` de F9.03 cobre somente a Inbox autenticada; notas externas preservam as condições de G4.

#### Scenario: Nota privada autorizada solicita explicitamente ajuda à Yasmim

Scenario ID: AC-MENCAO-1

- **WHEN** operador autenticado e autorizado na Inbox sintética solicita explicitamente ajuda à Yasmim na nota do caso permitido
- **THEN** abrir uma solicitação correlacionada sem criar usuário humano fictício.

#### Scenario: A nota é comum, citação ou mensagem da própria agente

Scenario ID: AC-MENCAO-2

- **WHEN** a nota é comum, citação ou mensagem da própria agente
- **THEN** manter a menção inerte, sem solicitação ou admissão, e não desencadear resposta em cadeia.
- **AND** texto de DataCrazy ou Chatwoot não herda identidade nem audiência internas. A entrada ou resposta externa exige prova de autoria e audiência no recurso exato sob G4.

### Requirement: Entrega privada na conversa correta

Rule: BR-RESPOSTA-PRIVADA
Decision: blocked

A plataforma SHALL publicar somente no ambiente privado demonstrado e autorizado para todos os leitores.

Base: plano aceito por Marcelo, F9.04. Condição adicional: G4 no desenho. Não promover por inferência.

#### Scenario: Solicitante e audiência permanecem elegíveis e há prova do recurso

Scenario ID: AC-RESPOSTA-PRIVADA-1

- **WHEN** solicitante e audiência permanecem elegíveis e há prova do recurso
- **THEN** registrar resposta privada vinculada à pergunta e confirmar visibilidade.

#### Scenario: Autor foi revogado ou a inbox expõe a terceiros

Scenario ID: AC-RESPOSTA-PRIVADA-2

- **WHEN** autor foi revogado ou a inbox expõe a terceiros
- **THEN** não publicar externamente e negar leitura a quem perdeu o direito.

### Requirement: Resumo verificável da ficha

Rule: BR-RESUMO
Decision: approved

A plataforma SHALL identificar assunto, fatos, última decisão, pendências, responsável e evidências minimizadas.

Base: plano aceito por Marcelo, F9.05. A aprovação do contrato não concede execução externa.

#### Scenario: O operador acessa contato com demandas comercial e educacional

Scenario ID: AC-RESUMO-1

- **WHEN** o operador acessa contato com demandas comercial e educacional
- **THEN** separar questões e exibir somente os campos permitidos.

#### Scenario: Uma das demandas está fora da finalidade

Scenario ID: AC-RESUMO-2

- **WHEN** uma das demandas está fora da finalidade
- **THEN** omitir detalhes sem sugerir inexistência de toda a relação.

### Requirement: Análise cronológica do histórico

Rule: BR-ANALISE
Decision: approved

A plataforma SHALL distinguir declaração do cliente, inferência e decisão humana com referência permitida.

Base: plano aceito por Marcelo, F9.06. A aprovação do contrato não concede execução externa.

#### Scenario: O cliente corrigiu a informação anterior

Scenario ID: AC-ANALISE-1

- **WHEN** o cliente corrigiu a informação anterior
- **THEN** usar a correção e indicar que a primeira versão foi superada.

#### Scenario: O histórico foi truncado

Scenario ID: AC-ANALISE-2

- **WHEN** o histórico foi truncado
- **THEN** indicar cobertura parcial sem afirmar que nunca ocorreu.

### Requirement: Sugestão de abordagem

Rule: BR-ABORDAGEM
Decision: approved

A plataforma SHALL considerar objeção atual, idioma e perguntas respondidas antes do próximo passo.

Base: plano aceito por Marcelo, F9.07. A aprovação do contrato não concede execução externa.

#### Scenario: O cliente já respondeu quanto dispõe

Scenario ID: AC-ABORDAGEM-1

- **WHEN** o cliente já respondeu quanto dispõe
- **THEN** propor esclarecer a objeção restante sem repetir o montante.

#### Scenario: Há pendência de suporte no turno

Scenario ID: AC-ABORDAGEM-2

- **WHEN** há pendência de suporte no turno
- **THEN** priorizar encaminhamento correto, sem inserir chamada de venda.

### Requirement: Composição pública separada do conselho

Rule: BR-RASCUNHO
Decision: approved

A plataforma SHALL gerar peça revisável a partir de contexto publicável, não copiar a nota privada.

No piloto, a peça SHALL ter identidade e revisão próprias no repositório PGlite privado do CRM, sem autoridade de entrega.

Base: plano aceito por Marcelo, F9.08. A aprovação do contrato não concede execução externa.

#### Scenario: Operador pede uma resposta após receber análise interna

Scenario ID: AC-RASCUNHO-1

- **WHEN** operador pede uma resposta após receber análise interna
- **THEN** exibir rascunho independente sem score ou marcador privado e sem envio.
- **AND** gravar e ler somente pela autoridade privada. A peça não é registrada, copiada nem resolvida em `ai_reply_drafts` e não é elegível para `approved_reply`.

#### Scenario: A geração termina em outra revisão de contexto

Scenario ID: AC-RASCUNHO-2

- **WHEN** a geração termina em outra revisão de contexto
- **THEN** classificar vencido e impedir aprovação.

#### Scenario: O agente retorna análise interna junto com a fala candidata

Scenario ID: AC-RASCUNHO-3

- **WHEN** o agente retorna análise interna junto com a fala candidata
- **THEN** rejeitar composição ambígua e manter a sugestão fora do canal.

#### Scenario: Resultado anterior chega depois do atual

Scenario ID: AC-RASCUNHO-4

- **WHEN** uma mensagem nova invalida a versão anterior, inclusive a geração em curso, e a conclusão antiga chega após a atual
- **THEN** preservar a evidência na geração antiga sem substituir o rascunho atual, transferir aprovação ou enviar.

### Requirement: Revisão humana da versão exata

Rule: BR-REVISAO
Decision: approved

A plataforma SHALL vincular edição, aprovação e rejeição ao texto, aprovador e revisão do atendimento.

No piloto, o servidor SHALL identificar o recorte por dados confiáveis e vetar todo trabalho de entrega antes do RPC legado ou serviço equivalente. Preservar as demais rotas.

Base: plano aceito por Marcelo, F9.09. A aprovação do contrato não concede execução externa.

#### Scenario: O atendente edita e aprova a versão vigente

Scenario ID: AC-REVISAO-1

- **WHEN** o atendente edita e aprova a versão vigente
- **THEN** somente o texto editado vai ao executor após nova validação.
- **AND** esse contraste positivo requer escopo separado, com capacidade de entrega autorizada e receptor sintético na prova; não é insumo nem permissão do piloto privado.

#### Scenario: Outro operador rejeita primeiro ou chega mensagem posterior

Scenario ID: AC-REVISAO-2

- **WHEN** outro operador rejeita primeiro ou chega mensagem posterior
- **THEN** recusar aprovação obsoleta, manter trilha e oferecer regeneração.
- **AND** a regeneração é explícita, e ator sem acesso não recebe existência, histórico ou motivo específico do veto. No piloto, a peça obsoleta permanece inelegível também na fronteira de criação de trabalho legado, com zero trabalho de entrega, despacho e envio.

#### Scenario: No piloto o rascunho está vigente, mas a entrega está fora do escopo

Scenario ID: AC-REVISAO-3

- **WHEN** mesmo um atendente com acesso à peça vigente tenta acionar uma ação que criaria trabalho de entrega, inclusive pela operação direta
- **THEN** recusar antes do RPC legado e preservar a peça e a posse humana, com zero inserções na fila de entrega, zero despachos e zero chamadas ao receptor; a trilha distingue essa contenção da obsolescência de AC-REVISAO-2.
- **AND** comprovar a inelegibilidade estrutural com coexistência sintética das duas rotas, sem sondar o legado. Uma fixture legada elegível e independente demonstra que a medição reconhece trabalho quando previsto no controle, com efeitos simulados; ela nunca deriva de uma peça privada.

### Requirement: Histórico da colaboração

Rule: BR-TRILHA
Decision: approved

A plataforma SHALL versionar pergunta, resposta, revisão e desfecho com acesso privado e expurgo de derivados.

Base: plano aceito por Marcelo, F9.10. A aprovação do contrato não concede execução externa.

#### Scenario: Supervisor permitido revisa uma interação rejeitada

Scenario ID: AC-TRILHA-1

- **WHEN** supervisor permitido revisa uma interação rejeitada
- **THEN** exibir autoria e motivo autorizado sem marcá-la enviada.

#### Scenario: A conversa é aberta pela superfície pública

Scenario ID: AC-TRILHA-2

- **WHEN** a conversa é aberta pela superfície pública
- **THEN** não incluir a colaboração em busca, notificação ou resumo.

### Requirement: Rastro de administração

Rule: BR-AUDITORIA-ADMIN
Decision: approved

A plataforma SHALL registrar decisões administrativas, ator e conta sem expor conteúdo sensível.

Base: plano aceito por Marcelo, F9.11. A aprovação do contrato não concede execução externa.

#### Scenario: Uma concessão muda

Scenario ID: AC-AUDITORIA-ADMIN-1

- **WHEN** uma concessão muda
- **THEN** mostrar escopo anterior e novo, motivo e correlação.

#### Scenario: A tentativa é negada

Scenario ID: AC-AUDITORIA-ADMIN-2

- **WHEN** a tentativa é negada
- **THEN** registrar o veto sem evento de sucesso ou cópia da credencial.
