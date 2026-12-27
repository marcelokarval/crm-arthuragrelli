# jornada-fontes-e-metricas Specification

## Purpose

Preservar a semântica analítica pré-formulário da Jornada: origem técnica, resolução temporal de episódios, métricas com cobertura explícita e reprodução dos fatos autorizados usados em cada run.

## Requirements

### Requirement: Preservar origem técnica e chegadas explícitas

O ingresso FP360 SHALL capturar o recibo antes da derivação, preservar proveniência e estados de valor e contabilizar chegadas demonstráveis por ocorrência explícita. Identidade técnica nunca identifica uma pessoa; chegar à página do formulário não é submissão. A matriz de 226 caminhos é do corpus de referência, não um catálogo universal. Fonte de autoridade: fase vigente pré-Typeform, contrato Fingerprint e T02 em `docs/agrelli/`.

Rule: BR-J-FATO
Decision: approved

#### Scenario: Evento com duas chegadas e valor disponível

Scenario ID: AC-J-FATO-EXPLICITO
- **WHEN** o mesmo evento traz duas ocorrências CP explícitas distintas, com vínculo válido, e campos disponíveis `false` ou `0`
- **THEN** há um evento e duas chegadas; sem ocorrência explícita, o mesmo evento tem zero chegadas. `false` e `0` permanecem valores disponíveis no contexto e não são recodificados como `null` ou ausentes.

#### Scenario: Replay sem chegada e campo restrito

Scenario ID: AC-J-FATO-REPLAY
- **WHEN** o artefato FPJS é reprocessado sem chegadas explícitas ou um valor disponível na origem é restrito para projeção
- **THEN** o recibo precede a derivação, o replay reutiliza o artefato de origem e cria zero chegadas. A projeção restrita conserva `available` sem valor privado; ausente, nulo, inválido, erro e retenção restrita permanecem distinguíveis.

### Requirement: Resolver o tempo antes de agregar episódios

O motor SHALL resolver página e identidade por versão/corte, particionar episódios por organização, conexão, identidade técnica e versão de funil, ancorar na primeira entrada elegível e tratar alcance eventual e adjacência como relações diferentes. Prazo final é exclusivo para o alcance, não para a maturação. Fonte de autoridade: `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md` e aceites T02/T03/T04.

Rule: BR-J-TEMPO
Decision: approved

#### Scenario: Recorte preserva âncora e testemunha

Scenario ID: AC-J-TEMPO-PREFIXO
- **WHEN** uma entrada elegível já começou antes do período e o alvo está estritamente entre a âncora válida e seu prazo
- **THEN** o replay do prefixo conserva a âncora na formação e a primeira testemunha válida. A âncora anterior a `from` permanece fora da coorte `[from,to)`, sem reancorar pela reentrada. Retorno A→B→A é possível; um intermediário incerto pode suprimir adjacência sem retirar alcance eventual, que não comprova clique.

#### Scenario: Versão desconhecida ou chegada no prazo exato

Scenario ID: AC-J-TEMPO-CORTE
- **WHEN** a versão de página ainda não era conhecida no corte, há ambiguidade ou o único alvo ocorre no prazo exato
- **THEN** o corte anterior não usa versão ainda desconhecida; corte posterior pode usar versão conhecida e válida. Ambiguidade não se resolve por nome/UUID. São dois relógios: o alcance exige `occurred_at < deadline_at`; a maturação exige `as_of >= deadline_at`. Imediatamente antes do prazo o episódio está aberto; no corte exatamente no prazo está maturado. Uma chegada no prazo não qualifica como alcance em nenhum dos dois cortes. Maturação não certifica observabilidade suficiente.

### Requirement: Separar cobertura, filtros e denominador

A agregação SHALL calcular totais integrais por episódio, separar maturação, alcance, cobertura e exclusões e aplicar somente filtros tipados. Predicados de um grupo casam na mesma chegada, snapshot e revisão. Fonte: contrato analítico/T04/T05 e invariantes de filtros, outcomes e storage.

Rule: BR-J-METRICA
Decision: approved

#### Scenario: Volume igual com cobertura diferente

