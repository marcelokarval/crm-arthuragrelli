# Contrato analítico da Jornada — T01

Versão: `agrelli.journey.analytics.v1` · 2026-10-02 · owner CRM/Jornada.
Estado: base T01 aceita; delta de qualidade/Investigator implementado como candidato, sujeito a revisão independente incremental e aceite root. Sem persistência, motor SQL, API, UI ou prova de produção. DAG e requisitos permanecem em [TASKS](TASKS.md), [SDD](SDD.md) e [MODELAGEM-ANALITICA](MODELAGEM-ANALITICA.md).

## Implementação e compatibilidade

- [contract.ts](../../../lib/agrelli/journey/analytics/contract.ts): schemas Zod estritos e tipos de consulta, política, contagens, resultado, run, evidência, retenção e erros.
- [time.ts](../../../lib/agrelli/journey/analytics/time.ts) e [time.test.ts](../../../lib/agrelli/journey/analytics/time.test.ts): parsing, comparação e formatação UTC exatos em microssegundos.
- [investigator-contract.ts](../../../lib/agrelli/journey/analytics/investigator-contract.ts): catálogo limitado e paginação de associações/observações; [testes](../../../lib/agrelli/journey/analytics/investigator-contract.test.ts).
- [policy.ts](../../../lib/agrelli/journey/analytics/policy.ts): decisões temporais, classificação de estado, aritmética de referência e protocolo injetado de reautorização/leitura.
- [contract.test.ts](../../../lib/agrelli/journey/analytics/contract.test.ts) e [policy.test.ts](../../../lib/agrelli/journey/analytics/policy.test.ts): exemplos sintéticos pequenos, positivos e negativos. Não são dados reais nem seed.

O contrato `agrelli.journey.read-model.v1`, sua fixture e o read model persistido legado não foram alterados. Nenhum deles passa a significar episódios implicitamente. FP360/v1 mantém API/RPC/tool existentes, descritas no [inventário T00](T00-INVENTARIO.md). O novo contrato representa primeira camada até a página do formulário: não contém Application, pessoa, lead, submissão, score comercial ou telemetria de vídeo.

## Decisões semânticas executáveis

1. **Unidade:** episódio por organização autenticada + conexão + identidade técnica + versão de funil. IDs iguais em conexões/tenants diferentes não se unem. Uma chegada sem vínculo suficiente permanece na qualidade, sem episódio fictício.
2. **Período da coorte:** `[from,to)` seleciona âncoras, nunca todos os fatos necessários ao resultado. Fatos de alvo podem estar depois de `to`. Timezone é de apresentação; limites são instantes UTC explícitos, com precisão preservada de até seis casas decimais (microssegundos). Strings existentes de três casas continuam válidas; o adaptador não pode arredondar nem excluir fatos elegíveis para caber no DTO.
3. **Janela:** `window_ms` obrigatório, positivo; não há default de 24 h. Janela do episódio `[anchor,deadline)`, `deadline=anchor+window_ms`. Reentrada interior não renova prazo. Entrada elegível no deadline pode iniciar próximo episódio; alvo no deadline não pertence ao anterior.
4. **Alcance:** alvo precisa estar estritamente depois da âncora e antes do deadline, com mesma base/domínio de relógio confiavelmente resolvido. Empate, domínio incompatível ou horário ausente não são ordenados por UUID, chegada ao servidor ou ordem de array. O helper retorna indeterminação para empate/incompatibilidade. Uma chegada anterior à âncora não é alcance. Deduplicação da mesma chegada precede a análise; repetir o mesmo arrival ID não é reentrada.
5. **Empates de entrada:** uma âncora única não pode ser escolhida por UUID entre chegadas distintas empatadas. T03 precisa resolver a ambiguidade por evidência admissível ou mantê-la na qualidade. Este módulo não gera episódios nem certifica evidência de ordem.
6. **Maturação:** `as_of >= deadline` encerra a janela, inclusive igualdade. É independente de `reached | not_observed | indeterminate`. Aberto e já alcançado permanece fora da taxa maturada. `not_observed` exige observabilidade suficiente sob a regra; ausência de linha, cobertura parcial ou relógio incompatível não provam negativo. `data_through` informa recepção disponível, não certifica completude do comportamento.
7. **Tempo:** diferença entre primeiro alcance válido e âncora, em ms, sem rótulo de atenção/decisão. p50/p90 usam somente episódios maturados, alcançados e com intervalo compatível; `clock_compatible_n` explícito, quantis `percentile_cont` (interpolação linear), null quando n=0; com n>0 ambos os quantis são estritamente positivos, e com n=1 são iguais. Não somar medianas de páginas/dias. T04 deverá produzir e provar os valores.
8. **Relação:** esta query v1 implementável declara `eventual_reach`. Adjacência é métrica distinta, não sinônimo de clique. Extensão de relação precisa schema e provas próprios, sem trocar a interpretação deste literal. Canvas T08 pode consumir segmentos/alcances deste contrato; grafo de adjacência pertence a T04 e não está entregue aqui.

