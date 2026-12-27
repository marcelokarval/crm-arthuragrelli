import { describe, expect, it } from "vitest";
import { FINGERPRINT_360_CATALOG } from "../../fingerprint/360/catalog";
import { fingerprint360Query } from "../../fingerprint/360/report";
import {
  analyticsCountsSchema,
  analyticsEvidencePageSchema,
  analyticsEvidenceItemSchema,
  analyticsRetentionPolicySchema,
  analyticsPredicateSchema,
  analyticsEvidenceRequestSchema,
  analyticsRelationId,
  analyticsPolicySchema,
  analyticsQuerySchema,
  analyticsResultSchema,
  analyticsRunSchema,
  type AnalyticsQuery,
  type AnalyticsRun,
} from "./contract";

const id = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
const page = { site_id: id(1), page_id: id(2), page_version_id: id(3) };
const policy = {
  version: "episode.v1",
  window_ms: 3600000,
  interval: "half_open" as const,
  reentry: "first_eligible_anchor" as const,
  reach: "strictly_after_anchor" as const,
  time_basis: "provider_occurred_at" as const,
  identity_scope: "organization_connection_technical_identity_funnel" as const,
};

export function queryFixture(): AnalyticsQuery {
  return {
    contract_version: "agrelli.journey.analytics.v1",
    connection_id: id(4),
    funnel_version_id: id(5),
    cohort: { from: "2026-10-01T00:00:00.000Z", to: "2026-10-02T00:00:00.000Z", timezone: "America/Bahia" },
    as_of: "2026-10-03T00:00:00.000Z",
    knowledge_mode: "as_known",
    policy,
    entry_pages: [page],
    target_pages: [{ ...page, page_id: id(6), page_version_id: id(7) }],
    attribution: "entry_client_declared",
    relation: "eventual_reach",
    filters: [],
  };
}

export function countsFixture() {
  return {
    episodes_total: 10,
    matured_total: 8,
    matured_reached: 2,
    matured_without_observed_reach: 5,
    matured_indeterminate: 1,
    open_total: 2,
    open_reached: 1,
    open_without_observed_reach: 1,
    open_indeterminate: 0,
    matured_evaluable: 7,
    matured_rate: 2 / 7,
  };
}

export function runFixture(): AnalyticsRun {
  return {
    contract_version: "agrelli.journey.analytics.v1",
    run_id: id(10),
    organization_id: id(11),
    query: queryFixture(),
    created_at: "2026-10-03T00:00:00.000Z",
    expires_at: "2026-10-04T00:00:00.000Z",
    data_through: "2026-10-02T23:00:00.000Z",
    result_digest: "a".repeat(64),
    versions: {
      engine: "analytics.v1", catalog: "fields.v1", page_catalog: "pages.v1",
      page_resolver: "resolver.v1", identity: "identity.v1", extractor: "fp360.v1",
      attribution: "client_declared.v1", retention: "test-retention.v1",
    },
    inputs: {
      fact_set_id: id(12), digest: "b".repeat(64),
      facts_expires_at: "2026-10-04T00:00:00.000Z",
      anchor_replay: { kind: "complete_prefix", partition_origin: "2026-01-01T00:00:00.000Z" },
    },
  };
}

