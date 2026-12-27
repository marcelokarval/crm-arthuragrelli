import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { readJourneyEpisodes, type JourneyEpisodeFunnel } from "./episodes";
import { JOURNEY_EPISODES_SQL, JOURNEY_EPISODES_CTES, JOURNEY_EPISODES_LIVE_SOURCE_CTE, JOURNEY_EPISODES_BODY_CTES } from "./episodes-query";
import { createGoldenFixture } from "./golden-fixture";

const golden = createGoldenFixture();
const query = golden.result.run.query;
const config: JourneyEpisodeFunnel = {
  organization_id: golden.result.run.organization_id, connection_id: query.connection_id,
  funnel_version_id: query.funnel_version_id, configuration_version: "fixture.v1",
  analytic_origin: "2026-01-01T00:00:00Z", policy: query.policy,
  entry_pages: query.entry_pages, target_pages: query.target_pages, known_history_gaps: [],
};
const empty = {
  integrity_ok: true, source_digest: "a".repeat(64), source_event_count: 0,
  source_arrival_count: 0, prefix_arrival_count: 0, windows: [], memberships: [], quality: [],
};
const dependencies = { resolveFunnel: async () => config };
const client = (value: unknown = empty) => ({ query: vi.fn(async (_sql: string, _values: unknown[]) => ({ rows: [{ result: value }] })) });

describe("T03 boundary", () => {
  it("uses one fixed private query, explicit origin, canonical microseconds and no caller facts", async () => {
    const c = client();
    const result = await readJourneyEpisodes(c, config.organization_id, query, dependencies);
    expect(c.query).toHaveBeenCalledTimes(1);
    expect(c.query.mock.calls[0]?.[0]).toBe(JOURNEY_EPISODES_SQL);
    expect(result.provenance.analytic_origin).toBe("2026-01-01T00:00:00.000000Z");
    expect(result.provenance.aggregation).toBe("complete");
    expect(result.provenance.observations).toBe("unknown");
    await expect(readJourneyEpisodes(c, config.organization_id, { ...query, complete: true } as typeof query, dependencies)).rejects.toThrow("journey_episodes_unavailable");
  });
  it("rejects unresolved policy, tenant, connection, funnel and configured pages before SQL", async () => {
    for (const delta of [
      { organization_id: query.connection_id }, { connection_id: config.organization_id },
      { funnel_version_id: config.organization_id }, { policy: { ...config.policy, window_ms: 1 } },
      { entry_pages: config.target_pages }, { target_pages: [config.entry_pages[0]] },
    ]) {
      const c = client();
      await expect(readJourneyEpisodes(c, config.organization_id, query, { resolveFunnel: async () => ({ ...config, ...delta }) })).rejects.toThrow("journey_episodes_unavailable");
      expect(c.query).not.toHaveBeenCalled();
    }
  });
  it("rejects origin after cohort and known overlapping history loss, not gaps outside scope", async () => {
    for (const delta of [
      { analytic_origin: "2099-01-01T00:00:00Z" },
      { known_history_gaps: [{ from: config.analytic_origin, to: null, reason: "suppression" }] },
    ]) {
      const c = client();
      await expect(readJourneyEpisodes(c, config.organization_id, query, { resolveFunnel: async () => ({ ...config, ...delta }) })).rejects.toThrow("journey_episodes_unavailable");
      expect(c.query).not.toHaveBeenCalled();
    }
    await expect(readJourneyEpisodes(client(), config.organization_id, query, {
      resolveFunnel: async () => ({ ...config, known_history_gaps: [{ from: "2020-01-01T00:00:00Z", to: config.analytic_origin, reason: "retention" }] }),
    })).resolves.toBeDefined();
  });
  it("fails closed on integrity, invalid counts, private errors and unknown result properties", async () => {
    for (const value of [{ ...empty, integrity_ok: false }, { ...empty, prefix_arrival_count: 1 }, { ...empty, raw: "PRIVATE" }]) {
      await expect(readJourneyEpisodes(client(value), config.organization_id, query, dependencies)).rejects.toThrow(/^journey_episodes_unavailable$/);
    }
    await expect(readJourneyEpisodes({ query: async () => { throw new Error("PRIVATE storage detail"); } }, config.organization_id, query, dependencies)).rejects.toThrow(/^journey_episodes_unavailable$/);
  });
  it("does not conflate undated prefix quality with report-period or episode counts", async () => {
    const value = { ...empty, source_arrival_count: 1, prefix_arrival_count: 1,
      quality: [{ arrival_id: config.organization_id, reasons: ["missing_clock", "missing_identity"] }] };
    const r = await readJourneyEpisodes(client(value), config.organization_id, query, dependencies);
    expect(r.quality).toMatchObject({ scope: "analytic_prefix_and_undated", examined: 1, eligible: 0, excluded_distinct: 1 });
    expect(r.windows).toEqual([]);
  });
  it("rejects a fabricated deadline and a UUID-selected tied anchor", async () => {
    const w = { partition_key: "fixture", anchor_arrival_id: config.organization_id, anchor_page: config.entry_pages[0],
      started_at: query.cohort.from, deadline_at: query.cohort.from, entry_tie_count: 1 };
    for (const window of [w, { ...w, entry_tie_count: 2 }]) {
      await expect(readJourneyEpisodes(client({ ...empty, windows: [window] }), config.organization_id, query, dependencies)).rejects.toThrow("journey_episodes_unavailable");
    }
  });
});


it("exports a composable body while preserving the accepted live SQL byte for byte", () => {
  const sha256 = (sql: string) => createHash("sha256").update(sql).digest("hex");
  expect(JOURNEY_EPISODES_CTES).toBe(JOURNEY_EPISODES_LIVE_SOURCE_CTE + JOURNEY_EPISODES_BODY_CTES);
  // Denominador capturado antes da extração: conteúdo executável, não hash do arquivo TS.
  expect(Buffer.byteLength(JOURNEY_EPISODES_CTES)).toBe(10601);
  expect(sha256(JOURNEY_EPISODES_CTES)).toBe("365e6fb014ff4a755c0dad7aaf07f7993140056ac882145846cb6bafdd9c9a30");
  expect(Buffer.byteLength(JOURNEY_EPISODES_SQL)).toBe(12007);
  expect(sha256(JOURNEY_EPISODES_SQL)).toBe("05e20b4aa8d67be17e37f73566a25503795e0562b0df8c7799faade32676c4f4");
  expect(JOURNEY_EPISODES_BODY_CTES.startsWith(", events as materialized (")).toBe(true);
  expect(JOURNEY_EPISODES_BODY_CTES).not.toMatch(/with recursive|source as materialized|source_facts_v1/i);
  const retained = "with recursive retained_inputs as (select agrelli_journey.read_retained_inputs_v1($1,$14,$15) doc), source as materialized (select doc from retained_inputs)" + JOURNEY_EPISODES_BODY_CTES;
  expect(retained.match(/source as materialized/g)).toHaveLength(1);
  expect(retained).toContain("read_retained_inputs_v1($1,$14,$15)");
});
