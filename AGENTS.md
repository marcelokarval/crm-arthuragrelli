# AGENTS.md — CRM Arthur Agrelli

Instrução principal para qualquer agente trabalhando neste repositório. O CRM existente é a base técnica do dashboard próprio Agrelli; não há obrigação de preservar a experiência, o roadmap ou o posicionamento comercial do upstream. Preservar licenças, atribuições, segurança e integridade dos dados. Adaptar telas e fluxos conforme requisitos Agrelli, sem renomear pacote ou banco por inferência.

Quando coordenado por Hermes orchestrator: `governed_by: default/thor`.

---

## Objetivo do projeto

Construir o dashboard CRM/Admin Agrelli sobre a base existente para acelerar jornada, atendimento e operação comercial. CP permanece independente; integração por contratos, não imports entre repositórios. Reutilizar o que serve, adaptar o que os requisitos pedem e provar cada mudança. O posicionamento upstream em VISION/README não define automaticamente o produto Agrelli.

## Entrada e autoridade

1. Ler este AGENTS e o [índice documental](docs/index.md).
2. Para Agrelli, ler primeiro a [fase vigente](docs/agrelli/fase-1-escopo-recuperacao-e-sequencia.md), o [contrato Fingerprint](docs/agrelli/fingerprint-context-contract.md) e as [camadas de dados](docs/agrelli/camadas-de-dados-e-integracoes.md).
3. No workspace, consultar as instruções da raiz (`../AGENTS.md`) e a governança transversal (`../agrelli-governance/README.md`). São referências do workspace, não dependências de build de um clone isolado.
4. ADR aceito e contrato proprietário prevalecem sobre resumos. Este arquivo rege a atuação dos agentes e convenções internas; não sobrepõe ownership ou contratos transversais. Conflito normativo exige decisão explícita, não escolha silenciosa.
5. Ler specs, regras de negócio e mapas da área afetada; [estado atual](docs/current-state.md), [lacunas de testes](docs/harness-audit.md) e [threat model](docs/threat-model.md) são evidências a reconciliar com código, não garantias permanentes.
6. Para serviços, canais e execução assíncrona Agrelli, ler o [SDD de infraestrutura](docs/agrelli/infraestrutura/SDD.md) e o [runbook do develop](docs/runbooks/agrelli-develop.md). A stack upstream não é uma lista de serviços autorizados para Agrelli.

O antigo documento de instruções específico de Claude foi consolidado aqui. Não há leitura obrigatória ou dependência de Claude no fluxo atual. Não inventar regra de negócio, SLA, número ou comportamento; distinguir implementado, proposto e comprovado. Contagens e branch protection devem ser medidas, não copiadas de relatórios antigos.

## Referências de leitura obrigatória por escopo

Estas referências complementam a raiz. Ler antes de atuar na área afetada; os caminhos irmãos são fontes externas condicionadas ao workspace completo. Se não estiverem disponíveis, sinalizar a lacuna e não inferir o contrato transversal.

| Escopo | Ler |
| --- | --- |
| Stack, estrutura, comandos e CI | [Runtime do repositório](docs/agent-references/repository-runtime.md) |
| Marca, identidade Analítica, shell e navegação | [Branding e navegação](docs/agent-references/branding-and-navigation.md) |
| FP360, aquisição, camadas e integrações Agrelli | [Camadas Agrelli](docs/agent-references/agrelli-data-layers.md) |
| Verificação, QA Visual, testes, workspace local e evidência | [Validação e QA](docs/agent-references/validation-and-local-qa.md) |
| WhatsApp e mensageria | [Canais](docs/agent-references/channels.md) |
| Modelagem e anti-patterns | [Modelagem](docs/agent-references/data-modeling.md) |
| Migrations & Banco | [Migrations](docs/agent-references/database-migrations.md) |
| Packaging, Compose, instalação e publicação | [Packaging](docs/agent-references/packaging.md) |
| Roteamento de skills embutidas | [Guias](docs/agent-references/skill-routing.md) |

