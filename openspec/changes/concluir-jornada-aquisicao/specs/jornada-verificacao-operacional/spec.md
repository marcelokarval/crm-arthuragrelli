## ADDED Requirements

### Requirement: Delimitar configuração e ingresso antes de comprovar catálogo e run

A verificação SHALL identificar o destino efetivo e comprovar configuração, lote e sessão separadamente com readback e isolamento. DEV usa fixtures nativas no PGlite, sem origem viva ou importação. Prova por consumidor e autorização específica são condições para efeitos no alvo. Fonte: J022–J028, handoff §8, fase vigente, ADR PGlite e desenho DEV de `consolidar-plataforma-agrelli`.

Rule: BR-J-OPERACAO
Decision: approved

#### Scenario: Preparar configuração verificável

Scenario ID: AC-J-O22
- **WHEN** o alvo permitido é resolvido com organização, conexão, site, binding, relógio, versões de páginas, política e retenção identificados
- **THEN** preparar uma configuração explícita com proveniência por entrada. Se o alvo for indeterminado ou a única referência for fixture de outro tenant, parar sem escolher por URL.

#### Scenario: Cadastrar somente a configuração aprovada

Scenario ID: AC-J-O23
- **WHEN** há packet aprovado e capacidade efetiva de cadastro no alvo, distinta da descoberta pelo catálogo
- **THEN** obter readback da mesma versão/páginas. Se faltar autoridade, houver divergência ou resultado incerto, não ampliar efeito nem repetir sem reconciliar.

#### Scenario: Delimitar a origem de um lote pré-formulário

Scenario ID: AC-J-O24
- **WHEN** há fonte permitida, recorte finito e vínculo confiável para as chegadas
- **THEN** registrar quantidade, chaves, origem, versões, retenção e expectativa idempotente antes de ingerir; relatório FPJS sem evidência da chegada não pode preencher a lacuna.

#### Scenario: Readback do ingresso autorizado e replay

Scenario ID: AC-J-O25
- **WHEN** o lote exato é autorizado e publicado pela entrada canônica no alvo
- **THEN** reconciliar recibos, eventos, ocorrências, observações e vínculos pelas contagens saneadas previstas. Se houver replay da mesma chave no escopo aprovado, ele não duplica fatos. Lote divergente ou resultado incerto não autoriza INSERT direto nem reenvio cego.

#### Scenario: Catálogo da sessão autorizada versus vazio ou outro tenant

Scenario ID: AC-J-O26
- **WHEN** a configuração aprovada está registrada e a leitura usa sessão do tenant dono
- **THEN** confirmar versão/labels e verificar que outra sessão sintética autorizada não enxerga o item. `200/items=0` mantém o bloqueio por catálogo ausente, distinto de permissão negada.

#### Scenario: Run reconcilia com o lote admitido

Scenario ID: AC-J-O27
- **WHEN** a sessão autorizada executa o recorte fechado de configuração/lote
- **THEN** comparar resultado, numerador, denominador, qualidade e versão ao esperado do lote; sessão sem capacidade ou resultado de outro recorte não satisfaz a prova.

#### Scenario: Página de evidência não muda total nem concede autoridade

Scenario ID: AC-J-O28
- **WHEN** se consulta a seleção do run aceito e sua continuação
- **THEN** total continua integral e cursor só vale para a mesma seleção autorizada. Página/seleção de outra sessão, expiradas ou sem autorização não são devolvidas.

### Requirement: Reconciliar a superfície da sessão com seu run

O aceite de apresentação integrada SHALL comparar cockpit, canvas e Investigação com o mesmo recorte da API e provar controles de estado no navegador, sem usar aprovação de vitrine/componentes como substituto. Fonte: J029–J033, T08, DESIGN e mapa de testes, no alcance verificável do candidato autorizado.

Rule: BR-J-SESSAO
Decision: approved

#### Scenario: Cockpit conserva números e lacunas do run

Scenario ID: AC-J-O29
- **WHEN** o cockpit monta o run J027 na sessão alvo
- **THEN** os valores, denominador e qualidade coincidem com a API; zero não substitui `null` e mock não conta como sessão.

#### Scenario: Aresta preserva seleção e recorte

