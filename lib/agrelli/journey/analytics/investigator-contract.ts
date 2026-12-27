import { z } from "zod";
import { FINGERPRINT_360_CATALOG } from "../../fingerprint/360/catalog";
import { ANALYTICS_LIMITS, analyticsPageSchema, analyticsTimestampSchema } from "./contract";

export const ANALYTICS_INVESTIGATOR_CATALOG_VERSION = "agrelli.journey.investigator-fields.v1" as const;
const uuid = z.uuid().toLowerCase();
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const cursor = z.string().regex(/^[a-zA-Z0-9_-]{1,512}$/).nullable();
const definitions = {
  "device.device": { disposition: "filterable", group: "device", field: "device", value_kind: "device" },
  "signal.bot": { disposition: "filterable", group: "signals", field: "bot", value_kind: "bot" },
  "signal.vpn": { disposition: "filterable", group: "signals", field: "vpn", value_kind: "boolean" },
  "identity.confidence.score": { disposition: "filterable", group: "identity", field: "confidence.score", value_kind: "probability" },
  "campaign.reference": { disposition: "filterable", group: "arrival_attribution", field: "campaign_reference", value_kind: "reference" },
  "device.os": { disposition: "evidence_only", group: "device", field: "os", value_kind: "os" },
} as const;
type FieldId = keyof typeof definitions;
function paths(field: FieldId) {
  const definition = definitions[field];
  return field === "campaign.reference"
    ? [{ source_format: "arrival_context", catalog_path: "arrival.attribution.campaign_reference" }]
    : FINGERPRINT_360_CATALOG.filter(f => f.group === definition.group && f.field === definition.field)
        .map(f => ({ source_format: f.apiFormat, catalog_path: f.schemaPath }));
}

/** Capacidade implementada de projeção; não é disponibilidade em uma observação. */
export const ANALYTICS_INVESTIGATOR_CATALOG = {
  version: ANALYTICS_INVESTIGATOR_CATALOG_VERSION,
  default_disposition: "unsupported",
  default_reason: "projection_not_implemented",
  fields: (Object.keys(definitions) as FieldId[]).map(field_id => ({
    field_id, label_key: field_id, disposition: definitions[field_id].disposition,
    value_kind: definitions[field_id].value_kind, paths: paths(field_id),
  })),
} as const;
export function investigatorFieldDisposition(field: string): "filterable" | "evidence_only" | "unsupported" {
  return Object.hasOwn(definitions, field) ? definitions[field as FieldId].disposition : "unsupported";
}

const unavailable = z.union([
  z.strictObject({ availability: z.literal("null"), value: z.null() }),
  z.strictObject({ availability: z.enum(["absent", "empty_object", "empty_array", "provider_error", "invalid"]) }),
]);
// Disponível na origem, mas não projetável: conserva availability sem vazar
// referência restrita, inferir key_version ou reclassificar como absent/invalid.
const withheld = z.strictObject({
  availability: z.literal("available"), projection: z.literal("withheld"),
  reason: z.enum(["unknown_label", "restricted_value", "reference_version_unavailable"]),
});
function observedValue<T extends z.ZodType>(value: T) {
  return z.union([z.strictObject({ availability: z.literal("available"), value }), unavailable, withheld]);
}
const observationBase = {
  kind: z.literal("observation"), item_id: uuid, association_id: uuid, arrival_id: uuid,
  snapshot_id: uuid, context_revision_id: uuid.nullable(), source_record_id: uuid, extraction_run_id: uuid,
  catalog_version: z.literal(ANALYTICS_INVESTIGATOR_CATALOG_VERSION),
  source_format: z.enum(["v3", "v4", "arrival_context"]), catalog_path: z.string().min(1).max(160),
  ordinal: z.number().int().nonnegative().max(2_147_483_647), applicability: z.literal("unknown"),
};
export const analyticsEpisodeObservationSchema = z.discriminatedUnion("field_id", [
  z.strictObject({ ...observationBase, field_id: z.literal("device.device"), data: observedValue(z.enum(["iphone", "ipad", "android", "desktop"])) }),
  z.strictObject({ ...observationBase, field_id: z.literal("signal.bot"), data: observedValue(z.enum(["notdetected", "not_detected", "good", "bad"])) }),
  z.strictObject({ ...observationBase, field_id: z.literal("signal.vpn"), data: observedValue(z.boolean()) }),
  z.strictObject({ ...observationBase, field_id: z.literal("identity.confidence.score"), data: observedValue(z.number().min(0).max(1)) }),
  z.strictObject({ ...observationBase, field_id: z.literal("device.os"), data: observedValue(z.enum(["ios", "android", "windows", "mac os x", "macos", "linux", "chrome os"])) }),
  z.strictObject({ ...observationBase, field_id: z.literal("campaign.reference"),
    snapshot_id: uuid.nullable(), source_record_id: uuid.nullable(), extraction_run_id: uuid.nullable(), context_revision_id: uuid,
    data: z.union([
    z.strictObject({ availability: z.literal("available"), reference: digest, key_version: z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/),
      namespace: z.strictObject({ organization_id: uuid, connection_id: uuid, domain: z.literal("arrival_campaign") }),
      provenance: z.literal("client_declared") }), unavailable, withheld,
  ]) }),
]).superRefine((o, ctx) => {
  if (!paths(o.field_id).some(p => p.source_format === o.source_format && p.catalog_path === o.catalog_path)) ctx.addIssue({ code: "custom", message: "catalog_path_mismatch" });
  if (o.field_id === "campaign.reference" && o.context_revision_id === null) ctx.addIssue({ code: "custom", message: "attribution_context_missing" });
});

