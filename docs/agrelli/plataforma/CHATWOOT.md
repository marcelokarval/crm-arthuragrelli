# Contrato de destino — Chatwoot em TypeScript

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## Escopo e identificação

Vincular instalação, `account_id`, `inbox_id`, ID do contato, `conversation_id`, `message_id` e, quando comprovado, remetente e origem nativa do canal. Um ID numérico não é global. Distinguir usuário, agente automatizado e contato. Mapear o usuário externo ao colaborador interno com vigência, equipe e organização. Atribuição e autoria são fatos diferentes. A inbox não concede acesso irrestrito à organização.

## Ingresso e retorno

O [piloto privado de Yasmim no CRM](YASMIM.md#fluxo-completo-do-copiloto) aceita pedido explícito no chat privado ou em nota interna da Inbox do CRM. Uma nota Chatwoot com o mesmo texto não admite turno nessa rota. Orientação e revisão de rascunho no CRM são colaboração interna, com zero trabalho de entrega, zero despacho de entrega e zero envio. Ingresso de nota ou retorno pelo Chatwoot é capacidade externa separada, condicionada a [G4/F9.04](../../../openspec/changes/consolidar-plataforma-agrelli/specs/copiloto-yasmim/spec.md#requirement-entrega-privada-na-conversa-correta) e à prova de autoria e audiência no recurso exato.

1. Configurar por conta apenas eventos necessários. A [documentação de webhooks](https://developers.chatwoot.com/api-reference/webhooks/add-a-webhook) descreve `X-Chatwoot-Timestamp`, `X-Chatwoot-Signature` e, quando disponível, `X-Chatwoot-Delivery`. Verificar versão implantada, segredo e assinatura sobre timestamp e corpo original; rejeitar replay fora da janela definida. Sem mecanismo comprovado, exigir releitura autenticada e bloquear efeitos sem prova.
2. Registrar recebimento com chave de transporte e correlacionar por mensagem e revisão. Relê-la quando faltar remetente, inbox, direção ou privacidade. Apenas entrada pública de contato habilitado segue ao atendimento. Nota privada do provedor não segue à fala pública e só pode alimentar a colaboração externa quando o gate estiver satisfeito. Eco de bot ou humano reconcilia e não provoca novo turno.
3. O rascunho interno do CRM é distinto da publicação externa. Para eventual publicação de nota no Chatwoot sob G4/F9.04, a [API de mensagens](https://developers.chatwoot.com/api-reference/messages/create-new-message) recebe `message_type` e `private` explícitos em `POST /api/v1/accounts/{account_id}/conversations/{conversation_id}/messages`. `private=true` identifica nota, mas não comprova a audiência: restringir o conteúdo aos leitores efetivamente autorizados na inbox, que pode ser mais ampla que o solicitante. Sem prova, não publicar. Pedido administrativo nunca retorna como nota de equipe.
4. Quando a publicação externa for autorizada, conferir objeto criado e versão da conversa. Aceite da API não prova recebimento pelo cliente. Sem prova da audiência, não publicar no provedor; uma orientação interna continua sujeita a pedido e acesso autorizados no CRM. Mídia exige validação de tipo e acesso ao objeto privado.

## Sincronização e convivência

Preservar as garantias descritas em `~/.hermes/plugins/platforms/chatwoot/README.md`: validar todas as dimensões configuradas, filtrar contato antes da leitura, proibir mistura de inboxes, paginar até término demonstrável e não avançar além de trabalho inconclusivo. Marcar o histórico de cada conversa recém-descoberta separadamente. Uma página repetida ou incompleta não prova ausência de mensagem. Reconciliar mensagens tardias mesmo quando o chamado tiver sido resolvido, sem reabertura automática indevida.

Atribuições humanas recebidas suspendem a fala pública na rota correspondente. Conflito de atribuição entre CRM e Chatwoot interrompe autonomia até confirmação; o agente não libera a si mesmo. Labels e atributos são projeções versionadas, não regra de autorização. A migração DataCrazy → Chatwoot deve provar correspondência por conta e origem, eco, visibilidade, handoff e retorno antes de [mudar o escritor](TRANSICAO.md).
