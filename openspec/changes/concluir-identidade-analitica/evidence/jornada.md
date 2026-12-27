# 2.3 — Parecer de integração visual da Jornada

**Disposição para revisão independente:** admitir por referência a apresentação local da Jornada **sem configuração nesta página do catálogo e sem run aplicado**, no recorte histórico AS.5/AS.6. A composição preenchida controlada demonstra apresentação e interação no alcance da fixture. Há também uma prova real preenchida do **read model anterior**; ela não é comparável à integração analítica atual. Não foi localizado nas entradas examinadas um recibo autorizado e comparável de catálogo configurado, run e Investigação para o candidato visual. `jornada-visual-disposta` é uma entrega documental a ser aceita pela Lead, não um aceite do domínio.

## Autoridade e caminho de leitura

- **Consumidor Visual:** [PROVA-SEAM e seus dois cenários](../specs/agrelli-verificacao-integrada-visual/spec.md#requirement-prova-seam--consumo-de-prova-da-jornada-pelo-domínio-visual) → [microcontrato 2.3](../plan.md#task-23-aceite-da-ligação-visual-da-jornada) → [COMP-JORNADA](../../../specs/agrelli-composicoes-analiticas/spec.md#requirement-comp-jornada--apresentação-operacional-sem-fabricar-dado) e [VITRINE-PROVENIENCIA](../../../specs/agrelli-vitrine-analitica/spec.md#requirement-vitrine-proveniencia--demonstrações-rotuladas-e-acervo-inteligível) → [DESIGN 2.4](../../../../DESIGN.md#jornada--composição-de-referência-validada). Visual verifica composição, estados e ligação observável; a imagem aprovada, o DTO e a vitrine não concedem acesso nem disponibilidade de catálogo/run.
- **Produtor CRM/Jornada:** [entrada da Jornada](../../../../docs/agrelli/jornada-aquisicao/README.md) → [SDD §§1–2 e 8](../../../../docs/agrelli/jornada-aquisicao/SDD.md) e [contrato analítico](../../../../docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md#run-conhecimento-expiração-e-evidência) → [estado ativo](../../concluir-jornada-aquisicao/tasks.md) e [microcontratos do owner](../../concluir-jornada-aquisicao/plan.md#task-126-j026-comprovar-catálogo-na-sessão-alvo). Jornada é dona do catálogo, binding, execução, isolamento, dados/evidências e IA. Organiza as provas operacionais J em seu pacote; a seção histórica [J049–J055](../../../../docs/agrelli/jornada-aquisicao/TASKS.md#índice-dos-contratos-delimitados) preserva evidências e autoria. A [spec de apresentação da Jornada](../../../specs/jornada-apresentacao/spec.md) exige estados distintos e o mesmo run/seleção na Investigação. As duas entradas convergem no alcance visual e na exigência do recibo do owner para ir além; conferência do autor, ainda sujeita ao parecer independente.
- **Alvo e recorte:** a [fronteira de operação de Jornada](../../concluir-jornada-aquisicao/design.md) separa histórico Supabase do [destino PGlite](../../../../docs/agrelli/plataforma/ADR-PGLITE.md#decisão-vigente--2026-12-13); compatibilidade entre eles não pode ser presumida. Período, janela de conversão, maturação, cobertura, grão e denominadores vêm do DTO e do contrato da Jornada. Página de formulário não é submissão; identidade técnica não é pessoa. Nem um recibo analítico positivo implica operação de IA, M3 ou efeito externo.

## Mapa por alegação e limite

| Alegação | Fonte e observação disponível | Disposição para este parecer |
| --- | --- | --- |
| Guard da página nega acesso | [`page.tsx`](../../../../app/app/journey/page.tsx), `requireRole("agent", { resource: "journey_analytics" })` e ramo `access.ok`; [T08 integração](../../../../docs/agrelli/jornada-aquisicao/T08-INTEGRACAO-PAGINA.md#fronteiras-e-composição). Sem autenticação, conserva a via de autenticação; na negação, não monta `AnalyticsWorkspaceClient`. A inspeção de [`AnalyticsWorkspace`](../../../../app/app/journey/_components/analytics/AnalyticsWorkspace.tsx) também separa negação pessoal/analítica do `catalog.status === "ready"`. | A fonte corrobora a separação dos ramos. Negação só sustenta o estado de recusa quando observada no guard em questão. Não comprova lista vazia nem isolamento geral. Esta rodada não observou uma nova negativa em sessão. |
| A negativa de origem J049 foi resolvida; a primeira página de catálogo seguiu vazia | [J049](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J049.md), [AS.5](../../../../docs/testing/user-journey-map.md#agrelli--retomada-da-sidebar-2026-11-16-parcial-e-histórica) e [retificação Visual](../../../../docs/agrelli/identidade-analitica/TASKS.md#retomada-de-fidelidade--2026-11-16). O workspace já montava: o `403` era de **saved-views/capabilities**, por origem; `list_configurations` já retornava `200` vazio. Após o ajuste de origem e restart autorizados naquela rodada, capacidades `200`, catálogo `200/items=0`, seletor visível e alerta de negação ausente. O [harness](../../../../tests/e2e/analytic-journey-local-origin.mjs) afirma status/envelopes/seletor, usa `limit:1, after:null` e só exige `items=0` e texto vazio para captura restrita. | Readback histórico de origem/sessão e seletor vazio, não negativa do guard da página, mudança de RBAC/MFA, ausência global de configurações, prova das quatro regiões ou run. Captura restrita 1280×940 relatada, sem releitura do anexo original. Não atribuir a negativa ao incidente de validação. |
| A Jornada autenticada mantém anatomia antes da primeira análise (J050) | [J050](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J050.md), [AS.6 e fechamento local](../../../../docs/testing/user-journey-map.md#agrelli--redesign-frontend-integrado-fechamento-local) e [readback final Visual](../../../../docs/agrelli/identidade-analitica/TASKS.md#retomada-integrada-sob-o-acordo-da-missão-aprovada): catálogo `200/items=0`, canvas/contexto/cockpit/Investigação presentes; no sucessor real 390×852, sem fixture, diálogo intrusivo ou overflow relatado. [`AnalyticsWorkspaceOverview`](../../../../app/app/journey/_components/analytics/AnalyticsWorkspaceOverview.tsx) explicita que ausência de análise não é zero. | Admitir apresentação da rota real no estado vazio histórico. Não atribuir o DOM das quatro regiões ao harness de origem sozinho, nem promover essa composição a run com grafo, métricas, fatos ou IA. V09/V10 constam verificados **no recorte frontend** pelo marco sucessor; a ata não prova o backend nem os bytes atuais em execução. |
| Investigação preserva run aplicado e rótulos (J051/J052) | [J051](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J051.md) e [teste do Workspace](../../../../app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx) inspecionado: resposta de evidência simulada continua no run original após editar rascunho; fatos usam o mesmo run ID. [J052](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J052.md) e quadro histórico: 13 chaves ES antes ausentes e novas chaves J050, gate fechado de dicionário. | Preservação do fluxo com fronteira controlada e cobertura de traduções, respectivamente. Não há leitura de fatos retidos na sessão alvo, paridade operacional J033 ou provider. Os totais das baterias históricas sobrepostas não foram somados. |
| Semântica, fit e minimapa de grafo preenchido (J053–J055) | [J053](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J053.md): `dd`, atribuição e controles em composição com DTO sintético; dez contrastes inconclusivos no quadro histórico. [J054](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J054.md): quatro nós enquadrados na fixture a 390×852, canvas de 312 px nos dois temas. [J055](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J055.md): os quatro nós **já cabiam** no contraste negativo; o minimapa cobria um resultado. Geometria corrigida em três recipientes 360/768/1280 no viewport 1280×852, painel 150%, dois temas. O [mapa de QA](../../../../docs/testing/user-journey-map.md#agrelli--redesign-frontend-integrado-fechamento-local) também registra seleção e Investigação na composição preenchida controlada. | Admitir estrutura acessível e geometria/interação somente nas amostras registradas. Recipiente estreito de J055 não é viewport móvel; viewport 390×852 da rota vazia não mede fit ou sobreposição do grafo. Sem certificação integral de acessibilidade, catálogo/tenant real, run autorizado ou evidência operacional. |
| Já houve Jornada preenchida com fonte real | [Entrega local anterior](../../../../evidence/agrelli-real-journey-delivery.md#provas), [recibo histórico restrito](../../../../evidence/agrelli-local-browser/proof.json) e [fonte do instrumento legado](../../../../tests/e2e/agrelli-local-proof.mjs). O recibo registra sucesso em sessão local de `viewer`, grafo e timeline (4 nós, 1 aresta, 100 linhas); conferidos somente os campos de resultado e checks necessários, sem abrir capturas nem reproduzir identificadores. [T08](../../../../docs/agrelli/jornada-aquisicao/T08-INTEGRACAO-PAGINA.md#fronteiras-e-composição) documenta a troca da leitura legada direta pelo workspace com configuração e consulta explícitas. | A fonte real sustenta a alegação histórica de grafo/timeline. A prova é anterior ao contrato `agrelli.journey.analytics.v1`, com outro grão, read model e papel (`viewer` versus `agent` no recurso atual). Não vincula catálogo versionado, run, seleção/fatos da Investigação atual ou candidato comparável. Portas/rota ou quatro nós coincidentes não tornam os protocolos equivalentes. Não reaproveitar como `RECEBIDO`. |
| Catálogo cadastrado e isolado, run aplicado e seleção correlacionada | [Recibo histórico J021](../../../../docs/agrelli/jornada-aquisicao/TASKS.md#j021--aplicação-concluída-após-autorização-adicional-2026-10-03) registra schema/permissões locais com tabelas novas vazias; [T06-C](../../../../docs/agrelli/jornada-aquisicao/T06-CONFIGURACOES.md#validação-e-limites) tem controle de catálogo/isolamento em banco descartável. [J023](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J023.md) exige cadastro autorizado com readback exato de versão e páginas; [J026](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J026.md), a mesma configuração lida na sessão alvo e ausente em outra organização autorizada. [J027](../../../../docs/agrelli/jornada-aquisicao/tasks/TASK-J027.md) e [1.28–1.31](../../concluir-jornada-aquisicao/plan.md#task-128-j028-comprovar-uma-página-de-evidências-pela-api) ligam recorte, run, evidência, cockpit, aresta e Investigação. | As provas preparatórias/de harness não substituem os recibos na sessão alvo. O [checklist ativo de Jornada](../../concluir-jornada-aquisicao/tasks.md) mantém esses IDs abertos; a disposição nega a alegação de integração alimentada comparável nas fontes revisadas, sem concluir ausência universal de operação nem declarar aceite de qualquer tarefa J. |

**O que o checkout permite corroborar:** o [controller](../../../../app/app/journey/_components/analytics/analytics-workspace.ts) atrela as leituras ao `run`; [`JourneyAnalytics`](../../../../app/app/journey/_components/analytics/JourneyAnalytics.tsx) usa o `result` no canvas, passa o mesmo `result.run` à Investigação e rejeita resposta de evidência com run/seleção diferentes. A leitura estática confronta a regra e o relato, sem certificar execução, backend ou igualdade de bytes com a missão 24fd8667. Logs, capturas e parecer original dessa missão, apontados no acervo externo, não foram localizados na árvore disponibilizada. `../AGENTS.md` e `../agrelli-governance/README.md` do workspace pai também não estavam disponíveis; nenhuma regra transversal foi inferida dessa ausência.

## Mesmo critério de admissibilidade para os dois cenários

Cada alegação precisa de **origem identificável, autoridade pertinente, correspondência de estado/recorte e alcance da observação**. Conferir os campos abaixo nos artefatos e referências do owner; marcar um campo ausente como não demonstrado. O tipo de evidência determina a alegação admissível:

| Alcance pedido | Campos que precisam ser demonstrados | Contraste que muda o resultado |
| --- | --- | --- |
| Estado vazio da rota | Readback da rota/sessão admitida, envelope `200` com lista vazia no pedido examinado, confirmação visual do vazio e das regiões reclamadas, sem grafo/run fabricados. | Um `403`, uma fixture ou só o `200` sem observação da composição não basta. |
| Negação do guard / apresentação em fixture | Para negar: identificar a fronteira exata e a supressão de contexto/resultados. Para fixture: verificar proveniência sintética e a apresentação medida, com limites de sessão, transporte e viewport. | O `403` de capabilities de J049 não é negativa do guard da página. O grafo da fixture não vira catálogo/run operacional. |
| Integração alimentada comparável | Recibo recuperável e sanitizado do owner com autoridade, ambiente/origem, sessão/tenant, versão e identidade do candidato executado ou equivalência explícita dos consumidores/DTO; readback da configuração exata com contraprova de escopo pertinente; run/resultado compatíveis com a mesma configuração/versão e recorte (versões, período/janela, conhecimento, cobertura e denominadores); observação de navegador vinculando recorte exibido, seleção de página/relação do canvas e Investigação/fatos do mesmo run, com retorno ao mesmo contexto. Conferir que a seleção da evidência é a exibida e que seus fatos pertencem ao run. | Mesmo layout com outra versão/contrato, discrepância de run ou de seleção, `200/items=0`, fixture, negativa ou ausência de prova da ligação visual recusam a alegação alimentada. Um recibo operacional de run por si só ainda não prova a ligação na tela. |

### Resultado por cenário

- **`AC-IA-PROVA-SEAM-VAZIO`:** aplicar o critério ao readback AS.5 + AS.6/fechamento local. Admite-se a afirmação de apresentação vazia no alcance observado. O ramo negado serve de contraste de estado, não de substituto para o vazio; a fixture atende apenas a sua afirmação visual. Tratar qualquer um dos três como integração alimentada é recusado.
- **`AC-IA-PROVA-SEAM-RECEBIDO`:** o recibo histórico preenchido falha na comparabilidade acima, ainda que sua alegação original seja preservada. O par contrastivo a seguir prova somente a **política documental**: se as condições fossem verificadas nos artefatos do owner e nas observações da mesma sessão, a ligação seria admissível; uma troca de versão/candidato, run, seleção ou a ausência de qualquer condição derruba a mesma alegação. Nenhum caso sintético é um recibo, referência a uma sessão ou execução de produto.

### Controle reproduzível em memória

Os nomes `run-A`/`run-B` e `seleção-A`/`seleção-B` são símbolos sintéticos. Os flags representam evidências já examinadas pelo leitor segundo a tabela, nunca autoatestados do material recebido. As três primeiras entradas da seção final do código resumem apenas a leitura documental disponível; o controle do guard é estático. O código não importa nem executa fontes do CRM.

```python
def admite(alegacao, relato):
    if alegacao == "vazio":
        return (
            relato.get("origem") == "rota-autenticada"
            and relato.get("catalogo") == (200, 0)
            and relato.get("acesso_visual") is True
            and relato.get("regioes_sem_run") is True
        )
    if alegacao == "negacao-do-guard":
        return relato.get("fronteira") == "guard-da-pagina" and relato.get("workspace") is False
    if alegacao == "fixture":
        return relato.get("origem") == "fixture-declarada" and relato.get("composicao_medida") is True
    if alegacao != "alimentada":
        return False
    return (
        relato.get("origem") == "recibo-do-owner"
        and all(relato.get(campo) is True for campo in (
            "autoridade", "candidato_compativel", "catalogo_versionado_e_isolado",
            "recorte_resultado_reconciliados", "ligacao_e_retorno_observados",
        ))
        and bool(relato.get("run_reconciliado"))
        and relato["run_reconciliado"] == relato.get("run_tela") == relato.get("run_investigacao")
        and bool(relato.get("selecao_canvas"))
        and relato["selecao_canvas"] == relato.get("selecao_investigacao")
    )


nominal_sintetico = {
    "origem": "recibo-do-owner", "autoridade": True, "candidato_compativel": True,
    "catalogo_versionado_e_isolado": True, "recorte_resultado_reconciliados": True,
    "ligacao_e_retorno_observados": True, "run_reconciliado": "run-A", "run_tela": "run-A",
    "run_investigacao": "run-A", "selecao_canvas": "seleção-A", "selecao_investigacao": "seleção-A",
}
assert admite("alimentada", nominal_sintetico)
for campo in nominal_sintetico:
    assert not admite("alimentada", {k: v for k, v in nominal_sintetico.items() if k != campo}), campo
for campo, valor in (
    ("autoridade", False), ("candidato_compativel", False),
    ("run_investigacao", "run-B"), ("selecao_investigacao", "seleção-B"),
):
    assert not admite("alimentada", {**nominal_sintetico, campo: valor}), campo

vazio = {"origem": "rota-autenticada", "catalogo": (200, 0), "acesso_visual": True, "regioes_sem_run": True}
fixture = {"origem": "fixture-declarada", "composicao_medida": True}
legado = {"origem": "read-model-legado", "composicao_medida": True, "candidato_compativel": False}
guard = {"fronteira": "guard-da-pagina", "workspace": False}
assert admite("vazio", vazio)
assert not admite("vazio", {**vazio, "regioes_sem_run": False})
assert not admite("vazio", {**vazio, "catalogo": (403, None)})
assert not admite("vazio", {**vazio, "acesso_visual": False})
assert admite("negacao-do-guard", guard)
assert not admite("negacao-do-guard", {**guard, "fronteira": "capabilities"})
assert admite("fixture", fixture)
for insuficiente in (vazio, fixture, legado, guard):
    assert not admite("alimentada", insuficiente)
print("2.3: 27 asserções documentais atendidas; nenhum recibo operacional emitido")
```

**Condição para ampliar:** CRM/Jornada fornece referência sanitizada e comparável com as condições acima. Visual poderá reconciliar essa referência com a tela demonstrada, sem recriar catálogo ou consultas. O gate 3.2 só pode consumir esta disposição após revisão independente e aceite de 2.3, com a limitação explicitada; as demais dependências de 3.2 e a integração operacional de Jornada continuam em seus próprios contratos.
