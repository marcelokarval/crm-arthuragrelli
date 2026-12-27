## Context

CRM/Jornada em `feat/agrelli-persistencia`, base `b1de2084e21543a96a458cdefae30a4cbb7846ca` mais árvore local. Entradas primárias: `docs/agrelli/jornada-aquisicao/TASKS.md` (índice v4 e ledger v3), `docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md`, `docs/agrelli/jornada-aquisicao/SDD.md`, `docs/agrelli/jornada-aquisicao/VISUAL.md` e `docs/testing/user-journey-map.md`. Abrir caminhos literais a partir da raiz Git do CRM, tanto na mudança ativa quanto na arquivada. A árvore da Jornada, 198 arquivos, tinha SHA-256 agregado `5e0efc79794211bd173d50f17847d63ffc313077ffe7a7f42ef24041115217dc` na leitura reconfirmada: registros ordenados `path relativo<TAB>SHA-256 dos bytes<LF>`. O checkout externo de governança e logs da missão visual não foram encontrados naquele denominador.

## Goals / Non-Goals

**Goals:** recuperar contratos comprovados em três capacidades, com evidência positiva, resultados negativos e limites, ligação exata de todos os IDs/predecessores e prova de consistência documental. **Non-Goals:** certificar runtime atual, desempenho, release, passagem a PGlite, cadastro, ingestão, provider ou execução funcional; nenhum check histórico muda de autoridade.

## Decisions

- **Fronteira das três capacidades:** FM = `jornada-fontes-e-metricas` (tarefa documental `1.2`); AP = `jornada-apresentacao` (`1.3`); IV = `jornada-inteligencia-e-visoes` (`1.4`). `1.1` verifica a proveniência, inclusive recibos não sincronizáveis. O design conserva a evidência, não uma fila de trabalho. Destino `O1.nn` significa o ID literal `1.nn` em `tasks.md` da mudança `concluir-jornada-aquisicao`; localizar pelo identificador ativo ou arquivado. Para um ID aberto, menção a componente/contrato anterior no campo evidência é insumo, não segundo destino.
- **Precedência:** decisões da fase vigente e contratos proprietários sobre resumos; leitura de `TASKS.md` distingue v4 da v3 revogada para despacho. Após A3, v4 é o quadro de origem; a fila ativa é `tasks.md` de `concluir-jornada-aquisicao`. J048 está na nota “Correção focal acrescentada” em “Análise de cada documento anterior”; seu contrato e a cadeia J017 → J048 → J018 prevalecem sobre a coluna incompleta de J018. J051 precedeu o aceite J050 por preservação funcional, embora o YAML declare ambas raízes; isso é história, não uma nova aresta operacional.
- **Prova:** igualdade de bytes não prova execução; testes isolados permanecem isolados. A fixture dourada atual e seu gerador diferem do freeze v3 inicial. Os dois cenários em `tests/invariants/agrelli-journey-outcomes.test.ts` ligam `not_observed` versus `indeterminate` à cobertura. `tests/invariants/agrelli-journey-storage.test.ts` confirma o caso sem cobertura; não aceitar contagem sintética, associação técnica, aresta de layout ou prazo ilustrativo como métrica de negócio.
- **Incidente e visual:** J049–J055 têm owner Jornada. A Identidade é dona do incidente operacional único; `docs/agrelli/identidade-analitica/TASKS.md` guarda a retificação e o fechamento frontend posterior. Remeter à fonte, sem duplicar tarefa, reprodução ou conclusão. J054 mede fit com fixture em viewport estreito; J055 mede interseção com overlays em recipientes no desktop; a leitura móvel real posterior é da própria missão visual, no catálogo vazio.
- **Ativação e direção:** os receipts PG/Supabase são historicamente reais no recorte declarado, não comprovação de PGlite ou autorização para repetir. `docs/agrelli/plataforma/ADR-PGLITE.md` orienta nova plataforma sem modificar fatos ou ligar dependências antigas. Aplicação de dados, configuração, recuperação e serviços exigem autorização própria. Sem nova fonte para Typeform/CRM ou entrega externa.

### Proveniência por J — origem, evidência e destino único

