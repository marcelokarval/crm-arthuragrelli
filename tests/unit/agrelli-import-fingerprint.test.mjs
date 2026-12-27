import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import {
  assertImportableBatch, enrichmentPatch, minimizeUrl, normalizeBatch, normalizeEvent, projectedAttributes
} from '../../scripts/agrelli-import-fingerprint-local.mjs';

const hmac = (kind, value) => createHash('sha256').update(JSON.stringify([kind, value])).digest('hex');

it('adapta V4 snake_case e legado camelCase sem confundir false com ausente', () => {
  const v4 = normalizeEvent({
    event_id: 'request-sintetico', timestamp: 1790000000000, identification: {
      visitor_id: 'visitor-sintetico', visitor_found: false, first_seen_at: 1788220800000,
      confidence: { score: 1 }
    },
    source: 'device', device: 'iPhone', os: 'iOS', browser_details: { browser_name: 'Facebook' },
    ip_info: { v4: { geolocation: { city_name: 'Miami', country_code: 'US', subdivisions: [{ iso_code: 'FL' }] } } },
    tags: { page_path: '/aplicacao-vsl-v2' }, vpn: { result: false }
  }, hmac, 'fingerprint:us');
  const legacy = normalizeEvent({ products: { identification: { data: {
    requestId: 'request-sintetico', visitorId: 'visitor-sintetico',
    time: '2026-09-01T00:00:00.000Z', visitorFound: false
  } } } }, hmac, 'fingerprint:us');
  expect(v4).toMatchObject({ page_path: '/aplicacao-vsl-v2', visitor_found: false, first_seen_at: new Date(1788220800000).toISOString(), geo_label: 'FL (US)', location: { country: 'US', subdivision: 'FL', city_quality: 'hashed' }, security: { vpn: false, proxy: null } });
  expect(v4.location.city_hmac).toMatch(/^city-[a-f0-9]{24}$/);
  expect(JSON.stringify(projectedAttributes(v4))).not.toContain('Miami');
  expect(legacy).toMatchObject({ visitor_found: false, security: { vpn: null, proxy: null } });
});

it('nega labels livres e atribuição quando page_path diverge de page_url', () => {
  const normalized = normalizeEvent({
    event_id: 'request-sintetico', timestamp: 1790000000000,
    identification: { visitor_id: 'visitor-sintetico', visitor_found: false, confidence: { score: 1 } },
    environment_id: 'Jane Doe', source: 'Jane Doe', device: 'Jane Doe', os: 'Jane Doe',
    browser_details: { browser_name: 'Jane Doe' },
    ip_info: { v4: { geolocation: { city_name: 'Jane Doe', country_code: 'US' } } },
    tags: { page_path: '/aplicacao-form-v2', page_url: 'https://example.invalid/aplicacao-vsl-v2?utm_source=meta&utm_campaign=Jane%20Doe' }
  }, hmac, 'fingerprint:us');
  expect(normalized).toMatchObject({ source: 'unknown', page_path: null, attribution: {}, page_attribution_quality: 'conflict', page_path_source: 'conflict', attribution_source: 'conflict' });
  expect(JSON.stringify(projectedAttributes(normalized))).not.toContain('Jane Doe');
});

it('só aceita versões numéricas curtas sem telefone nem sufixo textual na projeção', () => {
  const base = {
    event_id: 'request-sintetico', timestamp: 1790000000000,
    identification: { visitor_id: 'visitor-sintetico', confidence: { score: 1, version: '1-Jane.Doe' } },
    device: 'iPhone', os: 'iOS', os_version: '5511999999999',
    browser_details: { browser_name: 'Facebook', browser_major_version: '1-Jane.Doe' },
    sdk: { platform: 'js', version: '1-Jane.Doe' }
  };
  const invalid = normalizeEvent(base, hmac, 'fingerprint:us');
  expect(invalid).toMatchObject({ device: { os_version: null, browser_version: null }, sdk_version: null, confidence_version: null });
  expect(JSON.stringify(projectedAttributes(invalid))).not.toContain('5511999999999');
  expect(JSON.stringify(projectedAttributes(invalid))).not.toContain('Jane.Doe');
  const valid = normalizeEvent({ ...base, os_version: '26.6.2', browser_details: { ...base.browser_details, browser_major_version: '579' }, sdk: { ...base.sdk, version: '3.12.15' } }, hmac, 'fingerprint:us');
  expect(valid).toMatchObject({ device: { os_version: '26.6.2', browser_version: '579' }, sdk_version: '3.12.15' });
});

