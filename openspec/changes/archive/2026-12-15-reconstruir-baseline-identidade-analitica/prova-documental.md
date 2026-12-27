# Recibo da execução documental pré-revisão

Escopo: reconstrução Visual no checkout `feat/agrelli-persistencia`, base e HEAD Git `b1de2084e21543a96a458cdefae30a4cbb7846ca`; pacote de partida `f6ae583d54a0441ddc96b4aa617ef09203db2ac4e1e60e8a1f58d30d715fd0f9`. Os documentos vigentes de A3 foram recapturados no manifesto atual; a cronologia anterior continua na fonte. O novo `preflight` após a atualização do manifesto retornou candidato provisório `7d805875c37f491967a84000b9cb498d88b903f96f68d2002a53928d65bc39dd`; não é o candidato de revisão após o registro da prova e checkboxes.

## Reprodução em somente leitura

Na raiz Git do CRM, com o Node e o TypeScript já instalados no checkout (`v24.20.0` e `6.0.3` observados):

```sh
set -eu
D=openspec/changes/reconstruir-baseline-identidade-analitica
node "$D/prova-documental.cjs"
node "$D/prova-documental.cjs" | sha256sum
```

Exit **0**; stdout literal abaixo, SHA-256 `cb6a5e14f713d09edbbb47886ec569f1dbededbf71f42f303ff8c908099c5262`. SHA-256 de [prova-documental.cjs](prova-documental.cjs): `32d7e31f8e9f245fb1f611cc2ded0fb3241b92aeaaa3ac72190d82cf4ab59cd7`. O script nomeia cada fonte e aplica a mesma asserção ao trecho original e à contraprova em memória. A projeção utiliza casos sintéticos de modo/caminhos, catálogo filtrado, viewport, atores/papéis, run/cursor e a fixture dourada já rotulada. Só avalia recortes puros isolados, AST/regras estáticas, conteúdo do índice e asserções de testes existentes. Não carrega setup, processo do app, autenticação, banco, navegador, ambiente ou qualquer suíte.

