## ADDED Requirements

### Requirement: Registro versionado de fornecedores

Rule: BR-REGISTRY
Decision: approved

A plataforma SHALL resolver provedor e versão por conexão registrada sem presumir ativação.

Base: plano aceito por Marcelo, F3.01. A aprovação do contrato não concede execução externa.

#### Scenario: Existe implementação Google já compatível

Scenario ID: AC-REGISTRY-1

- **WHEN** existe implementação Google já compatível
- **THEN** registrar ponte ao módulo existente sem duplicar transporte.

#### Scenario: O provedor solicitado não está no catálogo

Scenario ID: AC-REGISTRY-2

- **WHEN** o provedor solicitado não está no catálogo
- **THEN** recusar sem escolher o primeiro disponível.

### Requirement: Contrato de SDK e tradução

Rule: BR-ADAPTER
Decision: approved

A plataforma SHALL validar dados externos antes de normalizar, sem regra comercial no transporte.

Base: plano aceito por Marcelo, F3.02. A aprovação do contrato não concede execução externa.

#### Scenario: Um DTO conhecido chega com campo opcional novo

Scenario ID: AC-ADAPTER-1

- **WHEN** um DTO conhecido chega com campo opcional novo
- **THEN** preservar a semântica existente e a versão da tradução.

#### Scenario: Falta campo obrigatório de origem

Scenario ID: AC-ADAPTER-2

- **WHEN** falta campo obrigatório de origem
- **THEN** quarentenar sem produzir fato de negócio.

### Requirement: Permissão por operação

Rule: BR-CAPACIDADES
Decision: approved

A plataforma SHALL calcular oferta por conta, versão, canal, concessão e saúde da operação.

Base: plano aceito por Marcelo, F3.03. A aprovação do contrato não concede execução externa.

#### Scenario: Uma conexão lê dados mas teve escrita suspensa

Scenario ID: AC-CAPACIDADES-1

- **WHEN** uma conexão lê dados mas teve escrita suspensa
- **THEN** manter consulta e esconder execução das ferramentas disponíveis.

#### Scenario: A mesma conta pede envio por API direta

Scenario ID: AC-CAPACIDADES-2

- **WHEN** a mesma conta pede envio por API direta
- **THEN** recusar antes da chamada remota mesmo que a UI esteja desatualizada.

### Requirement: Propriedade da credencial

Rule: BR-CONEXAO
Decision: approved

A plataforma SHALL resolver segredo apenas por referência interna autorizada e confirmar a conta da credencial.

Base: plano aceito por Marcelo, F3.04. A aprovação do contrato não concede execução externa.

#### Scenario: A chave rotacionada identifica a mesma conta

Scenario ID: AC-CONEXAO-1

- **WHEN** a chave rotacionada identifica a mesma conta
- **THEN** revalidar capacidades e invalidar uso da versão anterior.

#### Scenario: A chave identifica conta diferente

Scenario ID: AC-CONEXAO-2

- **WHEN** a chave identifica conta diferente
- **THEN** suspender a conexão e não migrar seus vínculos automaticamente.

### Requirement: Transporte com orçamento por conta

Rule: BR-HTTP
Decision: approved

A plataforma SHALL reutilizar conexões com prazo, limite de corpo, paginação e repetição limitada apenas para operações seguras.

Base: plano aceito por Marcelo, F3.05. A aprovação do contrato não concede execução externa.

#### Scenario: A leitura recebe limite temporário com prazo válido

Scenario ID: AC-HTTP-1

- **WHEN** a leitura recebe limite temporário com prazo válido
- **THEN** respeitar a janela e o orçamento sem paralisar outras contas.

#### Scenario: Um POST perde a resposta

Scenario ID: AC-HTTP-2

- **WHEN** um POST perde a resposta
- **THEN** não aplicar a política de nova tentativa das leituras.

### Requirement: Admissão verificável de eventos

Rule: BR-WEBHOOK
Decision: approved

A plataforma SHALL verificar bytes e origem, derivar organização, registrar evento e obrigação antes de confirmar.

Base: plano aceito por Marcelo, F3.06. A aprovação do contrato não concede execução externa.

#### Scenario: Uma entrega válida é repetida com novo identificador HTTP

Scenario ID: AC-WEBHOOK-1

- **WHEN** uma entrega válida é repetida com novo identificador HTTP
- **THEN** devolver a referência de negócio anterior sem novo despacho.

#### Scenario: O corpo aponta outra organização ou a origem é inválida

