# Reexecução documental — correção 1, antes de revisão independente

O [recibo da primeira execução](prova-documental.md) permanece histórico; seus comandos, hashes e conclusões dizem respeito ao candidato anterior. Esta reexecução parte do pacote `65c8eaefd27059edbe5d1ec0675191defa77662aa07c6c6ecd7a3ad49167058a`, base/HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`. No recorte atual, o manifesto tem 115 caminhos, inclusive README Jornada `0517c8f148297c2d41c556b4cff322ea697cb36b7848e2e8abdd7b6422afc7d4` e VISUAL `432a5204a2c25127989fd5d5dbcbdddf1f23f0103ce252d07bdbaab77ec1d5f3`. Os 69 insumos efetivamente lidos pelo verificador estão listados no manifesto.

## Como reproduzir

Na raiz Git do CRM, com Node `v24.20.0` e TypeScript `6.0.3` já disponíveis:

```sh
set -euo pipefail
D=openspec/changes/reconstruir-baseline-identidade-analitica
node "$D/prova-documental.cjs"
node "$D/replay-revisao.cjs"
node "$D/prova-documental.cjs" | sha256sum
node "$D/replay-revisao.cjs" | sha256sum
```

Os dois comandos retornaram **exit 0**. SHA-256 da saída literal de `prova-documental.cjs`: `1fb4a631c489fe74844492fbc5a3f3cde297196d7bf172aa52934a2c07dd1a90`; do replay: `d5d4a7d04f9aa277ac2e1c8d5c8b4f5619a66c8240abe8e181704a27c4deb821`. O primeiro imprime uma linha por ID/BR/AC, com fonte íntegra, contraste recusado e resultado dos dois campos do delta. O segundo imprime os motivos específicos de recusa, antes de qualquer verificação de hash. Só usa transformações de fonte em memória, funções puras com entradas sintéticas e inspeção estática de condições, consumidores e asserções; não executa o produto, suites, browser, autorização, release nem acesso externo.

### Reprodução do problema e reaceite técnico do autor

Antes da edição, interceptei `fs.readFileSync` da prova antiga para substituir o texto retornado, sem gravar arquivos. Os dois conjuntos de cláusulas invertidas (WHEN/THEN, IDs intactos), Sheet sem marcador, drawer com `modules:[]`, declaração de uma coluna no bloco largo, predicado de loading invertido, assunto F0.1 alheio ao PRD e a troca F4.2 → `NAV-CATALOGO` foram **aceitos indevidamente**. Depois, as mesmas famílias de mutação produziram a saída abaixo. O replay atual importa somente o verificador documental, não o produto.

```text
Posições ativa e archive simulada: mesma saída, resolução pela raiz Git, nenhum arquivo movido.
THEN com IDs preservados: recusado — COMP-INBOX-LARGO THEN: condição/resultado não concorda com a relação qualificada
WHEN com IDs preservados: recusado — COMP-INBOX-LARGO WHEN: condição/resultado não concorda com a relação qualificada
Sheet sem marcador: recusado — Sheet sem ligação ao seletor de tema
drawer sem destinos: recusado — drawer recebeu projeção diferente do desktop
Inbox com declaração de uma coluna: recusado — terceira coluna ignorou uma fronteira
loading invertido: recusado — predicado de loading/erro invertido
F0.1 com assunto alheio: recusado — assunto sem vínculo com a origem: F0.1
F4.2 com requisito trocado: recusado — contrato não corresponde à obrigação: F4.2
```

O replay coletivo interrompe na primeira cláusula inválida. Separadamente, `prova-documental.cjs` confronta **cada** cláusula intacta e sua alteração localizada: 21 fontes base com controle negativo por par, **42 contraprovas de delta** mantendo cada ID e **oito controles** da rastreabilidade. Para revisão da prosa, [rubrica-deltas.cjs](rubrica-deltas.cjs) usa uma forma editorial fechada: compara relações completas (incluindo conjunções, papéis e negativas) e captura operandos para casos executáveis. Não é um interpretador parafrástico nem um segundo contrato. Uma edição legítima de redação requer novo cotejo; uma frase que apenas contém palavras aprovadas não satisfaz as relações. As asserções em fontes reais e as condições sintéticas abaixo são independentes do texto do delta.

| Par (sufixo de `AC-IA-`) | Condição e resultado cotejados no consumidor; limite |
|---|---|
| MODO-TENANT | O default de `lib/env.ts` alimenta AppShell. A expressão de `ThemeProvider` resolve Sistema→escuro/claro pelo snapshot do SO e conserva uma escolha clara explícita sob SO escuro. O frame tem um slot estável sem key; falsear o default, fixar Sistema em light ou introduzir key reprova. Não é ensaio de hidratação. |
| MODO-LIMITE | `resolveVisualMode` recebe segmento exato/subrota versus `/app/inbox-other` e `legacy` em Inbox. Prefixo cru reprova. `isPublicPath` e o frame não são substitutos da autoridade de rota. |
| MARCA-PADRAO | `AnalyticChrome` escolhe assinatura/X pelo trilho; handler `brand-icon` resolve `theme=dark` versus ausente, renderizador indexa PNG pelo tema, troca na aba limpa o link. Apple 180 e manifest 192/512 sem query preservam variante clara; variante fixa ou X substituído são rejeitados. Sem fetch ou imagens decodificadas em browser. |
| MARCA-OVERRIDE | `apresentarMarcaAnalitica` devolve nome e logo explícitos; `tokensDaMarcaAnalitica` efetivamente devolve cobalto na semente normalizada e valor diferenciado para `#a22e59` nos dois temas. Sobrescrever a saída após a derivação ou apagar o logo reprova; ícone não busca o URL remoto. |
| COMPONENTES-ESTADOS | O seletor neutro de `analytic-controls.css` exclui `aria-busy=true`. A asserção existente monta Button `aria-busy disabled`, preserva `data-variant`, não chama onClick e associa erro de campo por `aria-describedby`. Remover a exclusão reprova. Label/annúncio e semântica são confrontados na fonte, não medidos por leitor de tela. |
| COMPONENTES-PORTAL | `SheetTrigger`, Portal e Content são do Radix Dialog; o marcador `data-analytic-overlay="sheet"` liga Content ao seletor escopado, e props seguem ao Content. Remover marcador ou alargar para body cru reprova. O retorno de foco é contrato do primitive e asserção de Dialog inspecionada, sem novo ensaio de Sheet em browser. |
| NAV-ESPECIFICO | Rota de detalhe de pipelines vence `/app/settings` e mantém Comercial/hub; no consumidor, nova `routeKey` escolhe `activeModuleId`, expande o grupo, e o pai não ganha `aria-current` se o destino já o recebe. Inverter escolha ou perder expansão reprova. |
| NAV-NEGADO | `searchable` consome `destinosDaInterface`, que filtra catálogo pelo papel e preset antes do fallback. O agente com allowlist sintética não ganha API tokens, Jornada excluída ou plataforma; módulo vazio é omitido e fallback usa destino admitido. O teste não concede acesso de backend. |
| NAV-TRILHO | 248/64 e header64 no CSS; a escrita e a leitura usam `sidebar_collapsed`. Trilho abre Popover e o teste existente liga Escape ao mesmo trigger; o Content não muda de key. Contraprovas incluem mudar largura, retorno ao body ou remontagem do filho. Sem executar cookie/foco no browser. |
| NAV-DRAWER | `width < 1024px` aciona o drawer e só uma identidade com seletor; ambos os menus consomem a mesma `navigation`, abertura exige `open && mobile`, e toggle persistente não está no footer do drawer. A projeção vazia exclusiva no drawer é rejeitada. |
| VITRINE-ENTRADA | Matcher exato aceita a vitrine sem sessão; o layout antigo só chama redirect para ela. Stub de redirect interrompe a função, ausência do redirect reprova. Não mede status HTTP. |
| VITRINE-EXATA | Matcher real recusa `/design-agrelli/private`, `/design-agrelli-extra` e `/app/inbox`; retirar âncora reprova. |
| VITRINE-ROTULO | O índice liga 01 à composição aprovada e 02 ao complemento; a demonstração, não a prancha 02, usa golden DTO sintético. Callback devolve duas páginas e recusa cursor adicional. Promover o complemento reprova. 95/97/99 permanecem marcos diferentes; 99 é presença de caminhos, não comparação de bytes. |
| VITRINE-SEM-EFEITO | Callback recusa run estranho e admite fixture; galeria filtra `gallery.json` por grupo/consulta e é `setSelected(i)` que abre a entrada histórica com o estado de aprovação do índice. Operação inventada no callback reprova; o recorte não ativa motor nem prova uma ausência global de egress. |
| COMP-INBOX-LARGO | A condição media/container e o valor real de `grid-template-columns` dão 2/3/2 para 1279/1000, 1280/1000 e 1280/999; display da ficha/toolbar separa Sheet de inline. Uma única coluna no bloco largo reprova; slot Composer sem key e teste readonly corroboram continuidade, não resize real. |
| COMP-INBOX-DUAS | 768/680 → duas, Sheet, sem voltar; 767/680 e 768/679 → uma, Sheet, voltar com seleção, pelo bloco efetivo e precedência analítica. Helper de seleção não é prova de colunas. |
| COMP-INBOX-ESTREITO | AST localiza o voltar no toolbar governado por `Boolean(selectedId)`, fora de loading/404; `handleSelect(null)` limpa a seleção. `blockedReason` readonly chega ao Composer. Mover voltar para o ramo carregado reprova. |
| COMP-JORNADA-RESULTADO | `invalidate(true)` preserva leitura aplicada; projeção valida seleção do DTO e usa run, `as_of`, versão de política e cobertura. Cockpit consome `matured_reached / matured_evaluable`; confundir coorte e janela de 24 h no delta ou trocar denominador reprova. Nenhum run vivo. |
| COMP-JORNADA-VAZIO | `access.ok` decide montagem; catálogo `items.length === 0` toma ramo sem grafo/número, e asserções existentes distinguem `200/items0`, forbidden e indisponível. Inverter condição do vazio ou montar na negação reprova. |
| COMP-FAMILIAS-CONTROLE | Predicado real de Desempenho retorna antes de acessar métricas em loading/erro/ausência; Funis preserva arquivamento por linha e não tem checkbox em lote. Inverter loading ou adicionar checkbox reprova, ainda que rótulos permaneçam. |
| COMP-FAMILIAS-GUARD | Guard de plataforma é aguardado e redireciona sem vínculo antes de devolver ator ao layout; o CTA sem conexão distingue manager, manager em suporte e admin do tenant. Remover a interrupção negativa ou ampliar CTA a manager reprova. Nenhuma autenticação executada. |

## Disposição

Os quatro grupos `1.1`–`1.4` mantêm a qualificação **documental**. `2.1` continua aberta aguardando revisão independente do novo digest; o mapa preserva 43 F, 11 V, 33 caixas, os estados literais e os nove resíduos. Os assuntos de F/V agora são confrontados literalmente com a tabela/DAG de origem e os códigos de requisitos por disposição individual, incluindo troca por outro código válido na mesma tarefa. J049–J055 permanecem referências, não tarefas da reconstrução. Os dois recibos e scripts são artefatos de evidência, não checklists paralelas. Não se registra `policy_test` integral, `verify`, retrospectiva, sync ou archive nesta correção.
