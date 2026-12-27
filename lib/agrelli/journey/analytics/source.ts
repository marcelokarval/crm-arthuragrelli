import { z } from "zod";

const uuid = z.uuid().toLowerCase();
// Preserve PostgreSQL microseconds. Do not round these clocks into contract milliseconds.
const time = z.iso.datetime({ offset: true });
const reference = z.string().regex(/^[a-f0-9]{64}$/);
const version = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/);
const historical = {
  event_id: uuid.nullable(), snapshot_id: uuid.nullable(), source_record_id: uuid.nullable(),
  extraction_run_id: uuid.nullable(), revision: z.number().int().positive().nullable(),
  identity_state: z.enum(["missing_identity", "resolved", "ambiguous_identity"]),
  visitor_reference: reference.nullable(), adapter_version: version.nullable(),
  schema_version: version.nullable(), output_digest: reference.nullable(),
};
export const journeySourceSchema = z.strictObject({
  contract_version: z.literal("agrelli.journey.sources.v1"), organization_id: uuid,
  connection_id: uuid, known_at: time,
  events: z.array(z.strictObject({
    ...historical, organization_id: uuid, connection_id: uuid,
    occurred_at: time.nullable(), clock_quality: z.enum(["provider_event", "browser_observation", "indeterminate"]),
    source_received_at: time, first_received_at: time, revision_recorded_at: time,
  })),
  arrivals: z.array(z.strictObject({
    ...historical, arrival_id: uuid, connection_id: uuid, occurred_at: time.nullable(),
    clock_quality: z.enum(["provider_event", "browser_observation", "indeterminate"]),
    first_received_at: time, context_revision_id: uuid.nullable(), context_digest: reference.nullable(), context_recorded_at: time.nullable(),
    original_safe_path: z.enum(["/", "/aplicacao-vsl-v2", "/aplicacao-vsl-v3", "/aplicacao-form-v2", "/inscrever-wh-td-v1", "/checkout-wh"]).nullable(),
    page_source_id: uuid.nullable(), route_reference: reference.nullable(), identifier_key_version: version.nullable(),
    page_source_recorded_at: time.nullable(), site_id: uuid.nullable(), binding_version: version.nullable(),
    clock_domain: z.string().regex(/^[a-zA-Z0-9_.:-]{1,128}$/).nullable(),
    page_status: z.enum(["missing_context", "unknown_site", "unknown_page", "ambiguous_page", "resolved"]),
    page_id: uuid.nullable(), page_version_id: uuid.nullable(), catalog_version: version.nullable(),
    resolver_version: z.literal("journey.page.resolver.v1"),
  })),
});
export type JourneySourceFacts = z.infer<typeof journeySourceSchema>;
type SourceClient = { query(sql: string, values: unknown[]): Promise<{ rows: { result?: unknown }[] }> };

/** Internal worker adapter. T06 must authorize the actor before supplying trusted tenant scope.
 * All revisions are returned; row counts are NOT arrivals/cohorts. No historical raw access.
 */
export async function readJourneySourceFacts(client: SourceClient, scope: {
  organizationId: string; connectionId: string; knownAt: string;
}): Promise<JourneySourceFacts> {
  const organizationId = uuid.parse(scope.organizationId);
  const connectionId = uuid.parse(scope.connectionId);
  const knownAt = time.parse(scope.knownAt);
  try {
    const result = await client.query(
      "select agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz) as result",
      [organizationId, connectionId, knownAt],
    );
    const facts = journeySourceSchema.parse(result.rows[0]?.result);
    if (facts.organization_id !== organizationId || facts.connection_id !== connectionId
      || facts.events.some(e => e.organization_id !== organizationId || e.connection_id !== connectionId)
      || facts.arrivals.some(a => a.connection_id !== connectionId)) throw new Error("scope");
    return facts;
  } catch {
    throw new Error("journey_source_unavailable");
  }
}
