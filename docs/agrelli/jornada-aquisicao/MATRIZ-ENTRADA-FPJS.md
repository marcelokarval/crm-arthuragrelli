# Matriz de entrada FPJS — origem e persistência

J005 · 2026-10-03 · Reconciliação estática do código e da migration; sem payload protegido, importação, teste repetido ou alteração do banco.

## Denominador e prova

226 caminhos do corpus de referência: 11 representações v3 + 2 v4, correspondendo a 11 eventos segundo o manifesto histórico. Os quatro arquivos de origem e seus SHA256 estão no catálogo sanitizado. Seus corpos não foram reabertos nesta retomada; a cardinalidade é a do corpus documentado, não uma nova coleta. Cada caminho abaixo foi confrontado com `catalog.ts`, a transformação de `extract.ts`, o envelope de `postgres.ts` e a entrada dimensão/campo/path de `field_catalog` na migration 0245. Resultado estrutural: 226/226 com destino SQL declarado. Isso não comprova implantação, todas as combinações do provedor, qualidade dos dados históricos nem filtro de todos os campos.

## Como cada dado é disposto

1. Corpo privado: `agrelli_source.payload_artifacts`, conteúdo criptografado e metadados de fidelidade/hash; `ingestion_receipts` registra recebimento antes da extração.
2. Origem e derivação: `source_records` e `extraction_runs` registram referência, versão e cobertura. `field_catalog` descreve as dimensões sem copiar valores pessoais.
3. Evento e identidade: `fingerprint_events` e `visitor_identities` preservam referências técnicas. Snapshot liga o resultado da extração à ocorrência e à origem.
4. Cada linha abaixo é uma observação da revisão em `agrelli_identity.<dimensão>_observations`. Colunas: `snapshot_id`, `field`, `source_path`, `schema_path`, `availability`, `value`/`reference`, `unit`, `scope`, `window_seconds`, `trust`, `applicability`, `ordinal`, além do isolamento por organização. Não há uma coluna física nova por path FPJS.
5. `arrivals`, suas evidências/contextos e atribuição dependem de entrada explícita adicional. IDs FPJS, userAgent e IP não confirmam Contact, lead nem chegada ao formulário.

## Estados e transformação

`null` conserva availability=null e value=null. `false` e zero permanecem valores available. Campo conhecido omitido recebe estado absent, sem falsificar um valor. Tipo/valor inválido registra invalid/pending. Erro de produto v3 é reconhecido pela presença da propriedade error, inclusive false/0/null; isso é convenção do extrator, não interpretação de um erro ocorrido. Array preserva caminho/ordinal; não promete filtro correlacionado por elemento. Chave desconhecida não é descartada: corpo privado mais referência opaca e cobertura pending; ainda sem novo filtro público.

Campos de política reference/restricted não expõem seu literal às observações; HMAC usa domínio/contexto confiáveis. Clock/número/boolean/enums aceitos são tipados. `trust=client_declared` para context_claim e identifier_claim; demais observações são provider_observed, não identidade humana comprovada.

## Famílias observadas no catálogo congelado

| Tabela | Caminhos do corpus |
| --- | ---: |
| agrelli_identity.context_claim_observations | 13 |
| agrelli_identity.device_observations | 18 |
| agrelli_identity.event_observations | 12 |
| agrelli_identity.geo_observations | 24 |
| agrelli_identity.identifier_claim_observations | 6 |
| agrelli_identity.identity_observations | 12 |
| agrelli_identity.network_observations | 16 |
| agrelli_identity.provider_seen_observations | 5 |
| agrelli_identity.signal_observations | 78 |
| agrelli_identity.velocity_observations | 42 |

## Campo por campo

Todos também possuem preservação no artefato privado. Tipo é o encontrado no corpus, não todo tipo potencialmente aceito pelo extrator. Referências repetidas entre v3/v4 podem representar o mesmo campo semântico e não são contadas como eventos adicionais.

