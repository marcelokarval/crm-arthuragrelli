# Fingerprint e chegada — proposta de modelagem 360

**Estado: recomendação autorizada para implementação local em 02/10/2026; implementação e validação em andamento. Não é migration aplicada no banco ativo nem contrato de produção aprovado.** Owner: CRM para persistência e leitura; CP/tracking continuam produtores independentes. Este documento detalha a evolução do [modelo anterior](modelo-entrada-e-consumo-v1.md), sem substituí-lo silenciosamente.

## 1. Decisão central

Registrar a chegada/contexto observado independentemente de identidade humana, primeira visita, inscrição ou estado comercial. Preservar o evento do provedor como fato próprio. Identificação posterior acrescenta vínculos; não reescreve o que foi observado anteriormente. A visão 360 é uma composição temporal de fatos e relações com evidência, não uma linha de usuário progressivamente sobrescrita.

FPJS continua sendo a primeira fonte desta trilha. **Não se está propondo um coletor anterior ao FPJS.** `arrivals` é uma entidade de persistência para o contexto de chegada que a entrada consegue demonstrar. Se só recebemos um evento FPJS sem evidência suficiente de chegada, registramos o evento e a lacuna. Não inventamos pageview, sessão, saída, duração, clique nem nova pessoa. Desenho da frequência de hits e mudança no coletor ficam para outra etapa.

“Independente do status” significa que todas as chegadas observadas permanecem consultáveis, inclusive de alguém já inscrito ou cliente. Um dispositivo pode ser compartilhado; uma pessoa pode usar vários dispositivos. Sem vínculo humano confirmado, a visão é 360 do **identificador técnico**, explicitamente assim rotulada.

### Evidência usada

- Payloads integrais locais: 11 representações v3 + duas v4, correspondentes a **11 eventos distintos**, em quatro arquivos. Não são 13 visitas independentes.
- **226 caminhos terminais distintos por formato: 125 v3 + 101 v4**. Arrays são representados por `[]`; objetos vazios também contam como caminhos observados. Não é contagem de 226 atributos semânticos diferentes.
- [Catálogo campo a campo](catalogo-campos-360-2026-10-02.json): tipos encontrados, frequência nas representações, destino proposto e hash dos arquivos de origem. Não contém os valores pessoais.
- Migrations 0241/0244, importador e `lib/agrelli/fingerprint/event-model.mjs` do checkout atual. Existência de código não comprova deployment.
- Corpus Baserow recuperado: 225.745 linhas. Informa armadilhas de correlação e duplicação; **não é usado para inventar campos nativos FPJS**.
- O gap histórico aceito pelo usuário permanece registrado. As 13 representações não esgotam plataformas, planos, erros nem evoluções futuras do schema FPJS.

## 2. O que significa “100% extraído”

São quatro compromissos verificáveis, não uma promessa de dados que o provedor não forneceu:

1. **Captura integral:** conservar o corpo recebido em armazenamento privado, além da representação JSON consultável. SHA do corpo original e SHA semântico são coisas diferentes. Nas amostras já recuperadas temos JSON reserializado, não os bytes HTTP originais: declarar `body_fidelity=semantic_json`.
2. **Cobertura estrutural:** cada caminho recebido deve ter destino e disposição explícitos: tipado, detalhe registrado, restrito ou desconhecido pendente. Novo campo nunca desaparece porque não está no DTO.
3. **Cobertura semântica:** extrair campos conhecidos com tipos, unidades, escopo, origem e disponibilidade. Ter o JSON bruto salvo não prova que o filtro daquele campo está implementado.
4. **Exposição controlada:** não significa entregar todo o raw para telas ou IA. Preservação completa, filtro autorizado e exibição são capacidades distintas.

Gate proposto: `observed_paths = projected_paths + restricted_only_paths + pending_paths`. Cada caminho deve ocupar exatamente uma disposição principal; preservar raw é obrigatório para todas. `pending_paths > 0` impede afirmar cobertura semântica completa, mas não invalida a captura integral nem apaga os campos conhecidos. O catálogo desta entrega tem 226/226 destinos **propostos**, não 226 extratores implementados/testados.

`false`, `0`, string vazia, null, campo ausente, objeto vazio, produto com erro e produto não aplicável são diferentes. No legado, flags de produtos móveis podem aparecer false em uma resposta web; manter valor observado e aplicabilidade desconhecida, sem concluir que uma análise móvel foi executada. V4 pode omitir campos não aplicáveis. Os escopos `global`, `subscription` e `provider` dos relógios first/last-seen não são intercambiáveis.

## 3. DAG de processamento — primeira trilha

Tipo: DAG de derivação. Fonte: payloads reais + contratos atuais; desenho abaixo é alvo proposto. A trajetória humana pode voltar à mesma página; apenas o grafo de dependências de processamento é acíclico.

```text
 [FPJS real: resposta / webhook autenticado]       [contexto CP recebido]
                    |                                      |
                    +------------------+-------------------+
                                       v
                [A. Corpo privado + recibo duravel]
                         | recebido != processado
                         v
                [B. source_record + extraction_run]
                         |
             +-----------+---------------------+
             |                                 |
             v                                 v
 [C1. Evento FP + identidade tecnica]  [C2. Claims de pagina/atribuicao]
             |                                 |
      +------+------+                          |
      v      v      v                          |
    device rede  sinais/velocity               |
      +------+------+--------------------------+
                    v
 [D. Chegada demonstrada + evidencias + contexto versionado]
                    |
          +---------+-----------------+
          v                           v
 [E1. Timeline tecnica]       [E2. Views/filtros de fatos]
          |                           |
          |                   +-------+-------+
          |                   v               v
          |             [MVs pequenas] [consulta detalhada]
          |                   +-------+-------+
          |                           v
          |                   [CRM / IA com cobertura]
          |
          +-- futuras fontes humanas/comerciais confirmadas
                    |
                    v
       [F. Vinculos temporais + estados por dominio]
                    |
                    v
          [Visao 360 da pessoa, quando resolvida]

 B -- falha --> tentativa registrada / pendencia de schema
                  -- nova tentativa versionada --> nova derivacao B
                  (nao altera a evidencia original)
```

[A] O browser não escreve em tabelas nem recebe segredo FPJS. [D] Não exige Contact. [F] Não é um prerequisite para E1/E2, e não ativa importação de Typeform nem promoção nesta etapa. Tentativas são nós novos: a dependência de uma execução continua acíclica.

## 4. UML/ERD — núcleo e cardinalidades

Notação: `1`, `0..1`, `0..*`; PK = chave primária; FK = referência; UQ = unicidade. Todos os relacionamentos de dados tenant carregam `organization_id`. Setas apontam do registro pai para os dependentes, não implicam ordem de chegada.