Scenario ID: AC-WEBHOOK-2

- **WHEN** o corpo aponta outra organização ou a origem é inválida
- **THEN** rejeitar sem tocar a organização indicada.

### Requirement: Sincronização retomável

Rule: BR-CURSOR
Decision: approved

A plataforma SHALL guardar posição por conta e recurso apenas até o prefixo completo admissível.

Base: plano aceito por Marcelo, F3.07. A aprovação do contrato não concede execução externa.

#### Scenario: A última página foi gravada e o processo reinicia

Scenario ID: AC-CURSOR-1

- **WHEN** a última página foi gravada e o processo reinicia
- **THEN** recomeçar da posição confirmada sem reproduzir turnos históricos.

#### Scenario: Um token de página se repete antes do término

Scenario ID: AC-CURSOR-2

- **WHEN** um token de página se repete antes do término
- **THEN** declarar coleta incompleta e preservar o ponto seguro.

### Requirement: Recibo por intenção e observação

Rule: BR-RECIBO
Decision: approved

A plataforma SHALL distinguir intenção, tentativa e confirmação do provedor com revisão e audiência imutáveis.

Base: plano aceito por Marcelo, F3.08. A aprovação do contrato não concede execução externa.

#### Scenario: A mesma intenção com o mesmo corpo é solicitada duas vezes

Scenario ID: AC-RECIBO-1

- **WHEN** a mesma intenção com o mesmo corpo é solicitada duas vezes
- **THEN** usar uma obrigação e o mesmo resultado conhecido.

#### Scenario: A mesma chave é apresentada para outro destino

Scenario ID: AC-RECIBO-2

- **WHEN** a mesma chave é apresentada para outro destino
- **THEN** registrar conflito e não publicar.

#### Scenario: O usuário aprova novamente texto idêntico em outro episódio

Scenario ID: AC-RECIBO-3

- **WHEN** o usuário aprova novamente texto idêntico em outro episódio
- **THEN** manter intenção distinta vinculada ao episódio atual sem reaproveitar recibo de outro atendimento.

### Requirement: Resultado incerto e reconciliação

Rule: BR-RECONCILIAR
Decision: approved

A plataforma SHALL exigir evidência de efeito externo antes de repetir escrita duvidosa.

Base: plano aceito por Marcelo, F3.09. A aprovação do contrato não concede execução externa.

#### Scenario: A consulta exata encontra a mensagem e visibilidade esperadas

Scenario ID: AC-RECONCILIAR-1

- **WHEN** a consulta exata encontra a mensagem e visibilidade esperadas
- **THEN** concluir o recibo original sem novo POST.

#### Scenario: A consulta retorna página parcial ou dois candidatos

Scenario ID: AC-RECONCILIAR-2

- **WHEN** a consulta retorna página parcial ou dois candidatos
- **THEN** conservar pendência com responsável e bloquear repetição automática.

### Requirement: Diagnóstico por capacidade

Rule: BR-SAUDE
Decision: approved

A plataforma SHALL exibir último sucesso, idade da fila, latência e erro sanitizado por conexão e operação.

Base: plano aceito por Marcelo, F3.10. A aprovação do contrato não concede execução externa.

#### Scenario: A leitura volta a funcionar após incidente

Scenario ID: AC-SAUDE-1

- **WHEN** a leitura volta a funcionar após incidente
- **THEN** comprovar no mesmo recurso e notificar recuperação da leitura.

#### Scenario: A escrita segue sem prova

Scenario ID: AC-SAUDE-2

- **WHEN** a escrita segue sem prova
- **THEN** não declarar recuperação de envio por sucesso do health HTTP.

### Requirement: Administração das conexões

Rule: BR-PAINEL
Decision: approved

A plataforma SHALL separar configuração, autenticação, teste, atividade e suspensão na interface com revisão auditável.

Base: plano aceito por Marcelo, F3.11. A aprovação do contrato não concede execução externa.

#### Scenario: Gestor suspende envio com permissão vigente

Scenario ID: AC-PAINEL-1

- **WHEN** gestor suspende envio com permissão vigente
- **THEN** exibir revisão, autor e veto para trabalho pendente.

#### Scenario: Usuário sem concessão tenta o mesmo comando por requisição direta

Scenario ID: AC-PAINEL-2

- **WHEN** usuário sem concessão tenta o mesmo comando por requisição direta
- **THEN** não alterar estado nem mostrar token.
