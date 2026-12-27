import { journeyEpisodeFunnelSchema, type JourneyEpisodeFunnel } from "./configuration-contract";
export { journeyEpisodeFunnelSchema, type JourneyEpisodeFunnel } from "./configuration-contract";
import { createHash } from "node:crypto";
import { z } from "zod";
import {
  analyticsPageKey, analyticsPageSchema, analyticsQualityReasonSchema,
  analyticsQuerySchema, analyticsTimestampSchema, type AnalyticsQuery,
} from "./contract";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "./time";
import { JOURNEY_EPISODES_QUERY_VERSION, JOURNEY_EPISODES_SQL, JOURNEY_SOURCE_CANONICALIZATION_VERSION } from "./episodes-query";

const uuid = z.uuid().toLowerCase();
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const timestamp = analyticsTimestampSchema;
const canonicalTime = (t: string) => formatUtcMicroseconds(parseUtcMicroseconds(t));

export interface JourneyEpisodeDependencies {
  /** T06 resolve autorização, tenant e configuração versionada efetivos. */
  resolveFunnel(scope: { organizationId: string; connectionId: string; funnelVersionId: string }): Promise<unknown>;
}
export interface JourneyEpisodeClient {
  query(sql: string, values: unknown[]): Promise<{ rows: { result?: unknown }[] }>;
}

const reasons = z.array(analyticsQualityReasonSchema);
const references = z.array(uuid).nullable();
const windowSchema = z.strictObject({
  partition_key: z.string(), anchor_arrival_id: uuid.nullable(), anchor_page: analyticsPageSchema.nullable(),
  started_at: timestamp, deadline_at: timestamp, entry_tie_count: count,
});
const membershipSchema = z.strictObject({
  partition_key: z.string(), anchor_arrival_id: uuid.nullable(), window_started_at: timestamp,
  arrival_id: uuid, occurred_at: timestamp,
  page: z.strictObject({ site_id: uuid.nullable(), page_id: uuid.nullable(), page_version_id: uuid.nullable() }),
  clock_domain: z.string().nullable(), clock_quality: z.enum(["provider_event", "browser_observation", "indeterminate"]),
  eligible: z.boolean(),
  lineage: z.array(z.strictObject({
    event_id: uuid.nullable(), snapshot_id: uuid.nullable(), context_revision_id: uuid.nullable(),
    context_digest: z.string().regex(/^[a-f0-9]{64}$/).nullable(),
    source_record_id: uuid.nullable(), page_source_id: uuid.nullable(),
  })), snapshot_ids: references, context_revision_ids: references,
  source_record_ids: references, event_ids: references, page_source_ids: references, reasons,
});
const databaseResultSchema = z.strictObject({
  integrity_ok: z.boolean(), source_digest: z.string().regex(/^[a-f0-9]{64}$/),
  source_event_count: count, source_arrival_count: count, prefix_arrival_count: count,
  windows: z.array(windowSchema), memberships: z.array(membershipSchema),
  quality: z.array(z.strictObject({ arrival_id: uuid, reasons })),
});
const fingerprint = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const pageKeys = (pages: JourneyEpisodeFunnel["entry_pages"]) => pages.map(analyticsPageKey).sort();
const windowKey = (partition: string, time: string) => JSON.stringify([partition, canonicalTime(time)]);

