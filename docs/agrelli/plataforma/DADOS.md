# Modelo lógico — identidade, temporalidade e propriedade

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

Os nomes de destino são conceitos, não uma lista compulsória de novas tabelas. Aplicar DIRC: integrar por chave, referenciar ou calcular antes de duplicar. Todo vínculo exige a mesma organização nas duas pontas; usar chaves compostas e checagem no serviço, inclusive tarefas em segundo plano.

| Grão e chave lógica dentro da organização | Autoridade e cardinalidade | Integridade e ciclo de vida |
|---|---|---|
| Registro de origem: namespace, tipo, ID opaco e revisão | Provedor declara o evento; CRM conserva linhagem | Mesma revisão com hash diferente gera conflito; HMAC não é corpo recuperável. |
| Visitante técnico e ocorrência | Fingerprint e eventos do CP; N observações por visitante | Replay não cria chegada nem identifica pessoa. No v1, reenvio enriquece o fato por request; no 360, chegada exige evidência do CP independente do evento do provider. |
| Decisão de identidade | CRM, evidências e responsável com vigência | Permitir revisão e separação sem apagar o vínculo histórico; identidade incerta fica pendente. |
| Pessoa e endereços de canal | Contato canônico; N identidades externas | Escopo por provedor, conta, canal e ID. Nome, telefone reutilizado ou e-mail compartilhado não autorizam fusão cega. |
| Aplicação: formulário, token protegido de resposta | Cada submissão válida é um fato; N por pessoa | Versão de perguntas e proveniência. Pontuação é avaliação separada. |
| Qualificação | Aplicação ou oportunidade + regra + instante | DQ/Lead/MQL/MQLS, temperatura, rota e validação SQL distintos. Preservar histórico e decisão humana. |
| Oportunidade e atividade | Comercial; N por contato | Funil, etapa e posição independem da conversa; não promover toda DM. |
| Conversa e thread externa | CRM para continuidade, provedor para endereço | Relações versionadas N externas por conversa. Apenas rota autorizada vigente permite saída. |
| Mensagem e observações externas | Uma mensagem lógica pode aparecer em dois provedores | Guardar origem, autor, direção, audiência e vínculo. Correlação cruzada só por evidência forte, nunca por texto semelhante. |
| Atendimento e demanda | N:N por vínculo com conversa | Um dono corrente por demanda, transição auditada, próximo passo, prazo quando acordado e desfecho. Suporte não exige lead. |
| Nota, colaboração e rascunho | Autor humano ou serviço identificado | Privado por padrão. Rascunho para cliente é objeto distinto, com revisão, aprovador e validade. |
| Execução e sessão | CRM correlaciona missão e versão; runtime possui a sessão | Identidade da sessão inclui escopo, audiência e finalidade. Não importar histórico bruto do agente. |
| Evento, obrigação e tentativa | CRM para intenção e recibo local; provedor para confirmação remota | Uma chave por intenção; várias tentativas, nunca várias autorizações implícitas. |
| Agenda e reunião | Vínculo com calendário, evento e versão | Não misturar pedido, reserva, presença, no-show e cancelamento. |
| Contrato, parcela, pagamento e reversão | Operação comercial e provedor financeiro, por moeda | Inteiro em unidade mínima e moeda. Restituição referencia recebimento. Não somar moedas ou tratar contrato como caixa. |
| Matrícula, produto e módulo | Curseduca para vínculo educacional | Pagamento não é prova de acesso. Escopo do aluno verificado por operação. |
| Imóvel, interessado e papel | Operação imobiliária Agrelli | Separar imóvel de pessoa e endereço postal. Unidade e identificador de parcela participam da conciliação. |
| Conhecimento e documento | Fonte curada + versão, classificação e ACL | Mídia em storage privado; índice e vetor são derivados revogáveis, não prova de autorização. |

## Três relógios e duas revisões

Conservar `occurred_at` da origem, `received_at` da entrada e `recorded_at` da gravação em UTC. Para importação, marcar lote, instante e qualidade do relógio; falta de instante não vira fato presente. Usar `effective_at` quando uma decisão puder vigorar antes de ser conhecida. Uma revisão do provedor corrige a origem; a revisão do atendimento protege efeitos pendentes. Não reordenar decisões por horário do dispositivo nem reabrir demanda por atraso de um webhook.

A troca de demanda ou reabertura avança a fronteira; abrir a primeira, no mesmo episódio, não invalida por si a revisão inicial (`lib/atendimento/fronteira.ts`). Um novo inbound pode invalidar o texto aprovado mesmo sem troca de demanda. Preservar as duas verificações.

## Mudanças de grão que exigem ensaio

`conversations.channel` está restrito a WhatsApp, e a unicidade individual por contato/sessão não representa threads externas sucessivas. `messages` usa `(organization_id, external_id)`. Introduzir mapeamento externo por conexão antes de relaxar unicidade antiga; backfill com relatório de colisões, sem reatribuir silenciosamente. Conversa pré-cadastro requer interlocutor de canal sem promoção comercial; validar ponte com as FKs `contact_id` obrigatórias. Não criar um contato fictício comum.

**F4.01 · vocabulário de destino.** A [migração explícita v3](../../../lib/persistence/channel-migration.ts), sucessora da reserva v2, cria [`agrelli_persistence.channel_observations`](../../../lib/persistence/migrations/channels.sql). O grão é a observação de uma conversa externa dentro de organização, intermediário e conta; o canal é um campo separado e obrigatório, sem valor padrão. O recorte reconhece `instagram` e `whatsapp`; canal ausente ou não reconhecido é classificado explicitamente como `unknown`, sem persistir o valor bruto nesse campo. A mesma conta de um intermediário pode registrar canais diferentes em conversas distintas. Identificadores externos coincidentes em outras contas ou organizações não identificam a mesma observação.

Na [projeção de destino](../../../lib/channels/capabilities.ts), o rótulo vem só do canal — `Instagram`, `WhatsApp` ou `Canal desconhecido` — e o intermediário tem rótulo separado. A projeção não usa telefone nem devolve identificadores externos, rota ou capacidades de envio. O [ensaio local](../../../tests/unit/agrelli/canais.test.ts) consome essa projeção pela porta de dados após reabrir o PGlite sintético; a autorização de conta e a consulta escopada nesse ensaio pertencem à fixture. A v3 não importa a origem, não altera a Inbox ou a API legada e não estabelece o vínculo de rota efetiva de [F4.02](../../../openspec/changes/consolidar-plataforma-agrelli/specs/atendimento-omnichannel/spec.md#requirement-vínculo-de-rota-efetiva).

## Exposição e retenção

Separar evidência original privada autorizada, projeção operacional e agregados. Retenção integral Fingerprint segue o [contrato FP360](../fingerprint-context-contract.md), não autoriza guardar o corpo de qualquer outra fonte. Segredos ficam fora de registros e evidências. Retificação ou anonimização autorizada deve alcançar derivados, busca, índices, mídia, resumos e reprocessamento; manter prova mínima permitida e impedir ressurgimento por replay. Bloqueios legais e prazos exigem decisão competente. [Permissões](PERMISSOES.md).