`episodeBoundaryDecision`, `reachDecision` e `classifyEpisode` tornam bordas executáveis; exigem relógio normalizado por adaptador confiável. O domínio de relógio deve garantir compatibilidade temporal, inclusive em relação ao corte de conhecimento usado na maturação. Um texto de domínio igual fornecido pelo browser não é essa garantia.

## Âncoras e reprodução de recortes

T03 deve formar episódios antes de filtrar âncoras pelo período. Um lookback fixo de uma janela é proibido: reentradas anteriores podem manter uma âncora anterior à borda do lookback e deslocar toda a segmentação seguinte.

São admitidas duas estratégias internas:

- `complete_prefix`: replay integral desde a origem analítica do funil definida por configuração versionada confiável do servidor, para cada partição, até os prazos relevantes ao recorte. Não reduzir o prefixo por início de coorte/paginação. `partition_origin` referencia essa origem; mínimo dos fatos restantes ou data autodeclarada no descritor não prova completude. Completo refere-se aos fatos observados/retidos conhecidos nesse escopo, separado de cobertura da observação. Supressão/expurgo conhecido ou integridade quebrada bloqueia o replay; não se exige ledger universal de inexistência histórica de intervenção privilegiada, nem a possibilidade abstrata de um administrador apagar dados invalida permanentemente todas as leituras.
- `checkpoint`: referência opaca a registro produzido/verificado pelo servidor, com `partition_origin` obrigatório e `partition_origin <= before`. A origem não é substituída pela fronteira do checkpoint. O conteúdo retido precisa incluir partição completa, fronteira exclusiva `before`, versões/digest de todos os inputs que o produziram, política e estado suficiente do episódio aberto (âncora, deadline e contexto de entrada) ou prova de ausência de episódio aberto. Replay de fatos `>= before` continua esse estado. Metadados não contêm flag `certified`; query de cliente não aceita checkpoint.

O verificador autoritativo precisa comprovar esse conteúdo; schema válido não certifica checkpoint. Correção anterior à fronteira invalida o checkpoint. Implementação conservadora pode sempre usar prefixo completo. Correções de vínculo, relógio, página ou chegada propagam recomputação até fim da partição afetada, ou até convergência comprovada de estado/versões/fronteira; não apenas até `correction+window`. Gate T03: mesmas âncoras/associações/outcomes ao comparar relatório integral e cada recorte, incluindo cadeias de reentrada, igualdade de deadline, fatos tardios e troca de identidade. Este gate SQL ainda não foi executado.

## Páginas, versões, filtros e atribuição

Página é `(site_id,page_id,page_version_id)`, resolvida em catálogo confiável do owner e tenant. Um path não identifica site; string de host/path de origem não cria namespace autorizado. Query pode referenciar IDs, mas T02/T06 devem validar vínculo tenant/conexão/site, versão e escopo autorizado. Alvo/entrada resolvidos por catálogo conservam referências ao snapshot e à revisão de contexto originais. Política enviada na query também deve corresponder à versão/configuração autorizada resolvida no servidor; saber um ID ou escrever `version` não permite publicar política.

AST v1 é AND de grupos de predicados, sem SQL/código/recursão. Cada grupo usa `same_arrival_snapshot`: todos os seus predicados precisam valer na mesma chegada/snapshot. Grupos `episode_any` diferentes podem ter testemunhas diferentes, explicitamente; não suportamos correlação de arrays nesta versão. Campos iniciais: `device.device` (`iphone|ipad|android|desktop`), `signal.bot` (`notdetected|not_detected|good|bad`), `signal.vpn` (boolean), `identity.confidence.score` ([0,1]), `campaign.reference` (HMAC minimizado, versão de chave e `client_declared`). Ampliar catálogo exige validação tipada e versão. Valores de campanha livres nunca são aceitos.

| Escopo | Efeito |
|---|---|
| `entry` | Seleciona a coorte pelo contexto da âncora, sem reancorar. Pode reduzir `episodes_total` se excluir episódios. |
| `target` | Condiciona o alcance na chegada alvo, sem excluir a âncora nem alterar a coorte. Uma chegada posterior qualificada ainda pode ser a primeira testemunha elegível. O denominador avaliável da taxa maturada (`matured_evaluable`) pode mudar. |
| `episode_any` | Seleciona a coorte pela existência de ocorrência qualificada no episódio inteiro conhecido em `as_of`, inclusive em janela aberta. Pode reduzir `episodes_total` se excluir episódios. |

