# Contrato de contexto Fingerprint — Jornada pré-Typeform

**Status:** implementado localmente para leitura; evolução controlada  
**Data:** 2026-09-15

## Finalidade

Este contrato define os dados que a Fase 1 pode extrair do Fingerprint Pro para explicar navegação até a página do formulário. Ele impede que uma implementação trate visitor técnico como pessoa ou duplique fatos de página quando o analytics reenvia um request enriquecido.

## Grãos e owners

| Grão | Owner | Chave lógica | Papel |
|---|---|---|---|
| Fato recebido | agrelli_source.source_records | namespace + external_id_hmac + source_revision | lineage imutável e replay |
| Identidade técnica | agrelli_identity.visitor_identities | organization + provider_environment + visitor HMAC | dispositivo/browser reconhecido pelo provider; não é pessoa |
| Observação Fingerprint | agrelli_identity.fingerprint_observations | request HMAC | confiança, visitorFound e validação do provider |
| Evento de jornada | agrelli_journey.events | occurrence HMAC + event type + revision | página e atribuição temporal |
| Patch de enrichment | agrelli_journey.enrichment_revisions | journey event + revisão | incremento de URL/analytics; não gera uma visita nova |
| Campanha e gastos | read model de mídia futuro | ad account + entidade Meta/Google + dia | custo e delivery pertencem ao canal, não ao visitante |

## Campos do provider: significado e tratamento

| Fonte Fingerprint | Campo exibível/minimizado | Semântica | UI atual |
|---|---|---|---|
| identification | visitorId → HMAC | identidade técnica estável por environment | nunca exibir valor cru; usar contexto técnico |
| identification | requestId → HMAC | ocorrência específica/reenvio | lineage e deduplicação; não UI como ID de pessoa |
| identification | confidence.score | grau de confiança do provider | disponível para futura badge técnica |
| identification | visitorFound | provider já conhecia o visitor | contexto de retorno; não significa lead/cliente |
| browserDetails | browserName, versão, OS, device | ambiente do dispositivo; labels só de vocabulário fechado e versões numéricas | device_label minimizado; valor livre desconhecido |
| ipInfo.v4.geolocation | city_name, country_code, subdivisions[].iso_code (V4) | geografia aproximada do IP | cidade só em HMAC; país/subdivisão em códigos validados; sem nome livre/endereço/IP bruto |
| ipInfo.v4.asn | tipo de ASN/datacenter | contexto de rede | atributo técnico futuro |
| botd / vpn / proxy / tor | resultado e confiança | sinal técnico de risco | badges informativos; nunca decisão automática de exclusão |
| url/meta | page_path | rota minimizada sem query/fragment | página e transição |
| url/meta | utm_source, medium, campaign, content, term, id | origem e criativo da aquisição | source/medium de vocabulário fechado; campanha/criativo livres ficam em HMAC até resolução por fonte confiável |

## Regras de privacidade

1. As projeções minimizadas, logs, API, MCP e telas nunca persistem ou renderizam IP bruto, user-agent completo, URL completa, fbclid/gclid, e-mail, telefone ou nome. A evolução 360 aprovada em 02/10/2026 permite preservação integral exclusivamente no artefato criptografado privado, conforme o adendo abaixo; isso não amplia a exposição dos consumidores v1.
2. Cidade/UF/país são contexto aproximado de rede, não comprovação de residência. Nome de cidade não é exibido sem mapeamento confiável; o importador atual guarda apenas HMAC da cidade e códigos validados de país/subdivisão.
3. Device, browser, VPN ou bot são sinais técnicos; não são motivo autônomo de bloquear, desqualificar ou contatar alguém.
4. O nome humano somente existe após uma fase futura e autorizada de Application/Contact; a Fase 1 não consulta nem escreve essa camada.

## Candidato do importador local (não é prova do provider em runtime)

