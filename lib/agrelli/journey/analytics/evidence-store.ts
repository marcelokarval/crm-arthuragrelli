import { createHash } from "node:crypto";
import { z } from "zod";
import {
  analyticsResultSchema,
  analyticsEvidencePageSchema,
  analyticsEvidenceRequestSchema,
  ANALYTICS_CONTRACT_VERSION,
  type AnalyticsEvidenceRequest,
} from "./contract";
import {
  analyticsEpisodeFactsRequestSchema,
  analyticsEpisodeFactsResponseSchema,
  ANALYTICS_INVESTIGATOR_CATALOG_VERSION,
  type AnalyticsEpisodeFactsRequest,
} from "./investigator-contract";
import { validateJourneyConfiguration } from "./configuration";
import { journeyStorageTransaction, type JourneyStorageDependencies } from "./run-store";
import {
  createJourneyCursorInTransaction,
  readJourneyCursorInTransaction,
  type JourneyCursorBinding,
} from "./cursor-store";
import type { JourneyStorageClient } from "./fact-set-store";
import {
  queryJourneyEvidencePageInTransaction,
  queryJourneyEpisodeFactsInTransaction,
} from "./evidence-query";

/** Stable JSON keys bind a selection independently of caller object key order. */
function digest(value: unknown): string {
  const canonical = JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : item,
  );
  return createHash("sha256").update(canonical).digest("hex");
}
async function retainedContext(client: JourneyStorageClient, org: string, runId: string) {
  const rows = await client.query(
    "select agrelli_journey.read_run_context_v1($1::uuid,$2::uuid) result",
    [org, runId],
  );
  const envelope = z
    .strictObject({ result: z.unknown(), configuration: z.unknown() })
    .parse(rows.rows[0]?.result);
  const result = analyticsResultSchema.parse(envelope.result);
  if (result.run.organization_id !== org || result.run.run_id !== runId)
    throw new Error("not_found");
  return {
    organization_id: org,
    run: result,
    configuration: validateJourneyConfiguration(envelope.configuration, org, result.run.query),
  };
}
function binding(
  context: Awaited<ReturnType<typeof retainedContext>>,
  view: JourneyCursorBinding["view"],
  selection: unknown,
  episode: string | null,
  limit: number,
): JourneyCursorBinding {
  return {
    run_id: context.run.run.run_id,
    fact_set_id: context.run.run.inputs.fact_set_id,
    fact_digest: context.run.run.inputs.digest,
    result_digest: context.run.run.result_digest,
    view,
    selection_digest: digest(selection),
    episode_id: episode,
    ordering_version: "journey.keyset.v1",
    limit,
  };
}
export async function readJourneyEvidence(
  input: AnalyticsEvidenceRequest,
  dependencies: JourneyStorageDependencies,
) {
  const parsed = analyticsEvidenceRequestSchema.parse(input);
  const request = { ...parsed, run_id: parsed.run_id.toLowerCase() };
  return journeyStorageTransaction(dependencies, async (client, org, retention) => {
    const context = await retainedContext(client, org, request.run_id);
    const b = binding(context, "episodes", request.selection, null, request.limit);
    const cursor =
      request.cursor === null
        ? null
        : await readJourneyCursorInTransaction(client, org, request.cursor, b, retention);
    const page = await queryJourneyEvidencePageInTransaction(client, context, {
      selection: request.selection,
      limit: request.limit,
      lastKey: cursor?.last_key ?? null,
    });
    const next =
      page.next_key === null
        ? null
        : await createJourneyCursorInTransaction(client, org, b, page.next_key, retention);
    const result = analyticsEvidencePageSchema.parse({
      contract_version: ANALYTICS_CONTRACT_VERSION,
      run_id: request.run_id,
      selection: request.selection,
      items: page.items,
      matched_total: page.matched_total,
      next_cursor: next?.cursor ?? null,
      cursor_expires_at: next?.expires_at ?? null,
    });
    retention.retainRun(context.run.run);
    return result;
  });
}
export async function readJourneyEpisodeFacts(
  input: AnalyticsEpisodeFactsRequest,
  dependencies: JourneyStorageDependencies,
) {
  const request = analyticsEpisodeFactsRequestSchema.parse(input);
  return journeyStorageTransaction(dependencies, async (client, org, retention) => {
    const context = await retainedContext(client, org, request.run_id);
    const b = binding(
      context,
      "episode_facts",
      { episode_id: request.episode_id },
      request.episode_id,
      request.limit,
    );
    const cursor =
      request.cursor === null
        ? null
        : await readJourneyCursorInTransaction(client, org, request.cursor, b, retention);
    const page = await queryJourneyEpisodeFactsInTransaction(client, context, {
      episode_id: request.episode_id,
      limit: request.limit,
      lastKey: cursor?.last_key ?? null,
    });
    const next =
      page.next_key === null
        ? null
        : await createJourneyCursorInTransaction(client, org, b, page.next_key, retention);
    const result = analyticsEpisodeFactsResponseSchema.parse({
      contract_version: "agrelli.journey.episode-facts.v1",
      run_id: context.run.run.run_id,
      episode_id: request.episode_id,
      fact_set_id: context.run.run.inputs.fact_set_id,
      fact_digest: context.run.run.inputs.digest,
      result_digest: context.run.run.result_digest,
      catalog_version: ANALYTICS_INVESTIGATOR_CATALOG_VERSION,
      items: page.items,
      matched_total: page.matched_total,
      next_cursor: next?.cursor ?? null,
      cursor_expires_at: next?.expires_at ?? null,
    });
    retention.retainRun(context.run.run);
    return result;
  });
}
