import { z } from "zod";
import { analyticsPageKey, analyticsResultSchema } from "./contract";
import { STANDARD_QUESTIONS_VERSION, standardQuestionIdSchema, standardQuestionPreviewSchema } from "./standard-questions-contract";

/** Contrato browser-safe: nenhum dispatcher, pool, autenticação ou crypto. */
export const standardQuestionOperationSchema = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("standard_questions") }),
  z.strictObject({ operation: z.literal("preview_standard_question"), request: standardQuestionPreviewSchema }),
]);
export const standardQuestionUnavailableReasonSchema = z.enum([
  "resolved_campaign_catalog_and_campaign_grouping_unavailable",
  "context_dimension_grouping_and_approximate_context_unavailable",
  "confirmed_typeform_submissions_unavailable",
  "observed_playback_intervals_unavailable",
  "qualification_temperature_and_rule_time_contract_unavailable",
]);
export const standardQuestionsCatalogSchema = z.array(z.strictObject({
  id: standardQuestionIdSchema,
  version: z.literal(1),
  state: z.literal("candidate"),
  catalog_version: z.literal(STANDARD_QUESTIONS_VERSION),
  execution: z.enum(["deterministic_preview", "unavailable"]),
  unavailable_reason: standardQuestionUnavailableReasonSchema.nullable(),
})).length(6).superRefine((items, ctx) => {
  if (new Set(items.map((item) => item.id)).size !== 6 || items.some((item) =>
    item.id === "pages_to_form" ? item.execution !== "deterministic_preview" || item.unavailable_reason !== null
      : item.execution !== "unavailable" || item.unavailable_reason === null))
    ctx.addIssue({ code: "custom", message: "catalog_invalid" });
});
const order = z.array(z.string().max(128)).max(32);
export const standardQuestionPreviewResponseSchema = z.strictObject({
  state: z.literal("candidate"),
  execution: z.literal("deterministic_preview"),
  result: analyticsResultSchema,
  presentation: z.strictObject({
    volume: z.strictObject({ metric: z.literal("matured_reached"), page_order: order }),
    rate: z.strictObject({ metric: z.literal("matured_rate"), denominator: z.literal("matured_evaluable"), nulls: z.literal("last"), page_order: order }),
    tie_breaker: z.literal("page_key_ascending"),
  }),
}).superRefine((preview, ctx) => {
  const keys = new Set(preview.result.entry_segments.map((segment) => analyticsPageKey(segment.entry_page)));
  for (const value of [preview.presentation.volume.page_order, preview.presentation.rate.page_order]) {
    if (value.length !== keys.size || new Set(value).size !== keys.size || value.some((key) => !keys.has(key)))
      ctx.addIssue({ code: "custom", message: "presentation_pages_mismatch" });
  }
});
export type StandardQuestionOperation = z.infer<typeof standardQuestionOperationSchema>;
export type StandardQuestionPreviewResponse = z.infer<typeof standardQuestionPreviewResponseSchema>;
export type StandardQuestionsCatalog = z.infer<typeof standardQuestionsCatalogSchema>;