Cada J abaixo é o contrato `docs/agrelli/jornada-aquisicao/tasks/TASK-Jxxx.md`; `docs/agrelli/jornada-aquisicao/TASKS.md` contém o vínculo. Linhas e limites indicam a disposição mais recente localizada, independentemente do antigo título de “candidato” ou de “pendente”.

| ID | Origem | Evidência / limite | Destino |
| --- | --- | --- | --- |
| J001 | T00 | `TASKS` §Leitura autorizada: preflight do destino configurado/direto; pool Next residente sem invocação provada. | 1.1 receipt, não regra de topologia |
| J002 | T13 | `DELTA-SCHEMA-LOCAL.md`: ausência nominal 0246–0254 antes do apply; J021 sucedeu só em cinco deltas. | 1.1 receipt |
| J003 | T06 | `42501` pré-apply; readback distinto de J021 mostra worker pós-apply no teste, não pool. | 1.1 receipt |
| J004 | T01/FP360 | Quatro referências saneadas, 13 representações (11 v3 + 2 v4), 11 eventos; corpos não reabertos. | FM / 1.2 / BR-J-FATO |
| J005 | T01/T02 | `MATRIZ-ENTRADA-FPJS.md`: 226/226 paths × catálogo/SQL; não expõe todos como filtro. | FM / 1.2 / BR-J-FATO |
| J006 | T01/T02 | Extrator e contrato preservam estados de valor/retensão restrita; leitura estática e provas tipadas anteriores. | FM / 1.2 / BR-J-FATO |
| J007 | T02 | `ingest.ts` e teste: recibo precede parse; replay não cria chegadas nem recupera contexto CP ausente. | FM / 1.2 / BR-J-FATO |
| J008 | T02 | Teste: evento sem chegada ou com duas chegadas explícitas; não inventar hit. | FM / 1.2 / BR-J-FATO |
| J009 | T02 | Proposta dos pares VSL/form v2/v3; claim v3 conserva `flow_version` v2; `pageSource` pode preservar binding minimizado. Sem cadastro. | 1.1 proposta histórica; J022/J023 têm outra obrigação |
| J010 | T02 | `source.ts` coincide com aceite: corte, supersessão e ausência/ambiguidade; não prova catálogo ativo. | FM / 1.2 / BR-J-TEMPO |
| J011 | T03 | SQL hash aceito; âncora, reentrada, prazo exclusivo e prefixo/late data. | FM / 1.2 / BR-J-TEMPO |
| J012 | T04 | SQL hash aceito; primeiro alvo válido e testemunhas; ida/volta não cria clique ou adjacência artificial. | FM / 1.2 / BR-J-TEMPO |
| J013 | T04 | Sem adapter de cobertura, ausência indeterminada; não abandono. | FM / 1.2 / BR-J-METRICA |
| J014 | T05-F | Cinco campos e três escopos, limites e operadores; não universo FP360. | FM / 1.2 / BR-J-METRICA |
| J015 | T05-F | Filtro e agregação conferidos; grupo não combina snapshots, grupos `episode_any` independentes podem casar chegadas distintas. | FM / 1.2 / BR-J-METRICA |
| J016 | T05-F | Total integral e 1.000/160/840 sintéticos; cobertura muda classificação, não grão/paginação. | FM / 1.2 / BR-J-METRICA |
| J017 | T05-S | Seis testes focais e prova SQL histórica; reprodução vinculada ao conjunto factual e às versões, sem readback ativo. | FM / 1.2 / BR-J-RUN |
| J018 | T06-Q | Gate de vinculação e expiração antes de commit/última página; teste após correção J048, M/Q/S isolado. | FM / 1.2 / BR-J-RUN |
| J019 | T05 | Dez testes históricos de cancelamento/checkout/cleanup/commit incerto; sem garantia de cancelamento físico imediato. | FM / 1.2 / BR-J-RUN |
| J020 | T13 | `ATIVACAO-MOTOR-LOCAL.md`: packet de cinco arquivos e hashes, com autoridade omitida no preflight original, retificada em J021. | 1.1 receipt |
| J021 | T13 | `TASKS` §J021: 03/10, transação de 0246/0247/0248/0251/0252, 10 relações/18 funções/9 tabelas RLS vazias; worker, temporários retirados, sem alteração do histórico CLI. Preservar rollbacks `42501`/`55000`; 0249/0250/0253/0254 excluídos. | 1.1 receipt, não regra implantada |
| J022 | T13 | J009 e bootstrap histórico só preparam; faltam alvo, binding/relógio, versões, política, retenção. | O1.22 |
| J023 | T13 | Sem cadastro/readback; J021 ativou estrutura do recorte, não configuração. | O1.23 |
| J024 | T13 | Sem fonte/lote finito autorizado; FPJS não substitui chegada CP. | O1.24 |
| J025 | T13 | Sem publicação/readback de lote pela via autorizada. | O1.25 |
| J026 | T06 | Sessão local `200/items=0` após J049; sem configuração e contraste entre dois tenants. Bloqueado por J023. | O1.26 |
| J027 | T06 | M/Q/S PG isolado; falta run HTTP e reconciliação com lote da sessão alvo. | O1.27 |
| J028 | T06-Q | SQL/adapter isolados; falta página/cursor na sessão do run J027. | O1.28 |
| J029 | T08 | Componentes/estado vazio aceitos em recortes; falta cockpit e qualidade do mesmo run alvo. | O1.29 |
| J030 | T08 | Fixture/seleção local não prova a aresta vinculada ao recorte alvo. | O1.30 |
| J031 | T08 | Testes de investigação e fatos minimizados; falta percurso autenticado e retorno. | O1.31 |
| J032 | T08 | Item 28 e regressões J051: edição de rascunho preserva run aplicado; limpar/trocar invalida; falta confirmação integrada em J031. | O1.32 |
| J033 | T08 | Paridade estática de T08/J052; falta reconciliar consumidores/estados/idiomas atuais na sessão. | O1.33 |
| J034 | T09 | Canal/modelo preparado localmente; falta packet autorizado provider/modelo/purpose/custo e alvo compatível. | O1.34 |
| J035 | T09 | Core/canal/presenter isolados; falta pergunta livre com provider autorizado e números reconciliados. | O1.35 |
| J036 | T09 | Store e emissão locais; sem recuperação vinculada e reautorizada na sessão. 0249 fora de J021. | O1.36 |
| J037 | T10 | `pages_to_form` integrado ao HTTP/UI sintético, `candidate`; falta equivalência ao run alvo. | O1.37 |
| J038 | T10 | Item 36 e J046 sustentam não promover. J037 ainda é dependência; não força nova medição. | O1.38 |
| J039 | T11 | Quatro testes wrapper; parcial, sem create/read persistidos no alvo. 0250 fora de J021. | O1.39 |
| J040 | T11 | HTTP/cliente locais; readback humano/Cross-tenant no alvo não demonstrado. | O1.40 |
| J041 | T11 | Wiring humano local; abertura versionada no workspace alvo não comprovada. | O1.41 |
| J042 | T11 | Sucessor do item 38: seleção, claim, tools, envelope separado e readback implementados; não refazer, prova depende de J036/J041. | O1.42 |
| J043 | T11 | `saved-views/registry.ts:50–51` retorna nulo; delinear emissor, contrato somente leitura. | O1.43 |
| J044 | T11 | SQL0254/CAS/grant/receipt isolados com fonte sintética; manifesto e efeito canônico não comprovados. | O1.44 |
| J045 | T11 | Item 39 sucessor: UI e histórico explícito `committed`, pending indisponível; falta artefato do run da sessão. | O1.45 |
| J046 | T07 | D8+D9 chain1000 reprovou 2164,73/1083,71/1023,55 ms (limites 2000/1000/1000); uma amostra, sem p95/250 mil. C2 com 24 chegadas, sem adoção. | 1.1 diagnóstico, sem benchmark |
| J047 | T12 | Item 40 encerrou reconciliação documental daquele momento, não a integração M1–M3. | O1.47 |
| J048 | T06 | `TASKS:81` e §Leitura: RED 16/17 por mock sem gate, 3/3 focal após a correção do teste; não demonstrou bug SQL/produto. | FM / 1.2 / BR-J-RUN |
| J049 | T06 / develop | Mapa AS.5: RED 403, GREEN 200 após correção da origem local autorizada, catálogo vazio; nenhuma alteração de guard ou RBAC. | AP / 1.3 / BR-J-TELA |
| J050 | T08 / redesign | Quatro regiões reais sem run/grafo inventado, catálogo vazio, 111/5 e recorte frontend sucessor real 390×852. | AP / 1.3 / BR-J-TELA |
| J051 | T08 / regressão | Teste de Investigator/fatos do run aplicado não aborta ao editar draft; namespace, negação e nova execução seguem invalidando. | AP / 1.3 / BR-J-INTERACAO |
| J052 | T08 / i18n | 13 chaves existentes + novas J050, AST 90/15; bateria sucessora 94/15 é outro recorte. | AP / 1.3 / BR-J-INTERACAO |
| J053 | T08 / acessibilidade | Ações no `dd`, 12px atribuição, nome de grupo e controles; axe na amostra com 10 contrastes inconclusivos. | AP / 1.3 / BR-J-CANVAS |
| J054 | T08 / geometria | Teste 390×852, canvas312, quatro nós no fit, sem mudar dados/posições do grafo. | AP / 1.3 / BR-J-CANVAS |
| J055 | T08 / geometria | Minimap deslocado, sem interseções nos hosts 360/768/1280 em viewport1280, dois temas/painel150%; não prova viewport móvel. | AP / 1.3 / BR-J-CANVAS |

