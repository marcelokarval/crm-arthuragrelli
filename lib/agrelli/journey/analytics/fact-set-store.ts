import { z } from "zod";
import { analyticsTimestampSchema, type AnalyticsQuery } from "./contract";
import { validateJourneyConfiguration } from "./configuration";
export interface JourneyStorageClient {
  query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}
export const retainedManifestSchema = z.strictObject({
  fact_set_id: z.uuid(),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  created_at: analyticsTimestampSchema,
  expires_at: analyticsTimestampSchema,
  configuration: z.unknown(),
});
/** Must run on the transaction's dedicated connection; history stays inside PG. */
export async function captureJourneyInputs(
  client: JourneyStorageClient,
  organizationId: string,
  query: AnalyticsQuery,
) {
  const r = await client.query(
    "select agrelli_journey.capture_inputs_v1($1::uuid,$2::uuid,$3::jsonb) result",
    [organizationId, query.funnel_version_id, JSON.stringify(query)],
  );
  if (r.rows.length !== 1) throw new Error("unavailable");
  const manifest = retainedManifestSchema.parse(r.rows[0]!.result);
  return {
    ...manifest,
    configuration: validateJourneyConfiguration(manifest.configuration, organizationId, query),
  };
}