Scenario ID: AC-J-O30
- **WHEN** se seleciona uma aresta observada do run reconciliado
- **THEN** abrir o contexto da mesma aresta e recorte; aresta gráfica ou versão de run diferente não é evidência.

#### Scenario: Episódio e retorno preservam investigação

Scenario ID: AC-J-O31
- **WHEN** a seleção autorizada abre episódio, testemunhas e fatos paginados
- **THEN** confirmar os vínculos ao run/seleção e retornar com filtros preservados; um fato sem ligação válida não entra como prova desse episódio.

#### Scenario: Limpeza real versus edição de rascunho

Scenario ID: AC-J-O32
- **WHEN** a sessão limpa filtros ou troca o run com resposta anterior em voo
- **THEN** o resultado antigo não volta a ocupar o recorte. Editar somente rascunho não cancela a leitura legítima do run aplicado.

#### Scenario: Textos reais em português e espanhol

Scenario ID: AC-J-O33
- **WHEN** locale e estados realmente acessíveis da superfície são percorridos
- **THEN** confrontar chaves dos consumidores, sentido da métrica e fallback; traduções faltantes ou estados inacessíveis ficam qualificados, não corrigidos por write path implícito nem declarados verdes pelo AST de J052.

### Requirement: Comprovar exploração e preview sem ampliar autorização

A verificação SHALL separar autorização de chamada real, recuperação em leitura e avaliação de promoção. Não cabe promoção, agendamento ou chamada fora do escopo. Fonte: J034–J038, T09/T10 e diagnóstico J046.

Rule: BR-J-PROVA-IA
Decision: approved

#### Scenario: Preparar chamada minimizada

Scenario ID: AC-J-O34
- **WHEN** foram identificados provider, modelo, purpose, alvo, limite de custo e acesso permitido
- **THEN** preparar packet saneado da pergunta de leitura sobre um run existente e autorizado. Antes de qualquer chamada live da prova, demonstrar offline que o caminho efetivo impede segunda emissão real no turno inteiro e não permite `analytics_execute`, novo run, M3 ou ferramentas de escrita. `maxRetries:0` ou `maxSteps:1` isoladamente não provam esse limite. Sem escopo ou garantia, manter bloqueado, sem credencial alternativa ou chamada ao provider.

`Write paths: none` no plano veda edição no repositório. No runtime, o packet deve excluir alterações de fatos, do run existente e ferramentas mutantes, e confirmar cobertura explícita do mandato próprio para reserva, persistência de turno e recibo conversacional com readback. O `ask` atual exige persistência e readback para sucesso; sem essa cobertura ou se toda escrita em runtime estiver vedada, o caminho não qualifica e fica bloqueado. Esta spec não concede autorização.

#### Scenario: Pergunta fora dos botões usa fatos conciliáveis

Scenario ID: AC-J-O35
- **WHEN** a garantia de J034 está demonstrada no caminho efetivo e a única emissão live autorizada responde pergunta livre no run existente da sessão alvo
- **THEN** comprovar referências autorizadas e paridade com a API, sem `analytics_execute`, novo run, M3, ferramentas de escrita ou alteração de fatos. A negativa é verificada antes do envio ou com transporte fechado. Se a emissão for incerta, conciliar o recibo sem retry live; sem garantia prévia do limite do turno inteiro, não executar a prova.

Antes da prova, exigir cobertura explícita do mandato próprio para reserva, persistência de turno e recibo conversacional com readback. Vincular o sucesso à reserva, ao recibo consistente e ao turno persistido, mantendo fatos e run inalterados e ferramentas mutantes indisponíveis. `Write paths: none` veda edição no repositório e não torna `ask` uma operação sem escrita; sem essa cobertura ou sob veto a qualquer escrita em runtime, o caminho não qualifica e permanece bloqueado.

#### Scenario: Recuperar o mesmo turno sem novo provider

Scenario ID: AC-J-O36
- **WHEN** se reabre o turno após readback do recibo e revalidação do run e das citações
- **THEN** recuperar sob a autoridade corrente sem executar nova chamada; revogação, expiração ou emissão incerta não autorizam regenerar ocultamente.

#### Scenario: Comparar preview com run aplicado

