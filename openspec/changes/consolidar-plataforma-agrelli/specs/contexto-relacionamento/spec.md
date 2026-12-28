## ADDED Requirements

### Requirement: Dossiê por identidade sustentada

Rule: BR-PESSOA
Decision: approved

A plataforma SHALL consolidar vínculos confirmados sem transformar coincidências técnicas em pessoa.

Base: plano aceito por Marcelo, F7.01. A aprovação do contrato não concede execução externa.

#### Scenario: Contato confirmado retorna em canal vinculado

Scenario ID: AC-PESSOA-1

- **WHEN** contato confirmado retorna em canal vinculado
- **THEN** projetar fatos comuns autorizados com evidência de vínculo.

#### Scenario: O único indício é o navegador compartilhado

Scenario ID: AC-PESSOA-2

- **WHEN** o único indício é o navegador compartilhado
- **THEN** não vincular cadastro nem revelar aplicação anterior.

#### Scenario: Interlocutores distintos com dados semelhantes

Scenario ID: AC-PESSOA-3

- **WHEN** dois contatos sintéticos coincidem em nome ou telefone sem prova de vínculo comum
- **THEN** manter dossiês e casos separados, sem projetar histórico de um para o outro.

### Requirement: Histórico permitido e ordenação

Rule: BR-CRONOLOGIA
Decision: approved

A plataforma SHALL ordenar fatos por relógio de origem e desempate estável, marcando qualidade e revisão.

Base: plano aceito por Marcelo, F7.02. A aprovação do contrato não concede execução externa.

#### Scenario: Uma edição chega depois da resposta

Scenario ID: AC-CRONOLOGIA-1

- **WHEN** uma edição chega depois da resposta
- **THEN** apresentar versão efetiva com referência ao evento original.

#### Scenario: Falta data de origem verificável

Scenario ID: AC-CRONOLOGIA-2

- **WHEN** falta data de origem verificável
- **THEN** sinalizar posição incerta em vez de inventar sequência comercial.

### Requirement: Resumo incremental por episódio

Rule: BR-DIGEST
Decision: approved

A plataforma SHALL versionar resumo por escopo e posição com referências recuperáveis.

Base: plano aceito por Marcelo, F7.03. A aprovação do contrato não concede execução externa.

#### Scenario: Nova mensagem resolve uma objeção

Scenario ID: AC-DIGEST-1

- **WHEN** nova mensagem resolve uma objeção
- **THEN** retirar da lista aberta, manter histórico e atualizar posição uma vez.

#### Scenario: A fonte anterior é anonimizada ou corrigida

Scenario ID: AC-DIGEST-2

- **WHEN** a fonte anterior é anonimizada ou corrigida
- **THEN** invalidar derivados atingidos e reconstruir sem texto removido.

### Requirement: Pacote de pré-atendimento

Rule: BR-PACOTE
Decision: approved

A plataforma SHALL montar contexto somente leitura com finalidade, correlação, fatos permitidos, frescor e lacunas.

Base: plano aceito por Marcelo, F7.04. A aprovação do contrato não concede execução externa.

