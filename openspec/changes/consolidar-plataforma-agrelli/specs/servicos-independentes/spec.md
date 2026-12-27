## ADDED Requirements

### Requirement: Identidade independente

Rule: BR-LOGIN
Decision: blocked

A plataforma SHALL resolver o usuário no servidor por identidade verificada e vínculo explícito, preservar seu identificador interno e validar a organização selecionada contra as associações vigentes. A substituição mantém a entrada do dashboard e suas recusas; não depende de conta importada.

Base: plano aceito por Marcelo, F2.01, e [G3 no DEV](../../design.md#g3--identidade-sessão-mfa-e-objetos-no-dev). Persistem o gate de adoção e a prova própria D1.

#### Scenario: Conta sintética do destino comprova identidade e vínculo explícito

Scenario ID: AC-LOGIN-1

- **WHEN** uma conta criada no PGlite DEV comprova a credencial pelo método aprovado e possui vínculo explícito e vigente
- **THEN** a entrada do dashboard resolve um único principal com ID interno estável e apenas suas associações ativas; ausência de sessão validada ou vínculo válido não concede acesso protegido.

A prova focal de F2.01 valida identidade e vínculos pela porta do serviço. A prova integrada de F2.10 valida login e troca de organização pela entrada do dashboard, preservando a exigência de MFA quando aplicável. A paridade do dashboard requer as duas provas.

#### Scenario: O mesmo endereço consta de duas identidades sem reconciliação

Scenario ID: AC-LOGIN-2

- **WHEN** duas pretensões sintéticas de identidade coincidem no endereço sem vínculo explícito por ID e prova fresca
- **THEN** impedir fusão e concessão, sem revelar a outra conta; oferecer recuperação segura, separada do acesso de negócio.

### Requirement: Revogação de sessões

Rule: BR-SESSAO
Decision: approved

A plataforma SHALL validar a sessão exata no servidor, invalidar sessões e concessões vencidas ou revogadas nos próximos acessos e vetar efeitos pendentes. Revogação de sessão, saída global e retirada de um vínculo têm escopos distintos.

Base: plano aceito por Marcelo, F2.02. A aprovação do contrato não concede execução externa.

#### Scenario: Um atendente conectado perde o vínculo

Scenario ID: AC-SESSAO-1

- **WHEN** um atendente conectado perde o vínculo
- **THEN** encerrar assinaturas protegidas e vetar entrega ainda não executada no escopo afetado, sem retirar por inferência outro vínculo ativo. Se a revogação antecede o commit, não há efeito novo; se já pode ter ocorrido commit, não divulgar resultado privado nem repetir o efeito por incerteza.

#### Scenario: A sessão é renovada com vínculo ainda ativo

Scenario ID: AC-SESSAO-2

- **WHEN** a sessão é renovada com vínculo ainda ativo
- **THEN** manter escopo sem criar permissões nem herdar prova MFA de outra sessão; saída global invalida as sessões do mesmo principal, e limpar o cookie sozinho não confirma revogação.

### Requirement: Prova de segundo fator

Rule: BR-MFA
Decision: approved

A plataforma SHALL distinguir política de cadastro, fator cadastrado e prova na sessão exata para operações protegidas, inclusive por API. A prova perde validade com a invalidação da sessão ou da revisão pertinente do fator.

Base: plano aceito por Marcelo, F2.03. A aprovação do contrato não concede execução externa.

#### Scenario: O usuário com fator comprova a sessão no nível exigido

Scenario ID: AC-MFA-1

- **WHEN** o usuário com fator vigente comprova a sessão exata no nível exigido
- **THEN** permitir a operação somente se os outros controles passarem.

#### Scenario: Há fator cadastrado mas sem prova na sessão

Scenario ID: AC-MFA-2

- **WHEN** há fator cadastrado mas sem prova vigente na sessão, ainda que outra sessão do mesmo ator a possua
- **THEN** exigir verificação e negar remoção ou alteração privilegiada. Recuperação de uso único admite só recadastro, invalida as sessões anteriores e exige nova prova para acesso protegido; reabertura e restauro não restauram a autoridade revogada.

### Requirement: Decisão de acesso ao recurso

Rule: BR-RBAC
Decision: approved

A plataforma SHALL decidir no servidor pela interseção entre sessão verificada, vínculo, papel efetivo, organização, finalidade, recurso, capacidade do serviço e MFA quando aplicável. Visibilidade de interface não concede acesso; acompanhamento administrativo fica vinculado à sessão, ao alvo e ao modo autorizado.

Base: plano aceito por Marcelo, F2.04. A aprovação do contrato não concede execução externa.

#### Scenario: Um agente humano autorizado consulta sua carteira

Scenario ID: AC-RBAC-1

- **WHEN** um agente humano autorizado consulta sua carteira
- **THEN** retornar a projeção permitida e origem da decisão.

#### Scenario: O mesmo papel tenta acessar recurso de outra equipe restrita

Scenario ID: AC-RBAC-2

- **WHEN** o mesmo papel tenta acessar recurso de outra equipe restrita
- **THEN** não retornar conteúdo, totais nem confirmar existência ou detalhes do recurso. Acompanhamento somente leitura também veta mutação no alvo quando a mesma pessoa possui vínculo de admin; outra sessão não herda o acompanhamento.

### Requirement: Isolamento efetivo

Rule: BR-TENANT
Decision: approved

A plataforma SHALL aplicar escopo por organização e recurso na transação com papel efetivo verificado e impedir vazamento pelo serviço de dados, funções privilegiadas, cache, busca, anexos e workers. Ator e organização vêm da autoridade do servidor, não do corpo do pedido.

Base: plano aceito por Marcelo, F2.05. A aprovação do contrato não concede execução externa.

#### Scenario: Dois tenants usam o mesmo ID externo

Scenario ID: AC-TENANT-1

- **WHEN** dois tenants usam o mesmo ID externo
- **THEN** leituras e projeções retornam somente seus próprios registros.

#### Scenario: O primeiro ator cancela transação e o segundo não possui contexto

Scenario ID: AC-TENANT-2

- **WHEN** o primeiro ator cancela transação e o segundo não possui contexto
- **THEN** rejeitar a leitura, jamais herdar o escopo anterior. Alternar atores A/B/A após sucesso, falha e cancelamento preserva os mesmos limites, inclusive na conexão reutilizada.

### Requirement: Armazenamento privado independente

Rule: BR-OBJETOS
Decision: blocked

A plataforma SHALL preservar vínculo, integridade e acesso privado por organização, recurso, finalidade e concessão vigente, inclusive para mídia, exportações e documentos RAG.

Base: plano aceito por Marcelo, F2.06, e [G3 no DEV](../../design.md#g3--identidade-sessão-mfa-e-objetos-no-dev). Persistem o gate de adoção e a prova própria D1.

#### Scenario: Uma referência válida tem permissão e objeto com hash esperado

Scenario ID: AC-OBJETOS-1

- **WHEN** uma referência válida tem permissão e objeto com hash esperado
- **THEN** liberar acesso temporário restrito e auditado. Provar correspondência entre metadados e bytes após reabertura e restauro isolado; ausência, corrupção ou falha parcial de publicação não liberam o objeto.

#### Scenario: Objeto existe mas a concessão foi revogada

Scenario ID: AC-OBJETOS-2

- **WHEN** objeto existe mas a concessão foi revogada
- **THEN** negar novo acesso e renovação, inclusive quando uma referência já havia sido expedida, e impedir inclusão no contexto. Referência não é autorização e o controle não promete recolher bytes já entregues.

### Requirement: Atualização com retomada

Rule: BR-REALTIME
Decision: approved

A plataforma SHALL entregar eventos autorizados após um marco consistente da leitura inicial e recuperar lacunas. Posição do feed não é concessão nem confirmação de efeito; a autoridade é revalidada na conexão, retomada e entrega.

Base: plano aceito por Marcelo, F2.07. A aprovação do contrato não concede execução externa.

#### Scenario: A conexão cai entre duas revisões consecutivas

Scenario ID: AC-REALTIME-1

- **WHEN** a conexão cai entre duas revisões consecutivas
- **THEN** retomar da última confirmada e não duplicar item na interface.

#### Scenario: O cursor é mais antigo que a retenção disponível

Scenario ID: AC-REALTIME-2

- **WHEN** o cursor é mais antigo que a retenção disponível
- **THEN** exigir recarga filtrada, sem fingir que o fluxo está completo.

#### Scenario: O acesso à equipe é revogado enquanto há reconexão

Scenario ID: AC-REALTIME-3

- **WHEN** o acesso à equipe é revogado enquanto há reconexão
- **THEN** não entregar o lote pendente do stream antigo.

### Requirement: Paridade de leitura e escrita REST

Rule: BR-POSTGREST
Decision: approved

A plataforma SHALL preservar filtros, ordem estável, totais previstos, paginação, nulos e erros ao substituir chamadas diretas. Escrita autorizada respeita a organização, permite releitura e preserva a auditoria. O cursor opaco vincula operação, organização, filtro e ordenação; não concede acesso.

Base: plano aceito por Marcelo, F2.08. A aprovação do contrato não concede execução externa.

#### Scenario: Duas linhas empatam no horário entre páginas

Scenario ID: AC-POSTGREST-1

- **WHEN** a Inbox pagina a listagem de conversas e duas linhas empatam no horário entre páginas
- **THEN** o desempate por chave conserva cada linha uma vez; filtros, nulos, ordenação da Fila e das demais visões e os metadados `cursor` e `has_more` seguem o contrato da listagem.

- **WHEN** um agente autorizado de A agenda um lembrete pela Inbox, via `POST /api/v1/conversations/{id}/snooze`, com relógio controlado
- **THEN** devolver `200` com `data.snooze_until`; a listagem `GET /api/v1/conversations` e o detalhe `GET /api/v1/conversations/{id}` confirmam o mesmo valor persistido. Cancelar pelo `DELETE` da rota do lembrete devolve `204` sem corpo; ambas as releituras confirmam `snooze_until: null`. A Inbox mostra o estado pela lista quando a conversa está nela e pelo detalhe no deep link fora do filtro. Após fechar e reabrir o mesmo volume PGlite, reler `conversation.snoozed` e `conversation.snooze_cancelled`, cada um correlacionado ao seu `X-Request-Id`, ator, organização e conversa. O estado de B permanece intacto.

#### Scenario: O cursor pertence a filtro ou organização diferentes

Scenario ID: AC-POSTGREST-2

- **WHEN** o cursor pertence a outra operação, organização, filtro ou ordenação
- **THEN** a listagem recusa a continuação sem reutilizar o conjunto anterior nem divulgar registros ou metadados do escopo recusado.

- **WHEN** o agente de A agenda com corpo inválido ou tenta agendar com corpo válido por um ID de conversa de B
- **THEN** devolver, respectivamente, `422` com `error.code: validation_failed` ou `404` com `error.code: not_found`, com envelope de erro e `X-Request-Id`, sem revelar a conversa de B. As releituras autorizadas de lista e detalhe em cada organização confirmam o estado intacto. A consulta à auditoria persistida no mesmo volume reaberto não encontra nenhum dos dois eventos de sucesso para os `X-Request-Id` recusados.

### Requirement: Operações transacionais no destino

Rule: BR-RPC
Decision: approved

A plataforma SHALL substituir RPCs por operações tipadas, com SQL parametrizado no serviço quando aplicável, sem expor uma RPC genérica nem conceder acesso SQL arbitrário.

Base: plano aceito por Marcelo, F2.09. A aprovação do contrato não concede execução externa.

#### Scenario: Uma alteração aprovada gera atividade na mesma transação

Scenario ID: AC-RPC-1

- **WHEN** uma alteração aprovada gera atividade na mesma transação
- **THEN** confirmar fato, atividade ou obrigação e recibo correlacionado no mesmo commit quando a mutação os exige. Perda da resposta é reconciliada pelo recibo na mesma autoridade sem repetir efeito; entrega externa fica fora da transação.

#### Scenario: A versão esperada diverge

Scenario ID: AC-RPC-2

- **WHEN** a versão esperada diverge
- **THEN** rejeitar sem alterar cadastro ou gravar sucesso falso; uma falha intermediária também não deixa fato, atividade ou recibo parcial.

### Requirement: Paridade progressiva por consumidor

Rule: BR-MODULOS
Decision: approved

A plataforma SHALL qualificar por consumidor as rotas, UI, tarefas, tipagem e distribuição do dashboard e da Jornada. Preservar os contratos observáveis com resultados sintéticos esperados e operações tipadas sobre a única autoridade PGlite acessada por socket privado. O DEV inicia sem dados de negócio, sem importar contas nem depender de origem viva ou corte.

Base: plano aceito por Marcelo, F2.10. A aprovação do contrato não concede execução externa.

#### Scenario: Dois leitores aplicam o mesmo recorte sintético

Scenario ID: AC-MODULOS-1

- **WHEN** dois leitores aplicam o mesmo recorte sintético
- **THEN** comparar chaves, estados, totais e permissões no PGlite contra o esperado e apontar diferenças.
- **AND** na entrada normal, verificar acesso com sessão válida e preservar a recusa com sessão ausente ou revogada, MFA insuficiente onde exigido e acesso administrativo indevido, mantendo a decisão autoritativa dos guards.
- **AND** para o aceite integrado completo, [F2.14](../../plan.md#task-214-entrada-normal-da-administração-da-plataforma) qualifica a entrada normal de `/admin` como consumidor próprio. A prova positiva usa sessão verificada, fonte autorizada do vínculo sintético vigente de plataforma, escopo de leitura e MFA quando exigido. Percorre o redirecionamento para o dashboard e observa as cargas reais de leitura e o feed, com evidência por seção protegida existente. No contraste, papel `admin` só do tenant ou vínculo de plataforma revogado não entrega dados ou eventos administrativos; distinguir vazio autorizado, recusa e indisponibilidade. O aceite não inclui mutações administrativas nem condiciona a primeira entrada ou as provas das seções do tenant.
- **AND** quando o contrato exigir escopo específico, um vínculo vigente fora dele preserva a recusa. O redirecionamento para `/admin/forbidden` deve chegar à renderização localizada sem dados protegidos nem Supabase. Os GETs autorizados de lista e detalhe da Inbox administrativa preservam sua auditoria obrigatória de leitura, com releitura nativa minimizada e correlacionada antes do recibo completo; recusa não registra sucesso de leitura. Essa trilha não autoriza mutações administrativas.
- **AND** no caminho público exato preexistente `/admin/forbidden`, o acesso direto sem sessão renderiza a recusa em `pt-BR`, sem redirecionar ao login, sem dados protegidos nem Supabase. Preservar a preferência de idioma suportada quando disponível e o fallback `pt-BR` para preferência ausente ou inválida, inclusive na recusa por redirecionamento. A exceção não se amplia: `/admin` e os demais destinos protegidos mantêm seus guards.

#### Scenario: Um processo secundário ainda depende de Supabase

Scenario ID: AC-MODULOS-2

- **WHEN** um processo secundário ainda usa cliente, serviço ou configuração obrigatória de Supabase
- **THEN** manter a dependência explícita e recusar o aceite da fatia.
- **AND** aplicar o mesmo veto se o consumidor alcançável for o proxy ou outra entrada do dashboard, mesmo com build verde.

#### Scenario: FP v1 mantém o relatório minimizado em suas entradas efetivas

Scenario ID: AC-MODULOS-FP1-LEITURA

- **WHEN** os consumidores SSR, REST e MCP autorizados consultam a mesma janela sintética por suas entradas normais
- **THEN** preservar a regra própria de cada principal, o snapshot efetivo por evento, totais de todo o período e truncamento apenas da lista. Quando houver writer v1 no destino, comprovar que revisão e replay seguem o contrato v1, sem nova visita por reenvio.

#### Scenario: FP v1 não depende do writer histórico para parecer equivalente

Scenario ID: AC-MODULOS-FP1-LIMITE

- **WHEN** muda o escopo autorizado, a projeção inclui campo restrito ou um escritor v1 ainda exigido pelo recorte escreve fora da autoridade do destino
- **THEN** recusar o acesso ou reprovar a fatia, conforme o caso. Declarar a disposição do writer histórico, sem executar importador para popular DEV nem usar dados FP360 como substituto dos totais v1.

#### Scenario: FP360 separa recibo, evento e chegada demonstrada

Scenario ID: AC-MODULOS-FP360-ENTRADA

- **WHEN** ingressa um evento sintético autorizado do provedor com duas ocorrências distintas do CP, ambas com evidência explícita de chegada e associadas ao mesmo request
- **THEN** confirmar recibo e artefato criptografado antes da extração; no readback do ingresso e nos consumidores SSR/REST/MCP, comprovar um evento no grão de evento e duas chegadas no grão de chegada. Preservar relógio, filtros, estados de disponibilidade, totais, `offset/next_offset` e proveniência de cada projeção. Chegada à página do formulário não equivale a submissão.

#### Scenario: Falha ou replay FP360 mantém o recibo sem inventar chegada

Scenario ID: AC-MODULOS-FP360-REPLAY

- **WHEN** se repete uma das duas ocorrências do CP do caso anterior, chega um evento sem evidência explícita de chegada ou a extração falha
- **THEN** comprovar separadamente que o replay da mesma ocorrência e o evento sem evidência não acrescentam chegadas: o total permanece dois nos consumidores efetivos. Em caso de falha, preservar o recibo durável para conciliação e a proveniência de reprocessamento; não expor corpo, chave ou PII restrita em leitura pública, MCP, UI ou log.

#### Scenario: Catálogo e run usam a versão e o conjunto factual esperados

Scenario ID: AC-MODULOS-RUN-RECORTE

- **WHEN** a configuração sintética é cadastrada pela via autorizada, descoberta pelo ator do tenant dono e usada no run
- **THEN** reler versão/páginas/labels e comparar pelo consumidor o resultado, recorte, conjunto factual, cobertura e denominadores com a expectativa independente. `execute` confirma o run persistido, e o preview `pages_to_form` usa o mesmo contrato e continua candidato.

#### Scenario: Catálogo ausente ou autoridade alterada não fabrica configuração nem run

Scenario ID: AC-MODULOS-RUN-RECUSA

- **WHEN** falta cadastro, muda a autoridade, a versão diverge ou o commit do run falha
- **THEN** distinguir vazio de negação e indisponibilidade, sem cadastro implícito, vazamento ou sucesso de run. A lista de configurações usa sua própria ordem e `after/next_after`; descoberta não concede permissão de execução.

#### Scenario: Evidências paginadas mantêm seleção, total e fatos do run

Scenario ID: AC-MODULOS-EVIDENCIA-PAGINA

- **WHEN** a seleção autorizada de um run retido atravessa páginas com empate de ordenação e abre fatos de um episódio
- **THEN** preservar ordenação com desempate, `matched_total`, referências e fatos do mesmo run, sem duplicação, e confirmar a continuação dentro da unidade transacional do serviço.

#### Scenario: Alterar vínculos do cursor ou perder vigência veda continuação

Scenario ID: AC-MODULOS-EVIDENCIA-VINCULO

- **WHEN** organização, run, conjunto factual, digests, visão, seleção, episódio, ordem ou limite não correspondem, ou a autoridade/run/cursor perde vigência antes da resposta
- **THEN** recusar a continuação sem divulgar fatos ou emitir novo cursor. O cursor não concede acesso; a lista do catálogo e o offset do Explorer não servem como cursor de evidência.

#### Scenario: Conversa recupera o turno e citações sem nova chamada

Scenario ID: AC-MODULOS-CONVERSA-RECUPERA

- **WHEN** a sessão autorizada recupera um turno sintético emitido e confirmado sobre run elegível, inclusive após reabrir o diretório
- **THEN** reler mesma revisão, run e citações sem nova emissão, chamada de modelo ou efeito comercial. Emissão e append são escritas técnicas; chamada de modelo fica fora da transação.

#### Scenario: Turno incerto ou fora de autoridade não autoriza reemissão

Scenario ID: AC-MODULOS-CONVERSA-RECUSA

- **WHEN** muda a autoridade, vencem as referências, diverge o conteúdo ou a emissão fica incerta
- **THEN** negar o resultado não divulgável ou manter a tentativa pendente para readback na mesma autoridade; não repetir chamada nem criar novo turno para recuperar o anterior.

#### Scenario: Visão humana conserva owner, revisão e readback

Scenario ID: AC-MODULOS-VISAO-HUMANA

- **WHEN** a operação humana sintética autorizada é emitida, confirmada e relida pelo HTTP e pelo workspace
- **THEN** confirmar apenas a definição, owner, revisão e recorte autorizados, sem ação do modelo. Revisão divergente, acesso cross-tenant ou concessão revogada não confirmam o efeito nem reusam resultado negado.

#### Scenario: M3 distingue proposta, efeito governado e recuperação

Scenario ID: AC-MODULOS-M3-AUTORIDADE

- **WHEN** um ensaio isolado de M3 compara proposta, comando com autorização sintética explícita e recuperação após perda de retorno
- **THEN** proposta não altera estado; o comando autorizado confirma revisão, atividade e recibo correlacionados, e readback relê o efeito sem reaplicar. Manifesto nulo, grant revogado, conflito de versão/slot/conteúdo ou outro tenant não produzem efeito; fonte sintética de contrato não comprova emissor canônico nem libera J044.

### Requirement: Distribuição sem dependência viva do Supabase

Rule: BR-INDEPENDENCIA
Decision: approved

A plataforma SHALL qualificar o pacote DEV, incluindo `GET /api/v1/health`, sem cliente em execução, segredo, imagem, health ou serviço obrigatório de Supabase. O inventário e o SQL herdado são referências; esta independência não implica desligar recurso externo ou importar registros.

Base: plano aceito por Marcelo, F2.11. A aprovação do contrato não concede execução externa.

#### Scenario: A instalação limpa isolada usa apenas serviços do destino

Scenario ID: AC-INDEPENDENCIA-1

- **WHEN** a instalação limpa isolada usa apenas serviços do destino
- **THEN** provar autenticação, arquivos, telas, fila e atualização com PGlite sem exigir Supabase nem servidor PostgreSQL separado.
- **AND** distinguir disponibilidade e indisponibilidade do serviço de dados da composição efetiva pelo health normal, sem chamadas a Supabase; detalhes verbosos exigem credencial interna válida. Sem ela, manter o diagnóstico público sanitizado.

#### Scenario: Um script continua exigindo URL legada ou retorna sucesso sem aplicar a migração

Scenario ID: AC-INDEPENDENCIA-2

- **WHEN** um script continua exigindo URL legada ou retorna sucesso sem aplicar a migração, ou o health ou outro consumidor alcançável ainda exige Supabase
- **THEN** reprovar a distribuição mesmo com build verde.
