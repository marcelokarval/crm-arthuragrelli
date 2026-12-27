import { z } from "zod";
import { isPositiveMillisecondsBelow, parseUtcMicroseconds } from "./time";

export const ANALYTICS_CONTRACT_VERSION = "agrelli.journey.analytics.v1" as const;
// Limites de transporte/complexidade; não definem janela ou retenção comercial.
export const ANALYTICS_LIMITS = { pages: 32, filter_groups: 12, predicates: 8, evidence_page: 100 } as const;
const version = z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
export const analyticsTimestampSchema = z.string().refine((value) => {
  try { parseUtcMicroseconds(value); return true; } catch { return false; }
}, { message: "timestamp_invalid", abort: true });
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const duration = z.number().int().positive().max(31_536_000_000);
const timestamp = analyticsTimestampSchema;
const timezone = z.string().max(80).refine((value) => {
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; }
}, "timezone_invalid");

export const analyticsPageSchema = z.strictObject({ site_id: z.uuid().toLowerCase(), page_id: z.uuid().toLowerCase(), page_version_id: z.uuid().toLowerCase() });
export type AnalyticsPage = z.infer<typeof analyticsPageSchema>;
export const analyticsPageKey = (page: AnalyticsPage) => `${page.site_id}/${page.page_id}/${page.page_version_id}`;
const pages = z.array(analyticsPageSchema).min(1).max(ANALYTICS_LIMITS.pages).refine(
  (values) => new Set(values.map(analyticsPageKey)).size === values.length, "duplicate_page",
);

export const analyticsPolicySchema = z.strictObject({
  version,
  window_ms: duration,
  interval: z.literal("half_open"),
  reentry: z.literal("first_eligible_anchor"),
  reach: z.literal("strictly_after_anchor"),
  time_basis: z.enum(["provider_occurred_at", "client_occurred_at"]),
  identity_scope: z.literal("organization_connection_technical_identity_funnel"),
});

export const analyticsAvailabilitySchema = z.enum(["available", "absent", "null", "empty_object", "empty_array", "provider_error", "invalid"]);
const field = z.enum(["device.device", "signal.bot", "signal.vpn", "identity.confidence.score", "campaign.reference"]);
// AST limitada: AND de grupos; cada grupo correlaciona UM arrival/snapshot.
export const analyticsPredicateSchema = z.union([
  z.strictObject({ field, operator: z.literal("state"), value: analyticsAvailabilitySchema }),
  z.strictObject({ field: z.literal("device.device"), operator: z.literal("eq"), value: z.enum(["iphone", "ipad", "android", "desktop"]) }),
  z.strictObject({ field: z.literal("signal.bot"), operator: z.literal("eq"), value: z.enum(["notdetected", "not_detected", "good", "bad"]) }),
  z.strictObject({ field: z.literal("signal.vpn"), operator: z.literal("eq"), value: z.boolean() }),
  z.strictObject({ field: z.literal("identity.confidence.score"), operator: z.enum(["eq", "gte", "lte"]), value: z.number().min(0).max(1) }),
  z.strictObject({ field: z.literal("campaign.reference"), operator: z.literal("eq"), value: digest, key_version: version, provenance: z.literal("client_declared") }),
]);
export const analyticsFilterGroupSchema = z.strictObject({
  scope: z.enum(["entry", "target", "episode_any"]),
  correlation: z.literal("same_arrival_snapshot"),
  predicates: z.array(analyticsPredicateSchema).min(1).max(ANALYTICS_LIMITS.predicates),
});

