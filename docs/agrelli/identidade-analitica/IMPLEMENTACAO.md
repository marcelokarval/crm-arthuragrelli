# Implementação incremental — 2026-10-02

> Estado atual: Analítico é o padrão do tenant; Sistema é a preferência inicial. Entrada, onboarding, plataforma e ícones também foram adaptados. Os registros abaixo são cronológicos: pendências antigas são substituídas pelos registros posteriores, sem apagar a evidência original. Gates integrais e provas de domínio seguem explicitamente separados.

O proprietário dispensou o backup. Nenhuma cópia, instalação alternativa, alteração de configuração operacional ou escrita comercial foi realizada. Código implementado no checkout existente; `CRM_VISUAL_MODE` permanece com default `legacy`.

## Entrega de código

- Seleção `analytic-pilot` restrita a `/app/inbox` e descendentes por limite de segmento. Outras rotas permanecem legadas; árvore de conteúdo estável nas transições.
- Tokens canônicos claros/escuros, aliases, Inter/Plex Mono, foco, densidade, camadas e movimento. Marca 08A em SVG, preservando nome, logo e cor personalizados. Favicon global permanece condicionado a F7; assets anteriores preservados.
- 21 módulos reais de primitives adaptados por escopo; portals e Sonner seguem tema analítico. APIs existentes preservadas.
- Projeção de cinco módulos sobre navegação existente, header 64 px, sidebar 224/64 px, drawer móvel, footer e ferramentas existentes. Persistência usa a ação/cookie já existente.
- `InboxFrame` compartilhado pelo Inbox operacional e exemplo sintético. Lista/conversa/ficha adaptam-se à área disponível; viewport abaixo de 768 px mantém uma coluna e retorno inclusive durante loading/sem acesso. Hooks, transporte e ações de domínio permanecem nos owners atuais.
- `/design-agrelli#template` e `/design-agrelli#inbox-frame`: composição real com slots sintéticos, controles locais e ambos os temas. Nenhuma conversa é lida ou enviada por esses exemplos.

## Evidências executadas

- `pnpm typecheck`: exit 0 após integração.
- `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/ui/visual-mode.test.ts lib/navigation/analytic.test.ts lib/ui/analytic-information.test.tsx components/ui/sonner.test.tsx components/ui/analytic-overlays.test.tsx components/shell/AnalyticShellFrame.test.tsx app/app/_components/AppShell.test.tsx tests/unit/analytic-controls.test.tsx tests/unit/analytic-structure.test.tsx tests/unit/branding-analitica.test.tsx tests/unit/branding-marca-css.test.ts tests/unit/navegacao-registry.test.ts`: 190 testes / 12 arquivos aprovados.
- `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run --config components/inbox/inbox-analytic.vitest.config.mts`: 4 testes aprovados, dependências sintéticas, transporte não provado.
- ESLint focado em layout, shell, vitrine, frame Inbox, tokens TS, marca, navegação e dicionário: exit 0. `git diff --check`: exit 0.
- Browser real no servidor existente `http://localhost:3020/design-agrelli`: claro/escuro, header 64 px, sidebar 224/64 px, rascunho preservado ao recolher/alternar tema, drawer 390 px; sem overflow horizontal em 390/760/1280/1440 px nas áreas examinadas.
- Inbox: área de 680 px em desktop produz lista de 280 px e conversa restante; 1440 px de viewport produz três colunas no exemplo amplo. Em 760 px de viewport: uma coluna, lista oculta com seleção, retorno visível durante loading e sem acesso; retorno restaura lista.
- Primitives no browser: controles 36 px desktop/44 px mobile, diálogo e seleção interativos, portal escuro, notificação única. Paleta e fonte computadas sem propagação do fundo analítico ao body legado da vitrine. Contraste dos 50 pares conferidos na etapa de fundamentos (mínimo 4,56).

As capturas estão na raiz do workspace: `docs/crm/identidade-analitica/08-implementacao/`. São capturas da vitrine, não prova autenticada do CRM. A revisão independente encontrou e corrigiu o breakpoint mobile entre 714 e 767 px, além dos ajustes de primitives/portals registrados na execução.

## Limites e próximo gate

Código e provas focadas não equivalem ao aceite de todas as tarefas. Ainda faltam matriz autenticada isolada do piloto (realtime, busca, permissões, rascunho real, envio bloqueado/autorizado e navegação), ensaio operacional de reversão, system/zoom/coarse completos, composição real de ferramentas com tenant e banners, build coordenado e `gov:verify` integral. Não executar E2E com escrita no banco ativo nem instalar runtime paralelo por inferência.

F6 permanece condicionada à validação e aceite do piloto conforme PRD/SDD. F7 não foi ativada. Nenhum processo foi reiniciado e nenhum commit/deploy foi feito. Nenhum temporário de instalação foi gerado; as imagens são evidências persistentes solicitadas pelo proprietário.

