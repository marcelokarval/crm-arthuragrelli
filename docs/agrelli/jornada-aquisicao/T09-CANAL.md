# T09-C — canal analítico canônico

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Provider, tool bridge e metadados não devem exigir refazer todo o canal. Contratos delimitados: [J034](tasks/TASK-J034.md), [J035](tasks/TASK-J035.md), [J042](tasks/TASK-J042.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: candidato implementado, testes sintéticos locais; revisão independente e prova com provedor real pendentes. Não é promoção nem prova de produção. Complementa [T09-IA](T09-IA.md), preservando a evidência histórica da fatia A. Contratos proprietários: [CONTRATO-ANALITICO](CONTRATO-ANALITICO.md), [SDD](SDD.md) e [TASKS](TASKS.md).

## Fronteira pública

`POST /api/v1/acquisition/journey/analytics/conversation`, sessão humana com `requireRole("agent")` atual (membership/MFA canônicos). `organization_id`, ator, role, provider, modelo, ferramentas e metadados não são parâmetros públicos. O principal fica vinculado ao primeiro ator/organização autenticados do request. Nenhuma entidade CRM ou agente comercial é criada.

O contrato browser-safe está em `lib/agent-engine/agent/analytics-channel-contract.ts`:

- `history {context_run_id}` → `{run_id, context_run_id, turns, context_metadata}`.
- `issue {context_run_id}` → `{turn_id, context_run_id, expires_at}` emitido por B.
- `ask {context_run_id, turn_id, question}` → `{answer, context_metadata}`. Retry reutiliza exatamente a emissão existente; não emite outro turno silenciosamente.

A rota usa os wrappers HTTP canônicos. O contrato exporta schemas de cada value, answer, emissão e códigos de erro; o cliente deve validar o value específico da operação. O schema de answer rematerializa as referências e compara texto/valores determinísticos. Essa validação não prova veracidade da interpretação livre nem autentica dados por si só.

Histórico e emissão não resolvem configuração LLM ou credenciais. Ask verifica autenticação, limite, emissão e política de texto antes do modelo. Retry já persistido retorna após reautorizar runs, sem nova chamada ao modelo. O store B é obrigatório; não há sucesso sem append/readback do núcleo A. Nenhuma implementação paralela de persistência foi criada nesta fatia.

## Configuração do modelo

O purpose registrado `journey_analytics` usa o painel existente `/app/ai/providers`, bindings, registry e `runModelCall`. Exige capacidade de ferramentas; não define modelo ou provedor novo nem cria `ai_agents`. Configuração ausente/inválida produz indisponibilidade, nunca resposta simulada.

Delta estreito no seam: `readOrgLlmSettings` lê settings/orçamento, a decisão de binding ocorre, depois `resolveOrgLlmCredential` resolve somente a credencial escolhida. Antes, a credencial do provider padrão era obrigatória antes de descobrir o binding; um binding OpenAI válido podia falhar pela ausência de chave do padrão Anthropic não utilizado. `resolveOrgLlmConfig` permanece como composição compatível para consumidores existentes. Precedência de overrides/binding, allowlist de modelos, fallback de chave de plataforma e orçamento existentes são preservados.

`abortSignal` e `maxRetries` são opcionais no seam. Só Jornada passa `maxRetries: 0`; ausência conserva o default do SDK nos demais consumidores. Credenciais nunca entram em prompt, histórico ou resposta HTTP.

## Dados efetivos no provider

O system do núcleo A contém política estática. As mensagens user contêm pergunta minimizada, histórico reautorizado, DTOs analíticos autenticados e um campo explícito `context_metadata`. Mensagens tool contêm apenas resultados produzidos e validados por A. Nenhum raw payload, URL, contato ou pessoa é buscado por esse canal.

`contextMetadata` é um callback trusted opcional de A. Ausente, o núcleo mantém compatibilidade e informa que nomes não estão disponíveis; não os inventa. Presente, A exige conjunto exato de runs/páginas e vínculo run/funnel, com até 16 runs, 32 páginas por run e labels de até 160 caracteres. C resolve `read_configuration` pelo dispatch autenticado e valida organização, connection, funnel, policy, páginas e versions contra cada run. `configuration_version` é proveniência da configuração imutável autorizada identificada por funnel; não é um campo inexistente do DTO de run. Mudança dessa versão no request falha fechada. Metadados retornados no HTTP são novamente obtidos e todos os runs reautorizados depois dessa leitura. Nomes não são persistidos.

Labels continuam dados não confiáveis, inclusive strings que parecem instruções. URL ou PII detectável vira `label_status: omitted`, com texto neutro declarando omissão e a referência técnica da página; não é nome real. O modelo deve pedir esclarecimento quando a pergunta depender desse nome. A conversa pode compor recortes dos runs/configurações disponíveis, mas as ferramentas não descobrem outros funis.

## Replay canônico limitado ao request

A mantém autoridade exclusiva sobre validação/execução de ferramentas. As definições não têm `execute`. O bridge recebe `response.messages` do seam e aceita somente mensagens assistant compostas de text/reasoning/tool-call reconhecidos, com `providerOptions` do protocolo. Não aceita system, ferramentas executadas pelo provider, tool-result do provider, IDs duplicados, chamadas extras, ordem divergente ou shape desconhecido.

Antes do próximo provider call, cada chamada anterior precisa reaparecer exatamente como par assistant/tool validado por A, com ID, nome e input correspondentes. O bridge agrupa novamente as chamadas do mesmo round, preserva somente os resultados de A e os metadados necessários ao protocolo. Prefixo anterior permanece igual, exceto o slot explícito de context metadata atualizado pelo núcleo. Colisão, reordenação, ausência e excesso de bytes falham fechados. Nunca adota chamada de ferramenta como autoridade porque apareceu em `response.messages`.

Reasoning/signatures existem apenas na closure do request para roundtrip; não retornam ao A, SQL, histórico ou HTTP. Não se promete compatibilidade universal: protocolo fora dessa superfície falha explicitamente; compatibilidade com provider real ainda não foi exercida. A proveniência operacional permanece no `llm_calls` canônico (call/provider/model/origem/usage/custo); o HTTP não replica mensagens, reasoning, credenciais ou erro bruto do provider.

## Minimização e limites reais

`analytics-text-policy.ts` reutiliza scrub canônico para email, CPF e telefone e acrescenta padrões explícitos de segredo, URL, IP via `node:net.isIP` (IPv4/IPv6), controles invisíveis, blocos de código/JSON e tags executáveis. Perguntas sensíveis detectadas são recusadas integralmente para não alterar silenciosamente seu significado. Números, datas e horários comuns continuam aceitos. UUIDs, digests, timestamps e IDs de relação estruturados dos DTOs são referências técnicas. Demais strings dos DTOs, histórico e tool inputs/results passam pela política antes do provider.

Essa é detecção de padrões conhecidos, não classificação geral de PII: nomes arbitrários, segredos sem padrão e semântica livre não têm garantia de detecção. Não se afirma que regex ou schema tornam toda prosa verdadeira ou livre de PII. A continua rejeitando prosa quantitativa no output e materializando métricas por referências autorizadas.

Limites técnicos: body 16 KiB medidos por bytes UTF-8, pergunta 2.000 caracteres, 60 requests por ator/organização por janela de 60 segundos usando `checkRateLimit` existente; fallback em memória é por processo, não limite distribuído garantido. Timeout combinado de 60 segundos e cancelamento do request propagam AbortSignal real ao SDK. Reautorização consulta o sinal antes de novas operações. Não promete interromper SQL/commit já em curso ou desfazer escrita depois do ponto de linearização B.

Origin deve coincidir com `NEXT_PUBLIC_APP_URL` do carregador canônico de configuração, sem derivação do Host/X-Forwarded-Host do request. Content-Type JSON obrigatório; respostas no-store. Body interrompido ou excessivo não chega ao canal. Contexto efetivo após replay/metadados e envelope agregado de histórico/resultados/metadados respeitam 250.000 bytes. Uma conversa retida pode exceder o envelope e então falha com limite, em vez de truncar evidência silenciosamente.

## Prova local e pendências

Testes sintéticos cobrem contrato de entrada/saída, referência numérica forjada, nomes/configuração, retry sem provider, reautorização, minimização incluindo IPv6, origem/tamanho/cancelamento, multi-tools/replay/reasoning/collision/ordem/shape, preservação das políticas de binding/credenciais e defaults de outros consumidores. A integração unitária usa A real com store/dispatch sintéticos; não é prova SQL, sessão real ou provider. B tem sua revisão/prova própria e não foi alterado por C.

Não houve leitura de `.env`, provider externo, banco, runtime, instalação, commit, UI, T11/M ou ação comercial. Aprovação de C não fecha T09 inteiro: UI/presenter, prova do canal humano autenticado e compatibilidade com configuração real continuam gates próprios do coordenador.

## Freeze para revisão independente

Correção estreita posterior: a fonte do SDK instalado (`node_modules/ai/dist/index.js`, `toResponseMessages`) inclui a propriedade `providerExecuted` no tool-call mesmo quando `undefined`. O bridge aceita a propriedade somente com `undefined`/`false`; `true`, `null` e string continuam recusados antes de outro call. A regressão usa o shape canônico com `providerOptions`, preserva o roundtrip e não invoca provider real.

Evidência: suíte agregada anterior 212/212 em 14 arquivos; typecheck oficial exit 0 nesse freeze. Após a correção estreita, suíte focal canal/contrato/rota 38/38 (inclui cinco casos novos), eslint dos dois arquivos exit 0 sem warnings. Não se apresenta a suíte agregada anterior como rerun posterior. Limites operacionais e gates pendentes acima permanecem.

Hashes SHA-256 dos arquivos de código/testes do pacote (o hash deste documento é entregue separadamente ao coordenador):

```text
62608cd88058e2e1737df2c6b8bcc29d9564c5cc5f757663a9655319970e19a2  lib/agent-engine/agent/analytics-channel.ts
bb77545a38d7e84e960548d99b9c872ef33d0691695b0db3de216251074dfb17  lib/agent-engine/agent/analytics-channel.test.ts
feb7551233e9d59d00f36174caf7e9f6286aeee017e7f5c6f46dc101233f207c  lib/agent-engine/agent/analytics-channel-contract.ts
cf3597b09ddfb599080eabe694d8518bedfb4fcee0be3a3b61ccc39fd5c85b70  lib/agent-engine/agent/analytics-channel-contract.test.ts
c9d893f88d55cfeb93ec16a8e5d9465a3cd7a97a6cedfda387967326518ba770  lib/agent-engine/agent/analytics-text-policy.ts
4cae9e4da9382b8dc66344551433e184148bd9c40604839b960569221b7287b1  lib/agent-engine/agent/analytics-text-policy.test.ts
b5cfe58f9204548df772f4b132e21be4a06ebae2084bf081d952a31a1d7e741c  lib/agent-engine/agent/analytics-contract.ts
84b415cf17341e1ed62311190ae3e8a56ff12d15d043995d9dceaa5121ebc107  lib/agent-engine/agent/analytics-contract.test.ts
276a0f5ebf61b6d7cdae0c873bd771501b596d7cb1295fcd2d9d3b23db1a2baf  lib/agent-engine/agent/analytics-turn.ts
b9731fe2276b2d771fb9a4737e6824af3780d597100e76a6ce22a90ef8b579f9  lib/agent-engine/agent/analytics-turn.test.ts
87559b6c2d28995229b9424f0a72c74b0cfd1f3bb41ea9e13d6cf16d3c56a7af  app/api/v1/acquisition/journey/analytics/conversation/route.ts
ebe6523c03b4196a4e1b797945ff0e7d9d8530d4517f2212c3bdc722a618f5cc  app/api/v1/acquisition/journey/analytics/conversation/route.test.ts
19b7fb369664f9fad3b1d3e597ab180ee4d0db45edd8e224f68eb4649bc94ab4  lib/agent-engine/edge/llm/credentials.ts
7d5d299edbe580d7cafd874ad915cf95fb4e8632bf7f6afa99265282984f14d2  lib/agent-engine/edge/llm/run-model-call.ts
57c5720e0d07d8ef7c994ed8c3dcab482b7986efcdb4e4f79b1802ea58369d6c  lib/agent-engine/edge/llm/credentials.test.ts
33cd853fb36bf5c317642ebc9a238ec6f4dfa78a876ff78b7e34c921cbeb4f75  tests/unit/seam-respeita-o-binding.test.ts
1949745b385c867522b33d2463929ff92b6624113acf0469e193a0dd2bdc8b69  lib/ai/pontos/registro.ts
```

### Correção incremental P2 — extração de literais IP

A política agora separa a extração do literal de sua validação com `node:net.isIP`. Prefixos, portas, colchetes, pontuação e zonas IPv6 não entram como parte do endereço validado. Candidatos IPv6 são limitados a 45 caracteres e fronteiras de separador; horários como `14:30:00` continuam aceitos. A recusa abrange pergunta, label (omitido explicitamente) e strings aninhadas do DTO pela mesma política. Continua sendo detecção de padrões conhecidos, sem promessa de classificação geral de PII.

Regressão incremental: 66/66 testes em policy e channel; eslint dos dois arquivos alterados exit 0. Casos incluem `IP:192.0.2.1`, `192.0.2.1:443`, `IP:2001:db8::1`, `IP:fe80::1%eth0`, colchetes/zona/porta/pontuação, IPv4 embutido em IPv6 e positivos de datas, horários, quantidades e nomes. Os demais hashes do freeze foram comparados e preservados. Sem alteração de contrato, canal ou rota nesta correção. Revisão adicional de deadline pertence ao coordenador e permanece separada; o sinal não representa cancelamento físico das dependências.

### Correção incremental P2 — deadline lógico do canal

O canal inteiro agora participa de uma corrida com AbortSignal. Cada espera sensível também usa o mesmo helper: principal, autorização, rate limit, factory do store, load/append/issue/readIssuedTurn, histórico, metadados e provider. O helper confere o sinal antes e depois da espera, remove listeners e observa rejeições tardias. Assim, principal/limit/store que nunca resolvem não mantêm a resposta pendente depois de abort; sua conclusão tardia não inicia o próximo store/provider/append. A factory real também protege requireRole e a fronteira posterior ao import de configuração.

`analyticsDependencies(authorize, signal)` propaga o sinal recebido do request ao store B e ao storage canônico; teste sintético confirma a mesma instância na factory B. O helper transacional novo pertence à fatia S: esta prova de C não certifica seu comportamento PG nem substitui a revisão de S. Nenhum cancelamento físico de autenticação, configuração, Redis ou SQL já em voo é prometido. O deadline encerra a espera do canal e impede seus próximos passos; não desfaz operação além do ponto de linearização. Rota e contratos browser-safe permaneceram sem alteração nesta correção.

Prova final incremental: 89/89 testes em channel, policy, contrato C e rota; eslint dos quatro arquivos alterados exit 0. Inclui dependências pendentes indefinidamente, abort prévio, abort durante load/issuance/metadata/provider, retorno tardio sem próximo passo, rejeição tardia observada, cleanup e propagação request → storage → store. Typecheck global anterior ao wiring tinha exit 0; a tentativa durante esta fatia encontrou edição móvel de B em `analytics-conversation-store.ts:171` e não constitui resultado do candidato integrado. Por orientação do coordenador, não se repetiu typecheck global enquanto S escreve. O integrador executará esse gate após ambos os freezes.