/** Input de cliente: não aceita tenant, papel, manifesto, checkpoint nem código. */
export const analyticsQuerySchema = z.strictObject({
  contract_version: z.literal(ANALYTICS_CONTRACT_VERSION),
  connection_id: z.uuid(),
  funnel_version_id: z.uuid(),
  cohort: z.strictObject({ from: timestamp, to: timestamp, timezone }),
  as_of: timestamp,
  knowledge_mode: z.enum(["as_known", "corrected"]),
  policy: analyticsPolicySchema,
  entry_pages: pages,
  // Um alvo por análise v1: evita somar alcances sobrepostos como conversões.
  target_pages: z.tuple([analyticsPageSchema]),
  attribution: z.literal("entry_client_declared"),
  relation: z.literal("eventual_reach"),
  filters: z.array(analyticsFilterGroupSchema).max(ANALYTICS_LIMITS.filter_groups),
}).superRefine((q, ctx) => {
  if (parseUtcMicroseconds(q.cohort.from) >= parseUtcMicroseconds(q.cohort.to)) ctx.addIssue({ code: "custom", message: "cohort_interval_invalid" });
  if (parseUtcMicroseconds(q.as_of) < parseUtcMicroseconds(q.cohort.from)) ctx.addIssue({ code: "custom", message: "knowledge_before_cohort" });
  if (parseUtcMicroseconds(q.cohort.to) - parseUtcMicroseconds(q.cohort.from) > 366n * 86_400_000_000n) ctx.addIssue({ code: "custom", message: "query_range_limit" });
});

export const analyticsEpisodeStateSchema = z.strictObject({
  maturity: z.enum(["open", "matured"]),
  reach: z.enum(["reached", "not_observed", "indeterminate"]),
});

export const analyticsCountsSchema = z.strictObject({
  episodes_total: count,
  matured_total: count,
  matured_reached: count,
  matured_without_observed_reach: count,
  matured_indeterminate: count,
  open_total: count,
  open_reached: count,
  open_without_observed_reach: count,
  open_indeterminate: count,
  matured_evaluable: count,
  matured_rate: z.number().min(0).max(1).nullable(),
}).superRefine((c, ctx) => {
  const expectedRate = c.matured_evaluable === 0 ? null : c.matured_reached / c.matured_evaluable;
  if (c.matured_total !== c.matured_reached + c.matured_without_observed_reach + c.matured_indeterminate ||
      c.open_total !== c.open_reached + c.open_without_observed_reach + c.open_indeterminate ||
      c.episodes_total !== c.matured_total + c.open_total ||
      c.matured_evaluable !== c.matured_reached + c.matured_without_observed_reach ||
      (expectedRate === null ? c.matured_rate !== null : c.matured_rate === null || Math.abs(expectedRate - c.matured_rate) > 1e-12)) {
    ctx.addIssue({ code: "custom", message: "counts_do_not_reconcile" });
  }
});

export const analyticsVersionsSchema = z.strictObject({
  engine: version, catalog: version, page_catalog: version, page_resolver: version,
  identity: version, extractor: version, attribution: version, retention: version,
});

/** Metadados internos. Validação estrutural NÃO certifica conteúdo ou retenção. */
export const analyticsRunSchema = z.strictObject({
  contract_version: z.literal(ANALYTICS_CONTRACT_VERSION),
  run_id: z.uuid(), organization_id: z.uuid(), query: analyticsQuerySchema,
  created_at: timestamp, expires_at: timestamp, data_through: timestamp.nullable(),
  result_digest: digest,
  versions: analyticsVersionsSchema,
  inputs: z.strictObject({
    fact_set_id: z.uuid(), digest,
    facts_expires_at: timestamp,
    anchor_replay: z.discriminatedUnion("kind", [
      z.strictObject({ kind: z.literal("complete_prefix"), partition_origin: timestamp }),
      z.strictObject({ kind: z.literal("checkpoint"), checkpoint_id: z.uuid(), checkpoint_version: version, partition_origin: timestamp, before: timestamp }),
    ]),
  }),
}).superRefine((r, ctx) => {
  const expires = parseUtcMicroseconds(r.expires_at);
  if (expires <= parseUtcMicroseconds(r.created_at) || expires > parseUtcMicroseconds(r.inputs.facts_expires_at)) ctx.addIssue({ code: "custom", message: "retention_interval_invalid" });
  if (parseUtcMicroseconds(r.query.as_of) > parseUtcMicroseconds(r.created_at) || (r.data_through !== null && parseUtcMicroseconds(r.data_through) > parseUtcMicroseconds(r.query.as_of))) ctx.addIssue({ code: "custom", message: "knowledge_interval_invalid" });
  const replayStart = r.inputs.anchor_replay.kind === "complete_prefix" ? r.inputs.anchor_replay.partition_origin : r.inputs.anchor_replay.before;
  if (parseUtcMicroseconds(replayStart) > parseUtcMicroseconds(r.query.cohort.from)) ctx.addIssue({ code: "custom", message: "anchor_prefix_missing" });
  if (r.inputs.anchor_replay.kind === "checkpoint" && parseUtcMicroseconds(r.inputs.anchor_replay.partition_origin) > parseUtcMicroseconds(r.inputs.anchor_replay.before)) ctx.addIssue({ code: "custom", message: "checkpoint_origin_invalid" });
});