Scenario ID: AC-J-O37
- **WHEN** o `pages_to_form` é executado na configuração e no recorte reconciliados
- **THEN** confrontar `matured_reached`, taxa e denominador com o mesmo run, sem reordenar seu DTO; classificação `candidate` continua visível no contrato, nunca promovida pela execução.

#### Scenario: Dispor promoção com escala reprovada

Scenario ID: AC-J-O38
- **WHEN** preview existe e J046 não sustenta escala/frescor ou falta equivalência operacional
- **THEN** registrar avaliação negativa com as lacunas verificáveis e manter `candidate`; não executar novo benchmark, promoção ou agendamento nesta tarefa.

### Requirement: Separar verificação humana de confirmação M3

A prova integrada SHALL mostrar persistência e abertura de visão pelo humano e verificar wiring, autoridade e apresentação M3 como obrigações separadas. Fonte: J039–J045/T11 e item 38/39 sucessor. Ausência de schema, manifestação canônica ou concessão é bloqueio, sem autorização de escrevê-los por esta spec.

Rule: BR-J-PROVA-VISAO
Decision: approved

#### Scenario: Persistir e reler definição humana

Scenario ID: AC-J-O39
- **WHEN** autorização e store efetivo no alvo permitem uma visão humana
- **THEN** comprovar create/read de definição, owner e versão; os 4/4 do wrapper não satisfazem essa prova nem concedem autoridade à IA.

#### Scenario: Readback HTTP da versão e recusa cross-tenant

Scenario ID: AC-J-O40
- **WHEN** há operação humana autorizada sobre uma visão verificada
- **THEN** recibo HTTP coincide com estado persistido, ID e versão; outro tenant ou versão indevida não confirma o mesmo efeito.

#### Scenario: Abrir visão por identidade e versão

Scenario ID: AC-J-O41
- **WHEN** se abre a visão persistida no workspace
- **THEN** recarregar a configuração e executar a definição certa, sem derivar identidade da label, reaproveitar resultado negado ou substituir revisão antiga por atual em silêncio.

#### Scenario: Reconciliar os seams M3 existentes

Scenario ID: AC-J-O42
- **WHEN** se lê a implementação vinculada à sessão e à visão
- **THEN** demonstrar seleção, claim, tools/slots, envelope e readback no caminho existente; a ausência observada em snapshot anterior não justifica reimplementar wiring sucessor.

#### Scenario: Delimitar manifesto sem implementá-lo

Scenario ID: AC-J-O43
- **WHEN** a fonte canônica continua nula ou o emissor não consegue demonstrar autoridade
- **THEN** documentar a falta, owner, contrato e menor caso de readback exigido, sem escrita, self-grant ou provider call; somente um emissor autorizado existente pode liberar o insumo a J044.

#### Scenario: Efeito M3 sob grant explícito

Scenario ID: AC-J-O44
- **WHEN** manifesto canônico/verificado, grant válido, revisão e efeito são autorizados no alvo
- **THEN** comprovar uma alteração delimitada e seu recibo. Em conflito/revogação ou manifesto ausente, recusar sem alterar; prova com fonte sintética não substitui o readback canônico.

#### Scenario: Distinguir proposta e committed na sessão

Scenario ID: AC-J-O45
- **WHEN** a sessão reabre a visão e lê explicitamente o artefato do efeito aceito
- **THEN** vincular seleção, revisão e envelope server-owned, separar proposta/não aplicada de `committed`; replay/visualização do histórico não reaplica alteração e não expõe pending.

### Requirement: Fechar a Jornada somente no alcance comprovado

O aceite SHALL conciliar separadamente M1, M2 e M3, com candidato, tenant, fonte, datas, readbacks e limites por capacidade. Fonte: J047, T12 e PRD; recuperação/regressão pendente exige escopo próprio, e todo bloqueio material continua visível.

Rule: BR-J-FECHAMENTO
Decision: approved

#### Scenario: Ledger diferencia prova e capacidade

Scenario ID: AC-J-O47
- **WHEN** as evidências dependentes são reconciliadas para o mesmo candidato e recortes declarados
- **THEN** publicar o resultado documental por capacidade, com negativas e residuais explícitos. Se houver apenas fixture, frontend vazio, evidência antiga de Supabase ou avaliação negativa de promoção, não declarar M1–M3 integralmente entregues nem incorporar extensão pós-formulário.
