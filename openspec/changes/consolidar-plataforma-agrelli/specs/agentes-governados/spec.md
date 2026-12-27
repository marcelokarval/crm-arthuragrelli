## ADDED Requirements

### Requirement: Porta de execução única

Rule: BR-RUNTIME
Decision: approved

A plataforma SHALL selecionar exatamente um runtime por organização, agente, canal, domínio e finalidade.

[D4](../../design.md#d4--colaboração-não-é-autonomia): um executor por turno. Só o atendimento de Yasmim usa OpenChamber/OpenCode direto, sem Hermes/OpenBot ou fallback. Preservar as demais rotas.

Base: plano aceito por Marcelo, F8.01. A aprovação do contrato não concede execução externa.

#### Scenario: O vinculador seleciona Hermes para o turno

Scenario ID: AC-RUNTIME-1

- **WHEN** o vinculador seleciona Hermes para o turno de uma rota Hermes fora da exceção
- **THEN** somente esse runtime pode admitir o pedido.

#### Scenario: Duas regras com igual autoridade conflitam

Scenario ID: AC-RUNTIME-2

- **WHEN** duas regras com igual autoridade conflitam
- **THEN** preservar solicitação para revisão, não disparar ambos.

#### Scenario: Atendimento de Yasmim elegível

Scenario ID: AC-RUNTIME-3

- **WHEN** o CRM autoriza ajuda privada de Yasmim para o caso e o operador atuais
- **THEN** selecionar exclusivamente OpenChamber/OpenCode direto e não oferecer o turno ao motor interno, ao Hermes ou ao OpenBot.

#### Scenario: Outro atendimento ou finalidade fora do recorte

Scenario ID: AC-RUNTIME-4

- **WHEN** outra rota nativa ou Hermes recebe texto que cita Yasmim
- **THEN** preservar a seleção da rota original, sem redirecionar para a sessão de atendimento de Yasmim.

#### Scenario: Contrato direto demonstrado na versão selecionada

Scenario ID: AC-RUNTIME-5

- **WHEN** o executor direto admite o pedido sintético e o consumidor perde o retorno
- **THEN** recuperar pela interface suportada o recibo e o resultado do mesmo turno e sessão, com chave, geração e escopo verificáveis e uma única execução.

#### Scenario: Falta prova do contrato direto

Scenario ID: AC-RUNTIME-6

- **WHEN** o executor não demonstra vínculo isolado, admissão durável consultável ou recuperação da geração correta
- **THEN** não declarar a rota apta nem improvisar transporte; manter eventual obrigação pendente de reconciliação sem repetir o turno.

### Requirement: Registro de agente externo

Rule: BR-EXTERNO
Decision: approved

A plataforma SHALL manter identidade de serviço distinta de usuário e versão publicada por vínculo.

Para a única Yasmim, o CRM SHALL manter um vínculo operacional auditável por organização com o perfil previamente provisionado pelo responsável do executor. O registro das demais rotas é preservado.

Base: plano aceito por Marcelo, F8.02. A aprovação do contrato não concede execução externa.

#### Scenario: Administrador registra Yasmim com perfil e versão

Scenario ID: AC-EXTERNO-1

- **WHEN** administrador registra Yasmim com perfil e versão
- **THEN** mostrar cadastrada sem presumir saúde ou envio.
- **AND** registrar identidade profissional e de serviço, responsável, finalidade, organização e referência inequívoca do perfil. Cadastro, onboarding e recuperação do legado não criam nem modificam esse vínculo; nome, grupo de sessões ou título não identificam o perfil.

#### Scenario: O perfil não está disponível

Scenario ID: AC-EXTERNO-2

- **WHEN** o perfil não está disponível
- **THEN** não apresentar registro como agente operacional.

#### Scenario: O vínculo já existe ou outra tentativa aponta para perfil divergente

Scenario ID: AC-EXTERNO-3

- **WHEN** duas solicitações autorizadas iguais concorrem ou uma tentativa subsequente pretende vincular a mesma Yasmim a outro perfil pela operação de cadastro
- **THEN** as solicitações iguais convergem para o mesmo vínculo e recibo confirmados pelo serviço proprietário PGlite, inclusive em repetição após reabrir o mesmo volume; a divergente não altera o existente e é encaminhada para conciliação com responsável. Uma tentativa sem escopo não confirma a existência do cadastro nem do recibo.

### Requirement: Configuração versionada da Yasmim

Rule: BR-YASMIM-CONFIG
Decision: approved

O CRM SHALL permitir ao administrador autorizado preparar e revisar a configuração da única Yasmim em rascunho versionável. Salvar não altera a versão vigente nem concede operação, posse ou acesso.

#### Scenario: Administrador prepara configuração restrita para a equipe

Scenario ID: AC-YASMIM-CONFIG-1

- **WHEN** um administrador autorizado salva revisão para um escopo exato com referências válidas e política de equipe definida
- **THEN** conservar autoria e diff, sem aplicar o rascunho; distinguir fontes de instrução, conhecimento, projeção e memória e mostrar só referências autorizadas e a concessão efetiva por operação.
- **AND** registrar identidade e finalidade, instruções e política por audiência, provedor, modelo, variante e parâmetros quando suportados, limites e referência opaca de credencial; ferramentas por operação, conta, canal, elegibilidade e posse; horário/fuso, intervenção, próximo responsável, orçamento e modo permitido.
- **AND** distinguir conhecimento curado, fatos CRM, projeção por caso, resumo derivado e memória de sessão, com origem, vigência e audiência; aplicar minimização, revogação e invalidação. Essas fontes não se tornam instrução, fato ou concessão por inferência.
- **AND** reler revisão imutável, digest e recibo por operação tipada do proprietário PGlite após repetição e reabertura no mesmo volume, sem mudar a versão vigente.

#### Scenario: Fonte ou configuração tenta ampliar escopo

Scenario ID: AC-YASMIM-CONFIG-2

- **WHEN** falta uma referência obrigatória, uma variante solicitada não tem suporte comprovado, ou conteúdo, ferramenta, canal ou credencial referenciam outro escopo
- **THEN** recusar a ampliação ou marcar a capacidade indisponível conforme a causa e manter a configuração vigente; nenhuma credencial, autoridade nova, execução ou efeito é produzido.
- **AND** não herdar valores, parâmetros, roteamento, horários, cotas ou SLA do legado ou de outra rota. O piloto não oferece ferramenta de publicação, mudança de posse ou contato externo.

### Requirement: Teste e publicação verificável da configuração

Rule: BR-YASMIM-PUBLICACAO
Decision: approved

O CRM SHALL publicar somente a revisão exata cuja simulação, aprovação humana e versão efetiva do perfil provisionado estejam verificadas para o escopo. A publicação registra a decisão do CRM; não edita a instalação nem habilita canal, autonomia pública ou entrega.

#### Scenario: Revisão exata testada, aprovada e relida no executor

Scenario ID: AC-YASMIM-PUBLICACAO-1

- **WHEN** a revisão exata é aprovada para ambiente e escopo delimitados após simulação, e o responsável obtém evidência suportada de correspondência do perfil e da versão efetiva
- **THEN** registrar uma publicação auditável no CRM com as referências verificadas; repetir o mesmo comando autorizado recupera seu recibo sem republicar; nenhum turno, canal ou envio é habilitado por essa decisão sozinha.
- **AND** persistir simulação, aprovação, vínculo, escopo, vigência, evidência sanitizada e recibo no proprietário PGlite; confirmá-los após reabrir o mesmo volume. O digest do CRM identifica a revisão aprovada localmente. A leitura suportada do executor atesta perfil, versão, seleção e versões ou identificadores imutáveis das instruções e referências que ele efetivamente aplica. Distinguir intenção, versão solicitada, versão efetiva e resultado observado; dublê não atesta a interface.

#### Scenario: Candidato muda ou a seleção efetiva diverge

Scenario ID: AC-YASMIM-PUBLICACAO-2

- **WHEN** a configuração foi editada depois de testada, falta atestação suportada, ou o executor informa configuração divergente, inclusive quando o perfil, o modelo e a variante coincidem mas as instruções ou referências aplicadas divergem ou não são comprováveis
- **THEN** não publicar nem admitir pela versão afetada, mostrar o motivo autorizado, preservar a decisão anterior e sua evidência e não usar outro executor ou default como substituição.
- **AND** exigir novo ciclo se os bytes mudaram e revalidar a configuração efetiva na admissão e no retorno correlacionado.

### Requirement: Contrato de entrada e retorno Hermes

Rule: BR-PONTE
Decision: approved

A plataforma SHALL integrar somente as rotas Hermes pelo gateway nativo governado por Thor com pedido correlacionado, sem leitura direta de SessionDB. A ponte não participa do atendimento de Yasmim, nem como contingência ([D4](../../design.md#d4--colaboração-não-é-autonomia)).

Base: plano aceito por Marcelo, F8.03. A aprovação do contrato não concede execução externa.

#### Scenario: O gateway aceita perfil, missão e geração

Scenario ID: AC-PONTE-1

- **WHEN** o gateway aceita perfil, missão e geração
- **THEN** associar recibo ao pedido e aguardar resultado final.

#### Scenario: Retorno refere outra sessão ou perfil

Scenario ID: AC-PONTE-2

- **WHEN** retorno refere outra sessão ou perfil
- **THEN** isolar o resultado sem publicar nem completar o pedido original.

#### Scenario: A ponte recebe pedido destinado à rota direta

Scenario ID: AC-PONTE-3

- **WHEN** o pedido de atendimento de Yasmim chega à fronteira Hermes mesmo após timeout
- **THEN** recusar antes do gateway, sem admitir, iniciar sessão ou concluir a obrigação direta.

### Requirement: Ferramentas de negócio do CRM

Rule: BR-CONECTOR
Decision: approved

A plataforma SHALL expor serviços de domínio delimitados ao recurso em vez de tokens, SQL ou publicação genérica.

Base: plano aceito por Marcelo, F8.04. A aprovação do contrato não concede execução externa.

#### Scenario: Um pedido autorizado solicita resumo da conversa atual

Scenario ID: AC-CONECTOR-1

- **WHEN** um pedido autorizado solicita resumo da conversa atual
- **THEN** retornar a mesma projeção permitida pela API.

#### Scenario: O modelo propõe outro contato ou ferramenta não concedida

Scenario ID: AC-CONECTOR-2

- **WHEN** o modelo propõe outro contato ou ferramenta não concedida
- **THEN** recusar sem recuperar histórico adicional.

#### Scenario: A rota direta consulta o recurso autorizado

Scenario ID: AC-CONECTOR-3

- **WHEN** o atendimento de Yasmim solicita a projeção privada concedida com o adapter Hermes ausente
- **THEN** o serviço do CRM entrega apenas a projeção daquele escopo, sem depender da ponte, abrir outro recurso ou conceder publicação.

### Requirement: Continuidade privada e pública

Rule: BR-SESSAO-AGENTE
Decision: approved

A plataforma SHALL isolar por organização, conta, canal, interlocutor vinculado, conversa, episódio, audiência e finalidade, revalidando a concessão atual e, na equipe, o operador. A identidade profissional permanente não substitui a sessão persistente do caso.

Base: plano aceito por Marcelo, F8.05. A aprovação do contrato não concede execução externa.

#### Scenario: Uma conversa troca o identificador remoto mantendo vínculo comprovado

Scenario ID: AC-SESSAO-AGENTE-1

- **WHEN** uma conversa troca o identificador remoto mantendo vínculo comprovado
- **THEN** recuperar continuidade pública legítima.

#### Scenario: O operador inicia pedido interno sobre a mesma pessoa

Scenario ID: AC-SESSAO-AGENTE-2

- **WHEN** o operador inicia pedido interno sobre a mesma pessoa
- **THEN** usar outra sessão, sem propagar conteúdo interno ao cliente.

#### Scenario: Retomada legítima da ajuda privada

Scenario ID: AC-SESSAO-AGENTE-3

- **WHEN** o mesmo operador autorizado retorna ao mesmo caso e finalidade com vínculo e concessão vigentes
- **THEN** retomar apenas a sessão privada correspondente sem misturar histórico público, administrativo ou de outro caso.

#### Scenario: Sessão cruzada ou revogada

Scenario ID: AC-SESSAO-AGENTE-4

- **WHEN** há divergência em qualquer dimensão do vínculo ou revogação, mesmo com nome ou telefone coincidentes
- **THEN** negar a reutilização e a leitura, sem revelar existência ou conteúdo da sessão alheia.

### Requirement: Admissão durável e recuperação

Rule: BR-ADMISSAO
Decision: approved

A plataforma SHALL manter obrigação até recibo durável e separar confirmação de admissão da conclusão.

Base: plano aceito por Marcelo, F8.06. A aprovação do contrato não concede execução externa.

#### Scenario: O retorno se perde antes do CRM registrar a admissão

Scenario ID: AC-ADMISSAO-1

- **WHEN** o retorno se perde antes do CRM registrar a admissão
- **THEN** consultar a mesma chave e recuperar execução sem iniciar outra.

#### Scenario: Somente o modo external está selecionado sem receptor

Scenario ID: AC-ADMISSAO-2

- **WHEN** somente o modo external está selecionado sem receptor
- **THEN** não declarar execução, conservar trabalho e sinalizar responsável.

#### Scenario: A execução foi admitida e o processo consumidor reinicia

Scenario ID: AC-ADMISSAO-3

- **WHEN** a execução foi admitida e o processo consumidor reinicia
- **THEN** consultar a geração admitida e recuperar o resultado em vez de abrir outra sessão.

#### Scenario: A consulta não confirma nem descarta admissão

Scenario ID: AC-ADMISSAO-4

- **WHEN** após interrupção a consulta ao executor original pela mesma chave e geração continua inconclusiva
- **THEN** manter obrigação rastreável com responsável e reconciliação pendente, sem novo despacho, sessão, geração alternativa ou conclusão presumida.

### Requirement: Autoridade efetiva por turno

Rule: BR-CONCESSAO
Decision: approved

A plataforma SHALL intersectar concessões do principal, do recurso, do canal, do agente e do executor no uso.

Base: plano aceito por Marcelo, F8.07. A aprovação do contrato não concede execução externa.

#### Scenario: A consulta está concedida e a proposta não

Scenario ID: AC-CONCESSAO-1

- **WHEN** a consulta está concedida e a proposta não
- **THEN** listar e executar só a consulta elegível.

#### Scenario: Uma permissão é removida após listar as ferramentas

Scenario ID: AC-CONCESSAO-2

- **WHEN** uma permissão é removida após listar as ferramentas
- **THEN** negar a chamada antiga sem mutação.

#### Scenario: A concessão mudou durante a geração

Scenario ID: AC-CONCESSAO-3

- **WHEN** o CRM não confirma mais identidade, elegibilidade, posse, audiência ou permissão para a ajuda privada no retorno
- **THEN** negar exposição e uso do resultado, sem reativar a fala pública ou confiar na autorização anterior da sessão.

### Requirement: Inventário efetivo de capacidades

Rule: BR-DIAGNOSTICO
Decision: approved

A plataforma SHALL diferenciar instalado, configurado, concedido, disponível, testado e observado com origem e data.

Base: plano aceito por Marcelo, F8.08. A aprovação do contrato não concede execução externa.

#### Scenario: A API foi testada em simulação

Scenario ID: AC-DIAGNOSTICO-1

- **WHEN** a API foi testada em simulação
- **THEN** mostrar o resultado sintético, sem alegar escrita real.

#### Scenario: O runtime não fornece evidência atual

Scenario ID: AC-DIAGNOSTICO-2

- **WHEN** o runtime não fornece evidência atual
- **THEN** mostrar desconhecido, sem recorrer a credenciais ou histórico bruto.

#### Scenario: Custo conhecido e custo sem evidência

Scenario ID: AC-DIAGNOSTICO-3

- **WHEN** o administrador autorizado revisa uma execução da Yasmim com consumo atestado e outra com retorno parcial ou ausente
- **THEN** distinguir orçamento aprovado, consumo observado, custo informado ou estimado com fonte e moeda, e parcela desconhecida (nunca zero por omissão); correlacionar etapa, versão, organização, escopo e motivo sanitizado, sem segredo, prompt ou conteúdo do caso. Exaustão ou impossibilidade de aferir limite obrigatório impede nova admissão afetada, sem automaticamente trocar modelo ou reexecutar.

### Requirement: Autonomia por ação

Rule: BR-AUTONOMIA
Decision: approved

A plataforma SHALL avaliar nível de zero a cinco por operação e versão sem ignorar veto de canal.

Base: plano aceito por Marcelo, F8.09. A aprovação do contrato não concede execução externa.

#### Scenario: Uma conta permite copiloto nível dois

Scenario ID: AC-AUTONOMIA-1

- **WHEN** uma conta permite copiloto nível dois
- **THEN** liberar resposta privada sem ferramenta de publicação.

#### Scenario: Uma solicitação de nível cinco encontra bloqueio de consentimento

Scenario ID: AC-AUTONOMIA-2

- **WHEN** uma solicitação de nível cinco encontra bloqueio de consentimento
- **THEN** vetar o efeito independentemente do nível.

### Requirement: Administração da Yasmim

Rule: BR-ADMIN-AGENTE
Decision: approved

A plataforma SHALL permitir consultar e suspender uma capacidade por escopo registrando ator e versão.

A entrada da Yasmim SHALL expor as operações autenticadas do CRM de F8.10, com concessão por ação e recurso, no painel e por acesso direto.

Base: plano aceito por Marcelo, F8.10. A aprovação do contrato não concede execução externa.

#### Scenario: Administrador suspende envio de SMS

Scenario ID: AC-ADMIN-AGENTE-1

- **WHEN** administrador suspende envio de SMS
- **THEN** cancelar saídas correspondentes preservando diagnóstico e outras rotas.

#### Scenario: Usuário tenta alterar a versão do perfil Hermes pelo painel

Scenario ID: AC-ADMIN-AGENTE-2

- **WHEN** usuário tenta alterar a versão do perfil Hermes pelo painel
- **THEN** não alterar o perfil via privilégio do CRM.

#### Scenario: Mudança ou suspensão com obrigação em curso

Scenario ID: AC-ADMIN-AGENTE-3

- **WHEN** troca de versão, suspensão, revogação ou intervenção humana atinge uma sessão ou obrigação aberta da Yasmim
- **THEN** fixar versão, sessão, executor, chave e geração originais para diagnóstico e reconciliação, sem transferir aprovação ou concessão; negar novo uso ou efeito incompatível na fronteira do CRM, impedir conclusão tardia de substituir a vigente e manter pendência e próximo passo com titular humano. Outras combinações elegíveis preservam seu comportamento.

#### Scenario: Reativação ou reversão autorizada tem leitura de retorno

Scenario ID: AC-ADMIN-AGENTE-4

- **WHEN** o responsável pede reativação da versão vigente ou reversão para revisão anterior identificada
- **THEN** efetivar somente após decisão explícita, releitura de versão e vínculo, política/concessões atuais válidas e reconciliação das pendências afetadas; não republicar se a repetição já tiver recibo, reativar no escuro, ressuscitar trabalho revogado, nem tratar rollback como fallback ou desfazer um efeito consumado.
- **AND** registrar decisão, estado resultante e recibo no mesmo commit no proprietário PGlite e recuperá-los após repetição e reabertura do mesmo volume, sob autoridade vigente.

#### Scenario: Administrador governa a Yasmim pela entrada do CRM

Scenario ID: AC-ADMIN-AGENTE-5

- **WHEN** a mesma ação ou leitura é solicitada no painel ou diretamente, com ou sem a concessão correspondente
- **THEN** comprovar, no escopo sintético, cadastro, consulta, rascunho, simulação, aprovação/publicação, diagnóstico, suspensão, reativação, reversão e leitura de recibo segundo as respectivas concessões; sem concessão, não confirmar existência, alterar estado nem revelar recibo.
- **AND** distinguir cadastro legado, rascunho e vínculo efetivo atestado, relacionando o último à versão usada na Inbox. F9.12 consome `admin-agente`.

### Requirement: Exclusividade entre consumidores

Rule: BR-DESPACHO
Decision: approved

A plataforma SHALL correlacionar despacho e obrigação durável antes de concluir o evento, sem perda por external.

Base: plano aceito por Marcelo, F8.11. A aprovação do contrato não concede execução externa.

#### Scenario: O mesmo evento é disputado pelos motores interno e externo

Scenario ID: AC-DESPACHO-1

- **WHEN** o mesmo evento é disputado pelos motores interno e externo
- **THEN** uma única admissão compatível avança e a concorrente não publica.

#### Scenario: O motor escolhido está indisponível

Scenario ID: AC-DESPACHO-2

- **WHEN** o motor escolhido está indisponível
- **THEN** manter obrigação visível e não fazer fallback de runtime por conta própria.

#### Scenario: Dois consumidores disputam o mesmo turno de Yasmim

Scenario ID: AC-DESPACHO-3

- **WHEN** a rota direta é selecionada e um consumidor concorrente ou replay tenta assumir o pedido
- **THEN** comprovar obrigação anterior ao despacho, no máximo uma execução direta e nenhuma admissão alternativa, mesmo com retorno incerto.
