import { formatUtcMicroseconds, parseUtcMicroseconds } from "./time";
import {
  ANALYTICS_CONTRACT_VERSION,
  analyticsPageKey,
  analyticsResultSchema,
  type AnalyticsResult,
  type AnalyticsQuery,
} from "./contract";
import {
  STANDARD_QUESTIONS_VERSION,
  standardQuestionPreviewSchema,
  type StandardQuestionId,
} from "./standard-questions-contract";
import type { AnalyticsResponse, AnalyticsOperation } from "./transport";
import type { JourneyStorageDependencies } from "./run-store";

// Compatibilidade congelada desta versão de pergunta: bump do motor não a revalida.
const QUESTION_VERSIONS = Object.freeze({
  engine: "journey.analytics.retained.v1",
  catalog: "agrelli.journey.investigator-fields.v1",
  page_catalog: "journey.retained-page-catalog.v1",
  page_resolver: "journey.page.resolver.v1",
  identity: "agrelli.fingerprint.360.reference.v1",
  extractor: "journey.retained-extraction-manifest.v1",
  attribution: "journey.retained-attribution.v1",
});
const reasons = Object.freeze({
  pages_to_form: null,
  campaigns_to_form: "resolved_campaign_catalog_and_campaign_grouping_unavailable",
  context_to_form: "context_dimension_grouping_and_approximate_context_unavailable",
  form_submissions: "confirmed_typeform_submissions_unavailable",
  video_retention: "observed_playback_intervals_unavailable",
  qualified_campaigns: "qualification_temperature_and_rule_time_contract_unavailable",
} as const);
export function standardQuestionsCatalog() {
  return Object.keys(reasons).map((id) => ({
    id: id as StandardQuestionId,
    version: 1 as const,
    state: "candidate" as const,
    catalog_version: STANDARD_QUESTIONS_VERSION,
    execution:
      id === "pages_to_form" ? ("deterministic_preview" as const) : ("unavailable" as const),
    unavailable_reason: reasons[id as StandardQuestionId],
  }));
}
export interface StandardQuestionDependencies extends JourneyStorageDependencies {
  /** Adapter confiável do servidor: dispatchAnalytics T06, nunca função de input. */
  dispatch(
    input: AnalyticsOperation,
    dependencies: JourneyStorageDependencies,
  ): Promise<AnalyticsResponse>;
}
/** Stops waiting on transport abort; it does not physically cancel authorization IO. */
export async function authorizeStandardQuestion(deps: JourneyStorageDependencies) {
  const signal = deps.signal;
  if (signal?.aborted) throw new Error("unavailable");
  let onAbort: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(new Error("unavailable"));
    signal?.addEventListener("abort", onAbort, { once: true });
  });
  try {
    const pending = Promise.resolve().then(() => {
      if (signal?.aborted) throw new Error("unavailable");
      return deps.authorize();
    });
    const principal = await Promise.race([pending, aborted]);
    if (signal?.aborted) throw new Error("unavailable");
    return principal;
  } finally {
    if (onAbort) signal?.removeEventListener("abort", onAbort);
  }
}
const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );
const normalizedQuery = (query: AnalyticsQuery) => ({
  ...query,
  as_of: formatUtcMicroseconds(parseUtcMicroseconds(query.as_of)),
  cohort: {
    ...query.cohort,
    from: formatUtcMicroseconds(parseUtcMicroseconds(query.cohort.from)),
    to: formatUtcMicroseconds(parseUtcMicroseconds(query.cohort.to)),
  },
});
type PreviewResponse =
  | {
      ok: true;
      state: "candidate";
      execution: "deterministic_preview";
      result: AnalyticsResult;
      presentation: {
        volume: { metric: "matured_reached"; page_order: string[] };
        rate: {
          metric: "matured_rate";
          denominator: "matured_evaluable";
          nulls: "last";
          page_order: string[];
        };
        tie_breaker: "page_key_ascending";
      };
    }
  | { ok: false; code: string };
/** Execução técnica determinística não promove a pergunta a regra validada. */
export async function previewStandardQuestion(
  input: unknown,
  deps: StandardQuestionDependencies,
): Promise<PreviewResponse> {
  const parsed = standardQuestionPreviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "invalid_query" };
  const request = parsed.data;
  const reason = reasons[request.question_id];
  if (reason) return { ok: false, code: reason };
  try {
    const principal = await authorizeStandardQuestion(deps);
    if (!principal) return { ok: false, code: "forbidden" };
    if (deps.signal?.aborted) throw new Error("unavailable");
    const reply = await deps.dispatch(
      { operation: "execute", query: request.query },
      {
        signal: deps.signal,
        connect: () => deps.connect(),
        authorize: async () => {
          const current = await authorizeStandardQuestion(deps);
          return current?.organization_id === principal.organization_id ? current : null;
        },
      },
    );
    if (deps.signal?.aborted) throw new Error("unavailable");
    if (!reply.ok) return reply;
    const checked = analyticsResultSchema.safeParse(reply.value);
    if (!checked.success) return { ok: false, code: "unavailable" };
    const result = checked.data;
    if (result.run.organization_id !== principal.organization_id)
      return { ok: false, code: "forbidden" };
    if (
      result.run.contract_version !== ANALYTICS_CONTRACT_VERSION ||
      Object.entries(QUESTION_VERSIONS).some(
        ([key, value]) => result.run.versions[key as keyof typeof QUESTION_VERSIONS] !== value,
      )
    )
      return { ok: false, code: "incompatible_versions" };
    if (stable(normalizedQuery(result.run.query)) !== stable(normalizedQuery(request.query)))
      return { ok: false, code: "query_mismatch" };
    const key = (segment: AnalyticsResult["entry_segments"][number]) =>
      analyticsPageKey(segment.entry_page);
    const tie = (
      a: AnalyticsResult["entry_segments"][number],
      b: AnalyticsResult["entry_segments"][number],
    ) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
    return {
      ok: true,
      state: "candidate",
      execution: "deterministic_preview",
      // O DTO original validado permanece intacto; ordenação é metadado separado.
      result: reply.value as AnalyticsResult,
      presentation: {
        volume: {
          metric: "matured_reached",
          page_order: [...result.entry_segments]
            .sort((a, b) => b.counts.matured_reached - a.counts.matured_reached || tie(a, b))
            .map(key),
        },
        rate: {
          metric: "matured_rate",
          denominator: "matured_evaluable",
          nulls: "last",
          page_order: [...result.entry_segments]
            .sort(
              (a, b) => (b.counts.matured_rate ?? -1) - (a.counts.matured_rate ?? -1) || tie(a, b),
            )
            .map(key),
        },
        tie_breaker: "page_key_ascending",
      },
    };
  } catch {
    return { ok: false, code: "unavailable" };
  }
}