export const analyticsQualityReasonSchema = z.enum(["missing_identity", "ambiguous_identity", "unresolved_page", "ambiguous_page", "missing_clock", "incompatible_clock", "clock_tie", "incomplete_observation", "missing_context"]);
const quality = z.strictObject({
  scope: z.literal("analytic_prefix_and_undated"),
  bounds: z.strictObject({ occurred_from: timestamp, occurred_from_inclusive: z.literal(true), occurred_to: z.null(), known_at: timestamp, includes_undated: z.literal(true) }),
  grain: z.literal("arrival"), examined: count, eligible: count, excluded_distinct: count,
  reasons: z.array(z.strictObject({ reason: analyticsQualityReasonSchema, count })).max(9),
}).superRefine((q, ctx) => {
  if (q.examined !== q.eligible + q.excluded_distinct || q.reasons.some((r) => r.count > q.examined) || new Set(q.reasons.map((r) => r.reason)).size !== q.reasons.length) ctx.addIssue({ code: "custom", message: "quality_counts_invalid" });
});

/** Identidade de relação semântica; posições/arestas desenhadas não entram. */
export const analyticsRelationId = (source: AnalyticsPage, target: AnalyticsPage) => `eventual_reach:${analyticsPageKey(source)}:${analyticsPageKey(target)}`;
const relationId = z.string().regex(/^eventual_reach:[a-fA-F0-9/-]+:[a-fA-F0-9/-]+$/).max(256);
export const analyticsRelationSchema = z.strictObject({
  relation_id: relationId,
  kind: z.literal("eventual_reach"),
  source_page: analyticsPageSchema,
  target_page: analyticsPageSchema,
  matured_reached: count,
  open_reached: count,
}).refine((r) => r.relation_id === analyticsRelationId(r.source_page, r.target_page), "relation_identity_invalid");

