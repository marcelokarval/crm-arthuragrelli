import { expect, it } from "vitest";
import { analyticsChannelRequestSchema } from "./analytics-channel-contract";
const id = "90000000-0000-4000-8000-000000000001";
it.each(["history", "issue"])("accepts %s independently of provider settings", (operation) => {
  expect(analyticsChannelRequestSchema.safeParse({ operation, context_run_id: id }).success).toBe(
    true,
  );
});
it("requires issued turn and rejects authority/provider fields", () => {
  const input = { operation: "ask", context_run_id: id, turn_id: id, question: "Compare 30 dias" };
  expect(analyticsChannelRequestSchema.safeParse(input).success).toBe(true);
  for (const field of [
    "actor_id",
    "organization_id",
    "provider",
    "model",
    "role",
    "context_metadata",
  ])
    expect(analyticsChannelRequestSchema.safeParse({ ...input, [field]: id }).success).toBe(false);
  expect(analyticsChannelRequestSchema.safeParse({ ...input, turn_id: undefined }).success).toBe(
    false,
  );
});

it("rejects forged authoritative values and wrong context in successful output", async () => {
  const { createGoldenFixture } = await import("@/lib/agrelli/journey/analytics/golden-fixture");
  const { materializeAnalyticsAnswer } = await import("./analytics-contract");
  const { analyticsChannelAnswerSchema } = await import("./analytics-channel-contract");
  const result = createGoldenFixture().result;
  const answer = materializeAnalyticsAnswer(
    {
      turn_id: id,
      context_run_id: result.run.run_id,
      question: "Compare páginas",
      response: {
        status: "answered",
        blocks: [{ kind: "metric", run_id: result.run.run_id, path: "totals.matured_rate" }],
      },
      run_refs: [{ run_id: result.run.run_id, result_digest: result.run.result_digest }],
      evidence_refs: [],
    },
    new Map([[result.run.run_id, result]]),
  );
  expect(analyticsChannelAnswerSchema.safeParse(answer).success).toBe(true);
  expect(
    analyticsChannelAnswerSchema.safeParse({
      ...answer,
      blocks: [{ ...answer.blocks[0], value: 999 }],
    }).success,
  ).toBe(false);
  expect(
    analyticsChannelAnswerSchema.safeParse({ ...answer, text: "Relatório inventado" }).success,
  ).toBe(false);
  expect(analyticsChannelAnswerSchema.safeParse({ ...answer, context_run_id: id }).success).toBe(
    false,
  );
});
