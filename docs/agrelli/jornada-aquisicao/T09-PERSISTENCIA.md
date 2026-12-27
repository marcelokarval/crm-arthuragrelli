# T09-B — histórico analítico privado

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Histórico e emissão são distintos de execução do provedor. Contratos delimitados: [J036](tasks/TASK-J036.md), [J042](tasks/TASK-J042.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: implementação candidata congelada para revisão independente; core T09-A preservado. Não contém canal UI/HTTP, política textual de produção ou chamada de provider.

Factory recebe principal autenticado revalidável (ator e organização) e autorização T06. UUID em argumento SQL não autentica ator: o worker é a fronteira interna confiável, nunca um endpoint público. Cada operação prende a identidade inicial e revalida antes da transação e imediatamente antes do gate SQL final de validade. Depois desse gate há somente COMMIT, sem novo callback externo de autorização. Validade é afirmada no ponto de linearização transacional; não promete que o relógio pare durante transporte. Escopo em texto/modelo não pode trocar essa identidade.

O canal chama issueTurn antes do core; servidor gera UUID. Retry chama readIssuedTurn antes de qualquer provider e conserva ID emitido. Append não emite, não sobrescreve e não recicla ID ausente. Cinquenta reservas totais (pending + committed) por ator/organização/contexto reutilizam o limite técnico de histórico T09. Pendência abandonada consome vaga até expirar o contexto; não há cancelamento silencioso ou renovação para abrir vaga. Retry válido não consome nova reserva. Esgotamento exige nova análise/contexto, sem alegar limite comercial.

CAS protege revisão; retry idêntico devolve receipt original, conteúdo diferente conflita. Append exige readback em nova transação autenticada, além do readback do core. História e referências nunca concedem autorização; core reautoriza todos os runs/evidências antes de narrativa/provider.

Retenção é o mínimo do contexto e de todas as dependências da conversa, nunca estendido. Expiração de uma dependência indisponibiliza o histórico inteiro: o LLM recebeu contexto interdependente, não há tentativa de ocultar só um turno. Expurgo owner-only remove texto e referências, conserva shell/issuance sem texto até expiração do contexto, e depois remove o escopo. UI deve orientar nova análise, sem reutilizar IDs. Relógio PostgreSQL efetivo, igualdade já expirada, gates após locks.

Persistência privada usa conversas, emissões/turnos e referências relacionais aos runs. Nenhuma tabela comercial, cópia de resultados/evidências, cursor, credencial ou payload bruto é persistida. RLS forçado, owner sem login/bypass, worker EXECUTE-only. Migration nova substitui apenas o purge owner para respeitar FKs e ordem de locks. Provas abaixo foram executadas exclusivamente no harness descartável autorizado.


## Contrato e implementação

`createAnalyticsConversationStore({storage,principal})` retorna load/append de AnalyticsConversationStore, mais issueTurn(contextRunId) e readIssuedTurn(contextRunId,turnId). Principal é fixado na factory e comparado a cada operação. O canal futuro deve chamar readIssuedTurn antes do provider em retries; o adapter sozinho não instala um canal nem força consumidores externos a usar o método. Não há callback permissivo para protectText: essa política continua responsabilidade obrigatória do canal/core.

Issue e append fazem readback em nova transação autenticada. Em append, receipt idêntico retorna revisão original sem consumir emissão/revisão; conteúdo diferente ou CAS antigo conflita. Serialization failure de RR não dispara retry parcial, novo provider ou emissão automática. Estados pending/committed são representados pela presença da committed_revision. Shell expired retém IDs/digests/recibos sem texto até context_expires_at; não há tombstone eterno ou TTL novo.

Migration 0249 cria analytics_conversations, analytics_conversation_turns e analytics_conversation_run_refs. FKs tenant-scoped impedem apagar run dependente antes de limpar referências. Helper lock_conversation_runs_v1 não é executável pelo worker; caminhos necessários são EXECUTE-only. check_conversation_live_v1 não retorna texto e repete locks/clock após qualquer guard assíncrono. Purge_retained_v1 continua owner-only: adquire factsets e runs em ordem global, depois conversas; SKIP LOCKED impede bloquear/apagar uma conversa cujo conjunto completo de dependências está em leitura. Primeiro elimina texto/refs, depois shells com contexto expirado e finalmente cursores/runs/factsets elegíveis.

O limite de bytes do contexto existente (250000) também limita o envelope completo persistido. Datas são serializadas em SQL UTC com seis casas, sem Date no Node. O adapter valida o schema T09 existente; SQL protege binding, referências, limites, CAS, TTL e integridade. Isso não converte prosa livre em conteúdo confiável nem prova proteção de PII de produção.

## Prova isolada

- `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agent-engine/agent/analytics-conversation-store.test.ts`: 6/6, exit 0. Identidade, reautorização, emissão/readback, readback pós-commit, CAS/falhas e entrada inválida.
- ESLint dos dois arquivos TS e invariant: exit 0. Typecheck global antes da geração: exit 0. Após geração, exit 2: arquivo temporário de outra revisão lib/agrelli/journey/analytics/standard-questions.http-review.test.ts desapareceu durante o include do compilador (TS6053). Nenhum erro B foi reportado; não se afirma que esse segundo comando passou.
- Primeira integração `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-analytics-conversation-store.test.ts tests/invariants/agrelli-journey-storage.test.ts`: INSTALL/UPDATE e 26/26 (B7+S19), exit 0, seed 1790982914334. Provou compatibilidade do purge com T05, CAS/idempotência, isolamento, cinquenta emissões concorrentes, expiry/shell, ACL/FKs e core real com provider sintético.
- Root identificou intervalo entre SQL e guard lento. Corrigido antes de freeze: guard precede check_conversation_live_v1 e COMMIT. Rodada final B9 + geração oficial: INSTALL/UPDATE, 10/10, exit 0, seed 1790983155539. Adiciona ator estável distinto, leitura versus expurgo e guard que atravessa TTL (rollback sem shell/emissão). Nenhum provider real foi chamado.
- Tipos gerados por postgres-meta oficial v0.99.0 cached, recipe T02 contra inv_baseline. AST validou preservação dos objetos anteriores e nova função de gate. Hook temporário removido, ausência conferida; tipos não editados manualmente.
- Containers 2767815, 2800366 e 2800366-types ausentes por readback individual. Volumes 8fbeffc3fe4599169590079ff80296641c533432265f6240fad5934e920a7ce8 e 55bb54754c079abfbe2dcd6d8dc8e164053a63accbf538413248bc3b40ffcf07 capturados durante execução e ausentes individualmente após teardown oficial.

## Limites restantes

Revisão independente e integração de canal/provider/PII seguem pendentes. Não houve banco ativo, credencial, dado real, instalação, backup, commit ou mudança no core T09-A. Factory/principal são fronteira confiável injetada; SQL não autentica um ator só porque recebeu UUID. Histórico expirado bloqueia a conversa inteira; a UI futura deve explicitar nova análise. Expurgo não está agendado/ativado em produção.

## Reconciliação após wiring transacional T05

O freeze original acima é evidência histórica. O wiring posterior foi aceito localmente após revisão independente: identidade de origem é agora fixada pela primeira autorização confiável dentro da operação limitada, não durante a construção da factory. O escopo do chamador nunca fixa o principal. Cada operação e o guard final continuam comparando organização/ator; o helper partilha prazo, AbortSignal, descarte de conexão incerta e gate de retenção. Ver [limites e provas atuais](T05-LIMITES-EXECUCAO.md) e [manifesto incremental](artifacts/t05-transaction-wiring-t10-delta.json).

A revisão integrada reproduziu38/38 invariantes PostgreSQL (33 candidatos e5 contraprovas), incluindo mudança de ator após emissão válida, TTL atravessado durante guard e revogação de catálogo. A correção posterior dos relays T10 passou20/20 unitários e12 contraprovas independentes sem delta SQL. O canal C e seu cliente possuem aceites separados; a UI integrada permanece candidata. Essa prova não certifica provider real, sessão autenticada, cancelamento físico de IO ou aplicação no banco existente.
