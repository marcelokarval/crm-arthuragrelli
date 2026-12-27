import { z } from "zod";
import {
  analyticsErrorCodeSchema,
  analyticsQuerySchema,
  analyticsResultSchema,
  analyticsEvidenceRequestSchema,
  analyticsEvidencePageSchema,
  type AnalyticsErrorCode,
} from "./contract";
import {
  analyticsEpisodeFactsRequestSchema,
  analyticsEpisodeFactsResponseSchema,
} from "./investigator-contract";
import { journeyConfigurationSchema, loadJourneyConfiguration } from "./configuration";
import {
  createJourneyRun,
  readJourneyRun,
  journeyStorageTransaction,
  type JourneyStorageDependencies,
} from "./run-store";
import {
  configurationCatalogRequestSchema,
  configurationCatalogResponseSchema,
} from "./configuration-catalog-contract";
import { listJourneyConfigurations } from "./configuration-catalog";
import { readJourneyEvidence, readJourneyEpisodeFacts } from "./evidence-store";

export const analyticsOperationSchema = z.discriminatedUnion("operation", [
  z.strictObject({
    operation: z.literal("list_configurations"),
    request: configurationCatalogRequestSchema,
  }),
  z.strictObject({ operation: z.literal("execute"), query: analyticsQuerySchema }),
  z.strictObject({ operation: z.literal("read_run"), run_id: z.uuid().toLowerCase() }),
  z.strictObject({ operation: z.literal("evidence"), request: analyticsEvidenceRequestSchema }),
  z.strictObject({
    operation: z.literal("episode_facts"),
    request: analyticsEpisodeFactsRequestSchema,
  }),
  z.strictObject({
    operation: z.literal("read_configuration"),
    funnel_version_id: z.uuid().toLowerCase(),
  }),
]);
export type AnalyticsOperation = z.infer<typeof analyticsOperationSchema>;
export type AnalyticsValue =
  | z.infer<typeof analyticsResultSchema>
  | z.infer<typeof analyticsEvidencePageSchema>
  | z.infer<typeof analyticsEpisodeFactsResponseSchema>
  | z.infer<typeof journeyConfigurationSchema>
  | z.infer<typeof configurationCatalogResponseSchema>;
export type AnalyticsResponse =
  { ok: true; value: AnalyticsValue } | { ok: false; code: AnalyticsErrorCode };

/** All channels use this strict operation boundary. No authority comes from JSON. */
export async function dispatchAnalytics(
  input: unknown,
  dependencies: JourneyStorageDependencies,
): Promise<AnalyticsResponse> {
  const parsed = analyticsOperationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "invalid_query" };
  const op = parsed.data;
  try {
    switch (op.operation) {
      case "list_configurations":
        return {
          ok: true,
          value: configurationCatalogResponseSchema.parse(
            await listJourneyConfigurations(op.request, dependencies),
          ),
        };
      case "execute":
        return {
          ok: true,
          value: analyticsResultSchema.parse(await createJourneyRun(op.query, dependencies)),
        };
      case "read_run":
        return {
          ok: true,
          value: analyticsResultSchema.parse(await readJourneyRun(op.run_id, dependencies)),
        };
      case "evidence":
        return {
          ok: true,
          value: analyticsEvidencePageSchema.parse(
            await readJourneyEvidence(op.request, dependencies),
          ),
        };
      case "episode_facts":
        return {
          ok: true,
          value: analyticsEpisodeFactsResponseSchema.parse(
            await readJourneyEpisodeFacts(op.request, dependencies),
          ),
        };
      case "read_configuration":
        return {
          ok: true,
          value: journeyConfigurationSchema.parse(
            await journeyStorageTransaction(dependencies, (client, org) =>
              loadJourneyConfiguration(client, org, op.funnel_version_id),
            ),
          ),
        };
    }
  } catch (error) {
    const code = analyticsErrorCodeSchema.safeParse(error instanceof Error ? error.message : null);
    return {
      ok: false,
      code:
        code.success && !(op.operation === "read_configuration" && code.data === "not_found")
          ? code.data
          : "unavailable",
    };
  }
}
export function analyticsHttpStatus(code: AnalyticsErrorCode): number {
  return {
    invalid_query: 400,
    forbidden: 403,
    not_found: 404,
    run_expired: 410,
    cursor_expired: 410,
    invalid_cursor: 400,
    limit_exceeded: 422,
    unavailable: 503,
  }[code];
}