### Os 30 documentos Txx e o predecessor sem arquivo T01

Os nomes abaixo estão sob `docs/agrelli/jornada-aquisicao/`. `CONTRATO-ANALITICO.md` é o T01 de fato, além da fixture `examples/analytics-golden-v1.json`; não criar outro T01. T08-P/P2/P3, T08-I, T05-F/S, T06-Q/M/C e lotes T11 são fatias históricas, não novos IDs executáveis.

| Fonte | Disposição e ligação |
| --- | --- |
| T00-INVENTARIO.md | J001–J003, 1.1; mapa estático não certifica runtime. |
| T02-FONTES.md | J005–J010, 1.1/FM; catálogo temporal distinto de provisionamento. |
| T03-EPISODIOS.md | J011, FM; hash do delta mecânico de composição preserva SQL anterior. |
| T04-RESULTADOS.md | J012/J013, FM; contraprova de adjacência incerta mantém alcance eventual. |
| T05-FILTROS.md | J014–J016, FM; correlação e total integral. |
| T05-LIMITES-EXECUCAO.md | J019, FM; cancelamento lógico e cleanup; loss de abort em preview teve correção posterior. |
| T05-PERSISTENCIA.md | J017/J018, FM; replay e cursor são gates separados. |
| T06-API.md | J003/J026/J027, 1.1/O; prova de adapter separada de transporte autenticado. |
| T06-CONFIGURACOES.md | J022/J023/J026, O; catálogo somente descoberta, sem provisionar. |
| T06-EVIDENCIAS.md | J018/J028, FM/O; M/Q/S e paginação persistida no harness não valem como sessão alvo. |
| T07-COMPONENTES-EXPERIMENTO.md | J046, 1.1; C1/C2 pequenos, não adotados. |
| T07-PERFORMANCE.md | J046, 1.1; D1–D9 finitos e perdas de meta mantidas. |
| T07-VALIDACAO-INTEGRAL-A.md | J002/J020/J046, 1.1; 0252 melhora validação, não prova escala. |
| T08-APRESENTACAO.md | J029/J033, AP como contrato de componente; O para prova integrada. |
| T08-I18N.md | J033/J052, AP/O; inventário PT/ES não prova todos os estados do run. |
| T08-INTEGRACAO-CONVERSA.md | J031/J035/J036, IV/O; resposta em A pode citar B; readback de ambos e retorno separados. |
| T08-INTEGRACAO-PAGINA.md | J026/J029, AP/O; montagem e estado vazio verificados localmente. |
| T08-INTEGRACAO-PERGUNTAS.md | J037/J038, IV/O; preview integrado localmente, sem promoção. |
| T08-INTEGRACAO.md | J026–J028/J032, AP/O; estados/gerações testados, falta operação integrada. |
| T09-APRESENTACAO.md | J035/J036, IV/O; isolamento do presenter não valida provedor/resultado. |
| T09-CANAL.md | J034/J035/J042, IV/O; runtime canônico e minimização local, sem chamada externa provada. |
| T09-CLIENTE.md | J035/J036, IV/O; cliente e reabertura de histórico não demonstram persistência ativa. |
| T09-IA.md | J034/J035, IV/O; conversa livre dentro do catálogo, não limitada ao preview. |
| T09-PERSISTENCIA.md | J036/J042, IV/O; reserva, histórico e provider têm efeitos distintos. |
| T10-PERGUNTAS.md | J037/J038, IV/O; ler delta HTTP e integração posterior, não só cabeçalho. |
| T11-CLIENTE.md | J040/J041, IV/O; objeto/revisão vem do recibo, não da label. |
| T11-HTTP.md | J040, IV/O; autoridade humana não concede ação à IA. |
| T11-INTEGRACAO-UI.md | J041/J045, IV/O; visão humana e componente de artefatos não substituem prova da conversa. |
| T11-VISOES-SALVAS.md | J039–J045, IV/O; decisões, SQL/recibos isolados, wiring sucessor e bloqueio do manifesto. |
| T12-T13-PROVA.md | J020–J028/J047, 1.1/O; bootstrap/distinção de alvo e incidentes referenciados; receipt J021 sucede o escopo maior do item 37, sem o aplicar todo. |

