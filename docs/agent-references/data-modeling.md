# Referência normativa do CRM — data-modeling

Parte de [AGENTS.md](../../AGENTS.md); ler antes de atuar no escopo indicado na raiz. Não concede novas permissões. Paths em crases e comandos continuam relativos à raiz do repositório. Remissões herdadas a outras seções de AGENTS seguem sua tabela de leitura obrigatória.

### Modelagem e anti-patterns

- Aplicar DIRC antes de adicionar campo: duplicar, integrar por FK, referenciar ou calcular. Toda duplicação precisa de fonte de verdade; nada de inferir FK por nome/e-mail.
- Preservar `position_in_stage numeric` com fractional indexing e `external_id` nullable para outbound ainda sem ID externo.
- Preferir `text` + CHECK a enum fechado, respeitando colunas deliberadamente abertas a vocabulário legado, como `crm_lead_activities.type`. Nelas usar constante compartilhada no TypeScript; não adicionar CHECK sem migração compatível. Gate: `tests/invariants/vocabulario-banco-x-typescript.test.ts`.
- `tags text[]` com GIN; `custom_fields jsonb` com schema declarativo e validação central; vocabulário de pipeline configurável. Não fazer UI depender de paths JSON sem contrato.
- Proibidos: evento sem consumidor, cascata que perde histórico, polimorfismo sem vocabulário comum, sincronização por cron quando a fonte exige mecanismo transacional/realtime, source of truth duplicada e HTTP dentro de trigger.
- Tailwind 4 é CSS-first em `app/globals.css`: tokens, `@theme inline` e `@source`; não criar `tailwind.config.ts` por hábito.