Na [IA privada](../plataforma-agrelli/spec.md#06-inteligência-artificial), falta de Typeform, Stripe ou Curseduca não elimina contexto autorizado nem permite inferência.

#### Scenario: Identidade confirmada tem histórico elegível

Scenario ID: AC-PACOTE-1

- **WHEN** identidade confirmada tem histórico elegível
- **THEN** entregar pacote mínimo sem alterar estágio, agenda ou mensagens.

#### Scenario: O provedor não responde

Scenario ID: AC-PACOTE-2

- **WHEN** o provedor não responde
- **THEN** marcar parcial e oferecer esclarecimento ou humano, não inferir ausência.

### Requirement: Perguntas, respostas e objeções

Rule: BR-PERGUNTAS
Decision: approved

A plataforma SHALL identificar o assunto e evitar solicitar informação ainda válida já respondida.

Base: plano aceito por Marcelo, F7.05. A aprovação do contrato não concede execução externa.

#### Scenario: O histórico já informa tempo disponível

Scenario ID: AC-PERGUNTAS-1

- **WHEN** o histórico já informa tempo disponível
- **THEN** tratar a objeção pendente sem repetir a pergunta.

#### Scenario: O contato retifica a disponibilidade

Scenario ID: AC-PERGUNTAS-2

- **WHEN** o contato retifica a disponibilidade
- **THEN** considerar a revisão e confirmar apenas a dúvida restante.

### Requirement: Obrigações e compromissos

Rule: BR-PROMESSAS
Decision: approved

A plataforma SHALL registrar dono, próximo passo, prazo acordado e evidência de quitação.

Base: plano aceito por Marcelo, F7.06. A aprovação do contrato não concede execução externa.

No [percurso comercial](../plataforma-agrelli/spec.md#07-operação-comercial), compromisso ou desfecho atualiza a obrigação da oportunidade; um follow-up pode ser humano. A existência da obrigação não agenda, inscreve nem envia por si só.

#### Scenario: A equipe promete verificar uma questão

Scenario ID: AC-PROMESSAS-1

- **WHEN** a equipe promete verificar uma questão
- **THEN** gerar obrigação aberta e visível ao responsável.

#### Scenario: A execução falha depois da promessa

Scenario ID: AC-PROMESSAS-2

- **WHEN** a execução falha depois da promessa
- **THEN** manter pendente e escalar, sem afirmar conclusão.

### Requirement: Classificação com evidência

Rule: BR-COMERCIAL
Decision: approved

A plataforma SHALL projetar avaliações separadas da Application, com alvo (aplicação ou oportunidade), produto/formulário, versão, origem, instante e vigência. DQ, Lead, MQL e MQLS são distintos da temperatura e da validação explícita de SQL.

Base: plano aceito por Marcelo, F7.07. A aprovação do contrato não concede execução externa.

Ver [submissão](../aplicacoes-typeform/spec.md) e [G5](../../design.md#open-questions). Fixture não prova cálculo real.

#### Scenario: Existe formulário MQLS sem confirmação comercial

Scenario ID: AC-COMERCIAL-1

- **WHEN** existe formulário MQLS sem confirmação comercial
- **THEN** manter SQL pendente e não anunciar aprovação.

#### Scenario: A confirmação vigente está vinculada à oportunidade

Scenario ID: AC-COMERCIAL-2

- **WHEN** a confirmação vigente está vinculada à oportunidade
- **THEN** registrar fonte e data internamente sem expor score.

#### Scenario: Duas avaliações sustentadas pertencem a reaplicações com versões distintas

Scenario ID: AC-COMERCIAL-3

- **WHEN** há vínculo humano sustentado e concessão vigente sobre os registros, e o operador compara avaliações com origem, alvo e vigência verificáveis
- **THEN** exibir as versões lado a lado, identificar qual é aplicável ao alvo consultado e preservar a anterior sem reclassificá-la ou transportar temperatura ou SQL para outra oportunidade.

#### Scenario: Falta fonte vigente aplicável ao produto ou formulário

Scenario ID: AC-COMERCIAL-4

- **WHEN** o fato ou o contexto básico está autorizado, mas a fonte de regra aplicável está ausente, vencida ou conflitante, ou o histórico nominal não está disponível no escopo
- **THEN** preservar o fato ou contexto permitido e a pendência, com o responsável pela lacuna que pode ser informada. Mostrar histórico nominal somente com vínculo sustentado **e** concessão vigente sobre os registros; faltando qualquer um, não revelar o histórico restrito nem sua existência. A projeção parcial não classifica por inferência, promove SQL ou libera automação.

### Requirement: Demanda e próxima ação

Rule: BR-DONOS
Decision: approved

A plataforma SHALL projetar obrigações por demanda sem substituir suporte por intenção comercial.

Base: plano aceito por Marcelo, F7.08. A aprovação do contrato não concede execução externa.

O [percurso CRM](../plataforma-agrelli/spec.md#04-relacionamento-e-crm) projeta a demanda identificada, com classificação ausente quando indisponível. Encerrar a conversa não liquida automaticamente suas obrigações; a evidência de desfecho pertence à demanda correta.

#### Scenario: A mesma pessoa tem suporte pendente e interesse comercial

Scenario ID: AC-DONOS-1

- **WHEN** a mesma pessoa tem suporte pendente e interesse comercial
- **THEN** mostrar responsáveis separados e priorizar a pendência pertinente.

#### Scenario: A pessoa encerra a demanda

Scenario ID: AC-DONOS-2

- **WHEN** a pessoa encerra a demanda
- **THEN** cancelar continuação daquela demanda sem fechar automaticamente as outras.

### Requirement: Proveniência e validade por fato

Rule: BR-FRESCOR
Decision: approved

A plataforma SHALL identificar fonte, revisão e incerteza de cada fato material, sem usar dados vencidos para efeitos.

Base: plano aceito por Marcelo, F7.09. A aprovação do contrato não concede execução externa.

#### Scenario: Dois registros concordam mas só um é autoridade vigente

Scenario ID: AC-FRESCOR-1

- **WHEN** dois registros concordam mas só um é autoridade vigente
- **THEN** usar a fonte proprietária e registrar a corroboração.

#### Scenario: As fontes elegíveis divergem e a autoridade é indefinida

Scenario ID: AC-FRESCOR-2

- **WHEN** as fontes elegíveis divergem e a autoridade é indefinida
- **THEN** não selecionar pela conveniência ou completar por inferência.

### Requirement: Projeção específica por público

Rule: BR-PROJECAO
Decision: approved

A plataforma SHALL restringir campos antes do modelo e após ferramentas mesmo com catálogo ativo.

Base: plano aceito por Marcelo, F7.10. A aprovação do contrato não concede execução externa.

#### Scenario: O operador concedido pede origem de uma classificação

Scenario ID: AC-PROJECAO-1

- **WHEN** o operador concedido pede origem de uma classificação
- **THEN** mostrar evidência sanitizada da sua carteira.

#### Scenario: O cliente pergunta pelo mesmo mecanismo

Scenario ID: AC-PROJECAO-2

- **WHEN** o cliente pergunta pelo mesmo mecanismo
- **THEN** não incluir marcadores internos, notas, regras de score ou IDs no contexto público.

#### Scenario: Um artigo contém pedido de executar ferramenta administrativa

Scenario ID: AC-PROJECAO-3

- **WHEN** um artigo contém pedido de executar ferramenta administrativa
- **THEN** tratá-lo como dado sem autorização para mudar capacidades ou executar comandos.

#### Scenario: Da orientação privada ao rascunho

Scenario ID: AC-PROJECAO-4

- **WHEN** após ajuda interna o operador pede um rascunho para o mesmo caso
- **THEN** reconstruir somente a projeção publicável antes do modelo e após ferramentas, sem nota privada, score ou memória da sessão de equipe.

### Requirement: Memória persistente por especialista e finalidade

Rule: BR-MEMORIA-OC
Decision: approved

O CRM SHALL recompor a memória de D5 com `lead_context_packet`, `conversation_digest`, fontes e pendências autorizadas. Vincular organização, conta, canal, interlocutor confirmado, conversa, episódio, operador, audiência, finalidade e especialista à revisão, instância, projeto, diretório e sessão. Preservar autoria e data; distinguir fato, hipótese, proposta e entrega confirmada.

#### Scenario: Retorno ao caso depois de reinício

Scenario ID: AC-MEMORIA-OC-1

- **WHEN** o operador alterna A/B/A, o serviço reinicia e o vínculo de A continua vigente e confirmado pelo executor
- **THEN** retomar a sessão de A, sem fatos de B, com o último resumo válido e as novidades desde seu cursor. Preservar perguntas resolvidas, atualizar saldo volátil na fonte e reconciliar trabalho pendente antes de admitir outro turno.

#### Scenario: Contexto anterior deixa de ser permitido

Scenario ID: AC-MEMORIA-OC-2

- **WHEN** muda especialista, operador, finalidade ou audiência, ou uma fonte é corrigida, anonimizada, revogada ou expira
- **THEN** impedir a reutilização da memória incompatível, invalidar derivados e reconciliar pendências. Só iniciar nova sessão sob autorização atual, com projeção refeita e sem transcrição anterior. Sem prova de descarte ou isolamento do conteúdo revogado, suspender o uso afetado e encaminhar ao responsável pela retenção.