const completeLineage = { event_id: uuid, snapshot_id: uuid, source_record_id: uuid, extraction_run_id: uuid };
const partialLineage = z.strictObject({
  state: z.literal("partial"), event_id: uuid.nullable(), snapshot_id: uuid.nullable(), source_record_id: uuid.nullable(), extraction_run_id: uuid.nullable(),
}).refine(l => {
  const present = [l.event_id, l.snapshot_id, l.source_record_id, l.extraction_run_id].filter(v => v !== null).length;
  return present > 0 && present < 4;
}, "partial_lineage_invalid");
const contextSchema = z.discriminatedUnion("state", [
  z.strictObject({ state: z.literal("missing") }),
  z.strictObject({ state: z.literal("present"), context_revision_id: uuid,
    page_status: z.enum(["unknown_site", "unknown_page", "ambiguous_page", "resolved"]), page: analyticsPageSchema.nullable(),
  }).refine(c => (c.page_status === "resolved") === (c.page !== null), "context_page_invalid"),
]);
export const analyticsEpisodeAssociationSchema = z.strictObject({
  kind: z.literal("association"), item_id: uuid, arrival_id: uuid, occurred_at: analyticsTimestampSchema.nullable(),
  context: contextSchema,
  lineage: z.discriminatedUnion("state", [
    z.strictObject({ state: z.literal("complete"), ...completeLineage }),
    partialLineage,
    z.strictObject({ state: z.literal("unlinked") }),
  ]),
});
export const analyticsEpisodeFactsItemSchema = z.union([analyticsEpisodeAssociationSchema, analyticsEpisodeObservationSchema]);
export const analyticsEpisodeFactsRequestSchema = z.strictObject({
  run_id: uuid, episode_id: uuid, limit: z.number().int().min(1).max(ANALYTICS_LIMITS.evidence_page), cursor,
});
export const analyticsEpisodeFactsResponseSchema = z.strictObject({
  contract_version: z.literal("agrelli.journey.episode-facts.v1"), run_id: uuid, episode_id: uuid,
  fact_set_id: uuid, fact_digest: digest, result_digest: digest,
  catalog_version: z.literal(ANALYTICS_INVESTIGATOR_CATALOG_VERSION),
  items: z.array(analyticsEpisodeFactsItemSchema).max(ANALYTICS_LIMITS.evidence_page), matched_total: count,
  next_cursor: cursor, cursor_expires_at: analyticsTimestampSchema.nullable(),
}).superRefine((p, ctx) => {
  if (p.items.length > p.matched_total || new Set(p.items.map(i => i.item_id)).size !== p.items.length ||
      (p.next_cursor === null) !== (p.cursor_expires_at === null)) ctx.addIssue({ code: "custom", message: "episode_facts_page_invalid" });
  const items = new Map(p.items.map(i => [i.item_id, i]));
  for (const [index, item] of p.items.entries()) {
    if (item.kind !== "observation") continue;
    const association = items.get(item.association_id);
    if (item.association_id === item.item_id || (association && association.kind !== "association")) {
      ctx.addIssue({ code: "custom", message: "observation_association_invalid", path: ["items", index, "association_id"] });
      continue;
    }
    // A associação pode estar em outra página; T06 verifica vínculo no factset.
    if (!association) continue;
    const lineage = association.lineage;
    const contextId = association.context.state === "missing" ? null : association.context.context_revision_id;
    const origin = lineage.state === "unlinked" ? { snapshot_id: null, source_record_id: null, extraction_run_id: null } : lineage;
    if (association.arrival_id !== item.arrival_id || contextId !== item.context_revision_id ||
        origin.snapshot_id !== item.snapshot_id || origin.source_record_id !== item.source_record_id || origin.extraction_run_id !== item.extraction_run_id) {
      ctx.addIssue({ code: "custom", message: "observation_association_mismatch", path: ["items", index] });
    }
  }
});
export type AnalyticsEpisodeFactsRequest = z.infer<typeof analyticsEpisodeFactsRequestSchema>;
export type AnalyticsEpisodeFactsResponse = z.infer<typeof analyticsEpisodeFactsResponseSchema>;
export type AnalyticsEpisodeFactsItem = z.infer<typeof analyticsEpisodeFactsItemSchema>;
