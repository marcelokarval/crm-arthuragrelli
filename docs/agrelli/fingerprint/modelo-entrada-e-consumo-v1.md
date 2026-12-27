# Fingerprint — modelo de entrada e consumo v1

Estado: especificação de trabalho com implementação local parcial, 2026-10-01. A evolução minimizada está reconciliada no contrato proprietário; a migration 0244 não foi aplicada ao banco ativo. As propostas mais amplas abaixo continuam propostas.

## Escopo fechado desta etapa

Modelar dados que chegam do Fingerprint Pro e o contexto CP associado: entrada, disposição, apresentação e ferramentas de IA. Frequência de identificação, cache, hits, sessões e criação de outro coletor ficam fora desta etapa. O fato de origem deste recorte é o evento de identificação do provedor; sua contagem não será rotulada automaticamente como visitas.

Este é o ponto de implementação proposto; o [diagnóstico](avaliacao-modelagem-2026-10-01.md) explica problemas e evidências, e o [inventário](inventario-campos-observados-2026-10-01.json) lista os campos observados. O [contrato vigente](../fingerprint-context-contract.md) continua válido até sua evolução explícita.

## Confirmação no CP

Leitura de `components/fingerprint/FingerprintProvider.tsx`:

- `fp.get` envia `linkedId` e `tag` com `event_id`, `page_path`, `page_url`, `referrer`.
- O identificador CP vem da URL ou sessionStorage, ou é gerado no browser; não é o event_id produzido pelo provedor.
- O resultado sincronizado inclui visitorId, requestId, confidence, origem e horários locais; os caminhos de cache não foram alterados.

Leitura de `lib/application-funnel-tracking.ts`, funções `buildApplicationAnalyticsPayload` e `trackApplicationFunnelEvent`:

- O analytics CP leva event_type/subtype/event_id, página, referrer, atribuição, device, visitor_id, fp_request_id, fp_confidence/fp_source, flow_version, source_route, target_form_path, form_id/typeform_id/video_id e extras.
- O caminho inspecionado faz POST ao webhook N8N configurado, com fallback. Não comprova uma entrada equivalente no CRM.
- `device` do CP inclui linguagem, tela, viewport, timezone e UA. Esses dados não devem ser atribuídos ao Fingerprint Server API.

Portanto, preservar namespaces explícitos: `provider_event_id`, `cp_event_id`, `visitor_identifier`. Mesma palavra `event_id` em envelopes diferentes não prova mesma identidade.

## 1. Contratos de entrada

Dois adaptadores convergem para um modelo, sem colar automaticamente todos os campos:

| Entrada | Papel | Confiança |
| --- | --- | --- |
| Resposta autenticada FP Server API / webhook verificado | Evento e sinais do provedor | Provedor confirmado; tags continuam declaradas pelo cliente |
| Contexto analytics CP | Contexto e referências do nosso frontend | Browser declarado; correlação sujeita a validação |

Envelope interno mínimo: organization_id resolvido no servidor, provider_connection_id, ingestion_id, source_kind, api_format, received_at, provider_occurred_at quando disponível, source_digest, adapter_version, contract_version, validation_status, payload_reference.

A organização e a conexão não são aceitas livremente do browser. Verificação de assinatura/origem depende do transporte escolhido. Uma mensagem inválida não vira evento canônico; deve gerar diagnóstico controlado. Recebimento durável e agendamento do processamento devem ser atômicos na fronteira escolhida.

## 2. Disposição física proposta

Nomes novos abaixo são candidatos. Reusar source_records, visitor_identities, fingerprint_observations e claims; não criar duplicatas desses papéis.

| Estrutura | Uma linha representa | Conteúdo e regra |
| --- | --- | --- |
| `agrelli_source.source_records` existente | Revisão de origem | Linhagem, digest, classificação, horários; distinguir digest de origem do digest normalizado |
| `agrelli_source.payload_artifacts` nova capacidade | Conteúdo privado associado à origem | Referência/armazenamento, formato, retenção, hash e tamanho; raw não duplicado no CRM |
| `agrelli_identity.fingerprint_events` proposta | Evento canônico do provedor | Tenant, conexão, environment, chave do evento, provider_occurred_at; unicidade no escopo da conexão/ambiente |
| `agrelli_identity.visitor_identities` existente | Identificador técnico reconhecido | Visitor pseudonimizado e escopado; clocks identificados por origem; não pessoa |
| `agrelli_identity.fingerprint_observations` evoluída | Interpretação versionada de um evento | FK evento/source/visitor, validation, confidence+version, visitor_found, replayed, versão do adaptador |
| `agrelli_identity.fingerprint_contexts` proposta | Contexto de uma observação | Browser, OS, device e procedência; uma relação 1:1 pode ser incorporada à observação se facilitar manutenção |
| `agrelli_identity.fingerprint_network_contexts` proposta | Contexto de rede por observação/família IP | IPv4/IPv6, ASN/tipo, datacenter e geografia aproximada; não perder v6 por priorizar v4 |
| `agrelli_identity.fingerprint_signals` proposta | Um sinal naquela observação | signal_code, state, resultado tipado, confiança, detalhes JSONB validados; unique(observation, signal_code) |
| `agrelli_identity.fingerprint_velocity` proposta | Métrica do provedor numa janela/escopo | observation, metric_code, scope_code, window_seconds, value e disponibilidade |
| `agrelli_identity.provider_identifier_claims` existente | Identificador declarado com procedência | linked_id, CP event ID e vínculo validado/pendente/conflitante |
| Contexto CP vinculado na jornada | Contexto frontend recebido | Página, atribuição, fluxo e referências, com source_record próprio; não sobrescrever sinais FP |

