import { z } from "zod";

const boundedId = (max: number) => z.string().trim().min(1).max(max);

export const clockQualitySchema = z.enum([
  "provider_first_seen",
  "provider_event",
  "source_fallback",
  "indeterminate",
]);

export const fingerprintObservationSchema = z.discriminatedUnion("observation_kind", [
  z
    .object({
      observation_kind: z.literal("provider_event"),
      provider_environment: boundedId(128),
      request_id: boundedId(256),
      cached_request_id: z.null().optional(),
      occurrence_id: boundedId(256),
      visitor_id: boundedId(512),
      observed_at: z.iso.datetime(),
      first_seen_subscription: z.iso.datetime().nullable(),
      first_seen_global: z.iso.datetime().nullable(),
      visitor_found: z.boolean().nullable(),
      replayed: z.boolean().nullable(),
      confidence: z.number().min(0).max(1).nullable(),
    })
    .strict(),
  z
    .object({
      observation_kind: z.literal("cache_observation"),
      provider_environment: boundedId(128),
      request_id: z.null(),
      cached_request_id: boundedId(256).nullable(),
      occurrence_id: boundedId(256),
      visitor_id: boundedId(512),
      observed_at: z.iso.datetime(),
    })
    .strict(),
]);

export const journeyEventTypeSchema = z.enum([
  "page_requested",
  "page_visible",
  "fingerprint_identified",
  "fingerprint_cache_observed",
  "vsl_started",
  "vsl_progressed",
  "vsl_hook_reached",
  "cta_clicked",
  "form_opened",
  "form_intent",
]);

const journeyObservationBase = {
  contract_version: z.literal("phase1.v1"),
  occurrence_id: boundedId(256),
  occurred_at: z.iso.datetime(),
  page_path: z.string().startsWith("/").max(512).nullable(),
  consent_state: z.enum(["granted", "denied", "unknown", "not_required"]),
};

const emptyAttributesSchema = z.object({}).strict();
const videoAttributesBase = {
  video_id: boundedId(256),
  playback_id: boundedId(256).optional(),
};

/** Cada tipo aceita somente atributos minimizados conhecidos pelo contrato. */
export const journeyObservationSchema = z.discriminatedUnion("event_type", [
  z.object({ ...journeyObservationBase, event_type: z.literal("page_requested"), attributes: z.object({ request_kind: z.enum(["navigation", "prefetch", "unknown"]).optional() }).strict().default({}) }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("page_visible"), attributes: z.object({ visible_ms: z.number().int().nonnegative().optional() }).strict().default({}) }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("fingerprint_identified"), attributes: emptyAttributesSchema.default({}) }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("fingerprint_cache_observed"), attributes: emptyAttributesSchema.default({}) }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("vsl_started"), attributes: z.object({ ...videoAttributesBase, position_seconds: z.number().nonnegative().optional() }).strict() }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("vsl_progressed"), attributes: z.object({ ...videoAttributesBase, position_seconds: z.number().nonnegative(), progress_percent: z.number().min(0).max(100) }).strict() }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("vsl_hook_reached"), attributes: z.object({ ...videoAttributesBase, hook_id: boundedId(256), position_seconds: z.number().nonnegative() }).strict() }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("cta_clicked"), attributes: z.object({ cta_id: boundedId(256) }).strict() }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("form_opened"), attributes: z.object({ form_id: boundedId(256) }).strict() }).strict(),
  z.object({ ...journeyObservationBase, event_type: z.literal("form_intent"), attributes: z.object({ form_id: boundedId(256), interacted_field_count: z.number().int().nonnegative().optional() }).strict() }).strict(),
]);

/** Identidades de origem são namespaceadas; nenhum ID isolado é canônico. */
export const sourceRecordIdentitySchema = z
  .object({
    namespace: boundedId(128),
    object_type: boundedId(128),
    external_id: boundedId(512),
    revision: z.number().int().positive(),
  })
  .strict();

export const clockObservationSchema = z
  .object({
    source_object_id: boundedId(512),
    visitor_key_hmac: boundedId(512).nullable(),
    occurred_at: z.iso.datetime().nullable(),
    received_at: z.iso.datetime(),
    clock_quality: clockQualitySchema,
  })
  .strict();

export const syntheticIngestInputSchema = z
  .object({
    contract_version: z.literal("phase1.synthetic-ingest.v1"),
    synthetic_only: z.literal(true),
    import_mode: z.literal(true),
    source: sourceRecordIdentitySchema,
    received_at: z.iso.datetime(),
    observation: z.union([fingerprintObservationSchema, journeyObservationSchema]),
  })
  .strict();

export const syntheticIngestReceiptSchema = z
  .object({
    contract_version: z.literal("phase1.synthetic-receipt.v1"),
    synthetic_only: z.literal(true),
    import_mode: z.literal(true),
    source_record_key: boundedId(2048),
    event_identity_key: boundedId(4096),
    provider_event_key: boundedId(1024).nullable(),
    occurrence_id: boundedId(256),
    received_at: z.iso.datetime(),
    external_effects: z
      .object({
        outbox_enqueued: z.literal(false),
        provider_called: z.literal(false),
        public_endpoint_enabled: z.literal(false),
      })
      .strict(),
  })
  .strict();

export type ClockObservation = z.infer<typeof clockObservationSchema>;
export type FingerprintObservationInput = z.infer<typeof fingerprintObservationSchema>;
export type JourneyObservationInput = z.infer<typeof journeyObservationSchema>;
export type SourceRecordIdentity = z.infer<typeof sourceRecordIdentitySchema>;
export type SyntheticIngestInput = z.infer<typeof syntheticIngestInputSchema>;
export type SyntheticIngestReceipt = z.infer<typeof syntheticIngestReceiptSchema>;
