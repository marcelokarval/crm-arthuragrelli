# Jornada real — entrega local

Target: AGX Media LLC, organization 3388ae94-50bd-4aaa-b17d-87d4b52d9fbf. Dashboard 3020; CP V2 3021 preservado.

## Entregue e observado
100 eventos reais GET Fingerprint /events/search, 91 visitors pseudonimizados, 4 paths, 100 source records import_mode=true e 100 FP observations. Sem payload bruto/PII nos artefatos. 93 eventos têm campanha pseudonimizada. Janela observada 2026-09-11T13:16:37Z–2026-09-14T01:48:48Z; recorte limitado, não histórico integral.

Paths: /aplicacao-vsl-v2 78; /inscrever-wh-td-v1 11; /aplicacao-form-v2 7; /checkout-wh 4. Inclui outras rotas observadas explicitamente, sem afirmar que checkout pertence ao funil pré-Typeform. Seis transições VSL→form observadas; sem inferir sessão/dwell/watch.

In-transaction replay do mesmo lote confirmou contagens estáveis segundo importer receipt. Root SQL independente confirmou100/91/4 e sources100/import100. Outbox2, Contacts1, leads1, messages0 antes/depois: nenhuma alteração nessas tabelas. Isso não é auditoria exaustiva de todo efeito possível.

## Interface
Análise→Jornada de aquisição no catálogo/sidebar. Página autenticada consulta events por activeOrg, read-only loopback PG, última revisão por ocorrência/event type, cap500. Sem fixture fallback. Grafo observado + timeline, campanha tokenizada; não são nomes de campanhas Meta.

## Provas
Browser Chromium desktop: UI login de viewer local dedicado→clique real sidebar→4 nós/1 aresta rótulo6/100 linhas/métricas100,91,4,0. Zero console/page errors e zero HTTP local>=400. Rede externa bloqueada na prova; nenhuma tentativa HTTP externa,1 WS bloqueado. Usuários de prova removidos com readback. Ver [registro da prova](agrelli-local-browser/proof.json), [captura desktop](agrelli-local-browser/journey-desktop.png) e [captura com dados](agrelli-local-browser/journey-populated-desktop.png). Screenshot inspecionado pelo root, graph renderizado.

22 testes focados passaram; typecheck e diff-check passaram. HTTP login3020=200, CPV2 3021=200. Serviços gerenciados mantidos em execução. Sem commit/push/deploy.

## Limites
Lote real limitado Fingerprint, não import completo Baserow; importador manual explícito, não ingestão contínua. Não mede watch/dwell sem telemetria. Outros tenants mostram vazio. Prova desktop focal, não matrix responsive/full E2E. Bootstrap local aditivo de quatro tabelas sem cadeia completa/projection downstream; revisar convergência de schema antes de qualquer release.
