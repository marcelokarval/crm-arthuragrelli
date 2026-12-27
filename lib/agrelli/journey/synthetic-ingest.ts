import {
  syntheticIngestInputSchema,
  syntheticIngestReceiptSchema,
  type FingerprintObservationInput,
  type SourceRecordIdentity,
  type SyntheticIngestInput,
  type SyntheticIngestReceipt,
} from "./contracts";

function encode(parts: readonly string[]): string {
  return parts.map((part) => encodeURIComponent(part)).join(":");
}

export function sourceRecordKey(source: SourceRecordIdentity): string {
  return encode([source.namespace, source.object_type, source.external_id, String(source.revision)]);
}

/** Cache nunca fabrica identidade de evento do provider. */
export function providerEventKey(observation: FingerprintObservationInput): string | null {
  if (observation.observation_kind === "cache_observation") return null;
  return encode([observation.provider_environment, observation.request_id]);
}

/**
 * Adaptador estritamente local: valida fixture sintética e materializa somente
 * um receipt determinístico. Não possui cliente HTTP/DB/outbox nem feature flag.
 */
export function ingestSyntheticObservation(rawInput: unknown): SyntheticIngestReceipt {
  const input: SyntheticIngestInput = syntheticIngestInputSchema.parse(rawInput);
  const recordKey = sourceRecordKey(input.source);
  const observation = input.observation;
  const providerKey = "observation_kind" in observation ? providerEventKey(observation) : null;
  const eventDiscriminator =
    "event_type" in observation ? observation.event_type : observation.observation_kind;

  return syntheticIngestReceiptSchema.parse({
    contract_version: "phase1.synthetic-receipt.v1",
    synthetic_only: true,
    import_mode: true,
    source_record_key: recordKey,
    event_identity_key: encode([
      recordKey,
      observation.occurrence_id,
      eventDiscriminator,
      String(input.source.revision),
    ]),
    provider_event_key: providerKey,
    occurrence_id: observation.occurrence_id,
    received_at: input.received_at,
    external_effects: {
      outbox_enqueued: false,
      provider_called: false,
      public_endpoint_enabled: false,
    },
  });
}