### Retomada antiga 1–41

Fonte: ledger v3 em `docs/agrelli/jornada-aquisicao/TASKS.md`, especialmente “Execução sequencial”, “Conciliação raiz dos itens38–41”, continuação sucessora e `docs/agrelli/jornada-aquisicao/artifacts/sequential-closure-2026-10-03T05-56-15Z.json` (`self_review_only`, snapshot anterior). Destinos abaixo são proveniência, não novos checkboxes.

| Item | Última disposição e correspondência |
| --- | --- |
| 1 | T00 inventário aceito estático → J001–J003. |
| 2 | T01 helpers/fixture/precisão/Investigator aceitos localmente → FM; distinguir freeze inicial do delta. |
| 3 | T02 origem temporal/RLS em PG descartável → J005–J010. |
| 4 | T03 determinismo de âncora/corte em PG isolado → J011. |
| 5 | T04 alcance com adjacência incerta suprimida → J012/J013. |
| 6 | T05-F AST/filtros/agregação aceitos → J014–J016. |
| 7 | T05-S factset/run/cursor e equivalência de ordem de páginas → J017/J018. |
| 8 | T05 transações/cleanup e wiring de gates → J019/J048. |
| 9 | T06 Q/M/C readiness isolada → J026–J028 para comprovação ativa. |
| 10 | D1 oito capturas, timeout anterior não reproduzido → J046, diagnóstico. |
| 11 | D2 timeout/autoanalyze, sem inferir causalidade → J046. |
| 12 | D3 rodadas controladas com estatísticas antigas/ANALYZE → J046, diagnóstico restrito. |
| 13 | D4 experimento de metadados insuficiente → J046, arquivar resultado. |
| 14 | D5 e correção funcional 0251; separar ensaios da função aceita → J020/J021/J046. |
| 15 | A/0252 gates finais verificados sem prova de escala → J018/J020/J021/J046. |
| 16 | D6 planos e componentes pós-0252 → J046, encerrado restritamente. |
| 17 | D7 equivalente no recorte, mecanismo de plano rejeitado → J046. |
| 18 | D8 equivalente no recorte pequeno; chain1000 não converte em adoção → J046. |
| 19 | D9 pequeno aceito como experimento → J046. |
| 20 | C1 prova histórica pequena, sucessor C2 no item 34 → J046. |
| 21 | T11 humano aceito localmente → J039–J041, sem readback ativo. |
| 22 | Proposta e tentativa M3 local → J042–J045, sem aplicar. |
| 23 | 0253 emissão/histórico isolados → J036/J042/J045; não ativado por J021. |
| 24 | 0254 SQL/contrato local; `sql-b-combined-pg-01.json` interrompido exit143/guard final ausente; `-02.json` exit0/INSTALL/UPDATE em PG descartável, não candidato integral atual → J044. |
| 25 | Correção harness/no-env e prova das duas configs → J047 como insumo, não sandbox genérico. |
| 26 | Adapter/bootstrap isolado, sem conta ou apply vivo → J020/J047. |
| 27 | Typegen 0254 descartável, 1 caso exato e 15 excluídos; compilação global inicial falhou no store M3 → item 33 retifica, não repetir geração. |
| 28 | 36/37 iniciais e 15/15 na repetição focal após corrigir invalidação; não se soma como segunda corrida global → J032. |
| 29 | Envelope M3 local 15/15, parsing não autentica → J042/J045. |
| 30 | D8+D9 chain1000 reprovado apesar de semântica da amostra → J046. |
| 31 | Sessão/API não executada nessa retomada → J026–J028. |
| 32 | Navegador/recorte integrado pendente, não suprido por componentes → J029–J033. |
| 33 | Store M3 biblioteca local, 30 focais e 2 integrações PG; typecheck após correções; manifesto indisponível → J042–J044. |
| 34 | C2 finito 5/5 PG, 24 chegadas, sem escala → J046. |
| 35 | Nenhum provider real chamado → J034–J036. |
| 36 | Preview existente sem promoção; escala/frescor e equivalência → J037/J038. |
| 37 | Pedido amplo 0246–0254 e fixture preparado, sem apply nesse item; J021 posterior aplicou só os cinco deltas concedidos → J020–J025. |
| 38 | Retrato “não wired” superado pela continuação: wiring M3 local, manifesto nulo, sem efeito real → J042–J044. |
| 39 | UI e histórico explícito `committed` locais, sem pending, sem browser autenticado com efeito → J045. |
| 40 | Fechou somente reconciliação documental/forense da rodada → J047 continua aberto para a integração. |
| 41 | Diagnóstico encerrado, escala reprovada/não demonstrada, sem novo experimento → J046. |

