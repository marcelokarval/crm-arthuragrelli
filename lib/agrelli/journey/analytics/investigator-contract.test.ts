import { describe, expect, it } from "vitest";
import { analyticsPredicateSchema } from "./contract";
import { extractFingerprint360 } from "../../fingerprint/360/extract";
import {
  ANALYTICS_INVESTIGATOR_CATALOG_VERSION,
  analyticsEpisodeFactsItemSchema,
  analyticsEpisodeFactsRequestSchema,
  analyticsEpisodeFactsResponseSchema,
  investigatorFieldDisposition,
} from "./investigator-contract";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
function observation() {
  return {
    kind: "observation", item_id: id(1), association_id: id(2), arrival_id: id(3),
    snapshot_id: id(4), context_revision_id: id(5), source_record_id: id(6), extraction_run_id: id(7),
    catalog_version: ANALYTICS_INVESTIGATOR_CATALOG_VERSION, field_id: "signal.vpn",
    source_format: "v4", catalog_path: "vpn", ordinal: 0,
    applicability: "unknown", data: { availability: "available", value: false },
  };
}
function association() {
  return {
    kind: "association", item_id: id(2), arrival_id: id(3), occurred_at: "2026-10-01T00:00:00.000001Z",
    context: { state: "present", context_revision_id: id(5), page_status: "unknown_page", page: null },
    lineage: { state: "complete", snapshot_id: id(4), event_id: id(8), source_record_id: id(6), extraction_run_id: id(7) },
  };
}