| API | Caminho de origem | Tipo observado | Destino físico | Campo semântico | Política / transformação |
| --- | --- | --- | --- | --- | --- |
| v3 | `products.botd.data.bot.result` | str | `signal_observations` | `bot` | bot: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.botd.data.ip` | str | `network_observations` | `bot.ip_address` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.botd.data.linkedId` | str | `identifier_claim_observations` | `linked_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.botd.data.meta.event_id` | str | `identifier_claim_observations` | `cp_event_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.botd.data.meta.page_path` | str | `context_claim_observations` | `bot.tag.page_path` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.botd.data.meta.page_url` | str | `context_claim_observations` | `bot.tag.page_url` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.botd.data.meta.referrer` | str | `context_claim_observations` | `bot.tag.referrer` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.botd.data.requestId` | str | `event_observations` | `bot.id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.botd.data.time` | str | `event_observations` | `bot.time` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.botd.data.url` | str | `context_claim_observations` | `bot.url` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.botd.data.userAgent` | str | `device_observations` | `bot.user_agent` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.clonedApp.data.result` | bool | `signal_observations` | `cloned_app` | boolean: boolean validado → value, incluindo false |
| v3 | `products.developerTools.data.result` | bool | `signal_observations` | `developer_tools` | boolean: boolean validado → value, incluindo false |
| v3 | `products.emulator.data.result` | bool | `signal_observations` | `emulator` | boolean: boolean validado → value, incluindo false |
| v3 | `products.factoryReset.data.time` | str | `signal_observations` | `factory_reset.time` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.factoryReset.data.timestamp` | int | `signal_observations` | `factory_reset.timestamp` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.frida.data.result` | bool | `signal_observations` | `frida` | boolean: boolean validado → value, incluindo false |
| v3 | `products.highActivity.data.result` | bool | `signal_observations` | `high_activity_device` | boolean: boolean validado → value, incluindo false |
| v3 | `products.identification.data.browserDetails.browserFullVersion` | str | `device_observations` | `browser_full_version` | version: versão em formato permitido → value; demais valores pendentes |
| v3 | `products.identification.data.browserDetails.browserMajorVersion` | str | `device_observations` | `browser_major_version` | version: versão em formato permitido → value; demais valores pendentes |
| v3 | `products.identification.data.browserDetails.browserName` | str | `device_observations` | `browser_name` | browser: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.identification.data.browserDetails.device` | str | `device_observations` | `device` | device: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.identification.data.browserDetails.os` | str | `device_observations` | `os` | os: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.identification.data.browserDetails.osVersion` | str | `device_observations` | `os_version` | version: versão em formato permitido → value; demais valores pendentes |
| v3 | `products.identification.data.browserDetails.userAgent` | str | `device_observations` | `user_agent` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.confidence.revision` | str | `identity_observations` | `confidence.version` | version: versão em formato permitido → value; demais valores pendentes |
| v3 | `products.identification.data.confidence.score` | float, int | `identity_observations` | `confidence.score` | probability: número entre 0 e 1 → value |
| v3 | `products.identification.data.environmentId` | str | `identity_observations` | `environment_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.firstSeenAt.global` | str | `provider_seen_observations` | `first_seen_at.global` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.identification.data.firstSeenAt.subscription` | str | `provider_seen_observations` | `first_seen_at.subscription` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.identification.data.incognito` | bool | `signal_observations` | `incognito` | boolean: boolean validado → value, incluindo false |
| v3 | `products.identification.data.ip` | str | `network_observations` | `ip_address` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.lastSeenAt.global` | NoneType, str | `provider_seen_observations` | `last_seen_at.global` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.identification.data.lastSeenAt.subscription` | NoneType, str | `provider_seen_observations` | `last_seen_at.subscription` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.identification.data.linkedId` | str | `identifier_claim_observations` | `linked_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.replayed` | bool | `identity_observations` | `replayed` | boolean: boolean validado → value, incluindo false |
| v3 | `products.identification.data.requestId` | str | `event_observations` | `id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.sdk.platform` | str | `event_observations` | `sdk.platform` | sdk_platform: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.identification.data.sdk.version` | str | `event_observations` | `sdk.version` | version: versão em formato permitido → value; demais valores pendentes |
| v3 | `products.identification.data.tag.event_id` | str | `identifier_claim_observations` | `cp_event_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.tag.page_path` | str | `context_claim_observations` | `tag.page_path` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.tag.page_url` | str | `context_claim_observations` | `tag.page_url` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.tag.referrer` | str | `context_claim_observations` | `tag.referrer` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.time` | str | `event_observations` | `time` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.identification.data.timestamp` | int | `event_observations` | `timestamp` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.identification.data.url` | str | `context_claim_observations` | `url` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.identification.data.visitorFound` | bool | `identity_observations` | `visitor_found` | boolean: boolean validado → value, incluindo false |
| v3 | `products.identification.data.visitorId` | str | `identity_observations` | `visitor_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.incognito.data.result` | bool | `signal_observations` | `incognito` | boolean: boolean validado → value, incluindo false |
| v3 | `products.ipBlocklist.data.details.attackSource` | bool | `signal_observations` | `ip_blocklist.attack_source` | boolean: boolean validado → value, incluindo false |
| v3 | `products.ipBlocklist.data.details.emailSpam` | bool | `signal_observations` | `ip_blocklist.email_spam` | boolean: boolean validado → value, incluindo false |
| v3 | `products.ipBlocklist.data.result` | bool | `signal_observations` | `ip_blocklist` | boolean: boolean validado → value, incluindo false |
| v3 | `products.ipInfo.data.v4.address` | str | `network_observations` | `v4.address` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v3 | `products.ipInfo.data.v4.asn.asn` | str | `network_observations` | `v4.asn` | asn: string numérica validada → value |
| v3 | `products.ipInfo.data.v4.asn.name` | str | `network_observations` | `v4.asn_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.asn.network` | str | `network_observations` | `v4.asn_network` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.asn.type` | str | `network_observations` | `v4.asn_type` | asn_type: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.ipInfo.data.v4.datacenter.name` | str | `network_observations` | `v4.datacenter_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.datacenter.result` | bool | `network_observations` | `v4.datacenter_result` | boolean: boolean validado → value, incluindo false |
| v3 | `products.ipInfo.data.v4.geolocation.accuracyRadius` | int | `geo_observations` | `v4.accuracy_radius` | nonnegative: número finito ≥ 0 → value |
| v3 | `products.ipInfo.data.v4.geolocation.city.name` | str | `geo_observations` | `v4.city_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.geolocation.continent.code` | str | `geo_observations` | `v4.continent_code` | country_code: ISO em maiúsculas → value; etiqueta desconhecida restrita |
| v3 | `products.ipInfo.data.v4.geolocation.continent.name` | str | `geo_observations` | `v4.continent_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.geolocation.country.code` | str | `geo_observations` | `v4.country_code` | country_code: ISO em maiúsculas → value; etiqueta desconhecida restrita |
| v3 | `products.ipInfo.data.v4.geolocation.country.name` | str | `geo_observations` | `v4.country_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.geolocation.latitude` | float | `geo_observations` | `v4.latitude` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.geolocation.longitude` | float | `geo_observations` | `v4.longitude` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.geolocation.postalCode` | str | `geo_observations` | `v4.postal_code` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.geolocation.subdivisions[].isoCode` | str | `geo_observations` | `v4.subdivisions[].iso_code` | subdivision_code: código normalizado → value; etiqueta desconhecida restrita |
| v3 | `products.ipInfo.data.v4.geolocation.subdivisions[].name` | str | `geo_observations` | `v4.subdivisions[].name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v3 | `products.ipInfo.data.v4.geolocation.timezone` | str | `geo_observations` | `v4.timezone` | timezone: timezone resolvido → value; inválido fica restrito |
| v3 | `products.jailbroken.data.result` | bool | `signal_observations` | `jailbroken` | boolean: boolean validado → value, incluindo false |
| v3 | `products.locationSpoofing.data.result` | bool | `signal_observations` | `location_spoofing` | boolean: boolean validado → value, incluindo false |
| v3 | `products.mitmAttack.data.result` | bool | `signal_observations` | `mitm_attack` | boolean: boolean validado → value, incluindo false |
| v3 | `products.privacySettings.data.result` | bool | `signal_observations` | `privacy_settings` | boolean: boolean validado → value, incluindo false |
| v3 | `products.proximity` | dict | `signal_observations` | `proximity` | empty_object: estado de container; não cria escalar |
| v3 | `products.proxy.data.confidence` | str | `signal_observations` | `proxy.confidence` | confidence: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.proxy.data.details.lastSeenAt` | str | `signal_observations` | `proxy.last_seen_at` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v3 | `products.proxy.data.details.proxyType` | str | `signal_observations` | `proxy.proxy_type` | proxy_type: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.proxy.data.mlScore` | float | `signal_observations` | `proxy.ml_score` | probability: número entre 0 e 1 → value |
| v3 | `products.proxy.data.result` | bool | `signal_observations` | `proxy` | boolean: boolean validado → value, incluindo false |
| v3 | `products.rareDevice.data.percentileBucket` | str | `signal_observations` | `rare_device.percentile_bucket` | percentile_bucket: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.rareDevice.data.result` | bool | `signal_observations` | `rare_device` | boolean: boolean validado → value, incluindo false |
| v3 | `products.rootApps.data.result` | bool | `signal_observations` | `root_apps` | boolean: boolean validado → value, incluindo false |
| v3 | `products.suspectScore.data.result` | int | `signal_observations` | `suspect_score` | number: número finito → value, incluindo zero |
| v3 | `products.tampering.data.anomalyScore` | float, int | `signal_observations` | `tampering.anomaly_score` | probability: número entre 0 e 1 → value |
| v3 | `products.tampering.data.antiDetectBrowser` | bool | `signal_observations` | `tampering.anti_detect_browser` | boolean: boolean validado → value, incluindo false |
| v3 | `products.tampering.data.confidence` | str | `signal_observations` | `tampering.confidence` | confidence: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.tampering.data.mlScore` | float | `signal_observations` | `tampering.ml_score` | probability: número entre 0 e 1 → value |
| v3 | `products.tampering.data.result` | bool | `signal_observations` | `tampering` | boolean: boolean validado → value, incluindo false |
| v3 | `products.tor.data.result` | bool | `signal_observations` | `tor` | boolean: boolean validado → value, incluindo false |
| v3 | `products.velocity.data.distinctCountry.intervals.1h` | int | `velocity_observations` | `distinct_country.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctCountry.intervals.24h` | int | `velocity_observations` | `distinct_country.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctCountry.intervals.5m` | int | `velocity_observations` | `distinct_country.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctIp.intervals.1h` | int | `velocity_observations` | `distinct_ip.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctIp.intervals.24h` | int | `velocity_observations` | `distinct_ip.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctIp.intervals.5m` | int | `velocity_observations` | `distinct_ip.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctIpByLinkedId.intervals.1h` | int | `velocity_observations` | `distinct_ip_by_linked_id.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctIpByLinkedId.intervals.24h` | int | `velocity_observations` | `distinct_ip_by_linked_id.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctIpByLinkedId.intervals.5m` | int | `velocity_observations` | `distinct_ip_by_linked_id.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctLinkedId.intervals.1h` | int | `velocity_observations` | `distinct_linked_id.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctLinkedId.intervals.24h` | int | `velocity_observations` | `distinct_linked_id.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctLinkedId.intervals.5m` | int | `velocity_observations` | `distinct_linked_id.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctVisitorIdByLinkedId.intervals.1h` | int | `velocity_observations` | `distinct_visitor_id_by_linked_id.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctVisitorIdByLinkedId.intervals.24h` | int | `velocity_observations` | `distinct_visitor_id_by_linked_id.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.distinctVisitorIdByLinkedId.intervals.5m` | int | `velocity_observations` | `distinct_visitor_id_by_linked_id.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.events.intervals.1h` | int | `velocity_observations` | `events.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.events.intervals.24h` | int | `velocity_observations` | `events.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.events.intervals.5m` | int | `velocity_observations` | `events.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.ipEvents.intervals.1h` | int | `velocity_observations` | `ip_events.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.ipEvents.intervals.24h` | int | `velocity_observations` | `ip_events.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.velocity.data.ipEvents.intervals.5m` | int | `velocity_observations` | `ip_events.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v3 | `products.virtualMachine.data.mlScore` | float | `signal_observations` | `virtual_machine.ml_score` | probability: número entre 0 e 1 → value |
| v3 | `products.virtualMachine.data.result` | bool | `signal_observations` | `virtual_machine` | boolean: boolean validado → value, incluindo false |
| v3 | `products.vpn.data.confidence` | str | `signal_observations` | `vpn.confidence` | confidence: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v3 | `products.vpn.data.methods.auxiliaryMobile` | bool | `signal_observations` | `vpn.methods.auxiliary_mobile` | boolean: boolean validado → value, incluindo false |
| v3 | `products.vpn.data.methods.mlPrediction` | bool | `signal_observations` | `vpn.methods.ml_prediction` | boolean: boolean validado → value, incluindo false |
| v3 | `products.vpn.data.methods.osMismatch` | bool | `signal_observations` | `vpn.methods.os_mismatch` | boolean: boolean validado → value, incluindo false |
| v3 | `products.vpn.data.methods.publicVPN` | bool | `signal_observations` | `vpn.methods.public_vpn` | boolean: boolean validado → value, incluindo false |
| v3 | `products.vpn.data.methods.relay` | bool | `signal_observations` | `vpn.methods.relay` | boolean: boolean validado → value, incluindo false |
| v3 | `products.vpn.data.methods.timezoneMismatch` | bool | `signal_observations` | `vpn.methods.timezone_mismatch` | boolean: boolean validado → value, incluindo false |
| v3 | `products.vpn.data.mlScore` | float | `signal_observations` | `vpn.ml_score` | probability: número entre 0 e 1 → value |
| v3 | `products.vpn.data.originCountry` | str | `signal_observations` | `vpn.origin_country` | country_code: ISO em maiúsculas → value; etiqueta desconhecida restrita |
| v3 | `products.vpn.data.originTimezone` | str | `signal_observations` | `vpn.origin_timezone` | timezone: timezone resolvido → value; inválido fica restrito |
| v3 | `products.vpn.data.result` | bool | `signal_observations` | `vpn` | boolean: boolean validado → value, incluindo false |
| v4 | `bot` | str | `signal_observations` | `bot` | bot: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `browser_details.browser_full_version` | str | `device_observations` | `browser_full_version` | version: versão em formato permitido → value; demais valores pendentes |
| v4 | `browser_details.browser_major_version` | str | `device_observations` | `browser_major_version` | version: versão em formato permitido → value; demais valores pendentes |
| v4 | `browser_details.browser_name` | str | `device_observations` | `browser_name` | browser: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `browser_details.device` | str | `device_observations` | `device` | device: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `browser_details.os` | str | `device_observations` | `os` | os: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `browser_details.os_version` | str | `device_observations` | `os_version` | version: versão em formato permitido → value; demais valores pendentes |
| v4 | `client_referrer` | str | `context_claim_observations` | `client_referrer` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `developer_tools` | bool | `signal_observations` | `developer_tools` | boolean: boolean validado → value, incluindo false |
| v4 | `device` | str | `device_observations` | `device` | device: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `environment_id` | str | `identity_observations` | `environment_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `event_id` | str | `event_observations` | `id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `high_activity_device` | bool | `signal_observations` | `high_activity_device` | boolean: boolean validado → value, incluindo false |
| v4 | `identification.confidence.score` | int | `identity_observations` | `confidence.score` | probability: número entre 0 e 1 → value |
| v4 | `identification.confidence.version` | str | `identity_observations` | `confidence.version` | version: versão em formato permitido → value; demais valores pendentes |
| v4 | `identification.first_seen_at` | int | `provider_seen_observations` | `first_seen_at` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v4 | `identification.visitor_found` | bool | `identity_observations` | `visitor_found` | boolean: boolean validado → value, incluindo false |
| v4 | `identification.visitor_id` | str | `identity_observations` | `visitor_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `incognito` | bool | `signal_observations` | `incognito` | boolean: boolean validado → value, incluindo false |
| v4 | `ip_address` | str | `network_observations` | `ip_address` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `ip_blocklist.attack_source` | bool | `signal_observations` | `ip_blocklist.attack_source` | boolean: boolean validado → value, incluindo false |
| v4 | `ip_blocklist.email_spam` | bool | `signal_observations` | `ip_blocklist.email_spam` | boolean: boolean validado → value, incluindo false |
| v4 | `ip_blocklist.tor_node` | bool | `signal_observations` | `tor` | boolean: boolean validado → value, incluindo false |
| v4 | `ip_info.v4.address` | str | `network_observations` | `v4.address` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `ip_info.v4.asn` | str | `network_observations` | `v4.asn` | asn: string numérica validada → value |
| v4 | `ip_info.v4.asn_name` | str | `network_observations` | `v4.asn_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.asn_network` | str | `network_observations` | `v4.asn_network` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.asn_type` | str | `network_observations` | `v4.asn_type` | asn_type: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `ip_info.v4.datacenter_result` | bool | `network_observations` | `v4.datacenter_result` | boolean: boolean validado → value, incluindo false |
| v4 | `ip_info.v4.geolocation.accuracy_radius` | int | `geo_observations` | `v4.accuracy_radius` | nonnegative: número finito ≥ 0 → value |
| v4 | `ip_info.v4.geolocation.city_name` | str | `geo_observations` | `v4.city_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.geolocation.continent_code` | str | `geo_observations` | `v4.continent_code` | country_code: ISO em maiúsculas → value; etiqueta desconhecida restrita |
| v4 | `ip_info.v4.geolocation.continent_name` | str | `geo_observations` | `v4.continent_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.geolocation.country_code` | str | `geo_observations` | `v4.country_code` | country_code: ISO em maiúsculas → value; etiqueta desconhecida restrita |
| v4 | `ip_info.v4.geolocation.country_name` | str | `geo_observations` | `v4.country_name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.geolocation.latitude` | float | `geo_observations` | `v4.latitude` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.geolocation.longitude` | float | `geo_observations` | `v4.longitude` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.geolocation.postal_code` | str | `geo_observations` | `v4.postal_code` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.geolocation.subdivisions[].iso_code` | str | `geo_observations` | `v4.subdivisions[].iso_code` | subdivision_code: código normalizado → value; etiqueta desconhecida restrita |
| v4 | `ip_info.v4.geolocation.subdivisions[].name` | str | `geo_observations` | `v4.subdivisions[].name` | restricted: referência de escalar quando possível; conteúdo somente no artefato privado |
| v4 | `ip_info.v4.geolocation.timezone` | str | `geo_observations` | `v4.timezone` | timezone: timezone resolvido → value; inválido fica restrito |
| v4 | `linked_id` | str | `identifier_claim_observations` | `linked_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `os` | str | `device_observations` | `os` | os: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `os_version` | str | `device_observations` | `os_version` | version: versão em formato permitido → value; demais valores pendentes |
| v4 | `privacy_settings` | bool | `signal_observations` | `privacy_settings` | boolean: boolean validado → value, incluindo false |
| v4 | `proxy` | bool | `signal_observations` | `proxy` | boolean: boolean validado → value, incluindo false |
| v4 | `proxy_confidence` | str | `signal_observations` | `proxy.confidence` | confidence: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `proxy_ml_score` | float | `signal_observations` | `proxy.ml_score` | probability: número entre 0 e 1 → value |
| v4 | `rare_device` | bool | `signal_observations` | `rare_device` | boolean: boolean validado → value, incluindo false |
| v4 | `rare_device_percentile_bucket` | str | `signal_observations` | `rare_device.percentile_bucket` | percentile_bucket: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `replayed` | bool | `identity_observations` | `replayed` | boolean: boolean validado → value, incluindo false |
| v4 | `sdk.platform` | str | `event_observations` | `sdk.platform` | sdk_platform: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `sdk.version` | str | `event_observations` | `sdk.version` | version: versão em formato permitido → value; demais valores pendentes |
| v4 | `source` | str | `event_observations` | `source` | source: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `suspect_score` | int | `signal_observations` | `suspect_score` | number: número finito → value, incluindo zero |
| v4 | `tags.event_id` | str | `identifier_claim_observations` | `cp_event_id` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `tags.page_path` | str | `context_claim_observations` | `tag.page_path` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `tags.page_url` | str | `context_claim_observations` | `tag.page_url` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `tags.referrer` | str | `context_claim_observations` | `tag.referrer` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `tampering` | bool | `signal_observations` | `tampering` | boolean: boolean validado → value, incluindo false |
| v4 | `tampering_confidence` | str | `signal_observations` | `tampering.confidence` | confidence: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `tampering_details.anomaly_score` | int | `signal_observations` | `tampering.anomaly_score` | probability: número entre 0 e 1 → value |
| v4 | `tampering_details.anti_detect_browser` | bool | `signal_observations` | `tampering.anti_detect_browser` | boolean: boolean validado → value, incluindo false |
| v4 | `tampering_ml_score` | float | `signal_observations` | `tampering.ml_score` | probability: número entre 0 e 1 → value |
| v4 | `timestamp` | int | `event_observations` | `timestamp` | clock: número validado ou ISO8601 → value; unidade preservada quando definida |
| v4 | `url` | str | `context_claim_observations` | `url` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `user_agent` | str | `device_observations` | `user_agent` | reference: HMAC contextual → reference; literal somente no artefato privado |
| v4 | `velocity.distinct_country.1_hour` | int | `velocity_observations` | `distinct_country.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_country.24_hours` | int | `velocity_observations` | `distinct_country.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_country.5_minutes` | int | `velocity_observations` | `distinct_country.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_ip.1_hour` | int | `velocity_observations` | `distinct_ip.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_ip.24_hours` | int | `velocity_observations` | `distinct_ip.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_ip.5_minutes` | int | `velocity_observations` | `distinct_ip.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_ip_by_linked_id.1_hour` | int | `velocity_observations` | `distinct_ip_by_linked_id.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_ip_by_linked_id.24_hours` | int | `velocity_observations` | `distinct_ip_by_linked_id.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_ip_by_linked_id.5_minutes` | int | `velocity_observations` | `distinct_ip_by_linked_id.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_linked_id.1_hour` | int | `velocity_observations` | `distinct_linked_id.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_linked_id.24_hours` | int | `velocity_observations` | `distinct_linked_id.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_linked_id.5_minutes` | int | `velocity_observations` | `distinct_linked_id.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_visitor_id_by_linked_id.1_hour` | int | `velocity_observations` | `distinct_visitor_id_by_linked_id.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_visitor_id_by_linked_id.24_hours` | int | `velocity_observations` | `distinct_visitor_id_by_linked_id.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.distinct_visitor_id_by_linked_id.5_minutes` | int | `velocity_observations` | `distinct_visitor_id_by_linked_id.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.events.1_hour` | int | `velocity_observations` | `events.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.events.24_hours` | int | `velocity_observations` | `events.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.events.5_minutes` | int | `velocity_observations` | `events.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.ip_events.1_hour` | int | `velocity_observations` | `ip_events.1_hour` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.ip_events.24_hours` | int | `velocity_observations` | `ip_events.24_hours` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `velocity.ip_events.5_minutes` | int | `velocity_observations` | `ip_events.5_minutes` | nonnegative_integer: inteiro seguro ≥ 0 → value |
| v4 | `virtual_machine` | bool | `signal_observations` | `virtual_machine` | boolean: boolean validado → value, incluindo false |
| v4 | `virtual_machine_ml_score` | float | `signal_observations` | `virtual_machine.ml_score` | probability: número entre 0 e 1 → value |
| v4 | `vpn` | bool | `signal_observations` | `vpn` | boolean: boolean validado → value, incluindo false |
| v4 | `vpn_confidence` | str | `signal_observations` | `vpn.confidence` | confidence: vocabulário permitido → value; etiqueta fora do vocabulário restrita |
| v4 | `vpn_methods.auxiliary_mobile` | bool | `signal_observations` | `vpn.methods.auxiliary_mobile` | boolean: boolean validado → value, incluindo false |
| v4 | `vpn_methods.ml_prediction` | bool | `signal_observations` | `vpn.methods.ml_prediction` | boolean: boolean validado → value, incluindo false |
| v4 | `vpn_methods.os_mismatch` | bool | `signal_observations` | `vpn.methods.os_mismatch` | boolean: boolean validado → value, incluindo false |
| v4 | `vpn_methods.public_vpn` | bool | `signal_observations` | `vpn.methods.public_vpn` | boolean: boolean validado → value, incluindo false |
| v4 | `vpn_methods.relay` | bool | `signal_observations` | `vpn.methods.relay` | boolean: boolean validado → value, incluindo false |
| v4 | `vpn_methods.timezone_mismatch` | bool | `signal_observations` | `vpn.methods.timezone_mismatch` | boolean: boolean validado → value, incluindo false |
| v4 | `vpn_ml_score` | float | `signal_observations` | `vpn.ml_score` | probability: número entre 0 e 1 → value |
| v4 | `vpn_origin_country` | str | `signal_observations` | `vpn.origin_country` | country_code: ISO em maiúsculas → value; etiqueta desconhecida restrita |
| v4 | `vpn_origin_timezone` | str | `signal_observations` | `vpn.origin_timezone` | timezone: timezone resolvido → value; inválido fica restrito |