## Risks / Trade-offs

O SDD/README e a visão arquitetural preservam estados anteriores de outubro/novembro; o roteamento de execução já foi reconciliado por A3. DESIGN 2.4 (sidebar 02 e AGX 03A) substitui citações 2.2/2.3 como autoridade visual. Em T07 faltam logs históricos locais; usar somente afirmações sustentadas pelos JSON e pelos limites registrados. O freeze SQL-B 02 usa 1.563 caminhos; na inspeção inicial foram observadas 30 divergências de bytes. Esse número não é inventário pós-A3; usar o resultado histórico, não um green do checkout atual. O diagnóstico J046 é terminal naquele escopo: não abre D10/C3.

## Migration Plan

Sem migração de dados ou deploy. Na rodada autorizada posterior, revisão independente por capacidade e aceite do candidato antecedem sync/archive. Referências a fontes são literais relativas à raiz; referências à mudança irmã usam ID + nome de artefato, preservados mesmo após archive. Não reescrever planning/specs para ajustar profundidade. O `candidate-manifest.json` congela uma localização concreta do checklist consumidor no candidato pré-archive; se ela mudar antes da verificação, reconciliar o manifesto e repetir a prova afetada antes de aceitar. O guard inclui caminhos no digest: o recibo anterior permanece histórico, e a checagem posterior à movimentação deve identificar o novo caminho e conferir preservação dos bytes, resolução de origens, correspondência da spec sincronizada e ausência de duplicação, sem chamar o digest anterior de prova pós-archive. Este plano não executa sync/archive nem altera entradas atuais.

## Open Questions

Resolver em revisão se uma afirmação sem artefato direto permanece só histórico ou pode ser rastreada a outra prova íntegra; não preencher com aprovação retroativa. Entradas externas ausentes e logs da missão não impedem declarar os limites da fonte interna. As pendências operacionais têm seu resolver e seus gates em `design.md` da mudança `concluir-jornada-aquisicao`.
