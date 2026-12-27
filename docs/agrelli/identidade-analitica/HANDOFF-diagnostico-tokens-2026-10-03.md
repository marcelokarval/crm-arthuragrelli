# Prompt para a sessão de identidade visual — diagnóstico de cores e CSS

## Pedido e contexto

Você é a sessão responsável pelos tokens, CSS, primitivos, compounds e identidade
visual do CRM Agrelli. Investigue e corrija, dentro do contrato visual e do DAG
existente, os achados abaixo. A sessão de dados realizou pré-detecção somente
leitura e encaminha o problema ao owner visual. Não iniciar outro redesign,
trocar o layout aprovado ou refatorar o resolvedor inteiro por causa de um aviso.

Workspace: `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli`.
Há alterações locais extensas de várias frentes: conferir status/diff e preservar
o trabalho existente. Não criar subagentes, loops de revisão, segunda stack ou
segundo servidor. O pedido é uma correção delimitada na sua frente atual.

O proprietário reiniciou `pnpm dev --hostname 0.0.0.0 --port 3020` e recarregou
a página. O log completo está em:
`/home/usuario-local/.codex/attachments/cf9f9700-4f43-4df7-9f0d-469b935e3e21/Pasted text.txt`.

Foram corrigidos separadamente HMR, importação/opt-out Sentry e o aviso de IA.
Esses assuntos, as mensagens MetaMask de extensão e o fluxo de autenticação não
fazem parte desta tarefa. Não mudar dados da marca no banco para calar logs.

## Entradas obrigatórias

Todos os caminhos abaixo são absolutos:

- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/AGENTS.md`
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/DESIGN.md` — versão vigente 2.4, conferir antes de agir.
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/PRD.md`
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/SDD.md`
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/TASKS.md` — reutilizar V02/V03/V04 conforme o owner; não abrir um DAG paralelo.
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/VISUAL.md`
- `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/runbooks/agrelli-develop.md`

Skills relevantes, a aplicar proporcionalmente e sem reiniciar planejamento:

- `/home/usuario-local/.agents/skills/accelerate/skills/design-system/apply-design-system-contract/SKILL.md`
- `/home/usuario-local/.agents/skills/accelerate/skills/frontend/frontend-component-hierarchy/SKILL.md`
- `/home/usuario-local/.agents/skills/accelerate/skills/review/product-runtime-review/SKILL.md`

Resolver divergências documentais com código e decisões aceitas: o SDD visual
contém trechos históricos de piloto que não devem ser tomados automaticamente
como configuração atual. Não inferir ativação por estado do documento.

## Evidências observadas

O log apresentou seis avisos de marca, todos emitidos pelo layout raiz:

| Código | Contexto | Conteúdo observado |
|---|---|---|
| `semantica_deslocada` | banco, claro, error | giro 20°, ΔE 0.0286 → 0.0522 |
| `semantica_deslocada` | banco, escuro, warning | giro 5°, ΔE 0.0471 → 0.0512 |
| `semantica_deslocada` | banco, escuro, error | giro 15°, ΔE 0.0314 → 0.0536 |
| `redundancia_nao_cromatica_necessaria` | banco, escuro, success | nenhuma rotação até 60° separou do accent; ΔE 0.0047 < 0.05; usar ícone/rótulo |
| `token_nao_serializado` | CSS, error | derivação moveu a semântica no claro, mas CSS não emite a família |
| `token_nao_serializado` | CSS, warning | derivação moveu a semântica no escuro, mas CSS não emite a família |

São fatos de diagnóstico, não medidas dos pixels finais no navegador. A linha
`origem=banco` não identifica por si só a organização nem revela a semente.
Não buscar PII ou dumps para descobrir a marca.

## Pré-detecção técnica — distinção essencial

1. **Fluxo legado/instalação:** `app/layout.tsx`, próximo às linhas 154–184,
   chama `cssDaMarca(marca.cor)` e reúne motivos da derivação e do serializador.
   Todos são enviados com a mesma frase genérica: “a cor configurada não foi
   aplicada como está”. Isso mistura ajustes esperados, dívida de serialização
   e necessidade de redundância. O log tem deduplicação por código/tema/alvo.
   Os motivos de CSS chegam com tema null: dois movimentos de error em temas
   distintos podem virar um único aviso de error. Dois avisos de serialização
   não provam que o terceiro movimento tenha sido aplicado.

2. **Lacuna declarada no legado:** `lib/branding/css.ts`, aproximadamente
   linhas 258–275, não serializa success/warning/error reconciliados. O comentário
   explica que faltam os companheiros `-bg/-fg` na régua; emitir somente a base
   produziria conjuntos incoerentes. `declaracoesDoTema` emite marca/rampa/accent,
   enquanto `app/globals.css` declara as semânticas e companheiros literais.
   `lib/branding/contraste.ts` registra movimentos e casos sem separação suficiente.

