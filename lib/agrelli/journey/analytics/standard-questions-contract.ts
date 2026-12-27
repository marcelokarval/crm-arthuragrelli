import { z } from "zod";
import { analyticsQuerySchema } from "./contract";

export const STANDARD_QUESTIONS_VERSION = "journey.standard-questions.candidate.v1" as const;
export const standardQuestionIdSchema = z.enum([
  "pages_to_form", "campaigns_to_form", "context_to_form", "form_submissions",
  "video_retention", "qualified_campaigns",
]);
/** O cliente seleciona uma definição; não envia estado, autoridade ou promoção. */
export const standardQuestionPreviewSchema = z.strictObject({
  catalog_version: z.literal(STANDARD_QUESTIONS_VERSION),
  question_id: standardQuestionIdSchema,
  question_version: z.literal(1),
  query: analyticsQuerySchema,
});
export type StandardQuestionId = z.infer<typeof standardQuestionIdSchema>;
