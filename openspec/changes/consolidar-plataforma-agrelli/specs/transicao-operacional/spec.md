## ADDED Requirements

### Requirement: Integridade de fatos e objetos

Rule: BR-INTEGRIDADE
Decision: approved

A plataforma SHALL verificar chaves e vínculos por organização, valores canônicos, revisões, corpos privados e ACL após fechar e reabrir o mesmo PGlite sintético. Distinguir zero, vazio e nulo. A prova local não depende de restauração de outro volume ou de G2.

Base: plano aceito por Marcelo, F12.03. A aprovação do contrato não concede execução externa.

#### Scenario: O anexo sintético mantém digest, vínculo e acesso após reabertura

Scenario ID: AC-INTEGRIDADE-1

- **WHEN** o anexo sintético é relido com o mesmo digest, vínculo e acesso após reabrir o mesmo volume
- **THEN** liberar o item no relatório de paridade.

#### Scenario: A releitura ou o replay viola um invariante

Scenario ID: AC-INTEGRIDADE-2

- **WHEN** o digest bate mas a ACL amplia acesso, o total coincide com uma chave ausente e outra excedente, ou a mesma revisão reapresentada produz novo efeito
- **THEN** bloquear a classe e reportar a divergência. Onde houver exclusão ou anonimização no contrato, o replay não repõe conteúdo nem direito removido.

### Requirement: Paridade comercial e analítica

Rule: BR-METRICAS
Decision: approved

A plataforma SHALL comparar saídas do dashboard com a mesma coorte, período, regra, moeda, janela e cobertura esperadas da fixture, usando os contratos existentes e sem consultar provedores.

Base: plano aceito por Marcelo, F12.04. A aprovação do contrato não concede execução externa.

#### Scenario: A ordem dos registros da fixture muda sem alterar seu grão

Scenario ID: AC-METRICAS-1

- **WHEN** a ordem de entrada muda sem alterar a coorte e o grão
- **THEN** comparar por grão estável e manter resultado equivalente.

#### Scenario: Total coincide mas valores mudaram de moeda ou período

Scenario ID: AC-METRICAS-2

- **WHEN** total coincide mas valores mudaram de moeda ou período
- **THEN** impedir aceite por total global.

### Requirement: Equivalência de permissões

Rule: BR-ACESSOS
Decision: approved

A plataforma SHALL comprovar acesso permitido e negação em recursos adjacentes para atores sintéticos com vínculo verificado. Preservar revogação e negar acesso por replay; esta prova não seleciona ou substitui o login de G3.

Base: plano aceito por Marcelo, F12.05. A aprovação do contrato não concede execução externa.

#### Scenario: Operador com papel legítimo abre recurso da carteira

Scenario ID: AC-ACESSOS-1

- **WHEN** operador com papel legítimo abre recurso da carteira
- **THEN** exibir somente o recorte autorizado ao ator, sem expor o recurso da organização vizinha.

#### Scenario: A associação foi revogada entre a admissão e uma nova tentativa

Scenario ID: AC-ACESSOS-2

- **WHEN** a associação foi revogada após a primeira operação e o pedido é reapresentado
- **THEN** impedir reaparecimento do direito por replay.

### Requirement: Ensaio de restauração operacional

Rule: BR-RECUPERACAO
Decision: approved

A plataforma SHALL restaurar PGlite em ambiente isolado e medir perda, tempo e retomada contra critérios acordados. O ensaio de referência permanece separado da reabertura funcional de DEV.

Base: plano aceito por Marcelo, F12.06. A aprovação do contrato não concede execução externa.

#### Scenario: Todas as posições, evidências e invariantes são recuperadas

Scenario ID: AC-RECUPERACAO-1

- **WHEN** todas as posições, evidências e invariantes são recuperadas
- **THEN** emitir resultado do ensaio separado do aceite de produção.

#### Scenario: Um envio anterior aparece pronto para novo disparo

Scenario ID: AC-RECUPERACAO-2

- **WHEN** um envio anterior aparece pronto para novo disparo
- **THEN** bloquear a retomada e reconciliar antes de promover.

### Requirement: Virada seletiva de consumidores

Rule: BR-CONSUMIDORES
Decision: blocked

A transferência SHALL exigir rota externa ativa comprovada, autorização, ensaio próprio de reversão e exclusividade revalidada na janela. F12.08 integra a operação provada por F12.15, mantendo a base vigente e a autonomia pública desligada.

Base: plano aceito por Marcelo, F12.08. Condição adicional: G6 no desenho. Não promover por inferência.

#### Scenario: Uma rota piloto dispõe de todas as evidências e janela vigente

Scenario ID: AC-CONSUMIDORES-1

