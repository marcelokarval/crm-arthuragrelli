import { describe, expect, it } from "vitest";
import goldenExample from "../../../../docs/agrelli/jornada-aquisicao/examples/analytics-golden-v1.json";
import { analyticsResultSchema } from "./contract";
import { createGoldenFixture, GOLDEN_FIXTURE_SOURCE, GOLDEN_PAGES } from "./golden-fixture";

describe("golden acquisition fixture", () => {
  it("keeps a compact, schema-valid serialized example labeled synthetic", () => {
    expect(goldenExample.source).toBe("synthetic");
    expect(goldenExample.fixture.synthetic_episodes).toBe(1000);
    expect(goldenExample.fixture.synthetic_source_arrivals).toBe(1160);
    expect(goldenExample.fixture.synthetic_unlinked_arrivals).toBe(80);
    expect(analyticsResultSchema.parse(goldenExample.result).totals.matured_rate).toBe(0.16);
    expect(goldenExample.result.quality).toMatchObject({
      grain: "arrival",
      examined: 1240,
      eligible: 1160,
      excluded_distinct: 80,
    });
    expect(goldenExample.evidence_examples.relation_first_page.items).toHaveLength(2);
    expect(goldenExample.evidence_examples.relation_next_page.items).toHaveLength(2);
    expect(goldenExample.evidence_examples.relation_first_page.next_cursor).toBe(
      "synthetic-offset-2",
    );
  });

  it("generates repeatable IDs and millisecond UTC instants from the fixture window", () => {
    const first = createGoldenFixture();
    const second = createGoldenFixture();
    expect(
      first.episodes.map(
        ({
          episode_id,
          anchor_arrival_id,
          target_arrival_id,
          started_at,
          target_at,
          deadline_at,
        }) => [
          episode_id,
          anchor_arrival_id,
          target_arrival_id,
          started_at,
          target_at,
          deadline_at,
        ],
      ),
    ).toEqual(
      second.episodes.map(
        ({
          episode_id,
          anchor_arrival_id,
          target_arrival_id,
          started_at,
          target_at,
          deadline_at,
        }) => [
          episode_id,
          anchor_arrival_id,
          target_arrival_id,
          started_at,
          target_at,
          deadline_at,
        ],
      ),
    );
    expect(new Set(first.episodes.map(({ episode_id }) => episode_id)).size).toBe(1000);
    expect(
      first.episodes.every(
        ({ started_at, deadline_at }) =>
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(started_at) &&
          Date.parse(deadline_at) - Date.parse(started_at) ===
            first.result.run.query.policy.window_ms,
      ),
    ).toBe(true);
    expect(
      first.episodes.every(
        ({ started_at, target_at, elapsed_ms }) =>
          target_at === null || Date.parse(target_at) - Date.parse(started_at) === elapsed_ms,
      ),
    ).toBe(true);
  });

  it("reconciles the requested totals from the synthetic episode set", () => {
    const fixture = createGoldenFixture();
    const episodes = fixture.episodes;
    const maturedReached = episodes.filter(
      (episode) => episode.state.maturity === "matured" && episode.state.reach === "reached",
    );
    const maturedWithoutObservedReach = episodes.filter(
      (episode) => episode.state.maturity === "matured" && episode.state.reach === "not_observed",
    );
    const inA = episodes.filter(
      (episode) => episode.anchor_page.page_id === GOLDEN_PAGES.A.page_id,
    );
    const inB = episodes.filter(
      (episode) => episode.anchor_page.page_id === GOLDEN_PAGES.B.page_id,
    );

    expect(fixture.source).toBe(GOLDEN_FIXTURE_SOURCE);
    expect(episodes).toHaveLength(1000);
    expect(inA).toHaveLength(600);
    expect(inA.filter((episode) => episode.state.reach === "reached")).toHaveLength(120);
    expect(inB).toHaveLength(400);
    expect(inB.filter((episode) => episode.state.reach === "reached")).toHaveLength(40);
    expect(maturedReached).toHaveLength(160);
    expect(maturedWithoutObservedReach).toHaveLength(840);

    const result = analyticsResultSchema.parse(fixture.result);
    expect(result.totals).toMatchObject({
      episodes_total: 1000,
      matured_total: 1000,
      matured_reached: 160,
      matured_without_observed_reach: 840,
      matured_indeterminate: 0,
      open_total: 0,
      matured_evaluable: 1000,
      matured_rate: 0.16,
    });
    expect(
      result.entry_segments.map(({ counts }) => [
        counts.episodes_total,
        counts.matured_reached,
        counts.matured_without_observed_reach,
      ]),
    ).toEqual([
      [600, 120, 480],
      [400, 40, 360],
    ]);
    expect(result.relations.map(({ matured_reached }) => matured_reached)).toEqual([120, 40]);
  });

  it("keeps 80 unlinked arrivals at arrival grain outside the episode denominator", () => {
    const fixture = createGoldenFixture();
    const anchorArrivalIds = fixture.episodes.map(({ anchor_arrival_id }) => anchor_arrival_id);
    const targetArrivalIds = fixture.episodes.flatMap(({ target_arrival_id }) =>
      target_arrival_id === null ? [] : [target_arrival_id],
    );
    const sourceArrivalIds = [...anchorArrivalIds, ...targetArrivalIds];
    expect(fixture.unlinked_arrivals).toHaveLength(80);
    expect(anchorArrivalIds).toHaveLength(1000);
    expect(targetArrivalIds).toHaveLength(160);
    expect(new Set(sourceArrivalIds).size).toBe(1160);
    expect(
      fixture.unlinked_arrivals.every(
        (arrival) => arrival.source === "synthetic" && arrival.reason === "missing_identity",
      ),
    ).toBe(true);
    expect(fixture.result.quality).toEqual({
      scope: "analytic_prefix_and_undated",
      bounds: { occurred_from: "2025-12-31T00:00:00.000Z", occurred_from_inclusive: true, occurred_to: null, known_at: "2026-01-04T00:00:00.000Z", includes_undated: true },
      grain: "arrival",
      examined: 1240,
      eligible: 1160,
      excluded_distinct: 80,
      reasons: [{ reason: "missing_identity", count: 80 }],
    });
    expect(fixture.result.totals.episodes_total).toBe(fixture.episodes.length);
    expect(fixture.result.totals.episodes_total).not.toBe(fixture.result.quality.examined);
  });

  it("serves deterministic, selectable evidence pages from the episode facts", () => {
    const fixture = createGoldenFixture();
    const selection = {
      kind: "relation" as const,
      relation_id: fixture.result.relations[0]!.relation_id,
    };
    const first = fixture.evidencePage(selection, 0, 100);
    const second = fixture.evidencePage(selection, 100, 100);
    const firstIds = first.items.map(({ episode_id }) => episode_id);
    const secondIds = second.items.map(({ episode_id }) => episode_id);
    const sourceEpisodes = fixture.episodes.filter(
      (episode) =>
        episode.anchor_page.page_id === GOLDEN_PAGES.A.page_id && episode.state.reach === "reached",
    );

    expect(first.matched_total).toBe(120);
    expect(first.items).toHaveLength(100);
    expect(first.next_cursor).toBe("synthetic-offset-100");
    expect(second.items).toHaveLength(20);
    expect(second.next_cursor).toBeNull();
    expect(new Set([...firstIds, ...secondIds]).size).toBe(120);
    expect([...firstIds, ...secondIds].sort()).toEqual(
      sourceEpisodes.map(({ episode_id }) => episode_id).sort(),
    );
    expect(
      first.items.every(
        (item) =>
          item.state.reach === "reached" && item.target_page?.page_id === GOLDEN_PAGES.form.page_id,
      ),
    ).toBe(true);

    const selected = fixture.evidencePage({ kind: "entry_page", page: GOLDEN_PAGES.B }, 0, 100);
    expect(selected.matched_total).toBe(400);
    expect(selected.items).toHaveLength(100);
    expect(
      selected.items.every((item) => item.anchor_page.page_id === GOLDEN_PAGES.B.page_id),
    ).toBe(true);
    expect(selected.items.map(({ episode_id }) => episode_id)).toEqual(
      fixture
        .evidencePage({ kind: "entry_page", page: GOLDEN_PAGES.B }, 0, 100)
        .items.map(({ episode_id }) => episode_id),
    );
  });
});
