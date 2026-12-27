# Correção documental 2 — execução pré-revisão

Partida: pacote `971d2b041987560d0742663a28705bbf94bd12f6e94593af9946b0de5ebc3bb8`, branch `feat/agrelli-persistencia`, base e HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`. Os [recibos anteriores](prova-correcao-1.md) não foram reescritos. O `preflight` refeito antes de editar retornou `c187e3693e6bc3d6ceb5a013841c5c599f5b3d42444509b1b6c3ac74353eed74`: as fontes da Jornada já estavam atualizadas, portanto o digest do Bridge não deveria coincidir com a execução anterior apesar do mesmo pacote. Recapturados `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md` (`908a5311c61fea84178ebb53482ede7b4e04a7feed6b7824a0a537d38d5538d9`) e `docs/agrelli/jornada-aquisicao/T05-FILTROS.md` (`c8f47b83e9ed69d129232b9a80809a12bb8a75d6839a7998b17c3372fb48780a`).

## Reprodução

Da raiz Git do CRM, com Node/TypeScript já disponíveis, usar o diretório real da mudança. Após eventual archive autorizado, apontar `D` ao diretório `openspec/changes/archive/<data>-reconstruir-baseline-identidade-analitica`; o verificador resolve a raiz Git a partir de sua localização e o replay importa seus auxiliares da mesma pasta.

```sh
set -euo pipefail
D=openspec/changes/reconstruir-baseline-identidade-analitica
node "$D/prova-documental.cjs"
node "$D/replay-revisao.cjs"
node "$D/prova-documental.cjs" | sha256sum
node "$D/replay-revisao.cjs" | sha256sum
```

Os dois procedimentos retornaram exit 0. Saída de `prova-documental.cjs`: SHA-256 `a41ef00a69b8cc12042bd8ba548fc9c8999bdab76d1f2a14b4eb604f28f14c4a` (21 pares, 42 contrastes de cláusula e 71 fontes diretamente lidas). Saída do replay: SHA-256 `4f3ae21bb573f7faaa848be3627ac0d61b42732a6ac8401634babae075f75c31` (22 casos recusados no motivo esperado, incluindo os oito anteriores, e equivalência de saída na profundidade de archive simulada). O manifesto vincula 116 caminhos; o número de fontes lidas pelo procedimento é um recorte desse inventário, não o denominador de produto.

Antes da correção, usando o replay ampliado e o verificador anterior, as 13 mutações de fonte, corpo normativo e disposição abaixo foram **aceitas indevidamente**. Para reproduzir essa observação, o laço foi limitado a `attempts.slice(8)` antes da inserção do caso adicional de Meta Ads; substituí em memória as asserções de rejeição do laço por impressão de `result.error?.message` ou `ACEITO INDEVIDAMENTE`, mantendo a asserção de que cada injeção atingiu a fonte. O replay posterior conserva as asserções de erro esperado e não usa hash para aceitar ou rejeitar alterações. O `THEN` antigo de Meta Ads também contradizia diretamente o predicado íntegro: ele já devolvia `true` para manager com autoridade de plataforma fora de suporte, caso que o delta omitia.

Saída observada dos 14 contrastes acrescidos ao replay:

```text
Sistema usa o snapshot do servidor no cliente: recusado — snapshot cliente de Sistema diverge da inscrição real
Button sobrescreve aria-busy após o spread: recusado — Button sobrescreve atributo depois de repassar props
Sheet cancela foco ao fechar: recusado — Sheet substitui retorno de foco ou Escape do primitive
Destino não recebe aria-current: recusado — destino perde aria-current
Popover do trilho não abre: recusado — RailModule não liga abertura, disparador e conteúdo ao mesmo Popover
Espécime desliga as ações da Jornada: recusado — espécime não entrega callbacks ao consumidor
Galeria pinta tudo como Aprovada: recusado — galeria não exibe estado do item
Ficha em Sheet perde disparador: recusado — Sheet inacessível: disparador ou toolbar oculto
Norma de três colunas aceita OU: recusado — corpo de COMP-INBOX diverge do consumidor em viewport 1279/útil 1000
Norma de duas colunas aceita OU: recusado — corpo de COMP-INBOX diverge do consumidor em viewport 768/útil 679
Vazio da Jornada inventa conversões: recusado — retorno vazio contém conteúdo que não é o estado de catálogo
Loading de métricas inventa conversões: recusado — retorno de métricas contém conteúdo que não é carregamento ou erro
F7.2 declara remoção do legado: recusado — disposição F7.2 não conserva o rollback existente
Meta Ads perde a via independente de plataforma: recusado — COMP-FAMILIAS-GUARD THEN: condição/resultado não concorda com a relação qualificada
```

## Cotejo de reaceite documental, por achado

Esta rubrica é para leitura humana do recorte, não outro runner. Para cada linha, abrir o consumidor no checkout de revisão, seguir a condição até a expressão/saída indicada, confrontar o ramo vizinho e consultar a recusa específica do replay. Se houver deriva, reavaliar a conclusão; uma busca isolada, o número de casos ou a presença de seletor não bastam.

| Achado | Fonte vigente e contraste discriminante | Limite da prova |
|---|---|---|
| `MODO-TENANT` — snapshot cliente | `lib/theme.tsx`, `ThemeProvider`: o segundo `useSyncExternalStore` recebe, em ordem, inscrição, `getSistemaSnapshot` e fallback `getSistemaSnapshotDoServidor`. Em Sistema, escuro do dispositivo resolve escuro no cliente; a escolha clara explícita prevalece. Fornecer o fallback do servidor no lugar do snapshot cliente rompe esse encadeamento. | Verifica ligação de funções e predicado puro, sem hidratação ou troca real de tema. |
| `COMPONENTES-ESTADOS` — precedência | `components/ui/button.tsx`, `<Comp>`: o spread efetivo preserva `aria-busy`, `disabled`, nome, `onClick` e `children`; `analytic-controls.css` aplica neutro só ao desabilitado sem busy. Acrescentar `aria-busy={false}` após o spread invalida a garantia do consumidor. | AST e seletor; bloqueio e nome também cotejados com asserção existente, não sessão de acessibilidade. |
| `COMPONENTES-PORTAL` — retorno de foco | `components/ui/sheet.tsx`, `SheetTrigger` e `SheetPrimitive.Content`: o wrapper liga o marcador ao CSS e não intercepta Escape/retorno. Inserir callback de cancelamento em `onCloseAutoFocus` rompe a delegação mesmo com o marcador intacto. | Confirma a delegação ao Radix no wrapper, não o foco observado em browser, nem proíbe um futuro chamador de documentar exceção. |
| `NAV-ESPECIFICO` — indicador efetivo | `ModuleDestinations` de `AnalyticNavigation.tsx`: o link com `href={item.href}` tem `aria-current` somente quando o `activeHref` é o próprio destino; avaliar a expressão para pipelines e um destino diferente. Remover o atributo reprova, ainda que o pai não duplique o indicador. | Predicado do JSX; não comprova árvore de acessibilidade em browser. |
| `NAV-TRILHO` — abertura | `RailModule` no mesmo arquivo: um `Popover` com `open={open}` e `onOpenChange={setOpen}` contém o disparador e o conteúdo. Fixar `open={false}` desconecta o estado. As asserções históricas de Escape/foco referem-se ao mesmo tipo de controle. | Wiring do popover e asserção inspecionada; não reexecuta teclado. |
| `VITRINE-ROTULO` / `VITRINE-SEM-EFEITO` — consumidor | `journey-specimen.tsx` entrega `actions` ao `<JourneyAnalytics>` que consome o callback limitado a duas páginas; `actions={{}}` corta ambas. Em `gallery.tsx`, o Badge da grade traduz `i.status`; pelo mesmo filtro, um item histórico continua histórico e a prancha aprovada continua aprovada. Trocar a expressão por “Aprovada” reprova para o primeiro. | Estado/cursor sintéticos, não run real. 95/97/99 continuam marcos distintos, sem igualdade de bytes. |
| `COMP-INBOX-LARGO` / `COMP-INBOX-DUAS` — Sheet e corpo da regra | `InboxLayout.tsx` liga `Sheet open/onOpenChange` a um `SheetTrigger` e ao conteúdo. `inbox-analytic.css` mantém disparador e toolbar visíveis sem ficha inline; esconder o disparador reprova. O corpo **COMP-INBOX** é avaliado nas mesmas células CSS: 1279/1000 e 1280/999 não são três colunas; 767/680 e 768/679 não são duas. Trocar **e** por **ou** em qualquer conjunção reprova sem alterar WHEN/THEN. | Projeção estática de CSS e slots; nenhuma medição de viewport, resize, rascunho ou foco real. |
| `COMP-JORNADA-RESULTADO` — fontes recapturadas | `CONTRATO-ANALITICO.md` e `T05-FILTROS.md` distinguem coorte `episodes_total` de `matured_evaluable`. Perder a única testemunha do alvo conserva a coorte; cobertura insuficiente/anomalia leva a `indeterminate` e 1/1 → `null`; cobertura suficiente sem anomalia leva a `not_observed` e 1/1 → 0/1. `AnalyticsCockpit.tsx` usa o segundo denominador, não o total da coorte. | Cotejo de contrato e consumidor visual, sem executar o cálculo do backend. |
| `COMP-JORNADA-VAZIO` / `COMP-FAMILIAS-CONTROLE` — saída | O JSX do catálogo vazio em `AnalyticsWorkspace.tsx` só apresenta o estado sem configuração. O retorno antecipado em `MetricsClient.tsx` só apresenta carregamento ou erro. O check lê texto renderizável e tradução literal nos ramos: incluir “Conversões: 0” em qualquer um reprova, mesmo mantendo o predicado e os componentes. | Forma dos ramos presentes; não extrapola a textos produzidos futuramente por componentes diferentes. |
| `COMP-FAMILIAS-GUARD` — Meta Ads e plataforma | `app/app/ads/meta/page.tsx`: CTA sem conexão quando admin do tenant **ou** plataforma fora de suporte. Manager sem essa autoridade não recebe; plataforma fora de suporte com papel tenant manager recebe; plataforma em suporte com papel manager não recebe; papel tenant admin mantém sua via independente. O guard do layout `/admin` continua aguardado e redireciona sem vínculo. Eliminar a via de plataforma no delta ou no predicado reprova. | Predicado isolado e inspeção da saída protegida; não usa atores reais e não certifica configuração/solicitação de provedor. |
| `2.1` — F7.2 | `design.md` registra redirect **e** opção legado; conferir `app/design/layout.tsx`, `lib/env.ts` e o resolvedor em modo `legacy`. O texto falso de retirada global é repelido mesmo com o mesmo `implemented`, mesmo requisito e mesmos destinos. | O contraste cobre a disposição conhecida de F7.2; diferenciar histórico e residual dos demais itens ainda faz parte da leitura independente de 2.1. |

O escopo preserva os 21 pares, os oito contrastes anteriores de revisão, 87 origens e nove resíduos. A nova conferência automatizada é finita e complementada pela leitura acima; não afirma detecção de toda mutação possível. **2.1 aguarda parecer independente deste candidato.** As caixas de qualificação documental não significam aceite de `policy_test` integral, execução de produto, `verify`, sync ou archive.
