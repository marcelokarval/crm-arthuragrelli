# tests/e2e/

Playwright tests. Smoke + jornadas críticas.

## Suítes a criar

- `auth.spec.ts` — login com MFA, refresh, logout
- `tenant-isolation.spec.ts` — **GATE OBRIGATÓRIO**: cria 2 tenants e valida que A não vê dados de B em nenhum endpoint
- `lgpd.spec.ts` — data_request E2E (request → export entregue)
- `whatsapp-inbox.spec.ts` — recebe webhook simulado, vê na inbox em <2s via Realtime
- `kanban.spec.ts` — drag-drop entre stages (fractional indexing)
- `super-admin.spec.ts` — switch de tenant + audit log com `acting_as_platform_admin`

## Supabase local e links do Mailpit

Use um checkout descartável em Linux, com Docker isolado, Supabase CLI **2.117.0**,
pnpm e dependências instaladas. Comece sem `.env.local`, sem variáveis de produção
no shell e sem outro projeto ocupando as portas do Supabase. O `project_id` é o
mesmo em outros checkouts: se já houver uma instância ou volumes desse projeto,
use um ambiente limpo. Não reinicie nem apague uma instância compartilhada.

Na raiz do checkout, defina a porta **antes de iniciar o Supabase**. Mantenha o
mesmo `E2E_PORT` no shell até terminar o Playwright. O bloco ajusta `site_url`
apenas durante a inicialização e afasta as migrations antigas, como na
[CI](../../.github/workflows/e2e.yml). Execute em Bash e pare se algum passo falhar.

```bash
export E2E_PORT="${E2E_PORT:-3001}"
(
  set -euo pipefail
  [[ "$E2E_PORT" =~ ^[1-9][0-9]{0,4}$ ]] && (( E2E_PORT <= 65535 )) || exit 1
  reserva=$(mktemp -d .e2e-supabase.XXXXXXXX)
  cp -p supabase/config.toml "$reserva/config.toml"
  mv supabase/migrations "$reserva/migrations"
  restaurar() {
    mv "$reserva/config.toml" supabase/config.toml
    if [[ -d supabase/migrations ]]; then rmdir supabase/migrations; fi
    mv -T "$reserva/migrations" supabase/migrations
    rmdir "$reserva"
  }
  trap restaurar EXIT
  mkdir supabase/migrations
  sed -i "s|^site_url = .*|site_url = \"http://localhost:${E2E_PORT:-3001}\"|" supabase/config.toml
  grep -Fxq "site_url = \"http://localhost:${E2E_PORT:-3001}\"" supabase/config.toml
  supabase start
)
```

No banco novo, execute em ordem os blocos `run` de **Habilitar extensões exigidas
pelo baseline** e **Aplicar o baseline.sql** do workflow acima, com
`export RUNNER_TEMP="$(mktemp -d)"` em um shell de teste. O segundo bloco exige
GNU `csplit`, `cmp` e `psql` e aplica o SQL em uma única sessão com troca de papel.
Reinicie apenas o contêiner Realtime deste ambiente descartável e confirme que
está saudável. Depois gere o ambiente e o build:

```bash
pnpm e2e:env
pnpm e2e:build
pnpm exec playwright install chromium
pnpm exec playwright test tests/e2e/signup-journey.spec.ts tests/e2e/password-recovery.spec.ts --workers=1
```

O botão do e-mail deve levar a `http://localhost:<porta>/auth/confirm` com
`type=signup` ou `type=recovery` e um único `token_hash`. Preserve a confirmação
de e-mail e o endereço recebido. Se mudar a porta, repita a inicialização em um
ambiente descartável limpo, gere o ambiente e refaça o build. `pnpm e2e:env`
sozinho não altera o GoTrue já em execução. Para as demais jornadas, consulte os
[seeds por spec na seção 3](../../.claude/skills/deskcomm-contribuir/references/receita-e2e-local.md).