Aplicar `entry` ou `episode_any` não reduz a coorte se todos os episódios satisfizerem o filtro. Já `target` mantém `episodes_total`, mas pode mudar a classificação de um episódio maturado: se desqualificar a única testemunha e a cobertura for insuficiente ou houver anomalia que impeça classificar a ausência, o episódio fica `indeterminate` e sai de `matured_evaluable`. Com cobertura suficiente e sem anomalias, fica `not_observed` (contabilizado em `matured_without_observed_reach`) e continua avaliável. Por exemplo, para um único episódio maturado anteriormente alcançado, perder a única testemunha mantém uma entrada na coorte: a taxa maturada passa de `1/1` para `null` no primeiro caso ou `0/1` no segundo. Essa distinção decorre da [classificação de alcance](../../../lib/agrelli/journey/analytics/outcomes-query.ts) e da [agregação dos avaliáveis](../../../lib/agrelli/journey/analytics/aggregation-query.ts).

Predicados de disponibilidade distinguem `available`, `absent`, `null`, `empty_object`, `empty_array`, `provider_error`, `invalid`, iguais aos estados FP360. Aplicabilidade desconhecida continua atributo independente: sinal false não certifica que o produto era aplicável. `false` e `0` são valores disponíveis; null não é igualdade. Campo indisponível não satisfaz comparação de valor. A saída não transporta payload bruto/URL/IP/nome/telefone/e-mail. Novos campos FP360 não entram automaticamente neste catálogo analítico.

Atribuição da segmentação é contexto da entrada, `entry_client_declared`. Referência HMAC de campanha não certifica campanha/conta de mídia, nome, custo, origem causal ou gasto. O adaptador precisa preservar namespace da conexão e versão de chave. Não fazer join por literal/HMAC de domínio diferente. Toda resolução posterior requer fonte própria e versão nova/explicitamente compatível.

## Populações e apresentação

`summarizeEpisodes` é referência aritmética, não substitui o motor Postgres:

```text
episodes_total = matured_total + open_total
matured_total = matured_reached + matured_without_observed_reach + matured_indeterminate
open_total = open_reached + open_without_observed_reach + open_indeterminate
matured_evaluable = matured_reached + matured_without_observed_reach
matured_rate = matured_reached / matured_evaluable; null se denominador = 0
```

Resultados expõem todos esses campos. Taxa exclui indeterminados explicitamente; nunca apresentar percentual sozinho ou chamar maturado total de denominador avaliável. Exemplo pequeno nos testes: 10 episódios, 8 maturados (2 alcançados, 5 sem alcance observado, 1 indeterminado), 2 abertos (1 alcançado, 1 sem alcance observado); taxa maturada 2/7, não 3/8. Sem observação de saída, não se afirma abandono.

`entry_segments` é partição exclusiva pela página/versão da âncora; contagens de segmentos reconciliam todos os contadores de `totals`. Páginas sem episódio podem ser omitidas. Coortes arbitrárias sobrepostas não são somáveis por este envelope; exigem contrato próprio. O estado elegível da chegada na qualidade não corresponde ao número de episódios: várias chegadas podem pertencer a um episódio.

`quality` tem escopo obrigatório `analytic_prefix_and_undated` e grão `arrival`: `examined=eligible+excluded_distinct`. Motivos de qualidade podem se sobrepor e não devem ser somados como total excluído; também podem explicar incerteza em chegadas elegíveis. O motor precisa contabilizar exclusões distintas antes de juntar relações N:M. `coverage.aggregation=complete` obriga agregação integral dos inputs da query, sem amostra/truncamento. Cobertura de observação suficiente/parcial/desconhecida permanece separada: agregação completa de fatos não significa navegação inteira observada.

## Run, conhecimento, expiração e evidência

Run conserva query normalizada, tenant, instante de conhecimento, watermark de recepção, versões de engine/catálogo de campos/páginas/resolvedor/identidade/extrator/atribuição/retenção, digest do resultado e referência a conjunto factual imutável. A política está versionada dentro da query. `as_known` conserva seleção factual e revisões conhecidas no corte original. `corrected` cria novo run/corte/conjunto factual para correções; não modifica o run antigo nem afirma reproduzi-lo usando fontes atuais.

O conjunto factual recuperável precisa preservar fatos minimizados e associações exatos usados na consulta (inclusive prefixo/checkpoint, relógios, revisões, snapshots, resoluções, identidades e atribuições), além de versões executáveis e catálogos necessários. Pode ser materializado por run ou referenciar revisões imutáveis protegidas contra remoção durante a retenção autorizada. Referências quebradas, hash/run_id/as_of sem conteúdo, ou versão indisponível não satisfazem reprodução. Não é necessário entregar esse conjunto ao browser/LLM.

