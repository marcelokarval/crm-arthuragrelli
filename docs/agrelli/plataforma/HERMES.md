# Contrato de agentes — Plataforma Agrelli e Hermes

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## Responsabilidades e identidade

O CRM verifica o solicitante e resolve contato, missão, recurso, elegibilidade, posse, audiência e efeitos admitidos. Guarda vínculo opaco de sessão, escopo, histórico de negócio, digest e recibos, e revalida acesso no uso e no retorno. Cada turno tem um único executor selecionado pela organização, agente, canal, domínio e finalidade. O executor mantém a própria sessão e recebe somente o contexto concedido. Não acessar diretamente o armazenamento de sessões, recriar continuidade por chamadas isoladas ou entregar credenciais do CRM ao especialista.

**Atendimento de Yasmim:** CRM → OpenChamber/OpenCode direto na sessão persistente do caso → resultado correlacionado de volta ao CRM, sem Hermes, OpenBot ou fallback. O [piloto privado](YASMIM.md#fluxo-completo-do-copiloto) termina no CRM, com zero envios; a rota fica suspensa até qualificar isolamento, admissão durável consultável e recuperação no mesmo turno pela interface suportada. Menção comum, outra finalidade ou chat administrativo não redirecionam para a sessão de atendimento. As demais rotas mantêm o executor previsto.

A [administração de Yasmim](YASMIM.md#administração-da-única-yasmim-operacional) vincula no CRM um perfil previamente provisionado pelo dono do executor e exige readback da versão efetiva. Cadastro e publicação de configuração não atestam admissão ou resultado de turno, não transferem a posse da sessão ao CRM e não autorizam trabalho de entrega no piloto.

**Onde a rota é Hermes:** adapter de plataforma Agrelli no gateway nativo → Thor/default, que governa entrada, perfil e ferramentas → sessão persistente no perfil autorizado. O adapter devolve o resultado final ao CRM. Hermes mantém SessionDB/SessionStore; não ler ou gravar `state.db` diretamente. Consultas dessa rota passam pelo cliente mínimo, wrapper seguro e `connector_call` permitido por perfil até a API de capacidades do CRM. A rota direta usa os serviços de domínio permitidos do CRM sem depender desse caminho. MCP e interface reutilizam os mesmos serviços e limites. Não oferecer o plugin Python DataCrazy como caminho paralelo de execução. Extensão no runtime Hermes exige mandato próprio. Em rota com saída autorizada, a entrega ao provedor externo pertence somente ao executor TypeScript da rota, após revalidação do CRM.

## Protocolo lógico proposto

| Etapa | Campos obrigatórios ou condição | Resultado |
|---|---|---|
| Solicitar | Versão, `request_id`, origem e `source_message_id`, escopo, audiência, finalidade, `session_key`, vínculo de executor, revisão, correlação e expiração; perfil autorizado nas rotas Hermes | Persistir obrigação e responsável antes de despachar, sem depender de nova chamada ao modelo. O cliente não escolhe privilégios. |
| Admitir | Identidade de serviço verificada, executor selecionado, motivo, contexto autorizado e geração. Apenas em Hermes: `governed_by=thor/default` e `handled_by` identificado pela rota | Recibo durável consultável. Mostrar pedido aceito e manter a espera rastreável. Repetição equivalente recupera o mesmo turno; chave igual com conteúdo diferente é conflito. |
| Executar | Versão do agente, envelope mínimo, ferramentas por interseção e orçamento | Resultado tipado: resposta candidata, ajuda interna, proposta de operação, pedido de esclarecimento ou escalada. |
| Concluir | ID do turno, geração e decisão correlacionados, versão de política e referências permitidas | Gravar resultado antes de liberar obrigação. Recibo de admissão não é resposta; resposta não é envio. |
| Recuperar | Consulta ao mesmo executor pela correlação, chave e geração originais após interrupção | Recuperar execução terminal, aguardar execução ativa ou manter obrigação incerta visível com responsável e reconciliação pendente. Sem retransmissão, outro turno, sessão ou motor. Retorno antigo fica na geração de origem, sem substituir a vigente, transferir aprovação ou disparar entrega. |

Identidade de sessão inclui organização, conta, canal, interlocutor vinculado, conversa, episódio, audiência e finalidade; na equipe, também o operador autorizado. Threads remotas substituídas só apontam à mesma continuidade por vínculo verificado. A identidade profissional de Yasmim em Atendimento é permanente; público e administração não herdam a sessão privada do caso. Negar leitura ou retomada cruzada ou revogada sem revelar a existência do recurso. Mudança de provedor não transfere privilégios. Preservar o ID original e a geração mesmo após revogação para auditar, sem reutilizar o acesso.

## Integração com o motor atual

`lib/agent-engine/edge/crm/drain.ts:163–171` e seu teste mostram que `external` pode concluir o evento sem enfileirar job local. Isso não comprova admissão em Hermes nem na rota direta. Persistir a obrigação antes de concluir a transferência; manter separados pedido, admissão, resultado, aprovação e entrega por chave e geração. Sem recibo de admissão, preservar o trabalho rastreável, reconciliar pelo mesmo executor e manter a responsabilidade humana, sem acionar outro motor. Progresso, ID de sessão ou resultado de ferramenta não substituem recibo; nenhum delta de modelo, log, erro de SDK ou progresso de ferramenta cruza o limite público. [Política da agente](YASMIM.md) · [Permissões](PERMISSOES.md) · [Runbook de resposta ausente](RUNBOOKS.md#r6--agente-não-respondeu).