- `scripts/agrelli-import-fingerprint-local.mjs` aceita explicitamente o evento V4 `event_id`/`timestamp` em milissegundos/`identification.visitor_id` com campos `snake_case`, além do envelope legado `products.identification.data` em `camelCase`. O script **não troca automaticamente o endpoint** `/events/search`; a forma efetiva da resposta dessa chamada não foi verificada aqui.
- A importação aplicada falha fechada quando algum evento é incompatível ou a paginação termina com continuação pendente. O dry-run informa `fetched`, `accepted`, `rejected` e `truncated` sem imprimir evento bruto.
- URL, referrer, IP, user-agent, `fbclid`, coordenadas e CEP não entram nas projeções. Segmento de rota desconhecido é HMAC; UTM livres (`campaign`, `content`, `term`, `id`) são HMAC, nunca texto literal. `utm_source` só fica legível para `meta|facebook|instagram|google|youtube|direct|organic|referral`; `utm_medium` para `paid|paid_social|cpc|organic|social|email|referral|none`. Desconhecido recebe HMAC e qualidade `hashed`. Esse vocabulário é uma regra de minimização do importador, não uma classificação comercial. Criativo/campanha legíveis dependem de read model futuro com mapeamento confiável, não de tentativa de detectar PII por regex.
- `source`, device, browser, OS, plataforma SDK, tipo ASN e resultado bot usam vocabulário fechado: rótulo livre incompatível vira `unknown`/`null`, jamais texto do provider. `environment_id` livre entra somente como HMAC escopado; versões só aceitam formato numérico restrito. No V4, `ip_info.v4.geolocation.city_name` é HMAC, `country_code` e `subdivisions[].iso_code` só aparecem após validação sintática de código (não comprovação de pertencimento geográfico); nome da cidade e nome da subdivisão não são projetados. `identification.first_seen_at` aceita milissegundos no V4; objeto não é interpretado sem contrato oficial.
- Se `tags.page_path` e o caminho de `tags.page_url` divergirem, a projeção falha fechada para **ambos** página e UTM, com `page_attribution_quality=conflict` e fontes `conflict`. Não combinar página B com atribuição da página A; o evento técnico ainda existe, sem afirmar qual rota venceu. Isso é regra de candidato local, não prova da resposta runtime do `/events/search`.
- O primeiro `source_record` e `journey.events` guardam o fato base. Digest minimizado igual em qualquer revisão é no-op, inclusive A→B→A. Digest novo cria `source_revision` e `enrichment_revisions` com patch associado; não cria outra visita. O patch pode preencher `page_path` antes ausente, sem alterar relógio ou página do fato base. O candidato de leitura abaixo aplica a revisão efetiva e mostra proveniência minimizada; testes sintéticos não provam que a UI já a exibiu em runtime.
- `visitor_found`, `confidence` e `replayed` da **primeira observação** ficam imutáveis em `fingerprint_observations`; valores posteriores entram em `enrichment_revisions.attributes_patch.identity_signal`, ligados ao `source_record_id` e à revisão. A leitura futura deve diferenciar snapshot inicial de sinal efetivo; não reescrever a observação ou contar nova visita. Isso não comprova execução em PostgreSQL nem consumo pelo Radar.
- `false`, `null` e sinal ausente são distintos. Sinais técnicos são informativos e não autorizam bloqueio, pessoa, Contact, Application ou entrega externa.

## VSL e rotas

- /aplicacao-vsl-v2: funil vigente com objetivo Contact e CTA aberto. Avanço ao formulário mede interesse/tração, não espera de botão.
- /aplicacao-vsl-v3: funil futuro com objetivo SQL e CTA temporizado. Métricas devem usar stage/denominador próprio quando houver telemetria VSL3.
- /inscrever-wh-td-v1 e /checkout-wh: fatos preservados como tráfego residual/legado. Não entram no denominador VSL2 e não devem ser descartados.

## Contrato de UI

No Radar Pré-Lead, a primeira coluna é Contexto técnico, não Visitante/Lead. A composição preferida é:

    dispositivo + browser + códigos geográficos aproximados + campanha/criativo somente se resolvidos por fonte confiável + sinal técnico

Exemplo de contexto minimizado: iPhone · iOS · Instagram | FL (US) | Campanha/criativo não resolvidos.

O identificador pseudonimizado pode existir internamente para estabilidade de lista, mas não é o título principal de um registro.

### Candidato de leitura/Radar (ainda sem prova de banco ou navegador)

