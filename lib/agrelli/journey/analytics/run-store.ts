import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  analyticsQuerySchema,
  analyticsResultSchema,
  type AnalyticsQuery,
  type AnalyticsResult,
} from "./contract";
import { captureJourneyInputs, type JourneyStorageClient } from "./fact-set-store";
import {
  JOURNEY_STORAGE_ENGINE_VERSION,
  validateJourneyConfiguration,
  type JourneyConfiguration,
} from "./configuration";
import { JOURNEY_FINALIZE_SQL } from "./storage-query";
import { compileAnalyticsFilters } from "./filters";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "./time";
import {
  analyticsTransaction,
  AnalyticsTransactionError,
  type AnalyticsTransactionConnection,
  type AnalyticsFinalStatement,
} from "./transaction";
import {
  createJourneyTransactionRetention,
  type JourneyTransactionRetention,
} from "./transaction-retention";
export type { JourneyTransactionRetention } from "./transaction-retention";
export interface JourneyStorageDependencies {
  authorize(): Promise<{ organization_id: string } | null>;
  connect(): Promise<AnalyticsTransactionConnection>;
  signal?: AbortSignal;
}
export async function journeyStorageTransaction<T>(
  dependencies: JourneyStorageDependencies,
  action: (
    client: JourneyStorageClient,
    organizationId: string,
    retention: JourneyTransactionRetention,
  ) => Promise<T>,
): Promise<T> {
  let organizationId: string | undefined;
  const finalStatements: AnalyticsFinalStatement[] = [];
  const guard = async () => {
    const actor = await dependencies.authorize();
    if (!actor || !z.uuid().safeParse(actor.organization_id).success) throw new Error("forbidden");
    const current = actor.organization_id.toLowerCase();
    if (organizationId !== undefined && current !== organizationId) throw new Error("forbidden");
    organizationId = current;
  };
  try {
    return await analyticsTransaction(
      {
        connect: dependencies.connect,
        signal: dependencies.signal,
        authorize: guard,
        beforeCommit: guard,
        finalStatements,
      },
      async (client) => {
        const retained = createJourneyTransactionRetention(organizationId!);
        const result = await action(client, organizationId!, retained.registry);
        finalStatements.push(...retained.seal());
        return result;
      },
    );
  } catch (error) {
    if (error instanceof AnalyticsTransactionError) throw error;
    const allowed = [
      "invalid_query",
      "forbidden",
      "not_found",
      "run_expired",
      "cursor_expired",
      "invalid_cursor",
      "unavailable",
    ];
    throw new Error(
      error instanceof Error && allowed.includes(error.message) ? error.message : "unavailable",
    );
  }
}
const canonical = (s: string) => formatUtcMicroseconds(parseUtcMicroseconds(s));
export function retainedRunParameters(
  org: string,
  query: AnalyticsQuery,
  config: JourneyConfiguration,
  factSetId: string,
  digest: string,
  runId: string,
): unknown[] {
  return [
    org,
    config.connection_id,
    canonical(query.as_of),
    canonical(config.analytic_origin),
    canonical(query.cohort.from),
    canonical(query.cohort.to),
    config.policy.window_ms,
    JSON.stringify(config.entry_pages),
    config.policy.time_basis,
    config.funnel_version_id,
    JSON.stringify(config.target_pages[0]),
    // No operational coverage adapter exists. Neither configuration nor client can manufacture negative proof.
    "[]",
    JSON.stringify(compileAnalyticsFilters(query)),
    factSetId,
    digest,
    JSON.stringify({ run_id: runId, query }),
  ];
}
async function finalize(
  client: JourneyStorageClient,
  org: string,
  q: AnalyticsQuery,
  cfg: JourneyConfiguration,
  factId: string,
  digest: string,
  runId: string,
): Promise<AnalyticsResult> {
  const r = await client.query(
    JOURNEY_FINALIZE_SQL,
    retainedRunParameters(org, q, cfg, factId, digest, runId),
  );
  if (r.rows.length !== 1) throw new Error("unavailable");
  const result = analyticsResultSchema.parse(r.rows[0]!.result);
  if (
    result.run.organization_id !== org ||
    result.run.run_id !== runId ||
    result.run.inputs.fact_set_id !== factId ||
    result.run.inputs.digest !== digest
  )
    throw new Error("unavailable");
  return result;
}
export async function createJourneyRun(input: unknown, dependencies: JourneyStorageDependencies) {
  const q = analyticsQuerySchema.parse(input);
  return journeyStorageTransaction(dependencies, async (client, org, retention) => {
    const retained = await captureJourneyInputs(client, org, q);
    const result = await finalize(
      client,
      org,
      q,
      retained.configuration,
      retained.fact_set_id,
      retained.digest,
      randomUUID(),
    );
    retention.retainRun(result.run);
    return result;
  });
}
export async function readJourneyRun(runId: string, dependencies: JourneyStorageDependencies) {
  z.uuid().parse(runId);
  return journeyStorageTransaction(dependencies, async (client, org, retention) => {
    const r = await client.query("select agrelli_journey.read_run_v1($1::uuid,$2::uuid) result", [
      org,
      runId,
    ]);
    const result = analyticsResultSchema.parse(r.rows[0]?.result);
    if (result.run.organization_id !== org || result.run.run_id !== runId)
      throw new Error("not_found");
    if (result.run.versions.engine !== JOURNEY_STORAGE_ENGINE_VERSION)
      throw new Error("unavailable");
    retention.retainRun(result.run);
    return result;
  });
}
/** Registry is closed: new engines require an explicit compatible implementation.
 * Original run/query/TTL stay unchanged; corrected knowledge requires create. */
export async function replayJourneyRun(runId: string, dependencies: JourneyStorageDependencies) {
  z.uuid().parse(runId);
  return journeyStorageTransaction(dependencies, async (client, org, retention) => {
    const r = await client.query(
      "select agrelli_journey.read_run_context_v1($1::uuid,$2::uuid) result",
      [org, runId],
    );
    const envelope = z
      .strictObject({ result: z.unknown(), configuration: z.unknown() })
      .parse(r.rows[0]?.result);
    const old = analyticsResultSchema.parse(envelope.result);
    if (
      old.run.versions.engine !== JOURNEY_STORAGE_ENGINE_VERSION ||
      old.run.run_id !== runId ||
      old.run.organization_id !== org
    )
      throw new Error("unavailable");
    const config = validateJourneyConfiguration(envelope.configuration, org, old.run.query);
    const replay = await finalize(
      client,
      org,
      old.run.query,
      config,
      old.run.inputs.fact_set_id,
      old.run.inputs.digest,
      runId,
    );
    if (replay.run.result_digest !== old.run.result_digest) throw new Error("unavailable");
    retention.retainRun(replay.run);
    return replay;
  });
}
