# Referência normativa do CRM — branding-and-navigation

Parte de [AGENTS.md](../../AGENTS.md); ler antes de atuar no escopo indicado na raiz. Não concede novas permissões. Paths em crases e comandos continuam relativos à raiz do repositório. Remissões herdadas a outras seções de AGENTS seguem sua tabela de leitura obrigatória.

Para decisões visuais, ler [DESIGN 2.4](../../DESIGN.md) e o [SDD Analítico](../agrelli/identidade-analitica/SDD.md). Sidebar 02, AGX Media 03A, overrides e tema Sistema são o contrato; a projeção da navegação não concede acesso. O [OpenSpec de Identidade](../../openspec/changes/concluir-identidade-analitica/tasks.md) mantém o estado de execução, separado da aprovação do desenho e da prova de runtime.

### Marca própria (white-label) — preservar o resolvedor ao adaptar a marca Agrelli

- **Nunca escreva "Deskcomm"/"DeskcommCRM" em código que alcança o usuário.** `tests/unit/branding.test.ts` varre `app|components|lib|workers|hooks` e reprova; a allowlist **só encolhe**.
- A marca resolve do **banco** (`platform_branding` para a instalação, `organizations.settings.branding` para a organização). `APP_NAME`/`APP_LOGO_URL`/`APP_ACCENT_HEX` no `.env` são **semente e piso de rollback**, não a fonte.
- Precisa da marca **fora do DOM** (e-mail, remetente, ícone, `issuer` do MFA)? Use `marcaDaSaida()` de `lib/branding/saida.ts` — um hex e uma frente legível, tema claro. Nunca entregue `MarcaResolvida` a um template de e-mail.
- Resolvedor de marca **nunca lança**: ele roda em `app/layout.tsx`, e um throw ali é 500 em todas as telas.
- **O PDF de LGPD não leva marca** — ele nomeia o controlador (`organizations.legal_name`) e o DPO. Isso é decisão, não omissão; há gate no mapa de arquitetura.
- Contexto de venda em `docs/white-label.md`; mapa em `docs/architecture/marca-propria.architecture.json`.

## Contrato visual do CRM — sidebar unificada

- Antes de alterar shell/navegação, ler [DESIGN.md](../../DESIGN.md), versão 2.4, e [SDD da identidade](../../docs/agrelli/identidade-analitica/SDD.md). Opção **02 — Módulos expansíveis** aprovada pelo proprietário.
- Toda navegação principal fica na sidebar: módulos + submenus. **Não dividir novamente o menu entre header e sidebar**, nem criar seletor de módulos no header. Header contém contexto/breadcrumb e ferramentas globais.
- Preservar catálogo/registry, filtros de papéis/presets, destinos raros, hubs e deep-links. Projeção visual não concede permissão; Administração tenant não autoriza plataforma.
- Sidebar 248px/64px no desktop; abaixo de 1024px usar drawer com a mesma hierarquia. Recolhida abre destinos em painel flutuante acessível por clique/teclado; Escape retorna foco. Rota ativa determina destaque/expansão, cookie existente mantém recolhimento.
- Marca/organização ficam no topo lateral; ferramentas e conta no header, sem duplicação de controles. Preservar AGX Media 03A (substitui 08A), overrides por instalação/tenant e tema Sistema como default.
- Implementar da base para composições, reutilizar o mesmo frame/menu na vitrine e no CRM. Provar temas, aberto/recolhido/mobile, foco, persistência e acesso aos destinos; conceito gerado não é prova de runtime.