- **WHEN** uma rota piloto dispõe da prova preparatória e dos dois contrastes repetidos no consumidor com receptor sintético, com escopo, contenção, posição e geração revalidados na janela vigente
- **THEN** trocar somente o consumidor correspondente, sem mudar a base por rota, e conferir leitura posterior.
- **AND** com IA pública desligada, conferir entrada e resposta humana únicas no receptor autorizado, na rota correta, com autoria, posse, próximo passo e recibo; eco não abre turno, nota não cruza audiência e replay não dispara envio nem follow-up.

#### Scenario: Houve escrita nova e foi pedida reversão

Scenario ID: AC-CONSUMIDORES-2

- **WHEN** houve escrita nova e foi pedida reversão
- **THEN** congelar e conciliar delta inverso antes de devolver a origem.
- **AND** preservar efeitos já entregues e obrigações inconclusivas sem reenvio, validar posições, consentimento, audiência, mídia e histórico e manter contingência se a paridade não puder ser comprovada.

### Requirement: Desativação de caminhos concorrentes

Rule: BR-DUPLICADOS
Decision: approved

A plataforma SHALL comprovar que nenhuma automação, agendador ou plugin antigo ainda escreve no escopo transferido. O veto à habilitação é comprovado antes da virada e a exclusividade é relida após a ativação, sem depender da fala autônoma da IA.

Base: plano aceito por Marcelo, F12.09. A aprovação do contrato não concede execução externa.

#### Scenario: Uma tentativa tardia da geração anterior é observada

Scenario ID: AC-DUPLICADOS-1

- **WHEN** uma tentativa tardia da geração anterior é observada
- **THEN** vetar o efeito e auditar a geração.
- **AND** confirmar uma única operação humana da geração vigente na rota transferida, com releitura do recibo e a rota vizinha preservada.

#### Scenario: O escritor legado segue ativo sem possibilidade de contenção

Scenario ID: AC-DUPLICADOS-2

- **WHEN** o escritor legado segue ativo sem possibilidade de contenção
- **THEN** reter habilitação do sucessor e acionar responsável.

### Requirement: Retirada dos plugins substituídos

Rule: BR-RETIRAR-PLUGINS
Decision: blocked

A plataforma SHALL separar retirada dos plugins de plataforma antigos da manutenção do conector Agrelli e sessões Hermes.

Base: plano aceito por Marcelo, F12.11. Condição adicional: G6 no desenho. Não promover por inferência.

#### Scenario: As capacidades migradas têm provas completas e nenhum assinante legado

Scenario ID: AC-RETIRAR-PLUGINS-1

- **WHEN** as capacidades migradas têm provas completas e nenhum assinante legado
- **THEN** emitir dossiê para desativação seletiva pelo dono do Hermes.

#### Scenario: Outro perfil depende do mesmo plugin

Scenario ID: AC-RETIRAR-PLUGINS-2

- **WHEN** outro perfil depende do mesmo plugin
- **THEN** não remover o pacote compartilhado nem alterar seu perfil.

### Requirement: Encerramento seletivo do atendimento DataCrazy

Rule: BR-RETIRAR-DC
Decision: blocked

A plataforma SHALL condicionar retirada de cada canal ao histórico, atendimento e reversibilidade confirmados no destino.

Base: plano aceito por Marcelo, F12.12. Condição adicional: G6 no desenho. Não promover por inferência.

#### Scenario: Somente uma conta foi transferida e homologada

Scenario ID: AC-RETIRAR-DC-1

- **WHEN** somente uma conta foi transferida e homologada
- **THEN** desativar no ensaio apenas seu caminho de atendimento mantendo o histórico.

#### Scenario: Há nota ou mídia sem correspondência e sem decisão de tratamento

Scenario ID: AC-RETIRAR-DC-2

- **WHEN** há nota ou mídia sem correspondência e sem decisão de tratamento
- **THEN** reter origem necessária à recuperação.

### Requirement: Handoff operacional e documentação

Rule: BR-OPERACAO
Decision: approved

A plataforma SHALL entregar procedimentos praticados, evidência por capacidade e limites de recuperação aos responsáveis. Para o canal transferido, exigir F0.08, releitura posterior e retiradas aplicáveis. O handoff não antecede as ativações individuais nem condiciona o DEV.

Base: plano aceito por Marcelo, F12.13. A aprovação do contrato não concede execução externa.

#### Scenario: Um operador independente reproduz recuperação no ambiente liberado

Scenario ID: AC-OPERACAO-1

- **WHEN** um operador independente reproduz recuperação no ambiente liberado
- **THEN** registrar resultado por versão e evidência localizável.

#### Scenario: A documentação afirma disponibilidade sem teste do consumidor

Scenario ID: AC-OPERACAO-2

