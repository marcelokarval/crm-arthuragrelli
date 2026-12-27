import { describe, expect, it } from "vitest";

import { fingerprintObservationSchema, journeyObservationSchema } from "./contracts";
import { ingestSyntheticObservation } from "./synthetic-ingest";

const providerEvent = {
  observation_kind: "provider_event" as const,
  provider_environment: "env-local",
  request_id: "request-current",
  occurrence_id: "occurrence-1",
  visitor_id: "visitor-1",
  observed_at: "2026-01-01T00:00:01.000Z",
  first_seen_subscription: "2026-01-01T00:00:00.000Z",
  first_seen_global: null,
  visitor_found: true,
  replayed: false,
  confidence: 0.99,
};

const envelope = (observation: unknown) => ({
  contract_version: "phase1.synthetic-ingest.v1",
  synthetic_only: true,
  import_mode: true,
  source: {
    namespace: "fixture",
    object_type: "fingerprint",
    external_id: "row-1",
    revision: 1,
  },
  received_at: "2026-01-02T00:00:00.000Z",
  observation,
});

describe("contratos de jornada da fase 1", () => {
  it("separa request atual de observação de cache", () => {
    expect(fingerprintObservationSchema.parse(providerEvent).request_id).toBe("request-current");

    const cached = {
      observation_kind: "cache_observation" as const,
      provider_environment: "env-local",
      request_id: null,
      cached_request_id: "request-anterior",
      occurrence_id: "occurrence-2",
      visitor_id: "visitor-1",
      observed_at: "2026-01-02T00:00:00.000Z",
    };
    expect(fingerprintObservationSchema.parse(cached).cached_request_id).toBe("request-anterior");
    expect(
      fingerprintObservationSchema.safeParse({ ...cached, request_id: "request-fabricado" }).success,
    ).toBe(false);
    expect(
      fingerprintObservationSchema.safeParse({ ...providerEvent, cached_request_id: "request-anterior" }).success,
    ).toBe(false);
  });

  it("aceita evento anônimo minimizado e recusa campos arbitrários", () => {
    const pageVisible = {
      contract_version: "phase1.v1",
      occurrence_id: "occurrence-page-1",
      event_type: "page_visible",
      occurred_at: "2026-01-01T00:00:00.000Z",
      page_path: "/oferta",
      consent_state: "unknown",
      attributes: { visible_ms: 1200 },
    };
    expect(journeyObservationSchema.parse(pageVisible)).toEqual(pageVisible);
    expect(
      journeyObservationSchema.safeParse({
        ...pageVisible,
        attributes: { visible_ms: 1200, email: "pessoa@example.test" },
      }).success,
    ).toBe(false);
    expect(
      journeyObservationSchema.safeParse({
        ...pageVisible,
        page_url: "https://example.test/?email=x",
      }).success,
    ).toBe(false);
  });

  it("recusa revisão de origem zero para manter paridade com o contrato SQL", () => {
    expect(
      ingestSyntheticObservation.bind(null, {
        ...envelope(providerEvent),
        source: { ...envelope(providerEvent).source, revision: 0 },
      }),
    ).toThrow();
  });

  it("materializa receipt local determinístico sem efeitos externos", () => {
    const first = ingestSyntheticObservation(envelope(providerEvent));
    const replay = ingestSyntheticObservation(envelope(providerEvent));

    expect(replay).toEqual(first);
    expect(first.provider_event_key).toBe("env-local:request-current");
    expect(first.external_effects).toEqual({
      outbox_enqueued: false,
      provider_called: false,
      public_endpoint_enabled: false,
    });
  });

  it("cache preserva ocorrência mas não declara evento provider", () => {
    const receipt = ingestSyntheticObservation(
      envelope({
        observation_kind: "cache_observation",
        provider_environment: "env-local",
        request_id: null,
        cached_request_id: "request-anterior",
        occurrence_id: "occurrence-cache",
        visitor_id: "visitor-1",
        observed_at: "2026-01-02T00:00:00.000Z",
      }),
    );
    expect(receipt.provider_event_key).toBeNull();
    expect(receipt.occurrence_id).toBe("occurrence-cache");
  });
});
