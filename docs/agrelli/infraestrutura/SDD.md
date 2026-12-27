# SDD — serviços, canais e execução Agrelli

> **[DEV nativo em PGlite](../plataforma/README.md#dev-nativo-em-pglite)** — O dashboard nunca esteve em produção; não há dados ou contas a importar. O [serviço de dados](../plataforma/SDD.md#contrato-de-persistência-comum) é o proprietário único do volume na pasta do projeto e serve a DataPort pelo socket Unix privado. Topologia, filas Postgres e verificações Supabase/Redis/srh abaixo descrevem a origem e não preparam o destino. Preservar a separação de processos e a direção dos canais.

Data: 2026-10-03. Owner: CRM Arthur Agrelli.
Status: direção aprovada pelo proprietário nesta sessão; implantação por capacidade
comprovada separadamente no [runbook de develop](../../runbooks/agrelli-develop.md).

## Escopo e autoridade

Este documento registra a direção Agrelli para infraestrutura do CRM e suas
fronteiras. Complementa o [AGENTS](../../../AGENTS.md), o
ADR de projetos independentes (`agrelli-governance/architecture/decisions/0001-deskcomm-centered-independent-projects.md`)
e o system of record (`agrelli-governance/architecture/system-of-record.md`), fontes do workspace pai que não acompanham o clone isolado.
Não altera contratos entre owners nem autoriza contatos, importações ou mensagens
externas. Catálogo de ferramentas disponíveis não é lista de dependências ativas.

## Decisões de canais

- DataCrazy é a ferramenta utilizada atualmente. Seu papel transitório precisa
  de contratos próprios de integração; esta decisão não prova sincronização ativa.
- Chatwoot é o destino aprovado para a ferramenta de atendimento/mensageria,
  conforme a evolução do CRM. Sua adoção não substitui o CRM analítico Agrelli
  nem toma posse de sua persistência. Supabase/Postgres é a origem; o [ADR](../plataforma/ADR-PGLITE.md) governa o destino PGlite do CRM. A base de Chatwoot é independente.
- WAHA e WaCalls não são usados pela operação Agrelli e ficam desativados.
  Não instalar instâncias, exigir credenciais, ativar profiles, ligar watchdogs
  ou tratar esses serviços como requisito de readiness do develop Agrelli.
  Adaptadores herdados permanecem no checkout; existência de código não significa
  ativação. Reativação exige nova decisão explícita do proprietário.
- Evolution e outras ferramentas do catálogo histórico não são substitutos
  implicitamente autorizados de Chatwoot. A migração futura exige contrato,
  capacidade, idempotência e prova do canal.

## Topologia de develop da origem

```text
CRM Next.js (host :3020)
  ├── Supabase API → Auth / PostgREST / Realtime / Storage → Postgres
  └── HTTP :8079 → srh (Portainer/Swarm) → Redis compartilhado :6379 / DB 14

Serviços de execução independentes, quando implantados:
  worker → filas/eventos persistidos no Postgres → adaptadores contratados
  scheduler → endpoints internos autenticados → rotinas periódicas

Canal atual: DataCrazy. Canal destino: Chatwoot (integração a implementar/provar).
```

Redis é infraestrutura compartilhada já existente. O CRM usa o cliente
`@upstash/redis`, portanto depende de uma interface REST compatível: `srh`
traduz esse protocolo para o Redis existente, com autenticação própria em cada
trecho. Não criar outro Redis para resolver essa conexão. A base lógica 14 fica
reservada ao CRM; essa separação de chaves não substitui ACL nem isolamento de
instâncias. Redis não recebe fatos canônicos de visitante, Application ou Contact.

O `srh` utiliza imagem upstream fixada pelo digest do Compose existente. O template
de implantação fica em [docker/agrelli/srh-dev.stack.yml](../../../docker/agrelli/srh-dev.stack.yml).
Portainer mantém variáveis privadas de implantação; templates, SDD e evidências
nunca contêm senhas ou tokens. A publicação host de :8079 atende ao processo
local do CRM e pode escutar em interfaces além do loopback, como :6379 no develop.
Não registrar essa topologia como restrita a localhost.

## Serviços separados: responsabilidades e contratos

Os estados de implantação e consumidores abaixo pertencem à origem. Para o destino, Redis é opcional para contadores transitórios, não autoridade de sessões ou recibos; ver [componentes e comunicação](../plataforma/SDD.md#componentes-e-comunicação). A [transição futura de canal](../plataforma/TRANSICAO.md#transição-futura-por-rota-de-canal) não depende de corte de banco.

| Componente | Responsabilidade | Estado da direção |
|---|---|---|
| CRM/API | autenticação, autorização, contratos e UI analítica | existente |
| Supabase/Postgres | fatos duráveis, RLS, read models, filas e auditoria | existente |
| Redis + srh | contadores com TTL e debounce | implantação local neste recorte |
| Worker | consumir trabalho persistido, executar capacidade e registrar resultado | separação aprovada; runtime próprio requer prova |
| Scheduler | acordar rotinas no horário e solicitar execução autenticada | separação aprovada; agendamento ativo requer prova |
| DataCrazy/Chatwoot | integração por adaptadores e fronteiras de canal | direção aprovada; integração não comprovada neste recorte |

A separação de processos permite conectar novas capacidades sem colocar todos os
laços de execução no servidor HTTP. Não significa criar um serviço por função nem
duplicar regras de negócio. Cada serviço precisa de owner, contrato versionado,
credencial mínima, health/readiness, limites de recursos e recibo de execução.

- O scheduler agenda; o worker executa. O agendamento não confirma que o trabalho
  ocorreu. Execução registra tentativa, resultado, erro e próximo passo.
- Filas duráveis continuam no Postgres existente (`event_log`/`job_queue`), conforme
  seus contratos. Não introduzir RabbitMQ, Celery ou BullMQ apenas porque estão
  disponíveis no servidor.
- Cada efeito tem um consumidor responsável. No checkout, `workers/agent-worker/main.ts` ignora `AGENT_DISPATCH_CONSUMER=native` e inicia o drain do engine. O cron de `event_log` é uma entrada separada, com claim próprio; esse mesmo entry point ainda inclui um loop de agendamento. A separação do scheduler no destino requer prova de execução e ausência de efeito duplicado.
- `external` é modo de despacho por organização: pode reconhecer o evento sem enfileirar turno local. Não equivale à admissão em outro executor. No [contrato-alvo de agência](../plataforma/HERMES.md#responsabilidades-e-identidade), somente o atendimento de Yasmim segue direto via OpenChamber/OpenCode, sem Hermes, OpenBot ou fallback; as demais rotas mantêm seus executores, com gateway e Thor/default onde Hermes governa. O CRM mantém obrigação e recibos correlacionados, sem segundo executor por timeout. A prova de admissão durável, isolamento e recuperação da interface direta é pendente no piloto privado, sem envio.
- Preservar claim atômico, idempotência, retry/backoff, recuperação de trabalho
  abandonado e rastreio por organização. Trigger Postgres não faz HTTP.
- Um serviço não grava diretamente em tabelas de outro owner. CP, tracking e
  Chatwoot integram por HTTP/eventos/RPCs contratados.
- LLM pode propor capacidades e templates; só executa capacidades autorizadas e
  schemas validados. Não redefine autorização, métricas ou ownership.

## Readiness e efeitos permitidos

Readiness da instalação de origem é por capacidade: Supabase para persistência/login; Redis REST para
contadores distribuídos; worker para execução assíncrona; scheduler para rotinas;
canal para atendimento. Um check global não prova todos esses fluxos.

WAHA ausente aparece como `degraded/nao_configurado` na rota herdada de health;
isso é coerente com o canal desativado e não deve motivar sua instalação. Um Redis
configurado com conexão recusada é falha a corrigir. Fallback em memória não é
prova de rate limit distribuído.

Novos workers e schedulers são uma direção arquitetural, não autorização para
ativar todas as rotinas existentes. Persistir Typeform, promover pessoas/leads ou
disparar entregas externas continua sujeito à [fase vigente](../fase-1-escopo-recuperacao-e-sequencia.md).

## Provas exigidas

Provas da implantação local de origem, com alcance no [recibo datado](../../runbooks/agrelli-develop.md#evidência-desta-implantação). Para o destino, seguir a [estratégia de testes PGlite](../plataforma/TESTES.md#contratos-e-recuperação-no-pglite).

1. Template renderizado sem segredos e somente serviços autorizados.
2. Readback no Portainer, imagem efetiva, réplicas, rede e portas.
3. PING autenticado e smoke pelo SDK real do CRM (TTL, contador, SET NX).
4. Readback do Redis na DB reservada; remover exclusivamente chaves de smoke.
5. Health do CRM, sem confundir canal desativado com falha do Redis.
6. Registrar limites e reversão seletiva; não apagar Redis compartilhado ou volumes.

Esta alteração não executa migração de banco, refatoração de filas, implantação
de worker/scheduler nem migração de atendimento para Chatwoot.