it('não persiste UTM livre/PII e falha fechada em lote incompatível', () => {
  const minimized = minimizeUrl('https://example.invalid/aplicacao-vsl-v2?utm_source=Meta&utm_campaign=nome%40example.invalid&fbclid=cru', hmac);
  expect(minimized.attribution.utm_source).toBe('meta');
  expect(minimized.attribution.utm_campaign).toMatch(/^campaign-[a-f0-9]{24}$/);
  expect(JSON.stringify(minimized)).not.toContain('nome@example.invalid');
  expect(JSON.stringify(minimized)).not.toContain('fbclid');
  const batch = normalizeBatch([{ event_id: 'incompleto', timestamp: 1790000000000 }], hmac, 'fingerprint:us');
  expect(batch.rejected).toBe(1);
  expect(() => assertImportableBatch(batch)).toThrow('fingerprint_incompatible_event_shape');
});

it('patch preenche página ausente e preserva false contra null', () => {
  expect(enrichmentPatch({ page_path: null, security: { vpn: null } }, { security: { vpn: false } }, '/aplicacao-vsl-v2'))
    .toEqual({ page_path: '/aplicacao-vsl-v2', security: { vpn: false } });
  expect(enrichmentPatch({ page_path: '/aplicacao-vsl-v2', security: { vpn: false } }, { security: { vpn: null } }, null))
    .toEqual({});
});

it('preserva sinais reais dos dois envelopes sem transportar valores livres', () => {
  const data = {
    requestId: 'request-fixture', visitorId: 'visitor-fixture',
    time: '2026-09-01T00:00:00.000Z', environmentId: 'fixture',
    confidence: { score: 0, revision: 'v1.1' }, replayed: false,
    sdk: { platform: 'js', version: '3.12.1' },
    firstSeenAt: { global: '2026-08-01T00:00:00.000Z', subscription: '2026-08-02T00:00:00.000Z' },
    lastSeenAt: { global: null, subscription: null },
    tag: { page_path: '/aplicacao-vsl-v2', page_url: 'https://example.invalid/aplicacao-vsl-v2?utm_source=meta' }
  };
  const legacy = normalizeEvent({ products: {
    identification: { data }, suspectScore: { data: { result: 0 } },
    ipInfo: { data: { v4: { asn: { type: 'isp' } } } },
    botd: { data: { bot: { result: 'notDetected' } } }
  } }, hmac, 'fingerprint:us');
  expect(legacy).toMatchObject({ confidence: 0, confidence_version: 'v1.1', replayed: false,
    sdk_version: '3.12.1', first_seen_at: data.firstSeenAt.subscription,
    provider_seen: { first: data.firstSeenAt, last: data.lastSeenAt },
    security: { bot: 'notDetected', suspect_score: 0 }, network: { asn_type: 'isp' },
    page_path_source: 'client_tag_path', attribution_source: 'client_tag_url' });
  const modern = normalizeEvent({ event_id: data.requestId, timestamp: Date.parse(data.time),
    environment_id: 'fixture', identification: { visitor_id: data.visitorId,
      confidence: { score: 0, version: 'v1.1' }, first_seen_at: Date.parse(data.firstSeenAt.subscription) },
    sdk: data.sdk, replayed: false, bot: 'not_detected', suspect_score: 0,
    ip_info: { v4: { asn_type: 'isp' } }, tags: data.tag
  }, hmac, 'fingerprint:us');
  expect(modern.request).toBe(legacy.request);
  expect(modern.visitor).toBe(legacy.visitor);
  expect(modern.security).toEqual(legacy.security);
  expect(modern.confidence_version).toBe('v1.1');
  expect(modern.provider_seen.first).toEqual({ provider: data.firstSeenAt.subscription });
  expect(projectedAttributes(legacy).provider_seen.first.global).toBe(data.firstSeenAt.global);
});

it('tags legadas conflitantes não colam atribuição numa página diferente', () => {
  const normalized = normalizeEvent({ products: { identification: { data: {
    requestId: 'r', visitorId: 'v', time: '2026-09-01T00:00:00.000Z',
    tag: { page_path: '/aplicacao-form-v2', page_url: 'https://example.invalid/aplicacao-vsl-v2?utm_source=meta' }
  } } } }, hmac, 'fingerprint:us');
  expect(normalized.page_path).toBeNull();
  expect(normalized.attribution).toEqual({});
  expect(normalized.page_attribution_quality).toBe('conflict');
});

it('legado e V4 do mesmo evento preservam milissegundos e a mesma identidade', () => {
  const timestamp = Date.parse('2026-09-01T00:00:00.428Z');
  const legacy = { products: { identification: { data: {requestId:'same-event',visitorId:'same-browser',time:'2026-09-01T00:00:00Z',timestamp} } } };
  const modern = {event_id:'same-event',timestamp,identification:{visitor_id:'same-browser'}};
  const a = normalizeEvent(legacy,hmac,'fixture');
  const b = normalizeEvent(modern,hmac,'fixture');
  expect(a.request).toBe(b.request); expect(a.visitor).toBe(b.visitor);
  expect(a.occurred_at).toBe('2026-09-01T00:00:00.428Z'); expect(a.occurred_at).toBe(b.occurred_at);
  expect(normalizeEvent({...legacy.products.identification.data,timestamp:timestamp+2000},hmac,'fixture')).toBeNull();
});