```text
+--------------------------+ 1       0..* +----------------------------+
| provider_connections     |------------->| source_records             |
| PK id                    |              | PK id; FK connection_id    |
| FK organization_id       |              | FK payload_artifact_id     |
| provider/workspace/region|              | external_key + revision    |
+--------------------------+              +-------------+--------------+
                                                       | 1
+--------------------------+ 1       0..*                | 0..*
| payload_artifacts        |-------------> source_records v
| PK id; body/hash/format  |              +----------------------------+
| acesso restrito          |              | extraction_runs            |
+--------------------------+              | PK id; FK source_record_id |
        | 1                              | adapter/schema/status      |
        | 0..*                           +-------------+--------------+
+--------------------------+                            | 1
| ingestion_receipts       |                            | 0..1 FP snapshot
| PK id; artifact + origem |                            v
| delivery_id / received_at|              +----------------------------+
+--------------------------+              | fingerprint_context_       |
                                         | snapshots                  |
+--------------------------+ 1       0..* | PK id; FK event_id/run_id  |
| fingerprint_events       |------------->| revision/quality/coverage  |
| PK id; connection/event  |              +-------------+--------------+
| FK visitor_identity_id ? |                            | 1
| occurred_at              |          +---------+-------+--------+-----------+
+------------+-------------+          |         |                |           |
             ^                       v         v                v           v
             | 0..*              device    network          signals     velocity
             |                  [0..*]     [0..*]           [0..*]      [0..*]
             | 0..1                            | 1
+--------------------------+                  v 0..*
| visitor_identities       |             geolocations
| PK id; connection/visitor|             + subdivisions[]
| identidade tecnica       |
+------------+-------------+           provider_seen [0..* por snapshot]
             |                         context_claims [0..* por origem]
             | 1
             v 0..*
+--------------------------+      +----------------------------+
| visitor_person_links     |----->| public.contacts [EXISTENTE]|
| PK id; FK visitor/contact| 0..* | PK id; pessoa quando       |
| status + valid_from/to   |      | identificada               |
| evidence + decided_at    |      +----------------------------+
+--------------------------+
```

O vínculo visitante→evento pode estar ausente em uma resposta de produto sem identificação. Isso exige evolução da restrição atual que torna visitor_reference obrigatório; uma chegada desconhecida não deve ganhar identificador fictício. Eventos de identidade ausente ainda são fatos do provider quando autenticados.

```text
+--------------------------+      +-----------------------------+
| arrivals                 | 1    | arrival_evidence            |
| PK id                    |----->| FK arrival_id               |
| connection/occurrence UQ | 0..* | FK fingerprint_observation? |
| occurred_at? / clock     |      | FK source_record_id         |
| visitor_identity_id ?    |      | relation_kind + confidence  |
| basis / confidence       |      +-------------+---------------+
+-----+---------------+----+                    |
      | 1             | 1                     | 0..* -> 0..1 FP event
      v 0..*          v 0..*                  |
+----------------+ +-------------------------+ |
| journey.events | | arrival_context_        | | Mesmo FP request pode
| tipo + horario | | revisions               | | contextualizar varias
| arrival_id ?   | | pagina + origem + clock | | chegadas demonstradas.
+----------------+ +-------------+-----------+ | Nao contar request como
                                 | 1          | chegada por conveniencia.
                                 v 0..*       |
                    +-------------------------+
                    | attribution_observations|
                    | UTM bruta/ref + resolucao|
                    | regra + evidencia        |
                    +-------------------------+
```

`arrival_evidence` representa a ligação N:M entre chegadas e evidências FP, não uma FK única que força todo o histórico de uma página a caber num request. Um reenvio idêntico do mesmo occurrence não cria nova chegada. Quando o histórico só tem request e várias URLs, registrar claims não resolvidos; não inventar quantas chegadas houve.

## 5. Convenções de todas as tabelas

- PK `id uuid`; tabelas tenant têm `organization_id uuid NOT NULL`, `UNIQUE(organization_id,id)` e FKs compostas com org. Catálogos globais, sem dados pessoais, têm chaves versionadas explícitas.
- Datas `timestamptz` em UTC; timezone escolhido na consulta. Intervalos `[inicio,fim)`. `occurred_at` pode ser desconhecido em origem histórica; `received_at` nunca o substitui silenciosamente.
- IDs do provider são opacos e case-sensitive, namespaceados por conexão/workspace/environment. HMAC para comparação e referência cifrada quando recuperação do ID original for necessária; registrar versão da chave e plano de rotação.
- Conteúdo factual/revisões append-only, salvo eliminação governada e retenção. Ponteiros de projeção/estado operacional podem mudar com controle de versão.
- Política de minimização vigente permanece ativa. Este desenho **propõe** ampliar preservação restrita e dimensões autorizadas; não executa escrita de raw, IP, coordenadas ou identificação humana em produção.
- Nenhuma tabela deve usar `is_lead`/`is_customer` como condição para existir uma chegada. Qualidade do dado e status comercial são eixos diferentes.

## 6. Tabelas, uma por uma

Cada item informa grão, campos principais, relação e regra. Nomes novos são candidatos; a implementação deve reutilizar os papéis existentes indicados, não instalar todos os objetos em uma única entrega.

### T01 — `integration.provider_connections` — nova

**Uma conexão de origem por workspace/ambiente do provedor.** Campos: `provider text`, `workspace_reference text`, `environment_reference text`, `region text`, `credential_ref text`, `schema_family text`, `enabled bool`. UQ `(org,provider,workspace_reference,environment_reference,region)`. `credential_ref` aponta para secret manager; nunca contém o segredo. Browser não escolhe a organização. Uma conexão tem muitas origens e muitos identificadores técnicos. Trocar a chave API não cria uma nova identidade se o workspace continua o mesmo.

### T02 — `agrelli_source.source_records` — existente, evoluir

**Uma revisão de um registro da origem.** Manter namespace, external_id_hmac, source_revision, received_at, occurred_at, clock_quality; acrescentar `connection_id`, `payload_artifact_id`, `payload_pointer`, `source_schema_version`, `body_content_digest`, `validation_status`. UQ de origem+chave+revisão já existe; acrescentar idempotência de conteúdo dentro desse escopo. Array de busca FP pode gerar várias origens apontando para o mesmo artefato e pointers distintos. `content_sha256` não deve continuar sendo chamado digest bruto se calculado do DTO minimizado: preservar a semântica antiga e adicionar a nova coluna explicitamente.

### T03 — `agrelli_source.payload_artifacts` — nova, privada

