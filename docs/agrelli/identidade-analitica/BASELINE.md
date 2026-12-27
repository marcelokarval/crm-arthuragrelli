# Baseline e proposta de preservação — Identidade Analítica

Data: 2026-10-01. Owner: `crm-arthuragrelli`. Estado: **inventário estático verificado; backup proposto, não criado**. Esta medição antecede mudanças operacionais desta migração; o checkout já contém trabalho local.

## Fonte e denominador

Raiz: `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli`.
Branch `main`; HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`; um worktree, no caminho acima. Medidos com `git status --short`, `git branch --show-current`, `git rev-parse HEAD`, `git worktree list` e enumeração de arquivos regulares por metadados. Não houve reset, stash, commit, alteração de branch ou backup.

A árvore já estava suja em documentação, autenticação pública, tipos/env de código, i18n, navegação, catálogo MCP, scripts, testes e SQL. Existiam fontes não rastreadas de jornada, vitrine pública, integração Agrelli, documentação e evidências. Essas mudanças não podem ser atribuídas à migração nem descartadas. `.env*` não foi aberto; seu conteúdo não integra este inventário.

Instruções: `AGENTS.md` da raiz e do CRM; README de ambos. Não encontrados AGENTS.md/CLAUDE.md adicionais nas árvores `app`, `components`, `hooks`, `lib`, `docs/agrelli` pela busca de arquivos incluindo ocultos. O `CLAUDE.md` da raiz do CRM aparece como remoção local; não recriar por inferência. O CLAUDE de `hostgator-setup-kit` fica fora do escopo.

Entradas proprietárias: [migração](../identidade-analitica-migracao.md), [DESIGN](../../../DESIGN.md), [piloto](../identidade-analitica-piloto.md), ADR-0001 no repositório de governança. O acervo da raiz registra história e referências; a restauração proposta não altera esses arquivos.

## Proposta que exige autorização humana específica

**Justificativa:** preservar as fontes do frontend como estão no disco, incluindo alterações locais e não rastreadas que HEAD não recupera. Não se trata de instalação, runtime paralelo nem cópia de banco.

Destino exato proposto:

`/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/06-preservacao/frontend-original-2026-10-01/`

Conteúdo proposto: `frontend-original.tar` sem compressão e `manifest.json` com origem, timestamp, HEAD, allowlist/exclusões e, por entrada, caminho relativo, tamanho, modo, SHA-256 e classificação rastreado/não rastreado. Acrescentar SHA-256 do tar no manifesto. Nenhum desses arquivos foi criado nesta análise.

**Medição:** 814 arquivos regulares, **5.102.841 bytes** de conteúdo (4,87 MiB), dos quais **21 não rastreados**. Reserva máxima proposta: **16 MiB**, incluindo cabeçalhos/alinhamento tar e manifesto. A reserva é um teto operacional conservador; não foi criado tar para medir seu tamanho. Revalidar contagem/tamanho imediatamente antes de copiar; crescimento que ultrapasse teto ou altere escopo exige nova delimitação.

| Grupo | Arquivos | Bytes |
| --- | ---: | ---: |
| app, com exclusões abaixo | 382 | 2.034.571 |
| components | 205 | 1.156.922 |
| hooks | 146 | 318.623 |
| lib, somente allowlist abaixo | 33 | 865.154 |
| public, somente extensões abaixo | 3 | 3.423 |
| tests, somente allowlist abaixo | 34 | 305.992 |
| DESIGN e configurações explícitas | 10 | 413.506 |
| proxy.ts | 1 | 4.650 |
| **Total** | **814** | **5.102.841** |

### Allowlist exata

Diretórios recursivos, somente arquivos regulares, sem seguir symlinks:

- `app/`, excluindo `app/api/**` e `app/actions/**`, com exceção incluída de `app/actions/shell/**`.
- `components/`, `hooks/`.
- `lib/branding/`, `lib/navigation/`, `lib/ui/`, `lib/i18n/`.
- `public/` somente extensões `.svg`, `.woff`, `.woff2`, `.ttf`, `.otf`, `.css`, `.json`, `.webmanifest`, `.js`.

Arquivos individuais: `lib/theme.tsx`, `lib/utils.ts`, `package.json`, `pnpm-lock.yaml`, `components.json`, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`, `tsconfig.typecheck.json`, `eslint.config.mjs`, `vitest.config.ts`, `tests/setup/vitest.setup.ts`, `tests/unit/design-agrelli.vitest.config.mts`, `DESIGN.md`.

Revisão da cobertura após confronto com [SDD](SDD.md): incluir também os arquivos individuais abaixo. `lib/env.ts` é fonte do schema de configuração, não arquivo `.env`; não ler ou copiar `.env*`. `proxy.ts` é preservado caso a propagação SSR se revele necessária, sem autorização implícita para alterar autenticação, guard ou matcher. Os testes são fontes existentes; nenhuma evidência de browser, estado autenticado ou teste de banco entra na lista. Esta revisão substitui a medição inicial de 776 arquivos / 4.754.652 bytes.

- `lib/auth/public-paths.test.ts`.
- `lib/auth/public-paths.ts`.
- `lib/branding.ts`.
- `lib/env.ts`.
- `lib/theme.test.tsx`.
- `proxy.ts`.
- `tests/unit/admin-shell-tooltip.test.tsx`.
- `tests/unit/branding-barra-do-navegador.test.ts`.
- `tests/unit/branding-contraste.test.ts`.
- `tests/unit/branding-fallback-alcancavel.test.ts`.
- `tests/unit/branding-icone-da-aba.test.ts`.
- `tests/unit/branding-instalacao.test.ts`.
- `tests/unit/branding-logo-arquivo.test.ts`.
- `tests/unit/branding-marca-css.test.ts`.
- `tests/unit/branding-marca-organizacao.test.ts`.
- `tests/unit/branding-marca-resolve.test.ts`.
- `tests/unit/branding-memo-da-instalacao.test.ts`.
- `tests/unit/branding-pares-pintados.test.ts`.
- `tests/unit/branding-rampa.test.ts`.
- `tests/unit/branding-regua-do-produto.test.ts`.
- `tests/unit/branding-saida.test.ts`.
- `tests/unit/branding-tema-claro-escopavel.test.ts`.
- `tests/unit/branding.test.ts`.
- `tests/unit/campo-de-logo-marca-hidratacao.test.tsx`.
- `tests/unit/inbox-aba-minhas-encanamento.test.tsx`.
- `tests/unit/inbox-filters-scope.test.tsx`.
- `tests/unit/marca-do-produto-nao-se-edita-no-codigo.test.ts`.
- `tests/unit/marca-do-produto.test.tsx`.
- `tests/unit/marca-linguagem.test.ts`.
- `tests/unit/marca-logo-spec-ancora-a-rota.test.ts`.
- `tests/unit/marca-na-fachada-de-acesso.test.tsx`.
- `tests/unit/marca-nao-pode-assar-o-dominio.test.ts`.
- `tests/unit/marca-previa-do-logo-sem-refresh.test.tsx`.
- `tests/unit/marca-sem-divergencia-de-hidratacao.test.tsx`.
- `tests/unit/navegacao-completude.test.ts`.
- `tests/unit/navegacao-registry.test.ts`.
- `tests/unit/sidebar-grupos.test.tsx`.
- `tests/unit/sidebar-nome-da-organizacao.test.tsx`.

Exclusões globais: `.env*`, symlinks, dependências (`node_modules`), `.next`, `.git`, diretórios `evidence` e `screenshots`. Por não estarem na allowlist: bancos, dumps, sessions, credenciais, payloads importados, API/backend, Supabase, workers, caches e acervo documental. Imagens raster do acervo em `public/design-agrelli` não entram. Fontes podem mencionar nomes de variáveis/contratos; isso não autoriza copiar valores reais ou PII. Antes da cópia, interromper se qualquer entrada for identificada como conteúdo protegido; não tratar a enumeração de nomes/tamanhos como certificação de sanitização.

Não rastreados incluídos: `DESIGN.md`; 8 arquivos de `app/app/journey/` (componentes de gráfico/radar, página principal e página/teste Fingerprint); 11 arquivos de `app/design-agrelli/` (componentes, página, galeria e tokens/CSS); configuração Vitest isolada. Código backend Agrelli não rastreado permanece no checkout e fora da migração; esta cópia não pretende reconstruir o produto completo em um disco vazio.

### Retenção, restauração e limpeza

Proposta de retenção: uma cópia até o aceite humano da migração. A aprovação específica pode autorizar desde já sua remoção após esse aceite e checagem de consumidores; sem essa condição explícita, pedir decisão antes da limpeza. Não gerar backups cumulativos, versões sucessivas ou cópia do backup.

Restauração: validar SHA-256 e lista do tar sem extração, rejeitar caminhos absolutos/`..` e entradas fora da allowlist, comparar manifesto com o checkout atual e o registro de alterações da migração. Restaurar seletivamente apenas arquivos cuja mudança pertence à migração e cujo estado corrente tenha sido conferido. Conflitos com trabalho posterior de terceiros exigem conciliação; nunca extrair indiscriminadamente sobre todo o checkout. Arquivos novos da migração precisam de lista separada de propriedade antes de eventual remoção. Não usar git reset/clean para substituir esse procedimento. A restauração não reinstala dependências nem inicia/reinicia app.

Antes de remover a cópia autorizada: conferir ausência de consumidores/processos/mounts/links, a efetiva preservação dos dados únicos e o aceite. A existência do backup no mesmo disco não oferece proteção contra perda física do disco.

## Harness disponível e limites de prova

Manifest confirmado: `packageManager=pnpm@9.15.9`, Node `>=22`. Nenhuma instalação realizada. Comandos abaixo são inventário, **não resultado de execução deste documento**:

| Comando no CRM | Cobertura / condição |
| --- | --- |
| `pnpm typecheck` | `tsc --noEmit -p tsconfig.typecheck.json`; inclui testes; não prova runtime |
| `pnpm lint` | `eslint .`; não prova fluxo visual |
| `pnpm lint:channels`, `pnpm lint:role-rank` | scripts estáticos de contratos |
| `TEST_LOAD_LOCAL_ENV=false pnpm test:unit` | setup existente pula leitura de `.env`/`.env.local`; usa placeholders quando ausentes; revisar testes escolhidos para egress antes da execução |
| `pnpm exec vitest run --config tests/unit/design-agrelli.vitest.config.mts` | configuração node, `setupFiles: []`, inclui somente `lib/auth/public-paths.test.ts`; não cobre componentes ou marca |
| `pnpm gov:verify` | typecheck + lint + canais + roles + unit; configuração padrão de unit lê env local salvo opt-out explícito |
| `pnpm build` | Next build; carrega ambiente e gera artefatos; não é autorizado como check sem-env apenas por existir no manifest |
| `pnpm test:db`, `pnpm test:e2e` | fora do escopo desta baseline; exigem ambiente isolado e autorização |

`playwright.config.ts` lê `.env.e2e`, publica variáveis no processo e inicia `next start` em porta própria com `reuseExistingServer: false`. Portanto não executar como se fosse prova passiva contra o CRM atual. O setup Vitest evita leitura local com opt-out, mas isso sozinho não garante ausência de acesso externo de todo teste ou eliminação de variáveis herdadas.

Resultados de checks executados pelo coordenador devem ser registrados em artefato próprio com comandos/saídas e limite temporal. Não foram executados testes, navegação, build, banco, instalação, processo ou restauração pelo autor desta análise. Estado visual/runtime segue não provado por esta baseline.

Atualização de 2026-10-02: o proprietário dispensou explicitamente o backup. A proposta de preservação permanece apenas como histórico, não será executada. Gate de preservação fechado por dispensa; nenhuma cópia criada.