- `persisted-read-model.ts` usa duas consultas tenant-scoped sob a mesma transação `READ ONLY REPEATABLE READ`: até 501 fatos mais recentes na janela móvel de 7 dias (500 exibidos + sentinela de truncamento), depois revisões ordenadas apenas dos fatos selecionados. Lote vazio não consulta revisões. O `as_of` é o corte da consulta, não horário de chegada do último evento.
- O fato base preserva `occurred_at` e `page_path`. Patch de página só preenche `page_path` base ausente, com o primeiro caminho minimizado válido; revisões seguintes não criam nova página. Atributos efetivos recebem merge em ordem e mostram revisão/horário do último patch; `null` não apaga sinal conhecido. O consumidor não expõe IDs internos de source record.
- A saída usa somente campos individuais saneados de dispositivo/browser/OS, códigos geográficos, source fechado e sinais informativos; `device_label`, `geo_label`, campanha/criativo e outras labels livres antigas não são renderizadas. Campanha/criativo presentes mas sem mapeamento confiável aparecem como **não resolvidos**, não como hash ou nome. `false` difere de desconhecido.
- Para uma mesma ocorrência+página, a contagem é única, mas o contexto é composto de todos os fatos elegíveis, independente da ordem de chegada. Cada campo técnico prioriza `fingerprint_identified` com `provider_verified`, depois outros fatos verificados e por fim observação browser; valor ausente não apaga `false`. Valores conflitantes na mesma prioridade viram desconhecidos; origens de atribuição divergentes na ocorrência também viram desconhecidas. O Radar não promove uma segunda visita por esse enriquecimento.
- Se a mesma ocorrência+página trouxer **dois visitor_identity_id não nulos distintos**, a política é **fail-closed**: uma página agregada, mas nenhum contexto, atribuição, predecessor ou transição desse grupo entra no Radar individual. A tela avisa o conflito e preserva as observações individuais pseudonimizadas para investigação, inclusive a linha sem ID, sem assumir que pertencem à mesma pessoa ou navegador. Linha sem ID só complementa contexto se o grupo tiver exatamente um ID não nulo; cardinalidade zero só conta página agregada. Em grupo não ambíguo, a proveniência no Radar é referência pseudonimizada do **grupo de ocorrência + ID técnico** com `fonte única`/`fontes mistas`, não alegação de que uma fonte individual originou todos os campos. Revisão e horário são o maior/último patch do grupo, não um novo fato de página.
- O grão de resolução é **namespace + occurrence/request**, antes de derivar página. Se os fatos desse request trouxerem mais de um `page_path` minimizado válido, é **conflito de página**: zero páginas em denominadores, zero Radar/contexto/atribuição/transição daquele request, independentemente dos IDs técnicos. A tela distingue esse motivo de conflito de identidade e preserva cada observação pseudonimizada para investigação. Se houver uma só página válida, a regra de cardinalidade de IDs acima se aplica; se nenhuma for válida, não há página nem Radar. Reenvio do request não vira segunda visita.
- Com `truncated=false`, contagens são **observações de página na amostra**, não sessões, pessoas, cliques, saídas ou conversões. Um intervalo VSL2→form é apenas tempo entre duas observações consecutivas não ambíguas, com denominador de pares. Radar mostra primeira/última origem conhecida quando os fatos a sustentam, sem inferir gasto, CTA, intenção ou identidade humana.
- Com `truncated=true` (sentinela 501+), a borda de 500 fatos pode ocultar outro caminho do mesmo request. A projeção falha fechada: **não publica** contagens ou denominadores de página, Radar/contexto, atribuição, pares/transições nem conclusões sobre ausência de conflito. Só mantém as observações individuais pseudonimizadas selecionadas, janela/corte e aviso de amostra incompleta. Contadores de conflito ficam indeterminados, não zero. Não há prova do período completo nem mesmo para o request na borda.

## Cobertura local medida em 2026-09-15

No conjunto local atual, 327 de 352 eventos Fingerprint tinham device, geo e security; 316 tinham campanha e 306 tinham criativo. A leitura do cockpit restringe a visualização a uma janela rolling de 7 dias no banco. Esses números variam com a janela e não são contrato de provider.

## Correção local de compatibilidade — 2026-10-01

O adaptador passou a emitir `fingerprint.minimized.v4`. Preserva `v1.1` como versão de confiança (vocabulário numérico com prefixo v opcional), `isp` como ASN distinto de residential, bot V4 `not_detected` como `notDetected` na projeção legada, e SDK/replay/suspect_score nos caminhos corretos do envelope legado. Tags legadas seguem a mesma reconciliação de página/atribuição do V4.

`provider_seen` conserva clocks globais/subscription do legado e clocks `provider` do V4 sem presumir equivalência de escopo; first_seen_at legado usa subscription, sem substituí-lo silenciosamente pelo global. Esses campos são técnicos e minimizados. O digest inclui a nova versão: reprocessamento pode gerar revisão, não deve criar outro fato de jornada. Não houve reprocessamento persistido nesta etapa.

### Evolução implementada em código local: contexto e relatório v1

O [modelo de entrada e consumo](fingerprint/modelo-entrada-e-consumo-v1.md) ganhou persistência aditiva na migration 0244: evento canônico por organização/environment/request e snapshots de contexto minimizado. O importador local grava ambos na transação das projeções existentes. O vínculo com source_records valida organização, request e horário. Replay do snapshot mais recente devolve recibo duplicate; A→B→A é conflito explícito para impedir reativação silenciosa de revisão anterior.

