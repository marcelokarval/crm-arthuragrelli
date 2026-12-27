import { createHash, createHmac } from "node:crypto";
import {
  decryptFingerprintArtifact, encryptFingerprintArtifact,
  type EncryptedFingerprintArtifact, type FingerprintArtifactApiFormat,
  type FingerprintArtifactFidelity,
} from "./artifact";
import { extractFingerprint360, resolveFingerprint360Event } from "./extract";
import type { ExtractedFingerprint360 } from "./types";

export interface Fingerprint360Scope { organizationId: string; connectionId: string }
export interface Fingerprint360Keys {
  encryptionKey: Uint8Array;
  encryptionKeyVersion: string;
  identifierKey: Uint8Array;
  identifierKeyVersion: string;
}
export interface Fingerprint360Receipt {
  artifactId: string;
  receiptId: string;
  sourceRecordId?: string;
  deliveryReference: string;
}
export const FINGERPRINT_360_ARRIVAL_PAGES = ["/", "/aplicacao-vsl-v2", "/aplicacao-vsl-v3", "/aplicacao-form-v2", "/inscrever-wh-td-v1", "/checkout-wh"] as const;
export const FINGERPRINT_360_ARRIVAL_SOURCES = ["meta", "facebook", "instagram", "google", "youtube", "direct", "organic", "referral", "unknown"] as const;
export const FINGERPRINT_360_ARRIVAL_MEDIA = ["paid", "paid_social", "cpc", "organic", "social", "email", "referral", "none", "unknown"] as const;
/** Trusted caller supplies occurrence evidence separately; requestId is never an arrival. */
export interface Fingerprint360Arrival {
  occurrenceId: string;
  occurredAt: string;
  evidenceKind: "cp_explicit_arrival";
  pagePath?: typeof FINGERPRINT_360_ARRIVAL_PAGES[number];
  /** Server-configured binding only; route is minimized to a scoped HMAC before persistence. */
  pageSource?: { bindingId?: string; route: string };
  attribution?: {
    source?: typeof FINGERPRINT_360_ARRIVAL_SOURCES[number];
    medium?: typeof FINGERPRINT_360_ARRIVAL_MEDIA[number];
    campaignId?: string;
  };
}
export interface Fingerprint360Publication {
  receipt: Fingerprint360Receipt;
  extraction: ExtractedFingerprint360;
  adapterVersion: string;
  outputDigest: string;
  eventReference: string;
  visitorReference: string | null;
  occurredAt: string | null;
  arrivals: { occurrenceReference: string; occurredAt: string; evidenceKind: string;
    pagePath?: Fingerprint360Arrival["pagePath"];
    pageSource?: { bindingId?: string; routeReference: string; identifierKeyVersion: string };
    attribution?: { source?: string; medium?: string; campaignReference?: string };
  }[];
}
/** All mutations must commit individually. The receipt must survive publish rollback. */
export interface Fingerprint360Repository {
  receive(scope: Fingerprint360Scope, envelope: EncryptedFingerprintArtifact, deliveryReference: string): Promise<Fingerprint360Receipt>;
  load(scope: Fingerprint360Scope, artifactId: string): Promise<EncryptedFingerprintArtifact>;
  replay(scope: Fingerprint360Scope, artifactId: string): Promise<Fingerprint360Receipt>;
  publish(scope: Fingerprint360Scope, publication: Fingerprint360Publication): Promise<void>;
  fail(scope: Fingerprint360Scope, receipt: Fingerprint360Receipt, adapterVersion: string, code: Fingerprint360FailureCode): Promise<void>;
}
export type Fingerprint360FailureCode = "invalid_json" | "unsupported_shape" | "extraction_failed" | "publication_failed";
export interface Fingerprint360IngestResult {
  status: "processed" | "received_pending_retry";
  receipt: Fingerprint360Receipt;
  adapterVersion: string;
  failureCode?: Fingerprint360FailureCode;
  failureRecorded?: boolean;
  coverage?: { observed: number; projected: number; restricted: number; pending: number };
}
export interface Fingerprint360IngressInput extends Fingerprint360Scope, Fingerprint360Keys {
  body: Uint8Array;
  apiFormat: FingerprintArtifactApiFormat;
  fidelity?: FingerprintArtifactFidelity;
  deliveryId: string;
  adapterVersion: string;
  arrivals?: readonly Fingerprint360Arrival[];
}
export interface Fingerprint360ReplayInput extends Fingerprint360Scope, Fingerprint360Keys {
  artifactId: string;
  adapterVersion: string;
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const version = /^[a-zA-Z0-9._-]{1,128}$/;
export function validateFingerprint360Scope(scope: Fingerprint360Scope): void {
  if (!uuid.test(scope.organizationId) || !uuid.test(scope.connectionId)) throw new Error("fp360_invalid_scope");
}
function validateKeys(keys: Fingerprint360Keys): void {
  if (keys.encryptionKey.byteLength !== 32 || keys.identifierKey.byteLength !== 32
      || Buffer.from(keys.encryptionKey).equals(Buffer.from(keys.identifierKey))
      || !version.test(keys.encryptionKeyVersion) || !version.test(keys.identifierKeyVersion)) {
    throw new Error("fp360_invalid_keys");
  }
}
export function fingerprint360Reference(scope: Fingerprint360Scope, keys: Fingerprint360Keys, kind: string, value: string): string {
  return createHmac("sha256", keys.identifierKey).update(JSON.stringify([
    "agrelli.fingerprint.360.reference.v1", scope.organizationId, scope.connectionId,
    keys.identifierKeyVersion, kind, value,
  ])).digest("hex");
}
async function derive(
  repository: Fingerprint360Repository, input: Fingerprint360Scope & Fingerprint360Keys & { adapterVersion: string },
  receipt: Fingerprint360Receipt, body: Uint8Array, apiFormat: FingerprintArtifactApiFormat,
  arrivals: readonly Fingerprint360Arrival[], extractor: typeof extractFingerprint360,
): Promise<Fingerprint360IngestResult> {
  let code: Fingerprint360FailureCode = "invalid_json";
  try {
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
    code = "extraction_failed";
    const extraction = extractor(parsed, { reference: (kind, value) => fingerprint360Reference(input, input, kind, value) });
    code = "unsupported_shape";
    if (extraction.apiFormat !== apiFormat) {
      throw new Error("unsupported");
    }
    const event = resolveFingerprint360Event(extraction);
    const outputDigest = createHash("sha256").update(JSON.stringify(extraction)).digest("hex");
    code = "publication_failed";
    await repository.publish(input, {
      receipt, extraction, adapterVersion: input.adapterVersion, outputDigest,
      ...event,
      arrivals: arrivals.map(arrival => ({ occurrenceReference: fingerprint360Reference(input, input, "arrival", arrival.occurrenceId),
        occurredAt: arrival.occurredAt, evidenceKind: arrival.evidenceKind,
        ...(arrival.pagePath !== undefined ? { pagePath: arrival.pagePath } : {}),
        ...(arrival.pageSource ? { pageSource: {
          ...(arrival.pageSource.bindingId ? { bindingId: arrival.pageSource.bindingId } : {}),
          routeReference: fingerprint360Reference(input, input, "arrival_route", arrival.pageSource.route),
          identifierKeyVersion: input.identifierKeyVersion,
        } } : {}),
        ...(arrival.attribution ? { attribution: {
          ...(arrival.attribution.source !== undefined ? { source: arrival.attribution.source } : {}),
          ...(arrival.attribution.medium !== undefined ? { medium: arrival.attribution.medium } : {}),
          ...(arrival.attribution.campaignId !== undefined ? { campaignReference: fingerprint360Reference(input, input, "arrival_campaign", arrival.attribution.campaignId) } : {}),
        } } : {}),
      })),
    });
    return { status: "processed", receipt, adapterVersion: input.adapterVersion, coverage: {
      observed: extraction.coverage.observedPaths, projected: extraction.coverage.projectedPaths,
      restricted: extraction.coverage.restrictedPaths, pending: extraction.coverage.pendingPaths,
    } };
  } catch {
    let failureRecorded = false;
    try { await repository.fail(input, receipt, input.adapterVersion, code); failureRecorded = true; } catch { /* Durable receipt remains retry anchor. */ }
    return { status: "received_pending_retry", receipt, adapterVersion: input.adapterVersion, failureCode: code, failureRecorded };
  }
}
export async function ingestFingerprint360(repository: Fingerprint360Repository, input: Fingerprint360IngressInput,
  extractor: typeof extractFingerprint360 = extractFingerprint360): Promise<Fingerprint360IngestResult> {
  validateFingerprint360Scope(input); validateKeys(input);
  if (!version.test(input.adapterVersion) || !input.deliveryId || input.deliveryId.length > 512) throw new Error("fp360_invalid_input");
  const arrivals = input.arrivals ?? [];
  if (arrivals.length > 100 || arrivals.some(arrival => !arrival.occurrenceId || arrival.occurrenceId.length > 512
    || arrival.evidenceKind !== "cp_explicit_arrival" || !Number.isFinite(Date.parse(arrival.occurredAt))
    || (arrival.pagePath !== undefined && !(FINGERPRINT_360_ARRIVAL_PAGES as readonly string[]).includes(arrival.pagePath))
    || (arrival.pageSource !== undefined && (!arrival.pageSource || typeof arrival.pageSource.route !== "string"
      || arrival.pageSource.route.length < 1 || arrival.pageSource.route.length > 2048
      || (arrival.pageSource.bindingId !== undefined && !uuid.test(arrival.pageSource.bindingId))))
    || (arrival.attribution !== undefined && (!arrival.attribution || typeof arrival.attribution !== "object" || Array.isArray(arrival.attribution)
      || (arrival.attribution.source !== undefined && !(FINGERPRINT_360_ARRIVAL_SOURCES as readonly string[]).includes(arrival.attribution.source))
      || (arrival.attribution.medium !== undefined && !(FINGERPRINT_360_ARRIVAL_MEDIA as readonly string[]).includes(arrival.attribution.medium))
      || (arrival.attribution.campaignId !== undefined && (typeof arrival.attribution.campaignId !== "string" || !arrival.attribution.campaignId || arrival.attribution.campaignId.length > 512))))
  )) throw new Error("fp360_invalid_arrival_evidence");
  // No JSON decode occurs before the encrypted body and receipt have committed.
  const envelope = encryptFingerprintArtifact({ body: input.body, key: input.encryptionKey,
    keyVersion: input.encryptionKeyVersion, organizationId: input.organizationId, connectionId: input.connectionId,
    fidelity: input.fidelity ?? "semantic_json", apiFormat: input.apiFormat });
  const receipt = await repository.receive(input, envelope, fingerprint360Reference(input, input, "delivery", input.deliveryId));
  return derive(repository, input, receipt, input.body, input.apiFormat, arrivals, extractor);
}
export async function reprocessFingerprint360(repository: Fingerprint360Repository, input: Fingerprint360ReplayInput,
  extractor: typeof extractFingerprint360 = extractFingerprint360): Promise<Fingerprint360IngestResult> {
  validateFingerprint360Scope(input); validateKeys(input);
  if (!uuid.test(input.artifactId) || !version.test(input.adapterVersion)) throw new Error("fp360_invalid_input");
  const envelope = await repository.load(input, input.artifactId);
  if (envelope.keyVersion !== input.encryptionKeyVersion) throw new Error("fp360_key_version_mismatch");
  const body = decryptFingerprintArtifact({ envelope, key: input.encryptionKey,
    organizationId: input.organizationId, connectionId: input.connectionId });
  const receipt = await repository.replay(input, input.artifactId);
  // Reprocessing never manufactures or replays transport arrivals.
  return derive(repository, input, receipt, body, envelope.apiFormat, [], extractor);
}
