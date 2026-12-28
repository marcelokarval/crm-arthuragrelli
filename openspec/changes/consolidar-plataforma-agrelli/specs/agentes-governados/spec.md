## ADDED Requirements

### Requirement: Porta de execução única

Rule: BR-RUNTIME
Decision: approved

A plataforma SHALL selecionar exatamente um runtime por organização, agente, canal, domínio e finalidade.

[D4](../../design.md#d4--colaboração-não-é-autonomia): no piloto só Yasmim usa OpenChamber/OpenCode direto, sem Hermes/OpenBot ou fallback. Preservar as demais rotas. D5 exige [BR-ESPECIALISTA](#requirement-seleção-de-especialista-privado).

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

### Requirement: Perfis de especialistas

Rule: BR-PERFIL-OC
Decision: approved

O CRM SHALL manter perfis por organização e finalidade com identidade de serviço, autoria, revisões, diferenças e recibos de provisionamento. Fixar escopo, instruções, modelo, limites e versões de skills, ferramentas e fontes. Credenciais somente por referência opaca.

Base: [D5](../../design.md#d5--especialistas-de-atendimento-no-opencode), F8.17–25. Cenários sintéticos, sem autorização de operação.

#### Scenario: Provisionamento repetido após reabrir o serviço de dados

Scenario ID: AC-PERFIL-OC-1

- **WHEN** o administrador autorizado registra dois especialistas e repete o pedido de provisionamento de uma mesma revisão para o mesmo destino após reinício
- **THEN** recuperar o mesmo vínculo e recibo por chave, sem duplicar perfil, publicar versão ou abrir sessão; sem confirmação do executor, manter o pedido pendente de conferência.

#### Scenario: Cópia ou conflito de edição

Scenario ID: AC-PERFIL-OC-2

- **WHEN** o administrador duplica uma configuração ou tenta salvar sobre revisão já substituída
- **THEN** a cópia autorizada recebe identidade nova e somente campos reutilizáveis, sem segredos, concessões, sessões, recibos ou aprovações; a edição obsoleta mantém o estado e exige revisão das diferenças. Impedir alteração da Yasmim ou de outra organização por esse caminho.

### Requirement: Skills e ferramentas por operação

Rule: BR-CATALOGO-OC
Decision: approved

O CRM SHALL restringir por especialista as skills versionadas e as [nove operações de D5](../../design.md#catálogo-de-operações-privadas). Validar a interseção de permissões no catálogo e no serviço, inclusive após revogação. A skill não concede acesso. Cada operação declara schema de entrada e saída, origem, finalidade, audiência, limites, classe de efeito e versão.

#### Scenario: Consulta de saldo e proposta de acompanhamento

Scenario ID: AC-CATALOGO-OC-1

- **WHEN** o perfil financeiro autorizado consulta o saldo do caso e o comercial pode propor retorno
- **THEN** resolver titular e oferta no servidor, devolver somente a projeção concedida e manter a proposta interna separada. Distinguir zero de indisponível e elegibilidade negativa de erro. Não aplicar crédito, agendar, alterar posse ou enviar.

#### Scenario: Revogação entre anúncio e execução

Scenario ID: AC-CATALOGO-OC-2

- **WHEN** uma skill muda de versão, o recurso é revogado, o argumento indica outro titular ou o transporte não comprova o vínculo
- **THEN** impedir o uso incompatível antes da consulta ou ação, invalidar a seleção afetada e registrar causa sanitizada. Nenhum caminho MCP, plugin ou instrução pode ampliar a concessão.

### Requirement: Triagem Jev por entrada elegível

Rule: BR-TRIAGEM-JEV
Decision: approved

O CRM SHALL exigir triagem de intenção por Jev System One antes da geração em D5. Deduplicar e conferir autoria, elegibilidade, audiência e posse antes do modelo. A política versionada escolhe o destino entre perfis concedidos; o classificador só fornece evidência. Registrar versão, intenções, confiança, custo conhecido e decisão por entrada, sem texto bruto no diagnóstico.

#### Scenario: Compra com dúvida de crédito

Scenario ID: AC-TRIAGEM-JEV-1

- **WHEN** o pedido privado autorizado sobre “Posso usar meu crédito para comprar o curso?” recebe dois predicados válidos e a política sintética prioriza a verificação financeira
- **THEN** indicar Financeiro, conservar Comercial como pendência e explicar a precedência ao operador. A repetição idêntica recupera a decisão sem nova chamada; conteúdo divergente sob a mesma chave exige conciliação.

#### Scenario: Entrada inelegível ou decisão inconclusiva

Scenario ID: AC-TRIAGEM-JEV-2

- **WHEN** há pedido de atendimento humano, bloqueio de contato ou simples menção, ou uma entrada elegível recebe timeout, resposta parcial, pergunta repetida, probabilidade inválida, baixa confiança ou empate sem regra
- **THEN** no primeiro grupo não chamar o classificador; no segundo reter a incerteza. Em ambos preservar controle humano e impedir geração automática, promoção comercial e fallback.

#### Scenario: Fato novo durante o atendimento

Scenario ID: AC-TRIAGEM-JEV-3

- **WHEN** surge evidência nova e o perfil solicita `classify` com motivo permitido dentro do orçamento
- **THEN** registrar avaliação adicional vinculada à anterior e propor encaminhamento posterior. Sem novidade, permissão ou saldo de tentativas, negar nova chamada. Nunca trocar o executor de um turno já admitido.

### Requirement: Observabilidade por revisão e turno

Rule: BR-RASTRO-OC
Decision: approved

O CRM SHALL correlacionar entrada, triagem, decisão, admissão, ferramentas, resultado e revisão pelo escopo, perfil, versão e geração. Medir latência por etapa, tokens, custo com moeda e fonte, abstenções, duplicatas e falhas com denominadores explícitos. O registro operacional não contém prompt, dados pessoais, segredo ou transcrição.

#### Scenario: Retorno parcial e reentrega

Scenario ID: AC-RASTRO-OC-1

- **WHEN** o mesmo evento de consumo chega duas vezes e outra etapa não informa custo
- **THEN** contar o consumo confirmado uma vez, distinguir estimativa de valor observado e mostrar a parcela desconhecida. Se o limite obrigatório não puder ser conferido, vedar nova admissão afetada.

#### Scenario: Consulta sem permissão de diagnóstico

Scenario ID: AC-RASTRO-OC-2

- **WHEN** o operador perde o acesso ou consulta execução de outra organização pelo identificador
- **THEN** negar detalhe e agregação sem revelar existência, preservando o inventário sanitizado para o administrador habilitado.

### Requirement: Avaliação e publicação de especialistas

Rule: BR-AVALIACAO-OC
Decision: approved

O CRM SHALL comparar a revisão candidata com a vigente quando houver, usando cenários rotulados e versionados, resultados esperados independentes, métricas por intenção e limites aprovados antes do ensaio. A publicação interna exige simulação aprovada, decisão humana e confirmação da configuração efetiva no mesmo escopo. Publicar não admite atendimento.

#### Scenario: Revisão aprovada com evidência completa

Scenario ID: AC-AVALIACAO-OC-1

- **WHEN** a revisão exata satisfaz critérios de roteamento, abstenção, isolamento, ferramentas, custo e latência, e o responsável confirma a configuração efetiva
- **THEN** gravar relatório, decisão, vigência e recibo atomicamente, recuperar a publicação após reabertura e distinguir a primeira publicação de comparação com versão anterior. Suspender impede novos usos; reativar ou reverter exige decisão e conferência atuais.

#### Scenario: Mudança depois do teste ou falha crítica

Scenario ID: AC-AVALIACAO-OC-2

- **WHEN** uma instrução, skill, ferramenta, fonte ou política diverge, falta uma métrica exigida ou qualquer caso revela contexto alheio, duplica turno ou gera entrega
- **THEN** recusar publicação mesmo com média favorável, preservar o histórico anterior e exigir correção, nova avaliação e aprovação. Suspender o uso se a versão efetiva perder correspondência.

### Requirement: Seleção de especialista privado

Rule: BR-ESPECIALISTA
Decision: blocked

D5 SHALL admitir um único especialista OpenCode por turno privado, com vínculo, autoridade, memória isolada e versão conferida. O servidor exige adesão explícita vigente da organização antes de Jev, da geração e do uso do retorno. F8.23 inicia desativada. D4 não habilita D5. Após [G7](../../design.md#open-questions), admitir só o ensaio autorizado de F8.25 em DEV até a qualificação, sem ativação regular automática.

#### Scenario: Encaminhamento entre especialistas em turnos diferentes

Scenario ID: AC-ESPECIALISTA-1

- **WHEN** após a prova do piloto privado um novo pedido elegível em escopo D5 muda de crédito para acesso e a política habilita Suporte
- **THEN** fixar somente Suporte no novo turno, usar seu vínculo e resumo filtrado, preservar a pendência financeira e manter a posse humana. Nenhuma oferta paralela, troca do executor anterior ou entrega ao cliente.

#### Scenario: Conflito, interrupção ou ausência de habilitação

Scenario ID: AC-ESPECIALISTA-2

- **WHEN** há duas rotas igualmente aplicáveis, perfil suspenso, permissão insuficiente, perda de resposta ou apenas menção a um especialista em outra rota
- **THEN** preservar a rota original para a menção; nos demais casos manter revisão humana ou obrigação incerta sob a correlação original. Não despachar novamente nem recorrer ao motor nativo, Hermes, OpenBot ou outra sessão como contingência.

#### Scenario: Organização sem adesão vigente

Scenario ID: AC-ESPECIALISTA-5

- **WHEN** o perfil está publicado e o operador autorizado, mas a organização nunca aderiu ou revogou a adesão
- **THEN** recusar o turno no servidor antes de Jev, com zero chamadas de classificação e geração. Após revogação, invalidar também o retorno em trânsito.

#### Scenario: Ensaio integrado de dois perfis em DEV

Scenario ID: AC-ESPECIALISTA-3

- **WHEN** o administrador habilita duas revisões para o ensaio autorizado, o operador pede ajuda, recebe uma orientação e pede uma peça revisável na Inbox
- **THEN** comprovar na interface e nos recibos a decisão da triagem, o especialista único, as lacunas e pendências, o vínculo real da sessão e a separação do rascunho. Gerar a peça por pedido explícito em projeção e sessão distintas do conselho. Conferir pelo painel e pela API o veto de entrega da própria referência privada D5, vigente e obsoleta, no CRM e no receptor controlado e repetir as rotas anteriores sem mudança de executor.

#### Scenario: Intervenção durante a geração

Scenario ID: AC-ESPECIALISTA-4

- **WHEN** o operador pausa a assistência enquanto há um turno em curso e o resultado chega depois do reinício
- **THEN** manter a pausa e a posse humana, reconciliar o resultado tardio sem tornar a peça utilizável e comprovar zero admissão substituta, trabalho de entrega, despacho ou envio. Exigir retomada explícita, pendência resolvida e nova conferência de escopo para o próximo pedido.

### Requirement: Administração de especialistas no dashboard

Rule: BR-PAINEL-OC
Decision: approved

O dashboard SHALL permitir ao administrador habilitado criar e comparar rascunhos, solicitar provisionamento, selecionar skills e operações, simular, revisar, publicar, suspender, reativar e reverter por escopo. Exibir a diferença entre configuração pedida, efetiva, testada e qualificada. Aplicar a mesma autorização na interface e na API.

#### Scenario: Configuração acompanhada pelo administrador

Scenario ID: AC-PAINEL-OC-1

- **WHEN** o administrador prepara um perfil a partir de um modelo, ajusta as permissões e abre Execuções
- **THEN** mostrar diferenças, ações efetivas, motivo de indisponibilidade, próximo responsável e recibos autorizados, inclusive após recarregar a página. Uma simulação não altera a versão publicada.

#### Scenario: Acesso direto ou função ausente

Scenario ID: AC-PAINEL-OC-2

- **WHEN** falta capacidade do executor ou o usuário tenta uma ação sem concessão pela URL ou API
- **THEN** informar a limitação apenas ao administrador autorizado; negar a operação indevida no servidor sem revelar recurso ou recibo, mesmo com tela anterior aberta.