`analyticsRunSchema` só valida forma/consistência temporal. `verifyRetainedInputs` obrigatoriamente verifica conteúdo recuperável, integridade e versões antes de permitir leitura; o boolean retornado é de código confiável do servidor, nunca do cliente. O adaptador de persistência/certificação não existe em T01. Até ser implementado, este pacote não promete replay operacional.

Retenção é configuração servidor `version/run_ttl_ms/cursor_ttl_ms`, sem default permanente ou configuração por template. `expires_at <= facts_expires_at` e cursor não dura mais que run. O conteúdo deve ser preservado somente dentro da política aprovada; expurgo/revogação pode encurtar disponibilidade. Atingir prazo exato ou perder inputs gera `run_expired`, mesmo com resultado/hash ainda salvo. Não recalcular silenciosamente um run expirado.

Evidência tem envelope próprio: `run_id`, itens de episódio, total de itens correspondentes e cursor; nunca recalcula taxa a partir da página. Cada item referencia âncora/alvo, páginas, estado, relógios, snapshots/revisões e razões de indeterminação, sem raw. `references_scope=minimal_witnesses` obrigatório indica testemunhas mínimas suficientes, nunca membership integral truncada. Os fatos completos autorizados usam o envelope paginado independente do Investigator. Cursor é handle opaco aleatório de alta entropia, persistido apenas como hash no servidor, sem segredo novo. T05/T06 devem vincular e verificar tenant/run/fact_digest/result_digest/view/selection_digest/episode/ordering/last_key/limit/expiry em cada leitura. T06 deve impedir troca entre runs e usar ordenação total apenas para paginação, não como evidência temporal. `cursor_expires_at` deve ser limitado pelo run e política na emissão; schema isolado de página não conhece o run. Erros tipados incluem `run_expired`, `cursor_expired`, `invalid_cursor`, `limit_exceeded`, `unavailable`.

## Matriz de autoridade e adaptadores pendentes

| Ator/operação | Consulta/run/evidência minimizada | Raw/PII | Publicar template, alterar fonte ou produção |
|---|---|---|---|
| Não autenticado/revogado/viewer | Negado | Negado | Nenhuma concessão neste contrato |
| agent/manager/admin no tenant efetivo | Mínimo `agent`, herdado da leitura FP360; revalidar em toda chamada | Não incluído | Nenhuma concessão neste contrato |
| Runtime `ai_operator` | Somente pelo gate canônico do runtime, ferramentas efetivamente habilitadas e escopo `mcp:read` quando MCP | Não incluído | Nenhuma concessão neste contrato |
| Plataforma/tenant de outro recurso | Sem bypass implícito | Não incluído | Nenhuma concessão neste contrato |

`authorizeAnalyticsRead` exige callback `authorize("agent")` em cada leitura, inclusive antiga; valida tenant de retorno do storage e revalida preservação dos inputs. Não recebe role/tenant/capability do candidato. Revogação impede segunda leitura; erros internos retornam código seguro sem mensagem de storage. O adaptador deve usar `requireRole`/gate MCP existentes, incluindo MFA e revogação, e query tenant-scoped. `loadRun` deve aplicar filtro de organização antes de retornar dados; comparação posterior é defesa adicional.

Pendentes T02/T06: resolver política/funil/catálogo/connection contra tenant confiável; resolver relógios/identidades; preservação real e certificação de checkpoint; autorização de leitura de fatos/evidências no mesmo contexto da decisão; validação/emissão de cursores; retenção/expurgo e checagem de digest. Resolver run e ler seus fatos sob snapshot/escopo coerentes, sem manter autorização em cache e sem permitir TOCTOU entre metadados e expurgo. Os mocks provam o protocolo injetado, não o guard real, RLS ou uma transação PostgreSQL. Consulta nova ainda precisa o mesmo gate antes de gerar run; o helper de T01 trata leitura de run existente.

Limites técnicos v1: até 32 páginas de entrada e exatamente uma página alvo; 12 grupos, 8 predicados por grupo; 100 itens por página de evidência; período de coorte até 366 dias; duração máxima representável para janela/TTL de 365 dias. São tetos de validação, não defaults de negócio nem benchmark de capacidade. Backend deve impor orçamento/custo menor quando necessário e devolver `limit_exceeded`, sem retornar total amostral como completo. Configurar janela/retenção efetivas exige fonte servidor autorizada.

## Prova desta fatia e próximos gates

