# Contrato de transição — DataCrazy em TypeScript

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## O que portar e o que não portar

Usar `~/.hermes/plugins/platforms/datacrazy/{adapter.py,staff_lane.py,RUNBOOK.md}`, o cliente em `~/.hermes/apps/integrations/datacrazy-api/` e os testes recuperados do pacote legado como evidência de comportamento, não como dependências de produção. Classificar cada caso original com origem, nova prova, resultado e justificativa de diferença. Preservar integridade dos artefatos; não importar caches, credenciais, sessões, caminhos do antigo runner ou sua autoridade de recibos. Resolver os casos de mudança de conversa e colisão entre contas antes de qualificar o adaptador externo do DataCrazy; essa prova não é pré-requisito do piloto privado do CRM.

## Recursos e fronteiras

Fonte: [OpenAPI DataCrazy 1.0](https://api.datacrazy.io/v1/api/openapi/v1/json). Fixar a revisão inspecionada no ensaio. Um DTO descreve campos possíveis e não certifica o comportamento de uma conta.

| Recurso | Ler e validar | Pode produzir |
|---|---|---|
| Instância, contato, lead e negócio | Conta receptora, plataforma, ID de contato, relação e origem | Candidato a vínculo; zero ou vários resultados não viram pessoa confirmada. |
| Conversa e mensagens | `GET /api/v1/conversations/{id}/messages`; ID, recebimento, edição, exclusão, audiência, anexos | Inbound público somente com ID estável, direção e escopo confirmados. Edição atualiza revisão. |
| Histórico de nota | `GET /api/v1/leads/{leadId}/notes`; `type=NOTE`, ID, `attendant.userId`, `history` | Candidato a pedido externo sob G4/F9.04; verificar conta, lead, autor, concessão, audiência e pedido explícito. |
| Comentário de conversa | `isInternal`, mensagem de origem e prova de autoria específica | Colaboração externa só sob G4/F9.04, com autoria individual comprovada. `attendants`, assinatura ou responsável não bastam. |
| Resposta | `POST /api/v1/conversations/{id}/messages`; `body`, `isInternal`, `repliedMessageId` | Retorno externo só sob G4/F9.04 e após prova do destino, visibilidade e relação. `POST /api/v1/leads/{leadId}/notes` é outro recurso, não fallback. |

## Algoritmo de coleta

Resolver conta e instância pela configuração, restringir por escopo antes de ler dados. Paginar com limite, cursor de origem e desempate estável. Primeira passagem constitui marco histórico, sem turno. Normalizar uma vez, separar público, interno e eco. ID ausente pode ser observação temporal, nunca chave de entrega; isolar registro e não ultrapassar lacuna que esconda evento admitível. Repetição idêntica reutiliza recibo. Conflito na mesma revisão não dispara ação. Confirmar cursor somente no prefixo seguramente recebido; reordenar páginas não transforma histórico em novas mensagens. Modo de leitura não abre sessão, simulação de entrega não publica.

## Exemplo de aceite privado

**Exemplo histórico do adaptador Python, com rascunho:** na conta sintética A, operador U autorizado no lead L escreve `@Yasmim, qual pendência falta?`. Uma solicitação privada pode resultar em rascunho; a mesma string em DM, na conta B ou escrita por outro atendente não aciona o copiloto nesse exemplo. A referência legada não qualifica o adaptador TypeScript nem a rota direta de Yasmim.

No [piloto privado do CRM](YASMIM.md#fluxo-completo-do-copiloto), o pedido explícito vem do chat privado ou de nota interna da Inbox do CRM. Uma nota DataCrazy com o mesmo texto não admite turno nessa rota. A orientação e a revisão do rascunho são internas, com zero trabalho de entrega, zero despacho de entrega e zero envio. A entrada ou o retorno no provedor tem prova e autorização próprias sob [G4/F9.04](../../../openspec/changes/consolidar-plataforma-agrelli/specs/copiloto-yasmim/spec.md#requirement-entrega-privada-na-conversa-correta): autoria, audiência e recurso exato; não escolher a conversa mais recente do lead. Sem prova de publicação na audiência certa, não publicar. A publicação futura preserva a conciliação independente do cursor [conforme contrato](INTEGRACOES.md).

**Saída do legado:** comparar versão, IDs, ordem, agrupamento, latência e erros em fixtures idênticas. Migrar assinantes por rota, suspender o escritor antigo antes de habilitar o novo e conservar histórico. [Runbooks](RUNBOOKS.md).

## F5.01 — Reconciliação da origem DataCrazy (2026-12-13)

[Regra e cenários](../../../openspec/changes/consolidar-plataforma-agrelli/specs/datacrazy-typescript/spec.md) · [Matriz de integração](INTEGRACOES.md). Recorte: comportamento do adaptador local `datacrazy-platform` 0.1.0, não comprovação do canal em produção. A fonte de autoridade para cada comparação está indicada abaixo. Nenhum código do ZIP foi executado ou importado.

### Diferenças que o porte precisa preservar

| Ponto | Pacote recebido | Plugin e SDK examinados | Decisão para o consumidor TypeScript |
|---|---|---|---|
| Simulação (AC-ORIGEM-DC-1) | `adapter.py:1186–1202` aceitava a escolha de simulação por metadados. `tests/test_adapter_contract.py:1017–1027` esperava uma chamada registrada pelo SDK falso com `dry_run=True`. Esse registro não demonstra POST na rede. | `adapter.py:1203–1210` mantém a simulação do perfil mesmo com `dry_run=false` no pedido. Devolve `transport_attempted=False` sem construir o cliente. SDK `:142–162` também interrompe antes do HTTP por padrão. | Preservar **zero chamadas de transporte e zero obrigações de envio**. Alterar o oráculo do teste legado, não restaurar a chamada para satisfazê-lo. Simulação bem-sucedida não é entrega. |
| Envio autorizado | O código antigo aceitava chave avulsa dos metadados como alternativa à do transporte. | `adapter.py:1211–1239` exige autoridade de recibo, contexto vinculado, uma parte, chave do transporte e destino permitido. `connect` impede início gerenciado sem autoridade. | Não usar uma string de idempotência como permissão. Em estado desconhecido, consultar a mesma intenção antes de decidir qualquer reenvio. O cabeçalho local não prova deduplicação no provedor. |
| Ingresso | `_latest_inbound` e seleção de candidatos eram caminhos separados. | `_poll_inbound_snapshot:539–543` classifica uma vez. `_direction:272–289` separa internas e autoria própria antes de `received`. A linha mais recente sem ID pode ser observada, mas não despachada. | Não usar a observação como confirmação de entrega nem atravessar uma lacuna no cursor. Validar direção e audiência de forma independente; ausência de campo não prova acesso público. |
| Origem do SDK e encerramento | `adapter.py:123–127` procurava a dependência por caminho anterior. O ZIP não contém o SDK canônico atual. | `_sdk_src`, `_import_datacrazy_sdk` e `disconnect:782–791` resolvem a instalação proprietária, recusam módulo estranho e encerram o cliente. | Usar cliente TypeScript de escopo explícito e fechamento verificável. Não depender de caminhos de perfil, runner legado ou cache Python. |
| Limite de busca | O pacote inclui `live_runner.py` e testes de recibo. | `live_runner.py` tem os mesmos bytes no plugin. Isso não instala uma autoridade de recibos. O adapter declara limites de 10 conversas, 100 mensagens por conversa e uma página para a busca de confirmação (`:648–650`, `:1077–1094`). | Limite esgotado não é ausência provada de mensagem. Preservar o resultado inconclusivo. Não executar um segundo consumidor. |

### Contrato HTTP: três diferenças relevantes

1. **Nota de lead.** `GET /api/v1/leads/{leadId}/notes` declara um resultado paginado com `data[]` de `LeadHistoryDto`. A descrição de `attendant` identifica o atendente que criou o comentário; `AttendantDto.userId` é o ID do usuário. A rotina `staff_lane.py:37–96` verifica `NOTE`, conta, lead, autor, concessão e menção dirigida; conflito do mesmo ID impede rascunho. O SDK envia `take` e `skip`, mas nesta revisão do OpenAPI só `leadId` aparece como parâmetro do GET. A fixture confirma o pedido que o SDK constrói, **não** que o servidor respeita esses limites. Não assumir paginação completa. O POST de nota usa `CreateCommentDto.note` e não equivale a resposta em conversa.
2. **Mensagem interna (AC-ORIGEM-DC-2).** `MessageDto.isInternal` indica anotação; `attendants` é uma coleção, não declaração inequívoca de quem redigiu aquela mensagem. **Autoria individual pelo array: não comprovada.** Mesmo com um nome ou menção correspondente, sem identidade comprovada não despachar. Mesmo com identidade e concessão válidas, sem prova de audiência no provedor não publicar ali; a nota externa não admite turno no piloto, e a orientação interna exige pedido explícito admitido no chat privado ou em nota interna da Inbox do CRM. O formato `SendMessageDto` admite `isInternal` e `repliedMessageId`; isso não garante privacidade efetiva nem permissão administrativa. G4 permanece aberto.
3. **Lista e direção.** `GET /api/v1/conversations/{id}/messages` declara `take`/`skip` e referencia `MessageDto` singular em `200`; o plugin usa `_unwrap_list:446–454` (lista ou envelope de lista). Um objeto singular nesse caminho pode parecer uma lista vazia. O campo `received` é descrito como recebimento pelo destinatário, enquanto o plugin interpreta `True` como entrada após os filtros. Antes do porte, obter amostras autorizadas de entrada, saída e nota e confrontar forma, remetente e direção. Em forma não reconhecida, registrar leitura incompleta e não avançar cursor. Isso é uma divergência de contrato, não prova de perda em produção.

### Prova realizada e limite

Com o Python gerenciado 3.14, checkout do núcleo `750c82d8c6` e montagens de leitura isoladas, `unittest` executou `test_transport` (5), `test_adapter_candidate` (8) e `test_staff_lane` (5): **18 passaram**, sem casos pulados. Sandbox `bwrap`, ambiente vazio com variáveis de teste, loopback isolado, sem credenciais reais. A chamada não simulada de `test_transport.py:67–75` chegou somente ao receptor HTTP sintético; no modo simulado a lista de requisições permaneceu vazia. A recusa de chave genérica e o teste de autoria são do código Python atual, não de um cliente TypeScript ou conta ativa.

O ZIP contém 116 métodos `test_*` localizados estaticamente: `test_adapter_contract.py` (92), `test_receipt_bridge.py` (13), `test_live_runner.py` (8), `test_profile_surface_contract.py` (3). Não são 116 testes executados. F5.02 é responsável pela classificação caso a caso e pelas diferenças de runtime. Nenhum bytecode, arquivo gerado ou dado privado foi incorporado ao CRM.

### Identidade das fontes

SHA-256 sobre os bytes do pacote, fontes locais e resposta pública. O SDK e o plugin permanecem externos ao repositório. A revisão de HTTP é a do [OpenAPI 1.0 consultado](https://api.datacrazy.io/v1/api/openapi/v1/json), não uma consulta à conta.

| Fonte | SHA-256 |
|---|---|
| ZIP recebido (arquivo completo) | `f5acec2215644a2c241d84518b957b9385744d90c50734100ec4bb3f00edcc77` |
| ZIP · datacrazy/adapter.py | `0059dc0e6b8a8af848ad2cd8932949684e647f50caeb871cf9ab59854a10191a` |
| plugin · adapter.py | `54f01a5e94b1778e9332ef9ca22fc66860e1a43d177ff8b2902f1732195a503a` |
| plugin · staff_lane.py | `97d0a1eefab06ab37b061241649bc5ae87be195f7b9d19084e7f1ee5b6919cec` |
| SDK · src/datacrazy_api/__init__.py | `0a02f7fd9d92eb015c571e0f1517392434ed10553592e7434af96815dd137c5f` |
| OpenAPI DataCrazy 1.0 · resposta JSON | `c414d94be4c54c8dbab6ba8aabab1342cf2f4a48400e4745e1429ea3c2d961fe` |
| test_transport.py | `49d9a298085b4dd6c931ab6de7af612bf7f57198cd14abd5b049f4870b9667d4` |
| test_adapter_candidate.py | `799f43dac71b0b833a5ae4474ca31f33ec3de5c4f9d08ff610877d5922430d80` |
| test_staff_lane.py | `bb203ab30c42d6c923f12a67833c9dbb2198e8e0fcdfdbdfee30b834f01fa8c6` |
