# Vitrine visual pública Agrelli

Rota: `/design-agrelli`. No desenvolvimento local, abrir **http://localhost:3020/design-agrelli**.

## Conteúdo e autoridade

O [DESIGN.md](../../DESIGN.md) continua sendo o contrato. A vitrine implementa uma superfície de avaliação da direção Analítica, sem migrar a identidade do CRM autenticado.

- O [manifesto de galeria](../../app/design-agrelli/gallery.json) contém 99 itens neste checkout: 3 conceitos, 4 pranchas de tela aprovadas, 3 exploded aprovados, 85 capturas históricas, 2 pranchas da Jornada, a opção 02 de sidebar e a marca AGX Media 03A. As contagens 95 e 97 são marcos anteriores (antes das pranchas da Jornada e, depois, antes de sidebar/03A). A aprovação dos exploded não substitui o DESIGN nem prova os estados do CRM.
- Os 21 módulos existentes em `components/ui/*.tsx` são importados e apresentados em células individuais, com variantes e estados.
- Lista, conversa, composer e estados de negócio são composições demonstrativas com dados sintéticos; não são todas as telas operacionais montadas com serviços reais.
- Tema claro/escuro usa o provider existente. A preferência de tema é compartilhada; a paleta Analítica é restrita à classe `.ag-review`, inclusive nos portals.
- Busca, filtros, lightbox, diálogos, menus, toast, tabs, switch, select e composer local são interativos. Não há envio de mensagens nem gravação de entidades.

## Organização

- `app/design-agrelli/page.tsx`: entrada, fonte Inter e metadata sem indexação.
- `_components/`: galeria e famílias de amostras reais.
- `gallery.json`: inventário e status de aprovação.
- `tokens.json` / `tokens.css`: valores propostos nesta revisão; alterações precisam ser reconciliadas com DESIGN.md e a especificação visual.
- `public/design-agrelli/`: cópias servidas pelo próprio CRM; não há import de outro repositório ou dependência de filesystem externo em runtime.

Originais e evidências pertencem ao acervo externo `../../../docs/crm/identidade-analitica/`, não incluído no clone. A publicação local é delimitada pelo manifesto e pelas cópias em `public/design-agrelli/`. Evidências de QA não entram automaticamente na galeria.

Para acrescentar imagem, revisar seu conteúdo, copiar para `public/design-agrelli/` e acrescentar a entrada em `gallery.json`. Preservar os estados aprovado, não selecionado e em avaliação. As capturas de perfil/segurança já excluídas do acervo não foram republicadas. Os arquivos publicados são acessíveis sem login, conforme solicitado.

## Fronteira pública

`lib/auth/public-paths.ts` libera somente o caminho exato. `/design-agrelli/private`, Inbox e administração continuam exigindo sessão. Assets estáticos usam a regra existente. A rota não importa clientes administrativos nem providers de autenticação do shell operacional.

## Execução e validação

Na raiz do CRM, com a configuração local já existente:

```bash
pnpm dev --hostname 0.0.0.0 --port 3020
```

Não iniciar outro processo se a porta já estiver ocupada pelo CRM. Usar **localhost**, pois o Next 16.3.4 deste ambiente bloqueia o canal HMR/debug de `127.0.0.1`; isso impediu a hidratação mesmo com HTML e JavaScript retornando 200. Não foi adicionada exceção de origem.

```bash
pnpm typecheck
pnpm exec eslint app/design-agrelli lib/auth/public-paths.ts lib/auth/public-paths.test.ts tests/unit/design-agrelli.vitest.config.mts
pnpm exec vitest run --config tests/unit/design-agrelli.vitest.config.mts
```

O config isolado executa os testes da fronteira pública sem setup de banco ou leitura de `.env`. A validação browser inclui filtros, busca vazia, lightbox/Escape, tema, portals, confirmação, menu, popover, notificação, switch, abas, select, composer sintético e recuperação de erro. A prova desktop passou; a ferramenta de viewport não aplicou a dimensão móvel solicitada (permaneceu 1280 px), portanto responsividade móvel permanece como conferência visual pendente.

Fluxo: referências → componentes reais → avaliação humana → correções da especificação → piloto Inbox conforme [plano](identidade-analitica-piloto.md). Esta rota não registra aprovação automaticamente.