Comandos no CRM, shell `/bin/bash`, `login:false`, sem instalação:

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/contract.test.ts lib/agrelli/journey/analytics/policy.test.ts lib/agrelli/journey/analytics/time.test.ts
pnpm exec eslint lib/agrelli/journey/analytics/contract.ts lib/agrelli/journey/analytics/policy.ts lib/agrelli/journey/analytics/time.ts lib/agrelli/journey/analytics/contract.test.ts lib/agrelli/journey/analytics/policy.test.ts lib/agrelli/journey/analytics/time.test.ts
pnpm exec node -e 'const ts=require("typescript"); const fs=["contract.ts","policy.ts","time.ts","contract.test.ts","policy.test.ts","time.test.ts"].map(f=>"lib/agrelli/journey/analytics/"+f); const c=ts.readConfigFile("tsconfig.typecheck.json",ts.sys.readFile); const p=ts.parseJsonConfigFileContent(c.config,ts.sys,"."); const program=ts.createProgram(fs,{...p.options,noEmit:true,incremental:false}); const d=ts.getPreEmitDiagnostics(program); process.stdout.write(ts.formatDiagnosticsWithColorAndContext(d,{getCurrentDirectory:()=>process.cwd(),getCanonicalFileName:f=>f,getNewLine:()=>"\n"})); process.exit(d.length?1:0);'
```

Resultado após delta de precisão T01→T03: 47 testes passaram (3 arquivos), exit 0; ESLint exit 0; TypeScript focado exit 0. Primeira execução vermelha: exit 1 por módulos ainda ausentes, antes de implementar. Mutação controlada de `< deadline` para `<= deadline` reprovou 2 testes (Vitest exit 1); fonte restaurada em `finally`, sem arquivo de backup, antes do verde final. Typecheck com opções reais detectou acesso possivelmente undefined ao alvo; corrigido com tupla de exatamente um alvo, depois exit 0. Vitest emite aviso existente de compatibilidade futura do configLoader nativo/Vite; não alterado. Typecheck seleciona os seis arquivos TypeScript desta fatia como raízes, com os imports e opções do projeto, não equivale ao gate do projeto inteiro.

Sem leitura de `.env*`, payloads/PII, banco, browser, serviços, migrations ou mutações Git. `TEST_LOAD_LOCAL_ENV=false` desativa carregamento de env no setup existente. Imports de produção novos limitam-se a Zod, contrato e utilitário temporal locais; testes também confrontam catálogo e schema de query FP360, cujos imports de Supabase/Database são somente tipos, sem chamada de serviço. Fixture de 1000 episódios será fatia própria após congelamento; nenhuma foi gerada aqui.

Self-review: schemas não certificam a verdade dos fatos, granularidade real, páginas autorizadas ou autoridade do chamador; essas propriedades exigem os adaptadores acima e provas T02–T06. T03 deve provar recortes equivalentes; T04 quantis/alcances; T05 contagens integrais e filtros; T06 reautorização real e cursores; T07 custo; T08 UI; T09–T11 IA e templates. Nada disso é declarado concluído por estes testes.

Checklist Sistema Vivo desta fatia: entradas concretas são fixtures/testes e valores validados; consumidores concretos são funções de política e testes. Consumidores de produção/T02–T11 ainda não ligados, declarados como dívida do DAG. Nenhuma tela/rota/auditoria de runtime foi criada. Sem anti-morte por ser leitura pura; erro gera código tipado ou rejeição de schema para o futuro adapter. Laço atual é negativo → correção de contrato → teste; navegação/mapa e configuração de produto pertencem às fatias de integração, sem inventar conexão ativa.


### Reconciliação FP360 e interface do canvas

O subset inicial referencia diretamente [catalog.ts](../../../lib/agrelli/fingerprint/360/catalog.ts) e [report.ts](../../../lib/agrelli/fingerprint/360/report.ts). Mapeamento explícito: `device.device` → grupo `device`, campo `device`; `signal.bot` → `signals` no catálogo/`signal` no DTO, campo `bot`; `signal.vpn` → `signals`/`signal`, campo `vpn`; `identity.confidence.score` → `identity`, campo `confidence.score`. Não há derivação de bot boolean nem de mobile/tablet. O teste confronta nomes/políticas e valores válidos com esses dois produtores, e rejeita vocabulários errados. Campo indisponível usa disponibilidade, não um valor device `unknown` inventado. `campaign.reference` vem da atribuição minimizada de arrival, `campaignReference` do ingest → `campaign_reference` no writer, domínio HMAC `arrival_campaign`; não vem da confiança/observações do provedor. A versão de chave/namespace deve ser preservada pelo adaptador.

Cada definição de análise v1 tem **um alvo**, sem limitar o catálogo global ou outras análises/funis a esse formulário. Várias páginas alvo requerem nova capacidade com regra de sobreposição; não acrescentar array e somar alcances por inferência. `relations` representa alcance eventual de cada página âncora ao alvo único, inclusive contagem zero; não representa adjacência/clique. Cada relação carrega source/target com site+versão e contagens maturadas/abertas de alcance reconciliadas com seu segmento. ID é determinístico `eventual_reach:<source-key>:<target-key>`, com escopo de run; aresta desenhada não é admitida como evidência. Uma comparação de versões/funis deve manter runs separados.

T08 pode desenhar nós pelas páginas dos segmentos/alvo e arestas por `relations`, com denominador da página âncora e rótulo de alcance eventual. Pedido/página de evidência compartilham `selection`: todos os episódios, página âncora, relação semântica ou estado maturação/alcance. Seleção de relação significa episódios que alcançaram o alvo daquela relação; seleção de página inclui seus episódios em qualquer estado. T06 deve validar existência da página/relação no run, aplicar seleção sobre o conjunto completo e vincular cursor à seleção; o schema sozinho não conhece o run. Investigator mantém o mesmo run e não transforma total paginado em métrica. T04 é produtor das relações, ainda não implementado.

### Correção incremental após revisão independente

O schema de página de evidência agora confronta cada item com a seleção: outcome exige ambos os eixos iguais; página compara site/página/versão da âncora; relação exige alcance e o ID semântico calculado da âncora/alvo do item. Seleção all admite os estados válidos; páginas vazias continuam válidas. Existência e autorização da seleção no run continuam responsabilidade T06. Quantis positivos são obrigatórios para n>0; n=1 exige p50=p90 conforme percentile_cont.

Regressões adicionadas antes da correção reproduziram os dois P2 (2 falhas, 24 sucessos, exit 1). Após o patch: os mesmos comandos de testes/ESLint/TypeScript acima retornaram exit 0; 26 testes passaram. Esta rodada alterou somente contract.ts, contract.test.ts e este documento, dentro do allowlist original. Não executou banco, serviços ou leitura de ambiente.


### Delta de precisão T01 → T03

`time.ts` interpreta UTC `YYYY-MM-DDTHH:mm:ss[.fração]Z`, com fração ausente ou de 1–6 casas, calendário gregoriano proléptico e anos 0000–9999. Rejeita datas inexistentes, leap seconds, offsets diferentes de Z e precisão acima de microssegundos. Suporta epoch negativo, incluindo o microssegundo imediatamente anterior a 1970. A fração é convertida diretamente de dígitos para BigInt, sem parseFloat/Date.parse nem passagem por milissegundos float. `formatUtcMicroseconds` emite seis casas canônicas sem perda; schemas preservam strings válidas de três casas para compatibilidade. Adaptadores que calculam identidade/digest devem usar a forma canônica para equivalência lexical, preservando o original factual.

Query, corte de conhecimento, prefixo/checkpoint, validade do run, evidência, decisões de episódio e maturação comparam o mesmo inteiro de microssegundos. Window/TTL continuam parâmetros explícitos em ms inteiros, multiplicados por 1000 em BigInt; somas que extrapolam a faixa representável são rejeitadas. Instante diferente por 1 µs não é empate. Deadline mantém intervalo semiaberto e expiração ocorre na igualdade exata. O BigInt fica interno: JSON conserva timestamp string e `elapsed_ms` numérico, que pode ser fracionário (1 µs = 0,001 ms). Comparação desse decimal ao intervalo da evidência usa razão inteira derivada da representação decimal, sem arredondar o limite temporal. Quantis contínuos podem produzir fração adicional e mantêm as invariantes anteriores.

Prova do delta: antes da implementação, novos cenários de política/retenção falharam e o módulo temporal ainda não existia (exit 1). Depois, 47 testes/3 arquivos passaram, ESLint e TypeScript focado nos seis arquivos retornaram exit 0. Casos cobrem diferença de 1 µs, igualdade, deadline fracionário, maturação, expiração, query/run/evidência, datas inválidas, limites da faixa, anos bissextos e epoch negativo; fixtures anteriores de três casas continuam passando. Nenhuma edição em T02/source.ts, banco, serviço, ambiente ou configuração de retenção. A clarificação da origem analítica acima veio da direção root; não adiciona campo ou certificado de cliente.


### Delta de qualidade e Investigator — candidato T05/T06

A qualidade cobre o prefixo analítico e chegadas sem horário, não apenas a coorte. `bounds.occurred_from` é `run.inputs.anchor_replay.partition_origin` (nome real), inclusivo; `occurred_to=null`, `known_at=run.query.as_of` e `includes_undated=true` são obrigatórios. Comparações de instantes usam microssegundos; formas de 3/6 casas equivalentes são aceitas. O adapter usa origem configurada confiável, não mínimo de fatos remanescentes. Fato conhecido no corte mas com occurred_at futuro continua diagnosticável como `incompatible_clock`, sem ser descartado pelo período de coorte. Checkpoint preserva origem separada de before e precisa conservar a qualidade do prefixo completo, não somente da cauda.

O EvidenceRequest existente mantém seu shape. `analyticsEpisodeFactsRequestSchema` é request independente com run_id, episode_id, limit (1–100) e cursor. Resposta conserva run/episódio/fact_set_id/fact_digest/result_digest/catalog_version e pagina itens, com matched_total integral no grão **item**, não episódio/chegada. Um item pode ser associação ou observação; pagination não altera métricas. Arrays do EvidenceItem anterior são `minimal_witnesses`, sem alegação de completude de membership.

`association` representa vínculo exato de chegada/contexto/linhagem. Contexto ausente é missing; presente conserva revisão/estado de página e página resolvida somente quando demonstrada. Linhagem complete tem event/snapshot/source/extraction; partial conserva IDs conhecidos e nulls reais; unlinked indica ausência. Não criar IDs. Uma chegada pode ter várias associações; item_id é estável no factset, não prova ordem temporal.

`observation` vincula association_id/arrival/snapshot/context_revision/source_record/extraction_run, campo, formato da fonte, catalog_path, ordinal e versão. Ordinal identifica observação persistida por dimensão/snapshot, não ordem de navegação. Observações FP exigem snapshot/source/extraction demonstrados; lacunas continuam na associação. Campanha é branch específico arrival_context, com chegada e context_revision obrigatórios e snapshot/source/extraction nullable quando ausentes de verdade. Não atribuir falsa origem FP. Quando associação e observação estão na mesma página, IDs e ausências são comparados; associação em página diferente continua exigindo conferência no factset por T05/T06.

Catálogo `agrelli.journey.investigator-fields.v1`: cinco filterable já existentes (device.device, signal.bot, signal.vpn, identity.confidence.score, campaign.reference) e device.os deliberadamente evidence_only; filtro device.os continua rejeitado. Todos os demais campos são unsupported, motivo fixo `projection_not_implemented`. Capacidade de projeção e disponibilidade factual são eixos distintos; não se anunciam 226 campos filtráveis. UI/IA devem apresentar esse limite/motivo.

Device.os reutiliza grupo device/campo os/política os do catálogo e report FP360: paths v3/v4 do catálogo estrutural, label_key fixa device.os e valores fechados ios/android/windows/mac os x/macos/linux/chrome os. Não aceita rótulo livre externo. O módulo define schema e projeção admissível, não implementa leitura de storage. Catalog_path precisa corresponder a campo+formato; nenhum rawPointer/sourcePath arbitrário ou mensagem de erro passa ao DTO.

Availability original é preservada: available pode carregar false/0; null carrega null; absent/provider_error/empty_object/empty_array/invalid não carregam valores livres. Applicability permanece unknown independente. Há ainda available com `projection=withheld` e motivo fechado unknown_label/restricted_value/reference_version_unavailable, sem value/reference. Assim um OS/device/bot disponível na origem mas restrito pelo extrator não é reclassificado como invalid/absent. O adapter T05 usa cobertura/valor retidos para escolher a projeção; filtro de valor não corresponde a withheld, enquanto disponibilidade available continua correspondendo. Teste confronta a extração sintética FP360: rótulo desconhecido mantém available, coverage restricted e HMAC privado; o DTO transmite somente withheld, sem inventar versão de chave nem expor o HMAC.

Campanha available projetada exige HMAC, key_version histórica explícita e namespace organization_id/connection_id/domain=arrival_campaign, sempre client_declared. Esses IDs são proveniência a conferir contra run/tenant/conexão, nunca autoridade do cliente. Sem versão histórica, preservar available/withheld reference_version_unavailable; não usar chave atual. Não há value/string genérico ilimitado.

Schemas conferem formato, duplicidade de item_id e consistência local; não autenticam. Antes de emitir cada página, T05/T06 devem conferir todo ID/path/ordinal/conteúdo no conjunto factual imutável, pertencimento do episódio, tenant, catálogo retido correspondente ao run.versions.catalog e ambos digests. A versão do catálogo por si só não certifica dados. Estas verificações permanecem obrigatórias após revogação/expurgo.

Cursor é handle opaco persistido por hash, com os vínculos descritos acima. View distingue testemunhas de episódio e fatos do Investigator; selection_digest é da seleção canônica/episódio da view de fatos; ordering/last_key garantem continuação determinística. Resolver handle no servidor, reautorizar, comparar bindings e prazo a cada página. Não aceitar estado de cursor como certificado do cliente; não foi criado segredo, storage ou default de retenção.

Fixtures receberam apenas novos campos/expectativas mecânicos: preservados 1.000 episódios, 160 alcances, 840 sem alcance e 80 chegadas excluídas. Nenhuma alteração de query, policy/time, T02/source, T03/SQL ou outra UI. Esta fatia não declara Investigator integrado ou operacional.


#### Validação do delta de qualidade/Investigator

Comandos executados no CRM com login:false, sem env/banco/serviços:

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/contract.test.ts lib/agrelli/journey/analytics/policy.test.ts lib/agrelli/journey/analytics/time.test.ts lib/agrelli/journey/analytics/golden-fixture.test.ts lib/agrelli/journey/analytics/investigator-contract.test.ts app/app/journey/_components/analytics/JourneyAnalytics.test.tsx
pnpm exec eslint lib/agrelli/journey/analytics/contract.ts lib/agrelli/journey/analytics/contract.test.ts lib/agrelli/journey/analytics/investigator-contract.ts lib/agrelli/journey/analytics/investigator-contract.test.ts lib/agrelli/journey/analytics/golden-fixture.ts lib/agrelli/journey/analytics/golden-fixture.test.ts app/app/journey/_components/analytics/test-fixture.ts
pnpm exec node -e 'const ts=require("typescript"); const fs=["contract.ts","contract.test.ts","investigator-contract.ts","investigator-contract.test.ts","golden-fixture.ts","golden-fixture.test.ts"].map(f=>"lib/agrelli/journey/analytics/"+f).concat(["app/app/journey/_components/analytics/test-fixture.ts"]); const c=ts.readConfigFile("tsconfig.typecheck.json",ts.sys.readFile); const p=ts.parseJsonConfigFileContent(c.config,ts.sys,"."); const program=ts.createProgram(fs,{...p.options,noEmit:true,incremental:false}); const d=ts.getPreEmitDiagnostics(program); process.stdout.write(ts.formatDiagnosticsWithColorAndContext(d,{getCurrentDirectory:()=>process.cwd(),getCanonicalFileName:f=>f,getNewLine:()=>"\n"})); process.exit(d.length?1:0);'
```

