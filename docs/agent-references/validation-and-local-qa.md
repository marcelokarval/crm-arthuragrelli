# Referência normativa do CRM — validation-and-local-qa

Parte de [AGENTS.md](../../AGENTS.md); ler antes de atuar no escopo indicado na raiz. Não concede novas permissões. Paths em crases e comandos continuam relativos à raiz do repositório. Remissões herdadas a outras seções de AGENTS seguem sua tabela de leitura obrigatória.

## Validação por persistência

Docker, `pnpm test:db`, baseline e tripla de migration dos itens 3, 5 e 6 abaixo são gates da origem Supabase, detalhados em [Migrations & Banco](database-migrations.md). Para o destino, seguir o [ADR PGlite](../agrelli/plataforma/ADR-PGLITE.md) e a [matriz de verificação](../agrelli/plataforma/TESTES.md#camadas-de-verificação), incluindo as provas de instalação, atualização e reabertura no [PGlite persistente](../agrelli/plataforma/TESTES.md#contratos-e-recuperação-no-pglite). Não exigir Docker ou servidor PostgreSQL separado para qualificar o destino. Quando a alteração afetar origem e destino, preservar as provas pertinentes de ambos. Typecheck, lint, suites pertinentes, isolamento e evidência de navegador seguem exigidos conforme a superfície.

Para distinguir prova sintética por capacidade, devolução de recibos e prova visual, consultar a [paridade Plataforma → Jornada → Identidade](../agrelli/jornada-aquisicao/README.md#paridade-por-capacidade). O dimensionamento G2 está rotulado como referência futura na [matriz PGlite](../agrelli/plataforma/TESTES.md#contratos-e-recuperação-no-pglite).

## Como validar uma alteração

1. `pnpm typecheck` e `pnpm lint` zerados.
2. `pnpm test:unit` verde.
3. Tocou schema/RLS/tabela tenant-aware → `pnpm test:db` (sobe Postgres efêmero via Docker,
   aplica `baseline.sql` em modo install **e** update, roda os invariantes).
4. Tocou UI ou fluxo de usuário → `pnpm test:e2e` com evidência visual. **`curl` não conta**
   como prova de UX (seção QA Visual deste arquivo). Usar ambiente isolado e autorizado.
5. Mudou schema → migration versionada em `supabase/migrations/` **+** apêndice idempotente
   em `supabase/baseline.sql` **+** linha em `supabase/migrations/MANIFEST.md`. Os três juntos.
6. Criou função em `public` → `revoke execute on function ... from public, anon;` e depois
   `grant` só a quem precisa. São **duas** origens de `EXECUTE` e revogar uma só deixa a
   função exposta como RPC alcançável pela anon key. Ver [Migrations & Banco](database-migrations.md).

## Testes e limites da evidência

- `pnpm test:unit` alcança também testes co-localizados em `app/`, `lib/`, `components/` e `hooks/`; executar só `tests/unit/` não é executar a suíte. `vitest.config.ts` exclui invariantes, E2E e jornadas Playwright.
- Preservar log completo e exit code; conferir o resumo do runner. Ausência de linhas `FAIL` em saída filtrada não prova sucesso. Se o reporter omitir detalhes, repetir com `--reporter=verbose`.
- `tests/setup/vitest.setup.ts` carrega ambientes locais; evitar testes com serviços reais por acidente. Para gates documentais puros, usar configuração isolada sem esse setup e sem leitura de segredos; declarar esse recorte no relatório.
- Redis configurado mas indisponível pode causar timeout em testes de rate limit. Diagnosticar dependência, não enfraquecer asserções. Fallback em memória não equivale a limite distribuído.
- Invariantes de banco usam `vitest.db.config.ts` e `scripts/test-db.sh`; E2E usa Playwright. Só rodar em ambiente isolado autorizado, nunca resetar o banco ativo para obter um verde.
- Verificar idempotência, rate limit e isolamento no handler concreto: um contrato documentado não significa implementação universal.
- Estado e lacunas: [harness](../../docs/harness-audit.md), [estado atual](../../docs/current-state.md), [threat model](../../docs/threat-model.md). Reconciliar afirmações antigas com código e evidência da tarefa.

## QA Visual e execução local segura

- UI/fluxo precisa de prova frontend com conta sintética em ambiente isolado autorizado, não só HTTP 200 ou curl. Medir layout com DOM/computed style; guardar screenshots/traces sem dados reais.
- Ao afetar instalação/distribuição, reproduzir baseline fresh + bootstrap e dependências locais, incluindo ausência de opcionais. Receiver controlado pode provar egress autorizado; jamais usar clientes reais como fixture.
- Priorizar onboarding e primeiras ações quando afetados. Atualizar `docs/testing/user-journey-map.md` e os testes relevantes; corrigir causa raiz e repetir a prova.
- Conferir compatibilidade do ambiente E2E antes de executar: build/start para prova de produção, dependências reais em worktree isolada, sem symlink de node_modules incompatível com Turbopack e sem depender de diretório temporário sujeito a limpeza.
- Antes de iniciar/parar app, identificar processo, porta e gerenciador; CRM e CP são independentes. Não reiniciar CP, banco ou limpar cache para resolver um problema documental.
- Antes de Git operacional, conferir branch/status/worktrees. Preservar alterações locais; não fazer fetch/merge, propagação de branches, reset, stash, commit ou push por obrigação herdada. Integração com main requer escopo e árvore apropriados.