**Um corpo recebido preservado.** `storage_uri`, `media_type`, `api_format`, `wire_sha256?`, `semantic_sha256`, `byte_length`, `body_fidelity`, `encryption_key_ref`, `captured_at`, `retention_class`, `expires_at?`, `erased_at?`. UQ `(org,semantic_sha256,api_format,body_fidelity)` se optar por deduplicação semântica; não usar essa chave para substituir a prova de bytes distintos. Para preservar cada corpo byte a byte, chave de artefato por wire hash/fidelidade e referência semântica separada. No recebimento HTTP novo, guardar bytes originais no storage privado e JSON parseado para extração; amostras existentes têm fidelidade semântica. Não copiar Authorization/cookies/segredos do transporte. Um artefato pode sustentar várias origens/recibos.

### T04 — `agrelli_source.ingestion_receipts` — nova

**Uma entrega/tentativa de recebimento**, inclusive replay. `connection_id`, `payload_artifact_id`, `delivery_id?`, `transport`, `authentication_state`, `received_at`, `http_result`, `source_record_id?`, `duplicate_of_receipt_id?`. Uma redelivery cria recibo, não outro evento. Source FK pode estar vazio se parsing falhar. Não reutilizar cegamente `integration.receipts`, cujo contrato atual é de outra integração. Idempotência do processamento por delivery confiável; múltiplas tentativas conservadas com attempt ordinal.

### T05 — `agrelli_source.extraction_runs` — nova

**Uma tentativa versionada de derivar uma origem.** `source_record_id`, `adapter_version`, `catalog_version`, `projection_version`, `attempt`, `status`, `lease_until`, `started_at`, `finished_at`, `observed_paths_count`, `mapped_paths_count`, `restricted_paths_count`, `pending_paths_json`, `error_code`, `output_digest`. UQ `(org,source_record_id,adapter_version,projection_version,attempt)`. Só uma execução publicada por chave de derivação; retries podem existir sem publicar duas saídas. Registra drift sem dados pessoais no erro. Estado `completed_with_gaps` não é `fully_mapped`.

### T06 — `agrelli_source.field_catalog` — nova, catálogo global

**Um caminho de schema por versão/formato.** PK composta `(provider,api_format,catalog_version,json_path)`. `expected_types jsonb`, `semantic_key`, `unit`, `destination_table`, `destination_field`, `mapping_kind`, `privacy_class`, `filterable`, `allowed_operators`, `enum_reference?`, `applicability_rule?`. Não contém valores de usuários. É o contrato executável de cobertura e o vocabulário dos filtros/IA; os 226 caminhos desta entrega são a primeira evidência, não catálogo exaustivo do fornecedor.

### T07 — `agrelli_identity.visitor_identities` — existente, evoluir

**Um visitorId opaco dentro de uma conexão de identidade.** Manter ID técnico; acrescentar `connection_id`, `identifier_key_version`, `restricted_identifier_ref?`, `observed_first_at`, `observed_last_at`, `coverage_started_at`. UQ `(org,connection_id,visitor_id_hmac)` com estratégia de rotação do HMAC que não duplique a identidade. First/last observados na nossa base diferem de first/last do provedor. País, dispositivo, campanha e estágio comercial não são atributos fixos deste registro; variam nos eventos.

### T08 — `agrelli_identity.fingerprint_events` — existente (0244), evoluir

**Um evento/request do provedor confirmado**, não uma pessoa, sessão ou chegada. Campos: `connection_id`, `event_reference`, `visitor_identity_id?`, `occurred_at`, `source_channel`, `effective_snapshot_id?`, `projection_version`, `identity_resolution_state`. UQ `(org,connection_id,event_reference)`. A FK para identidade substitui dependência exclusiva de visitor_reference escalar, conservando referência recebida na evidência. Conflito entre visitantes para o mesmo evento não sobrescreve FK: torna resolução pendente e preserva snapshots. FK de effective snapshot deve garantir org e mesmo evento. Claims legados não confirmados ficam nas observações, não ganham este selo.

### T09 — `agrelli_identity.fingerprint_context_snapshots` — existente (0244), evoluir

**Uma interpretação imutável de um evento a partir de uma origem e versão de extrator.** `event_id`, `source_record_id`, `extraction_run_id`, `api_format`, `provider_environment`, `confidence_score`, `confidence_version`, `visitor_found`, `replayed`, `sdk_platform`, `sdk_version`, `source`, `coverage_json`, `normalized_digest`, `provider_updated_at?`, `received_at`. UQ `(org,event_id,extraction_run_id)` para uma saída FP por run; content digest permite reconhecer equivalência sem perder a proveniência de dois runs.

Não escolher cegamente a resposta recebida por último: v3 e v4 do mesmo evento podem diferir por formato/aplicabilidade, não por atualização. Publicação escolhe snapshot elegível por regra versionada, preserva conflitos e registra alternativas. `context jsonb` atual pode sobreviver como DTO de compatibilidade, derivado das tabelas abaixo; não será o único lugar onde os fatos existem. A política A→B→A atual requer evolução: reprocessamento/equivalência semântica não deve ser confundido com regressão de atualização do provedor.

### T10 — `agrelli_identity.provider_seen_observations` — nova

**Um relógio first/last para um escopo do fornecedor em um snapshot.** `snapshot_id`, `scope` (`global`, `subscription`, `provider`), `boundary` (`first`, `last`), `value_at?`, `availability`, `raw_pointer`. UQ `(org,snapshot_id,scope,boundary)`. Mantém null explícito; não usa global como fallback de subscription. Permite filtros “primeiro identificado pelo provider” distintos de “primeiro observado por nós”.

### T11 — `agrelli_identity.device_observations` — nova

**Uma descrição de device/browser por namespace de origem no snapshot.** `snapshot_id`, `source_path`, `device_family`, `device_label_ref?`, `os_name`, `os_version_raw_ref?`, `os_version_normalized?`, `browser_name`, `browser_major`, `browser_full`, `user_agent_ref?`, `availability`, `normalization_version`. UQ `(org,snapshot_id,source_path)`. V4 tem device/OS no topo e em browser_details: preservar ambas as afirmações, comparar e publicar uma descrição resolvida ou conflito. Não confundir rótulo Android/iPhone com um aparelho físico único. Versão desconhecida não vira zero.

### T12 — `agrelli_identity.network_observations` — nova

**Uma rede/endereço observado por caminho e família em um snapshot.** `snapshot_id`, `source_path`, `address_family`, `address_hmac`, `restricted_address_ref?`, `asn bigint?`, `asn_name_ref?`, `asn_type`, `asn_network_ref?`, `datacenter_result bool?`, `datacenter_name_ref?`, `availability`. UQ `(org,snapshot_id,source_path,address_family)`. Conservar top-level IP e ip_info.v4/v6 como observações distintas quando necessário; comparar duplicações. Não descartar IPv6 por existir IPv4. ASN desconhecido difere de 0. IP igual não resolve pessoa.

### T13 — `agrelli_identity.network_geolocations` — nova

