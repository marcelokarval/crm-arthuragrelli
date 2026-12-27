import { z } from "zod";
import type { JourneyStorageClient } from "./fact-set-store";
import { analyticsPageKey, analyticsQuerySchema, type AnalyticsQuery } from "./contract";
import { parseUtcMicroseconds } from "./time";
import { journeyConfigurationSchema, type JourneyConfiguration } from "./configuration-contract";
export { journeyConfigurationSchema, JOURNEY_STORAGE_ENGINE_VERSION, JOURNEY_RETAINED_VERSIONS, type JourneyConfiguration } from "./configuration-contract";

export function validateJourneyConfiguration(
  raw: unknown,
  organizationId: string,
  input: AnalyticsQuery,
): JourneyConfiguration {
  const c = journeyConfigurationSchema.parse(raw),
    q = analyticsQuerySchema.parse(input);
  const sorted = (p: typeof q.entry_pages) => p.map(analyticsPageKey).sort().join("|");
  if (
    c.organization_id !== organizationId ||
    c.connection_id !== q.connection_id ||
    c.funnel_version_id !== q.funnel_version_id ||
    JSON.stringify(c.policy) !== JSON.stringify(q.policy) ||
    sorted(c.entry_pages) !== sorted(q.entry_pages) ||
    sorted(c.target_pages) !== sorted(q.target_pages)
  )
    throw new Error("invalid_query");
  const origin = parseUtcMicroseconds(c.analytic_origin),
    known = parseUtcMicroseconds(q.as_of);
  if (
    origin > parseUtcMicroseconds(q.cohort.from) ||
    c.known_history_gaps.some(
      (g) =>
        parseUtcMicroseconds(g.from) <= known &&
        (g.to === null || parseUtcMicroseconds(g.to) > origin),
    )
  )
    throw new Error("unavailable");
  return c;
}

/** Use only inside the authorized dedicated transaction; no list-all/provisioning. */
export async function loadJourneyConfiguration(
  client: JourneyStorageClient,
  organizationId: string,
  funnelVersionId: string,
): Promise<JourneyConfiguration> {
  z.uuid().parse(organizationId);
  z.uuid().parse(funnelVersionId);
  const rows = await client.query(
    "select agrelli_journey.read_configuration_v1($1::uuid,$2::uuid) result",
    [organizationId, funnelVersionId],
  );
  const parsed = journeyConfigurationSchema.safeParse(rows.rows[0]?.result);
  if (
    !parsed.success ||
    parsed.data.organization_id !== organizationId ||
    parsed.data.funnel_version_id !== funnelVersionId
  )
    throw new Error("unavailable");
  return parsed.data;
}