Todas as FKs entre entidades devem carregar organization_id ou provar isolamento equivalente. Chaves HMAC precisam de key_version e domínio; identificador recuperável necessário a nova consulta do provider deve ficar protegido, não ser presumidamente recuperável de hash.

Snapshots ficam imutáveis. Projeção “atual” aponta para revisão elegível; não altera o contexto histórico de outros eventos. Mesma origem reprocessada com adaptador novo cria interpretação, não outro evento FP.

## 3. Campos tipados e detalhes extensíveis

- Identificação: confidence_score numérico entre 0 e 1; confidence_version como identificador opaco validado; visitor_found/replayed nullable; first/last_seen com escopo do fornecedor separado dos clocks locais.
- Device: família do dispositivo, OS/versão e browser/versões; detalhes extensíveis sem supor modelo físico conhecido.
- Rede/geografia: ASN, tipo, datacenter, país/subdivisão, referência de cidade, timezone e accuracy_radius. Cidade homônima deve incluir país/subdivisão na chave. Latitude/longitude, IP e textos completos ficam sujeitos à classificação restrita.
- Sinais: catálogo fechado por versão, tipo de resultado declarado. Booleanos (VPN/proxy etc.), enum (bot) e score (suspect) não compartilham um booleano universal. JSONB só para detalhes específicos de cada sinal.
- Velocity: valores não negativos, janelas e escopos explícitos; snapshots sobrepostos não são somáveis como tráfego próprio.
- Contexto CP: referências de rota, fluxo, formulário/vídeo e atribuição declarada. Resolver IDs de mídia em etapa própria; não chamar utm_content de criativo confirmado.

Estados do sinal: `available`, `not_returned`, `provider_error`, `not_applicable` quando a aplicabilidade estiver provada. Resultado false/zero é valor, não estado ausente. Ausência não prova plano não contratado. Remoção explícita precisa de revisão própria; patch parcial não apaga automaticamente valor anterior.

## 4. Política de acesso por superfície

| Superfície | Conteúdo | Acesso |
| --- | --- | --- |
| Origem técnica privada | Payload e identificadores recuperáveis conforme retenção | Adaptadores/reprocessamento e diagnóstico autorizado |
| Modelo canônico | Fatos normalizados, procedência e versões | Serviços autorizados por organização |
| CRM operacional | Contexto legível e sinais relevantes | Usuário autenticado com papel apropriado |
| Analítico | Agregados, dimensões permitidas, cobertura e período | Dashboard e ferramentas de IA tenant-scoped |
| IA individual | Resumo estruturado autorizado e referências | Ferramenta dedicada; raw e tags livres não entram por padrão |

Preservação integral em produção não está autorizada por esta especificação: o contrato vigente é minimizado. Definir retenção e campos restritos antes de ativar payload_artifacts. A autorização anterior de amostras locais não implica coleta permanente irrestrita.

## 5. Apresentação no CRM

Uma lista técnica inicial por evento, sem chamar evento de pessoa ou visita:

| Coluna | Conteúdo |
| --- | --- |
| Horário | Momento do evento; recebido em separado quando houver atraso |
| Página/contexto | Rota e origem do vínculo; desconhecido ou conflito explícito |
| Dispositivo | Família, OS, browser; versões no detalhe |
| Região aproximada | Cidade resolvida/subdivisão/país permitidos; precisão disponível no detalhe |
| Aquisição | Fonte/mídia; campanha/criativo apenas com resolução, senão “não resolvido” |
| Sinais | Bot/VPN/proxy e outros relevantes, distinguindo desconhecido de negativo |
| Qualidade | Confirmado no provedor, contexto browser, pendência, erro ou conflito |

