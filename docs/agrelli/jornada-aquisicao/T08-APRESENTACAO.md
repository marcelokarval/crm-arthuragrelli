# T08-P3 — apresentação de enums e copy

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Copy/enums e renderização devem ser separados de funcionalidade dos dados. Contratos delimitados: [J029](tasks/TASK-J029.md), [J033](tasks/TASK-J033.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Preparação local de UI; não declara integração, runtime ou fechamento espanhol.

## Contrato de apresentação

Convenção confirmada em `T08-I18N.md` e fontes `lib/i18n/idiomas.ts` / `dicionario.ts`: `pt-BR` padrão e `es`; a frase portuguesa é a chave de `t()`. Sem namespace novo. Dicionário e packet T08-I18N são de outro executor e não foram alterados.

`app/app/journey/_components/analytics/labels.ts` contém mapas frontend tipados e exaustivos dos enums de contrato: motivos, escopos, campos, operadores, maturidade, alcance, página, linhagem, disponibilidade, aplicabilidade, projeção retida, conhecimento, origem e valores de dispositivo/bot/SO/booleano. TSX compõe essas frases através do callback `t()`. Backend mantém códigos e fatos. Números, timestamps, IDs, referências, caminhos técnicos e labels confiáveis de páginas/campanhas continuam dados; não são enviados à tradução.

Booleanos são Sim/Não no contexto do sinal de VPN; disponibilidade permanece separada de valor e aplicabilidade. Projeção não exibida conserva disponível na origem e o motivo. Não há inferência de pessoa, abandono ou causalidade.

“Taxa maturada” permanece chave existente. Tooltip novo explicita alcance entre episódios maturados avaliáveis, sem mudar `matured_rate`, numerador ou denominador. Luna reconciliará a semântica espanhola da chave existente após revisão do dicionário.

## Chaves PT canônicas dos mapas

Lista única de 64 frases/nomes para Luna reconciliar no espanhol após freeze. Algumas podem já existir; esta lista não afirma ausência no dicionário nem autoriza tradução de dados de catálogo. Nomes de sistemas/dispositivos podem conservar grafia como nomes próprios em espanhol.

- `Identidade técnica ausente`
- `Identidade técnica ambígua`
- `Página não resolvida`
- `Página ambígua`
- `Horário de ocorrência ausente`
- `Relógios incompatíveis`
- `Horários de ocorrência empatados`
- `Observação incompleta`
- `Contexto ausente`
- `Entrada da coorte`
- `Alcance do alvo`
- `Contexto no episódio`
- `Tipo de dispositivo`
- `Sinal de bot`
- `Sinal de VPN`
- `Índice de confiança da identidade técnica`
- `Referência de campanha`
- `Sistema operacional`
- `Igual a`
- `Maior ou igual`
- `Menor ou igual`
- `Estado de disponibilidade`
- `Janela aberta`
- `Janela maturada`
- `Alvo alcançado`
- `Sem alcance observado`
- `Alcance indeterminado`
- `Site não identificado`
- `Página não identificada`
- `Página resolvida`
- `Linhagem completa`
- `Linhagem parcial`
- `Sem vínculo de linhagem`
- `Disponível na origem`
- `Ausente na origem`
- `Valor nulo explícito`
- `Objeto vazio`
- `Lista vazia`
- `Erro do provedor`
- `Valor inválido`
- `Aplicabilidade desconhecida`
- `Rótulo não reconhecido`
- `Valor restrito`
- `Versão da referência indisponível`
- `Conforme conhecido no corte`
- `Conhecimento corrigido`
- `Resposta do provedor v3`
- `Resposta do provedor v4`
- `Contexto de chegada`
- `iPhone`
- `iPad`
- `Android`
- `Computador`
- `Bot não detectado`
- `Bot classificado como bom`
- `Bot classificado como ruim`
- `iOS`
- `Windows`
- `Mac OS X`
- `macOS`
- `Linux`
- `Chrome OS`
- `Sim`
- `Não`

## Cinco chaves estáticas acrescentadas

- `Proporção de episódios maturados avaliáveis que alcançaram o alvo.`
- `Disponível na origem · valor não exibido`
- `Rascunho separado do resultado exibido. Todos os grupos usam AND; predicados de um grupo devem corresponder à mesma chegada e snapshot. Grupos distintos de Contexto no episódio podem ter testemunhas diferentes.`
- `Entrada da coorte seleciona episódios pela entrada; Alcance do alvo condiciona o alcance sem remover a âncora; Contexto no episódio seleciona pelo contexto conhecido no episódio.`
- `Valores booleanos e zero podem estar disponíveis. Valor nulo, ausência e erro do provedor são estados distintos; não são resultados negativos.`

## Chaves antigas sem uso nesta fatia

Luna deve verificar usos globais antes de remover entradas reutilizadas. Códigos dinâmicos anteriores (por exemplo true/false, scope/field/reason) não se tornam chaves inglesas de dicionário.

- `Disponível na origem · projeção withheld`
- `Null explícito`
- `Rascunho separado do resultado exibido. Todos os grupos usam AND; predicados de um grupo devem corresponder à mesma chegada e snapshot. Grupos episode_any distintos podem ter testemunhas diferentes.`
- `entry seleciona a coorte; target condiciona o alcance sem remover a âncora; episode_any seleciona por contexto no episódio conhecido.`
- `False e zero são valores disponíveis. Null, ausência e erro do provedor são estados distintos; não são resultados negativos.`

## Validação e limites

- `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/presentation.test.ts app/app/journey/_components/analytics`: 80/80 testes em seis arquivos. As 77 regressões P2 permanecem, mais três provas de apresentação; callbacks, gates, números e AST preservados.
- Typecheck focado na allowlist e imports: exit 0, verificando exaustividade. ESLint na allowlist: exit 0, sem avisos.
- Guard nativo `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/i18n-espanhol-cobre-a-tela.test.ts --reporter=verbose`: 4/5 passaram. O teste de prosa fora de `t()` passou após localizar literais dos arrays do Cockpit; o guard não foi alterado. A checagem de espanhol reportou as cinco novas frases estáticas acima e cinco frases de `app/design-agrelli/_components/journey-specimen.tsx`, fora desta allowlist.
- Mapas dinâmicos requerem reconciliação explícita desta lista; a checagem estática do guard não prova sua paridade.
- Paridade es completa e prova renderizada/browser em locale não padrão continuam pendentes de T08-I/T12 e do executor do dicionário. Nenhum servidor, banco, provider ou navegador foi iniciado nesta preparação.
