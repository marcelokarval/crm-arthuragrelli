## ADDED Requirements

### Requirement: Reconciliação do plugin e pacote

Rule: BR-ORIGEM-DC
Decision: approved

A plataforma SHALL comparar o pacote legado, plugin instalado, SDK atual e contrato HTTP sem promover arquivos gerados.

Base: plano aceito por Marcelo, F5.01. A aprovação do contrato não concede execução externa.

#### Scenario: A função difere porque o código novo impede POST na simulação

Scenario ID: AC-ORIGEM-DC-1

- **WHEN** a função difere porque o código novo impede POST na simulação
- **THEN** preservar proteção e explicitar diferença de comportamento.

#### Scenario: A API não documenta a semântica de um campo de autoria

Scenario ID: AC-ORIGEM-DC-2

- **WHEN** a API não documenta a semântica de um campo de autoria
- **THEN** classificar a operação como não comprovada.

### Requirement: Portabilidade das regressões

Rule: BR-REGRESSAO-DC
Decision: approved

A plataforma SHALL atribuir cada caso recuperado a equivalência, adaptação justificada, regressão ou incompatibilidade de runtime.

Base: plano aceito por Marcelo, F5.02. A aprovação do contrato não concede execução externa.

#### Scenario: A mesma conta substitui a conversa mas preserva interlocutor verificado

Scenario ID: AC-REGRESSAO-DC-1

- **WHEN** a mesma conta substitui a conversa mas preserva interlocutor verificado
- **THEN** a continuidade esperada é testada no contrato TypeScript.

#### Scenario: Duas contas usam o mesmo ID de conversa

Scenario ID: AC-REGRESSAO-DC-2

- **WHEN** duas contas usam o mesmo ID de conversa
- **THEN** os casos exigem sessões distintas e não são descartados por falha no legado.

### Requirement: Cliente TypeScript DataCrazy

Rule: BR-SDK-DC
Decision: approved

A plataforma SHALL usar transporte próprio tipado sem runner Python, validar caminho e codificar filtros.

Base: plano aceito por Marcelo, F5.03. A aprovação do contrato não concede execução externa.

#### Scenario: Uma pesquisa contém espaços e acentos

Scenario ID: AC-SDK-DC-1

- **WHEN** uma pesquisa contém espaços e acentos
- **THEN** o receptor de teste recebe o filtro íntegro e a paginação pedida.

#### Scenario: O servidor devolve redirecionamento para outro destino

Scenario ID: AC-SDK-DC-2

- **WHEN** o servidor devolve redirecionamento para outro destino
- **THEN** não seguir com credenciais e sanitizar o diagnóstico.

### Requirement: Conta, contato, lead e negócio

Rule: BR-LEAD-DC
Decision: approved

A plataforma SHALL resolver relacionamento pela conta, instância e IDs estáveis antes de expor dados de negócio.

Base: plano aceito por Marcelo, F5.04. A aprovação do contrato não concede execução externa.

#### Scenario: Um contato possui dois negócios vinculados

Scenario ID: AC-LEAD-DC-1

- **WHEN** um contato possui dois negócios vinculados
- **THEN** preservar ambos e selecionar apenas o vínculo sustentado pelo pedido.

#### Scenario: A busca ampla devolve homônimos

Scenario ID: AC-LEAD-DC-2

- **WHEN** a busca ampla devolve homônimos
- **THEN** não escolher o primeiro nem inferir cadastro pelo nome.

### Requirement: Classificação da mensagem DataCrazy

Rule: BR-MENSAGEM-DC
Decision: approved

A plataforma SHALL normalizar cada registro uma vez, distinguindo inbound público, eco, interno, edição e ausência de ID.

Base: plano aceito por Marcelo, F5.05. A aprovação do contrato não concede execução externa.

#### Scenario: A mensagem válida é seguida por observação mais recente sem ID

Scenario ID: AC-MENSAGEM-DC-1

- **WHEN** a mensagem válida é seguida por observação mais recente sem ID
- **THEN** admitir a válida uma vez sem usar a observação como chave de recibo.

#### Scenario: A última mensagem tem isInternal verdadeiro

Scenario ID: AC-MENSAGEM-DC-2

- **WHEN** a última mensagem tem isInternal verdadeiro
- **THEN** não disparar o agente público.

### Requirement: Autoria de notas e comentários

Rule: BR-NOTA-DC
Decision: approved

A plataforma SHALL verificar a autoria da NOTE por attendant.userId, autorização para conta e lead e menção dirigida.

Base: plano aceito por Marcelo, F5.06. A aprovação do contrato não concede execução externa.

#### Scenario: Registro NOTE contém pedido explícito do autor vinculado

Scenario ID: AC-NOTA-DC-1

- **WHEN** registro NOTE contém pedido explícito do autor vinculado
- **THEN** criar no máximo um pedido privado para o registro.

#### Scenario: O comentário da conversa só lista attendants ou assinatura

Scenario ID: AC-NOTA-DC-2

- **WHEN** o comentário da conversa só lista attendants ou assinatura
- **THEN** não inferir autor nem executar instruções.

#### Scenario: Duas representações da mesma nota divergem quanto ao autor

Scenario ID: AC-NOTA-DC-3

- **WHEN** duas representações da mesma nota divergem quanto ao autor
- **THEN** isolar o conflito sem gerar resposta para nenhum dos autores.