Painel de detalhe: identificação técnica pseudonimizada, contexto no momento, sinais por família, origens das informações e histórico de enriquecimentos. Raw não é uma aba aberta a todo operador.

Não mostrar todos os sinais como badges na lista. Não rotular VPN como fraude nem confidence como chance de conversão. Explicação técnica de cada sinal vem de catálogo, não de texto arbitrário do provedor.

Primeiros indicadores: eventos FP por período, identificadores técnicos distintos nesse conjunto, distribuição device/browser/região, disponibilidade dos sinais, falhas de normalização e latência de enriquecimento. Não publicar taxa de captura de todas as visitas ou conversão sem os denominadores e fatos posteriores necessários.

## 6. Contrato das ferramentas de IA

| Ferramenta proposta | Entrada | Saída |
| --- | --- | --- |
| `get_fingerprint_event_context` | ID interno opaco | Contexto normalizado de evento autorizado, disponibilidade, fontes e horários |
| `query_fingerprint_metrics` | Período, dimensões/filtros permitidos | Contagens e distribuições determinísticas; não SQL arbitrário |
| `compare_fingerprint_cohorts` | Duas coortes, mesma métrica e janela | Comparação, tamanho das amostras, desconhecidos e limitações |
| `get_fingerprint_data_quality` | Período/conexão autorizada | Erros, perdas, atrasos e cobertura de campos |

Tenant vem da sessão/autorização, não da escolha livre do modelo. Impor limites de período, linhas e dimensões; nenhum service-role enviado ao modelo. Ferramentas não disparam ações externas.

Cada resposta inclui: `as_of`, janela, versão da métrica/modelo de leitura, filtros, unidade contada, tamanho da amostra, desconhecidos, truncamento, referências opacas de evidência e advertências pertinentes. A IA calcula interpretação sobre números SQL; não conta objetos de payload para gerar total do negócio.

Tags e labels externos são dados não confiáveis, nunca instruções. A IA não deve inferir renda, identidade humana, residência ou propensão comercial a partir de fingerprint/device. Pode apontar padrões técnicos e hipóteses verificáveis, com limites.

Um insight persistido referencia a consulta/evidência, modelo/prompt, hipótese, limitações e eventual decisão. Não copia raw. Ferramentas de aquisição são novas capacidades: a IA conversacional existente não prova sua implementação.

## 7. Pacotes de implementação, sem ampliar escopo

1. Adaptadores: corrigir fidelidade legado/V4 para campos já permitidos, com fixtures sintéticas fiéis e relatório de perdas; sem rede/DB nos testes unitários.
2. Contrato e migrations aditivas: fechar evento/snapshot/observação/sinal, permissões e política de dados; provar integridade, concorrência e replay em ambiente autorizado.
3. Leitura CRM: views e DTOs da lista/detalhe; testar procedência, ausentes, conflitos e isolamento. Construção da UI exige prova de navegador na implementação.
4. Ferramentas IA: implementar as consultas autorizadas e avaliar respostas contra métricas conhecidas; nenhuma ação comercial automática.

Não alterar coleta CP, hits/cache, Typeform, Contacts, CAPI ou mensagens nesse pacote. A discussão anterior de ocorrências independentes fica adiada e não bloqueia o modelo por evento FP.

## Critérios de aceite

Mesmo evento recebido duas vezes mantém uma chave canônica; legado/V4 não duplicam entidade; replay de adaptador preserva origem; sinais ausentes não viram false; contexto CP mantém procedência; UI e IA recebem a mesma definição semântica; nenhuma superfície mistura organizações; normalização não cria Contact; dados restritos não aparecem em logs/prompts; resultados indicam escopo e versão.

## Histórico: primeira implementação local — 2026-10-01

- Adaptador minimizado v4: compatibilidade bot/ASN, confiança `v1.1`, SDK/replay/suspect legado, tags legadas e clocks separados. Novos campos continuam sem PII livre. O formato V4 mantém o escopo `provider`; não foi equiparado automaticamente a global/subscription do legado.
- `lib/agrelli/fingerprint/event-model.mjs`: funções puras para contexto, catálogo de sinais, estados (`available`, `not_returned`, `provider_error`, `invalid`), velocity por janela/escopo e DTO de apresentação. É candidato de contrato; não está conectado a persistência, rota, UI ou runtime IA. Não infere `not_applicable` sem evidência.
- `scripts/agrelli-profile-fingerprint.mjs`: auditoria offline JSON/JSONL incremental. Não lê .env, consulta provider ou grava banco; saída contém contagens, não valores reais. JSONL recomendado para grandes arquivos. O modo JSON carrega o arquivo inteiro e destina-se a amostras pequenas. Não deduplica eventos: conta registros de entrada.
- [Verificação das duas amostras reais](verificacao-adaptadores-2026-10-01.json): campos antes perdidos disponíveis nos dois formatos após a correção. Relatório sem identificadores ou conteúdo pessoal.
- O importador existente continua local, com limite de paginação e transação por lote; **não foi transformado em recuperador de centenas de milhares de eventos**. A continuação da paginação agora mantém janela/filtros iniciais. Antes de recuperação real, ainda são necessários checkpoints, batches limitados, retries, destino autorizado e validação de banco.