/** Resultado integral. Itens/cursores de evidência ficam em outro envelope. */
export const analyticsResultSchema = z.strictObject({
  run: analyticsRunSchema,
  coverage: z.strictObject({ aggregation: z.literal("complete"), observations: z.enum(["sufficient", "partial", "unknown"]) }),
  totals: analyticsCountsSchema,
  entry_segments: z.array(z.strictObject({ entry_page: analyticsPageSchema, counts: analyticsCountsSchema })).max(ANALYTICS_LIMITS.pages),
  relations: z.array(analyticsRelationSchema).max(ANALYTICS_LIMITS.pages),
  quality,
  elapsed: z.strictObject({
    grain: z.literal("matured_reached_episode"), clock_compatible_n: count,
    p50_ms: z.number().nonnegative().nullable(), p90_ms: z.number().nonnegative().nullable(),
  }),
}).superRefine((r, ctx) => {
  if (parseUtcMicroseconds(r.quality.bounds.occurred_from) !== parseUtcMicroseconds(r.run.inputs.anchor_replay.partition_origin) ||
      parseUtcMicroseconds(r.quality.bounds.known_at) !== parseUtcMicroseconds(r.run.query.as_of)) ctx.addIssue({ code: "custom", message: "quality_scope_mismatch" });
  const keys = r.entry_segments.map((s) => analyticsPageKey(s.entry_page));
  const allowed = new Set(r.run.query.entry_pages.map(analyticsPageKey));
  if (new Set(keys).size !== keys.length || keys.some((key) => !allowed.has(key))) ctx.addIssue({ code: "custom", message: "entry_partition_invalid" });
  const target = analyticsPageKey(r.run.query.target_pages[0]);
  const relationSources = r.relations.map((edge) => analyticsPageKey(edge.source_page));
  if (new Set(relationSources).size !== relationSources.length || r.relations.length !== r.entry_segments.length) ctx.addIssue({ code: "custom", message: "relation_partition_invalid" });
  for (const edge of r.relations) {
    const segment = r.entry_segments.find((s) => analyticsPageKey(s.entry_page) === analyticsPageKey(edge.source_page));
    if (!segment || analyticsPageKey(edge.target_page) !== target || edge.matured_reached !== segment.counts.matured_reached || edge.open_reached !== segment.counts.open_reached) ctx.addIssue({ code: "custom", message: "relation_count_mismatch" });
  }
  for (const key of Object.keys(r.totals) as (keyof typeof r.totals)[]) {
    if (key !== "matured_rate" && r.entry_segments.reduce((n, s) => n + s.counts[key]!, 0) !== r.totals[key]) ctx.addIssue({ code: "custom", message: `segment_total_mismatch:${key}` });
  }
  const e = r.elapsed;
  if (e.clock_compatible_n > r.totals.matured_reached ||
      (e.clock_compatible_n === 0 ? e.p50_ms !== null || e.p90_ms !== null : e.p50_ms === null || e.p90_ms === null || e.p50_ms <= 0 || e.p90_ms <= 0 || e.p50_ms > e.p90_ms || e.p90_ms >= r.run.query.policy.window_ms || (e.clock_compatible_n === 1 && e.p50_ms !== e.p90_ms))) ctx.addIssue({ code: "custom", message: "elapsed_population_invalid" });
});

export const analyticsEvidenceItemSchema = z.strictObject({
  references_scope: z.literal("minimal_witnesses"),
  episode_id: z.uuid(), anchor_arrival_id: z.uuid(), target_arrival_id: z.uuid().nullable(),
  anchor_page: analyticsPageSchema, target_page: analyticsPageSchema.nullable(),
  started_at: timestamp, deadline_at: timestamp,
  state: analyticsEpisodeStateSchema,
  elapsed_ms: z.number().nonnegative().nullable(),
  snapshot_ids: z.array(z.uuid()).min(1).max(100),
  context_revision_ids: z.array(z.uuid()).min(1).max(100),
  reasons: z.array(analyticsQualityReasonSchema).max(9),
}).superRefine((e, ctx) => {
  const reached = e.state.reach === "reached";
  if (parseUtcMicroseconds(e.started_at) >= parseUtcMicroseconds(e.deadline_at) ||
      reached !== (e.target_arrival_id !== null && e.target_page !== null) ||
      (reached && (e.target_arrival_id === e.anchor_arrival_id || e.elapsed_ms === null)) ||
      (!reached && (e.target_arrival_id !== null || e.target_page !== null || e.elapsed_ms !== null)) ||
      (e.elapsed_ms !== null && !isPositiveMillisecondsBelow(e.elapsed_ms, parseUtcMicroseconds(e.deadline_at) - parseUtcMicroseconds(e.started_at))) ||
      (e.state.reach === "indeterminate" && e.reasons.length === 0)) ctx.addIssue({ code: "custom", message: "evidence_state_invalid" });
});

export const analyticsEvidenceSelectionSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("all") }),
  z.strictObject({ kind: z.literal("entry_page"), page: analyticsPageSchema }),
  z.strictObject({ kind: z.literal("relation"), relation_id: relationId }),
  z.strictObject({ kind: z.literal("outcome"), state: analyticsEpisodeStateSchema }),
]);
export const analyticsEvidenceRequestSchema = z.strictObject({
  run_id: z.uuid(), limit: z.number().int().min(1).max(ANALYTICS_LIMITS.evidence_page),
  selection: analyticsEvidenceSelectionSchema,
  cursor: z.string().regex(/^[a-zA-Z0-9_-]{1,512}$/).nullable(),
});
export const analyticsEvidencePageSchema = z.strictObject({
  contract_version: z.literal(ANALYTICS_CONTRACT_VERSION), run_id: z.uuid(),
  selection: analyticsEvidenceSelectionSchema,
  items: z.array(analyticsEvidenceItemSchema).max(ANALYTICS_LIMITS.evidence_page),
  matched_total: count,
  next_cursor: z.string().regex(/^[a-zA-Z0-9_-]{1,512}$/).nullable(),
  cursor_expires_at: timestamp.nullable(),
}).superRefine((p, ctx) => {
  if (p.items.length > p.matched_total || new Set(p.items.map((i) => i.episode_id)).size !== p.items.length ||
      (p.next_cursor === null) !== (p.cursor_expires_at === null)) ctx.addIssue({ code: "custom", message: "evidence_page_invalid" });
  const selection = p.selection;
  for (const [index, item] of p.items.entries()) {
    const matches = selection.kind === "all" ||
      (selection.kind === "outcome" && item.state.maturity === selection.state.maturity && item.state.reach === selection.state.reach) ||
      (selection.kind === "entry_page" && analyticsPageKey(item.anchor_page) === analyticsPageKey(selection.page)) ||
      (selection.kind === "relation" && item.state.reach === "reached" && item.target_page !== null && analyticsRelationId(item.anchor_page, item.target_page) === selection.relation_id);
    if (!matches) ctx.addIssue({ code: "custom", message: "evidence_selection_mismatch", path: ["items", index] });
  }
});

export const analyticsErrorCodeSchema = z.enum(["invalid_query", "forbidden", "not_found", "run_expired", "cursor_expired", "invalid_cursor", "limit_exceeded", "unavailable"]);
export const analyticsErrorSchema = z.strictObject({ code: analyticsErrorCodeSchema });
/** Configuração somente servidor; sem default e sem concessão por template. */
export const analyticsRetentionPolicySchema = z.strictObject({ version, run_ttl_ms: duration, cursor_ttl_ms: duration }).refine((p) => p.cursor_ttl_ms <= p.run_ttl_ms, "cursor_ttl_exceeds_run");

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;
export type AnalyticsPolicy = z.infer<typeof analyticsPolicySchema>;
export type AnalyticsRun = z.infer<typeof analyticsRunSchema>;
export type AnalyticsCounts = z.infer<typeof analyticsCountsSchema>;
export type AnalyticsEpisodeState = z.infer<typeof analyticsEpisodeStateSchema>;
export type AnalyticsResult = z.infer<typeof analyticsResultSchema>;
export type AnalyticsEvidencePage = z.infer<typeof analyticsEvidencePageSchema>;
export type AnalyticsEvidenceItem = z.infer<typeof analyticsEvidenceItemSchema>;
export type AnalyticsEvidenceRequest = z.infer<typeof analyticsEvidenceRequestSchema>;
export type AnalyticsEvidenceSelection = z.infer<typeof analyticsEvidenceSelectionSchema>;
export type AnalyticsRelation = z.infer<typeof analyticsRelationSchema>;
export type AnalyticsFilterGroup = z.infer<typeof analyticsFilterGroupSchema>;
export type AnalyticsVersions = z.infer<typeof analyticsVersionsSchema>;
export type AnalyticsRetentionPolicy = z.infer<typeof analyticsRetentionPolicySchema>;
export type AnalyticsErrorCode = z.infer<typeof analyticsErrorCodeSchema>;