**Uma geolocalização estimada ligada à observação de rede.** `network_observation_id`, `source_path`, `country_code`, `country_name_ref?`, `continent_code`, `continent_name_ref?`, `subdivisions_json` ordenado, `city_ref?`, `timezone`, `accuracy_radius`, `accuracy_unit`, `latitude_ref?`, `longitude_ref?`, `postal_code_ref?`, `geo_dictionary_version?`, `availability`. UQ `(org,network_observation_id,source_path)`. Para filtros de subdivisões usar caminho registrado/EXISTS dentro do array, sem cruzar código de um elemento com nome de outro. Cidade normalizada usa país+subdivisão+cidade, não só o nome. Precisão é do IP, não residência nem GPS verificado.

Cidade/ASN legíveis e precisão geográfica são evolução de política do contrato minimizado; proposta de UI não ativa exposição de IP, CEP ou coordenadas. Dicionário confiável pode resolver city_ref para exibição sem liberar o payload.

### T14 — `agrelli_identity.signal_definitions` — nova, catálogo global

**Uma definição de sinal por versão.** PK `(signal_code,definition_version)`, `value_type`, `unit?`, `enum_values?`, `score_min?`, `score_max?`, `applicability`, `detail_paths`, `supported_operators`. Inclui as famílias efetivamente vistas: bot, root apps, emulator, IP blocklist e seus componentes, Tor, VPN, proxy, incognito, tampering, cloned app, factory reset, jailbroken, Frida, privacy settings, VM, high activity, location spoofing, suspect score, developer tools, MITM, proximity, rare device. Catálogo pode crescer sem alterar colunas para cada sinal novo; mudança de semântica exige versão.

### T15 — `agrelli_identity.signal_observations` — nova

**Um sinal por snapshot/código/namespace.** `snapshot_id`, `signal_code`, `definition_version`, `source_path`, `availability`, `applicability_state`, `value_bool?`, `value_number?`, `value_text?`, `value_at?`, `details_json`, `confidence_label?`, `ml_score?`, `error_code?`. UQ `(org,snapshot_id,signal_code,source_path)`. CHECK de um único value conforme definição quando available; nullable quando indisponível. `availability`: available, explicit_null, not_returned, provider_error, invalid; `applicability_state`: applicable, not_applicable_verified, unknown. Objeto vazio de proximity não prova resultado negativo.

Detalhes completos registrados: métodos VPN (timezone mismatch, public VPN, auxiliary mobile, OS mismatch, relay, ML prediction), origem country/timezone, proxy type/lastSeenAt, tampering anomaly/anti-detect, rare-device percentile bucket, factory-reset clocks, VM ML score. Filtros específicos usam caminhos tipados do catálogo. `bot` é enum e suspect score é numérico: não forçar ambos em booleano. Não somar ip_blocklist.result com seus subcomponentes como eventos novos.

### T16 — `agrelli_identity.velocity_observations` — nova

**Uma métrica, escopo e janela em um snapshot.** `snapshot_id`, `metric_code`, `scope` (visitor/ip/linked_id), `window_seconds`, `value bigint?`, `availability`, `source_path`, `window_anchor_at`, `scope_identifier_ref?`. UQ `(org,snapshot_id,metric_code,scope,window_seconds)`. Sete métricas e três janelas foram observadas: distinct IP, linked IDs, countries, events, IP events, IPs por linked ID, visitors por linked ID; 300/3600/86400 segundos. Escopo e interpretação devem seguir contrato provider. Janela do provider não é contador próprio; não somar 5m+1h+24h nem os valores de eventos vizinhos.

### T17 — `agrelli_journey.context_claims` — nova

**Um contexto declarado por origem/path/versão de extração.** `source_record_id`, `extraction_run_id`, `fingerprint_snapshot_id?`, `source_path`, `context_kind`, `restricted_value_pointer`, `normalized_value jsonb?`, `trust`, `availability`, `conflict_group?`. UQ `(org,extraction_run_id,source_path)`, com ordinal se houver array. Preserva url, tags.page_url, tags.page_path, client_referrer e meta do bot separadamente. Ter vindo da Server API não torna uma tag declarada pelo cliente verdadeira. Campos desconhecidos de tags ficam no raw e no catálogo de pendências.

### T18 — `agrelli_identity.provider_identifier_claims` — existente, evoluir

**Uma referência de identificador com namespace e evidência.** Acrescentar `connection_id`, `extraction_run_id?`, `fingerprint_event_id?`, `identifier_kind` (provider_event_id, visitor_id, linked_id, cp_event_id, occurrence_id), `raw_pointer?`, `namespace`, `validation_state`, `observed_at`. Manter evidência na fingerprint_observation existente. Dedupe inclui namespace; linkedId não é Contact. Um request pode ter múltiplos claims ao longo das revisões. IDs `req_*` do CP não se tornam provider requests por mudança de pontuação.

### T19 — `agrelli_journey.arrivals` — nova

**Uma chegada/contexto de navegação individual demonstrado pela entrada.** `connection_id`, `occurrence_reference`, `visitor_identity_id?`, `occurred_at?`, `received_at`, `clock_quality`, `evidence_basis`, `resolution_state`, `effective_context_revision_id?`, `context_version`. UQ `(org,connection_id,occurrence_reference)` apenas para occurrence validado como tal; registros sem chave confiável usam ID de origem e estado unresolved, sem dedupe por visitante+minuto. Cada chegada pode existir sem pessoa. `evidence_basis`: browser_occurrence, explicit_provider_context, legacy_claim; distinguir validado de candidato na resolução. Uma resposta FP só cria chegada quando o contrato de correlação demonstra contexto suficiente. Não inserir uma chegada para cada entrega/retry.

### T20 — `agrelli_journey.arrival_evidence` — nova

**Uma associação de chegada e evidência.** `arrival_id`, `source_record_id`, `fingerprint_observation_id?`, `fingerprint_event_id?`, `relation_kind` (fresh_identification, cached_context, historical_claim), `validation_state`, `decision_rule_version`, `recorded_at`. UQ `(org,arrival_id,source_record_id,relation_kind)` mais restrição adequada para IDs opcionais. Um evento FP pode contextualizar várias chegadas sem multiplicar sua contagem; várias evidências podem sustentar uma chegada sem multiplicá-la. Relação candidata não alimenta fatos confirmados.

### T21 — `agrelli_journey.events` e `enrichment_revisions` — existentes, evoluir

**Um fato de comportamento e suas revisões.** Acrescentar `arrival_id?`, manter evento/origem/clock/trust, diferenciar fato de revisão. Clique, vídeo, formulário etc. permanecem eventos explícitos; não gerá-los do FPJS. O evento `fingerprint_identified` é referência ao fato FP; não deve dobrar o denominador de chegadas. UQ da origem/evento preserva idempotência. Enrichment aponta para o contexto original e não muda retroativamente sua página por escolha do último valor.

