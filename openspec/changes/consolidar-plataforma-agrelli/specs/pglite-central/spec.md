## ADDED Requirements

### Requirement: Qualificação do SQL de origem

Rule: BR-SCHEMA
Decision: approved

A plataforma SHALL apurar por objeto DDL, funções, triggers, índices, políticas, grants e pré-requisitos no PGlite, distinguindo SQL PostgreSQL de serviços Supabase.

Base: plano aceito por Marcelo, F1.01. A aprovação do contrato não concede execução externa.

#### Scenario: O schema é aplicado em um diretório PGlite novo e isolado

Scenario ID: AC-SCHEMA-1

- **WHEN** o schema é aplicado em um diretório PGlite novo e isolado
- **THEN** relatório identifica objetos preservados, transformados e testes funcionais correspondentes.

#### Scenario: Uma função requer auth.uid sem contexto substituto

Scenario ID: AC-SCHEMA-2

- **WHEN** uma função requer auth.uid sem contexto substituto
- **THEN** registrar dependência impeditiva, sem criar um usuário constante para passar.

### Requirement: Semântica das extensões

Rule: BR-EXTENSOES
Decision: approved

A plataforma SHALL validar no PGlite versões fixadas, schemas e operações realmente usadas: vetores, fila PGMQ, UUID, criptografia e busca por trigramas, sem serviço Supabase.

Base: plano aceito por Marcelo, F1.02. A aprovação do contrato não concede execução externa.

#### Scenario: Extensão carrega e consulta de referência retorna resultado e dimensão esperados

Scenario ID: AC-EXTENSOES-1

- **WHEN** extensão carrega e consulta de referência retorna resultado e dimensão esperados
- **THEN** habilitar somente a capacidade verificada.

#### Scenario: A extensão existe mas falta operador usado pelo índice

Scenario ID: AC-EXTENSOES-2

- **WHEN** a extensão existe mas falta operador usado pelo índice
- **THEN** bloquear a capacidade e apontar a consulta incompatível.

#### Scenario: Ciclo de uma mensagem PGMQ em diretório persistente

Scenario ID: AC-EXTENSOES-3

- **WHEN** um envio é revertido, outro confirmado e a fila reaberta, reservada e relida após expiração
- **THEN** só a mensagem confirmada reaparece, com o mesmo ID, sem dupla leitura durante a reserva e sem reentrega após arquivar e reabrir.

### Requirement: Proprietário exclusivo do diretório

Rule: BR-PROPRIETARIO
Decision: approved

A plataforma SHALL admitir uma única geração com escrita por volume PGlite. Na reabertura, deve conferir identidade, versão e capacidades no catálogo real antes de liberar a porta, sem instalar extensões ou migrar.

Base: plano aceito por Marcelo, F1.03. A aprovação do contrato não concede execução externa.

#### Scenario: O dono autorizado reinicia no volume esperado

Scenario ID: AC-PROPRIETARIO-1

- **WHEN** o dono autorizado reinicia no volume esperado com posse exclusiva e extensões previamente instaladas
- **THEN** registrar os módulos no motor, verificar na instância PGlite real a identidade e a versão esperadas e as capacidades do catálogo, recuperar o marcador confirmado e só então sinalizar disponibilidade pela porta.

#### Scenario: Uma réplica antiga ainda pode escrever ou o volume está ausente

Scenario ID: AC-PROPRIETARIO-2

- **WHEN** uma réplica antiga ainda pode escrever, o volume está ausente ou incorreto, ou o catálogo real não comprova a versão ou as capacidades exigidas, mesmo com os módulos registrados
- **THEN** negar disponibilidade e escrita, sem criar nenhum volume, inclusive no caminho esperado quando ausente, nem alterar persistentemente ou reparar o volume existente. Não instalar extensões, migrar ou usar outro destino na tentativa recusada.

### Requirement: Unidade atômica e contexto

Rule: BR-TRANSACAO
Decision: approved

A plataforma SHALL delimitar a transação por ator, organização e operação tipada sem chamadas a serviços externos na seção crítica, exceto a comunicação com o próprio banco.

Base: plano aceito por Marcelo, F1.04. A aprovação do contrato não concede execução externa.

#### Scenario: Ocorre falha após alterar estado antes de gravar evento

Scenario ID: AC-TRANSACAO-1

- **WHEN** ocorre falha após alterar estado antes de gravar evento
- **THEN** reverter ambos e limpar contexto antes da próxima consulta.

#### Scenario: Estado e evento são persistidos juntos

Scenario ID: AC-TRANSACAO-2

- **WHEN** estado e evento são persistidos juntos
- **THEN** retornar posição de commit e tornar a obrigação elegível.

#### Scenario: A requisição seguinte pertence a outro tenant depois de rollback

Scenario ID: AC-TRANSACAO-3

- **WHEN** a requisição seguinte pertence a outro tenant depois de rollback
- **THEN** nenhuma configuração de ator ou variável de sessão pode ser herdada.

#### Scenario: Restrição diferida impede a confirmação

Scenario ID: AC-TRANSACAO-4