## Expansão posterior aprovada — 2026-10-02

O registro anterior descreve a entrega inicial. Após nova aprovação humana, analytic-tenant tornou-se o default (legacy e analytic-pilot explícitos continuam). Tema system é o default do usuário; menu compartilhado oferece Sistema/Claro/Escuro e o script pré-hidratação respeita preferências explícitas, storage inválido ou indisponível. Migração de apresentação incorporada em Jornada, Comercial, Agenda/IA e Administração por cinco agentes Sol 6.1 medium, revisão por sexto agente do mesmo modelo.

Navegação autenticada autorizada: Inbox, Jornada e hubs Comercial, Inteligência e Administração no modo analytic, sem overflow horizontal em 1280px. Sistema foi selecionado pelo menu e conservado após recarregar. Não houve escrita comercial nem captura de dados pessoais. Sidebar não refletiu recolhimento: ação existente depende de cookie e readback; revisão não encontrou quebra nova estática, mas runtime continua pendente. Não afirmar reversão operacional concluída: tentativa de alternar default temporariamente não confirmou readback legado; fonte final restaurada a analytic-tenant.

Typecheck integrado exit0, ESLint focal exit0. Root executou 187 testes de base/tema/shell/marca +44 de primitives/navegação/equipe; owners executaram Jornada8, Comercial67 e Atendimento/IA12, sem setup de ambientes locais. Login/onboarding/plataforma, metadata global, build coordenado, gov:verify completo e provas de domínio ainda pendentes.

Lint integral desta expansão: `pnpm lint` exit0, 0 erros/360 warnings, mesma contagem do baseline. As três skills aplicadas nesta continuidade foram Browser (prova de UI), deskcomm-doutrina e sistema-vivo (limites locais). Entrada visual: DESIGN + preferência existente; consumidor: AppShell/ThemeToggle/primitives/famílias; saída: apresentação DOM. Não há evento comercial novo nem continuidade de domínio alterada; retorno por seleção de tema e modo explícito de reversão, com persistência sidebar ainda pendente. Navegação continua pelo catálogo proprietário e guards existentes.

## Fechamento de pendências locais — 2026-10-02

- Login/signup/recuperação e onboarding: apresentação Analítica, marca 08A apenas no fallback, nomes/logos/cores personalizados preservados. Leitura adicional da marca no onboarding usa cliente autenticado com RLS, filtrado pelo ID confiável; ações e guards preservados. Onboarding completo não foi executado com a conta ativa.
- Ícones dinâmicos: `/icon` (64 px), `/brand-icon/{16|32|48|64|192|512}` e `/apple-icon` (180 px). HTTP 200 e dimensões PNG verificados no servidor real sem autenticação; manifest anuncia 192/512 reais. Novas exceções públicas são exatas e testadas. Sem fetch de logo remoto.
- Sidebar: `elementFromPoint` identificou `NEXTJS-PORTAL` sobre o botão. O indicador dev foi movido para `bottom-right` usando opção oficial do Next. Em seguida o clique atingiu BUTTON, recolheu para 64 px, e reload manteve a preferência. Expansão posterior foi preservada no ensaio de reversão. Nenhuma mudança na Server Action/cookie.
- Responsividade autenticada: em 390 px, header 64 px, sidebar oculta, drawer 320 px e nenhum overflow horizontal. Tema Sistema mantido. Capturas sem conversas reais persistidas em `08-implementacao`.
- Servidor dev havia passado a responder 500 globalmente; processo existente foi identificado e reiniciado no mesmo checkout e porta pelo comando do runbook. Sem cache apagado, instalação alternativa, backup ou banco alterado. A causa original do estado global 500 não foi demonstrada; não atribuí-la ao ícone apenas por proximidade temporal.
- Reversão local: servidor existente reiniciado com `CRM_VISUAL_MODE=legacy`; Chrome autenticado confirmou `data-visual-mode=legacy` em `/app/inbox`, sem overflow e com preferência da sidebar preservada. Processo legado encerrado; servidor retornado ao comando padrão sem override. Isso prova reversão de desenvolvimento, não implantação de produção.
- Typecheck integrado passou. Ícones: 12 testes PNG/metadata + 23 testes anteriores reconciliados; acesso/onboarding: 43 testes existentes; integração root: 88 testes de rotas públicas/tema/marca/shell. ESLint focado sem erros. Validações usam fixtures e não comprovam transporte comercial, envio ou realtime.

## Consolidação da apresentação