### T22 — `agrelli_journey.arrival_context_revisions` — nova

**Uma resolução de contexto por chegada e versão.** `arrival_id`, `revision`, `page_host_ref?`, `page_path_ref?`, `page_definition_ref?`, `page_version?`, `copy_version?`, `context_claim_ids`, `fingerprint_snapshot_id?`, `context_status`, `resolution_rule_version`, `valid_from?`, `recorded_at`. UQ `(org,arrival_id,revision)`. snapshot FK opcional preserva qual contexto técnico estava associado, em vez de consultar “último device do visitante”. O array de IDs de claims é conveniência de leitura: integridade deve ser por tabela de ligação ou validação transacional explícita (sem fingir que array tem FK). Para implementação, usar ligação `arrival_context_claims(context_revision_id,context_claim_id)` com PK composta e FKs tenant; **é a tabela auxiliar T22a**.

### T23 — `agrelli_journey.attribution_observations` — nova

**Uma afirmação de atribuição ligada ao contexto, com resolução posterior opcional.** `context_revision_id`, `source_claim_id`, `channel`, `utm_source_ref`, `utm_medium_ref`, `utm_campaign_ref`, `utm_content_ref`, `utm_term_ref`, `utm_id_ref`, `click_id_ref?`, `media_account_ref?`, `campaign_ref?`, `adset_ref?`, `ad_ref?`, `creative_ref?`, `resolution_status`, `resolver_version`, `recorded_at`. Revisões append-only e cadeia `supersedes_id?` preservam a afirmação inicial. UTM content é conteúdo declarado; não é creative_id confirmado. IDs/labels de mídia e páginas vêm de futuros catálogos por integração; não copiar dimensões de outro owner por acesso direto ao banco. Multi-touch é uma view com modelo de atribuição explícito, não uma sobrescrita da UTM do visitante.

### T24 — `agrelli_identity.visitor_person_links` — nova, trilha futura

**Uma decisão temporal ligando identidade técnica a Contact existente.** `visitor_identity_id`, `crm_contact_id`, `identity_decision_id`, `evidence_source_record_id`, `status`, `valid_from`, `valid_to?`, `recorded_at`, `revoked_at?`, `supersedes_id?`, `method`. Decisões e revogações são novas revisões, não updates que eliminam o estado anterior; leitura as-known seleciona a revisão conhecida no corte. Relação N:M deliberada para dispositivos compartilhados; consulta individual exige política de desambiguação. Índice por visitante/período e Contact/período. Não vincular pelo IP, cidade ou similaridade. A FK/decisão reaproveita `identity_decisions`/`external_identities`, cuja evolução deve incluir a ligação técnica faltante. Login ou submissão futura confirmada fornece evidência; nada disso é executado agora.

### T25 — `agrelli_journey.entity_state_observations` — nova, trilha futura

**Uma mudança de estado por domínio e entidade comercial confirmada.** `crm_contact_id`, `domain`, `external_entity_ref`, `state`, `valid_from`, `valid_to?`, `source_record_id`, `recorded_at`, `source_version`, `supersedes_id?`. Revisões conservam o estado conhecido anteriormente, com validade de negócio separada do conhecimento. Chave por origem+entidade+versão. Exemplos de domínio: inscrição/application, qualificação, compra; estados são definidos pelos respectivos owners, não por este documento. Uma pessoa pode ter várias Applications com estados simultâneos. Não criar um enum universal visitante→lead→cliente que apague retornos, reembolsos ou novas inscrições. Para integridade das entidades, refs externas são namespaces contratados; novas FKs locais só no owner pertinente.

### T26 — `analytics.projection_runs` — nova

**Uma geração publicada de projeção.** `projection_name`, `projection_version`, `status`, `source_watermark`, `identity_graph_version`, `started_at`, `completed_at`, `published_at`, `coverage_start`, `coverage_end`, `row_count`, `unknown_count`, `late_data_count`, `error_code`. UQ `(org,projection_name,generation_id)`. MVs podem ser multi-tenant privadas; o job registra cada organização afetada. Consulta informa a geração, não apenas now(). Evita confundir sucesso do refresh com completude do período ou atualização da identidade.

### T27 — `analytics.saved_segments` — nova, após estabilizar filtros

**Uma definição versionada de coorte/filtro**, não lista estática de pessoas. `owner_user_id`, `name`, `grain`, `filter_ast jsonb`, `catalog_version`, `definition_version`, `timezone`, `identity_mode`, `visibility`, `created_at`. Query parametrizada compilada pelo servidor; AST não aceita SQL livre, tenant ou JSONPath arbitrário. Segmento dinâmico difere de uma fotografia de membros; exportação de membros é outra capacidade autorizada.

### T28 — `analytics.insight_runs` — nova, após estabilizar métricas

**Uma análise reproduzível da IA.** `segment_id?`, `filter_ast_digest`, `projection_generation_ids`, `model_id`, `prompt_version`, `input_aggregate_digest`, `findings jsonb`, `limitations jsonb`, `generated_at`, `review_status`. Sem copiar raw para o prompt. Achados citam métricas/evidências e cobertura; não alteram Contact, classificação comercial ou mídia. Texto livre de tags/URLs é dado não confiável, não instrução para a IA.

As tabelas `public.contacts`, `application.applications`, `application.application_contacts`, `external_identities` e `identity_decisions` já existem no código e continuam sendo referências das trilhas posteriores. Não se propõe um segundo cadastro de pessoa.

## 7. Onde cada grupo real do FPJS fica

| Grupo real | Preservação e projeção | Filtro/uso |
| --- | --- | --- |
| request/event, visitor, environment | raw + connection/identidade/evento/snapshot | escopo, evento, identidade técnica, cobertura |
| timestamps e first/last seen | raw + evento + provider_seen, escopo preservado | ocorreu, recebido, primeiro observado, primeira identificação provider |
| confidence/revision/version/found/replayed/sdk/source | snapshot tipado | faixa, versão, retorno do provider, replay, plataforma |
| browserDetails/top-level device/OS/UA | device por origem + raw restrito | família, versão, browser, divergência |
| IP topo + v4/v6, ASN, datacenter | rede por caminho/família | IP autorizado, família, ASN/tipo, datacenter |
| país/continente/subdivisões/cidade/timezone/raio/coords/CEP | geolocalização por rede, campos restritos por referência | região, precisão, fuso, desconhecido |
| bot/VPN/proxy/tampering e demais produtos | catálogo+sinal+detalhes | valor, disponibilidade, confiança, métodos, tipo e score |
| velocity | métrica+escopo+janela | faixas dentro da mesma janela e escopo |
| linkedId/tags/meta/url/referrer | claims com procedência + contexto/atribuição | página e aquisição por resolução, conflito explícito |
| produtos vazios/erros/campos futuros | raw + coverage/run/catálogo | cobertura, erro, ainda não mapeado |

