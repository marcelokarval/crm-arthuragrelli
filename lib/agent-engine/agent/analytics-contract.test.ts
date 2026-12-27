import { describe, expect, it } from "vitest";
import { createGoldenFixture, GOLDEN_PAGES } from "@/lib/agrelli/journey/analytics/golden-fixture";
import { summarizeEpisodes } from "@/lib/agrelli/journey/analytics/policy";
import {
  analyticsAskSchema,
  analyticsModelResponseSchema,
  analyticsStoredConversationSchema,
  materializeAnalyticsAnswer,
  resolveAnalyticsMetric,
  type AnalyticsStoredTurn,
} from "./analytics-contract";

const result = createGoldenFixture().result;
const runId = result.run.run_id;
const turn: AnalyticsStoredTurn = {
  turn_id: "90000000-0000-4000-8000-000000000001",
  context_run_id: runId,
  question: "Como o recorte se comportou?",
  response: {
    status: "answered",
    blocks: [
      { kind: "interpretation", text: "A cobertura limita a interpretação." },
      { kind: "metric", run_id: runId, path: "totals.matured_rate" },
    ],
  },
  run_refs: [{ run_id: runId, result_digest: result.run.result_digest }],
  evidence_refs: [],
};
describe("analytical response contract", () => {
  it("renders exact deterministic values, labels prose and preserves context separately", () => {
    const answer = materializeAnalyticsAnswer(turn, new Map([[runId, result]]));
    expect(answer.blocks[1]).toEqual({
      kind: "metric",
      run_id: runId,
      path: "totals.matured_rate",
      value: result.totals.matured_rate,
    });
    expect(answer.text).toContain("Interpretação não verificada");
    expect(answer.text).toContain(String(result.totals.matured_rate));
    expect(answer.cited_results).toEqual([result]);
    expect(answer.context_run_id).toBe(runId);
    expect(
      resolveAnalyticsMetric({ kind: "metric", run_id: runId, path: "elapsed.p50_ms" }, result),
    ).toBe(result.elapsed.p50_ms);
  });
  it.each([
    { kind: "metric", run_id: runId, path: "totals.matured_rate", value: 0.99 },
    { kind: "metric", run_id: runId, path: "run.organization_id" },
    { kind: "metric", run_id: runId, path: "__proto__.value" },
    { kind: "interpretation", text: "A taxa foi 99%." },
    { kind: "interpretation", text: "A taxa foi noventa e nove por cento." },
    { kind: "hypothesis", text: "Acesse https://example.test/exfil" },
    { kind: "verified", text: "Dado confirmado." },
  ])("rejects model values, unsafe paths, numeric prose and invented verification: %j", (block) => {
    expect(
      analyticsModelResponseSchema.safeParse({ status: "answered", blocks: [block] }).success,
    ).toBe(false);
  });
  it("rejects authority and new capabilities in the input/output", () => {
    expect(
      analyticsAskSchema.safeParse({ run_id: runId, question: "Analise", role: "admin" }).success,
    ).toBe(false);
    expect(
      analyticsModelResponseSchema.safeParse({ ...turn.response, capability: "publish" }).success,
    ).toBe(false);
  });
  it("rejects history rebound to a different context and omitted context provenance", () => {
    const envelope = {
      organization_id: result.run.organization_id,
      actor_id: turn.turn_id,
      context_run_id: runId,
      revision: 1,
      turns: [turn],
    };
    expect(analyticsStoredConversationSchema.safeParse(envelope).success).toBe(true);
    expect(
      analyticsStoredConversationSchema.safeParse({ ...envelope, context_run_id: turn.turn_id })
        .success,
    ).toBe(false);
    expect(
      analyticsStoredConversationSchema.safeParse({
        ...envelope,
        turns: [{ ...turn, run_refs: [] }],
      }).success,
    ).toBe(false);
  });
  it("rejects unbacked or changed result digests", () => {
    expect(() => materializeAnalyticsAnswer(turn, new Map())).toThrow();
    expect(() =>
      materializeAnalyticsAnswer(
        turn,
        new Map([[runId, { ...result, run: { ...result.run, result_digest: "f".repeat(64) } }]]),
      ),
    ).toThrow();
  });
  it("resolves page A and B counts and rates by complete page identity", () => {
    for (const [page, reached, total, rate] of [
      [GOLDEN_PAGES.A, 120, 600, 0.2],
      [GOLDEN_PAGES.B, 40, 400, 0.1],
    ] as const) {
      const ref = {
        kind: "metric" as const,
        run_id: runId,
        path: "entry_segment.counts" as const,
        entry_page: page,
      };
      expect(resolveAnalyticsMetric({ ...ref, metric: "matured_reached" }, result)).toBe(reached);
      expect(resolveAnalyticsMetric({ ...ref, metric: "matured_evaluable" }, result)).toBe(total);
      expect(resolveAnalyticsMetric({ ...ref, metric: "matured_rate" }, result)).toBe(rate);
    }
  });
  it("preserves null rate for a page with no evaluable denominator", () => {
    const empty = {
      ...result,
      totals: summarizeEpisodes([]),
      entry_segments: result.entry_segments.map((s) => ({ ...s, counts: summarizeEpisodes([]) })),
      relations: result.relations.map((r) => ({ ...r, matured_reached: 0, open_reached: 0 })),
      elapsed: { ...result.elapsed, clock_compatible_n: 0, p50_ms: null, p90_ms: null },
    };
    expect(
      resolveAnalyticsMetric(
        {
          kind: "metric",
          run_id: runId,
          path: "entry_segment.counts",
          entry_page: GOLDEN_PAGES.A,
          metric: "matured_rate",
        },
        empty,
      ),
    ).toBeNull();
  });
  it.each(["site_id", "page_id", "page_version_id"] as const)(
    "rejects a segment from another identity or tenant catalog: %s",
    (field) => {
      const entry_page = { ...GOLDEN_PAGES.A, [field]: turn.turn_id };
      expect(() =>
        resolveAnalyticsMetric(
          {
            kind: "metric",
            run_id: runId,
            path: "entry_segment.counts",
            entry_page,
            metric: "matured_rate",
          },
          result,
        ),
      ).toThrow("invalid_model_output");
    },
  );
  it.each([
    { path: "entry_segments.0.counts.matured_rate" },
    {
      path: "entry_segment.counts",
      entry_page: GOLDEN_PAGES.A,
      metric: "matured_rate",
      value: 0.99,
    },
    { path: "entry_segment.counts", entry_page: GOLDEN_PAGES.A, metric: "__proto__" },
    {
      path: "entry_segment.counts",
      entry_page: { page_id: GOLDEN_PAGES.A.page_id },
      metric: "matured_rate",
    },
  ])("rejects arbitrary indexes, model values or partial segment references: %j", (fields) => {
    expect(
      analyticsModelResponseSchema.safeParse({
        status: "answered",
        blocks: [{ kind: "metric", run_id: runId, ...fields }],
      }).success,
    ).toBe(false);
  });
});

it("metadata accepts explicit provenance but has no numeric/authority payload", async () => {
  const { analyticsContextMetadataSchema } = await import("./analytics-contract");
  expect(analyticsContextMetadataSchema.safeParse({ runs: [], role: "admin" }).success).toBe(false);
  expect(analyticsContextMetadataSchema.safeParse({ runs: [] }).success).toBe(true);
});