describe("contrato paginado do Investigator", () => {
  it("mantém endpoint próprio sem filtros/autoridade arbitrários", () => {
    const request = { run_id: id(10), episode_id: id(11), limit: 100, cursor: null };
    expect(analyticsEpisodeFactsRequestSchema.safeParse(request).success).toBe(true);
    for (const extra of [{ limit: 101 }, { organization_id: id(12) }, { sql: "select" }, { field: "raw" }]) {
      expect(analyticsEpisodeFactsRequestSchema.safeParse({ ...request, ...extra }).success).toBe(false);
    }
  });

  it("catálogo distingue filtrável/evidência/unsupported sem ampliar filtros", () => {
    for (const field of ["device.device", "signal.bot", "signal.vpn", "identity.confidence.score", "campaign.reference"]) expect(investigatorFieldDisposition(field)).toBe("filterable");
    expect(investigatorFieldDisposition("device.os")).toBe("evidence_only");
    expect(analyticsPredicateSchema.safeParse({ field: "device.os", operator: "eq", value: "ios" }).success).toBe(false);
    expect(investigatorFieldDisposition("network.ip_address")).toBe("unsupported");
    expect(investigatorFieldDisposition("unknown")).toBe("unsupported");
  });

  it("preserva false, zero, null, ausência, erro e aplicabilidade independente", () => {
    const base = observation();
    expect(analyticsEpisodeFactsItemSchema.safeParse(base).success).toBe(true);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...base, field_id: "identity.confidence.score", catalog_path: "identification.confidence.score", data: { availability: "available", value: 0 } }).success).toBe(true);
    for (const data of [{ availability: "null", value: null }, { availability: "absent" }, { availability: "provider_error" }]) expect(analyticsEpisodeFactsItemSchema.safeParse({ ...base, data }).success).toBe(true);
    for (const data of [{ availability: "null" }, { availability: "absent", value: false }, { availability: "provider_error", error: "private" }, { availability: "available", value: "false" }]) expect(analyticsEpisodeFactsItemSchema.safeParse({ ...base, data }).success).toBe(false);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...base, applicability: "applicable" }).success).toBe(false);
  });

  it("valida valor/path por definição e rejeita raw/PII/pointers", () => {
    const base = observation();
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...base, field_id: "device.os", catalog_path: "browser_details.os", data: { availability: "available", value: "ios" } }).success).toBe(true);
    for (const extra of [
      { catalog_path: "identification.confidence.score" }, { ordinal: -1 },
      { field_id: "device.os", catalog_path: "browser_details.os", data: { availability: "available", value: "private name" } },
      { field_id: "device.os", catalog_path: "browser_details.os", data: { availability: "available", value: "x".repeat(10000) } },
      { raw: {} }, { raw_pointer: "private" }, { error: "private" }, { source_record_id: null },
    ]) expect(analyticsEpisodeFactsItemSchema.safeParse({ ...base, ...extra }).success).toBe(false);
  });

  it("available restrito na origem permanece available com projeção withheld", () => {
    const extraction = extractFingerprint360({ event_id: "synthetic", browser_details: { os: "synthetic_unlisted_os", device: "synthetic_unlisted_device" }, bot: "synthetic_unlisted_bot" }, { reference: () => "a".repeat(64) });
    const source = extraction.device.os![0]!;
    expect(source.availability).toBe("available");
    expect(source.value).toBeUndefined();
    expect(source.reference).toBe("a".repeat(64));
    expect(extraction.coverage.entries.find(e => e.schemaPath === "browser_details.os")?.disposition).toBe("restricted");
    for (const [field_id, catalog_path] of [["device.os", "browser_details.os"], ["device.device", "browser_details.device"], ["signal.bot", "bot"]]) {
      const item = { ...observation(), field_id, catalog_path, data: { availability: source.availability, projection: "withheld", reason: "unknown_label" } };
      expect(analyticsEpisodeFactsItemSchema.safeParse(item).success).toBe(true);
      expect(analyticsEpisodeFactsItemSchema.safeParse({ ...item, data: { ...item.data, reference: source.reference } }).success).toBe(false);
      expect(analyticsEpisodeFactsItemSchema.safeParse({ ...item, data: { ...item.data, value: "synthetic_unlisted" } }).success).toBe(false);
    }
  });

  it("campanha é referência declarada com versão, nunca nome livre", () => {
    const item = { ...observation(), field_id: "campaign.reference", source_format: "arrival_context", catalog_path: "arrival.attribution.campaign_reference", data: { availability: "available", reference: "a".repeat(64), key_version: "hmac.v1", namespace: { organization_id: id(11), connection_id: id(12), domain: "arrival_campaign" }, provenance: "client_declared" } };
    expect(analyticsEpisodeFactsItemSchema.safeParse(item).success).toBe(true);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...item, data: { ...item.data, reference: "campaign name" } }).success).toBe(false);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...item, data: { ...item.data, provenance: "provider_verified" } }).success).toBe(false);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...item, data: { availability: "available", reference: "a".repeat(64), provenance: "client_declared" } }).success).toBe(false);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...item, data: { ...item.data, namespace: undefined } }).success).toBe(false);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...item, data: { ...item.data, namespace: { ...item.data.namespace, domain: "visitor" } } }).success).toBe(false);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...item, data: { availability: "available", projection: "withheld", reason: "reference_version_unavailable" } }).success).toBe(true);
    const contextOnly = { ...item, snapshot_id: null, source_record_id: null, extraction_run_id: null };
    expect(analyticsEpisodeFactsItemSchema.safeParse(contextOnly).success).toBe(true);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...contextOnly, context_revision_id: null }).success).toBe(false);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...observation(), extraction_run_id: null }).success).toBe(false);
    const page = { contract_version: "agrelli.journey.episode-facts.v1", run_id: id(10), episode_id: id(11), fact_set_id: id(12), fact_digest: "a".repeat(64), result_digest: "b".repeat(64), catalog_version: ANALYTICS_INVESTIGATOR_CATALOG_VERSION, items: [{ ...association(), lineage: { state: "unlinked" } }, contextOnly], matched_total: 2, next_cursor: null, cursor_expires_at: null };
    expect(analyticsEpisodeFactsResponseSchema.safeParse(page).success).toBe(true);
    expect(analyticsEpisodeFactsResponseSchema.safeParse({ ...page, items: [association(), contextOnly] }).success).toBe(false);
  });

  it("associação preserva linhagem ausente sem fabricar IDs", () => {
    expect(analyticsEpisodeFactsItemSchema.safeParse(association()).success).toBe(true);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...association(), context: { state: "missing" }, lineage: { state: "unlinked" } }).success).toBe(true);
    const partial = { state: "partial", event_id: null, snapshot_id: id(4), source_record_id: null, extraction_run_id: null };
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...association(), lineage: partial }).success).toBe(true);
    expect(analyticsEpisodeFactsItemSchema.safeParse({ ...association(), lineage: { ...partial, snapshot_id: null } }).success).toBe(false);
  });

  it("envelope mantém run/factset/digests e coerência local entre associação e observação", () => {
    const result = { contract_version: "agrelli.journey.episode-facts.v1", run_id: id(10), episode_id: id(11), fact_set_id: id(12), fact_digest: "a".repeat(64), result_digest: "b".repeat(64), catalog_version: ANALYTICS_INVESTIGATOR_CATALOG_VERSION, items: [association(), observation()], matched_total: 2, next_cursor: null, cursor_expires_at: null };
    expect(analyticsEpisodeFactsResponseSchema.safeParse(result).success).toBe(true);
    expect(analyticsEpisodeFactsResponseSchema.safeParse({ ...result, items: [observation()] }).success).toBe(true);
    expect(analyticsEpisodeFactsResponseSchema.safeParse({ ...result, items: [{ ...observation(), association_id: observation().item_id }] }).success).toBe(false);
    expect(analyticsEpisodeFactsResponseSchema.safeParse({ ...result, items: [observation(), { ...observation(), item_id: id(2), association_id: id(90) }] }).success).toBe(false);
    expect(analyticsEpisodeFactsResponseSchema.safeParse({ ...result, items: [association(), { ...observation(), snapshot_id: id(90) }] }).success).toBe(false);
    expect(analyticsEpisodeFactsResponseSchema.safeParse({ ...result, items: [observation(), observation()] }).success).toBe(false);
    expect(analyticsEpisodeFactsResponseSchema.safeParse({ ...result, next_cursor: "opaque" }).success).toBe(false);
  });
});
