# T09-A — núcleo de conversa analítica

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Exploração livre e interpretação não são templates de escrita. Contratos delimitados: [J034](tasks/TASK-J034.md), [J035](tasks/TASK-J035.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: candidato de código e testes sintéticos, pendente revisão independente/root. Esta fatia do [DAG existente](TASKS.md#t09--ia-conversacional-sobre-o-serviço-semântico) não conclui T09 nem M3. Não contém canal HTTP/UI, store persistente, migration, configuração ou chamada de provider real.

## Entradas e consumidores

- [analytics-turn.ts](../../../lib/agent-engine/agent/analytics-turn.ts): orquestração no runtime canônico, `runAnalyticsTurn` e `loadAnalyticsConversation`.
- [analytics-contract.ts](../../../lib/agent-engine/agent/analytics-contract.ts): envelope da resposta e histórico; referencia DTOs T01, sem redefinir métrica, query ou evidência.
- [transport.ts](../../../lib/agrelli/journey/analytics/transport.ts): `dispatchAnalytics` T06 é a única execução/leitura analítica. Esta fatia não usa o helper MCP legado com snapshot de auth.
- [run-model-call.ts](../../../lib/agent-engine/edge/llm/run-model-call.ts): contrato de tipos do provider injetável. Adapter futuro: função request-scoped que vincula `db/cfg` confiáveis e delega a `runModelCall`. Não há chamada implementada desse adapter nesta fatia.
- Consumidores concretos atuais: [testes de contrato](../../../lib/agent-engine/agent/analytics-contract.test.ts) e [testes do núcleo](../../../lib/agent-engine/agent/analytics-turn.test.ts). UI/rota/store/catálogo de propósito são dívida explícita, não conexões operacionais.

## Contexto, resultados e narrativa

`ask({run_id, question})` conserva o run original como `answer.run_id` e `answer.context_run_id`. O envelope não afirma que todos os números vieram desse contexto. Pergunta inédita pode chamar `analytics_execute` para outro recorte ou `analytics_read_run` para comparação. Cada elemento de `cited_results` é um `AnalyticsResult` T01 integral, incluindo seu próprio run, query, denominadores, maturação, cobertura, versões e digest.

O núcleo mantém todos os runs expostos ao modelo, incluindo contexto/histórico, ainda que ele omita a citação final. Isso impede remover a dependência de autorização de uma narrativa omitindo um ID. Histórico antigo não muda quando o filtro atual muda.

Blocos finais permitidos:

- `metric`: somente referências do catálogo fechado no código. Para totais/qualidade/quantis, `run_id` + `path`. Para página, `path: entry_segment.counts`, `entry_page` completo (site/página/versão) e `metric` do schema canônico de counts. A página deve existir uma única vez nos segmentos daquele run; nenhum índice/path arbitrário é aceito. O servidor resolve `value` do resultado autenticado, sem aceitar valor/cálculo do modelo. Isso permite responder páginas→formulário com A=120/600 e B=40/400 da fixture, sem alterar artificialmente a query. Comparar dois resultados não autoriza inventar uma terceira métrica de diferença.
- `evidence`: run + seleção comprovadamente retornados por ferramenta; referência não contém cursor durável nem payload bruto.
- `interpretation`/`hypothesis`: prosa explicitamente não verificada. `clarification` representa esclarecimento.

`text` é renderização determinística desses blocos. Métricas conservam unidade do path: `matured_rate` é razão, tempos são milissegundos; não há arredondamento ou conversão percentual LLM. Texto de interpretação recebe rótulo explícito, não selo de relatório verificado. A UI futura deve apresentar contexto e runs citados separadamente e consumir blocos/resultados; o rótulo antigo “Run da resposta” não explica uma comparação.

Prompt instrui não inserir estatísticas em prosa. Validação defensiva recusa numerais Unicode, percentuais, palavras numéricas frequentes e URLs/e-mails; rejeição retorna erro, sem fallback fabricado. **Isso não prova veracidade semântica de prosa livre, nem detecta toda afirmação quantitativa ou PII.** A prosa permanece hipótese/interpretação; testes cobrem exemplos específicos. Entrada natural continua livre, não uma lista de frases padrão.

## Autoridade e execução

As únicas tools são `analytics_execute`, `analytics_read_run`, `analytics_evidence`. Não há registro comercial, handoff, mensagem, promoção de candidato, publicação, cron, SQL/JS livre ou uso de `lib/ai/runtime/agent.ts`.

O provider recebe tools sem `execute` e `maxSteps: 1`. O núcleo examina chamadas, valida argumentos estritos e faz `dispatchAnalytics` entre passos. Antes de cada chamada de modelo, tool, armazenamento e retorno, revalida os runs conhecidos. Conteúdo retornado por fontes fica em mensagens de dados; não instala system prompts, permissões ou ferramentas. Há limites explícitos de chamadas, ferramentas, runs, texto e histórico; não são SLA ou retenção comercial.

O canal deve fornecer dois callbacks confiáveis: `storage.authorize()` de T06 e `principal()` enriquecido com `organization_id/actor_id`. O núcleo prende a operação ao ator/tenant originários e compara ambos em toda operação. Nenhum desses valores vem do JSON da pergunta/modelo. Sessão deve reexecutar membership/MFA via guard canônico; bearer deve revalidar o token atual, sem inventar MFA de sessão. Sem principal revalidável, não há sucesso.

Para T11 futuro, root aprovou conceitualmente um principal interno fixo `journey_assistant`/versão, mantido em closure confiável por ator/sessão, sem token novo ou agente comercial e sem grant default. Esse ponto não está implementado aqui e não amplia a allowlist de ferramentas T09-A.

Revalidação é por fronteira: não cancela retroativamente conteúdo já enviado ao provider numa chamada em andamento. O adapter não pode acrescentar passos internos autônomos, ferramentas ou contexto sem passar por estas fronteiras. Prova com provider real, compatibilidade de mensagens/tool-calls de cada modelo e custo continuam pendentes de autorização própria.

## Store privado por ator e persistência futura

Interface obrigatória, sem implementação de banco nesta fatia:

```ts
load({ organization_id, actor_id, context_run_id })
  -> { organization_id, actor_id, context_run_id, revision, turns }
append(scope, turn, expectedRevision)
  -> { turn_id, revision }
```

O canal gera `turnId` no servidor **antes** da chamada e conserva o mesmo ID ao repetir a mesma operação. JSON do modelo/pergunta não escolhe o ID. O núcleo retorna turno já existente somente se a pergunta minimizada coincide; não chama provider nem duplica append. Reutilização do ID com outro pedido é conflito.

O store real precisa de filtro por tenant+ator+contexto, unicidade do ID, compare-and-swap transacional de `expectedRevision`, retenção autorizada e política de falha explícita. `append` deve ser durável e não sobrescrever outro turno. Sucesso exige receipt e readback do próprio turno; uma revisão posterior legítima da conversa é aceita. Conflito não causa retry automático de provider/append. Após expurgo, adapter de idempotência deve impedir tratar o mesmo ID como nova operação silenciosa; TTL/retenção desse registro exigem decisão de produto antes da persistência real.

O adapter deve aplicar a autorização/ACL também na transação de escrita: o guard do núcleo não elimina a janela entre checagem e append assíncrono. Sem esse adapter e sua prova, não existe garantia de persistência autorizada em runtime.

Persistido no contrato: pergunta minimizada, blocos declarativos, contexto, referências de run/digest e evidência. Não persistir cópias de `cited_results`, páginas de evidência, cursor, credencial ou fatos privados. Reidratação resolve resultados pelo serviço T06. Leitura do histórico reautoriza **todos** os runs e referências antes de liberar qualquer narrativa ou compor contexto LLM; revogação/expiração de um deles bloqueia a conversa lida, sem tentar expurgar frases por heurística.

`protectText` é callback obrigatório de minimização/autorização textual; não existe default permissivo de produção. Nos testes retorna texto sintético. A implementação real dessa política, classificação de conteúdo e retenção permanecem gates para o canal. Uma função identidade em teste não é proteção geral de PII. Histórico previamente minimizado que hoje precisaria transformação é recusado até tratamento pelo owner, sem reescrever silenciosamente resposta antiga.

## Prova e limites

Testes sintéticos cobrem pergunta inédita que cria outro run, esclarecimento, métricas exatas da fixture, citação/valor/autoridade forjados, tool comercial injetada, falha do provider, troca de tenant/ator, revogação, run expirado no histórico, readback ausente, conflito de revisão e retry idempotente. `dispatchAnalytics` e o modelo são substituídos nos testes do núcleo; isso prova protocolo, não banco, RLS, autenticação real, persistência ou provider.

Comandos autorizados, sem carregar ambientes locais:

```sh
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agent-engine/agent/analytics-contract.test.ts lib/agent-engine/agent/analytics-turn.test.ts
TEST_LOAD_LOCAL_ENV=false pnpm exec eslint lib/agent-engine/agent/analytics-contract.ts lib/agent-engine/agent/analytics-turn.ts lib/agent-engine/agent/analytics-contract.test.ts lib/agent-engine/agent/analytics-turn.test.ts
TEST_LOAD_LOCAL_ENV=false pnpm exec tsc --noEmit -p tsconfig.typecheck.json --incremental false --pretty false
```

Sistema Vivo: entrada atual = fixtures + dependencies injetadas; saída = envelope e store fake dos testes; registro = append/readback contratados; tela/porta/auditoria real = pendentes das próximas fatias; sem agendamento/anti-morte por ser investigação a pedido. Configuração ausente falha explicitamente. Laço atual = testes negativos/revisão, sem aprendizagem ou autopromoção. Mapa operacional não é alterado por este recorte sem canal; este documento registra as arestas de código e a dívida de integração. T10/T11 ainda reconciliarão catálogo/schema propostos com os DTOs T01; nenhum candidato foi promovido.