Resultado final: **86 testes/6 arquivos, exit 0**; ESLint exit 0; TypeScript com sete raízes e opções do projeto exit 0. Links/whitespace e JSON de exemplo com quatro espaços conferidos. Na primeira execução intermediária, teste dourado de igualdade exata da qualidade falhou pela ausência dos novos campos esperados; expectativa foi atualizada mecanicamente, mantendo contagens. Aviso Vite/configLoader previamente existente permanece. Testes UI são unitários/jsdom, não prova de browser autenticado. Persistência, cursores e vínculo global ao factset continuam T05/T06.

#### Correção incremental do envelope Investigator

A resposta rejeita `observation.association_id` igual ao próprio item_id ou apontando para item presente cujo kind não seja association. O índice local inclui todos os itens para não confundir destino de tipo incorreto com associação em outra página. Destino ausente desta página continua permitido estruturalmente, sujeito à validação obrigatória no factset pelo adapter. Regressões cobrem os dois negativos e o caso legítimo ausente.

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/analytics/investigator-contract.test.ts
pnpm exec eslint lib/agrelli/journey/analytics/investigator-contract.ts lib/agrelli/journey/analytics/investigator-contract.test.ts
pnpm exec node -e 'const ts=require("typescript"); const fs=["investigator-contract.ts","investigator-contract.test.ts"].map(f=>"lib/agrelli/journey/analytics/"+f); const c=ts.readConfigFile("tsconfig.typecheck.json",ts.sys.readFile); const p=ts.parseJsonConfigFileContent(c.config,ts.sys,"."); const program=ts.createProgram(fs,{...p.options,noEmit:true,incremental:false}); const d=ts.getPreEmitDiagnostics(program); process.stdout.write(ts.formatDiagnosticsWithColorAndContext(d,{getCurrentDirectory:()=>process.cwd(),getCanonicalFileName:f=>f,getNewLine:()=>"\n"})); process.exit(d.length?1:0);'
```

Prova red/green: antes da correção, primeira regressão falhou (7 passaram/1 falhou, exit 1); após correção, **8 testes passaram, exit 0**. ESLint e TypeScript focados: exit 0. Execução com login:false, sem env/banco/serviços; somente schema, teste e este documento alterados nesta correção.
