/** Leitura local e somente-servidor da jornada pré-Typeform. */
import { createHash } from "node:crypto";
import type pg from "pg";
import { z } from "zod";
import { createPool } from "@/lib/agent-engine/db/pool";
import { logger } from "@/lib/logger";

export const JOURNEY_ROW_LIMIT = 500;
export const JOURNEY_WINDOW_DAYS = 7;

export interface PersistedJourneyRow {
  id: string;
  source_record_id: string;
  visitor_identity_id: string | null;
  source_namespace: string;
  occurrence_id_hmac: string;
  event_type: string;
  trust: string;
  event_revision: number | string;
  occurred_at: Date | string;
  page_path: string | null;
  attributes: Record<string, unknown> | null;
}
export interface JourneyEnrichmentRow {
  journey_event_id: string;
  source_record_id: string;
  revision: number | string;
  attributes_patch: Record<string, unknown>;
  observed_at: Date | string | null;
}
export interface JourneyObservationView {
  id: string;
  visitor: string | null;
  event: string;
  occurredAt: string;
  page: string | null;
  previousPage: string | null;
  baseRevision: number;
  enrichmentRevision: number | null;
  enrichmentObservedAt: string | null;
  pageSource: "base" | "patch" | "unknown";
  sourceReference: string;
  identityAmbiguous: boolean | null;
  pageAmbiguous: boolean | null;
  attributionQuality: "coherent" | "conflict" | "unknown";
}
export interface FunnelObservationStats {
  vsl2PageObservations: number;
  formPageObservations: number;
  observedVslToFormPairs: number;
  medianObservationIntervalSeconds: number | null;
}
export interface ResidualRouteStat { path: string; count: number }
export interface TechnicalRadarEntry {
  visitorId: string;
  deviceLabel: string;
  geoLabel: string;
  firstSource: string | null;
  lastSource: string | null;
  campaignStatus: "não informada" | "não resolvida";
  creativeStatus: "não informado" | "não resolvido";
  vpn: boolean | null;
  bot: "notDetected" | "good" | "bad" | null;
  visitorFound: boolean | null;
  confidence: number | null;
  replayed: boolean | null;
  attributionQuality: "coherent" | "conflict" | "unknown";
  pages: string[];
  occurredAt: string;
  enrichmentRevision: number | null;
  enrichmentObservedAt: string | null;
  sourceReference: string;
  sourceSummary: "fonte única" | "fontes mistas";
  category: "form" | "multiple" | "residual" | "single";
}
export interface PersistedJourneyModel {
  observations: JourneyObservationView[];
  pages: { id: string; path: string; observations: number }[];
  transitions: { id: string; source: string; target: string; count: number }[];
  visitorCount: number | null;
  unidentifiedCount: number | null;
  identityConflictCount: number | null;
  pageConflictCount: number | null;
  truncated: boolean;
  rowLimit: number;
  windowDays: number;
  asOf: string;
  funnelStats: FunnelObservationStats | null;
  residualRoutes: ResidualRouteStat[];
  radar: TechnicalRadarEntry[];
}
export type JourneyReadResult =
  | { status: "ready"; model: PersistedJourneyModel }
  | { status: "unavailable"; reason: "local_only" | "schema_unavailable" | "read_failed" };

// A seleção de eventos é limitada antes da segunda SELECT. Ambas são tenant-scoped.
export const JOURNEY_READ_SQL = `
WITH latest AS (
  SELECT DISTINCT ON (source_namespace, occurrence_id_hmac, event_type)
    id, source_record_id, visitor_identity_id, source_namespace, occurrence_id_hmac, event_type, trust,
    event_revision, occurred_at, page_path, attributes
  FROM agrelli_journey.events
  WHERE organization_id = $1::uuid
    AND occurred_at >= $3::timestamptz - interval '7 days'
    AND occurred_at <= $3::timestamptz
  ORDER BY source_namespace, occurrence_id_hmac, event_type, event_revision DESC, id DESC
)
SELECT * FROM latest ORDER BY occurred_at DESC, id DESC LIMIT $2`;
export const JOURNEY_ENRICHMENT_SQL = `
SELECT journey_event_id, source_record_id, revision, attributes_patch, observed_at
FROM agrelli_journey.enrichment_revisions
WHERE organization_id = $1::uuid AND journey_event_id = ANY($2::uuid[])
ORDER BY journey_event_id, revision ASC, id ASC`;