Não há campo “descartado porque a UI não usa”. Há campo restrito, detalhe registrado ou pendência visível. Implementar novos campos conhecidos demanda testes de extração; o catálogo sozinho não executa essa extração.

## 8. Filtros profundos e semântica de consulta

A primeira escolha é a unidade: **chegadas**, **eventos FP**, **identificadores técnicos** ou **pessoas resolvidas**. Cada unidade tem uma view base; trocar a unidade muda o denominador e exige confirmação visual da alteração, não união silenciosa.

```text
+--------------------------------------------------------------------------------+
| EXPLORADOR DE JORNADA                                      [Salvar segmento]    |
| Unidade: [Chegadas v]  Periodo: [inicio - fim]  Fuso: [Bahia v]                   |
| Identidade: [Como sabíamos na época v]  Dados até: [watermark / geração]          |
+----------------------------+---------------------------------------------------+
| FILTROS                    | Resultado (layout ilustrativo; sem métricas reais)|
|                            |                                                   |
| Tempo                      | Chegadas: [N]   IDs técnicos: [N]                 |
| [ocorreu / recebeu]        | Sem identidade: [N]   Cobertura FP: [N/D]         |
| [primeira observação nossa]| Sem FP não significa zero risco                   |
|                            +---------------------------------------------------+
| Identificação              | Horário | Página | Dispositivo | Origem | Estado  |
| [conhecida / desconhecida] | [....]  | [....] | [....]      | [....] | [....]  |
| [resolvida / conflito]     | Abrir contexto -> evidências e revisões           |
|                            |                                                   |
| Device / OS / browser      | [Distribuição] [Timeline] [Coortes] [Qualidade]    |
| [família] [versão]         |                                                   |
|                            | Agrupar por: [Página] [Campanha] [OS] [+ dimensão] |
| Rede / geografia           | Dimensão não resolvida aparece como desconhecida  |
| [IPv4/IPv6] [ASN] [país]   |                                                   |
| [cidade] [raio de precisão]| Filtro fora do agregado disponível: consulta      |
|                            | detalhada; nunca aproximação silenciosa           |
| Sinais                     |                                                   |
| [VPN: disponível e false]  | [Explicar com IA] -> métricas + origem + limites   |
| [Proxy: não retornado]     |                                                   |
| [bot: categoria] [score]   |                                                   |
|                            |                                                   |
| Aquisição                  |                                                   |
| [UTM declarada / resolvida]|                                                   |
| [conta / campanha / ad]    |                                                   |
|                            |                                                   |
| Estado comercial           |                                                   |
| [todos por padrão]         |                                                   |
| [domínio / estado / época] |                                                   |
+----------------------------+---------------------------------------------------+
| Qualidade: [incluir desconhecidos] [mostrar conflitos] [origem / versão]         |
+--------------------------------------------------------------------------------+
```

### Operadores que precisam existir

- Igualdade/lista, faixas numéricas, intervalo de datas, prefixo de rota validado, enum e existência de dimensão.
- `available AND value=false` difere de `not_returned`; NOT(vpn=true) não inclui desconhecidos por acidente.
- Grupos AND/OR/NOT com limite de complexidade. Filtros múltiplos de um sinal operam na **mesma observação**; país+ASN na mesma rede; nome+código na mesma subdivisão. Usar EXISTS correlacionado, não joins que multiplicam chegadas.
- “Teve alguma chegada iOS com VPN no período” difere de “teve iOS em uma data e VPN em outra”. Escopo same_event / same_arrival / any_in_period deve estar no AST.
- Retorno: visitor_found do FPJS, mais de uma chegada na nossa base e inscrição prévia são três filtros diferentes. `new_to_us` deve trazer coverage_started_at: primeiro no histórico disponível não significa primeiro de toda a vida.
- Identidade: `as_known_at(T)` usa conhecimento registrado até T; `resolved_now` aplica vínculo atual apenas no intervalo de validade demonstrado. Não atribuir todas as visitas de dispositivo compartilhado a quem se identificou uma vez.
- Origem: provider verificado, browser declarado, legado e derivação. Fresh vs cached é propriedade da evidência, sem decidir frequência de coleta nesta etapa.
- Aquisição: desconhecido, declarado, resolvido ou conflito; UTM ausente não é direct automaticamente. Versões de página/copy permanecem unknown se a fonte não as enviou.
- Comercial: todos é o padrão. Filtros por application/compra são habilitados quando houver fontes confirmadas; não inferir abandono ou não conversão de ausência de dado.

Exemplo semântico de AST (proposto): unidade chegada, no mesmo contexto técnico elegível, OS=iOS AND VPN available=false AND país=BR; incluir desconhecidos=false; identidade conhecida à época. O tenant vem da sessão. Device/rede/sinal devem compartilhar o snapshot explicitamente ligado à chegada. Não buscar o device atual do visitante e a VPN de outro evento.

## 9. Views comuns — corretude primeiro

| View proposta | Grão | Regra / consumidor |
| --- | --- | --- |
| `analytics.v_fp_event_effective` | 1 evento FP | snapshot elegível + qualidade; sem fan-out de sinais/redes |
| `analytics.v_fp_signal_effective` | 1 evento+sinal+namespace | valor/estado/detalhes; filtragem correlacionada |
| `analytics.v_arrival_fact` | 1 chegada | contexto efetivo, clocks, vínculo técnico, flags de cobertura |
| `analytics.v_arrival_context_detail` | detalhe filho | redes/geo/sinais/atribuições; não somar suas linhas como chegadas |
| `analytics.v_technical_timeline` | 1 fato ordenado | chegada + comportamento + FP referenciado; tipo e unidade explícitos |
| `analytics.v_data_coverage` | origem/período | campos e relógios ausentes, conflitos, derivações pendentes |
| `analytics.v_person_identity_links` | 1 vínculo decidido | futura; fatos de validade e conhecimento |

Consultas com parâmetros de tempo de conhecimento/identidade serão funções de leitura ou SQL parametrizado sobre essas views, não “view que recebe argumentos”. Timeline de pessoa é uma composição por vínculos válidos. Retornar `as_of`, `data_through`, `identity_mode`, `identity_graph_version`, `projection_version`, `grain`, `truncated`, cobertura e denominadores.

Pseudoconsulta de filtros profundos:

```sql
-- Esboço de grão; não é SQL executável sobre o schema atual.
SELECT a.id
FROM analytics.v_arrival_fact a
WHERE a.organization_id = :org_resolvida_no_servidor
  AND a.occurred_at >= :inicio AND a.occurred_at < :fim
  AND EXISTS (
      SELECT 1 FROM agrelli_identity.signal_observations s
      WHERE s.organization_id = a.organization_id
        AND s.snapshot_id = a.eligible_snapshot_id
        AND s.signal_code = 'vpn'
        AND s.availability = 'available'
        AND s.value_bool = false
  );
-- Acrescentar device e rede com EXISTS no MESMO eligible_snapshot_id.
```

Quem tem occurred_at desconhecido aparece em bloco separado ou filtro de received_at explicitamente selecionado. Não excluir silenciosamente do relatório de qualidade.

## 10. Views materializadas — poucas, com unidade conhecida

Não materializar um cubo de todas as combinações: cidade×ASN×browser×campanha×sinais explode cardinalidade e ainda não cobre todo filtro.

| MV proposta | Chave/grão | Valores | Uso / restrição |
| --- | --- | --- | --- |
| `analytics.mv_arrivals_daily` | org+dia UTC+page_ref+OS_family+country+projection_version | arrivals_count, known_fp_count, unknown_context_count | gráficos de chegada; não promete todos os filtros |
| `analytics.mv_fp_signals_daily` | org+dia UTC+signal_code+state+bucket+definition_version | event_count, available_count | distribuição por evento FP; não somar diferentes sinais como tráfego |
| `analytics.mv_identity_activity_daily` | org+dia UTC+visitor_identity_id | arrivals_count, fp_event_count, first/last_in_day | séries por identidade; usuários únicos entre dias precisam DISTINCT, não SUM |
| `analytics.mv_quality_daily` | org+dia de recebimento+connection+schema_version | receipts, sources, failures, pending_fields, clock_unknown | operação/coverage; unidades não somáveis entre si |

