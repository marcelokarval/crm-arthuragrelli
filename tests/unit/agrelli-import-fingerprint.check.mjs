import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { assertImportableBatch, enrichmentPatch, minimizedDigest, minimizeUrl, normalizeBatch, normalizeEvent, persistEvent, projectedAttributes } from '../../scripts/agrelli-import-fingerprint-local.mjs';

const hmac = (kind, value) => createHash('sha256').update(JSON.stringify([kind, value])).digest('hex');

const v4 = () => ({
  event_id: 'synthetic-request',
  timestamp: 1790000000000,
  source: 'device',
  environment_id: 'synthetic-environment',
  sdk: { platform: 'js', version: '4.0' },
  replayed: false,
  identification: {
    visitor_id: 'synthetic-visitor',
    confidence: { score: 1, version: 'v4' },
    visitor_found: false,
    first_seen_at: 1788220800000
  },
  tags: {
    page_path: '/aplicacao-vsl-v2',
    page_url: 'https://example.invalid/aplicacao-vsl-v2?utm_source=meta&utm_campaign=Campanha%20Segura&utm_content=Video_07&fbclid=raw-click-id',
    referrer: 'https://private.invalid/referrer'
  },
  ip_address: '192.0.2.1',
  user_agent: 'synthetic-private-user-agent',
  device: 'iPhone',
  os: 'iOS',
  os_version: '18',
  browser_details: { browser_name: 'Facebook', browser_major_version: '4' },
  ip_info: { v4: {
    address: '192.0.2.1',
    geolocation: { city_name: 'Miami', subdivisions: [{ iso_code: 'FL', name: 'Florida' }], country_code: 'US', postal_code: '00000', latitude: 25, longitude: -80 },
    asn_type: 'hosting', datacenter_result: true, asn_network: '192.0.2.0/24'
  } },
  bot: { result: 'notDetected' },
  proxy: { result: false },
  vpn: { result: false },
  suspect_score: 3,
  velocity: { synthetic: { _5m: 8 } }
});

test('V4 snake_case é aceito e só projeta contexto técnico minimizado', () => {
  const normalized = normalizeEvent(v4(), hmac, 'fingerprint:us');
  assert.ok(normalized);
  assert.equal(normalized.page_path, '/aplicacao-vsl-v2');
  assert.equal(normalized.occurred_at, new Date(1790000000000).toISOString());
  assert.equal(normalized.first_seen_at, new Date(1788220800000).toISOString());
  assert.match(normalized.environment, /^fingerprint:us:env-[a-f0-9]{24}$/);
  assert.equal(normalized.page_path_source, 'client_tag_path');
  assert.equal(normalized.attribution_source, 'client_tag_url');
  assert.equal(normalized.page_attribution_quality, 'coherent');
  assert.equal(normalized.visitor_found, false);
  assert.equal(normalized.replayed, false);
  assert.equal(normalized.security.proxy, false);
  assert.equal(normalized.security.vpn, false);
  assert.equal(normalized.security.suspect_score, 3);
  assert.equal(normalized.network.asn_type, 'hosting');
  assert.equal(normalized.network.datacenter, true);
  assert.equal(normalized.geo_label, 'FL (US)');
  assert.match(normalized.location.city_hmac, /^city-[a-f0-9]{24}$/);
  assert.equal(normalized.location.country, 'US');
  assert.equal(normalized.location.subdivision, 'FL');
  assert.equal(normalized.attribution.utm_source, 'meta');
  assert.match(normalized.attribution.utm_campaign, /^campaign-[a-f0-9]{24}$/);
  assert.match(normalized.attribution.utm_content, /^creative-[a-f0-9]{24}$/);
  assert.equal(normalized.attribution.utm_campaign_quality, 'hashed');
  const projection = JSON.stringify(normalized);
  for (const forbidden of ['192.0.2.1', 'raw-click-id', 'private.invalid', 'synthetic-private-user-agent', '00000', 'velocity', 'latitude', 'Miami', 'Florida']) {
    assert.equal(projection.includes(forbidden), false, forbidden);
  }
});

test('labels livres não viram nome de pessoa e página/URL divergentes falham fechadas', () => {
  const raw = v4();
  raw.source = 'Jane Doe';
  raw.environment_id = 'Jane Doe';
  raw.device = 'Jane Doe';
  raw.os = 'Jane Doe';
  raw.browser_details.browser_name = 'Jane Doe';
  raw.ip_info.v4.geolocation.city_name = 'Jane Doe';
  raw.ip_info.v4.geolocation.country_code = 'US';
  raw.tags.page_path = '/aplicacao-form-v2';
  const normalized = normalizeEvent(raw, hmac, 'fingerprint:us');
  assert.ok(normalized);
  assert.equal(normalized.source, 'unknown');
  assert.equal(normalized.device.model, 'Dispositivo Desconhecido');
  assert.equal(normalized.device.os, null);
  assert.equal(normalized.device.browser, null);
  assert.equal(normalized.page_path, null);
  assert.deepEqual(normalized.attribution, {});
  assert.equal(normalized.page_attribution_quality, 'conflict');
  assert.equal(normalized.page_path_source, 'conflict');
  assert.equal(normalized.attribution_source, 'conflict');
  assert.equal(JSON.stringify(normalized).includes('Jane Doe'), false);
  assert.equal(JSON.stringify(projectedAttributes(normalized)).includes('Jane Doe'), false);
  assert.equal(normalizeEvent({ ...v4(), identification: { ...v4().identification, first_seen_at: { subscription: '2026-09-01T00:00:00Z' } } }, hmac, 'fingerprint:us'), null);
});