- Plataforma recebeu shell Analítico próprio, navegação e banner cross-tenant existentes, resolvedor de marca e CSS com scope público. Cores/logos/nomes personalizados preservados. Testes da casca + marca: 13/13. Navegação real em `/admin` retornou Acesso negado por exigência de administrador com MFA; guard mantido, sem elevação de permissão.
- Atividades, Ads, análise, métricas, produtos, tarefas, LGPD e integrações: 28 TSX auditados, 20 adaptados, nove rotas em oito famílias. Estados semânticos, links, tipografia, inputs e foco. Lint focado e quatro testes de controles passaram.
- `/design` redireciona para `/design-agrelli` no layout antes da montagem dos filhos; fontes históricas preservadas. SSR confirmou 307 e ausência de montagem de consumidor sem provider.
- Tema restaurado para Sistema após captura clara. Capturas autenticadas: sidebar recolhida, mobile e claro; login público capturado antes do preenchimento. A instalação possui marca personalizada Agrelli Local; não foi sobrescrita pela migração.
- A suíte integral está sendo executada sem carregar ambientes locais. Ajustadas regressões das sondas de fonte/marca/controle para os owners compartilhados, preservando suas garantias; 18 testes de tokens/controles e 45 de marca/fachada/hidratação aprovados após correção. Ainda não há declaração de suíte integral verde.

### Compostos existentes e contratos preservados

F3.1/F3.3 implementadas reutilizando EmptyState, FilterBar e LeadFieldsForm existentes e extraindo apenas InboxFiltersView do adaptador operacional. A vitrine usa View/EmptyState reais com dados sintéticos. Contrato `data-adornment` corrige quatro inputs com ícone; unread utiliza Button canônico; nome acessível de busca e erro monetário associado ao campo. CSS da vitrine deixou de remendar primitives.

22 testes focados passaram; revisão independente sem regressão estática nova. Prova browser de padding: antes 12 px com sobreposição, depois 36 px e intervalo de 9 px entre ícone/texto. Em 390 px, ambos controles têm 44 px e não há overflow horizontal.

Lint integral: 0 erros/360 warnings (contagem baseline). Lint de canais e hierarquia de papéis aprovados. Ícones: 12 testes aprovados após reconciliar propósito padrão do manifest. Template de configuração recebeu somente a nova variável pública CRM_VISUAL_MODE, sem leitura/cópia de ambientes reais. Gate de configuração e registro IA: 16/16 testes; propósito `any` omitido no manifest usa o default Web Manifest e evita colisão com scanner de IA.

### Gate integral e trabalho concorrente

Build coordenado executado pelo comando oficial `pnpm build` no checkout existente, com `SENTRY_AUTH_TOKEN` vazio para não publicar sourcemaps. Servidor 3020 pausado antes do build e restaurado depois pelo comando original; sem instalação paralela ou alteração do CP. Build reprovou em imports do trabalho concorrente de Fingerprint 360: `app/api/v1/acquisition/fingerprint/360/route.ts` e `lib/mcp/tools/acquisition-360.ts` não encontraram `lib/agrelli/fingerprint/360/report`. Esses arquivos novos não pertencem à migração visual. O módulo apareceu posteriormente durante o trabalho concorrente, mas isso não transforma o build reprovado em aprovado.

Typecheck posterior também reprovou exclusivamente na família `lib/agrelli/fingerprint/360/`, incluindo artifact.test.ts, extract.ts/extract.test.ts e report.ts (tipagem RPC). Arquivos preservados; nenhum stub, exclusão de teste ou bypass de TypeScript foi aplicado. O typecheck aprovado antes desses arquivos surgirem não certifica o checkout final. Portanto F7.3 continua aberto e não há claim de gov:verify integral verde.

Readback após restauração: Inbox autenticado renderiza Analítico, sem overflow, com Sistema; captura final e captura clara atualizadas. Plataforma continua bloqueada pelo guard MFA da conta. Nenhuma mensagem, importação, escrita comercial, commit ou deploy executado.

Suíte ampla de encerramento: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run --maxWorkers=4 --reporter=json` retornou exit1: **8.655 testes aprovados, 7 falhos, 9 pendentes, 819 arquivos reportados**. Sete arquivos reprovados: dependência do novo módulo Fingerprint360 ausente durante importação, documentação concorrente apontando operacao-360.md ainda ausente e falha de mock/import na mesma árvore. Nenhuma falha visual apareceu neste rerun. Não somar esses resultados a testes focados para anunciar denominador artificial. Resumo sanitizado em VALIDACAO.json.

A extração dos filtros preservou os gates de tradução/busca/tags: mais 30 testes focados passaram (52 no recorte de compostos, sem contagem cumulativa da suíte ampla). Browser da vitrine em 390 px confirmou ausência de overflow, EmptyState com somente um SVG decorativo visível e filtro Não lidos pressionado após interação.

Reexecução dirigida dos sete arquivos após criação concorrente de report.ts: **49/50 testes passaram**, restando somente o link documental `docs/index.md → agrelli/fingerprint/operacao-360.md` ausente. Resultado amplo original preservado em VALIDACAO.json; reexecução não é uma nova suíte integral. Estado consolidado em [VALIDACAO.md](VALIDACAO.md). Temporários exclusivos de build/teste removidos após extração do resumo; processo dev normal mantido.