Scenario ID: AC-J-METRICA-COBERTURA
- **WHEN** uma fixture maturada tem 1.000 episódios e 160 alcances, com cobertura suficiente para os outros 840
- **THEN** esses 840 são sem avanço observado e a taxa maturada é `160/1000` (16%). Sem observabilidade suficiente para os 840, eles são indeterminados: a taxa é `160/160`, com a cobertura e as contagens explícitas, sem alegar 100% de todo o funil. Se `matured_evaluable` for zero, a taxa é `null`. Página de evidência e chegadas excluídas não mudam os totais do recorte.

`matured_rate = matured_reached / (matured_reached + matured_without_observed_reach)`. O denominador é `matured_evaluable`; se zero, a taxa é `null`. Episódios abertos, mesmo com alcance, e maduros indeterminados não entram no cálculo.

#### Scenario: Predicados isolados e campo fora do contrato

Scenario ID: AC-J-METRICA-FILTRO
- **WHEN** os predicados de um grupo só casam em snapshots distintos ou a consulta tenta filtrar browser/cidade como campos do funil
- **THEN** não fabricar correspondência; rejeitar o campo não suportado. Grupos `episode_any` independentes podem casar chegadas diferentes sem quebrar a correlação dentro de cada grupo.

Nos escopos `entry`, `target` e `episode_any`, `state` é permitido para os cinco campos: `device.device`, `signal.bot`, `signal.vpn`, `identity.confidence.score` e `campaign.reference`. `eq` exige o tipo de cada campo (VPN é booleano); `gte` e `lte` são exclusivos de `identity.confidence.score` na faixa [0,1], e são recusados para VPN e os demais campos.

A referência de campanha preserva o namespace da conexão, a versão da chave e a atribuição declarada da entrada; não identifica causalidade, conta, nome, custo ou gasto. Qualidade é medida no grão chegada; motivos sobrepostos não são somados como exclusões distintas.

#### Scenario: Filtro de coorte versus filtro de alcance

Scenario ID: AC-J-METRICA-ESCOPO
- **WHEN** `entry` seleciona episódios pelo contexto da âncora ou `episode_any` seleciona por ocorrência no episódio conhecido no corte
- **THEN** aplicar `entry` ou `episode_any` só reduz a coorte quando efetivamente exclui episódios; não reancora. `target` preserva a âncora e a coorte, mas qualifica a testemunha de alcance: se a primeira chegada não satisfizer o filtro, uma chegada posterior elegível no prazo pode ser a primeira testemunha qualificada.

Se `target` desqualificar a única testemunha de um episódio maturado, o denominador avaliável pode mudar: sem cobertura suficiente, o episódio é `indeterminate` e sai do denominador; com cobertura suficiente e sem anomalias, é `not_observed` e continua avaliável. A ausência de cobertura não remove o episódio da coorte.

### Requirement: Reproduzir com fatos retidos e reautorizar o cursor

A leitura SHALL fixar fatos minimizados, versões e digest do run, reautorizar cada acesso e verificar a retenção no gate final. O servidor persiste só o hash do cursor e seu binding. Fonte: contrato analítico, T05/T06 e correção de teste J048.

Rule: BR-J-RUN
Decision: approved

#### Scenario: Run retido e evidência da seleção original

Scenario ID: AC-J-RUN-RETIDO
- **WHEN** o principal ainda está autorizado e os fatos, versões e cursor permanecem compatíveis e retidos
- **THEN** a página preserva o run, seleção e total integral; reapresentar o run não renova validade nem recaptura fatos silenciosamente.

O binding inclui tenant, run, conjunto factual, resultado, seleção e limites. O gate final vale inclusive na última página.

#### Scenario: Conhecimento no corte versus recálculo corrigido

Scenario ID: AC-J-RUN-CONHECIMENTO
- **WHEN** uma revisão ou chegada tardia é conhecida depois do corte original
- **THEN** `as_known` conserva a seleção factual e as revisões conhecidas naquele corte. `corrected` produz um novo run com novo corte e conjunto factual, sem modificar nem se apresentar como reprodução do run anterior.

#### Scenario: Prazo, revogação ou binding inválido

Scenario ID: AC-J-RUN-RECUSA
- **WHEN** expira o run/factset antes do gate final, a autorização muda ou o cursor é usado para outra seleção/tenant
- **THEN** recusar e não confirmar a página. Se houver interrupção no commit, retornar a incerteza, sem declarar rollback; cleanup não extrapola o orçamento nem devolve cliente inseguro.
