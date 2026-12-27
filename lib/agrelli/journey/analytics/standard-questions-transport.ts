import { z } from "zod";
import { analyticsErrorCodeSchema } from "./contract";
import { dispatchAnalytics, analyticsOperationSchema, type AnalyticsResponse } from "./transport";
import type { JourneyStorageDependencies } from "./run-store";
import {
  authorizeStandardQuestion,
  previewStandardQuestion,
  standardQuestionsCatalog,
  type StandardQuestionDependencies,
} from "./standard-questions";
import {
  standardQuestionOperationSchema,
  standardQuestionPreviewResponseSchema,
  standardQuestionsCatalogSchema,
  type StandardQuestionPreviewResponse,
  type StandardQuestionsCatalog,
} from "./standard-questions-transport-contract";

export const journeyReadOperationSchema = z.union([
  analyticsOperationSchema,
  standardQuestionOperationSchema,
]);
type Response =
  | AnalyticsResponse
  | { ok: true; value: StandardQuestionPreviewResponse | StandardQuestionsCatalog }
  | { ok: false; code: "unavailable"; reason: string };
/** Compõe a superfície HTTP existente. O núcleo T06 e o catálogo MCP ficam intactos. */
export async function dispatchJourneyRead(
  input: unknown,
  dependencies: JourneyStorageDependencies,
  dispatch: StandardQuestionDependencies["dispatch"] = dispatchAnalytics,
): Promise<Response> {
  const parsed = journeyReadOperationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "invalid_query" };
  if (dependencies.signal?.aborted) return { ok: false, code: "unavailable" };
  const operation = parsed.data;
  if (
    operation.operation !== "standard_questions" &&
    operation.operation !== "preview_standard_question"
  )
    return dispatch(operation, dependencies);
  try {
    // Inclusive catálogo e perguntas futuras exigem sessão atual autorizada.
    const principal = await authorizeStandardQuestion(dependencies);
    if (!principal || !z.uuid().safeParse(principal.organization_id).success)
      return { ok: false, code: "forbidden" };
    if (operation.operation === "standard_questions")
      return { ok: true, value: standardQuestionsCatalogSchema.parse(standardQuestionsCatalog()) };
    if (dependencies.signal?.aborted) throw new Error("unavailable");
    const preview = await previewStandardQuestion(operation.request, {
      signal: dependencies.signal,
      connect: () => dependencies.connect(),
      dispatch,
      authorize: async () => {
        const current = await authorizeStandardQuestion(dependencies);
        return current?.organization_id === principal.organization_id ? current : null;
      },
    });
    if (dependencies.signal?.aborted) throw new Error("unavailable");
    if (!preview.ok) {
      const code = analyticsErrorCodeSchema.safeParse(preview.code);
      return code.success
        ? { ok: false, code: code.data }
        : { ok: false, code: "unavailable", reason: preview.code };
    }
    const { ok: _ok, ...value } = preview;
    const validated = standardQuestionPreviewResponseSchema.safeParse(value);
    return validated.success ? { ok: true, value } : { ok: false, code: "unavailable" };
  } catch {
    return { ok: false, code: "unavailable" };
  }
}
