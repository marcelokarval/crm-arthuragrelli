import { describe, expect, it, vi } from "vitest";
import {
  JOURNEY_EVIDENCE_PAGE_SQL,
  JOURNEY_EPISODE_FACTS_SQL,
  queryJourneyEvidencePageInTransaction as evidence,
  queryJourneyEpisodeFactsInTransaction as facts,
  type JourneyEvidenceContext,
} from "./evidence-query";
import { JOURNEY_RETAINED_SOURCE_CTES } from "./storage-query";
const id = "00000000-0000-4000-8000-000000000001";
const context = {
  organization_id: id,
  run: { entry_segments: [], relations: [] },
} as unknown as JourneyEvidenceContext;
describe("fixed retained evidence seam", () => {
  it("composes retained source once; has no caller SQL or live/finalize/transaction commands", () => {
    for (const sql of [JOURNEY_EVIDENCE_PAGE_SQL, JOURNEY_EPISODE_FACTS_SQL]) {
      expect(sql.startsWith(JOURNEY_RETAINED_SOURCE_CTES)).toBe(true);
      expect(sql.match(/read_retained_inputs_v1/g)).toHaveLength(1);
      expect(sql).not.toMatch(/finalize_run_v1|source_facts_v1|\bbegin\b|\bcommit\b/i);
      expect(sql).toContain("(r->>'limit')::int+1");
    }
  });
  it("rejects malformed keys and missing selection before SQL", async () => {
    const client = { query: vi.fn() };
    await expect(
      evidence(client, context, {
        selection: { kind: "all" },
        limit: 1,
        lastKey: ["2026-01-01T00:00:00Z", "not-uuid"],
      }),
    ).rejects.toThrow("invalid_cursor");
    await expect(
      facts(client, context, { episode_id: id, limit: 1, lastKey: [0, null, id, 0, id] }),
    ).rejects.toThrow("invalid_cursor");
    await expect(
      evidence(client, context, {
        selection: {
          kind: "relation",
          relation_id: `eventual_reach:${id}/${id}/${id}:${id}/${id}/${id}`,
        },
        limit: 1,
        lastKey: null,
      }),
    ).rejects.toThrow("not_found");
    expect(client.query).not.toHaveBeenCalled();
  });
  it("rejects out of contract limit before SQL", async () => {
    const client = { query: vi.fn() };
    await expect(
      facts(client, context, { episode_id: id, limit: 101, lastKey: null }),
    ).rejects.toThrow();
    expect(client.query).not.toHaveBeenCalled();
  });
});

import { createGoldenFixture } from "./golden-fixture";
it("keeps SQL errors private, preserves expiry and rejects malformed DB DTOs", async () => {
  const run = createGoldenFixture().result;
  const ctx = {
    organization_id: run.run.organization_id,
    run,
    configuration: {
      organization_id: run.run.organization_id,
      connection_id: run.run.query.connection_id,
      analytic_origin: "2025-01-01T00:00:00Z",
      policy: run.run.query.policy,
      entry_pages: run.run.query.entry_pages,
      target_pages: run.run.query.target_pages,
      funnel_version_id: run.run.query.funnel_version_id,
    },
  } as JourneyEvidenceContext;
  for (const [message, expected] of [
    ["SQL private details", "unavailable"],
    ["run_expired", "run_expired"],
  ]) {
    const client = { query: vi.fn().mockRejectedValue(new Error(message)) };
    await expect(
      evidence(client, ctx, { selection: { kind: "all" }, limit: 1, lastKey: null }),
    ).rejects.toThrow(expected);
    expect(client.query.mock.calls[0]?.[1]).toHaveLength(16);
    expect(JSON.parse(client.query.mock.calls[0]?.[1][15])).toEqual({
      selection: { kind: "all" },
      limit: 1,
      lastKey: null,
    });
  }
  const client = {
    query: vi
      .fn()
      .mockResolvedValue({
        rows: [
          {
            result: {
              integrity_ok: true,
              exists: true,
              matched_total: 1,
              rows: [{ item: { private: "not a DTO" }, key: [] }],
            },
          },
        ],
      }),
  };
  await expect(
    evidence(client, ctx, { selection: { kind: "all" }, limit: 1, lastKey: null }),
  ).rejects.toThrow("unavailable");
});
