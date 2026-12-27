# Matriz de cotejo semântico

Cada registro tem um AC, a condição e a consequência integrais lidas no delta, e excertos decisivos de origem. Os excertos são asserções, fórmulas, trechos de código ou medidas de ata; a interpretação e o limite de cada fonte estão na rubrica do plano. A prosa após `THEN`, quando material, é conferida em `Limite`. O vínculo é deliberadamente conservador: uma mudança de redação exige cotejo, mesmo se semanticamente equivalente. Não são dois vetores literais representando a mesma observação. As decisões continuam nos contratos e nas specs.

```text
AC-J-FATO-EXPLICITO
WHEN ¦ o mesmo evento traz duas ocorrências CP explícitas distintas, com vínculo válido, e campos disponíveis `false` ou `0`
THEN ¦ há um evento e duas chegadas; sem ocorrência explícita, o mesmo evento tem zero chegadas. `false` e `0` permanecem valores disponíveis no contexto e não são recodificados como `null` ou ausentes.
Fonte ¦ ingest ¦ publishes explicit occurrences while provider event alone has zero arrivals ¦ expect(repository.publications[0]?.arrivals).toEqual([]);
Fonte ¦ ingest ¦ expect(repository.publications[1]?.arrivals).toHaveLength(2);
Fonte ¦ ingest ¦ expect(repository.publications[0]?.eventReference).toBe(repository.publications[1]?.eventReference);
Fonte ¦ filters ¦ f.observe(a,"signal.vpn",false);f.observe(a,"identity.confidence.score",0);
Fonte ¦ filters ¦ expect((await f.read([group("entry",[vpn,{field:"identity.confidence.score",operator:"eq",value:0}])])).totals.episodes_total).toBe(1);

AC-J-FATO-REPLAY
WHEN ¦ o artefato FPJS é reprocessado sem chegadas explícitas ou um valor disponível na origem é restrito para projeção
THEN ¦ o recibo precede a derivação, o replay reutiliza o artefato de origem e cria zero chegadas. A projeção restrita conserva `available` sem valor privado; ausente, nulo, inválido, erro e retenção restrita permanecem distinguíveis.
Fonte ¦ ingest ¦ commits encrypted receipt before a throwing extractor and permits replay without new artifact/arrival ¦ expect(repository.receipts).toHaveLength(1); expect(repository.envelopes.size).toBe(1);
Fonte ¦ ingest ¦ artifactId: result.receipt.artifactId, adapterVersion: "360.v2"
Fonte ¦ ingest ¦ expect(repository.receipts).toHaveLength(2); expect(repository.publications[0]?.arrivals).toEqual([]);
Fonte ¦ filters ¦ expect((await f.read([group("entry",[{field:"device.device",operator:"state",value:"available"}])])).totals.episodes_total).toBe(1);
Fonte ¦ filters ¦ expect((await f.read([group("entry",[device])])).totals.episodes_total).toBe(0);

AC-J-TEMPO-PREFIXO
WHEN ¦ uma entrada elegível já começou antes do período e o alvo está estritamente entre a âncora válida e seu prazo
THEN ¦ o replay do prefixo conserva a âncora na formação e a primeira testemunha válida. A âncora anterior a `from` permanece fora da coorte `[from,to)`, sem reancorar pela reentrada. Retorno A→B→A é possível; um intermediário incerto pode suprimir adjacência sem retirar alcance eventual, que não comprova clique.
Fonte ¦ episodes ¦ expect(slice.windows).toEqual(all.windows.filter(w => ids.has(w.episode_id)));
Fonte ¦ episodes ¦ w.started_at >= at(from!) && w.started_at < at(to!)
Fonte ¦ contract ¦ `[from,to)` seleciona âncoras, nunca todos os fatos necessários ao resultado.
Fonte ¦ outcomes ¦ expect(r.relations[0]?.relation).toBe("eventual_reach");
Fonte ¦ outcomes ¦ const r=await outcomes(f);expect(r.outcomes[0]?.state.reach).toBe("reached");expect(r.adjacency).toEqual([]);

AC-J-TEMPO-CORTE
WHEN ¦ a versão de página ainda não era conhecida no corte, há ambiguidade ou o único alvo ocorre no prazo exato
THEN ¦ o corte anterior não usa versão ainda desconhecida; corte posterior pode usar versão conhecida e válida. Ambiguidade não se resolve por nome/UUID. São dois relógios: o alcance exige `occurred_at < deadline_at`; a maturação exige `as_of >= deadline_at`. Imediatamente antes do prazo o episódio está aberto; no corte exatamente no prazo está maturado. Uma chegada no prazo não qualifica como alcance em nenhum dos dois cortes. Maturação não certifica observabilidade suficiente.
Fonte ¦ facts ¦ expect((await read(cut)).arrivals.find(a => a.route_reference === ref("9"))?.page_status).toBe("unknown_page");
Fonte ¦ facts ¦ expect((await read()).arrivals.find(a => a.route_reference === ref("9"))?.page_status).toBe("resolved");
Fonte ¦ facts ¦ page_status: "ambiguous_page", page_version_id: null
Fonte ¦ episodes ¦ expect(r.windows.map(w => w.deadline_at)).toEqual([at(24)]);
Fonte ¦ sql-out ¦ $3::timestamptz>=e.deadline_at matured,
Fonte ¦ sql-out ¦ and m.occurred_at<e.deadline_at and m.clock_domain=e.clock_domain
Fonte ¦ outcomes ¦ expect(o.state.reach).toBe("indeterminate");expect(o.reasons).toContain("clock_tie");expect(o.target_count).toBe(0);

AC-J-METRICA-COBERTURA
WHEN ¦ uma fixture maturada tem 1.000 episódios e 160 alcances, com cobertura suficiente para os outros 840
THEN ¦ esses 840 são sem avanço observado e a taxa maturada é `160/1000` (16%). Sem observabilidade suficiente para os 840, eles são indeterminados: a taxa é `160/160`, com a cobertura e as contagens explícitas, sem alegar 100% de todo o funil. Se `matured_evaluable` for zero, a taxa é `null`. Página de evidência e chegadas excluídas não mudam os totais do recorte.
Limite ¦ Episódios abertos, mesmo com alcance, e maduros indeterminados não entram no cálculo.
Limite ¦ `matured_rate = matured_reached / (matured_reached + matured_without_observed_reach)`.
Fonte ¦ contract ¦ matured_evaluable = matured_reached + matured_without_observed_reach
Fonte ¦ outcomes ¦ episodes_total:1000,matured_reached:160,matured_without_observed_reach:840,matured_indeterminate:0
Fonte ¦ outcomes ¦ matured_reached:160,matured_indeterminate:840,matured_without_observed_reach:0
Fonte ¦ filters ¦ open_total:1,open_reached:1,matured_evaluable:0,matured_rate:null
Fonte ¦ filters ¦ episodes_total:1000,matured_reached:160,matured_without_observed_reach:840,matured_rate:.16

AC-J-METRICA-FILTRO
WHEN ¦ os predicados de um grupo só casam em snapshots distintos ou a consulta tenta filtrar browser/cidade como campos do funil
THEN ¦ não fabricar correspondência; rejeitar o campo não suportado. Grupos `episode_any` independentes podem casar chegadas diferentes sem quebrar a correlação dentro de cada grupo.
Limite ¦ A referência de campanha preserva o namespace da conexão, a versão da chave e a atribuição declarada da entrada; não identifica causalidade, conta, nome, custo ou gasto.
Limite ¦ Nos escopos `entry`, `target` e `episode_any`, `state` é permitido para os cinco campos: `device.device`, `signal.bot`, `signal.vpn`, `identity.confidence.score` e `campaign.reference`. `eq` exige o tipo de cada campo (VPN é booleano); `gte` e `lte` são exclusivos de `identity.confidence.score` na faixa [0,1], e são recusados para VPN e os demais campos.
Fonte ¦ filters ¦ expect((await f.read([group("episode_any",[vpn,device])])).totals.episodes_total).toBe(0);
Fonte ¦ filters ¦ expect((await f.read([group("episode_any",[vpn]),group("episode_any",[device])])).totals).toMatchObject({episodes_total:1,matured_reached:1});
Fonte ¦ contract ¦ O adaptador precisa preservar namespace da conexão e versão de chave.
Fonte ¦ contract ¦ `campaign.reference` (HMAC minimizado, versão de chave e `client_declared`). Ampliar catálogo exige validação tipada e versão.
Fonte ¦ typed ¦ z.strictObject({ field, operator: z.literal("state"), value: analyticsAvailabilitySchema }),
Fonte ¦ typed ¦ z.strictObject({ field: z.literal("signal.vpn"), operator: z.literal("eq"), value: z.boolean() }),
Fonte ¦ typed ¦ z.strictObject({ field: z.literal("identity.confidence.score"), operator: z.enum(["eq", "gte", "lte"]), value: z.number().min(0).max(1) }),

AC-J-METRICA-ESCOPO
WHEN ¦ `entry` seleciona episódios pelo contexto da âncora ou `episode_any` seleciona por ocorrência no episódio conhecido no corte
THEN ¦ aplicar `entry` ou `episode_any` só reduz a coorte quando efetivamente exclui episódios; não reancora. `target` preserva a âncora e a coorte, mas qualifica a testemunha de alcance: se a primeira chegada não satisfizer o filtro, uma chegada posterior elegível no prazo pode ser a primeira testemunha qualificada.
Limite ¦ sem cobertura suficiente, o episódio é `indeterminate` e sai do denominador; com cobertura suficiente e sem anomalias, é `not_observed` e continua avaliável.
Fonte ¦ filters ¦ expect(all.elapsed.p50_ms).toBe(3_600_000);expect(filtered.elapsed.p50_ms).toBe(7_200_000);
Fonte ¦ filters ¦ expect(filtered.totals).toEqual(all.totals);
Fonte ¦ filters ¦ expect((await f.read([group("target",[device])])).totals).toMatchObject({episodes_total:1,matured_reached:0,matured_without_observed_reach:1});
Fonte ¦ sql-out ¦ when covered and cardinality(reasons)=0 then 'not_observed' else 'indeterminate' end reach,
Fonte ¦ sql-agg ¦ count(*) filter(where matured and reach<>'indeterminate') matured_evaluable
Fonte ¦ contract ¦ Aplicar `entry` ou `episode_any` não reduz a coorte se todos os episódios satisfizerem o filtro.

AC-J-RUN-RETIDO
WHEN ¦ o principal ainda está autorizado e os fatos, versões e cursor permanecem compatíveis e retidos
THEN ¦ a página preserva o run, seleção e total integral; reapresentar o run não renova validade nem recaptura fatos silenciosamente.
Limite ¦ O binding inclui tenant, run, conjunto factual, resultado, seleção e limites.
Limite ¦ O gate final vale inclusive na última página.
Fonte ¦ storage ¦ expect(b.run.expires_at).toBe(a.run.expires_at);
Fonte ¦ storage ¦ atomic retained run, original replay and factset reuse without renewed expiry ¦ expect(await replayJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
Fonte ¦ cursor ¦ expect(create[1][1]).toBe(createHash("sha256").update(a.cursor).digest("hex"));
Fonte ¦ cursor ¦ expect(JSON.stringify(create)).not.toContain(a.cursor);
Fonte ¦ contract ¦ Cursor é handle opaco aleatório de alta entropia, persistido apenas como hash no servidor, sem segredo novo.
Fonte ¦ contract ¦ Evidência tem envelope próprio: `run_id`, itens de episódio, total de itens correspondentes e cursor; nunca recalcula taxa a partir da página.

AC-J-RUN-CONHECIMENTO
WHEN ¦ uma revisão ou chegada tardia é conhecida depois do corte original
THEN ¦ `as_known` conserva a seleção factual e as revisões conhecidas naquele corte. `corrected` produz um novo run com novo corte e conjunto factual, sem modificar nem se apresentar como reprodução do run anterior.
Fonte ¦ outcomes ¦ expect(await outcomes(f,false,q)).toEqual(before);
Fonte ¦ storage ¦ atomic retained run, original replay and factset reuse without renewed expiry ¦ expect(await replayJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
Fonte ¦ contract ¦ `corrected` cria novo run/corte/conjunto factual para correções; não modifica o run antigo nem afirma reproduzi-lo usando fontes atuais.

AC-J-RUN-RECUSA
WHEN ¦ expira o run/factset antes do gate final, a autorização muda ou o cursor é usado para outra seleção/tenant
THEN ¦ recusar e não confirmar a página. Se houver interrupção no commit, retornar a incerteza, sem declarar rollback; cleanup não extrapola o orçamento nem devolve cliente inseguro.
Fonte ¦ evidence ¦ expect(response).toEqual({ ok: false, code: "run_expired" });
Fonte ¦ contract ¦ T06 deve impedir troca entre runs e usar ordenação total apenas para paginação, não como evidência temporal.
Fonte ¦ tx ¦ expect(await result).toMatchObject({ reason: "aborted", outcome: "unknown" });
Fonte ¦ tx ¦ expect(f.client.query.mock.calls.some((c) => c[0] === "rollback")).toBe(false);
Fonte ¦ tx ¦ await vi.advanceTimersByTimeAsync(14950);
Fonte ¦ tx ¦ await vi.advanceTimersByTimeAsync(49);
Fonte ¦ tx ¦ expect(finished).toBe(false);
Fonte ¦ cursor ¦ expect(statements).not.toContain("commit");

AC-J-TELA-VAZIA
WHEN ¦ o catálogo autorizado responde com zero configurações ou há catálogo sem seleção aplicada
THEN ¦ manter as quatro regiões, com instrução de estado e seletor quando aplicável; não fabricar grafo, fatos, resultado ou IA disponível.
Fonte ¦ qa ¦ catálogo200/items0 mantém canvas/contexto/cockpit/investigação e estado vazio explícito em390px
Fonte ¦ qa ¦ Sem grafo fabricado, run, provider ou nova configuração. Não encerra J026
Fonte ¦ ledger ¦ 4 regiões sem grafo fictício; catálogo real200/items0
Fonte ¦ workspace ¦ exibe referências explícitas para configurações de labels idênticos e mantém seleção vazia

AC-J-TELA-NEGADA
WHEN ¦ é retirado o callback de histórico de A, ou a leitura do run citado B retorna `forbidden`
THEN ¦ retirar o callback de histórico oculta a narrativa anterior e apresenta conversa indisponível. `forbidden` de B bloqueia a superfície inteira: trocar capabilities em nova renderização não reabre o canvas nem oferece retorno ao run original. A origem local e o mock da vitrine não conferem autoridade.
Fonte ¦ ui ¦ callback de histórico removido esconde conteúdo previamente autorizado ¦ view.rerender(<JourneyAnalytics {...props(a)} />);
Fonte ¦ ui ¦ callback de histórico removido esconde conteúdo previamente autorizado ¦ expect(screen.queryByText("Histórico protegido")).toBeNull();
Fonte ¦ ui ¦ callback de histórico removido esconde conteúdo previamente autorizado ¦ expect(screen.getByText("Conversa indisponível nesta análise.")).toBeTruthy();
Fonte ¦ ui ¦ forbidden B bloqueia globalmente e troca de capabilities não reabre canvas ¦ f.referenced.readRun.mockResolvedValue({ ok: false, code: "forbidden" });
Fonte ¦ ui ¦ forbidden B bloqueia globalmente e troca de capabilities não reabre canvas ¦ view.rerender(<JourneyAnalytics {...props(f.a)} actions={crossRunFixture().actions} />);
Fonte ¦ ui ¦ forbidden B bloqueia globalmente e troca de capabilities não reabre canvas ¦ expect(screen.queryByTestId("canvas-stub")).toBeNull();
Fonte ¦ ui ¦ forbidden B bloqueia globalmente e troca de capabilities não reabre canvas ¦ expect(screen.queryByRole("button", { name: "Reabrir análise original" })).toBeNull();

AC-J-INTERACAO-RASCUNHO
WHEN ¦ se edita um recorte ainda não aplicado enquanto estão em voo evidências do run aplicado
THEN ¦ não se aborta a leitura daquele run por essa edição; a pesquisa mantém período e seleção aplicados, e labels ES conhecidas não trocam taxa de alcance por maturação.
Fonte ¦ workspace ¦ expect(evidenceSignal?.aborted).toBe(false);
Fonte ¦ workspace ¦ expect(h.current().run.query.cohort.to).toBe("2026-10-02T00:00:00Z");
Fonte ¦ i18n ¦ "Taxa de alcance maduro": { es: "Tasa de alcance maduro" },

AC-J-INTERACAO-RECORTE
WHEN ¦ ocorre limpeza efetiva, aplica-se outro recorte, muda o tenant ou perde-se autorização
THEN ¦ resultados dependentes antigos não repovoam a Investigação, mesmo se a resposta antiga chegar depois.
Fonte ¦ ui ¦ expect(clearFilters).toHaveBeenCalledWith({ ...result.run.query, filters: [] }),
Fonte ¦ ui ¦ expect(screen.queryByText(/seleção: 333/)).toBeNull();
Fonte ¦ ui ¦ histórico atrasado A não ocupa B e retorno A exige nova leitura ¦ expect(screen.queryByText("Resposta histórica atrasada")).toBeNull();
Fonte ¦ workspace ¦ expect(evidenceSignal?.aborted).toBe(false);

AC-J-CANVAS-SEMANTICA
WHEN ¦ o cockpit renderiza ações de investigação e o canvas renderiza controles e atribuição
THEN ¦ as ações ficam dentro de `dd`, controles são nomeados e a atribuição preserva link e fonte legível de pelo menos 12 px. Botões irmãos de `dt`/`dd`, controles sem nome ou atribuição ilegível reprovam o recorte.
Fonte ¦ cockpit ¦ expect(actions.every((action) => action.closest("dd"))).toBe(true);
Fonte ¦ canvas ¦ aria-label={t("Controles do canvas")}
Fonte ¦ j53 ¦ preservar atribuição/link/licença com fonte≥12px

AC-J-CANVAS-FIT
WHEN ¦ se usa Ajustar com os quatro nós da fixture de J054, viewport 390×852 e canvas útil de 312 px, nos dois temas
THEN ¦ os quatro nós cabem; com o antigo piso de zoom 0,5, as bordas −18/330 ultrapassavam os 312 px. Ampliar, reduzir e selecionar continuam operáveis. Esse resultado verifica enquadramento, não interseção com minimapa.
Fonte ¦ j54 ¦ canvas312px
Fonte ¦ j54 ¦ left−18/right330
Fonte ¦ canvas ¦ minZoom={0.1}
Fonte ¦ qa ¦ J054:minZoom0,1 enquadra quatro nós da fixture em telas estreitas, inclusive390 nos dois temas.
Fonte ¦ ledger ¦ todos os4 nós dentro do canvas312px; zoom pode reduzir abaixo de0,5

AC-J-CANVAS-OVERLAY
WHEN ¦ se usa Ajustar com a fixture explícita de J055 nos recipientes 360/768/1280 em viewport desktop 1280×852, painel 150%, nos dois temas
THEN ¦ os quatro nós já cabiam no contraste negativo, mas havia interseções de 20.550 e 15.019 px². No resultado verificado, os nós continuam enquadrados e não intersectam minimapa ou controles nos seis recortes (três recipientes × dois temas). Recipiente de 360 não comprova viewport móvel.
Fonte ¦ j55 ¦ 20550px²/15019px².
Fonte ¦ j55 ¦ quatro nós cabem no canvas, mas o minimapa cobre o resultado
Fonte ¦ visual-tasks ¦ São recipientes no viewport1280×852,painel150% confirmado pelo humano,não
Fonte ¦ canvas ¦ <MiniMap position="bottom-left" style={{ left: 56 }} pannable zoomable />
Fonte ¦ ledger ¦ 4 nós enquadrados e sem interseção com overlays em hosts360/768/1280 nos dois temas

AC-J-CANVAS-LIMITE
WHEN ¦ a prova sucessora abre a Jornada real em viewport móvel 390×852 com catálogo vazio, sem fixture e sem run
THEN ¦ comprovar a composição vazia sem grafo inventado, diálogo intrusivo ou overflow; não inferir fit ou ausência de interseção de nós. Axe sem violações na amostra ou build verde não estendem a prova a outro grafo ou recorte.
Fonte ¦ visual-tasks ¦ Readback final da Jornada real390×852:sem fixture,dialog ou overflow.
Fonte ¦ qa ¦ catálogo200/items0 mantém canvas/contexto/cockpit/investigação e estado vazio explícito em390px

AC-J-CONVERSA-CITACAO
WHEN ¦ uma pergunta fora dos botões no contexto A produz evidência autorizada do run B
THEN ¦ métricas e labels citam B. A abertura da evidência relê `read_run(B)` e usa `B.run` no pedido de evidência; seleção e cursores mantêm esse binding. A conversa permanece em A. O retorno relê `read_run(A)` e o histórico de A antes de renderizar.
Fonte ¦ turn ¦ expect(response.value.run_id).toBe(a.run.run_id);
Fonte ¦ turn ¦ expect(response.value.cited_results).toEqual([a, b]);
Fonte ¦ ui ¦ evidência B usa read_run B e retorno exige read_run A e história A sem mudar contexto ¦ expect(f.referenced.readRun.mock.calls[0]![0]).toBe(f.b.run.run_id);
Fonte ¦ ui ¦ evidência B usa read_run B e retorno exige read_run A e história A sem mudar contexto ¦ expect(f.referenced.evidence.mock.calls[0]![1]).toEqual(f.b.run);
Fonte ¦ ui ¦ evidência B usa read_run B e retorno exige read_run A e história A sem mudar contexto ¦ expect(f.referenced.readRun.mock.calls[1]![0]).toBe(f.a.run.run_id);
Fonte ¦ ui ¦ evidência B usa read_run B e retorno exige read_run A e história A sem mudar contexto ¦ expect(f.client.history.mock.calls.every(([scope]) => scope.run.run_id === f.a.run.run_id)).toBe(

AC-J-CONVERSA-RECUSA
WHEN ¦ o turno é recuperado com acesso vigente, ou a recuperação encontra referência necessária vencida ou negada
THEN ¦ com acesso vigente, recuperar histórico sem nova chamada ao modelo; com referência expirada ou negada, ocultar a narrativa dependente, sem regenerá-la.
Fonte ¦ turn ¦ expect(h.model).toHaveBeenCalledTimes(1);
Fonte ¦ conversation-db ¦ dependency expiry invalidates whole conversation; purge retains textless shell until context deadline ¦ await expect(s.store.load(s.scope)).rejects.toThrow("run_expired");
Fonte ¦ ui ¦ id === f.b.run.run_id ? { ok: false, code: "run_expired" } : { ok: true, value: f.a },
Fonte ¦ ui ¦ f.referenced.readRun.mockResolvedValue({ ok: false, code: "forbidden" });
Fonte ¦ ui ¦ expiração B oculta conversa inteira e só leitura fresca A permite reabrir canvas sem história ¦ expect(screen.queryByText("Narrativa da conversa original")).toBeNull();

AC-J-PREVIEW-CALCULO
WHEN ¦ versões/autorização e query são compatíveis
THEN ¦ o executor sem LLM conserva o resultado retornado e ordena separadamente por volume e taxa; taxa nula não é zero e fica depois das taxas calculadas.
Fonte ¦ questions ¦ orderingSetup([8, 100], [2, 4]);
Fonte ¦ questions ¦ expect(preview.result).toBe(result);
Fonte ¦ questions ¦ orderingSetup([0, 0], [0, 4]);
Fonte ¦ questions ¦ ordena volume e taxa de forma distinta: 8/100 versus 2/4 ¦ expect(preview.presentation.rate.page_order).toEqual([pageB, pageA]);
Fonte ¦ questions ¦ taxa nula vem depois de zero, mesmo com chave menor ¦ expect(preview.presentation.rate.page_order).toEqual([pageB, pageA]);
Fonte ¦ questions ¦ code: "incompatible_versions",
Fonte ¦ questions ¦ invalida engine e catálogo incompatíveis e impede trocar a query ¦ ).toEqual({ ok: false, code: "query_mismatch" });

AC-J-PREVIEW-LIMITE
WHEN ¦ o preview passa, mas faltam os gates de custo/frescor/equivalência, ou a pergunta depende de um dado indisponível
THEN ¦ preview válido sem gates satisfeitos permanece `candidate`; uma intenção que depende de dado indisponível retorna indisponibilidade tipada, sem dispatch. Não autodeterminar promoção, inventar dados, limitar a conversa livre aos botões ou agendar execução.
Fonte ¦ questions ¦ code: entry.unavailable_reason,
Fonte ¦ questions ¦ mantém as cinco intenções futuras indisponíveis sem dispatch ¦ expect(deps.dispatch).not.toHaveBeenCalled();
Fonte ¦ questions ¦ code: "invalid_query",
Fonte ¦ ledger ¦ promoção pages_to_form bloqueada pelo gate de escala T07 e prova browser T08

AC-J-VISAO-PROPOSTA
WHEN ¦ ator, tenant, revisão, run e emissão coincidem na seleção explícita
THEN ¦ claim precede provider e o slot é emitido antes da execução; somente handles privados do slot são aceitos. Apresentar a proposta como não aplicada, a partir de envelope revalidado e distinto de alteração confirmada. Revisão divergente é recusada antes do claim.
Limite ¦ O envelope M3 é servidor, separado de `turnsV1`.
Limite ¦ A leitura do histórico `committed` é explícita, owner-only e não publica pending.
Limite ¦ A fonte canônica de manifesto continua nula.
Fonte ¦ registry ¦ return null;
Fonte ¦ m3 ¦ expect(artifact).toMatchObject({ kind: "proposal", application: "not_applied" });
Fonte ¦ m3 ¦ expect(f.events).toEqual(["claim", "issue:0:analytics_read_run", "analytics", "issue:1:saved_view_proposal", "proposal"]);
Fonte ¦ m3 ¦ await expect(f.create()).rejects.toThrow("version_conflict");
Fonte ¦ m3 ¦ expect(f.store.claimAttempt).not.toHaveBeenCalled();

AC-J-VISAO-RECUSA
WHEN ¦ a seleção diverge, a definição é idêntica, a alteração efetiva depende de manifesto e grants, ou um turno M3 finalizado reaparece sem binding recuperável em `turnsV1`
THEN ¦ negar o efeito se a seleção divergir. Definição idêntica retorna `no_change`, sem avaliar grant nem consumir quota. Alteração efetiva sem manifesto canônico retorna `unavailable`; no SQL 0254, com manifesto válido, zero grants elegíveis retorna `forbidden` e múltiplos retornam `grant_ambiguous`. Replay M3 finalizado sem binding retorna `conversation_conflict`, sem reaplicar. Não conceder autoridade por texto livre: histórico `committed` tem leitura explícita e separada e não expõe pending.
Fonte ¦ m3store ¦ expect((await f.store.change(handles.call)).kind).toBe("unavailable");
Fonte ¦ m3store ¦ expect(Object.hasOwn(await f.store.claimAttempt(invocation, f.material), "handle")).toBe(false);
Fonte ¦ ledger ¦ M3 concluído retorna `conversation_conflict` sem inicializar M3 ou reaplicar
Fonte ¦ ledger ¦ de saved views, sem carregar automaticamente ou expor pending.
Fonte ¦ turn-runtime ¦ if (deps.m3 || deps.m3Factory) throw new Error("conversation_conflict");
Fonte ¦ sql-m3 ¦ if d=x->'current_definition' then
Fonte ¦ sql-m3 ¦ 'grant','not_evaluated','quota','not_consumed'
Fonte ¦ sql-m3 ¦ if m.id is null or m.versions is distinct from run->'versions' or not((x->'input'->>'operation')=any(m.operations)) then raise exception 'unavailable'; end if;
Fonte ¦ sql-m3 ¦ if n>1 then raise exception 'grant_ambiguous'; elsif n=0 then raise exception 'forbidden'; end if;
```
