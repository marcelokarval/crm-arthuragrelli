import { standardQuestionPreviewSchema } from "@/lib/agrelli/journey/analytics/standard-questions-contract";
import {
  standardQuestionsCatalogSchema,
  standardQuestionPreviewResponseSchema,
} from "@/lib/agrelli/journey/analytics/standard-questions-transport-contract";
import { z } from "zod";
import {
  analyticsErrorCodeSchema,
  analyticsQuerySchema,
  analyticsResultSchema,
  analyticsEvidenceRequestSchema,
  analyticsEvidencePageSchema,
  type AnalyticsRun,
  type AnalyticsQuery,
  type AnalyticsEvidenceRequest,
} from "@/lib/agrelli/journey/analytics/contract";
import {
  analyticsEpisodeFactsRequestSchema,
  analyticsEpisodeFactsResponseSchema,
  type AnalyticsEpisodeFactsRequest,
} from "@/lib/agrelli/journey/analytics/investigator-contract";
import { journeyConfigurationSchema } from "@/lib/agrelli/journey/analytics/configuration-contract";
import {
  configurationCatalogRequestSchema,
  configurationCatalogResponseSchema,
  type ConfigurationCatalogRequest,
  type ConfigurationCatalogResponse,
} from "@/lib/agrelli/journey/analytics/configuration-catalog-contract";
import { sameAnalyticsSelection } from "@/lib/agrelli/journey/analytics/presentation";
import type { AnalyticsReadResponse } from "./types";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "@/lib/agrelli/journey/analytics/time";

const endpoint = "/api/v1/acquisition/journey/analytics";
const errorEnvelope = z.strictObject({
  error: z.strictObject({ code: z.string(), message: z.string(), details: z.unknown().optional() }),
});
const authErrors = new Set([
  "unauthenticated",
  "unauthorized",
  "forbidden",
  "forbidden_role",
  "forbidden_tenant",
]);
const unavailable = { ok: false, code: "unavailable" } as const;
export const isAnalyticsAbort = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";
function aborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Operation aborted", "AbortError");
}
const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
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

