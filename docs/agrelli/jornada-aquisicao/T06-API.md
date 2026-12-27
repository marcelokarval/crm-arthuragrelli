# T06-M — transporte e autoridade analítica

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Transporte, principal e integração efetiva aparecem sob um aceite amplo. Contratos delimitados: [J003](tasks/TASK-J003.md), [J026](tasks/TASK-J026.md), [J027](tasks/TASK-J027.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Data: 2026-10-02. Estado: implementado e verificado em testes sintéticos com adapters de storage/SQL mockados; candidato aguardando revisão independente e aceite root. T06-Q possui consulta PostgreSQL própria e gate separado. Não há declaração de runtime, banco ativo, navegador, provider ou produção nesta entrega.

## Superfícies e operações

`POST /api/v1/acquisition/journey/analytics` recebe uma operação estrita:

| operation | Campos adicionais |
|---|---|
| execute | query: AnalyticsQuery |
| read_run | run_id |
| evidence | request: AnalyticsEvidenceRequest |
| episode_facts | request: AnalyticsEpisodeFactsRequest |
| read_configuration | funnel_version_id |
| list_configurations | request: ConfigurationCatalogRequest {limit, after} |

A tool `crm_journey_analytics` recebe `{input: <mesma operação>}`. Ambos passam por `analytics/transport.ts`, retornando o mesmo DTO validado. HTTP usa `{data}` e `{error:{code,message}}`; tool conserva o envelope do serviço `{ok,value}` ou `{ok:false,code}`. As seis operações coexistem na ferramenta; nenhuma executa SQL/código vindo do modelo. HTTP usa `X-Request-Id`, `Cache-Control: no-store`, status seguros e corpo limitado a 65536 bytes durante a leitura, inclusive sem Content-Length. Não serializa a consulta na URL.

UUIDs read_run/read_configuration e run de evidence são normalizados na borda. Request episode_facts já usa UUIDs normalizados do contrato proprietário. Campos extras de autoridade, operações desconhecidas e query inválida são recusados. Configuração ausente produz unavailable, sem defaults. A descoberta paginada limita-se às configurações autorizadas da organização; não amplia autoridade. Esta fatia não publica configurações, provisiona tenant ou altera política comercial.

## Autoridade e conexão

`auth-adapters.ts` injeta `JourneyStorageDependencies` usando somente `getRequestPool().connect()`. Não há pool, variável, DSN, credencial ou fallback administrativo novo. `journeyStorageTransaction`, implementado por T05-S, autoriza antes de adquirir conexão e possui BEGIN RR, SET LOCAL ROLE agrelli_worker, commit/rollback e release; o adapter não libera uma segunda vez. Falta de permissão para assumir o papel produz unavailable e segue o pacote operacional T13.

Sessão humana chama requireRole(agent) fresco por operação, preservando JWT/membership/role/MFA e o envelope de recusa do guard. Erros internos do guard são saneados na fronteira analítica. MCP externo recebe callback request-scoped em McpContext; ele revalida bearer/token, role e mcp:read por operação, e confronta organizationId/apiTokenId com o request originador. Plaintext fica apenas no header/closure da requisição, nunca no JSON de ferramenta/storage. Erros de lookup são saneados.

Ferramenta em processo exige analyticsAuthorize injetado por código confiável. A ausência desse callback retorna unavailable, mesmo quando ctx possui apiTokenId/role/organizationId. A ferramenta também confronta organização retornada pelo callback com ctx.organizationId. A conexão do principal originador de T09 ainda é integração futura: o engine/background legado não ganha acesso analítico por seu McpAuthResult capturado. Os gates gerais/handlers legados não foram enfraquecidos.

Limite: callback humano depende do contexto válido de requisição/cookies; não deve ser exportado para job persistente. Falha de contexto é indisponibilidade. Esta entrega não prova o lifetime de streaming por navegador/provider real.

## Evidências na mesma transação

`evidence-store.ts` executa, na transação RR dedicada:

1. read_run_context_v1(org,run) e validação estrita do resultado/configuração retida.
2. Binding de cursor com run, fact_set_id, fact_digest, result_digest, view, digest canônico da seleção, episode_id, ordering_version e limit. Organização é parâmetro confiável da operação de storage.
3. readJourneyCursorInTransaction quando houver handle.
4. Consulta estática T06-Q, que retorna somente itens minimizados, matched_total e next_key.
5. createJourneyCursorInTransaction somente quando houver próxima página.
6. read_run_v1 final obrigatório antes de concluir a action, inclusive páginas vazias/últimas, para validar TTL/integridade por clock_timestamp depois da query longa.
7. Commit e release pelo dono T05-S. Falha gera rollback e código seguro, sem retry parcial.

Nenhum histórico, documento bruto retido ou conjunto integral de memberships é carregado no Node. A configuração de run antigo vem do snapshot original. IDs/seleção/lineage/keyset pertencem à consulta de classe A T06-Q; o adapter apenas liga os seams congelados. Paginação não produz taxa e não altera totais.

## Arquivos e ownership

Owner M: lib/agrelli/journey/analytics/{transport,auth-adapters,evidence-store}.ts e testes; rota REST e teste; lib/mcp/tools/journey-analytics.ts/test; catálogo journey-analytics; alterações mecânicas nos dois índices; callback opcional em lib/mcp/types.ts e passagem no server/rota MCP; teste focado app/api/mcp/route.test.ts; este documento.

Owner Q separado: evidence-query.ts/test, invariant SQL e T06-EVIDENCIAS.md. T05 e contratos permanecem fora da escrita M. Índices MCP já continham registros FP/FP360 preexistentes; todos foram preservados.

## Prova e limites

Comandos rodados na raiz CRM com login:false, sem leitura de .env local, sem DB/runtime:

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/{auth-adapters,transport,evidence-store}.test.ts app/api/v1/acquisition/journey/analytics/route.test.ts lib/mcp/tools/journey-analytics.test.ts app/api/mcp/route.test.ts app/api/v1/acquisition/fingerprint/360/route.test.ts lib/agrelli/fingerprint/360/report.test.ts tests/unit/catalogo-tools-leigo-friendly.test.ts tests/unit/mcp-read-governance.test.ts
```

Resultado após delta C: 248 testes/10 arquivos, exit 0. O recorte M tem 31 testes/6 arquivos; restante cobre FP360, catálogo e governança read existentes. Não equivale à suíte inteira. Casos incluem reautorização/recusa por revogação, scope/role removidos, troca tenant/token, callback ausente, guard interno sanitizado, UUID maiúsculo, body inválido/limite, expiração/cursor adulterado, ciclo RR/release, gate final após query longa, DTOs equivalentes das seis operações e falta de configuração sem default.

Contraprova: removida temporariamente, somente em memória de processo de edição, a comparação de token/org em auth-adapters; teste de mismatch falhou (1 falha/5 sucessos, runner exit 1). Código original restaurado pelo finally; seis testes de auth passaram depois (exit 0). Nenhum backup/snapshot/temporário persistente foi criado.

ESLint focado nos 15 arquivos de código/teste modificados retornou exit 0. TypeScript por createProgram com tsconfig.typecheck.json, noEmit:true e incremental:false, tendo esses arquivos como roots e imports transitivos, retornou exit 0. Registro mecânico dos índices foi conferido por diff; whitespace conferido por git diff --check. Prettier existente formatou somente arquivos novos M, sem reformatar superfícies compartilhadas.

SQL real, RLS/grants, expurgo concorrente, invariantes de T06-Q, browser autenticado, UI T08, conexão do principal T09, provider, catálogo servido e custos/escala T07 continuam gates distintos. Sem reautorizações operacionais implícitas. Congelamento identifica arquivos por hashes entregues ao root; revisão independente decide aceite.

## Living System Checklist desta fatia

- Entrada: operação tipada HTTP/MCP e guard atual; fonte retida/configuração via seams T05-S.
- Saída: DTO único para ferramentas e callbacks preparados em app/app/journey/_components/analytics/types.ts; integração da página real pertence T08.
- Registro: run/fact-set/cursor pelo storage T05; RequestId HTTP e auditoria MCP existente. Sem mutação de pessoa/contact/lead.
- Tela/porta: destino /app/journey já existe, mas consumidor novo não foi ligado por M; disponibilidade visual não comprovada. Tool aparece no catálogo para seleção explícita, sem habilitação automática em agente.
- Anti-morte: leitura pura não inicia demanda comercial; erros diferenciados permitem nova leitura/correção de configuração. Não há retry parcial nem fabricação de vazio.
- Configuração: lookup autorizado por versão; edição/provisionamento seguem operação T13, sem grant de publicação por agent.
- Continuidade: mesmos números/recorte no DTO HTTP/MCP; conversa/histórico e interação browser são integração T08/T09 pendente.
- Retorno: erros seguros distinguem recusa, expiração e indisponibilidade; novo run exige nova operação autorizada.
- Mapa local: request → auth-adapters → transport → storage T05/evidence-store → query Q → DTO HTTP/tool → consumidores T08/T09. A integração do mapa global não amplia esta allowlist.


## Delta M — catálogo C aceito

Liberação root após aceite independente C: operação estrita `{operation:"list_configurations",request:{limit,after}}`, usando diretamente configurationCatalogRequestSchema/configurationCatalogResponseSchema browser-safe e listJourneyConfigurations. Não há duplicação de schema, extração adicional, SQL novo, publicação ou listagem fora da organização. O serviço C possui a transação autorizada e revalida os itens contra a configuração atual; transport não abre uma transação externa. after é UUID nullable, limit obrigatório entre 1 e 50; resultado é `{items,next_after}` validado estritamente. Selecionar um item ainda exige read_configuration/execute autorizado novamente.

Delta restrito a sete arquivos: transport/test, tool journey/test, catálogo journey, route.test e este documento. Registro MCP, rota REST e adapters de autoridade não precisaram alteração. Testes adicionais cobrem limite/after/campos extras recusados antes do IO, vazio autorizado, página/next_after preservados, DTO externo inválido saneado, erros seguros e revalidação do principal em duas leituras MCP. Equivalência HTTP/MCP inclui a sexta operação. ESLint e TypeScript createProgram noEmit/incremental false usam seis roots de código/teste do delta, com imports transitivos; ambos exit 0. O recorte de regressão indicado acima passou 248/248 em dez arquivos, exit 0. Nenhum DB, invariant, runtime, env ou provider executado por M.
