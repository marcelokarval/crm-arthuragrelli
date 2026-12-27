# T00 — Inventário e reconciliação estática

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Inventário histórico descreve consumidor anterior; não prova o runtime atual. Contratos delimitados: [J001](tasks/TASK-J001.md), [J002](tasks/TASK-J002.md), [J003](tasks/TASK-J003.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Data: 2026-10-02. Escopo: leitura estática do checkout CRM; nenhum teste, processo, porta, banco, ambiente ou runtime foi acessado. Este registro captura o estado observado nesta data e não atribui alterações preexistentes ao executor.

## Baseline do checkout

- Repositório: `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli`.
- Branch `main`, `HEAD=b1de2084e21543a96a458cdefae30a4cbb7846ca`, `main...origin/main [ahead 3]`.
- `git worktree list --porcelain` mostrou somente este worktree: caminho acima, HEAD acima, `refs/heads/main`.
- Checkout já estava amplamente dirty (arquivos rastreados modificados e numerosos não rastreados). `AGENTS.md` é rastreado e aparece modificado; `.agents/skills/agrelli-jornada-aquisicao/SKILL.md` e os docs do pacote Jornada (`README.md`, `PRD.md`, `SDD.md`, `TASKS.md`, `MODELAGEM-ANALITICA.md`) aparecem como não rastreados. Vários arquivos de implementação referidos abaixo também aparecem não rastreados. Não inspecionei nem classifiquei o restante da árvore; não atribuo nenhum desses deltas a T00.
- O arquivo alvo foi criado durante T00; `TASKS.md`, `MODELAGEM-ANALITICA.md` e a skill local já existiam como arquivos não rastreados e não foram alterados nesta correção.

## Consumidores, contratos, destinos e ownership

| Consumidor / estado atual | Contrato observado | Destino / owner | Evidência e limite |
|---|---|---|---|
| `/app/journey` lê `readPersistedJourney(orgId)` e apresenta fatos, estatísticas amostrais, conflitos, Radar e o grafo observado | `PersistedJourneyModel`; janela de 7 dias e limite 500; truncamento remove agregados e não permite conclusão de período | Página e componentes de Jornada; owner CRM/Jornada. Integração visual futura é T08 | `app/app/journey/page.tsx:6-18,36-98`; `lib/agrelli/journey/persisted-read-model.ts:8-9,76-94,255-290`. A página não importa o DTO de grafo versionado.
| `ObservedJourneyGraphLoader` → `ObservedJourneyGraph` | `pages` e `transitions` do `PersistedJourneyModel`; legenda afirma sequência observada, não clique/sessão | Canvas observado atual; owner CRM/Jornada | `page.tsx:96`; `app/app/journey/_components/ObservedJourneyGraphLoader.tsx:5-12`; `ObservedJourneyGraph.tsx:5-16,26-48`.
| Contrato de grafo `journeyReadModelSchema` e fixture sintética | `agrelli.journey.read-model.v1`, nós/arestas, cobertura e métricas versionadas; fixture inclui Application e grão `visit_session` | Contrato/mapper de UI; reconciliação semântica em T01; owner CRM/Jornada | `lib/agrelli/journey/read-model.ts:22-58`; `fixture.ts:25-49`; `react-flow-mapper.ts` e `app/app/journey/_components/JourneyGraph.tsx`. Usos encontrados são testes/mapper/componentes tipados; nenhuma consulta FP360 ou renderização dessa fixture na página atual foi encontrada por busca estática.
| Explorador Fingerprint 360 REST | GET autenticado por `requireRole("agent")`, filtros Zod, organização da sessão, DTO tipado, `no-store`; lê a RPC `agrelli_fingerprint_explorer_360_v1` | API de aquisição/FP360; owner CRM/Jornada e contrato FP360 v1 existente | `app/api/v1/acquisition/fingerprint/360/route.ts:11-26`; `lib/agrelli/fingerprint/360/report.ts:342-367`; RPC declarada em `supabase/migrations/20261002120000_0245_agrelli_fingerprint_360.sql:816-920`. Não equivale ao motor de coortes proposto.
| Explorador UI Fingerprint 360 | Página server-side autentica usuário, resolve organização ativa e chama `readFingerprint360Report(createClient(), orgId, query)` diretamente; não passa pela rota REST `/api/v1/acquisition/fingerprint/360` | UI de exploração FP360; owner CRM/Jornada | `app/app/journey/fingerprint/explorer/page.tsx:31-54`. `page.test.tsx` cobre falha, validação/filtros, totais e paginação; `TechnicalProfile.test.tsx` cobre apresentação de dimensões/estados; `ExplorerFilters.test.tsx` cobre filtros e sincronização. Nenhum teste foi rodado.
| `crm_fingerprint_360_report` no MCP e runtime in-process de agentes | Mesmo query/DTO e RPC; tool somente leitura, role `agent`, scope `mcp:read`, organização vem do contexto confiável | Catálogo MCP/API e ponte do runtime canônico de IA; owner CRM/IA + Jornada | `lib/mcp/tools/acquisition-360.ts:7-20`; `lib/mcp/tools/catalogo/acquisition-360.ts:2-13`; `lib/mcp/tools/index.ts:92-95`; `lib/ai/runtime/tools.ts:2-7,22-23,233-255`; `lib/mcp/server.ts:35-49,63-76`; rota MCP em `app/api/mcp/route.ts:37-56`. A disponibilidade efetiva a um agente depende dos IDs habilitados/configuração; este inventário não executou runtime.
| Runtime canônico de IA | Worker `workers/agent-worker` chama o engine em `lib/agent-engine`; a ponte MCP auxiliar em `lib/ai/runtime/tools.ts` também é importada por `lib/agent-engine/edge/crm/mcp-tools.ts` | Execução do agente/worker; owner CRM/IA | `AGENTS.md:55-60`; `workers/agent-worker/main.ts:77-85`; `lib/agent-engine/edge/crm/mcp-tools.ts:1-22`; `lib/agent-engine/agent/inbound-turn.ts:3254-3260`. `lib/ai/runtime/agent.ts` declara-se `@deprecated`, fora do caminho quente, e proíbe novas features: `lib/ai/runtime/agent.ts:1-4`. Não confundir o helper de tools reaproveitado pelo engine com esse runtime legado.

## Testes e caracterização já existentes

- Legado/persistência: `lib/agrelli/journey/persisted-read-model.test.ts` caracteriza limites, truncamento, enriquecimento, ambiguidade e estatísticas amostrais; `app/app/journey/page.test.tsx` cobre estados da página; `JourneyRadarClient.test.tsx` cobre apresentação do Radar.
- DTO/fixture de grafo: `lib/agrelli/journey/read-model.test.ts` verifica schema/duplicidade/endpoints/cobertura; `lib/agrelli/journey/react-flow-mapper.test.ts` caracteriza a projeção para React Flow. Estes testes não demonstram consumo dos fatos persistidos pela página.
- FP360: `app/api/v1/acquisition/fingerprint/360/route.test.ts` cobre role, validação, tenant da sessão, cache e falha; `lib/agrelli/fingerprint/360/report.test.ts` cobre validação, RPC, DTO e tool MCP; `tests/invariants/agrelli-fingerprint-360.test.ts` e `tests/invariants/agrelli-fingerprint-360-pipeline.test.ts` são invariantes de banco/pipeline.
- UI FP360: `app/app/journey/fingerprint/explorer/page.test.tsx`, `app/app/journey/fingerprint/explorer/_components/TechnicalProfile.test.tsx` e `ExplorerFilters.test.tsx` caracterizam a página server-side e seus componentes de leitura/filtro.
- Nenhum teste foi executado por T00. Os caminhos de analytics e invariant dedicados indicados como futuros em `TASKS.md` não foram encontrados como implementação neste checkout: `lib/agrelli/journey/analytics/`, `app/api/v1/acquisition/journey/analytics/route.ts` e `tests/invariants/agrelli-journey-analytics.test.ts`.

## Conflitos de ownership e interfaces compartilhadas

- `app/app/journey/page.tsx` é consumidor ativo do read model legado e fronteira futura de T08; mudança nessa página precisa integrar contrato de T01/T06/T07 e preservar a leitura atual até substituição comprovada.
- `lib/agrelli/journey/read-model.ts` é contrato compartilhado entre T01 (semântica), serviço/API futuro e UI/IA. Congelar versão e campos antes de escritores paralelos.
- `lib/mcp/tools/acquisition-360.ts`, catálogo agregado e `lib/ai/runtime/tools.ts` são caminhos compartilhados por MCP e pelo adaptador in-process usado no engine canônico. `lib/ai/runtime/agent.ts` é legado deprecated, não o caminho canônico. Nova tool analítica precisa reconciliar nome/capacidade/catalogação com T06/T09; não duplicar handler ou afirmar disponibilidade por mera definição no catálogo.
- Uma futura migration teria arquivos compartilhados `supabase/migrations/`, `supabase/baseline.sql` e `supabase/migrations/MANIFEST.md`, com escritor único conforme `TASKS.md`; não há migration analítica nova neste escopo.
- `TASKS.md` propõe, ainda sem implementação observada, `lib/agrelli/journey/analytics/{contract,policy,query,result,evidence}.ts`, `app/api/v1/acquisition/journey/analytics/route.ts`, `tests/invariants/agrelli-journey-analytics.test.ts` e extensão de `lib/mcp/tools/acquisition-360.ts`. Esses destinos são proposta de execução, não estado entregue.

## Limites e self-review forense

- Baseline e referências são de checkout local com modificações preexistentes; não representam commit limpo, CI, produção ou runtime.
- Não li `.env*`, credenciais, PII ou payloads; não conectei banco, aplicação, MCP, IA ou browser; não conferi portas/processos; não executei testes nem comandos que mutem Git, dependências ou serviços.
- A lista de consumidores deriva de busca estática nos diretórios pertinentes e leitura dos caminhos citados; ausência em busca não prova ausência em código gerado, integração externa ou configuração de runtime.
- Há dois modelos distintos hoje: read model persistido legado realmente usado pela página e DTO versionado de grafo exercitado por fixture/mapper/testes. Não são evidência de equivalência semântica. FP360 possui rota/RPC/tool próprios e não foi encontrado wired ao grafo analítico versionado.
- Revisão final de referências, hash e diff cabe ao root antes de congelar o candidato para revisão independente.
