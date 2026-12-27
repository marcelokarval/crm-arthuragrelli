import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import type { StandardQuestionId } from "@/lib/agrelli/journey/analytics/standard-questions-contract";
import type {
  StandardQuestionPreviewResponse,
  StandardQuestionsCatalog,
} from "@/lib/agrelli/journey/analytics/standard-questions-transport-contract";
import type { AnalyticsErrorCode } from "@/lib/agrelli/journey/analytics/contract";

export const STANDARD_QUESTION_LABELS: Record<StandardQuestionId, string> = {
  pages_to_form: "Comparar alcance das páginas de entrada",
  campaigns_to_form: "Comparar alcance por campanha",
  context_to_form: "Comparar alcance por contexto técnico",
  form_submissions: "Consultar submissões confirmadas do formulário",
  video_retention: "Consultar intervalos observados de reprodução",
  qualified_campaigns: "Comparar qualificação por campanha",
};
type Reason = NonNullable<StandardQuestionsCatalog[number]["unavailable_reason"]>;
export const STANDARD_QUESTION_REASONS: Record<Reason, string> = {
  resolved_campaign_catalog_and_campaign_grouping_unavailable:
    "Catálogo resolvido e agrupamento de campanhas indisponíveis.",
  context_dimension_grouping_and_approximate_context_unavailable:
    "Agrupamento de contexto técnico e contexto aproximado indisponíveis.",
  confirmed_typeform_submissions_unavailable: "Submissões confirmadas do formulário indisponíveis.",
  observed_playback_intervals_unavailable: "Intervalos observados de reprodução indisponíveis.",
  qualification_temperature_and_rule_time_contract_unavailable:
    "Qualificação, temperatura e regra histórica indisponíveis.",
};
export type StandardQuestionsState =
  | { status: "idle" | "loading" }
  | { status: "ready"; value: StandardQuestionsCatalog }
  | { status: "error"; code: AnalyticsErrorCode };
/** Ordenação recebida é metadado; preserva o DTO e todas as contagens do motor. */
export function standardQuestionRows(
  preview: StandardQuestionPreviewResponse,
  order: "volume" | "rate",
) {
  const segments = new Map(
    preview.result.entry_segments.map((segment) => [analyticsPageKey(segment.entry_page), segment]),
  );
  return preview.presentation[order].page_order.map((key) => ({
    key,
    counts: segments.get(key)!.counts,
  }));
}