test('versões numéricas curtas passam; telefone e sufixo textual não entram na projeção', () => {
  const valid = v4();
  valid.os_version = '26.6.2';
  valid.browser_details.browser_major_version = '579';
  valid.sdk.version = '3.12.15';
  const accepted = normalizeEvent(valid, hmac, 'fingerprint:us');
  assert.equal(accepted.device.os_version, '26.6.2');
  assert.equal(accepted.device.browser_version, '579');
  assert.equal(accepted.sdk_version, '3.12.15');

  const invalid = v4();
  invalid.os_version = '5511999999999';
  invalid.browser_details.browser_major_version = '1-Jane.Doe';
  invalid.sdk.version = '1-Jane.Doe';
  invalid.identification.confidence.version = '1-Jane.Doe';
  const rejected = normalizeEvent(invalid, hmac, 'fingerprint:us');
  assert.ok(rejected);
  assert.equal(rejected.device.os_version, null);
  assert.equal(rejected.device.browser_version, null);
  assert.equal(rejected.sdk_version, null);
  assert.equal(rejected.confidence_version, null);
  assert.equal(rejected.device_label, 'iPhone · iOS · (Facebook)');
  const projection = JSON.stringify(projectedAttributes(rejected));
  assert.equal(projection.includes('5511999999999'), false);
  assert.equal(projection.includes('Jane.Doe'), false);
});

test('envelope legado camelCase continua aceito sem trocar transporte', () => {
  const raw = { products: {
    identification: { data: {
      requestId: 'synthetic-request', visitorId: 'synthetic-visitor', time: '2026-09-01T00:00:00.000Z',
      url: 'https://example.invalid/aplicacao-form-v2?utm_source=meta', visitorFound: false,
      confidence: { score: 0.98 }, browserDetails: { device: 'iPhone', os: 'iOS', browserName: 'Safari' }
    } },
    ipInfo: { data: { v4: { geolocation: { city: { name: 'Miami' }, country: { code: 'US' } } } } },
    vpn: { data: { result: false } }
  } };
  const normalized = normalizeEvent(raw, hmac, 'fingerprint:us');
  assert.ok(normalized);
  assert.equal(normalized.page_path, '/aplicacao-form-v2');
  assert.equal(normalized.page_path_source, 'provider_event_url');
  assert.equal(normalized.device.browser, 'Safari');
  assert.equal(normalized.visitor_found, false);
  assert.equal(normalized.security.bot, null);
  assert.equal(normalized.security.vpn, false);
});

test('shape inválido não se converte em fato e URL com PII vira HMAC, não texto cru', () => {
  assert.equal(normalizeEvent({ event_id: 'synthetic-request', timestamp: 1790000000000 }, hmac, 'fingerprint:us'), null);
  assert.equal(normalizeEvent({ ...v4(), timestamp: Number.MAX_SAFE_INTEGER }, hmac, 'fingerprint:us'), null);
  assert.equal(normalizeEvent({ requestId: 'synthetic-request', visitorId: 'synthetic-visitor', time: 1790000000000 }, hmac, 'fingerprint:us'), null);
  const minimized = minimizeUrl('https://example.invalid/pessoa@example.com?utm_source=pessoa%40example.com&utm_term=5511999999999&fbclid=raw-click-id', hmac);
  assert.match(minimized.page_path, /^\/path-[a-f0-9]{16}$/);
  assert.match(minimized.attribution.utm_source, /^source-[a-f0-9]{24}$/);
  assert.match(minimized.attribution.utm_term, /^term-[a-f0-9]{24}$/);
  assert.equal(JSON.stringify(minimized).includes('pessoa@example.com'), false);
  assert.equal(JSON.stringify(minimized).includes('5511999999999'), false);
  assert.equal(JSON.stringify(minimized).includes('raw-click-id'), false);
});

test('lote parcial ou incompatível falha visivelmente antes de gravar', () => {
  const invalid = { event_id: 'synthetic-request', timestamp: 1790000000000 };
  const batch = normalizeBatch([v4(), invalid], hmac, 'fingerprint:us');
  assert.equal(batch.events.length, 1);
  assert.equal(batch.rejected, 1);
  assert.throws(() => assertImportableBatch(batch), /fingerprint_incompatible_event_shape/);
  assert.throws(() => assertImportableBatch(normalizeBatch([v4()], hmac, 'fingerprint:us', true)), /fingerprint_pagination_incomplete/);
});