/** Usa a sessão same-origin; não lê credenciais nem aceita tenant como autoridade JSON. */
export function createAnalyticsClient(fetcher: typeof fetch = globalThis.fetch) {
  async function post<T>(
    body: unknown,
    schema: z.ZodType<T>,
    signal?: AbortSignal,
  ): Promise<AnalyticsReadResponse<T>> {
    aborted(signal);
    try {
      const response = await fetcher(endpoint, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      });
      aborted(signal);
      const json: unknown = await response.json();
      aborted(signal);
      if (!response.ok) {
        const error = errorEnvelope.safeParse(json);
        if (!error.success) return unavailable;
        if (authErrors.has(error.data.error.code)) return { ok: false, code: "forbidden" };
        const code = analyticsErrorCodeSchema.safeParse(error.data.error.code);
        return code.success ? { ok: false, code: code.data } : unavailable;
      }
      const parsed = z
        .strictObject({ data: schema, meta: z.record(z.string(), z.unknown()).optional() })
        .safeParse(json);
      return parsed.success ? { ok: true, value: parsed.data.data } : unavailable;
    } catch (error) {
      aborted(signal);
      if (isAnalyticsAbort(error)) throw error;
      return unavailable;
    }
  }
  return {
    async standardQuestions(signal?: AbortSignal) {
      return post({ operation: "standard_questions" }, standardQuestionsCatalogSchema, signal);
    },
    async previewStandardQuestion(
      input: z.infer<typeof standardQuestionPreviewSchema>,
      organizationId: string,
      signal?: AbortSignal,
    ) {
      const request = standardQuestionPreviewSchema.safeParse(input);
      if (!request.success) return { ok: false, code: "invalid_query" } as const;
      const response = await post(
        { operation: "preview_standard_question", request: request.data },
        standardQuestionPreviewResponseSchema,
        signal,
      );
      if (!response.ok) return response;
      return response.value.result.run.organization_id === organizationId &&
        stable(normalizedQuery(response.value.result.run.query)) ===
          stable(normalizedQuery(request.data.query))
        ? response
        : unavailable;
    },
    async listConfigurations(input: ConfigurationCatalogRequest, signal?: AbortSignal) {
      const request = configurationCatalogRequestSchema.safeParse(input);
      if (!request.success) return { ok: false, code: "invalid_query" } as const;
      const response = await post(
        { operation: "list_configurations", request: request.data },
        configurationCatalogResponseSchema,
        signal,
      );
      if (!response.ok) return response;
      let previous = request.data.after?.toLowerCase() ?? null;
      if (response.value.items.length > request.data.limit) return unavailable;
      for (const item of response.value.items) {
        const id = item.funnel_version_id.toLowerCase();
        if (previous !== null && id <= previous) return unavailable;
        previous = id;
      }
      if (
        response.value.next_after !== null &&
        (response.value.items.length !== request.data.limit ||
          response.value.next_after.toLowerCase() !== previous)
      )
        return unavailable;
      return response;
    },
    async readConfigurationById(
      funnelVersionId: string,
      organizationId: string,
      signal?: AbortSignal,
    ) {
      const id = z.uuid().safeParse(funnelVersionId);
      if (!id.success) return { ok: false, code: "invalid_query" } as const;
      const response = await post(
        { operation: "read_configuration", funnel_version_id: id.data },
        journeyConfigurationSchema,
        signal,
      );
      if (!response.ok) return response;
      return response.value.organization_id === organizationId.toLowerCase() &&
        response.value.funnel_version_id === id.data.toLowerCase()
        ? response
        : unavailable;
    },
    async readConfiguration(
      selected: ConfigurationCatalogResponse["items"][number],
      organizationId: string,
      signal?: AbortSignal,
    ) {
      if (!z.uuid().safeParse(selected.funnel_version_id).success)
        return { ok: false, code: "invalid_query" } as const;
      const response = await post(
        { operation: "read_configuration", funnel_version_id: selected.funnel_version_id },
        journeyConfigurationSchema,
        signal,
      );
      if (!response.ok) return response;
      const value = response.value;
      return value.organization_id === organizationId &&
        value.funnel_version_id === selected.funnel_version_id &&
        value.connection_id === selected.connection_id &&
        value.configuration_version === selected.configuration_version
        ? response
        : unavailable;
    },
    async execute(input: AnalyticsQuery, organizationId: string, signal?: AbortSignal) {
      const query = analyticsQuerySchema.safeParse(input);
      if (!query.success) return { ok: false, code: "invalid_query" } as const;
      const response = await post(
        { operation: "execute", query: query.data },
        analyticsResultSchema,
        signal,
      );
      if (!response.ok) return response;
      return response.value.run.organization_id === organizationId &&
        stable(normalizedQuery(response.value.run.query)) === stable(normalizedQuery(query.data))
        ? response
        : unavailable;
    },
    async readRun(runId: string, organizationId: string, signal?: AbortSignal) {
      if (!z.uuid().safeParse(runId).success) return { ok: false, code: "invalid_query" } as const;
      const response = await post(
        { operation: "read_run", run_id: runId.toLowerCase() },
        analyticsResultSchema,
        signal,
      );
      if (!response.ok) return response;
      return response.value.run.run_id.toLowerCase() === runId.toLowerCase() &&
        response.value.run.organization_id.toLowerCase() === organizationId.toLowerCase()
        ? response
        : unavailable;
    },
    async evidence(input: AnalyticsEvidenceRequest, run: AnalyticsRun, signal?: AbortSignal) {
      const request = analyticsEvidenceRequestSchema.safeParse(input);
      if (!request.success || request.data.run_id !== run.run_id)
        return { ok: false, code: "invalid_query" } as const;
      const response = await post(
        { operation: "evidence", request: request.data },
        analyticsEvidencePageSchema,
        signal,
      );
      if (!response.ok) return response;
      return response.value.run_id === run.run_id &&
        sameAnalyticsSelection(response.value.selection, request.data.selection) &&
        response.value.items.length <= request.data.limit
        ? response
        : unavailable;
    },
    async episodeFacts(
      input: AnalyticsEpisodeFactsRequest,
      run: AnalyticsRun,
      signal?: AbortSignal,
    ) {
      const request = analyticsEpisodeFactsRequestSchema.safeParse(input);
      if (!request.success || request.data.run_id !== run.run_id)
        return { ok: false, code: "invalid_query" } as const;
      const response = await post(
        { operation: "episode_facts", request: request.data },
        analyticsEpisodeFactsResponseSchema,
        signal,
      );
      if (!response.ok) return response;
      const value = response.value;
      return value.run_id === run.run_id &&
        value.episode_id === request.data.episode_id &&
        value.fact_set_id === run.inputs.fact_set_id &&
        value.fact_digest === run.inputs.digest &&
        value.result_digest === run.result_digest &&
        value.items.length <= request.data.limit &&
        !value.items.some(
          (item) =>
            item.kind === "observation" &&
            item.field_id === "campaign.reference" &&
            item.data.availability === "available" &&
            "reference" in item.data &&
            (item.data.namespace.organization_id !== run.organization_id ||
              item.data.namespace.connection_id !== run.query.connection_id),
        )
        ? response
        : unavailable;
    },
  };
}
export type AnalyticsClient = ReturnType<typeof createAnalyticsClient>;