- **WHEN** a documentação afirma disponibilidade sem teste do consumidor
- **THEN** corrigir o estado e manter aceite pendente.

### Requirement: Exclusividade prévia e reversão do canal

Rule: BR-EXCLUSIVIDADE-PRE
Decision: approved

F12.15 SHALL provar a barreira e a reversão da própria rota em composição sintética independente da integração de F12.08. O dossiê de F6.12 atesta a resposta humana e seu recibo. F12.08 revalida a barreira na janela, antes de habilitar o sucessor.

Base: separação aprovada por Marcelo; F12.15. O ensaio sintético não ativa consumidor nem concede efeito externo.

#### Scenario: A rota qualificada está contida e a volta foi ensaiada

Scenario ID: AC-EXCLUSIVIDADE-PRE-1

- **WHEN** a rota A tem inventário dos escritores, congela novas saídas antigas, drena reservas, concilia efeitos em trânsito e prova a posição final e a reversão própria com receptor sintético
- **THEN** registrar organização, instalação, conta, inbox, canal, geração, posições, veto ao escritor antigo e retorno, mantendo A sem nova ativação nesta etapa e B no responsável anterior.
- **AND** provar os dois contrastes de [BR-VIRADA](../plataforma-agrelli/spec.md#requirement-mapa-de-reversão-por-fluxo): sem escrita nova nem efeito em trânsito, retomar pela posição confirmada em nova geração autorizada no ensaio; após escrita confirmada, vetar retorno simples e admitir volta somente com delta inverso verificado, sem reenvio.

#### Scenario: A rota não tem prova completa de contenção ou de retorno

Scenario ID: AC-EXCLUSIVIDADE-PRE-2

- **WHEN** uma automação, agendador, plugin ou outro escritor não pode ser contido, há recibo incerto, a posição não é comprovável ou falta ensaio de reversão da rota
- **THEN** negar a habilitação de A, registrar o motivo e o responsável e manter B no caminho vigente. Nem ensaio de outra rota nem autorização anterior substituem a prova.

### Requirement: Inicialização e reabertura PGlite em DEV

Rule: BR-BASE-DEV
Decision: approved

O DEV SHALL usar PGlite persistente na pasta definida do projeto, com um proprietário e DataPort pelo socket Unix privado. A manutenção aplica schema versionado a uma base nova ou compatível; o boot relê configuração, identidade e versão sem importar dados de outro banco.

Base: decisão sucessora de Marcelo, minuta `msg_285a04104001GB9105kDjS13l0`, F12.16. A autorização trata do planejamento.

#### Scenario: Preparação explícita de uma instalação vazia e reabertura do mesmo volume

Scenario ID: AC-BASE-DEV-1

- **WHEN** a manutenção explícita prepara uma base nova e, em ensaio descartável, evolui seu schema e reabre o mesmo volume PGlite
- **THEN** confirmar catálogo, histórico por digest e zero dados de negócio na preparação; depois reler dados sintéticos nativos preservados e testar uma operação tipada autenticada pelo socket da composição DEV.

#### Scenario: A abertura normal encontra volume ou configuração incompatível

Scenario ID: AC-BASE-DEV-2

- **WHEN** o diretório está ausente, ocupado ou tem identidade ou schema divergentes, ou o socket configurado não corresponde ao escopo privado
- **THEN** falhar antes de aceitar operações, sem inicialização implícita, perda de registros, fallback, segunda autoridade ou exposição de SQL. Uma manutenção reprovada não declara schema atualizado.

### Requirement: Handoff integrado de DEV

Rule: BR-HANDOFF-DEV
Decision: approved

O handoff DEV SHALL reunir provas de independência, integridade, métricas e acesso do mesmo candidato, com instruções verificáveis para o responsável. Restauro de referência, canal e autonomia têm provas próprias.

Base: decisão sucessora de Marcelo, minuta `msg_285a04104001GB9105kDjS13l0`, F12.17. O handoff não autoriza efeitos externos.

#### Scenario: O responsável reproduz a entrega DEV no candidato indicado

Scenario ID: AC-HANDOFF-DEV-1

- **WHEN** um responsável reproduz preparação e reabertura e relê as provas dos consumidores neste candidato
- **THEN** registrar versões, configuração efetiva sem segredos, evidências por capacidade, limites de recuperação e próximos responsáveis, preservando os contratos do dashboard.

#### Scenario: A entrega declara uma capacidade sem prova correspondente

Scenario ID: AC-HANDOFF-DEV-2

- **WHEN** falta evidência de consumidor, autorização ou isolamento, ou a prova usa versão ou configuração divergente
- **THEN** manter a capacidade pendente e identificar o insumo faltante; build verde, fixture de transporte ou ensaio de outra capacidade não substituem a prova.