test('UTM livre é pseudonimizada; source/medium têm vocabulário fechado', () => {
  const minimized = minimizeUrl('https://example.invalid/aplicacao-vsl-v2?utm_source=Meta&utm_medium=paid_social&utm_campaign=Pessoa%20Sintetica&utm_content=nome%40example.invalid&utm_term=nome&utm_id=123456789', hmac);
  assert.equal(minimized.attribution.utm_source, 'meta');
  assert.equal(minimized.attribution.utm_source_quality, 'known');
  assert.equal(minimized.attribution.utm_medium, 'paid_social');
  assert.equal(minimized.attribution.utm_medium_quality, 'known');
  assert.match(minimized.attribution.utm_campaign, /^campaign-[a-f0-9]{24}$/);
  assert.match(minimized.attribution.utm_content, /^creative-[a-f0-9]{24}$/);
  assert.match(minimized.attribution.utm_term, /^term-[a-f0-9]{24}$/);
  assert.match(minimized.attribution.utm_id, /^utm-[a-f0-9]{24}$/);
  assert.equal(JSON.stringify(minimized).includes('Pessoa Sintetica'), false);
  assert.equal(JSON.stringify(minimized).includes('nome@example.invalid'), false);
});

test('patch distingue false de ausente e digest canônico independe de ordem das chaves', () => {
  assert.deepEqual(enrichmentPatch({ security: { vpn: null } }, { security: { vpn: false } }, null), { security: { vpn: false } });
  assert.deepEqual(enrichmentPatch({ security: { vpn: false } }, { security: { vpn: null } }, null), {});
  assert.equal(minimizedDigest({ a: 1, nested: { b: false, a: null } }, 'tenant'), minimizedDigest({ nested: { a: null, b: false }, a: 1 }, 'tenant'));
});

test('A → B → A preserva base, emite uma revisão e não duplica visita', async () => {
  const rows = { sources: [], event: null, observations: [], patches: [] };
  const client = { async query(sql, values) {
    if (sql.startsWith('select id,source_revision,content_sha256')) return { rows: [...rows.sources] };
    if (sql.startsWith('insert into agrelli_source.source_records')) {
      const id = 'source-' + (rows.sources.length + 1);
      rows.sources.push({ id, source_revision: values[3], content_sha256: values[4] });
      return { rows: [{ id }] };
    }
    if (sql.startsWith('select agrelli_identity.upsert_visitor_v1')) return { rows: [{ id: 'technical-visitor' }] };
    if (sql.startsWith('insert into agrelli_identity.fingerprint_observations')) {
      rows.observations.push({ source: values[2], replayed: values[7], confidence: values[8] });
      return { rows: [] };
    }
    if (sql.startsWith('insert into agrelli_journey.events')) {
      rows.event = { id: 'journey-1', source: values[1], page_path: values[7], attributes: JSON.parse(values[8]) };
      return { rows: [] };
    }
    if (sql.startsWith('select id,page_path,attributes from agrelli_journey.events')) return { rows: rows.event ? [rows.event] : [] };
    if (sql.startsWith('select revision,attributes_patch from agrelli_journey.enrichment_revisions')) return { rows: rows.patches };
    if (sql.startsWith('insert into agrelli_journey.enrichment_revisions')) {
      rows.patches.push({ revision: values[3], attributes_patch: JSON.parse(values[4]), source: values[2] });
      return { rows: [] };
    }
    throw new Error('SQL não simulado: ' + sql);
  } };
  const base = normalizeEvent({ ...v4(), tags: {}, url: undefined }, hmac, 'fingerprint:us');
  const enrichedRaw = v4();
  enrichedRaw.replayed = true;
  enrichedRaw.identification.visitor_found = true;
  enrichedRaw.identification.confidence.score = 0.9;
  const enriched = normalizeEvent(enrichedRaw, hmac, 'fingerprint:us');
  assert.ok(base && enriched);
  const received = '2026-09-26T00:00:00.000Z';
  assert.equal(await persistEvent(client, base, 'tenant-synthetic', 'fingerprint:us', received), 'created');
  assert.equal(await persistEvent(client, enriched, 'tenant-synthetic', 'fingerprint:us', received), 'enriched');
  assert.equal(await persistEvent(client, base, 'tenant-synthetic', 'fingerprint:us', received), 'duplicate');
  assert.equal(await persistEvent(client, enriched, 'tenant-synthetic', 'fingerprint:us', received), 'duplicate');
  assert.equal(rows.sources.length, 2);
  assert.deepEqual(rows.sources.map(row => row.source_revision), [1, 2]);
  assert.equal(rows.event.page_path, null);
  assert.equal(rows.event.source, rows.sources[0].id);
  assert.equal(rows.observations.length, 1);
  assert.equal(rows.observations[0].replayed, false);
  assert.equal(rows.observations[0].confidence, 1);
  assert.equal(rows.patches.length, 1);
  assert.equal(rows.patches[0].attributes_patch.page_path, '/aplicacao-vsl-v2');
  assert.match(rows.patches[0].attributes_patch.utm_campaign, /^campaign-[a-f0-9]{24}$/);
  assert.deepEqual(rows.patches[0].attributes_patch.identity_signal, { visitor_found: true, confidence: 0.9, replayed: true });
  assert.equal(rows.patches[0].source, rows.sources[1].id);
});
