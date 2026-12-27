import {
  ANALYTICS_CONTRACT_VERSION,
  analyticsEvidencePageSchema,
  analyticsPageKey,
  analyticsRelationId,
  analyticsResultSchema,
  type AnalyticsEvidenceItem,
  type AnalyticsEvidencePage,
  type AnalyticsEvidenceSelection,
  type AnalyticsPage,
  type AnalyticsResult,
} from "./contract";
import { summarizeEpisodes } from "./policy";

export const GOLDEN_FIXTURE_SOURCE = "synthetic" as const;
export const GOLDEN_FIXTURE_WINDOW_MS = 24 * 60 * 60 * 1000;

const organizationId = "10000000-0000-4000-8000-000000000001";
const connectionId = "10000000-0000-4000-8000-000000000002";
const funnelVersionId = "10000000-0000-4000-8000-000000000003";
const runId = "10000000-0000-4000-8000-000000000004";
const factSetId = "10000000-0000-4000-8000-000000000005";
const siteId = "20000000-0000-4000-8000-000000000001";

export const GOLDEN_PAGES = {
  A: {
    site_id: siteId,
    page_id: "20000000-0000-4000-8000-000000000011",
    page_version_id: "20000000-0000-4000-8000-000000000021",
  },
  B: {
    site_id: siteId,
    page_id: "20000000-0000-4000-8000-000000000012",
    page_version_id: "20000000-0000-4000-8000-000000000022",
  },
  form: {
    site_id: siteId,
    page_id: "20000000-0000-4000-8000-000000000013",
    page_version_id: "20000000-0000-4000-8000-000000000023",
  },
} satisfies Record<"A" | "B" | "form", AnalyticsPage>;

export interface GoldenEpisode {
  source: typeof GOLDEN_FIXTURE_SOURCE;
  episode_id: string;
  anchor_arrival_id: string;
  target_arrival_id: string | null;
  anchor_page: AnalyticsPage;
  target_page: AnalyticsPage | null;
  started_at: string;
  target_at: string | null;
  deadline_at: string;
  state: { maturity: "matured"; reach: "reached" | "not_observed" };
  elapsed_ms: number | null;
  snapshot_id: string;
  context_revision_id: string;
}

export interface GoldenUnlinkedArrival {
  source: typeof GOLDEN_FIXTURE_SOURCE;
  arrival_id: string;
  received_at: string;
  reason: "missing_identity";
}

export interface GoldenFixture {
  source: typeof GOLDEN_FIXTURE_SOURCE;
  result: AnalyticsResult;
  episodes: GoldenEpisode[];
  unlinked_arrivals: GoldenUnlinkedArrival[];
  evidencePage(
    selection: AnalyticsEvidenceSelection,
    offset?: number,
    limit?: number,
  ): AnalyticsEvidencePage;
}

const uuid = (namespace: number, sequence: number) =>
  `${namespace.toString(16).padStart(8, "0")}-0000-4000-8000-${sequence.toString(16).padStart(12, "0")}`;

const iso = (milliseconds: number) => new Date(milliseconds).toISOString();

function toEvidence(episode: GoldenEpisode): AnalyticsEvidenceItem {
  return {
    episode_id: episode.episode_id,
    anchor_arrival_id: episode.anchor_arrival_id,
    target_arrival_id: episode.target_arrival_id,
    anchor_page: episode.anchor_page,
    target_page: episode.target_page,
    started_at: episode.started_at,
    deadline_at: episode.deadline_at,
    state: episode.state,
    elapsed_ms: episode.elapsed_ms,
    references_scope: "minimal_witnesses",
    snapshot_ids: [episode.snapshot_id],
    context_revision_ids: [episode.context_revision_id],
    reasons: [],
  };
}

function matchesSelection(episode: GoldenEpisode, selection: AnalyticsEvidenceSelection): boolean {
  if (selection.kind === "all") return true;
  if (selection.kind === "entry_page")
    return analyticsPageKey(episode.anchor_page) === analyticsPageKey(selection.page);
  if (selection.kind === "outcome")
    return (
      episode.state.maturity === selection.state.maturity &&
      episode.state.reach === selection.state.reach
    );
  return (
    episode.state.reach === "reached" &&
    episode.target_page !== null &&
    analyticsRelationId(episode.anchor_page, episode.target_page) === selection.relation_id
  );
}

/**
 * Fixture estrutural para testes e futuros oracles. Não forma coortes a partir de
 * eventos: as âncoras, alvos, estados e associações já são fatos sintéticos explícitos.
 */
