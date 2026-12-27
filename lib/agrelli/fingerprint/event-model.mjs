/**
 * Contrato puro para enriquecimento FP. Não grava dados nem autoriza coleta.
 * O chamador fornece a projeção minimizada produzida pelo adaptador.
 */
export const FINGERPRINT_MODEL_VERSION = 'fingerprint.context.v1';

const signals = {
  bot: ['botd', 'bot', 'enum'],
  vpn: ['vpn', 'vpn', 'boolean'],
  proxy: ['proxy', 'proxy', 'boolean'],
  incognito: ['incognito', 'incognito', 'boolean'],
  tampering: ['tampering', 'tampering', 'boolean'],
  privacy_settings: ['privacySettings', 'privacy_settings', 'boolean'],
  virtual_machine: ['virtualMachine', 'virtual_machine', 'boolean'],
  high_activity: ['highActivity', 'high_activity_device', 'boolean'],
  developer_tools: ['developerTools', 'developer_tools', 'boolean'],
  rare_device: ['rareDevice', 'rare_device', 'boolean'],
  suspect_score: ['suspectScore', 'suspect_score', 'integer']
};
const windows = { '5m': ['5_minutes', 300], '1h': ['1_hour', 3600], '24h': ['24_hours', 86400] };
const metrics = {
  distinctIp: ['distinct_ip', 'visitor'],
  distinctLinkedId: ['distinct_linked_id', 'visitor'],
  distinctCountry: ['distinct_country', 'visitor'],
  events: ['events', 'visitor'],
  ipEvents: ['ip_events', 'ip'],
  distinctIpByLinkedId: ['distinct_ip_by_linked_id', 'linked_id'],
  distinctVisitorIdByLinkedId: ['distinct_visitor_id_by_linked_id', 'linked_id']
};

function signalValue(value, type) {
  if (type === 'boolean') return typeof value === 'boolean' ? value : null;
  if (type === 'integer') return Number.isSafeInteger(value) && value >= 0 ? value : null;
  if (value === 'notDetected' || value === 'not_detected') return 'not_detected';
  return value === 'good' || value === 'bad' ? value : null;
}

function result(value, type, error = false) {
  if (error) return { state: 'provider_error', value: null };
  if (value == null) return { state: 'not_returned', value: null };
  const parsed = signalValue(value, type);
  return { state: parsed === null ? 'invalid' : 'available', value: parsed };
}

function confidence(value) {
  return ['low', 'medium', 'high'].includes(value) ? value : null;
}

function probability(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? value : null;
}

export function buildFingerprintContext(raw, normalized) {
  if (!normalized) return null;
  const modern = raw?.event_id !== undefined;
  const parsedSignals = Object.entries(signals).map(([code, [legacyKey, modernKey, type]]) => {
    const product = raw?.products?.[legacyKey];
    const data = product?.data;
    const value = modern ? raw[modernKey] : code === 'bot' ? data?.bot?.result : data?.result;
    const details = {};
    if (['vpn', 'proxy', 'tampering'].includes(code)) {
      details.confidence = confidence(modern ? raw[`${modernKey}_confidence`] : data?.confidence);
      details.ml_score = probability(modern ? raw[`${modernKey}_ml_score`] : data?.mlScore);
    }
    return { code, ...result(value, type, !modern && Boolean(product?.error)), details };
  });
  const tor = modern ? raw.ip_blocklist?.tor_node : raw?.products?.tor?.data?.result;
  parsedSignals.push({ code: 'tor', ...result(tor, 'boolean', !modern && Boolean(raw?.products?.tor?.error)), details: {} });
  for (const [code, legacyField] of [['email_spam', 'emailSpam'], ['attack_source', 'attackSource']]) {
    const value = modern ? raw.ip_blocklist?.[code] : raw?.products?.ipBlocklist?.data?.details?.[legacyField];
    parsedSignals.push({ code, ...result(value, 'boolean', !modern && Boolean(raw?.products?.ipBlocklist?.error)), details: {} });
  }
  const velocity = [];
  for (const [legacyMetric, [metric, scope]] of Object.entries(metrics)) {
    for (const [legacyWindow, [modernWindow, seconds]] of Object.entries(windows)) {
      const value = modern ? raw.velocity?.[metric]?.[modernWindow] : raw?.products?.velocity?.data?.[legacyMetric]?.intervals?.[legacyWindow];
      velocity.push({ metric, scope, window_seconds: seconds,
        ...result(value, 'integer', !modern && Boolean(raw?.products?.velocity?.error)) });
    }
  }
  return {
    contract_version: FINGERPRINT_MODEL_VERSION,
    api_format: modern ? 'v4' : 'legacy',
    event_reference: normalized.request,
    visitor_reference: normalized.visitor,
    provider_environment: normalized.environment,
    occurred_at: normalized.occurred_at,
    identity: { confidence: normalized.confidence, confidence_version: normalized.confidence_version,
      visitor_found: normalized.visitor_found, replayed: normalized.replayed, provider_seen: normalized.provider_seen },
    device: normalized.device,
    location: normalized.location,
    network: normalized.network,
    page: { path: normalized.page_path, source: normalized.page_path_source, quality: normalized.page_attribution_quality },
    // Tags e UTMs permanecem declarações, mesmo quando retornadas pelo provider.
    attribution: { values: normalized.attribution, source: normalized.attribution_source, trust: 'client_declared' },
    signals: parsedSignals,
    velocity
  };
}

/** DTO comum de leitura: não atribui autenticação nem identidade humana. */
export function presentFingerprintContext(context) {
  if (!context) return null;
  return {
    contract_version: context.contract_version,
    unit: 'fingerprint_event',
    occurred_at: context.occurred_at,
    page: context.page,
    device: context.device,
    location: context.location,
    identity_confidence: context.identity.confidence,
    signals: context.signals.map(({ code, state, value, details }) => ({ code, state, value, details })),
    limitations: ['technical_identity_not_person', 'provider_event_not_visit', 'geolocation_approximate']
  };
}