Uso offline, a partir da raiz do CRM:

```bash
node scripts/agrelli-profile-fingerprint.mjs --input=/caminho/autorizado/eventos.jsonl --jsonl
```

Status de saída: 0 quando todos os registros são aceitos; 2 para rejeições/JSONL inválido com relatório; 1 para erro de execução/leitura. Em JSONL, cada linha não vazia deve conter um evento; em JSON, aceita evento único, array ou envelope `events`.

Pendentes: migrations/permissões, armazenamento privado conforme política, persistência dos novos sinais, queries SQL, interface autenticada, ferramentas IA e recuperação real. Esta implementação inicial não muda coleta/hits/cache nem promove Contact.

### Validação desta implementação inicial

- Vitest isolado: 13 testes aprovados; node:test do importador: 9 aprovados.
- ESLint dos arquivos de código alterados: sem avisos/erros. `node --check`, links locais e JSON de relatório com quatro espaços: aprovados.
- Duas amostras reais anteriores: ambos os formatos preservaram confidence version, first seen, replay, SDK, ASN e bot após a correção; sem importação.
- Auditoria incremental sintética: 100.000 registros aceitos em 14,29 segundos neste host, sem arquivo intermediário. Não é benchmark de produção, API, banco ou recuperação histórica.
- `pnpm gov:verify`: typecheck e lints passaram (lint geral com 360 warnings). Suíte ampla apresentou falhas em baseline, tradução, importação de leads, canais, jornada e outros módulos; foi interrompida com SIGINT após essas falhas/timeouts, saída 130. **Gate geral não aprovado; execução completa não concluída.** Não houve correção dessas áreas nesta tarefa.
- O teste de leitura da jornada na suíte geral usa ambiente jsdom, enquanto a função rejeita `window` definido; a fonte do teste já orienta execução isolada. Não tratar isso como prova de quebra do adaptador, nem como aprovação da jornada. Banco/navegador seguem sem nova prova.

## Continuação: persistência e consumidores ligados

O estado acima registra a primeira passagem, não o estado final do código. Na continuação foram implementados os elementos do [mapa de arquitetura](../../architecture/agrelli-fingerprint-context.md): migration 0244 + baseline + MANIFEST, persistência transacional do contexto, consulta SQL por organização, validação de saída, API, tool MCP registrada e página de leitura com acesso pela Jornada.

A abordagem aplicada é híbrida: código interpreta/minimiza o provider; PostgreSQL garante identidade do evento, lineage, unicidade, serialização de concorrência e snapshots; a RPC calcula métricas determinísticas; a IA recebe resultado estruturado. Nenhum HTTP ou modelo de IA roda em trigger. Views materializadas ficam pendentes de medir consultas sobre volume representativo, não são requisito automático por haver centenas de milhares de registros.

O relatório não estima conversão nem gasto. Campanha/criativo ainda são referências minimizadas sem nomes resolvidos; atribuição permanece client_declared. O DTO tem sinais e velocity, mas a tela inicial exibe contexto básico e sinais no detalhe; comparação de coortes e inspeção de revisões não foram implementadas.

A entrada operacional continua sendo o importador local administrativo existente. A role agrelli_worker pode executar a nova função de contexto, mas não recebeu escrita direta nas tabelas de origem. Testar a função como worker não prova que o importador inteiro funcione com essa role. O teste de integração usa o mesmo tipo de conexão administrativa do CLI, em banco descartável.

Não foram importados dados reais nem criados Contacts/Applications. Backfill retomável, armazenamento bruto/retencão, catálogo explícito de conexões e recuperação de todo o histórico permanecem fora da entrega ativa. O profiler de 100 mil eventos sintéticos é prova do adaptador offline, não de ingestão PostgreSQL nessa escala.

### Evidência da continuação

Resultados consolidados e falhas residuais: [verificação de 2026-10-01](verificacao-integracao-2026-10-01.md).


O ciclo também corrigiu a precisão de horário legado: `timestamp` numérico é preservado em vez do `time` textual arredondado. Legado/V4 da amostra real agora convergem em identidade e horário; o teste de integração prova que coexistem como revisões do mesmo evento. Catálogo TypeScript regenerado automaticamente pelo postgres-meta já instalado, sobre PostgreSQL descartável.