- **WHEN** o callback termina mas o COMMIT falha por restrição diferida no PGlite
- **THEN** negar confirmação e comprovar ausência de fato, evento e recibo de sucesso após reabertura.

### Requirement: Migrações versionadas

Rule: BR-MIGRADOR
Decision: approved

A plataforma SHALL validar pré-condições, digest e pós-condições de cada versão em instalação e atualização no PGlite.

Base: plano aceito por Marcelo, F1.05. A aprovação do contrato não concede execução externa.

#### Scenario: Versão aplicada reaparece com o mesmo digest

Scenario ID: AC-MIGRADOR-1

- **WHEN** versão aplicada reaparece com o mesmo digest
- **THEN** não repetir transformação nem duplicar registro.

#### Scenario: O mesmo número contém outro SQL

Scenario ID: AC-MIGRADOR-2

- **WHEN** o mesmo número contém outro SQL
- **THEN** interromper sem prosseguir e preservar o estado anterior para investigação.

#### Scenario: Reabertura depois da atualização povoada

Scenario ID: AC-MIGRADOR-3

- **WHEN** uma base PGlite recebe dados sintéticos, migração e reinício
- **THEN** preservar versões, índices obrigatórios, dados e próxima sequência conforme valores esperados.

### Requirement: Concorrência entre atendimento e análise

Rule: BR-CARGA
Decision: approved

A plataforma SHALL controlar orçamento de fila e consultas por classe e organização, incluindo duração de SQL já em execução.

Base: plano aceito por Marcelo, F1.06. A aprovação do contrato não concede execução externa.

#### Scenario: Chegam relatório e mensagens simultâneos sob carga de referência

Scenario ID: AC-CARGA-1

- **WHEN** chegam relatório e mensagens simultâneos sob carga de referência
- **THEN** preservar cada recibo e medir p95, p99 e escoamento por classe.

#### Scenario: Consulta ultrapassaria orçamento disponível

Scenario ID: AC-CARGA-2

- **WHEN** consulta ultrapassaria orçamento disponível
- **THEN** adiar ou rejeitar a análise explicitamente sem descartar entrada confirmada.

### Requirement: Reserva durável de trabalho

Rule: BR-RESERVA
Decision: approved

A plataforma SHALL substituir suposições sobre pools e SKIP LOCKED por reserva indivisível com prazo, titular e geração.

Base: plano aceito por Marcelo, F1.07. A aprovação do contrato não concede execução externa.

#### Scenario: Duas requisições competem pelo mesmo job

Scenario ID: AC-RESERVA-1

- **WHEN** duas requisições competem pelo mesmo job
- **THEN** somente uma recebe reserva válida e a outra não chama provedor.

#### Scenario: A reserva expirou e a execução antiga conclui depois da nova

Scenario ID: AC-RESERVA-2

- **WHEN** a reserva expirou e a execução antiga conclui depois da nova
- **THEN** negar baixa pela geração antiga e conciliar eventual efeito remoto.

### Requirement: Restauração em isolamento

Rule: BR-RESTAURO
Decision: approved

A plataforma SHALL verificar conjunto consistente de dados, versão, objetos privados, posições e recibos antes de liberar escrita.

Base: plano aceito por Marcelo, F1.08. A aprovação do contrato não concede execução externa.

#### Scenario: O ensaio restaura snapshot autorizado e reinicia

Scenario ID: AC-RESTAURO-1

- **WHEN** o ensaio restaura snapshot autorizado e reinicia
- **THEN** comparar chaves, hashes, autorização, anexos e recuperação sem rede externa.

#### Scenario: Falta um objeto referenciado ou a versão não é compatível

Scenario ID: AC-RESTAURO-2

- **WHEN** falta um objeto referenciado ou a versão não é compatível
- **THEN** manter destino isolado e relatar diferença sem sobrescrever origem.

### Requirement: Recuperação após interrupção abrupta

Rule: BR-FALHA
Decision: approved

A plataforma SHALL recuperar commits confirmados e separar trabalhos não executados de efeitos remotos incertos.

Base: plano aceito por Marcelo, F1.09. A aprovação do contrato não concede execução externa.

#### Scenario: O processo cai após commit antes do ACK

Scenario ID: AC-FALHA-1

- **WHEN** o processo cai após commit antes do ACK
- **THEN** o replay lê o mesmo recibo e não duplica a obrigação.

#### Scenario: A queda ocorre após envio e antes de registrar a resposta

Scenario ID: AC-FALHA-2

- **WHEN** a queda ocorre após envio e antes de registrar a resposta
- **THEN** não reenviar, manter intenção incerta e reconciliar.

### Requirement: Envelope de operação e decisão de viabilidade

Rule: BR-SIZING
Decision: blocked

A plataforma SHALL comparar no PGlite picos, crescimento, CPU, memória, disco, fila e recuperação com limites aprovados antes da medição.

Base: plano aceito por Marcelo, F1.10. Condição adicional: G2 no desenho. Não promover por inferência.

#### Scenario: No mesmo orçamento o ensaio repetido respeita todos os limites e invariantes

Scenario ID: AC-SIZING-1

