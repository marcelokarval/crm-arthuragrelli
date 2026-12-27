# Operação do develop Agrelli

Fonte de direção: [SDD de infraestrutura](../agrelli/infraestrutura/SDD.md).
Data do levantamento: 2026-10-03. Conferir estado vivo antes de operar.

**Runbook da instalação local de origem.** Serviços, comandos de implantação e checks abaixo registram o recorte de 2026-10-03, inclusive `srh`; não são instruções de setup ou prova de processos ativos. Para o destino, seguir [DEV nativo em PGlite](../agrelli/plataforma/README.md#dev-nativo-em-pglite) e [provas de composição](../agrelli/plataforma/TESTES.md#contratos-e-recuperação-no-pglite): reaproveitar o dashboard sem importar contas ou dados. O recibo não autoriza iniciar outro banco/Redis, ativar canais ou migrar a origem.

[Diagnóstico e correções dos logs de boot](../agrelli/infraestrutura/diagnostico-boot-2026-10-03.md): opt-out Sentry, origens HMR, avisos de capacidades e requisições automáticas da Inbox.

## Serviços e configuração

| Item | Configuração local |
|---|---|
| CRM dev | host, porta 3020; já existente, não iniciar outro servidor |
| Supabase CRM | stack CLI `deskcomm-crm`; API 54321, Postgres 54322, Studio 54323 |
| Redis existente | serviço Swarm `redis_redis`, porta 6379, senha obrigatória |
| Rede Redis | overlay existente `portainer_agent_network` |
| srh | stack Portainer `agrelli-crm-srh`, serviço `agrelli-crm-srh_srh` |
| API Redis REST | `http://127.0.0.1:8079` para o CRM no host |
| Base lógica Redis | DB 14, reservada aos contadores/debounce do CRM |
| WAHA / WaCalls | desativados, sem implantação ou credenciais neste develop |
| Worker / scheduler | não implantados por esta operação; estado deve ser provado separadamente |

O `srh` publica :8079 em modo host no nó `marcelo-karval-X99`; isso não restringe
a porta ao loopback. O template está em
[srh-dev.stack.yml](../../docker/agrelli/srh-dev.stack.yml).

## Credenciais e implantação

Portainer local: `http://127.0.0.1:9000`, endpoint `primary` (ID 1 no levantamento).
Usar somente `PORTAINER_LOCAL_URL` e `PORTAINER_LOCAL_API_TOKEN` da fonte privada
autorizada pelo proprietário. As chaves chamadas `PROD` não pertencem a esta operação.

No Portainer, implantar o template como stack Swarm `agrelli-crm-srh` com:

- `SRH_TOKEN`: mesmo valor de `UPSTASH_REDIS_REST_TOKEN` do `.env.local` do CRM;
- `SRH_CONNECTION_STRING`: URI Redis autenticada, host `redis`, porta 6379, DB 14.
  Codificar corretamente a senha para URI. Não copiar a conexão sem senha do
  Compose upstream, pois ela descreve outro Redis.

O CRM mantém `UPSTASH_REDIS_REST_URL=http://127.0.0.1:8079`. Alterações no template
devem atualizar a stack existente, nunca criar duplicatas. Consultar as variáveis
privadas pela API sem imprimi-las. A imagem fica no armazenamento padrão do Docker;
Portainer mantém a definição da stack. Este serviço não cria volumes ou banco.

## Verificação e recuperação

- Confirmar stack ativa, uma réplica e digest efetivo; verificar restart/OOM.
- PING via POST autenticado na raiz HTTP, corpo `["PING"]`.
- Exercitar `@upstash/redis` da instalação do CRM: INCR/EXPIRE/TTL, SET NX EX e GET;
  usar chave única `agrelli:smoke:<uuid>` e apagá-la ao final.
- Conferir que a chave existe na DB 14 durante o smoke e não na DB 0.
- Conferir `/api/v1/health`: Supabase e Redis `ok`; WAHA pode continuar
  `degraded/nao_configurado`, conforme canal desativado no SDD.
- Falha do smoke: inspecionar somente o `srh`, conferir token/rede/autenticação/DB
  e interromper o rollout. Para reversão de primeira implantação, remover apenas
  a stack `agrelli-crm-srh` pela API/UI Portainer; preservar `redis`, volumes e dados.

Não usar `FLUSHDB`, `FLUSHALL`, `docker system prune` ou remoção de volumes.
Não instalar WAHA para tornar um health global verde. Não iniciar worker/scheduler
como efeito colateral de corrigir Redis.

## Evidência desta implantação

Verificada localmente em 2026-10-03:

- Portainer local: stack ID 33, `agrelli-crm-srh`, endpoint 1, ativa.
- Serviço `agrelli-crm-srh_srh`: uma réplica em execução, imagem efetiva pelo
  digest `sha256:5b0bb9239fce53abf87b2018a7a0deb9ec7bd900c5360738fe5fbeeb426f9150`.
- Imagem no Docker: 99.993.439 bytes (aproximadamente 95 MiB); sem volume próprio.
  Limite de RAM 512 MiB, `ERL_FLAGS=+S 2:2`, até três tentativas de reinício por
  janela de 60 s. A primeira configuração com 128 MiB sofreu OOM no boot; foi
  substituída por esta configuração, sem modificar o Redis compartilhado.
- Smoke pelo `@upstash/redis` instalado no CRM: PING/PONG, INCR de 1 para 2,
  EXPIRE/TTL, SET NX EX, rejeição da segunda aquisição e JSON roundtrip aprovados.
  Readback direto confirmou chave na DB 14 e ausência na DB 0.
  As duas chaves sintéticas foram removidas; zero chaves de smoke restantes.
- Health em 2026-10-03T14:51:52Z: Supabase `ok`, Redis `ok`, WAHA
  `degraded/nao_configurado`; status agregado `degraded`, coerente com a rota
  herdada e a decisão de canal. Isso não prova login/browser, worker, scheduler
  ou integração Chatwoot.

O `.env.local` já apontava para :8079 e não precisou de alteração ou restart do
CRM. Só o serviço srh foi criado/ajustado. Não houve migração de banco, envio
externo, backup, segunda instância Redis ou alteração de serviços compartilhados.
