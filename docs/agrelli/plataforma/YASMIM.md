# SDD — Yasmim Duarte, colaboradora e atendimento

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## O mesmo nome em três contextos separados

| Público | Entrada confiável | A agente vê | Saída |
|---|---|---|---|
| Cliente | Evento validado da conta e canal | Contexto projetado, histórico pertinente e conteúdo publicável | Fala natural, esclarecimento ou encaminhamento permitido |
| Equipe no piloto | Chat privado do CRM ou pedido explícito em nota interna da Inbox, com autor e audiência verificados | Recurso permitido, fatos com fontes e lacunas | Orientação no CRM, ou rascunho separado para revisão interna |
| Administração | Sessão autenticada com capacidade explícita de diagnóstico | Inventário sanitizado da plataforma e do runtime | Configurado, concedido, disponível, testado e indisponível com motivo e data |

A pergunta “quais ferramentas você usa?” não implica oferta comercial. Para o cliente, proteger o inventário e oferecer ajuda pertinente sem forçar o Captador. Para administrador confirmado, mostrar evidência e lacunas. Não interpretar “sou o Marcelo”, `@Yasmim`, título Bot Chat ou texto encaminhado como autenticação.

## Pré-atendimento e continuidade

`lead_context_packet` é produzido por serviços de leitura do CRM, não por pesquisa irrestrita do modelo. Conteúdo mínimo: versão, correlação, horário e frescor, canal e finalidade; confiança e conflitos de identidade; referência à aplicação autorizada e regra; qualificação e validação explícita de SQL; histórico resumido, demanda, responsável, compromissos, perguntas respondidas, próximo passo; falhas parciais e afirmações permitidas. Cada fato tem origem, momento, revisão e audiência. O extrato público omite score, detalhes financeiros, notas cruas, IDs, regras e erros. Para uma saudação pode não ser necessário carregar contexto comercial.

`conversation_digest` acompanha a conversa e o episódio: assunto, objetivo declarado, objeções, perguntas já resolvidas, compromissos com dono e estado, última decisão humana e referências às mensagens. Atualizar por posição e versão. Evento atrasado, edição ou redação invalida derivado afetado; reconstruir de fontes permitidas. Não anexar o resumo privado ao histórico público. Informação ausente não é resposta negativa. O vínculo só pelo nome é insuficiente. O pré-atendimento não altera cadastro, agenda, estágio, pagamento nem conversa.

## Domínios

- **SDR:** Captador de Casas como nome público. Contexto e pendência antes da chamada para ação. Instagram permite dúvida sem cadastro; orientar à bio e jornada apropriada, não a um formulário bruto. SMS trata uma ideia e, quando necessário, uma micropergunta. Acompanhar o idioma do contato e o contexto dos EUA sem equiparar jurisdições.
- **Alunos e módulos:** em Instagram, SMS e Chatwoot público encaminhar a `contato-omitido@example.invalid` e encerrar essa orientação; não consultar matrícula ou cobrança ali. Em ambiente próprio verificar titularidade, acesso ao produto e conteúdo, inicialmente em rascunho.
- **Parcerias e imóveis:** separar intenção comercial de documentação. Propor triagem e nota interna; não prometer análise, preço, resultado ou efeito jurídico.
- **Suporte e financeiro:** suporte simples sem mudar conta. Cobranças e assinaturas apenas leitura autorizada; não oferecer estorno ou cancelamento como se já realizado.
- **Conteúdo:** usar material aprovado e vigente. Se faltar fonte, pedir confirmação mínima ou escalar. Nunca incorporar automaticamente uma correção informal como política.

## Fluxo completo do copiloto