3. **Fluxo analítico é diferente:** `lib/ui/identidade-analitica.css` já fornece
   famílias completas success/warning/error, inclusive bordas, nos dois temas.
   Seus valores constam no DESIGN. `lib/branding/analitica.ts`, em
   `tokensDaMarcaAnalitica`, declara explicitamente que os estados funcionais
   não são derivados da marca. O adaptador emite sete tokens de marca/ação,
   preservando as semânticas fixas. `cssDaMarcaAnalitica` em `lib/branding/css.ts`
   aplica esses tokens sob `body:has([data-visual-mode="analytic"])`, com marcador
   de tenant ou de superfície pública.

4. **Os dois fluxos coexistem:** `app/app/layout.tsx` usa o escopo de organização
   e entrega CSS analítico ao `AppShell`. A instalação atua no html; a organização
   usa body para alcançar também portals. Portanto, os avisos do layout raiz
   podem descrever o legado mesmo quando o tenant é analítico. Não foi provado
   que os movimentos legacy precisem ser aplicados à paleta analítica aprovada.

5. **Consumidores detectados:** `lib/ui/analytic-information.css` usa bg/fg
   semânticos em estados informativos; `lib/ui/analytic-overlays.css` expõe aliases
   correspondentes; `lib/ui/analytic-controls.css` usa destructive-fg.
   Auditar Badge, Alert, Toast, controles destrutivos, estados de formulário e
   overlays reais, além dos aliases Tailwind/shadcn. O mapa ainda não é exaustivo.

6. **Testes existentes protegem políticas diferentes:**
   `tests/unit/branding-marca-css.test.ts` exige que movimentos legacy gerem
   aviso de não-serialização. `tests/unit/branding-analitica.test.tsx` exige
   sete tokens iguais por tema e ausência de `--color-success` no adaptador
   analítico. Não remover essas asserções apenas para fazer a suíte passar:
   primeiro decidir qual contrato está sendo corrigido, depois atualizar provas.

## Investigação e execução delimitadas

Primeiro apresente a cadeia: fonte da marca → resolvedor → derivação → CSS
emitido → seletor vencedor → consumidor → valor computado. Separar login/público,
tenant analítico, legado e portal; temas claro/escuro. Distinguir ausência de
declaração, sobrescrita, alias incorreto e aviso sem impacto na rota observada.

O resultado deve escolher uma correção amparada pelo contrato:

- Se o defeito é diagnóstico do legado em uma superfície analítica, corrigir
  contexto/linguagem sem esconder a dívida legada ou inventar movimentos de cor.
- Se houver defeito de cascata/alias no tema analítico, corrigir o emissor e os
  consumidores mínimos, preservando as famílias aprovadas no DESIGN.
- Se a família legada realmente precisar ser derivada nesta entrega, tratar
  base/bg/fg/border, contraste e dois temas de forma coerente. Não emitir apenas
  o token base. Delimitar a mudança antes de alterar a política histórica.

Não concluir antecipadamente que “serializar todos os movimentos” é a solução.
Não introduzir `!important`, inline no html, seletor público arbitrário ou um
segundo tema. Preservar marca por organização, escopos, segurança do serializador
e conjunto consistente de tokens nos dois temas.

A redundância não cromática precisa ser verificada em consumidores: sucesso,
alerta e erro não podem depender somente da cor. Não adicionar indiscriminadamente
ícones decorativos; preservar significado, texto e acessibilidade.

## Aceite e limite de esforço

- Reprodução e evidência com rota, modo, tema, origem do token e seletor vencedor.
- Prova de computed style nos consumidores afetados, incluindo um portal.
- Contraste dos pares pertinentes conforme DESIGN: texto ≥4,5:1; foco/limites
  funcionais ≥3:1. Não tratar ΔE de simulação como razão de contraste WCAG.
- Preservar semântica dos estados e valores aprovados, ou declarar a decisão
  normativa necessária em vez de alterar a paleta silenciosamente.
- Testes focados de derivação/serialização/consumidor; lint/typecheck pertinentes.
  Isolar Vite e setup de `.env` antes de testes: `TEST_LOAD_LOCAL_ENV=false` não
  basta se a configuração específica não resolver `envDir:false`. A configuração
  `tests/unit/branding-analitica.vitest.config.mts` inspecionada ainda não declara
  essa guarda; não executá-la presumindo isolamento só por seu comentário.
- Usar servidor existente com reserva da frente visual; não buildar em paralelo
  sobre `.next` nem criar outra instância para facilitar prova.
- Evidências sem PII, usando fixtures sintéticas e autorizações de sessão existentes.
- Atualizar o menor conjunto proprietário de documentos/testes no DAG atual.
  Não transformar este achado em refinamento indefinido de todo o design system.

Entregar causa por fluxo, arquivos alterados, testes/prova visual, o que foi
corrigido e o que permanece com justificativa. Se a correção exigir política nova,
parar apenas nessa fronteira e apresentar a decisão concreta. Não declarar toda
a identidade visual concluída pela ausência desses avisos.

Pré-detecção desta sessão: fontes e testes inspecionados; nenhum código visual,
token, dado de marca ou runtime de identidade alterado. Não houve prova DOM nem
execução da suíte visual neste encaminhamento.
