import { expect, it } from "vitest";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import { standardQuestionIdSchema } from "@/lib/agrelli/journey/analytics/standard-questions-contract";
import {
  standardQuestionPreviewResponseSchema,
  standardQuestionUnavailableReasonSchema,
} from "@/lib/agrelli/journey/analytics/standard-questions-transport-contract";
import { createGoldenFixture } from "@/lib/agrelli/journey/analytics/golden-fixture";
import {
  STANDARD_QUESTION_LABELS,
  STANDARD_QUESTION_REASONS,
  standardQuestionRows,
} from "./standard-questions-presentation";

it("mapas humanos cobrem exaustivamente perguntas e indisponibilidades", () => {
  expect(Object.keys(STANDARD_QUESTION_LABELS).sort()).toEqual(
    [...standardQuestionIdSchema.options].sort(),
  );
  expect(Object.keys(STANDARD_QUESTION_REASONS).sort()).toEqual(
    [...standardQuestionUnavailableReasonSchema.options].sort(),
  );
  for (const label of [
    ...Object.values(STANDARD_QUESTION_LABELS),
    ...Object.values(STANDARD_QUESTION_REASONS),
  ])
    expect(label).not.toMatch(/candidate|_unavailable|matured_|pages_to_form/);
});
it("ordens de apresentação são independentes e preservam DTO/contagens, sem reconstruir denominador", () => {
  const result = createGoldenFixture().result;
  const first = result.entry_segments[0]!;
  const second = result.entry_segments[1]!;
  const preview = standardQuestionPreviewResponseSchema.parse({
    state: "candidate",
    execution: "deterministic_preview",
    result,
    presentation: {
      volume: {
        metric: "matured_reached",
        page_order: [analyticsPageKey(first.entry_page), analyticsPageKey(second.entry_page)],
      },
      rate: {
        metric: "matured_rate",
        denominator: "matured_evaluable",
        nulls: "last",
        page_order: [analyticsPageKey(second.entry_page), analyticsPageKey(first.entry_page)],
      },
      tie_breaker: "page_key_ascending",
    },
  });
  const snapshot = JSON.stringify(preview);
  expect(standardQuestionRows(preview, "volume")[0]!.key).toBe(analyticsPageKey(first.entry_page));
  expect(standardQuestionRows(preview, "rate")[0]!.key).toBe(analyticsPageKey(second.entry_page));
  expect(standardQuestionRows(preview, "volume")[0]!.counts).toBe(
    preview.result.entry_segments[0]!.counts,
  );
  expect(JSON.stringify(preview)).toBe(snapshot);
});
