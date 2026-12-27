# Marca AGX Media 03A — implementação

2026-10-02. Aprovação humana: aplicar pacote final 03A ao CRM, substituindo logo e favicon Agrelli.

## Implementado

- Fonte vetorial do pacote aprovado incorporada em `lib/branding/desenho-agx.ts`, paths consumidos por `MarcaAnalitica` nas superfícies que usam a marca padrão resolvida.
- Sidebar aberta: assinatura 561×108 a 28px; recolhida: X 112×108 a 32px de largura. Headers preservados em 64px.
- Resolvedor de apresentação mantém overrides explícitos; aliases locais Agrelli e AGX recebem AGX Media, sem LLC. Sem alteração de registros, pacote, banco ou identidade de autenticação.
- PNGs light/dark aprovados em `icone-agx-assets.ts`; endpoint existente recebe apenas parâmetro de tema enumerado. FaviconDoTema acompanha resolvedTheme e rota, removendo seu link ao desmontar. Apple/manifest mantêm variante clara universal.
- DESIGN 2.3, AGENTS e fragmento de release atualizados. Histórico 08A preservado.

## Provas

37 testes de branding/ícones/acesso + 15 testes de favicon/shell/plataforma passaram. ESLint focado sem erros. Tipagem final (`pnpm typecheck`) aprovada, exit 0. Release conferido sem escrita. HTTP: 12 respostas (6 tamanhos por tema) idênticas aos PNGs aprovados. Browser: AGX Media acessível, wordmark claro/escuro, URL de favicon alterando com tema, sidebar aberta e recolhida, ambos headers 64px. Preferência Sistema restaurada.

Capturas: `../../../../docs/agx-media/identidade/04-crm/`. A prova visual foi feita no Inbox sem conversas; não certifica todas as páginas de negócio nem resolve os achados anteriores da auditoria de fidelidade.

## Operação e continuidade

Servidor dev estava ausente na porta 3020. Iniciado pelo script existente `pnpm dev --port 3020` no checkout padrão; sem novo runtime, backup, limpeza de cache ou mudança de banco. Temporário exclusivo `/tmp/agx-integrate.py` removido. Sem commit, push ou deploy.

Fluxo da peça: resolvedor/pacote aprovado → MarcaAnalitica/rotas de ícone → sidebar/acesso/metadados; tema → FaviconDoTema → link do head → endpoint de ícone. Apresentação somente leitura, sem novo evento comercial, configuração de negócio ou demanda operacional. Testes de igualdade dos bytes, tema e cleanup são o retorno verificável; nenhum worker novo.
