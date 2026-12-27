# Identidade Analítica — execução e aceite do piloto

2026-10-01. Especificação pronta para avaliação. [DESIGN.md](../../DESIGN.md) é a referência visual proprietária.

Este documento conserva a matriz original de aceite do Inbox e sua sequência histórica. O [plano de migração da época](identidade-analitica-migracao.md) e a referência a 08A abaixo preservam a proveniência. Para o contrato vigente, consultar [DESIGN §12 — AGX Media 03A](../../DESIGN.md#12-marca-padrão--agx-media-03a), com overrides preservados, e as [tarefas ativas de Identidade](../../openspec/changes/concluir-identidade-analitica/tasks.md) para provas e limites. O [DEV nativo](plataforma/README.md#dev-nativo-em-pglite) não recupera serviços, dados ou contas do piloto antigo.

## Sequência

1. Aprovação das quatro telas: **recebida**, mensagem humana “Gostei, está aprovado”.
2. DESIGN.md e mapa: **revisados**, incluindo a 08A; vitrine pública implementada. Plano de migração aguardando aprovação, sem aplicação ao CRM operacional.
3. Três exploded: apresentar para avaliação; incorporar correções antes de aplicar o frontend.
4. Backup: antes da primeira alteração de runtime, medir o conjunto de fontes afetadas (inclusive alterações locais) e apresentar destino, tamanho, retenção e método de restauração. A política da raiz exige autorização específica dessas condições. Não criar cópia agora; não copiar `.env`, banco, node_modules, .next, sessões ou evidências pessoais.
5. Piloto Inbox: fundamentos e marca → primitives → componentes compostos → shell → composição Inbox. Alterar no checkout existente, preservando trabalho local. Reconfirmar diff e owner por arquivo antes de editar.
6. Verificação do piloto e comparação visual; só depois expandir para Jornada, Funis, Configurações e demais famílias.

## Limites da implementação

UI pode reorganizar componentes; contratos HTTP/Supabase, RBAC, i18n, filtros, paginação, realtime, permissões e regras de envio não mudam por esta aprovação. Não criar dados comerciais no banco ativo para preencher screenshots. A autorização para navegar e redefinir uma senha no turno anterior não autoriza semear contatos, leads ou conversas.

## Matriz mínima de prova

| Área | Casos | Evidência necessária |
|---|---|---|
| Shell desktop | claro/escuro × sidebar aberta/fechada, 1280/1440/1920px | screenshot + header 64/sidebar 224 ou 64 e ausência de overflow medidos |
| Responsivo | 390/768/1024px, tema claro/escuro, zoom 200% | drawer, módulo, voltar, ficha e composer alcançáveis; scroll local |
| Tema/marca | light/dark/system, refresh, marca de organização com fixture | tokens computados, contraste, portals, sem flash indevido/hidratação regressiva |
| Inbox | vazio, carregando, erro, sem resultados, dado sintético, inacessível | captures rotuladas e caminhos reais do código, sem banco ativo semeado |
| Interação | busca, abas, seleção, teclado, citação, rascunho, mídia, bloqueio de envio | unitários existentes pertinentes + E2E isolado autorizado |
| Navegação | viewer/agent/manager/admin e plataforma em fixture; presets | destinos essenciais/hubs/deep-links preservados; nenhuma elevação |
| Acessibilidade | tab/shift-tab, foco, Escape, modal, tooltip, contraste | execução no browser + pares medidos, não apenas lint |

## Checks existentes a usar na implementação

`pnpm gov:verify` inclui typecheck/lint/lints de governança/unitários; não prova E2E. Após mudanças de UI, executar `pnpm test:e2e` no ambiente isolado autorizado e comparação real; `pnpm build` verifica bundle/build, com coordenação do servidor/cache existente. Não iniciar segunda instalação ou resetar banco ativo. `test:db` só se houver mudança de schema/RLS — não prevista.

Seleção de regressões já existente: `lib/theme.test.tsx`, `tests/unit/branding-marca-css.test.ts`, `branding-contraste.test.ts`, `branding-tema-claro-escopavel.test.ts`, `sidebar-grupos.test.tsx`, `navegacao-registry.test.ts`, `navegacao-completude.test.ts`, `inbox-filters-scope.test.tsx`, `inbox-aba-minhas-encanamento.test.tsx`; E2E `tests/e2e/inbox-scope.spec.ts`, `inbox-abas-espelham-o-comando.spec.ts`, `inbox-responder-citando.spec.ts`, `inbox-tempo-real.spec.ts`. Conferir fixture/efeitos antes de rodar; nomes não são evidência de sucesso.

## Conclusão do piloto

Só chamar de implementado/verificado após código, checks pertinentes e prova de navegador. Registrar viewport, papel sintético, tema, sidebar, estado, resultado e limitações. Comparação considera geometrias do DESIGN.md e consistência da direção aprovada, não reprodução cega de erros de imagem.

Nesta etapa documental não foram executadas suítes do app, criado backup, alterado banco ou aplicado frontend. O material fecha decisões para a próxima etapa; não prova execução futura.