/** Identificador estável de associação; não representa ordem/causalidade. */
function episodeId(partition: string, anchor: string, configurationVersion: string): string {
  const h = fingerprint([JOURNEY_EPISODES_QUERY_VERSION, configurationVersion, partition, anchor]);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Leitura interna. Nenhum conjunto de fatos ou certificado boolean é recebido
 * do cliente. SQL fixo lê o prefixo T02 integral e forma relações no mesmo snapshot.
 * Filtros de segmentos/alvo NÃO entram na formação: T05 os aplica depois.
 */
export async function readJourneyEpisodes(
  client: JourneyEpisodeClient,
  organizationId: string,
  input: AnalyticsQuery,
  dependencies: JourneyEpisodeDependencies,
) {
  try {
    const organization = uuid.parse(organizationId);
    const query = analyticsQuerySchema.parse(input);
    const config = journeyEpisodeFunnelSchema.parse(await dependencies.resolveFunnel({
      organizationId: organization, connectionId: query.connection_id, funnelVersionId: query.funnel_version_id,
    }));
    if (config.organization_id !== organization || config.connection_id !== query.connection_id.toLowerCase()
      || config.funnel_version_id !== query.funnel_version_id.toLowerCase()
      || fingerprint(config.policy) !== fingerprint(query.policy)
      || fingerprint(pageKeys(config.entry_pages)) !== fingerprint(pageKeys(query.entry_pages))
      || fingerprint(pageKeys(config.target_pages)) !== fingerprint(pageKeys(query.target_pages))) throw new Error("scope");
    const origin = parseUtcMicroseconds(config.analytic_origin);
    const known = parseUtcMicroseconds(query.as_of);
    if (origin > parseUtcMicroseconds(query.cohort.from) || config.known_history_gaps.some(g =>
      parseUtcMicroseconds(g.from) <= known && (g.to === null || parseUtcMicroseconds(g.to) > origin))) throw new Error("prefix_unavailable");
    // Falha antes do banco se a janela exceder o domínio de datas do contrato.
    formatUtcMicroseconds(known + BigInt(config.policy.window_ms) * 1000n);
    const response = await client.query(JOURNEY_EPISODES_SQL, [
      organization, config.connection_id, canonicalTime(query.as_of), canonicalTime(config.analytic_origin),
      canonicalTime(query.cohort.from), canonicalTime(query.cohort.to), config.policy.window_ms,
      JSON.stringify(config.entry_pages), config.policy.time_basis, config.funnel_version_id,
    ]);
    if (response.rows.length !== 1) throw new Error("result_missing");
    const data = databaseResultSchema.parse(response.rows[0]?.result);
    if (!data.integrity_ok || data.prefix_arrival_count > data.source_arrival_count
      || new Set(data.quality.map(q => q.arrival_id)).size !== data.quality.length
      || data.quality.length > data.prefix_arrival_count) throw new Error("source_integrity");
    const windows = data.windows.map(w => {
      const start = parseUtcMicroseconds(w.started_at);
      if (parseUtcMicroseconds(w.deadline_at) !== start + BigInt(config.policy.window_ms) * 1000n
        || start < parseUtcMicroseconds(query.cohort.from) || start >= parseUtcMicroseconds(query.cohort.to)
        || (w.entry_tie_count === 1 ? !w.anchor_arrival_id || !w.anchor_page : w.entry_tie_count < 2 || w.anchor_arrival_id !== null || w.anchor_page !== null)) throw new Error("window_integrity");
      return { ...w, episode_id: w.anchor_arrival_id === null ? null : episodeId(w.partition_key, w.anchor_arrival_id, config.configuration_version) };
    });
    const byWindow = new Map(windows.map(w => [windowKey(w.partition_key, w.started_at), w]));
    if (byWindow.size !== windows.length) throw new Error("duplicate_window");
    const memberships = data.memberships.map(m => {
      const w = byWindow.get(windowKey(m.partition_key, m.window_started_at));
      const at = parseUtcMicroseconds(m.occurred_at);
      if (!w || w.anchor_arrival_id !== m.anchor_arrival_id || at < parseUtcMicroseconds(w.started_at)
        || at >= parseUtcMicroseconds(w.deadline_at) || at > known) throw new Error("membership_integrity");
      return { ...m, episode_id: w.episode_id };
    });
    if (new Set(memberships.map(m => m.arrival_id)).size !== memberships.length) throw new Error("duplicate_membership");
    return {
      windows, memberships,
      quality: {
        scope: "analytic_prefix_and_undated" as const,
        examined: data.prefix_arrival_count, eligible: data.prefix_arrival_count - data.quality.length,
        excluded_distinct: data.quality.length, arrivals: data.quality,
      },
      provenance: {
        source_contract: "agrelli.journey.sources.v1" as const, query_version: JOURNEY_EPISODES_QUERY_VERSION,
        organization_id: organization, connection_id: config.connection_id, funnel_version_id: config.funnel_version_id,
        configuration_version: config.configuration_version, configuration_digest: fingerprint(config),
        analytic_origin: canonicalTime(config.analytic_origin), known_at: canonicalTime(query.as_of),
        knowledge_mode: query.knowledge_mode, source_canonicalization: JOURNEY_SOURCE_CANONICALIZATION_VERSION, source_digest: data.source_digest,
        source_event_count: data.source_event_count, source_arrival_count: data.source_arrival_count,
        aggregation: "complete" as const, observations: "unknown" as const,
        replay: "complete_prefix" as const,
      },
    };
  } catch {
    throw new Error("journey_episodes_unavailable");
  }
}
export type JourneyEpisodeFormation = Awaited<ReturnType<typeof readJourneyEpisodes>>;