## Filtros e uso pela IA: fronteiras diferentes

O explorer360 usa o catálogo `field_catalog` e sua flag filterable; filtros de estado e valor são capacidades distintas. Não presumir que path capturado equivale a operador permitido ou a literal recuperável: reference é HMAC, não IP/URL em claro.

O motor de episódios da Jornada, no `analytics/contract.ts` atual, aceita somente cinco campos: `device.device`, `signal.bot`, `signal.vpn`, `identity.confidence.score` e `campaign.reference`. Campanha vem da atribuição da chegada, não de todo payload FPJS. Logo, a profundidade de 226 paths preservados NÃO está disponível integralmente nos filtros do funil. Geografia, browser e demais dimensões exigem contratos e implementações delimitados antes de serem anunciados na Jornada. Essa lacuna não justifica automaticamente expandir a tarefa J005.

A IA conversacional recebe DTOs do motor autorizado; não recebe automaticamente o artefato bruto nem os 226 paths. A ferramenta explorer360 é outra superfície, com contrato e habilitação próprios. Materializações diárias 360 resumem eventos/chegadas; não são os episódios/coortes do funil.

## Extensões existentes fora do denominador observado

O extrator deriva descritores IPv6 a partir dos IPv4 conhecidos e acrescenta descritores v4 de last_seen_at e flags móveis. Existência dessas regras não aumenta o denominador medido de 226 nem prova representação real desses campos. Containers e availability absent também podem gerar observações adicionais. Não confundir paths, folhas, observações, snapshots e eventos.

## Rastreabilidade desta reconciliação

| Fonte | SHA256 do arquivo inspecionado |
| --- | --- |
| `lib/agrelli/fingerprint/360/catalog.ts` | `022ae25f5c067dde3fa8be47c96ec368ad6cb5bd36d75ced8aaaf27648ca9212` |
| `lib/agrelli/fingerprint/360/extract.ts` | `2ae6137ab9af5f187272dbac7250f424e4dd086f7100ebee9e8f3781d6f735f1` |
| `lib/agrelli/fingerprint/360/postgres.ts` | `6f6e5a95f1e5d409688109df98dbcbcc72000112a909e995d4415af1dfe4885e` |
| `supabase/migrations/20261002120000_0245_agrelli_fingerprint_360.sql` | `7dbeaa4893a3f7e7fd8a2489c7beda2f16f730fe4e403e2710175189dbc44883` |
| `docs/agrelli/fingerprint/catalogo-campos-360-2026-10-02.json` | `b4b8b18ecdbd23b89ed8a3504e4f2294a3df75dd11b6b95fcabb8cd99ab528a6` |
