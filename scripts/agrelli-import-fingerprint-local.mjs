#!/usr/bin/env node
/**
 * Importador local de Eventos Fingerprint — janela de 7 dias com atribuição minimizada
 * node --env-file=.env.local scripts/agrelli-import-fingerprint-local.mjs [--apply-local] --tenant=<uuid>
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { parseEnv } from 'node:util';
import { createHmac, createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { z } from 'zod';
import { buildFingerprintContext } from '../lib/agrelli/fingerprint/event-model.mjs';

export function localConfig(raw) {
  const u = new URL(raw);
  if (!['postgres:', 'postgresql:'].includes(u.protocol) || !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname) || u.search) {
    throw new Error('local_numeric_loopback_required');
  }
  return { connectionString: u.href, connectionTimeoutMillis: 5000, statement_timeout: 30000 };
}

const legacyEventSchema = z.object({
  environmentId: z.string().min(1).max(128).optional(),
  requestId: z.string().min(1).max(256),
  visitorId: z.string().min(1).max(512),
  time: z.string().datetime(),
  timestamp: z.number().int().nonnegative().max(8_640_000_000_000_000).optional(),
  url: z.string().max(8192).optional(),
  visitorFound: z.boolean().optional(),
  confidence: z.object({ score: z.number().min(0).max(1) }).optional()
});

const v4EventSchema = z.object({
  event_id: z.string().min(1).max(256),
  timestamp: z.number().int().nonnegative().max(8_640_000_000_000_000),
  environment_id: z.string().min(1).max(128).optional(),
  identification: z.object({
    visitor_id: z.string().min(1).max(512),
    visitor_found: z.boolean().optional(),
    first_seen_at: z.number().int().nonnegative().max(8_640_000_000_000_000).nullable().optional(),
    confidence: z.object({ score: z.number().min(0).max(1), version: z.string().max(80).optional() }).optional()
  })
});

const safeSegments = new Set([
  '', 'cp', 'aplicacao', 'application', 'obrigado', 'thank-you', 'vsl', 'video', 'form', 'lp', 'mentoria', 'home',
  'aplicacao-vsl-v2', 'aplicacao-form-v2', 'aplicacao-vsl-v3', 'aplicacao-form-v3', 'inscrever-wh-td-v1', 'checkout-wh'
]);

const knownDevices = new Map([
  ['iphone', 'iPhone'], ['ipad', 'iPad'], ['android', 'Android'], ['desktop', 'Desktop']
]);
const knownOS = new Map([
  ['ios', 'iOS'], ['android', 'Android'], ['windows', 'Windows'], ['mac os x', 'Mac OS X'],
  ['macos', 'macOS'], ['linux', 'Linux'], ['chrome os', 'Chrome OS']
]);
const knownBrowsers = new Map([
  ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['chrome', 'Chrome'], ['safari', 'Safari'],
  ['mobile safari', 'Mobile Safari'], ['firefox', 'Firefox'], ['edge', 'Edge'],
  ['samsung internet', 'Samsung Internet'], ['tiktok', 'TikTok'], ['opera', 'Opera']
]);
const knownEventSources = new Map([['device', 'device'], ['edge', 'edge']]);
const knownSdkPlatforms = new Map([['js', 'js'], ['web', 'web'], ['ios', 'ios'], ['android', 'android']]);
const knownAsnTypes = new Map([
  ['hosting', 'hosting'], ['isp', 'isp'], ['residential', 'residential'], ['business', 'business'],
  ['education', 'education'], ['government', 'government']
]);
const knownBotResults = new Map([
  ['notdetected', 'notDetected'], ['not_detected', 'notDetected'], ['good', 'good'], ['bad', 'bad']
]);

function closedLabel(raw, vocabulary) {
  return typeof raw === 'string' ? vocabulary.get(raw.trim().toLowerCase()) ?? null : null;
}

function safeVersion(raw) {
  return typeof raw === 'string' && /^\d{1,4}(?:\.\d{1,4}){0,3}$/.test(raw)
    ? raw : null;
}

// Versão do modelo de confiança; o fornecedor usa o prefixo v.
function confidenceVersion(raw) {
  return typeof raw === 'string' && /^v?\d{1,4}(?:\.\d{1,4}){0,3}$/.test(raw) ? raw : null;
}

function countryCode(raw) {
  const value = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return /^[A-Z]{2}$/.test(value) ? value : null;
}

function subdivisionCode(raw) {
  const value = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return /^[A-Z]{1,3}(?:-[A-Z0-9]{1,3})?$/.test(value) ? value : null;
}

const knownSources = new Set(['meta', 'facebook', 'instagram', 'google', 'youtube', 'direct', 'organic', 'referral']);
const knownMediums = new Set(['paid', 'paid_social', 'cpc', 'organic', 'social', 'email', 'referral', 'none']);

function closedAttribution(raw, known, hmac, kind) {
  const normalized = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return known.has(normalized)
    ? { value: normalized, quality: 'known' }
    : { value: kind + '-' + hmac('attribution:' + kind, raw).slice(0, 24), quality: 'hashed' };
}

function minimizePath(raw, hmac) {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//')) return null;
  const path = raw.split(/[?#]/, 1)[0];
  return path.split('/').slice(0, 12)
    .map(segment => safeSegments.has(segment.toLowerCase()) ? segment.toLowerCase() : 'path-' + hmac('path', segment).slice(0, 16))
    .join('/').slice(0, 512);
}

export function minimizeUrl(raw, hmac) {
  try {
    const u = new URL(raw);
    if (!['https:', 'http:'].includes(u.protocol)) return { page_path: null, attribution: {} };
    const page_path = minimizePath(u.pathname, hmac);
    
    const attribution = {};
    const rawCamp = u.searchParams.get('utm_campaign');
    const rawSource = u.searchParams.get('utm_source');
    const rawMedium = u.searchParams.get('utm_medium');
    const rawContent = u.searchParams.get('utm_content');
    const rawTerm = u.searchParams.get('utm_term');
    const utmId = u.searchParams.get('utm_id');

    if (rawCamp) {
      attribution.utm_campaign = 'campaign-' + hmac('attribution:campaign', rawCamp).slice(0, 24);
      attribution.utm_campaign_quality = 'hashed';
    }
    if (rawSource) {
      const source = closedAttribution(rawSource, knownSources, hmac, 'source');
      attribution.utm_source = source.value;
      attribution.utm_source_quality = source.quality;
    }
    if (rawMedium) {
      const medium = closedAttribution(rawMedium, knownMediums, hmac, 'medium');
      attribution.utm_medium = medium.value;
      attribution.utm_medium_quality = medium.quality;
    }
    if (rawContent) {
      attribution.utm_content = 'creative-' + hmac('attribution:content', rawContent).slice(0, 24);
      attribution.utm_content_quality = 'hashed';
    }
    if (rawTerm) {
      attribution.utm_term = 'term-' + hmac('attribution:term', rawTerm).slice(0, 24);
      attribution.utm_term_quality = 'hashed';
    }
    if (utmId) {
      attribution.utm_id = 'utm-' + hmac('attribution:utm_id', utmId).slice(0, 24);
      attribution.utm_id_quality = 'hashed';
    }

    return { page_path, attribution };
  } catch {
    return { page_path: null, attribution: {} };
  }
}

function boolResult(value) {
  if (typeof value === 'boolean') return value;
  return typeof value?.result === 'boolean' ? value.result : null;
}

function botResult(value) {
  const result = value?.bot?.result ?? value?.result ?? value;
  return closedLabel(result, knownBotResults);
}

function parseFirstSeen(value) {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 8_640_000_000_000_000) {
    return new Date(value).toISOString();
  }
  if (typeof value !== 'string' || !z.string().datetime().safeParse(value).success) return null;
  return value;
}

export function normalizeEvent(raw, hmac, environment) {
  const legacy = raw?.products?.identification?.data ?? raw;
  const v4 = raw?.event_id !== undefined;
  const result = v4 ? v4EventSchema.safeParse(raw) : legacyEventSchema.safeParse(legacy);
  if (!result.success) return null;
  const d = result.data;
  const environmentId = v4 ? d.environment_id : d.environmentId;
  // ID do environment também é texto livre externo; preservar distinção sem texto cru.
  const providerEnvironment = environmentId ? environment + ':env-' + hmac('environment', environmentId).slice(0, 24) : environment;
  const request = hmac('request', providerEnvironment + ':' + (v4 ? d.event_id : d.requestId));
  const visitor = hmac('visitor', providerEnvironment + ':' + (v4 ? d.identification.visitor_id : d.visitorId));
  // O legado fornece time com precisão de segundos e timestamp em milissegundos.
  // Preservar a precisão do provider evita conflito artificial com a representação V4.
  if (!v4 && d.timestamp !== undefined && Math.floor(d.timestamp / 1000) !== Math.floor(Date.parse(d.time) / 1000)) return null;
  const occurredAt = new Date(v4 ? d.timestamp : (d.timestamp ?? Date.parse(d.time))).toISOString();
  const identification = v4 ? d.identification : d;
  const providerIdentification = v4 ? raw.identification : legacy;
  const tags = v4 ? raw.tags : legacy.tag;
  const sdk = v4 ? raw.sdk : legacy.sdk;
  const firstSeen = v4
    ? { provider: parseFirstSeen(d.identification.first_seen_at) }
    : { global: parseFirstSeen(legacy.firstSeenAt?.global), subscription: parseFirstSeen(legacy.firstSeenAt?.subscription) };
  const lastSeen = v4
    ? { provider: parseFirstSeen(raw.identification?.last_seen_at) }
    : { global: parseFirstSeen(legacy.lastSeenAt?.global), subscription: parseFirstSeen(legacy.lastSeenAt?.subscription) };

  // V4 e envelope legado têm nomes/caminhos distintos; nenhum dado bruto entra na projeção.
  const browserDetails = v4 ? (raw.browser_details || {}) : (legacy.browserDetails || {});
  const ipInfo = v4 ? (raw.ip_info?.v4 || raw.ip_info?.v6 || {}) : (raw?.products?.ipInfo?.data?.v4 || raw?.products?.ipInfo?.data?.v6 || {});
  const geo = ipInfo.geolocation || {};
  const botd = v4 ? raw.bot : raw?.products?.botd?.data;
  const vpn = v4 ? raw.vpn : raw?.products?.vpn?.data;
  const proxy = v4 ? raw.proxy : raw?.products?.proxy?.data;

  const devModel = closedLabel(v4 ? raw.device : browserDetails.device, knownDevices) || 'Dispositivo Desconhecido';
  const os = closedLabel(v4 ? raw.os : browserDetails.os, knownOS);
  const osVersion = safeVersion(v4 ? raw.os_version : browserDetails.osVersion);
  const browser = closedLabel(v4 ? browserDetails.browser_name : browserDetails.browserName, knownBrowsers);
  const browserVersion = safeVersion(v4 ? browserDetails.browser_major_version : browserDetails.browserMajorVersion);
  const osPart = os ? `${os}${osVersion ? ' ' + osVersion : ''}` : '';
  const browserPart = browser ? `${browser}${browserVersion ? ' ' + browserVersion : ''}` : '';
  const device_label = [devModel, osPart, browserPart ? `(${browserPart})` : ''].filter(Boolean).join(' · ') || 'Dispositivo Desconhecido';

  const cityName = v4 ? geo.city_name ?? geo.city?.name : geo.city?.name;
  const cityHmac = typeof cityName === 'string' && cityName.length > 0 && cityName.length <= 120
    ? 'city-' + hmac('geo:city', cityName).slice(0, 24) : null;
  const subdivision = subdivisionCode(geo.subdivisions?.[0]?.iso_code ?? geo.subdivisions?.[0]?.isoCode);
  const country = countryCode(v4 ? geo.country_code ?? geo.country?.code : geo.country?.code);
  const geo_label = subdivision && country ? `${subdivision} (${country})` : (country || 'Localização Desconhecida');

  const suspectScore = v4 ? raw.suspect_score : raw?.products?.suspectScore?.data?.result;
  const security = {
    bot: botResult(botd),
    proxy: boolResult(proxy),
    vpn: boolResult(vpn),
    suspect_score: Number.isSafeInteger(suspectScore) && suspectScore >= 0 ? suspectScore : null
  };

  const rawUrl = tags?.page_url || (v4 ? raw.url : d.url);
  const minimized = minimizeUrl(rawUrl, hmac);
  const taggedPath = minimizePath(tags?.page_path, hmac);
  const hasTagPath = tags?.page_path != null;
  const hasUrl = typeof rawUrl === 'string' && rawUrl.length > 0;
  // Não colar UTM da página A na página B se client tags divergirem.
  const pathConflict = Boolean(hasTagPath && hasUrl && (!taggedPath || !minimized.page_path || taggedPath !== minimized.page_path));
  const pagePath = pathConflict ? null : (taggedPath || minimized.page_path);
  const attribution = pathConflict ? {} : minimized.attribution;
  const pagePathSource = pathConflict ? 'conflict'
    : taggedPath ? 'client_tag_path' : (minimized.page_path ? (tags?.page_url ? 'client_tag_url' : 'provider_event_url') : 'unknown');
  const attributionSource = pathConflict ? 'conflict'
    : Object.keys(attribution).length ? (tags?.page_url ? 'client_tag_url' : 'provider_event_url') : 'unknown';
  const pageAttributionQuality = pathConflict ? 'conflict' : (pagePath ? 'coherent' : 'unknown');

  return {
    request,
    visitor,
    occurred_at: occurredAt,
    environment: providerEnvironment,
    visitor_found: v4 ? identification.visitor_found ?? null : identification.visitorFound ?? null,
    confidence: identification.confidence?.score ?? null,
    confidence_version: confidenceVersion(v4 ? providerIdentification.confidence?.version : providerIdentification.confidence?.revision),
    first_seen_at: v4 ? firstSeen.provider : firstSeen.subscription,
    provider_seen: { first: firstSeen, last: lastSeen },
    replayed: typeof (v4 ? raw.replayed : legacy.replayed) === 'boolean' ? (v4 ? raw.replayed : legacy.replayed) : null,
    source: closedLabel(raw.source, knownEventSources) || 'unknown',
    sdk_platform: closedLabel(sdk?.platform, knownSdkPlatforms),
    sdk_version: safeVersion(sdk?.version),
    page_path_source: pagePathSource,
    attribution_source: attributionSource,
    page_attribution_quality: pageAttributionQuality,
    device_label,
    geo_label,
    security,
    device: {
      model: devModel,
      os,
      os_version: osVersion,
      browser,
      browser_version: browserVersion
    },
    location: {
      city_hmac: cityHmac,
      city_quality: cityHmac ? 'hashed' : 'unknown',
      subdivision,
      country
    },
    network: {
      asn_type: closedLabel(v4 ? ipInfo.asn_type : ipInfo.asn?.type, knownAsnTypes),
      datacenter: boolResult(v4 ? ipInfo.datacenter_result : ipInfo.datacenter)
    },
    ...minimized,
    page_path: pagePath,
    attribution
  };
}

function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().filter(key => value[key] !== undefined)
      .map(key => JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

export function minimizedDigest(event, tenant) {
  return createHash('sha256').update(canonicalJson({ contract: 'fingerprint.minimized.v4', tenant, event })).digest('hex');
}

export function projectedAttributes(e) {
  return {
    provider_environment: e.environment,
    attribution: e.attribution,
    ...e.attribution,
    device_label: e.device_label,
    geo_label: e.geo_label,
    device: e.device,
    location: e.location,
    network: e.network,
    security: e.security,
    identity_signal: { visitor_found: e.visitor_found, confidence: e.confidence, replayed: e.replayed },
    source: e.source,
    sdk: { platform: e.sdk_platform, version: e.sdk_version },
    confidence_version: e.confidence_version,
    provider_seen: e.provider_seen,
    page_path_source: e.page_path_source,
    attribution_source: e.attribution_source,
    page_attribution_quality: e.page_attribution_quality,
    import_contract: 'fingerprint.minimized.v4'
  };
}

function mergePatch(base, patch) {
  const merged = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      merged[key] = mergePatch(merged[key] && typeof merged[key] === 'object' ? merged[key] : {}, value);
    } else {
      merged[key] = value;
    }
  }
  return merged;
}

export function enrichmentPatch(current, incoming, pagePath) {
  const patch = {};
  for (const [key, value] of Object.entries(incoming)) {
    if (value === null || value === undefined) continue; // ausente nunca apaga sinal conhecido
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = enrichmentPatch(current?.[key] || {}, value, null);
      if (Object.keys(nested).length) patch[key] = nested;
    } else if (current?.[key] !== value) {
      patch[key] = value; // correção nova é rastreada; digest antigo reaparecendo é no-op antes daqui
    }
  }
  if (pagePath && !current?.page_path) patch.page_path = pagePath;
  return patch;
}

export function normalizeBatch(rawEvents, hmac, environment, truncated = false) {
  const normalized = rawEvents.map(event => normalizeEvent(event, hmac, environment));
  return { events: normalized.filter(Boolean), rejected: normalized.filter(event => !event).length, truncated };
}

export function assertImportableBatch(batch) {
  if (batch.rejected) throw new Error('fingerprint_incompatible_event_shape');
  if (batch.truncated) throw new Error('fingerprint_pagination_incomplete');
}

export async function persistEvent(c, e, tenant, namespace, received) {
  const digest = minimizedDigest(e, tenant);
  const prior = (await c.query(
    "select id,source_revision,content_sha256 from agrelli_source.source_records where organization_id=$1 and namespace=$2 and object_type='fingerprint_event' and external_id_hmac=$3 order by source_revision for update",
    [tenant, namespace, e.request]
  )).rows;
  // A → B → A também é no-op: nunca aplicar de novo o snapshot antigo.
  if (prior.some(row => row.content_sha256 === digest)) return 'duplicate';

  const sourceRevision = prior.length ? Math.max(...prior.map(row => Number(row.source_revision))) + 1 : 1;
  const source = (await c.query(
    "insert into agrelli_source.source_records(organization_id,namespace,object_type,external_id_hmac,source_revision,content_sha256,occurred_at,received_at,imported_at,clock_quality,payload_class,import_mode) values($1,$2,'fingerprint_event',$3,$4,$5,$6,$7,$7,'provider_event','minimized',true) returning id",
    [tenant, namespace, e.request, sourceRevision, digest, e.occurred_at, received]
  )).rows[0];

  const visitor = (await c.query(
    "select agrelli_identity.upsert_visitor_v1($1,$2,$3,$4,'provider_event') id",
    [tenant, e.environment, e.visitor, e.occurred_at]
  )).rows[0];
  if (e.first_seen_at && Date.parse(e.first_seen_at) <= Date.parse(e.occurred_at)) {
    await c.query(
      "select agrelli_identity.upsert_visitor_v1($1,$2,$3,$4,'provider_first_seen')",
      [tenant, e.environment, e.visitor, e.first_seen_at]
    );
  }

  const attributes = projectedAttributes(e);
  if (!prior.length) {
    await c.query(
      "insert into agrelli_identity.fingerprint_observations(organization_id,visitor_identity_id,source_record_id,provider_environment,request_id_hmac,occurrence_id_hmac,observed_at,observation_kind,validation_state,visitor_found,replayed,confidence) values($1,$2,$3,$4,$5,$5,$6,'provider_event','verified',$7,$8,$9)",
      [tenant, visitor.id, source.id, e.environment, e.request, e.occurred_at, e.visitor_found, e.replayed, e.confidence]
    );
    await c.query(
      "insert into agrelli_journey.events(organization_id,source_record_id,visitor_identity_id,source_namespace,occurrence_id_hmac,event_type,occurred_at,received_at,page_path,trust,consent_state,attributes) values($1,$2,$3,$4,$5,'fingerprint_identified',$6,$7,$8,'provider_verified','unknown',$9::jsonb)",
      [tenant, source.id, visitor.id, namespace, e.request, e.occurred_at, received, e.page_path, JSON.stringify(attributes)]
    );
    return 'created';
  }

  const base = (await c.query(
    "select id,page_path,attributes from agrelli_journey.events where organization_id=$1 and source_namespace=$2 and occurrence_id_hmac=$3 and event_type='fingerprint_identified' and event_revision=1 for update",
    [tenant, namespace, e.request]
  )).rows[0];
  if (!base) throw new Error('fingerprint_prior_event_missing');
  const revisions = (await c.query(
    'select revision,attributes_patch from agrelli_journey.enrichment_revisions where organization_id=$1 and journey_event_id=$2 order by revision for update',
    [tenant, base.id]
  )).rows;
  const effective = revisions.reduce((value, row) => mergePatch(value, row.attributes_patch), {
    ...base.attributes, page_path: base.page_path
  });
  const patch = enrichmentPatch(effective, attributes, e.page_path);
  const nextRevision = revisions.length ? Number(revisions.at(-1).revision) + 1 : 1;
  await c.query(
    'insert into agrelli_journey.enrichment_revisions(organization_id,journey_event_id,source_record_id,revision,attributes_patch,observed_at) values($1,$2,$3,$4,$5::jsonb,$6)',
    [tenant, base.id, source.id, nextRevision, JSON.stringify(patch), received]
  );
  return 'enriched';
}

export async function persistFingerprintContext(c, raw, normalized, tenant, namespace) {
  const source = (await c.query(
    "select id from agrelli_source.source_records where organization_id=$1 and namespace=$2 and object_type='fingerprint_event' and external_id_hmac=$3 and content_sha256=$4 order by source_revision desc limit 1",
    [tenant, namespace, normalized.request, minimizedDigest(normalized, tenant)]
  )).rows[0];
  if (!source) throw new Error('fingerprint_context_source_missing');
  const context = buildFingerprintContext(raw, normalized);
  return (await c.query('select agrelli_identity.store_fingerprint_context_v1($1,$2,$3::jsonb) as receipt',
    [tenant, source.id, JSON.stringify(context)])).rows[0].receipt;
}

export async function main(args = process.argv.slice(2)) {
  const tenant = z.string().uuid().parse(args.find(a => a.startsWith('--tenant='))?.slice(9));
  const apply = args.includes('--apply-local');
  const secrets = parseEnv(readFileSync(homedir() + '/.dsh/env', 'utf8'));
  const key = secrets.FINGERPRINTJS_PRO_SERVER_API_KEY || secrets.FINGERPRINTJS_SERVER_API_KEY;
  const secret = secrets.HERMES_RECEIPT_IDENTITY_HMAC_KEY;
  if (!key || !secret || secret.length < 32) throw new Error('configured_provider_and_hmac_keys_required');

  const configuredRegion = (secrets.FINGERPRINTJS_REGION || 'us').toLowerCase();
  const region = configuredRegion === 'global' ? 'us' : configuredRegion;
  const hosts = { us: 'api.fpjs.io', eu: 'eu.api.fpjs.io', ap: 'ap.api.fpjs.io' };
  if (!hosts[region]) throw new Error('unsupported_provider_region');
  const environment = 'fingerprint:' + region;
  const hmac = (kind, value) => createHmac('sha256', secret).update(JSON.stringify(['agrelli.local.fp.v1', tenant, environment, kind, value])).digest('hex');

  const c = new pg.Client(localConfig(process.env.SUPABASE_DB_URL));
  await c.connect();
  try {
    const selected = await c.query('select o.id, o.display_name as name from public.organizations o where o.id=$1', [tenant]);
    if (selected.rowCount !== 1) throw new Error('tenant_membership_required');

    // Busca janela de 7 dias completos
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    let url = new URL('https://' + hosts[region] + '/events/search');
    url.searchParams.set('limit', '500');
    url.searchParams.set('start', String(sevenDaysAgo));
    url.searchParams.set('end', String(Date.now()));
    const searchBaseUrl = new URL(url);

    let rawEvents = [];
    let pageCount = 0;
    while (url && pageCount < 5) {
      pageCount++;
      const res = await fetch(url, { headers: { 'Auth-API-Key': key }, signal: AbortSignal.timeout(25000) });
      if (!res.ok) throw new Error('fingerprint_http_' + res.status);
      const body = await res.json();
      if (!Array.isArray(body.events)) throw new Error('fingerprint_invalid_events_response');
      rawEvents.push(...body.events);
      const paginationKey = body.paginationKey ?? body.pagination_key;
      if (paginationKey) {
        // A continuação preserva a janela e os filtros da primeira página.
        url = new URL(searchBaseUrl);
        url.searchParams.set('pagination_key', paginationKey);
      } else {
        url = null;
      }
    }

    const batch = normalizeBatch(rawEvents, hmac, environment, Boolean(url && pageCount >= 5));
    const { events, rejected, truncated } = batch;
    const received = new Date().toISOString();
    
    const counts = async () => (await c.query(
      "select (select count(*)::int from agrelli_source.source_records where organization_id=$1) sources, (select count(*)::int from agrelli_identity.visitor_identities where organization_id=$1) visitors, (select count(*)::int from agrelli_identity.fingerprint_observations where organization_id=$1) observations, (select count(*)::int from agrelli_journey.events where organization_id=$1) events",
      [tenant]
    )).rows[0];

    const before = await counts();
    const summary = {
      mode: apply ? 'apply-local' : 'dry-run',
      tenant: selected.rows[0],
      fetched: rawEvents.length,
      accepted: events.length,
      rejected,
      truncated,
      before
    };

    if (!apply) {
      process.stdout.write(JSON.stringify(summary) + '\n');
      return;
    }

    // Nunca gravar lote parcial: shape incompatível ou paginação incompleta exigem investigação.
    assertImportableBatch(batch);

    await c.query('begin');
    try {
      await c.query("select pg_advisory_xact_lock(hashtext($1))", ['agrelli.fp:' + tenant]);
      
      const outcomes = { created: 0, enriched: 0, duplicate: 0 };
      for (const [index, e] of events.entries()) {
        outcomes[await persistEvent(c, e, tenant, environment, received)]++;
        await persistFingerprintContext(c, rawEvents[index], e, tenant, environment);
      }
      const after = await counts();
      await c.query('commit');
      process.stdout.write(JSON.stringify({ ...summary, outcomes, after, completed: true }) + '\n');
    } catch (error) {
      await c.query('rollback');
      throw error;
    }
  } finally {
    await c.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    // Não imprimir o objeto do driver: pode carregar parâmetros ou detalhes da origem.
    const code = typeof error?.code === 'string' && /^[A-Z0-9]{5}$/.test(error.code) ? error.code : 'import_failed';
    process.stderr.write(JSON.stringify({ status: 'failed', code }) + '\n');
    process.exit(1);
  });
}