export function createGoldenFixture(): GoldenFixture {
  const origin = Date.parse("2026-01-01T00:00:00.000Z");
  const episodes: GoldenEpisode[] = [];
  const groups = [
    { page: GOLDEN_PAGES.A, total: 600, reached: 120 },
    { page: GOLDEN_PAGES.B, total: 400, reached: 40 },
  ] as const;

  let ordinal = 0;
  for (const group of groups) {
    for (let withinPage = 0; withinPage < group.total; withinPage += 1) {
      const anchorAt = origin + ordinal * 60_000;
      const reached = withinPage < group.reached;
      const elapsedMs = reached ? 600_000 : null;
      const targetAt = elapsedMs === null ? null : iso(anchorAt + elapsedMs);
      episodes.push({
        source: GOLDEN_FIXTURE_SOURCE,
        episode_id: uuid(0x30000000, ordinal + 1),
        anchor_arrival_id: uuid(0x31000000, ordinal + 1),
        target_arrival_id: reached ? uuid(0x32000000, ordinal + 1) : null,
        anchor_page: group.page,
        target_page: reached ? GOLDEN_PAGES.form : null,
        started_at: iso(anchorAt),
        target_at: targetAt,
        deadline_at: iso(anchorAt + GOLDEN_FIXTURE_WINDOW_MS),
        state: { maturity: "matured", reach: reached ? "reached" : "not_observed" },
        elapsed_ms: elapsedMs,
        snapshot_id: uuid(0x33000000, ordinal + 1),
        context_revision_id: uuid(0x34000000, ordinal + 1),
      });
      ordinal += 1;
    }
  }

  const unlinkedArrivals: GoldenUnlinkedArrival[] = Array.from({ length: 80 }, (_, index) => ({
    source: GOLDEN_FIXTURE_SOURCE,
    arrival_id: uuid(0x35000000, index + 1),
    received_at: iso(origin + (1000 + index) * 60_000),
    reason: "missing_identity",
  }));

  const query = {
    contract_version: ANALYTICS_CONTRACT_VERSION,
    connection_id: connectionId,
    funnel_version_id: funnelVersionId,
    cohort: { from: "2026-01-01T00:00:00.000Z", to: "2026-01-03T00:00:00.000Z", timezone: "UTC" },
    as_of: "2026-01-04T00:00:00.000Z",
    knowledge_mode: "as_known" as const,
    policy: {
      version: "synthetic-fixture-v1",
      window_ms: GOLDEN_FIXTURE_WINDOW_MS,
      interval: "half_open" as const,
      reentry: "first_eligible_anchor" as const,
      reach: "strictly_after_anchor" as const,
      time_basis: "provider_occurred_at" as const,
      identity_scope: "organization_connection_technical_identity_funnel" as const,
    },
    entry_pages: [GOLDEN_PAGES.A, GOLDEN_PAGES.B],
    target_pages: [GOLDEN_PAGES.form] as [AnalyticsPage],
    attribution: "entry_client_declared" as const,
    relation: "eventual_reach" as const,
    filters: [],
  };

  const run = {
    contract_version: ANALYTICS_CONTRACT_VERSION,
    run_id: runId,
    organization_id: organizationId,
    query,
    created_at: "2026-01-04T00:00:00.000Z",
    expires_at: "2026-02-04T00:00:00.000Z",
    data_through: "2026-01-04T00:00:00.000Z",
    result_digest: "a".repeat(64),
    versions: {
      engine: "synthetic-fixture-v1",
      catalog: "synthetic-fixture-v1",
      page_catalog: "synthetic-fixture-v1",
      page_resolver: "synthetic-fixture-v1",
      identity: "synthetic-fixture-v1",
      extractor: "synthetic-fixture-v1",
      attribution: "synthetic-fixture-v1",
      retention: "synthetic-fixture-v1",
    },
    inputs: {
      fact_set_id: factSetId,
      digest: "b".repeat(64),
      facts_expires_at: "2026-02-04T00:00:00.000Z",
      anchor_replay: {
        kind: "complete_prefix" as const,
        partition_origin: "2025-12-31T00:00:00.000Z",
      },
    },
  };

  const states = episodes.map(({ state }) => state);
  const summarizePage = (page: AnalyticsPage) =>
    summarizeEpisodes(
      episodes
        .filter((episode) => analyticsPageKey(episode.anchor_page) === analyticsPageKey(page))
        .map(({ state }) => state),
    );
  const reached = episodes.filter((episode) => episode.state.reach === "reached");
  const result = analyticsResultSchema.parse({
    run,
    coverage: { aggregation: "complete", observations: "sufficient" },
    totals: summarizeEpisodes(states),
    entry_segments: groups.map(({ page }) => ({ entry_page: page, counts: summarizePage(page) })),
    relations: groups.map(({ page }) => ({
      relation_id: analyticsRelationId(page, GOLDEN_PAGES.form),
      kind: "eventual_reach" as const,
      source_page: page,
      target_page: GOLDEN_PAGES.form,
      matured_reached: episodes.filter(
        (episode) =>
          analyticsPageKey(episode.anchor_page) === analyticsPageKey(page) &&
          episode.state.reach === "reached",
      ).length,
      open_reached: 0,
    })),
    quality: {
      scope: "analytic_prefix_and_undated",
      bounds: { occurred_from: run.inputs.anchor_replay.partition_origin, occurred_from_inclusive: true, occurred_to: null, known_at: run.query.as_of, includes_undated: true },
      grain: "arrival",
      examined: episodes.length + reached.length + unlinkedArrivals.length,
      eligible: episodes.length + reached.length,
      excluded_distinct: unlinkedArrivals.length,
      reasons: [{ reason: "missing_identity", count: unlinkedArrivals.length }],
    },
    elapsed: {
      grain: "matured_reached_episode",
      clock_compatible_n: reached.length,
      p50_ms: 600_000,
      p90_ms: 600_000,
    },
  });

  return {
    source: GOLDEN_FIXTURE_SOURCE,
    result,
    episodes,
    unlinked_arrivals: unlinkedArrivals,
    evidencePage(selection, offset = 0, limit = 100) {
      if (
        !Number.isInteger(offset) ||
        offset < 0 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        throw new RangeError("invalid_fixture_pagination");
      }
      const selected = episodes.filter((episode) => matchesSelection(episode, selection));
      const items = selected.slice(offset, offset + limit).map(toEvidence);
      const hasNext = offset + items.length < selected.length;
      return analyticsEvidencePageSchema.parse({
        contract_version: ANALYTICS_CONTRACT_VERSION,
        run_id: runId,
        selection,
        items,
        matched_total: selected.length,
        next_cursor: hasNext ? `synthetic-offset-${offset + items.length}` : null,
        cursor_expires_at: hasNext ? "2026-02-03T00:00:00.000Z" : null,
      });
    },
  };
}
