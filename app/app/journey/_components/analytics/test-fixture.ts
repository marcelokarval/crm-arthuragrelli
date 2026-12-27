import {
  analyticsRelationId,
  analyticsResultSchema,
  type AnalyticsCounts,
  type AnalyticsResult,
  type AnalyticsEvidencePage,
  type AnalyticsEvidenceSelection,
} from "@/lib/agrelli/journey/analytics/contract";

/** Dados sintéticos pequenos de teste, sem consulta, seed ou regra de coorte. */
export const testId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export function syntheticResult(runId = testId(10)): AnalyticsResult {
  const source = { site_id: testId(1), page_id: testId(2), page_version_id: testId(3) };
  const target = { ...source, page_id: testId(6), page_version_id: testId(7) };
  const counts: AnalyticsCounts = {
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
  return analyticsResultSchema.parse({
    run: {
      contract_version: "agrelli.journey.analytics.v1",
      run_id: runId,
      organization_id: testId(11),
      query: {
        contract_version: "agrelli.journey.analytics.v1",
        connection_id: testId(4),
        funnel_version_id: testId(5),
        cohort: {
          from: "2026-10-01T00:00:00.000Z",
          to: "2026-10-02T00:00:00.000Z",
          timezone: "America/Bahia",
        },
        as_of: "2026-10-03T00:00:00.000Z",
        knowledge_mode: "as_known",
        policy: {
          version: "synthetic.v1",
          window_ms: 3600000,
          interval: "half_open",
          reentry: "first_eligible_anchor",
          reach: "strictly_after_anchor",
          time_basis: "provider_occurred_at",
          identity_scope: "organization_connection_technical_identity_funnel",
        },
        entry_pages: [source],
        target_pages: [target],
        attribution: "entry_client_declared",
        relation: "eventual_reach",
        filters: [],
      },
      created_at: "2026-10-03T00:00:00.000Z",
      expires_at: "2026-10-04T00:00:00.000Z",
      data_through: null,
      result_digest: "a".repeat(64),
      versions: {
        engine: "v1",
        catalog: "v1",
        page_catalog: "v1",
        page_resolver: "v1",
        identity: "v1",
        extractor: "v1",
        attribution: "v1",
        retention: "v1",
      },
      inputs: {
        fact_set_id: testId(12),
        digest: "b".repeat(64),
        facts_expires_at: "2026-10-04T00:00:00.000Z",
        anchor_replay: { kind: "complete_prefix", partition_origin: "2026-01-01T00:00:00.000Z" },
      },
    },
    coverage: { aggregation: "complete", observations: "partial" },
    totals: counts,
    entry_segments: [{ entry_page: source, counts }],
    relations: [
      {
        relation_id: analyticsRelationId(source, target),
        kind: "eventual_reach",
        source_page: source,
        target_page: target,
        matured_reached: 2,
        open_reached: 1,
      },
    ],
    quality: {
      scope: "analytic_prefix_and_undated",
      bounds: {
        occurred_from: "2026-01-01T00:00:00.000Z",
        occurred_from_inclusive: true,
        occurred_to: null,
        known_at: "2026-10-03T00:00:00.000Z",
        includes_undated: true,
      },
      grain: "arrival",
      examined: 15,
      eligible: 12,
      excluded_distinct: 3,
      reasons: [{ reason: "missing_identity", count: 3 }],
    },
    elapsed: {
      grain: "matured_reached_episode",
      clock_compatible_n: 2,
      p50_ms: 10000,
      p90_ms: 20000,
    },
  });
}
export function syntheticEvidence(
  result: AnalyticsResult,
  selection: AnalyticsEvidenceSelection,
  matched = 1,
): AnalyticsEvidencePage {
  return {
    contract_version: "agrelli.journey.analytics.v1",
    run_id: result.run.run_id,
    selection,
    matched_total: matched,
    next_cursor: null,
    cursor_expires_at: null,
    items: [
      {
        episode_id: testId(20),
        anchor_arrival_id: testId(21),
        target_arrival_id: testId(22),
        anchor_page: result.entry_segments[0]!.entry_page,
        target_page: result.run.query.target_pages[0],
        started_at: "2026-10-01T00:00:00.000Z",
        deadline_at: "2026-10-01T01:00:00.000Z",
        state: { maturity: "matured", reach: "reached" },
        elapsed_ms: 10000,
        references_scope: "minimal_witnesses",
        snapshot_ids: [testId(23)],
        context_revision_ids: [testId(24)],
        reasons: [],
      },
    ],
  };
}