Chaves de agrupamento com dimensões desconhecidas usam códigos sentinela explícitos na projeção ou chave de grupo determinística sem colisão; manter missing distinto de unknown/unresolved/conflict. Cada MV precisa índice UNIQUE real cobrindo todas as linhas para REFRESH CONCURRENTLY. Primeiro refresh popula antes do concorrente. Uma execução por MV de cada vez. PostgreSQL nativo substitui o resultado no refresh; não promete atualização incremental automática. [Documentação REFRESH](https://www.postgresql.org/docs/15/sql-refreshmaterializedview.html).

Proposta de execução: ingestão marca projeção afetada; worker agrupa solicitações e faz refresh fora da transação de entrada. Frequência e SLA precisam ser medidos/definidos; não há requisito inventado de “a cada minuto”. Enquanto antigo resultado está válido, UI mostra watermark. Falha conserva geração anterior com aviso de atraso. Consulta que exige consistência entre várias MVs só usa geração publicada compatível; se o refresh de várias MVs não for atômico, cair para fatos/consulta consistente em vez de misturar gerações. Para volume futuro, trocar MVs caras por tabelas agregadas por lote com publicação de geração atômica, após medir.

Dia UTC não atende automaticamente um dia Bahia. Intervalos/agrupamentos em outro fuso caem na view de fatos ou numa agregação horária dedicada, se o custo justificar. Identidade resolvida retroativamente, correção de campanha e dados tardios invalidam projeções afetadas; first-touch/last-touch são cálculos versionados, não somas de contagens diárias.

MVs ficam em schema privado. Não presumir que herdaram o RLS das tabelas de origem. RPC/serviço exige membership, org e papel; browser/IA não recebem SELECT indiscriminado na MV multi-tenant. Views normais também precisam de modelo de segurança explícito (security_invoker quando suportado e adequado; funções com grants mínimos e search_path fixo na fronteira existente).

## 11. Perfil 360 — wireframe e ordem das trilhas

Layout conceitual, valores ilustrativos entre colchetes; não descreve tela implementada.

```text
+--------------------------------------------------------------------------------+
| CONTEXTO 360     [Identidade tecnica #...]           [Pessoa: nao resolvida]     |
| Primeira observação: [...]  Última: [...]  Cobertura desde: [...]                |
| Identidade: [conhecida na época v]  Origem: [...]  Qualidade: [...]               |
+--------------------------------------------------------------------------------+
| [Jornada] [Dispositivos/redes] [Aquisição] [Sinais] [Vínculos] [Qualidade]         |
+----------------------------+---------------------------------------------------+
| TRILHAS                    | LINHA DO TEMPO                                    |
|                            |                                                   |
| 1. Chegadas                | t1  Chegada A -> página P                         |
|    sempre disponíveis      |     FP request R1 / visitante V1                  |
|                            |     anônimo na época / contexto daquela chegada   |
| 2. Comportamento           |                                                   |
|    só fatos recebidos      | t2  Clique explícito -> formulário                |
|                            |     evidência CP, não sinal FPJS                  |
| 3. Identificação humana    |                                                   |
|    futura fonte confirmada | t3  Identificação confirmada -> Contact C1        |
|                            |     vínculo V1-C1 com validade + evidência        |
| 4. Inscrição/qualificação  |                                                   |
|    domínio proprietário    | t4  Outra chegada B -> página Q                   |
|                            |     mantém C1 resolvido quando o vínculo permite  |
| 5. Comercial               |     mantém estado comercial e cria novo contexto  |
|    integração futura       |                                                   |
+----------------------------+---------------------------------------------------+
| EVENTO SELECIONADO: [chegada B]                                                   |
| Página/UTM: [declaração + resolução]  FP: [fresh/cached/sem evidência]            |
| Device: [...] Rede: [...] Geo aproximada: [...]                                  |
| VPN: [não retornado]  Bot: [valor/estado]  Velocity: [escopo+janela]              |
| Estado NA ÉPOCA: [...]  Estado AGORA: [...]  Evidências: [abrir permitidas]       |
+--------------------------------------------------------------------------------+
| IA: [Explicar esta trajetória] [Comparar coorte] [Mostrar lacunas da análise]    |
| Conclusões citam janela, unidade, versões e cobertura. Sem ações automáticas.   |
+--------------------------------------------------------------------------------+
```

Contagens anonimizadas continuam existindo quando não há vínculo humano. “Pessoa não resolvida” não deve esconder informações técnicas disponíveis. Quando existir conflito, mostrar alternativas e motivo; não montar uma pessoa Frankenstein com eventos de pessoas diferentes.

## 12. Divisão de trabalho Postgres / código / IA

**Recomendação: Postgres como dono dos fatos e invariantes; adaptadores versionados em código para interpretação do provider.** Corpo integral privado permite reprocessar sem depender dos 90 dias do FPJS. JSONB é útil para detalhes heterogêneos, não substitui chaves, clocks e dimensões filtráveis.

| Responsável | Faz | Evita |
| --- | --- | --- |
| Ingresso/worker | autentica, limita corpo, grava raw, verifica schema, adapta v3/v4, resolve catálogos externos, agenda retries | criar Contact por visitorId; perder campos desconhecidos |
| Postgres | FKs/tenant, unique/idempotência, publicação transacional das projeções, consultas e agregados | chamadas HTTP/IA dentro de triggers |
| Trigger leve, se necessário | invariantes locais e marcação de trabalho transacional | parsing de todo provider e refresh de MV por linha |
| IA | consulta ferramentas tipadas, compara coortes, explica qualidade e levanta hipóteses | raw indiscriminado, SQL livre, inferência automática de pessoa/conversão |

Artefato externo e transação SQL não são atomicamente um só sistema: armazenar blob, validar checksum e confirmar referência durável antes de acusar recebimento processável; blobs sem referência têm reconciliação/retention própria. Alternativa inicial: corpo cifrado em tabela privada na mesma transação para volumes compatíveis. Decisão de infraestrutura final requer medida de volume/tamanho, sem instalação nova nesta proposta.

APIs de IA propostas: `explore_arrivals(filters, grain)`, `get_technical_timeline(identity, window, identity_mode)`, `get_fp_context(event)`, `compare_segments(a,b,metric_definition)`, `explain_coverage(window)`. Tenant/papel nunca vêm do prompt. Sem endpoint “execute_sql”. Percentual de conversão só existe com evento de conversão confirmado e denominador definido; população sem outcome conhecido não equivale a não convertido. Correlação entre VPN/device e resultado não prova causalidade.

## 13. Índices, custo, segurança e retenção

Primeiros índices candidatos, todos sujeitos a EXPLAIN com distribuição real:

- events/arrivals `(org,occurred_at,id)` e `(org,visitor_identity_id,occurred_at,id)`; source `(org,received_at,id)`; UQ de namespace/id.
- snapshots `(org,event_id,revision)`; signals `(org,signal_code,availability,value_bool,snapshot_id)` e índice numérico conforme consultas; velocity `(org,metric_code,scope,window_seconds,value,snapshot_id)`.
- network `(org,country...)` não pertence à tabela network quando country vive em geo: índice geo por `(org,country_code,network_observation_id)` e rede por `(org,asn,snapshot_id)`.
- claims `(org,identifier_kind,identifier_hmac)`; links por `(org,visitor_identity_id,valid_from)` e Contact. Arrays/detalhes: índices de expressão nos caminhos usados, GIN apenas quando justificado.
- Keyset pagination por `(occurred_at,id)`, contagem total separada da página, orçamento de consulta e limites de cardinalidade. Não calcular score de IA por linha durante GET.

Não particionar tudo antecipadamente. Volume/taxa diária e EXPLAIN determinam particionamento; PK/UNIQUE global em tabela particionada exigem desenho compatível com a chave de partição. Não destruir unicidade do evento só para particionar por data.

Raw, identificadores recuperáveis e PII precisam de retenção definida por classe; “100% do recebido” não significa retenção infinita. Eliminação precisa alcançar blobs, projeções, MVs, links e saídas IA, preservando somente recibo permitido. Definir prazos e papéis de raw antes de ativação produtiva. A análise atual não altera a política minimizada nem concede acesso de operador ao payload completo.

## 14. Diferenças para o código atual e critérios de aceite

| Hoje no checkout | Evolução proposta |
| --- | --- |
| Contexto minimizado, 14 sinais e 21 velocity em JSON | preservação integral restrita + catálogo aberto/versionado + tabelas de dimensão |
| provider_environment e HMAC, sem conexão explicitamente modelada | workspace/conexão/ambiente separados, rotação e procedência |
| evento FP exige visitor_reference | aceitar evento autenticado sem identificação, resolução explícita |
| request/revisão usados para explicar página | arrival + evidências; não equiparar request e chegada universalmente |
| latest snapshot por recebimento | seleção versionada, equivalência v3/v4 e conflitos |
| context JSON com campos omitidos por minimização | cobertura do raw + mapeamento completo + projeção autorizada |
| janela curta e limites locais de relatório | explorador com grão, cobertura, paginação e agregados adequados |
| vínculo comercial futuro | interface temporal preparada sem antecipar promoções |

Aceite da primeira trilha, antes de dizer “100% implementado”:

1. 226 caminhos observados reconciliados com extrator executado, mais testes de ausente/null/false/0/erro/array/novo campo; coverage não é apenas contagem de JSON keys.
2. Mesmos eventos v3/v4 não duplicam fatos; diferenças de escopo/aplicabilidade ficam visíveis. Preservação de todos os métodos VPN, proxy details, VM score, geolocalizações e dados móveis quando presentes.
3. Reenvio não cria chegada; duas chegadas demonstradas não colapsam por compartilhar request; ambiguidade histórica não gera chegada fictícia.
4. Identidade desconhecida é aceita; resolução e revogação posteriores preservam visão à época; dispositivo compartilhado não une pessoas.
5. Filtros em rede/sinais não multiplicam fatos; false e ausência produzem resultados diferentes; views/MVs conferidas contra consultas exatas.
6. RLS e permissões entre duas organizações; raw fora de API/MCP/DOM; nenhum segredo nos artefatos; exclusão/retenção verificadas.
7. Campo novo gera alerta com caminho/tipo e preserva raw; falha de extrator permite reprocessar sem nova consulta FPJS.
8. Confrontar comportamento legado do Radar com nova semântica, criar nova versão de leitura e comparar sem alterar contratos existentes de surpresa.

## 15. Ordem proposta de implementação

Trilha 1A: schema de origem, captura integral restrita e catálogo/extrator com cobertura. 1B: evento FP, dimensões e snapshots. 1C: chegadas/evidências/contexto. 1D: filtros/views e ferramentas de leitura. 1E: MVs após benchmark e UI 360 técnica. Trilhas humanas/comerciais seguem seus contratos e autorização, com conexões temporais já previstas.

Esta entrega é o desenho revisável, catálogo e análise. Não iniciou serviços, não aplicou migrations, não importou o corpus e não alterou CP. Prazo de retenção própria, política de exposição geográfica, critério final de correlação de chegada e SLA das projeções continuam decisões explícitas antes da ativação. Isso não impede revisar e preparar a modelagem agora.

Fontes técnicas: [migração FP v3/v4](https://docs.fingerprint.com/reference/migrating-from-server-api-v3-to-v4), [evento FP](https://docs.fingerprint.com/reference/server-api-get-event), [materialized views PostgreSQL](https://www.postgresql.org/docs/15/rules-materializedviews.html). Contratos proprietários: [contexto Fingerprint](../fingerprint-context-contract.md), [system of record](../../../../agrelli-governance/architecture/system-of-record.md), [ADR-0001](../../../../agrelli-governance/architecture/decisions/0001-deskcomm-centered-independent-projects.md).
