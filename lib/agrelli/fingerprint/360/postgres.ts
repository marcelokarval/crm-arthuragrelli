import { validateFingerprint360Scope, type Fingerprint360Repository, type Fingerprint360Scope,
  type Fingerprint360Receipt, type Fingerprint360Publication, type Fingerprint360FailureCode } from "./ingest";
import type { EncryptedFingerprintArtifact } from "./artifact";
import type { ObservationGroup } from "./types";

type QueryClient = { query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> };
/** Publica as duas MVs e o watermark no mesmo snapshot; transação exclusiva do worker. */
export async function refreshFingerprint360Projections(client: QueryClient): Promise<void> {
  await client.query("begin isolation level repeatable read");
  try {
    await client.query("set local role agrelli_worker");
    await client.query("select public.agrelli_fingerprint_refresh_360_v1()");
    await client.query("commit");
  } catch {
    await client.query("rollback").catch(() => undefined);
    throw new Error("fp360_refresh_failed");
  }
}
const groups: Record<ObservationGroup, string> = {
  event: "event", identity: "identity", device: "device", network: "network", geo: "geo",
  signals: "signal", velocity: "velocity", providerSeen: "provider_seen", contextClaims: "context_claim", identifierClaims: "identifier_claim",
};
/** No raw pointers, arbitrary labels or ciphertext enter the projection payload. */
export function fingerprint360SqlPublication(publication: Fingerprint360Publication) {
  const extraction = publication.extraction;
  const projection = Object.fromEntries((Object.keys(groups) as ObservationGroup[]).map(group => [groups[group],
    Object.values(extraction[group]).flat().map(item => ({ field: item.field, source_path: item.sourcePath, schema_path: item.schemaPath,
      availability: item.availability, ...(item.value !== undefined ? { value: item.value } : {}),
      ...(item.reference ? { reference: item.reference } : {}), ...(item.unit ? { unit: item.unit } : {}),
      ...(item.scope ? { scope: item.scope } : {}), ...(item.windowSeconds ? { window_seconds: item.windowSeconds } : {}),
      applicability: item.applicability, ...(item.trust ? { trust: item.trust } : {}),
    })),
  ]));
  return { contract_version: "fingerprint.ingest.360.v1", receipt_id: publication.receipt.receiptId,
    delivery_reference: publication.receipt.deliveryReference,
    event: { event_reference: publication.eventReference, visitor_reference: publication.visitorReference, occurred_at: publication.occurredAt },
    extraction: { adapter_version: publication.adapterVersion, schema_version: extraction.contractVersion,
      coverage: extraction.coverage.entries.map(entry => ({ path: entry.rawPointerReference ?? entry.sourcePath,
        disposition: entry.disposition === "restricted" ? "restricted_only" : entry.disposition })), projection },
    arrivals: publication.arrivals.map(arrival => ({ occurrence_reference: arrival.occurrenceReference,
      occurred_at: arrival.occurredAt, clock_quality: "browser_observation", basis: "explicit_occurrence",
      ...(arrival.pagePath !== undefined ? { page_path: arrival.pagePath } : {}),
      ...(arrival.attribution ? { attribution: {
        ...(arrival.attribution.source !== undefined ? { source: arrival.attribution.source } : {}),
        ...(arrival.attribution.medium !== undefined ? { medium: arrival.attribution.medium } : {}),
        ...(arrival.attribution.campaignReference !== undefined ? { campaign_reference: arrival.attribution.campaignReference } : {}),
      } } : {}),
    })),
  };
}
function artifactPayload(envelope: EncryptedFingerprintArtifact) {
  return { ciphertext: envelope.ciphertextBase64, iv: envelope.ivBase64, auth_tag: envelope.authTagBase64,
    key_version: envelope.keyVersion, body_sha256: envelope.bodySha256, byte_length: envelope.byteLength,
    body_fidelity: envelope.fidelity, api_format: envelope.apiFormat };
}
/** Each worker RPC owns a transaction; capture commit precedes JSON parsing in ingress. */
export class PostgresFingerprint360Repository implements Fingerprint360Repository {
  constructor(private readonly client: QueryClient, private readonly identifierKeyVersion: string) {}
  private async rpc(name: string, scope: Fingerprint360Scope, payload: unknown,
    kind: "jsonb" | "uuid" = "jsonb", errorCode?: string): Promise<Record<string, unknown>> {
    validateFingerprint360Scope(scope);
    await this.client.query("begin");
    try {
      await this.client.query("set local role agrelli_worker");
      const result = await this.client.query(`select public.${name}($1::uuid,$2::uuid,$3::${kind}${errorCode ? ",$4::text" : ""}) as result`,
        [scope.organizationId, scope.connectionId, kind === "jsonb" ? JSON.stringify(payload) : payload,
          ...(errorCode ? [errorCode] : [])]);
      const value = result.rows[0]?.result;
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("fp360_invalid_receipt");
      await this.client.query("commit");
      return value as Record<string, unknown>;
    } catch {
      await this.client.query("rollback").catch(() => undefined);
      throw new Error("fp360_rpc_failed");
    }
  }
  async receive(scope: Fingerprint360Scope, envelope: EncryptedFingerprintArtifact, deliveryReference: string): Promise<Fingerprint360Receipt> {
    const result = await this.rpc("agrelli_fingerprint_capture_360_v1", scope,
      { artifact: artifactPayload(envelope), delivery_reference: deliveryReference, identifier_key_version: this.identifierKeyVersion });
    return this.receipt(result, deliveryReference);
  }
  private receipt(result: Record<string, unknown>, deliveryReference: string): Fingerprint360Receipt {
    if (typeof result.receipt_id !== "string" || typeof result.artifact_id !== "string") throw new Error("fp360_invalid_receipt");
    return { receiptId: result.receipt_id, artifactId: result.artifact_id, deliveryReference };
  }
  async load(scope: Fingerprint360Scope, artifactId: string): Promise<EncryptedFingerprintArtifact> {
    const result = await this.rpc("agrelli_fingerprint_artifact_360_v1", scope, artifactId, "uuid");
    if (result.identifier_key_version !== this.identifierKeyVersion) throw new Error("fp360_identifier_key_version_mismatch");
    const artifact = result.artifact as Record<string, unknown>;
    if (!artifact || typeof artifact !== "object") throw new Error("fp360_invalid_artifact");
    return { ciphertextBase64: artifact.ciphertext as string, ivBase64: artifact.iv as string, authTagBase64: artifact.auth_tag as string,
      keyVersion: artifact.key_version as string, bodySha256: artifact.body_sha256 as string, byteLength: artifact.byte_length as number,
      fidelity: artifact.body_fidelity as EncryptedFingerprintArtifact["fidelity"], apiFormat: artifact.api_format as EncryptedFingerprintArtifact["apiFormat"],
      metadata: { organizationId: scope.organizationId, connectionId: scope.connectionId },
      ...(artifact.body_fidelity === "wire_bytes" ? { wireSha256: artifact.body_sha256 as string } : {}) };
  }
  async replay(scope: Fingerprint360Scope, artifactId: string): Promise<Fingerprint360Receipt> {
    const result = await this.rpc("agrelli_fingerprint_replay_360_v1", scope, artifactId, "uuid");
    if (typeof result.delivery_reference !== "string") throw new Error("fp360_invalid_receipt");
    return this.receipt(result, result.delivery_reference);
  }
  async publish(scope: Fingerprint360Scope, publication: Fingerprint360Publication): Promise<void> {
    const payload = { ...fingerprint360SqlPublication(publication), identifier_key_version: this.identifierKeyVersion };
    if (!publication.arrivals.some(arrival => arrival.pageSource)) {
      await this.rpc("agrelli_fingerprint_ingest_360_v1", scope, payload);
      return;
    }
    await this.client.query("begin");
    try {
      await this.client.query("set local role agrelli_worker");
      await this.client.query("select agrelli_journey.publish_source_v1($1::uuid,$2::uuid,$3::jsonb,$4::jsonb)", [
        scope.organizationId, scope.connectionId, JSON.stringify(payload),
        JSON.stringify(publication.arrivals.filter(a => a.pageSource).map(a => ({
          occurrence_reference: a.occurrenceReference,
          binding_id: a.pageSource!.bindingId ?? null,
          route_reference: a.pageSource!.routeReference,
          identifier_key_version: a.pageSource!.identifierKeyVersion,
        }))),
      ]);
      await this.client.query("commit");
    } catch {
      await this.client.query("rollback").catch(() => undefined);
      throw new Error("fp360_source_publication_failed");
    }
  }
  async fail(scope: Fingerprint360Scope, receipt: Fingerprint360Receipt, _adapterVersion: string, code: Fingerprint360FailureCode): Promise<void> {
    const mapped: Record<Fingerprint360FailureCode, string> = {
      invalid_json: "parse_failed", unsupported_shape: "unsupported_format",
      extraction_failed: "extraction_failed", publication_failed: "projection_failed",
    };
    await this.rpc("agrelli_fingerprint_reject_360_v1", scope, receipt.receiptId, "uuid", mapped[code]);
  }
}