**Roteamento atual de engenharia:** usar OpenSpec + schema `superpowers-bridge` + Superpowers. A [entrada por domínio](docs/index.md#execução-agrelli-no-openspec) liga a reconstrução de contratos às mudanças ativas; `tasks.md` mantém estado e `plan.md` detalha microcontratos. Quadros anteriores preservam IDs, autorizações e evidência, sem atualização concorrente.

## Stack de origem

Next.js 16 · React 19 · TypeScript 6 · Tailwind 4 · Zod 4 · Vitest 4 · Playwright 1 · Sentry 10. A [referência de runtime](docs/agent-references/repository-runtime.md) detalha os consumidores de origem. O [ADR de destino](docs/agrelli/plataforma/ADR-PGLITE.md) escolhe somente PGlite para o desenvolvimento da plataforma; não exige outro servidor nem comprova a migração do CRM.

`pnpm gov:verify` inclui `lint:role-rank` mas não `test:db` nem `test:e2e`. Aplicar os gates da referência de validação conforme as superfícies afetadas.

## Padrões de código (observados no repo, não inventados)

- **Route handler:** valida input com Zod → guard (`requireRole` / `requirePlatformAdmin` /
  secret) → query com `organization_id` explícito → `audit()` se mutação → `ok()` / `fail()`.
- Erro: `fail(code, message, status)` com código de `lib/api/errors.ts`. Nunca `throw` cru na borda.
- JSON **snake_case** na API. Dinheiro em `_cents` + `currency`. Datas ISO-8601 UTC.
- Log: `lib/logger.ts` (estruturado). **`console.log` é proibido** em código merged.
- Testes ao lado do código (`lib/foo/bar.test.ts`) ou em `tests/{unit,api,invariants,e2e}/`.
- Comentários em PT-BR são a norma neste repo — mantenha o idioma do arquivo que editar.

**Limite de aquisição:** a regra de reenvios por `requestId` abaixo refere-se ao v1. No FP360, cada chegada do CP exige evidência explícita, distinta do evento do provider; replay não cria chegada. A retenção criptografada privada não amplia projeções. CAPI pós-formulário requer decisão G5 e autorização específica. Ler a [referência de camadas](docs/agent-references/agrelli-data-layers.md) para os grãos e a proveniência.

### Fronteira operacional atual — jornada pré-Typeform
- **Permitido agora:** Fingerprint, origem/UTM/campanha/criativo, página VSL2 e página do formulário. A visualização pode mostrar pseudônimo técnico, dispositivo/browser, geografia aproximada, rede/risco e atribuição minimizada.
- **Proibido sem novo pedido humano explícito:** importar respostas Typeform; criar ou alterar `public.contacts`, `application.applications`, CRM leads ou conversas; revelar PII em UI, logs, screenshots, prompts ou ferramentas; disparar CAPI, WhatsApp, SMS, e-mail ou qualquer entrega externa.
- **Typeform nesta fase:** é somente uma fonte futura documentada. Pode-se auditar contrato/metadata sem persistir respostas, pessoas ou qualificações.
- **Identidade técnica:** `visitor_identity_id` identifica navegador/dispositivo no provider; não é uma pessoa. A UI não chama pseudônimo de lead/contato antes de identidade humana resolvida e autorizada.
- **Reenvios de analytics:** mesmo `requestId` é enriquecimento progressivo, não nova visita. Conservar fato original e registrar revisão/patch; nunca dobrar métrica de página por reenvio.

## Diretórios e arquivos SENSÍVEIS

- **`supabase/baseline.sql`** — é o que o `install.sh`/`update.sh` do self-host aplicam.
  Toda mudança de schema tem que aparecer aqui **como apêndice idempotente**, senão
  não chega em quem instalou. Ver [Migrations & Banco](docs/agent-references/database-migrations.md).
- **`supabase/migrations/*.sql` já aplicadas** — nunca edite. Corrija com migration nova.
- **`lib/supabase/admin.ts`** — service role **bypassa RLS**. Toda
  query precisa filtrar `organization_id` manualmente, resolvido de fonte confiável
  (cookie/JWT/webhook secret/path token), **nunca do body**.
- **`lib/auth/public-paths.ts`** — adicionar path aqui remove a checagem de auth de borda.
  Só com guard próprio dentro da rota.
- **`.env*`** — não abra, não copie valor, não logue. Só `.env.example` é template.
## Arquivos GERADOS — não editar à mão

- `lib/database.types.ts` (gerado do schema Supabase)
- `graphify-out/` (grafo de conhecimento; regenerado por `/graphify .`)
- `pnpm-lock.yaml`, `tsconfig.tsbuildinfo`, `next-env.d.ts`, `.next/`

## Convenções técnicas preservadas da base

Estas regras protegem a implementação existente; não impõem o posicionamento comercial ou roadmap do upstream ao Agrelli. Antes de alterar comportamento de domínio, ler a spec e os testes proprietários.

### Multi-tenancy, API, RBAC e MFA

- Tabela tenant-aware exige `organization_id`, FK e RLS pelo padrão `fn_user_org_ids()`; testar isolamento entre duas organizações. Joins tenant-aware também exigem escopo explícito. Service role não é exceção ao isolamento.
- Roles do tenant: `viewer` < `agent` < `manager` < `admin`; administrador de plataforma é transversal. Usar guards e hierarquia canônicos, não comparações ad hoc.
- MFA: política de exigir cadastro e prova do fator na sessão são distintas. Consultar `lib/auth/politica-mfa.ts`; `mfaEmDivida()` exige prova de quem já possui fator, mesmo se a política não obriga cadastro. Remover o próprio fator exige `aal2`.
- REST versionada usa wrappers `{ data, meta? }` / `{ error: { code, message, details? } }`, cursor opaco conforme contrato, `X-Request-Id` e headers de rate limit quando aplicáveis. Não afirmar cobertura universal sem verificar o handler.
- Mensagens/eventos externos precisam de unicidade por organização e identificador externo, tratamento de `23505`, replay e consumidor real. `Idempotency-Key` e seu TTL devem seguir o contrato da rota; documentação não prova implementação em todos os POSTs.
- Trigger Postgres nunca faz HTTP: registra evento em `event_log`; worker executa o efeito externo, com retry e idempotência.

### Auditoria e LGPD

- Mutação relevante bem-sucedida emite auditoria; cron sem efeito não deve fabricar mutação, mas cron com efeito deve auditar. Gate: `tests/unit/cron-audita-so-quando-ha-efeito.test.ts`.
- Falha de auditoria deve gerar alerta sanitizado sem ocultar a falha; não inventar arquivamento cold/S3. Retenção está em `lib/retencao/politica.ts` e no cron de retenção; expurgo autorizado deve respeitar o piso da função, sem seletor arbitrário de pessoa/organização, e registrar a própria execução.
- Ao provar append-only, inspecionar também `TRUNCATE`, além de UPDATE/DELETE e RLS. A documentação herdada registrava grants de TRUNCATE; não declarar imutabilidade absoluta sem conferir privilégios reais.
- LGPD: preferir anonimização, preservar timestamps/histórico permitido e propagar redação a contato, conversas, mensagens, mídia e atividades conforme contrato. Anonimização é irreversível (`lgpd_anonymization_irreversible`).
- A base documenta data request D+7 e redact D+15, além de eventos `lgpd.data_request_received`, `lgpd.export_generated`, `lgpd.redact_executed`, `lgpd.consent_changed`; confirmar regras proprietárias antes de prometer SLA ou operar dados. Este guia não autoriza exportação/expurgo de pessoas reais.

## Regras de segurança

- Sempre `getUser()` no backend. **Nunca `getSession()`** (confia no cookie sem revalidar).
- API key/token **nunca** em query string — só header. Plaintext do bearer é mostrado
  **uma vez**; no banco só hash SHA256.
- HMAC de webhook com `crypto.timingSafeEqual`. Fail-closed quando o secret falta.
- Nunca logue segredo, token, CPF, telefone ou e-mail. Sentry tem `beforeSend` que
  higieniza — não confie nele como única camada.
- Não commite screenshot/dump com dado real de cliente.

## Critério de conclusão — Definition of Done

- Typecheck, lint e testes pertinentes verdes. Relatar comandos, escopo e limitações; teste focado não equivale à suíte inteira.
- RLS/isolamento entre dois tenants provados quando afetados; inputs externos validados com Zod, guard/RBAC e rate limit adequados à superfície.
- Mutação relevante auditada, sem logs de segredo/PII ou `console.log` esquecido.
- Variável nova declarada em `lib/env.ts` e no template de ambiente correspondente, sem copiar valores reais; respeitar autorização para editar arquivos protegidos.
- Contratos/specs e afirmações documentais do comportamento alterado reconciliados com código; não refazer toda a documentação por inferência.
- Schema: migration nova, apêndice idempotente no baseline, MANIFEST e tipos regenerados quando aplicável; prova install/update em banco descartável autorizado.
- UI/fluxo: prova pelo navegador com conta sintética, trace/screenshot sem PII, erros/estados vazios e navegação verificados.
- Living System Checklist em `docs/doctrine/sistema-vivo.md`: entrada, consumidor, saída, tela, atividade/log, mecanismo anti-morte e laço de retorno nomeados por artefatos concretos; mapa em `docs/architecture/` atualizado quando aplicável, com conexões reais.
- Tela nova declarada em `lib/navigation/registry.ts` ou exceção justificada em `tests/unit/navegacao-completude.test.ts`.
- Packaging/kit alterado: provar atualização de instalação existente e executar `pnpm test:shell`; nada de serviço de produção somente `build:`.
- Se muda experiência distribuída ao operador, fragmento em `.changes/` conforme `docs/doctrine/versionamento.md`; conferir com `pnpm release:conferir`. Não publicar release, commit ou push sem pedido.

O gate de schema acima se aplica à origem Supabase. Para o destino PGlite, seguir a [validação por persistência](docs/agent-references/validation-and-local-qa.md#validação-por-persistência); mudanças que afetam os dois caminhos exigem as provas pertinentes de ambos.

Os [guias embutidos](docs/agent-references/skill-routing.md) seguem a fonte `.agents/skills/` e o espelho Claude. Acione `deskcomm-instalar`, `deskcomm-cliente-novo`, `deskcomm-metricas`, `deskcomm-prompt`, `deskcomm-contribuir`, `deskcomm-doutrina` e `sistema-vivo` conforme a tabela e o escopo de cada guia.

## Regra final — não invente

Este repositório tem PRDs, specs, regras de negócio e doutrina escritos
(`docs/prd/`, `docs/specs/`, `docs/business-rules/`, `docs/doctrine/`).
**Nunca invente regra de negócio, número, SLA ou comportamento de produto.**
Se a regra não está escrita, diga que não está e pergunte — não preencha a lacuna com
suposição plausível. Ao documentar, marque o que é `CONFIRMADO` (provado por código) e o
que é `INFERIDO`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Jornada Agrelli — especificação e skill proprietárias

Para cockpit, canvas React Flow, investigação de trajetórias, perguntas padrão ou IA evolutiva da Jornada, ler [pacote PRD/SDD](docs/agrelli/jornada-aquisicao/README.md) e a [skill local](.agents/skills/agrelli-jornada-aquisicao/SKILL.md). Conversa exploratória, análises padrão e evolução autorizada de templates coexistem. A skill orienta desenvolvimento; não concede permissões ao runtime do produto. A formalização não amplia a autorização operacional de fontes, contatos ou produção.

Retomar pelo [OpenSpec ativo da Jornada](openspec/changes/concluir-jornada-aquisicao/tasks.md), preservando os limites dos contratos J de origem. Para identidade e navegação, usar as [tarefas ativas Analítico](openspec/changes/concluir-identidade-analitica/tasks.md) com DESIGN e o SDD aplicável.