describe("contrato analítico estrito e minimizado", () => {
  it("query/run/evidência preservam fronteiras de 1us e rejeitam datas inválidas sem throw", () => {
    const q = queryFixture();
    const from = "2026-10-01T00:00:00.000001Z";
    const to = "2026-10-01T00:00:00.000002Z";
    expect(analyticsQuerySchema.safeParse({ ...q, cohort: { ...q.cohort, from, to } }).success).toBe(true);
    expect(analyticsQuerySchema.safeParse({ ...q, cohort: { ...q.cohort, from, to }, as_of: "2026-10-01T00:00:00.000000Z" }).success).toBe(false);
    const run = runFixture();
    expect(analyticsRunSchema.safeParse({ ...run, expires_at: "2026-10-04T00:00:00.000001Z" }).success).toBe(false);
    expect(analyticsRunSchema.safeParse({ ...run, data_through: "2026-10-03T00:00:00.000001Z" }).success).toBe(false);
    expect(analyticsRunSchema.safeParse({ ...run, inputs: { ...run.inputs, anchor_replay: { kind: "checkpoint", checkpoint_id: id(30), checkpoint_version: "checkpoint.v1", partition_origin: "2026-01-01T00:00:00.000Z", before: from } } }).success).toBe(false);
    const item = {
      episode_id: id(20), anchor_arrival_id: id(21), target_arrival_id: id(24),
      anchor_page: page, target_page: q.target_pages[0],
      started_at: "2026-10-01T00:00:00.000000Z", deadline_at: to,
      state: { maturity: "matured", reach: "reached" }, elapsed_ms: 0.001,
      references_scope: "minimal_witnesses", snapshot_ids: [id(22)], context_revision_ids: [id(23)], reasons: [],
    };
    expect(analyticsEvidenceItemSchema.safeParse(item).success).toBe(true);
    expect(analyticsEvidenceItemSchema.safeParse({ ...item, elapsed_ms: 0.002 }).success).toBe(false);
    for (const invalid of ["2026-02-30T00:00:00Z", "invalid", "2026-10-01T00:00:00.0000001Z"]) {
      expect(analyticsQuerySchema.safeParse({ ...q, as_of: invalid }).success).toBe(false);
      expect(analyticsRunSchema.safeParse({ ...run, expires_at: invalid }).success).toBe(false);
      expect(analyticsEvidenceItemSchema.safeParse({ ...item, started_at: invalid }).success).toBe(false);
    }
  });

  it("aceita consulta versionada sem impor 24h", () => {
    expect(analyticsQuerySchema.parse(queryFixture()).policy.window_ms).toBe(3600000);
    const withoutWindow: Record<string, unknown> = { ...policy };
    delete withoutWindow.window_ms;
    expect(analyticsPolicySchema.safeParse(withoutWindow).success).toBe(false);
  });

  it.each(["organization_id", "role", "checkpoint", "sql", "raw", "capabilities"])("rejeita autoridade/dados extras: %s", (field) => {
    expect(analyticsQuerySchema.safeParse({ ...queryFixture(), [field]: "forged" }).success).toBe(false);
  });

  it("rejeita período invertido, timezone inválido e página sem namespace", () => {
    const q = queryFixture();
    expect(analyticsQuerySchema.safeParse({ ...q, cohort: { ...q.cohort, to: q.cohort.from } }).success).toBe(false);
    expect(analyticsQuerySchema.safeParse({ ...q, cohort: { ...q.cohort, timezone: "Mars/Olympus" } }).success).toBe(false);
    expect(analyticsQuerySchema.safeParse({ ...q, entry_pages: [{ page_id: id(2) }] }).success).toBe(false);
    expect(analyticsQuerySchema.safeParse({ ...q, entry_pages: [page, page] }).success).toBe(false);
    const lower = { ...page, page_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" };
    expect(analyticsQuerySchema.safeParse({ ...q, entry_pages: [lower, { ...lower, page_id: lower.page_id.toUpperCase() }] }).success).toBe(false);
    expect(analyticsQuerySchema.safeParse({ ...q, target_pages: [page, q.target_pages[0]] }).success).toBe(false);
  });

  it("tipa filtros por campo, separa escopos e não aceita campanha literal", () => {
    const q = queryFixture();
    const group = { scope: "entry", correlation: "same_arrival_snapshot", predicates: [{ field: "signal.vpn", operator: "eq", value: false }] };
    expect(analyticsQuerySchema.safeParse({ ...q, filters: [group] }).success).toBe(true);
    expect(analyticsQuerySchema.safeParse({ ...q, filters: [{ ...group, predicates: [{ field: "identity.confidence.score", operator: "gte", value: 0 }] }] }).success).toBe(true);
    for (const predicate of [
      { field: "signal.vpn", operator: "eq", value: "false" },
      { field: "signal.bot", operator: "eq", value: false },
      { field: "device.device", operator: "eq", value: "mobile" },
      { field: "identity.confidence.score", operator: "gte", value: 2 },
      { field: "campaign.reference", operator: "eq", value: "Campanha pessoal" },
      { field: "signal.bot", operator: "state", value: "false" },
      { field: "raw.email", operator: "eq", value: "x" },
    ]) expect(analyticsQuerySchema.safeParse({ ...q, filters: [{ ...group, predicates: [predicate] }] }).success).toBe(false);
    expect(analyticsQuerySchema.safeParse({ ...q, filters: [{ ...group, scope: "current" }] }).success).toBe(false);
  });

  it("conserva denominador maturado total e avaliável distintos", () => {
    expect(analyticsCountsSchema.safeParse(countsFixture()).success).toBe(true);
    expect(analyticsCountsSchema.safeParse({ ...countsFixture(), matured_evaluable: 8 }).success).toBe(false);
    expect(analyticsCountsSchema.safeParse({ ...countsFixture(), matured_rate: 3 / 7 }).success).toBe(false);
    expect(analyticsCountsSchema.safeParse({ ...countsFixture(), episodes_total: 9 }).success).toBe(false);
  });

  it("run precisa de fatos, versões e prazo, não só hash", () => {
    const run = runFixture();
    expect(analyticsRunSchema.safeParse(run).success).toBe(true);
    expect(analyticsRunSchema.safeParse({ ...run, inputs: undefined }).success).toBe(false);
    expect(analyticsRunSchema.safeParse({ ...run, expires_at: "2026-10-05T00:00:00.000Z" }).success).toBe(false);
    expect(analyticsRunSchema.safeParse({ ...run, inputs: { ...run.inputs, anchor_replay: { kind: "fixed_lookback", hours: 24 } } }).success).toBe(false);
  });

  it("partição de páginas reconcilia totals integrais e qualidade tem grão separado", () => {
    const result = {
      run: runFixture(), totals: countsFixture(),
      coverage: { aggregation: "complete", observations: "partial" },
      entry_segments: [{ entry_page: page, counts: countsFixture() }],
      relations: [{ relation_id: analyticsRelationId(page, queryFixture().target_pages[0]), kind: "eventual_reach", source_page: page, target_page: queryFixture().target_pages[0], matured_reached: 2, open_reached: 1 }],
      quality: { scope: "analytic_prefix_and_undated", bounds: { occurred_from: "2026-01-01T00:00:00.000Z", occurred_from_inclusive: true, occurred_to: null, known_at: "2026-10-03T00:00:00.000Z", includes_undated: true }, grain: "arrival", examined: 13, eligible: 10, excluded_distinct: 3, reasons: [{ reason: "missing_identity", count: 3 }] },
      elapsed: { grain: "matured_reached_episode", clock_compatible_n: 2, p50_ms: 1000, p90_ms: 2000 },
    };
    expect(analyticsResultSchema.safeParse(result).success).toBe(true);
    expect(analyticsResultSchema.safeParse({ ...result, quality: { ...result.quality, scope: "cohort" } }).success).toBe(false);
    for (const changed of [
      { occurred_from: result.run.query.cohort.from }, { known_at: "2026-10-03T00:00:00.000001Z" },
      { occurred_to: result.run.query.cohort.to }, { includes_undated: false }, { occurred_from_inclusive: false },
    ]) expect(analyticsResultSchema.safeParse({ ...result, quality: { ...result.quality, bounds: { ...result.quality.bounds, ...changed } } }).success).toBe(false);
    expect(analyticsResultSchema.safeParse({ ...result, quality: { ...result.quality, bounds: { ...result.quality.bounds, occurred_from: "2026-01-01T00:00:00.000000Z", known_at: "2026-10-03T00:00:00.000000Z" } } }).success).toBe(true);
    const checkpoint = { kind: "checkpoint", checkpoint_id: id(30), checkpoint_version: "checkpoint.v1", partition_origin: result.quality.bounds.occurred_from, before: result.run.query.cohort.from };
    const checkpointRun = { ...result.run, inputs: { ...result.run.inputs, anchor_replay: checkpoint } };
    expect(analyticsResultSchema.safeParse({ ...result, run: checkpointRun }).success).toBe(true);
    expect(analyticsRunSchema.safeParse({ ...checkpointRun, inputs: { ...checkpointRun.inputs, anchor_replay: { ...checkpoint, partition_origin: result.run.query.cohort.to } } }).success).toBe(false);
    const { partition_origin: _origin, ...withoutOrigin } = checkpoint;
    expect(analyticsRunSchema.safeParse({ ...checkpointRun, inputs: { ...checkpointRun.inputs, anchor_replay: withoutOrigin } }).success).toBe(false);
    expect(analyticsResultSchema.safeParse({ ...result, entry_segments: [] }).success).toBe(false);
    expect(analyticsResultSchema.safeParse({ ...result, elapsed: { ...result.elapsed, clock_compatible_n: 3 } }).success).toBe(false);
    expect(analyticsResultSchema.safeParse({ ...result, quality: { ...result.quality, excluded_distinct: 4 } }).success).toBe(false);
    expect(analyticsResultSchema.safeParse({ ...result, relations: [] }).success).toBe(false);
    expect(analyticsResultSchema.safeParse({ ...result, relations: [{ ...result.relations[0], matured_reached: 3 }] }).success).toBe(false);
    expect(analyticsResultSchema.safeParse({ ...result, relations: [{ ...result.relations[0], relation_id: "drawn-edge" }] }).success).toBe(false);
    for (const [n, p50, p90, valid] of [
      [0, null, null, true], [1, 1000, 1000, true], [2, 1000, 2000, true],
      [1, 1000, 2000, false], [1, 0, 0, false], [2, 0, 2000, false],
      [2, 0, 0, false], [2, 1000, 0, false], [0, 1000, 1000, false],
    ] as const) expect(analyticsResultSchema.safeParse({ ...result, elapsed: { ...result.elapsed, clock_compatible_n: n, p50_ms: p50, p90_ms: p90 } }).success).toBe(valid);
  });

  it("paginação de evidências não transporta totais analíticos nem autoriza acesso", () => {
    const pageResult = { contract_version: "agrelli.journey.analytics.v1", run_id: id(10), selection: { kind: "all" }, items: [], matched_total: 0, next_cursor: null, cursor_expires_at: null };
    expect(analyticsEvidencePageSchema.safeParse(pageResult).success).toBe(true);
    expect(analyticsEvidencePageSchema.safeParse({ ...pageResult, totals: countsFixture() }).success).toBe(false);
    expect(analyticsEvidencePageSchema.safeParse({ ...pageResult, next_cursor: "opaque" }).success).toBe(false);
  });

  it("evidência negativa/indeterminada não fabrica alvo nem tempo", () => {
    const item = {
      episode_id: id(20), anchor_arrival_id: id(21), target_arrival_id: null,
      anchor_page: page, target_page: null,
      started_at: "2026-10-01T00:00:00.000Z", deadline_at: "2026-10-01T01:00:00.000Z",
      state: { maturity: "matured", reach: "indeterminate" }, elapsed_ms: null,
      references_scope: "minimal_witnesses", snapshot_ids: [id(22)], context_revision_ids: [id(23)], reasons: ["incompatible_clock"],
    };
    expect(analyticsEvidenceItemSchema.safeParse(item).success).toBe(true);
    expect(analyticsEvidenceItemSchema.safeParse({ ...item, references_scope: "all_memberships" }).success).toBe(false);
    expect(analyticsEvidenceItemSchema.safeParse({ ...item, reasons: [] }).success).toBe(false);
    expect(analyticsEvidenceItemSchema.safeParse({ ...item, target_arrival_id: id(24) }).success).toBe(false);
    const reached = { ...item, state: { maturity: "matured", reach: "reached" }, target_arrival_id: id(24), target_page: page, elapsed_ms: 1000, reasons: [] };
    expect(analyticsEvidenceItemSchema.safeParse(reached).success).toBe(true);
    for (const elapsed_ms of [null, 0, 3600000]) expect(analyticsEvidenceItemSchema.safeParse({ ...reached, elapsed_ms }).success).toBe(false);
    expect(analyticsEvidenceItemSchema.safeParse({ ...reached, target_arrival_id: reached.anchor_arrival_id }).success).toBe(false);
  });

  it("limites são tipados e checkpoint estrutural não aceita autocertificação", () => {
    const q = queryFixture();
    const predicate = { field: "signal.bot", operator: "state", value: "null" };
    const group = { scope: "episode_any", correlation: "same_arrival_snapshot", predicates: [predicate] };
    expect(analyticsQuerySchema.safeParse({ ...q, filters: [group] }).success).toBe(true);
    expect(analyticsQuerySchema.safeParse({ ...q, filters: Array(13).fill(group) }).success).toBe(false);
    expect(analyticsQuerySchema.safeParse({ ...q, filters: [{ ...group, predicates: Array(9).fill(predicate) }] }).success).toBe(false);
    const r = runFixture();
    const checkpoint = { kind: "checkpoint", checkpoint_id: id(30), checkpoint_version: "checkpoint.v1", partition_origin: "2026-01-01T00:00:00.000Z", before: q.cohort.from };
    expect(analyticsRunSchema.safeParse({ ...r, inputs: { ...r.inputs, anchor_replay: checkpoint } }).success).toBe(true);
    expect(analyticsRunSchema.safeParse({ ...r, inputs: { ...r.inputs, anchor_replay: { ...checkpoint, certified: true } } }).success).toBe(false);
    expect(analyticsRunSchema.safeParse({ ...r, inputs: { ...r.inputs, anchor_replay: { ...checkpoint, before: q.cohort.to } } }).success).toBe(false);
    expect(analyticsRetentionPolicySchema.safeParse({ version: "retention.v1" }).success).toBe(false);
    expect(analyticsRetentionPolicySchema.safeParse({ version: "retention.v1", run_ttl_ms: 1000, cursor_ttl_ms: 1001 }).success).toBe(false);
  });

  it("campos FP360 preservam nomes, políticas e valores do catálogo/DTO canônicos", () => {
    for (const [analyticField, dimension, catalogGroup, sourceField, sourcePolicy, value] of [
      ["device.device", "device", "device", "device", "device", "iphone"],
      ["signal.bot", "signal", "signals", "bot", "bot", "notdetected"],
      ["signal.vpn", "signal", "signals", "vpn", "boolean", false],
      ["identity.confidence.score", "identity", "identity", "confidence.score", "probability", 0],
    ] as const) {
      expect(FINGERPRINT_360_CATALOG.some((f) => f.group === catalogGroup && f.field === sourceField && f.policy === sourcePolicy)).toBe(true);
      expect(analyticsPredicateSchema.safeParse({ field: analyticField, operator: "eq", value }).success).toBe(true);
      expect(fingerprint360Query.safeParse({ from: queryFixture().cohort.from, to: queryFixture().cohort.to, filters: [{ dimension, field: sourceField, operator: "eq", value }] }).success).toBe(true);
    }
  });

  it("seleção de evidência referencia página/relação/outcome sem declarar autoridade", () => {
    const request = { run_id: id(10), limit: 20, cursor: null };
    for (const selection of [
      { kind: "all" }, { kind: "entry_page", page },
      { kind: "relation", relation_id: analyticsRelationId(page, queryFixture().target_pages[0]) },
      { kind: "outcome", state: { maturity: "matured", reach: "indeterminate" } },
    ]) expect(analyticsEvidenceRequestSchema.safeParse({ ...request, selection }).success).toBe(true);
    expect(analyticsEvidenceRequestSchema.safeParse({ ...request, selection: { kind: "relation", relation_id: "user-drawn" } }).success).toBe(false);
    expect(analyticsEvidenceRequestSchema.safeParse({ ...request, selection: { kind: "all", organization_id: id(11) } }).success).toBe(false);
  });

  it("cada item da página corresponde ao outcome, página ou relação selecionada", () => {
    const target = queryFixture().target_pages[0];
    const item = {
      episode_id: id(20), anchor_arrival_id: id(21), target_arrival_id: id(24),
      anchor_page: page, target_page: target,
      started_at: "2026-10-01T00:00:00.000Z", deadline_at: "2026-10-01T01:00:00.000Z",
      state: { maturity: "matured", reach: "reached" }, elapsed_ms: 1000,
      references_scope: "minimal_witnesses", snapshot_ids: [id(22)], context_revision_ids: [id(23)], reasons: [],
    };
    const negative = { ...item, target_arrival_id: null, target_page: null, elapsed_ms: null, state: { maturity: "open", reach: "not_observed" } };
    const envelope = { contract_version: "agrelli.journey.analytics.v1", run_id: id(10), items: [item], matched_total: 1, next_cursor: null, cursor_expires_at: null };
    const outcome = { kind: "outcome", state: item.state };
    const entry = { kind: "entry_page", page };
    const relation = { kind: "relation", relation_id: analyticsRelationId(page, target) };
    for (const selection of [{ kind: "all" }, outcome, entry, relation]) {
      expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection }).success).toBe(true);
      expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection, items: [], matched_total: 0 }).success).toBe(true);
    }
    expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection: outcome, items: [negative] }).success).toBe(false);
    expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection: outcome, items: [{ ...item, state: { maturity: "open", reach: "reached" } }] }).success).toBe(false);
    expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection: { kind: "entry_page", page: target } }).success).toBe(false);
    expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection: relation, items: [negative] }).success).toBe(false);
    expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection: relation, items: [{ ...item, target_page: page }] }).success).toBe(false);
    expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection: relation, items: [{ ...item, anchor_page: target }] }).success).toBe(false);
    expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection: entry, items: [negative] }).success).toBe(true);
    expect(analyticsEvidencePageSchema.safeParse({ ...envelope, selection: { kind: "all" }, items: [negative] }).success).toBe(true);
  });
});