- **WHEN** no mesmo orçamento o ensaio repetido respeita todos os limites e invariantes
- **THEN** emitir recomendação de capacidade com versão e perfil de carga.

#### Scenario: Faltam limites aprovados ou uma medição viola o envelope

Scenario ID: AC-SIZING-2

- **WHEN** faltam limites aprovados ou uma medição viola o envelope
- **THEN** não aprovar migração nem trocar o banco de destino por inferência.

#### Scenario: Análise pesada impede o escoamento do atendimento mesmo sem erros HTTP

Scenario ID: AC-SIZING-3

- **WHEN** análise pesada impede o escoamento do atendimento mesmo sem erros HTTP
- **THEN** registrar saturação e impedir a promoção do banco.

### Requirement: Contrato de dados e seleção exclusiva

Rule: BR-PORTA-DADOS
Decision: approved

A plataforma SHALL compor o serviço somente com a fábrica PGlite, sem exigir fábrica externa, conexão SQL remota nem dependência de driver no consumidor.

Base: decisão de Marcelo sobre PGlite como único destino desta etapa, F1.11. A qualificação é obrigatória e não autoriza produção.

#### Scenario: Um consumidor de contrato solicita a mesma operação com apenas a fábrica PGlite instrumentada

Scenario ID: AC-PORTA-DADOS-1

- **WHEN** um consumidor de contrato solicita a mesma operação com apenas a fábrica PGlite instrumentada
- **THEN** aceitar a mesma operação e o mesmo protocolo sem modificar ou recompilar o consumidor.

#### Scenario: O perfil é externo, desconhecido, ausente ou contém parâmetros de conexão incompatíveis

Scenario ID: AC-PORTA-DADOS-2

- **WHEN** o perfil é externo, desconhecido, ausente ou contém parâmetros de conexão incompatíveis
- **THEN** não admitir tráfego de dados nem escolher um modo por ordem de tentativa.

#### Scenario: A base encontrada diverge da identidade, versão ou capacidades requeridas

Scenario ID: AC-PORTA-DADOS-3

- **WHEN** a base encontrada diverge da identidade, versão ou capacidades requeridas
- **THEN** sinalizar indisponibilidade sem inicialização implícita nem desvio de destino.

#### Scenario: Um consumidor tenta escolher motor, credencial ou SQL pelo envelope

Scenario ID: AC-PORTA-DADOS-4

- **WHEN** um consumidor tenta escolher motor, credencial ou SQL pelo envelope
- **THEN** rejeitar o pedido antes de qualquer consulta; os imports de drivers ficam restritos à infraestrutura.

### Requirement: Transporte autenticado e recuperação da conexão

Rule: BR-TRANSPORTE-DADOS
Decision: approved

A plataforma SHALL oferecer WebSocket ou RPC interno equivalente entre cliente e serviço, com autenticação, correlação, prazos, pressão de retorno limitada e consulta de recibos na mesma autoridade.

Base: decisão de Marcelo sobre PGlite como único destino desta etapa, F1.13. A qualificação é obrigatória e não autoriza produção.

#### Scenario: Duas leituras recebem retornos em ordem inversa

Scenario ID: AC-TRANSPORTE-DADOS-1

- **WHEN** duas leituras recebem retornos em ordem inversa
- **THEN** entregar a cada solicitante somente sua resposta correlacionada, respeitando escopo e prazo.

#### Scenario: A conexão cai depois do commit e antes do retorno da mutação

Scenario ID: AC-TRANSPORTE-DADOS-2

- **WHEN** a conexão cai depois do commit e antes do retorno da mutação
- **THEN** reautenticar e recuperar o recibo pela mesma chave de operação sem repetir o efeito, mesmo com novo ID de tentativa.

#### Scenario: A mesma chave de mutação é reapresentada com outro corpo ou recurso

Scenario ID: AC-TRANSPORTE-DADOS-3

- **WHEN** a mesma chave de mutação é reapresentada com outro corpo ou recurso
- **THEN** sinalizar conflito sem publicar, mesmo após reconexão.

#### Scenario: A sessão foi revogada ou os limites da fila foram esgotados

Scenario ID: AC-TRANSPORTE-DADOS-4

- **WHEN** a sessão foi revogada ou os limites da fila foram esgotados
- **THEN** negar o acesso revogado e recusar trabalho excedente explicitamente, sem revelar resultado privado ou descartar obrigação já confirmada.

#### Scenario: O estado do commit não pode ser esclarecido

Scenario ID: AC-TRANSPORTE-DADOS-5

- **WHEN** o estado do commit não pode ser esclarecido
- **THEN** devolver resultado incerto, preservar a correlação para reconciliação e não migrar automaticamente de banco.

#### Scenario: Fidelidade do contrato de leitura

Scenario ID: AC-TRANSPORTE-DADOS-6

- **WHEN** o cliente lê pelo serviço PGlite uma página com bigint acima de 2^53, decimal exato, nulos, instantes e empate de ordenação
- **THEN** preservar precisão, nulo distinto de vazio, instantes UTC e ordem estável no resultado relido.