```text
1.1 BR-IA-MODO AC-IA-MODO-TENANT | estática + função pura | íntegro: ausência → analytic-tenant em /app/journey; mesmo frame sem key, componente usa preferência do SO | recusado: default não cobre o tenant
1.1 BR-IA-MODO AC-IA-MODO-LIMITE | função pura | íntegro: piloto: raiz/subrota Analítico, prefixo vizinho legado; modo legado mantém Inbox legado | recusado: fronteira do segmento piloto
1.1 BR-IA-MARCA AC-IA-MARCA-PADRAO | estática + asserções inspecionadas | íntegro: aba troca resolvedTheme e limpa link; Apple 180 e manifest 192/512 usam variante universal sem query | recusado: Apple não alterna variante com a aba
1.1 BR-IA-MARCA AC-IA-MARCA-OVERRIDE | estática + asserções inspecionadas | íntegro: nome Agrelli com semente não cobalto conserva derivação; logo explícito impede reconhecimento por alias; sem fetch | recusado: semente de cor substituída por heurística
1.1 BR-IA-COMPONENTES AC-IA-COMPONENTES-ESTADOS | projeção estática CSS + asserções inspecionadas | íntegro: disabled comum usa neutro; busy bloqueado conserva variante; teste inspecionado cobre disabled e associação de campo | recusado: disabled neutraliza busy
1.1 BR-IA-COMPONENTES AC-IA-COMPONENTES-PORTAL | estática; teste Radix Dialog inspecionado | íntegro: Sheet usa Portal/Content Radix; tema Analítico escopado; retorno de foco é asserção inspecionada em Dialog do mesmo primitive, não browser Sheet | recusado: portal passaria sem âmbito analítico
1.2 BR-IA-NAV-CATALOGO AC-IA-NAV-ESPECIFICO | projeção pura com catálogo sintético + asserções inspecionadas | íntegro: detalhe de pipelines → Comercial com hub /app/crm e deduplicação do ativo no menu | recusado: rota menos específica venceu
1.2 BR-IA-NAV-CATALOGO AC-IA-NAV-NEGADO | projeção pura com catálogo filtrado sintético | íntegro: catálogo filtrado entrega /app/settings/profile, não /app/settings nem /admin; sem avaliar guard real | recusado: fallback oferece entrada fora do filtro
1.2 BR-IA-NAV-FRAME AC-IA-NAV-TRILHO | largura CSS + ação inspecionada + asserção | íntegro: 248/64; escrita e leitura concordam em sidebar_collapsed=1; Escape/retorno de foco em asserção inspecionada | recusado: medidas Analítico aberto/recolhido divergentes
1.2 BR-IA-NAV-FRAME AC-IA-NAV-DRAWER | projeção estática de viewport e papéis dos slots | íntegro: drawer substitui identidade/navegação visível em mobile; usa a mesma projeção, toggle de cookie reservado ao desktop | recusado: seletor também montado na casca desktop em mobile
1.3 BR-IA-VITRINE-ROTA AC-IA-VITRINE-ENTRADA | layout isolado + matcher puro | íntegro: layout antigo interrompido por redirect para /design-agrelli; matcher público habilita exatamente a entrada nova | recusado: Missing expected exception: entrada antiga montaria antes de redirecionar
1.3 BR-IA-VITRINE-ROTA AC-IA-VITRINE-EXATA | matcher puro | íntegro: subrota, prefixo semelhante e Inbox não públicos | recusado: exceção pública abriu outro caminho
1.3 BR-IA-VITRINE-PROVENIENCIA AC-IA-VITRINE-ROTULO | fixture isolada + acervo | íntegro: 01 Aprovada, 02 Complemento; 99 caminhos presentes; duas páginas sintéticas, cursor desconhecido indisponível | recusado: 02 indevidamente promovida
1.3 BR-IA-VITRINE-PROVENIENCIA AC-IA-VITRINE-SEM-EFEITO | callback isolado com fixture, sem transporte | íntegro: callback permite run sintético e recusa outro run; não há invocação de transporte nesse recorte | recusado: callback deixou de ser local
1.4 BR-IA-COMP-INBOX AC-IA-COMP-INBOX-LARGO | projeção estática CSS | íntegro: 1279/1000→2 Sheet; 1280/1000→3 inline; 1280/999→2 Sheet; não prova redimensionamento real do rascunho | recusado: terceira coluna ignorou uma fronteira
1.4 BR-IA-COMP-INBOX AC-IA-COMP-INBOX-DUAS | projeção estática CSS e seletor puro | íntegro: 768/680→2 Sheet; 767/680 e 768/679→1 Sheet; seleção alterna lista/conversa | recusado: segunda coluna ignorou uma fronteira
1.4 BR-IA-COMP-INBOX AC-IA-COMP-INBOX-ESTREITO | AST/slots e CSS; teste readonly inspecionado | íntegro: voltar em toolbar independente do objeto/404, chama handleSelect(null); readonly continua bloqueado no Composer | recusado: voltar depende de conversa carregada
1.4 BR-IA-COMP-JORNADA AC-IA-COMP-JORNADA-RESULTADO | estática e asserção inspecionada | íntegro: setDraft não cancela a leitura aplicada; teste inspecionado contrapõe coorte em edição e run atual; período e janela distintos | recusado: editar rascunho invalida leitura aplicada
1.4 BR-IA-COMP-JORNADA AC-IA-COMP-JORNADA-VAZIO | AST de rota + asserções de estados inspecionadas | íntegro: guard negado não monta workspace; 200/items vazio e forbidden permanecem distintos, sem canvas sintético | recusado: negação monta workspace
1.4 BR-IA-COMP-FAMILIAS AC-IA-COMP-FAMILIAS-CONTROLE | AST por ramo e tabela | íntegro: loading e erro retornam antes das métricas; Funis conserva ação por linha, sem checkbox em lote | recusado: loading deixou de ser retorno de estado
1.4 BR-IA-COMP-FAMILIAS AC-IA-COMP-FAMILIAS-GUARD | predicado isolado + guard e asserções inspecionadas | íntegro: CTA sem conexão: manager não, admin sim, plataforma autorizada sim, suporte não; layout de plataforma chama guard próprio | recusado: manager recebeu CTA de admin
2.1 | 43 F + 11 V + 33 caixas: 87 estados/destinos e 33 âncoras conferidos; seis controles recusados; entradas docs/branding/arquitetura e links internos nas duas profundidades conferidos; 9 tarefas residuais preservadas. Revisão independente pendente.
21 pares documentais: íntegros aceitos e contraprovas recusadas; 55 fontes lidas e vinculadas.
```

## Limites para o aceite

- Para `1.1`–`1.4`, a conclusão é qualificação **documental** do delta. Asserção inspecionada não foi executada como teste de aplicativo. Escopo Radix compartilhado não é prova de foco em Sheet no navegador; código CSS e configuração de slots não verificam rascunho num redimensionamento real. Índice mais censo de 99 paths não prova igualdade com originais. Guard estrutural do código/rota não é teste de acesso autenticado, nem prova de backend da Jornada.
- `2.1` tem rastreabilidade e navegação verificadas pelo autor, mas a checklist fica aberta: a Lead ainda precisa obter revisão independente deste digest e avaliar a classe da prova documental para o guard. Não se preencheu `verify.md`, `evidence.json` ou retrospectiva, nem se reaproveitou a revisão da preparação como revisão desta execução. Nenhuma equivalência com RED/GREEN histórico ou prova operacional.
- A3 reconciliou as orientações vigentes e relatou a projeção de release; esta aplicação consome somente os pontos de entrada reconciliados e não reexecuta release nem fecha F7.3. Autoridades irmãs `../AGENTS.md` e `../agrelli-governance/README.md` continuam ausentes neste checkout; nenhum contrato transversal foi inferido por isso.