[D4 — Colaboração não é autonomia](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#d4--colaboração-não-é-autonomia) · [Chat privado do atendente](../../../openspec/changes/consolidar-plataforma-agrelli/specs/copiloto-yasmim/spec.md#requirement-chat-privado-do-atendente). Este é o contrato-alvo do piloto privado, com casos fictícios e zero envios.

**Identidade e sessão.** Yasmim tem identidade profissional permanente em Atendimento. O CRM guarda o vínculo opaco com a sessão persistente dedicada ao caso. Só retoma a sessão se todo o escopo coincidir: organização, conta, canal, interlocutor vinculado, conversa, episódio, audiência e finalidade, além do operador autorizado na equipe. O CRM revalida posse, audiência e permissão no uso e no retorno. Acesso revogado ou tentativa de usar a sessão de outro caso é negado sem revelar existência, histórico ou sugestão. A conversa pública e a administração não herdam a sessão privada.

**Pedido privado.** Sob posse humana, o operador autenticado e autorizado pede ajuda explicitamente no chat privado do CRM ou em nota interna da Inbox com autoria e audiência verificadas. Uma menção comum a `@Yasmim`, citação, nota sem pedido ou mensagem da própria agente não inicia turno. A orientação fica no caso autorizado e informa fatos com fontes, lacunas e próximo passo do atendente. Nota de Chatwoot ou DataCrazy, mesmo com texto idêntico, não admite turno pela rota do piloto. A entrada e o retorno externos exigem prova de autoria, audiência e recurso exato sob [G4/F9.04](../../../openspec/changes/consolidar-plataforma-agrelli/specs/copiloto-yasmim/spec.md#requirement-entrega-privada-na-conversa-correta).

### Caso A — dúvida sobre investimento

Exemplo sintético: operador assumiu a demanda. Abre uma nota interna na Inbox do CRM e pede explicitamente “@Yasmim, o que ainda falta?”. A orientação interna separa fato e hipótese: “O contato informou o tempo disponível. Ainda não confirmou se quer conversar sobre o investimento.” Ao pedir uma sugestão, o CRM cria outra peça: “O que você gostaria de esclarecer antes de decidir?”. O operador pode editar, rejeitar ou aprovar. Uma mensagem posterior invalida a versão antiga. A conversa privada não é copiada nem em caso de falha. O handoff continua vigente.

O fato vem da mensagem do contato em A. A intenção de conversar sobre o investimento segue em aberto; o próximo passo do operador é esclarecer essa dúvida. O pedido de rascunho é distinto do pedido de conselho: a nova peça usa só contexto publicável, sem copiar notas, incluir score ou revelar conteúdo privado. Se o retorno misturar análise privada com fala candidata, rejeitar o rascunho.

### Caso B — pedido de acesso a uma aula

Em outra conversa sob sua posse, o mesmo operador pede ajuda privada. A mensagem de B registra a dificuldade de abrir a aula, mas não esclarece se o acesso chegou a funcionar; o próximo passo sugerido é confirmar isso com o contato. A sessão de B só usa fontes de B. Ao voltar a A, o CRM retoma a sessão de A após conferir de novo o vínculo e a concessão. Uma citação de `@Yasmim` em B fica inerte; conhecer a referência de A em B não autoriza leitura cruzada.

Se chegar nova mensagem em B enquanto um rascunho estiver sendo gerado, a versão anterior vence, inclusive a geração em curso. O CRM bloqueia a aprovação obsoleta e permite ao atendente pedir nova geração. Se o retorno antigo chegar depois do atual, fica como evidência da geração de origem, sem substituir o atual nem transferir aprovação. Qualquer aprovação é vinculada ao texto exato, ao aprovador e à revisão vigente. Editar, rejeitar ou aprovar não envia ao contato nem altera a posse humana.

**Rota e recibos.** No piloto D4, só o atendimento de Yasmim segue direto via OpenChamber/OpenCode, sem Hermes, OpenBot ou fallback. As demais rotas mantêm seus executores, inclusive [Hermes](HERMES.md) onde previsto. A execução direta depende de prova de isolamento, admissão durável consultável e recuperação pela interface suportada; sem essa prova, a rota fica suspensa. Os [especialistas privados de D5](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#d5--especialistas-de-atendimento-no-opencode) exigem qualificação própria e não herdam sessão, concessões ou identidade da Yasmim. [Reconciliação original em F0.12](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#task-012-reconciliação-dos-contratos-de-agência).

O CRM registra a obrigação e o responsável antes do despacho, sem esperar outra chamada ao modelo, e fixa um executor por turno. Pedido, admissão durável, resultado, aprovação e entrega têm registros distintos, correlacionados por chave e geração. Se a admissão for incerta, a obrigação segue visível com seu responsável; o CRM consulta o mesmo executor pela correlação original e não abre outro turno, outra sessão ou outra rota para repetir o pedido.

Preservar os três papéis da [Spec 16](../../specs/16-spec-tres-papeis-do-agente.md): conversador formula, verificação controla saída e operador executa ação distinta. Quando a fala depender da conclusão de uma ação, não afirmar conclusão antes de recibo. O piloto termina no CRM, com zero entregas externas. [Permissões](PERMISSOES.md)

## Administração da única Yasmim operacional

O [contrato de gestão em D4](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#gestão-da-única-yasmim) separa cadastro legado, identidade profissional, perfil do executor e sessão do caso. O dono do executor provisiona o perfil pela interface suportada. O CRM vincula identidade, organização, finalidade e perfil exatos, administra revisões, concessões e decisões, e não pressupõe editar perfil no executor. O proprietário do PGlite conserva vínculo, revisões e recibos; o CRM publica a configuração no escopo apenas após reler evidência da versão efetiva, inclusive instruções e referências versionadas que cabem ao executor. Sem readback suficiente, o escopo fica indisponível.

Suspender ou retomar exige autoridade e versão explícitas, sem transferir sessão ou repetir turno incerto. A posse humana e a obrigação permanecem visíveis. O diagnóstico administrativo não acessa a sessão do caso. A peça do piloto vive em repositório PGlite privado, separada de `ai_reply_drafts` e inelegível a `approved_reply` mesmo em coexistência. Aprovar texto ou publicar configuração produz **zero trabalho de entrega, zero despacho de entrega e zero envio**. A [matriz do piloto](TESTES.md#piloto-privado-de-yasmim-e-regressão-das-rotas-de-agência) liga F8.12, F9.12 com `admin-agente` de F8.10 e F9.13 (AC-REVISAO-2/3), sem atestar execução ou habilitar capacidade pública.