export function isLoopbackDatabaseUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return ["postgres:", "postgresql:"].includes(url.protocol) &&
      ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) &&
      !url.searchParams.has("host") && !url.searchParams.has("hostaddr");
  } catch { return false; }
}
const digest = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 12);
const allowedSegments = new Set(["", "cp", "aplicacao", "application", "obrigado", "thank-you", "vsl", "video", "form", "lp", "mentoria", "home", "aplicacao-vsl-v2", "aplicacao-form-v2", "aplicacao-vsl-v3", "aplicacao-form-v3", "inscrever-wh-td-v1", "checkout-wh"]);
function safePage(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.length > 512 || /[?#%]/.test(raw)) return null;
  return raw.split("/").every(part => allowedSegments.has(part.toLowerCase()) || /^path-[a-f0-9]{16}$/.test(part)) ? raw.toLowerCase() : null;
}
function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function deepMerge(base: Record<string, unknown>, patch: Record<string, unknown>): Record<string, unknown> {
  const result = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (["__proto__", "prototype", "constructor", "page_path"].includes(key) || value === null || value === undefined) continue;
    result[key] = value && typeof value === "object" && !Array.isArray(value)
      ? deepMerge(object(result[key]), object(value)) : value;
  }
  return result;
}
function iso(value: Date | string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}
function revision(value: number | string): number | null {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
function closed(raw: unknown, values: Record<string, string>): string | null {
  if (typeof raw !== "string") return null;
  const key = raw.trim().toLowerCase();
  return Object.hasOwn(values, key) ? values[key] ?? null : null;
}
const devices: Record<string, string> = { iphone: "iPhone", ipad: "iPad", android: "Android", desktop: "Desktop" };
const operatingSystems: Record<string, string> = { ios: "iOS", android: "Android", windows: "Windows", "mac os x": "Mac OS X", macos: "macOS", linux: "Linux", "chrome os": "Chrome OS" };
const browsers: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", chrome: "Chrome", safari: "Safari", "mobile safari": "Mobile Safari", firefox: "Firefox", edge: "Edge", "samsung internet": "Samsung Internet", tiktok: "TikTok", opera: "Opera" };
const sources: Record<string, string> = { meta: "Meta", facebook: "Facebook", instagram: "Instagram", google: "Google", youtube: "YouTube", direct: "Direto", organic: "Orgânico", referral: "Referência" };
function numericVersion(raw: unknown): string | null { return typeof raw === "string" && /^\d{1,4}(?:\.\d{1,4}){0,3}$/.test(raw) ? raw : null; }
function technicalContext(attrs: Record<string, unknown>) {
  const device = object(attrs.device);
  const model = closed(device.model, devices);
  const os = closed(device.os, operatingSystems);
  const browser = closed(device.browser, browsers);
  const osVersion = numericVersion(device.os_version);
  const browserVersion = numericVersion(device.browser_version);
  const deviceLabel = [model, os && (os + (osVersion ? ` ${osVersion}` : "")), browser && (browser + (browserVersion ? ` ${browserVersion}` : ""))].filter(Boolean).join(" · ") || "Dispositivo não informado";
  const location = object(attrs.location);
  const country = typeof location.country === "string" && /^[A-Z]{2}$/.test(location.country) ? location.country : null;
  const subdivision = typeof location.subdivision === "string" && /^[A-Z]{1,3}(?:-[A-Z0-9]{1,3})?$/.test(location.subdivision) ? location.subdivision : null;
  const geoLabel = country ? (subdivision ? `${subdivision} (${country})` : country) : "Localização não informada";
  const attribution = object(attrs.attribution);
  const sourceRaw = attrs.utm_source ?? attribution.utm_source;
  const firstSource = closed(sourceRaw, sources);
  const campaignRaw = attrs.utm_campaign ?? attribution.utm_campaign;
  const creativeRaw = attrs.utm_content ?? attribution.utm_content;
  const security = object(attrs.security);
  const signal = object(attrs.identity_signal);
  const bot = closed(security.bot, { notdetected: "notDetected", good: "good", bad: "bad" }) as TechnicalRadarEntry["bot"];
  const vpn = typeof security.vpn === "boolean" ? security.vpn : null;
  const visitorFound = typeof signal.visitor_found === "boolean" ? signal.visitor_found : null;
  const confidence = typeof signal.confidence === "number" && signal.confidence >= 0 && signal.confidence <= 1 ? signal.confidence : null;
  const replayed = typeof signal.replayed === "boolean" ? signal.replayed : null;
  const quality: TechnicalRadarEntry["attributionQuality"] = attrs.page_attribution_quality === "coherent" || attrs.page_attribution_quality === "conflict" ? attrs.page_attribution_quality : "unknown";
  return { deviceLabel, geoLabel, deviceParts: { model, os, osVersion, browser, browserVersion }, locationParts: { country, subdivision }, source: firstSource, campaignStatus: campaignRaw == null ? "não informada" as const : "não resolvida" as const, creativeStatus: creativeRaw == null ? "não informado" as const : "não resolvido" as const, vpn, bot, visitorFound, confidence, replayed, quality };
}
type TechnicalContext = ReturnType<typeof technicalContext>;
function contextPriority(row: EffectiveRow): number {
  if (row.event_type === "fingerprint_identified" && row.trust === "provider_verified") return 3;
  if (row.trust === "provider_verified" || row.event_type === "fingerprint_identified") return 2;
  return 1;
}
function composedContext(rows: EffectiveRow[]): TechnicalContext {
  const ranked = rows.map(row => ({ row, context: technicalContext(row.effectiveAttributes), priority: contextPriority(row) }))
    .sort((a, b) => b.priority - a.priority || (b.row.enrichmentRevision ?? 0) - (a.row.enrichmentRevision ?? 0) || a.row.id.localeCompare(b.row.id));
  const pick = <T>(read: (context: TechnicalContext) => T | null): T | null => {
    const available = ranked.map(item => ({ priority: item.priority, value: read(item.context) })).filter((item): item is { priority: number; value: T } => item.value !== null);
    if (!available.length) return null;
    const top = available.filter(item => item.priority === available[0]!.priority);
    return top.every(item => item.value === top[0]!.value) ? top[0]!.value : null;
  };
  const model = pick(context => context.deviceParts.model);
  const os = pick(context => context.deviceParts.os);
  const osVersion = os ? pick(context => context.deviceParts.osVersion) : null;
  const browser = pick(context => context.deviceParts.browser);
  const browserVersion = browser ? pick(context => context.deviceParts.browserVersion) : null;
  const country = pick(context => context.locationParts.country);
  const subdivision = country ? pick(context => context.locationParts.subdivision) : null;
  const sourceValues = new Set(ranked.map(item => item.context.source).filter((value): value is string => !!value));
  const quality: TechnicalContext["quality"] = ranked.some(item => item.context.quality === "conflict") ? "conflict" : ranked.some(item => item.context.quality === "coherent") ? "coherent" : "unknown";
  return {
    deviceParts: { model, os, osVersion, browser, browserVersion }, locationParts: { country, subdivision },
    deviceLabel: [model, os && (os + (osVersion ? ` ${osVersion}` : "")), browser && (browser + (browserVersion ? ` ${browserVersion}` : ""))].filter(Boolean).join(" · ") || "Dispositivo não informado",
    geoLabel: country ? (subdivision ? `${subdivision} (${country})` : country) : "Localização não informada",
    source: sourceValues.size === 1 ? [...sourceValues][0]! : null,
    campaignStatus: ranked.some(item => item.context.campaignStatus === "não resolvida") ? "não resolvida" : "não informada",
    creativeStatus: ranked.some(item => item.context.creativeStatus === "não resolvido") ? "não resolvido" : "não informado",
    vpn: pick(context => context.vpn), bot: pick(context => context.bot), visitorFound: pick(context => context.visitorFound), confidence: pick(context => context.confidence), replayed: pick(context => context.replayed), quality,
  };
}
interface EffectiveRow extends PersistedJourneyRow { effectivePage: string | null; effectiveAttributes: Record<string, unknown>; enrichmentRevision: number | null; enrichmentObservedAt: string | null; enrichmentSourceRecordId: string | null; pageSource: "base" | "patch" | "unknown" }
export function applyEnrichment(rows: PersistedJourneyRow[], patches: JourneyEnrichmentRow[]): EffectiveRow[] {
  const byEvent = new Map<string, JourneyEnrichmentRow[]>();
  const ids = new Set(rows.map(row => row.id));
  for (const patch of patches) if (ids.has(patch.journey_event_id)) {
    const group = byEvent.get(patch.journey_event_id) ?? [];
    group.push(patch);
    byEvent.set(patch.journey_event_id, group);
  }
  return rows.map(row => {
    const basePage = safePage(row.page_path);
    let effectivePage = basePage;
    let pageSource: EffectiveRow["pageSource"] = basePage ? "base" : "unknown";
    let attrs = object(row.attributes);
    let enrichmentRevision: number | null = null;
    let enrichmentObservedAt: string | null = null;
    let enrichmentSourceRecordId: string | null = null;
    for (const patch of (byEvent.get(row.id) ?? []).sort((a, b) => Number(a.revision) - Number(b.revision))) {
      const rev = revision(patch.revision);
      if (!rev || (enrichmentRevision !== null && rev <= enrichmentRevision)) continue;
      if (row.page_path === null && !effectivePage) {
        const patchPage = safePage(patch.attributes_patch?.page_path);
        if (patchPage) { effectivePage = patchPage; pageSource = "patch"; }
      }
      attrs = deepMerge(attrs, object(patch.attributes_patch));
      enrichmentRevision = rev;
      enrichmentObservedAt = iso(patch.observed_at);
      enrichmentSourceRecordId = patch.source_record_id;
    }
    return { ...row, effectivePage, effectiveAttributes: attrs, enrichmentRevision, enrichmentObservedAt, enrichmentSourceRecordId, pageSource };
  });
}

/** A amostra é limitada e não representa coorte, sessão nem conversão. */
export function buildPersistedJourneyModel(rows: PersistedJourneyRow[], organizationId: string, patches: JourneyEnrichmentRow[] = [], asOf = new Date().toISOString()): PersistedJourneyModel {
  const truncated = rows.length > JOURNEY_ROW_LIMIT;
  const effective = applyEnrichment(rows.slice(0, JOURNEY_ROW_LIMIT), patches).sort((a, b) => new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime() || a.id.localeCompare(b.id));
  const pageTypes = new Set(["page_requested", "page_visible", "fingerprint_identified"]);
  const pages = new Map<string, { id: string; path: string; observations: number }>();
  const edges = new Map<string, { id: string; source: string; target: string; count: number }>();
  const previous = new Map<string, { page: string; occurrence: string; time: number; ambiguous: boolean }>();
  const ties = new Map<string, Set<string>>();
  const visitors = new Set<string>();
  type HistoryItem = { page: string; time: number; context: TechnicalContext; enrichmentRevision: number | null; enrichmentObservedAt: string | null; sourceReference: string; sourceSummary: "fonte única" | "fontes mistas" };
  const histories = new Map<string, HistoryItem[]>();
  const occurrenceGroups = new Map<string, EffectiveRow[]>();
  const intervals: number[] = [];
  let identityConflictCount = 0;
  let pageConflictCount = 0;
  for (const row of effective) if (pageTypes.has(row.event_type)) {
    const occurrenceKey = row.source_namespace + ":" + row.occurrence_id_hmac;
    const group = occurrenceGroups.get(occurrenceKey) ?? [];
    group.push(row);
    occurrenceGroups.set(occurrenceKey, group);
    if (!row.visitor_identity_id || !row.effectivePage) continue;
    const key = row.visitor_identity_id + ":" + new Date(row.occurred_at).getTime();
    const set = ties.get(key) ?? new Set<string>(); set.add(row.effectivePage); ties.set(key, set);
  }
  const observations = effective.map((row): JourneyObservationView => {
    const visitor = row.visitor_identity_id ? "Técnico #" + digest(organizationId + ":" + row.visitor_identity_id) : null;
    if (visitor) visitors.add(visitor);
    const context = technicalContext(row.effectiveAttributes);
    return { id: row.id, visitor, event: row.event_type, occurredAt: new Date(row.occurred_at).toISOString(), page: row.effectivePage, previousPage: null, baseRevision: revision(row.event_revision) ?? 1, enrichmentRevision: row.enrichmentRevision, enrichmentObservedAt: row.enrichmentObservedAt, pageSource: row.pageSource, sourceReference: digest(organizationId + ":" + (row.enrichmentSourceRecordId ?? row.source_record_id)), identityAmbiguous: false, pageAmbiguous: false, attributionQuality: context.quality };
  });
  if (truncated) {
    // A linha 501 pode carregar outra página do mesmo request: não derivar qualquer agregado.
    return {
      observations: observations.map(row => ({ ...row, identityAmbiguous: null, pageAmbiguous: null, attributionQuality: "unknown" })),
      pages: [], transitions: [], radar: [], residualRoutes: [], visitorCount: null, unidentifiedCount: null,
      identityConflictCount: null, pageConflictCount: null, funnelStats: null,
      truncated: true, rowLimit: JOURNEY_ROW_LIMIT, windowDays: JOURNEY_WINDOW_DAYS, asOf,
    };
  }
  const observationsById = new Map(observations.map(item => [item.id, item]));
  for (const [key, group] of occurrenceGroups) {
    const first = group[0]!;
    const validPages = [...new Set(group.map(row => row.effectivePage).filter((value): value is string => !!value))];
    const visitorIds = [...new Set(group.map(row => row.visitor_identity_id).filter((id): id is string => !!id))];
    if (validPages.length > 1) {
      pageConflictCount++;
      for (const row of group) {
        const observed = observationsById.get(row.id);
        if (observed) observed.pageAmbiguous = true;
      }
      for (const visitorId of visitorIds) previous.delete("Técnico #" + digest(organizationId + ":" + visitorId));
      continue; // nenhum caminho do request entra no denominador, Radar ou transições
    }
    if (validPages.length === 0) {
      for (const visitorId of visitorIds) previous.delete("Técnico #" + digest(organizationId + ":" + visitorId));
      continue;
    }
    const page = validPages[0]!;
    const occurrence = first.source_namespace + ":" + first.occurrence_id_hmac;
    const node = pages.get(page) ?? { id: "page-" + digest(page), path: page, observations: 0 };
    node.observations++; pages.set(page, node); // uma página por ocorrência, mesmo se IDs técnicos conflitarem
    const identityAmbiguous = visitorIds.length > 1;
    if (identityAmbiguous) {
      identityConflictCount++;
      for (const row of group) {
        const observed = observationsById.get(row.id);
        if (observed) observed.identityAmbiguous = true;
      }
      for (const visitorId of visitorIds) {
        const visitor = "Técnico #" + digest(organizationId + ":" + visitorId);
        previous.set(visitor, { page, occurrence, time: Math.min(...group.filter(row => row.visitor_identity_id === visitorId).map(row => new Date(row.occurred_at).getTime())), ambiguous: true });
      }
      continue; // nenhum sinal/atribuição do grupo entra no Radar ou em transições
    }
    for (const visitorId of visitorIds) {
      // Linha sem ID só integra contexto quando a ocorrência tem exatamente um ID técnico.
      const relevant = group.filter(row => row.visitor_identity_id === visitorId || (!identityAmbiguous && row.visitor_identity_id === null));
      const context = composedContext(relevant);
      const visitor = "Técnico #" + digest(organizationId + ":" + visitorId);
      const time = Math.min(...relevant.map(row => new Date(row.occurred_at).getTime()));
      const ambiguous = identityAmbiguous || (ties.get(visitorId + ":" + time)?.size ?? 0) > 1;
      const prev = previous.get(visitor);
      let previousPage: string | null = null;
      if (prev && !prev.ambiguous && !ambiguous && prev.page !== page && prev.occurrence !== occurrence && prev.time < time) {
        previousPage = prev.page;
        const source = pages.get(prev.page)!.id;
        const edgeId = source + "-" + node.id;
        const edge = edges.get(edgeId) ?? { id: edgeId, source, target: node.id, count: 0 };
        edge.count++; edges.set(edgeId, edge);
        if (prev.page === "/aplicacao-vsl-v2" && page === "/aplicacao-form-v2") intervals.push(Math.round((time - prev.time) / 1000));
      }
      previous.set(visitor, { page, occurrence, time, ambiguous });
      const representative = relevant.find(row => row.visitor_identity_id === visitorId) ?? relevant[0]!;
      const observed = observationsById.get(representative.id);
      if (observed) observed.previousPage = previousPage;
      const revisionValues = relevant.map(row => row.enrichmentRevision).filter((value): value is number => value !== null);
      const enrichmentRevision = revisionValues.length ? Math.max(...revisionValues) : null;
      const enrichmentObservedAt = relevant.map(row => row.enrichmentObservedAt).filter((value): value is string => !!value).sort().at(-1) ?? null;
      const sourceIds = new Set(relevant.flatMap(row => [row.source_record_id, row.enrichmentSourceRecordId].filter((id): id is string => !!id)));
      const item: HistoryItem = { page, time, context, enrichmentRevision, enrichmentObservedAt,
        sourceReference: digest(organizationId + ":group:" + key + ":" + visitorId),
        sourceSummary: sourceIds.size > 1 ? "fontes mistas" : "fonte única" };
      const history = histories.get(visitor) ?? [];
      history.push(item); histories.set(visitor, history);
    }
  }
  const radar: TechnicalRadarEntry[] = [];
  for (const [visitorId, history] of histories) {
    const first = history[0]!; const last = history.at(-1)!;
    const sourceAt = (time: number): string | null => {
      const candidates = new Set(history.filter(item => item.time === time).map(item => item.context.source).filter((value): value is string => !!value));
      return candidates.size === 1 ? [...candidates][0]! : null;
    };
    const paths = history.map(item => item.page);
    const category: TechnicalRadarEntry["category"] = paths.includes("/aplicacao-form-v2") ? "form" : paths.some(path => ["/inscrever-wh-td-v1", "/checkout-wh"].includes(path)) ? "residual" : history.length > 1 ? "multiple" : "single";
    radar.push({ visitorId, deviceLabel: last.context.deviceLabel, geoLabel: last.context.geoLabel, firstSource: sourceAt(first.time), lastSource: sourceAt(last.time), campaignStatus: last.context.campaignStatus, creativeStatus: last.context.creativeStatus, vpn: last.context.vpn, bot: last.context.bot, visitorFound: last.context.visitorFound, confidence: last.context.confidence, replayed: last.context.replayed, attributionQuality: last.context.quality, pages: paths, occurredAt: new Date(last.time).toISOString(), enrichmentRevision: last.enrichmentRevision, enrichmentObservedAt: last.enrichmentObservedAt, sourceReference: last.sourceReference, sourceSummary: last.sourceSummary, category });
  }
  radar.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  intervals.sort((a, b) => a - b);
  const residualRoutes = (["/inscrever-wh-td-v1", "/checkout-wh"] as const).map(path => ({ path, count: pages.get(path)?.observations ?? 0 })).filter(item => item.count > 0);
  const middle = Math.floor(intervals.length / 2);
  const median = intervals.length === 0 ? null : intervals.length % 2 === 1 ? intervals[middle]! : (intervals[middle - 1]! + intervals[middle]!) / 2;
  return { observations, pages: [...pages.values()], transitions: [...edges.values()], visitorCount: visitors.size, unidentifiedCount: observations.filter(row => !row.visitor).length, identityConflictCount, pageConflictCount, truncated, rowLimit: JOURNEY_ROW_LIMIT, windowDays: JOURNEY_WINDOW_DAYS, asOf, funnelStats: { vsl2PageObservations: pages.get("/aplicacao-vsl-v2")?.observations ?? 0, formPageObservations: pages.get("/aplicacao-form-v2")?.observations ?? 0, observedVslToFormPairs: intervals.length, medianObservationIntervalSeconds: median }, residualRoutes, radar };
}

let pool: pg.Pool | undefined;
export async function readPersistedJourney(organizationId: string): Promise<JourneyReadResult> {
  if (typeof window !== "undefined") throw new Error("journey_server_only");
  z.string().uuid().parse(organizationId);
  const url = process.env.SUPABASE_DB_URL;
  if (!isLoopbackDatabaseUrl(url)) return { status: "unavailable", reason: "local_only" };
  let client: pg.PoolClient | undefined;
  try {
    pool ??= createPool(url!, () => logger.warn("[journey] conexão local indisponível"));
    client = await pool.connect();
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await client.query("SET LOCAL statement_timeout = '5s'");
    const asOf = new Date().toISOString();
    const result = await client.query<PersistedJourneyRow>(JOURNEY_READ_SQL, [organizationId, JOURNEY_ROW_LIMIT + 1, asOf]);
    const selected = result.rows.slice(0, JOURNEY_ROW_LIMIT);
    const patches = selected.length ? (await client.query<JourneyEnrichmentRow>(JOURNEY_ENRICHMENT_SQL, [organizationId, selected.map(row => row.id)])).rows : [];
    await client.query("COMMIT");
    return { status: "ready", model: buildPersistedJourneyModel(result.rows, organizationId, patches, asOf) };
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => undefined);
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "unknown";
    logger.warn("[journey] leitura local indisponível", { code: /^[A-Z0-9]{5}$/.test(code) ? code : "unknown" });
    return { status: "unavailable", reason: ["42P01", "3F000", "42501"].includes(code) ? "schema_unavailable" : "read_failed" };
  } finally { client?.release(); }
}