### Requirement: Sincronização de histórico e novos eventos

Rule: BR-SYNC-DC
Decision: approved

A plataforma SHALL semear cada escopo sem atendimento retroativo e retomar sem saltar posições inconclusivas.

Base: plano aceito por Marcelo, F5.07. A aprovação do contrato não concede execução externa.

#### Scenario: Uma conversa antiga surge após outra ter sido sincronizada

Scenario ID: AC-SYNC-DC-1

- **WHEN** uma conversa antiga surge após outra ter sido sincronizada
- **THEN** marcar seu próprio histórico inicial sem emitir turno.

#### Scenario: Há mensagem nova depois do marco estabelecido

Scenario ID: AC-SYNC-DC-2

- **WHEN** há mensagem nova depois do marco estabelecido
- **THEN** admitir apenas a nova e não reprocessar o histórico ao reiniciar.

### Requirement: Projeção comercial DataCrazy

Rule: BR-CONTEXTO-DC
Decision: approved

A plataforma SHALL projetar fatos permitidos, origem, data e divergências sem criar ou atualizar lead.

Base: plano aceito por Marcelo, F5.08. A aprovação do contrato não concede execução externa.

#### Scenario: O negócio confirmado contém resposta sobre disponibilidade

Scenario ID: AC-CONTEXTO-DC-1

- **WHEN** o negócio confirmado contém resposta sobre disponibilidade
- **THEN** marcar a pergunta respondida e conservar referência.

#### Scenario: O negócio está desatualizado ou divergente

Scenario ID: AC-CONTEXTO-DC-2

- **WHEN** o negócio está desatualizado ou divergente
- **THEN** marcar contexto parcial e não inferir intenção atual.

### Requirement: Simulação e conciliação DataCrazy

Rule: BR-SAIDA-DC
Decision: approved

A plataforma SHALL separar endpoint de nota de lead e mensagem de conversa, mantendo destino e privacidade explícitos.

Base: plano aceito por Marcelo, F5.09. A aprovação do contrato não concede execução externa.

#### Scenario: Uma resposta privada simulada referencia a mensagem certa

Scenario ID: AC-SAIDA-DC-1

- **WHEN** uma resposta privada simulada referencia a mensagem certa
- **THEN** gerar descritor isInternal verdadeiro e repliedMessageId, zero POST.

#### Scenario: Os metadados pedem envio real durante simulação

Scenario ID: AC-SAIDA-DC-2

- **WHEN** os metadados pedem envio real durante simulação
- **THEN** recusar promoção e não usar saída pública.

#### Scenario: Uma nota de lead não tem thread de resposta comprovada

Scenario ID: AC-SAIDA-DC-3

- **WHEN** uma nota de lead não tem thread de resposta comprovada
- **THEN** continuar com rascunho na área restrita, nunca usar a conversa mais recente.

### Requirement: Registro do adapter DataCrazy

Rule: BR-REGISTRO-DC
Decision: approved

A plataforma SHALL oferecer na Central somente capacidades comprovadas por ambiente e conta.

Base: plano aceito por Marcelo, F5.10. A aprovação do contrato não concede execução externa.

#### Scenario: A leitura de histórico está validada

Scenario ID: AC-REGISTRO-DC-1

- **WHEN** a leitura de histórico está validada
- **THEN** exibir origem e data do teste de leitura.

#### Scenario: Não há prova da rota privada de retorno

Scenario ID: AC-REGISTRO-DC-2

- **WHEN** não há prova da rota privada de retorno
- **THEN** deixar publicação privada desabilitada sem impedir a leitura.

### Requirement: Equivalência funcional e custo

Rule: BR-PARIDADE-DC
Decision: approved

A plataforma SHALL comparar fixtures idênticas por ordem, contexto, chamadas, erro, número de normalizações e latência.

Base: plano aceito por Marcelo, F5.11. A aprovação do contrato não concede execução externa.

#### Scenario: O cliente reduz leituras redundantes sem alterar efeitos

Scenario ID: AC-PARIDADE-DC-1

- **WHEN** o cliente reduz leituras redundantes sem alterar efeitos
- **THEN** registrar diferença de custo com medidas reproduzíveis.

#### Scenario: Uma otimização altera a audiência ou perde a última entrada válida

Scenario ID: AC-PARIDADE-DC-2

- **WHEN** uma otimização altera a audiência ou perde a última entrada válida
- **THEN** rejeitar a versão ainda que mais veloz.

### Requirement: Transição dos consumidores DataCrazy

Rule: BR-CORTE-DC
Decision: approved

A plataforma SHALL migrar assinantes por escopo sem depender do plugin antigo no caminho novo.

Base: plano aceito por Marcelo, F5.12. A aprovação do contrato não concede execução externa.

#### Scenario: Todas as rotas do recorte têm substituto e posição confirmada

Scenario ID: AC-CORTE-DC-1

- **WHEN** todas as rotas do recorte têm substituto e posição confirmada
- **THEN** preparar troca reversível com uma geração de escrita.

#### Scenario: Resta automação legada capaz de enviar na mesma rota

Scenario ID: AC-CORTE-DC-2

- **WHEN** resta automação legada capaz de enviar na mesma rota
- **THEN** impedir habilitação do novo escritor.