Novos sinais minimizados: bot, VPN, proxy, incognito, tampering, privacy settings, virtual machine, high activity, developer tools, rare device, suspect score, Tor, email spam e attack source. Velocity conserva sete métricas em três janelas, com scope visitor/ip/linked_id. Estados: available, not_returned, provider_error, invalid; false/zero continuam valores. Sinais não têm efeito de qualificação/bloqueio comercial.

A RPC `agrelli_fingerprint_report_v1` consulta snapshots mais recentes, calcula totais por evento e distribuições de sinais. Janela máxima de 31 dias, detalhe limitado a 100 eventos; totais cobrem a janela completa, com truncamento explícito só da lista. Autenticação/membership ou service_role são exigidos na RPC; API/MCP exigem agent e recebem tenant da sessão/contexto. A tela autenticada usa membership, como a Jornada. O serviço TypeScript valida o DTO de saída e elimina campos não declarados antes de entregar ao CRM/IA.

Há consumidor REST, ferramenta MCP registrada e tela ligada à Jornada. O [mapa de arquitetura](../architecture/agrelli-fingerprint-context.md) nomeia cada artefato. Isto não prova ativação no banco existente, agente habilitado ou importação histórica. A coleta CP e a política de dados restritos permanecem inalteradas.

### Precisão do horário legado

Quando presentes, `products.identification.data.timestamp` legado e `timestamp` V4 são o horário em milissegundos. O campo textual legado `time` pode omitir a fração de segundo. O adaptador prefere o timestamp numérico, verifica que ele corresponde ao mesmo segundo de `time` e só usa `time` como fallback quando o campo numérico não existe. Divergência entre segundos é rejeitada, não corrigida por suposição. Nas duas representações reais inspecionadas, usar somente `time` perdia 428 ms; após o ajuste, request, visitor, environment e horário normalizados coincidem. Não foram reescritos timestamps já persistidos.


## Evolução 360 autorizada — 02/10/2026

O proprietário autorizou implementar a recomendação da [modelagem 360](fingerprint/modelagem-360-dag-2026-10-02.md). A autorização cobre código, contratos e provas sintéticas locais; não é ativação produtiva, importação real nem mudança no coletor CP. Este adendo resolve expressamente a diferença entre preservação integral privada e minimização da projeção anterior.

- **Preservação:** corpo do evento criptografado com AES-256-GCM, chave externa ao banco e versão explícita. A autenticação criptográfica vincula organização, conexão, formato, fidelidade e versão da chave. Guardar o corpo do evento, nunca cookies, credenciais ou headers de autenticação do transporte. `semantic_json` significa representação JSON recuperada; somente bytes realmente capturados no transporte podem ser rotulados `wire_bytes`.
- **Exposição:** o corpo e suas chaves não pertencem a views de consumo, DTOs, logs, REST, MCP ou telas. HMACs separam tenant, conexão e domínio do identificador; nenhum hash é apresentado como pessoa. A preservação integral não torna texto externo confiável.
- **Entrada:** recibo durável precede projeção; falha do extrator não deve apagar o corpo recebido. Reprocessamento conserva origem e versão do extrator. O caminho operacional local requer configuração explícita e usa RPCs do owner; não habilita acesso direto ao banco pelo browser.
- **Grãos:** evento do provedor não é chegada. A entidade chegada exige evidência própria; um request reutilizado pode contextualizar mais de uma ocorrência. Reenvios do mesmo corpo não geram novas chegadas. Nenhum evento cria pessoa, Contact, Application, lead, mensagem ou conversão.
- **Identidade e tempo:** evento sem visitor é possível e permanece sem identificação. Horário ausente não vira horário de recebimento. Campos first/last seen preservam seus escopos. v3 e v4 podem representar o mesmo evento e ter extrações distintas.
- **Disponibilidade e cobertura:** ausência, null, false, zero, erros e aplicabilidade desconhecida são distintos. Cada caminho observado recebe disposição projetada, restrita ou pendente. Campo novo permanece recuperável e sinaliza drift; não é silenciosamente descartado.
- **Leitura:** contrato 360 aditivo, versionado e tenant-scoped; o relatório v1 continua com seu DTO minimizado. Filtros devem operar no grão declarado, sem multiplicar contagens por linhas filhas. IA recebe evidência e cobertura pelos mesmos serviços tipados; não recebe SQL livre ou raw.
- **Ativação:** prazo de retenção, papéis de recuperação, custódia/rotação das chaves e rotina de eliminação precisam ser definidos e testados antes de produção. A implementação local não concede retenção infinita nem permissão de importar o acervo real.

A regra de conflito A→B→A do contrato v1 permanece para o writer v1. Runs da trilha 360 preservam reexecução e proveniência separadamente; a política efetiva de seleção e os gates comprovados são registrados no documento de entrega, sem retroativamente modificar evidências do v1.
