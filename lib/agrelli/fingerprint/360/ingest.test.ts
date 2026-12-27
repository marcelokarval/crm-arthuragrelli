// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decryptFingerprintArtifact, type EncryptedFingerprintArtifact } from "./artifact";
import { ingestFingerprint360, reprocessFingerprint360, fingerprint360Reference,
  type Fingerprint360Repository, type Fingerprint360Scope, type Fingerprint360Publication, type Fingerprint360Arrival } from "./ingest";
import { localFingerprint360PostgresConfig, parseFingerprint360Args, runFingerprint360Cli } from "../../../../scripts/agrelli-fingerprint-360";
import { fingerprint360SqlPublication, PostgresFingerprint360Repository, refreshFingerprint360Projections } from "./postgres";

const scope = { organizationId: "10000000-0000-0000-0000-000000000001", connectionId: "20000000-0000-0000-0000-000000000001" };
const otherScope = { ...scope, organizationId: "10000000-0000-0000-0000-000000000002" };
const keys = { encryptionKey: randomBytes(32), encryptionKeyVersion: "enc.v1", identifierKey: randomBytes(32), identifierKeyVersion: "id.v1" };
const input = { ...scope, ...keys, adapterVersion: "360.v1", apiFormat: "v4" as const, deliveryId: "delivery-one",
  body: Buffer.from(JSON.stringify({ event_id: "opaque-provider-id", visitor_id: "opaque-device-id", timestamp: 1700000000000 })) };
class MemoryRepository implements Fingerprint360Repository {
  envelopes = new Map<string, EncryptedFingerprintArtifact>();
  receipts: { artifactId: string; receiptId: string; deliveryReference: string }[] = [];
  publications: Fingerprint360Publication[] = [];
  failures: string[] = [];
  async receive(_scope: Fingerprint360Scope, envelope: EncryptedFingerprintArtifact, deliveryReference: string) {
    const artifactId = randomUUID(); this.envelopes.set(artifactId, envelope);
    const receipt = { artifactId, receiptId: randomUUID(), deliveryReference }; this.receipts.push(receipt); return receipt;
  }
  async load(scope: Fingerprint360Scope, artifactId: string) {
    const envelope = this.envelopes.get(artifactId);
    if (!envelope || envelope.metadata.organizationId !== scope.organizationId || envelope.metadata.connectionId !== scope.connectionId) throw new Error("forbidden");
    return envelope;
  }
  async replay(scope: Fingerprint360Scope, artifactId: string) {
    await this.load(scope, artifactId); const original = this.receipts.find(receipt => receipt.artifactId === artifactId)!;
    const receipt = { ...original, receiptId: randomUUID() }; this.receipts.push(receipt); return receipt;
  }
  async publish(_scope: Fingerprint360Scope, publication: Fingerprint360Publication) { this.publications.push(publication); }
  async fail(_scope: Fingerprint360Scope, _receipt: unknown, _version: string, code: string) { this.failures.push(code); }
}
describe("local FP360 ingress", () => {
  it("commits encrypted receipt before a throwing extractor and permits replay without new artifact/arrival", async () => {
    const repository = new MemoryRepository();
    const result = await ingestFingerprint360(repository, input, () => {
      expect(repository.receipts).toHaveLength(1); expect(repository.envelopes.size).toBe(1);
      throw new Error("provider body PII failure");
    });
    expect(result.status).toBe("received_pending_retry"); expect(result.failureRecorded).toBe(true);
    expect(JSON.stringify(result)).not.toContain("PII");
    const envelope = repository.envelopes.get(result.receipt.artifactId)!;
    expect(envelope.fidelity).toBe("semantic_json"); expect(envelope.wireSha256).toBeUndefined();
    expect(Buffer.from(decryptFingerprintArtifact({ envelope, key: keys.encryptionKey, ...scope }))).toEqual(input.body);
    const replay = await reprocessFingerprint360(repository, { ...scope, ...keys, artifactId: result.receipt.artifactId, adapterVersion: "360.v2" });
    expect(replay.status).toBe("processed"); expect(repository.envelopes.size).toBe(1);
    expect(repository.receipts).toHaveLength(2); expect(repository.publications[0]?.arrivals).toEqual([]);
    expect(repository.publications[0]?.adapterVersion).toBe("360.v2");
  });
  it.each([Buffer.from("malformed confidential body"), Buffer.from("[]")])("keeps malformed/unsupported input encrypted and retryable", async body => {
    const repository = new MemoryRepository(); const result = await ingestFingerprint360(repository, { ...input, body });
    expect(result.status).toBe("received_pending_retry"); expect(repository.envelopes.size).toBe(1);
    expect(repository.receipts).toHaveLength(1); expect(repository.publications).toHaveLength(0);
    expect(JSON.stringify(result)).not.toContain("confidential");
  });
  it("rejects cross-tenant replay before a second receipt or publication", async () => {
    const repository = new MemoryRepository(); const result = await ingestFingerprint360(repository, input);
    await expect(reprocessFingerprint360(repository, { ...otherScope, ...keys, artifactId: result.receipt.artifactId, adapterVersion: "360.v1" })).rejects.toThrow();
    expect(repository.receipts).toHaveLength(1);
    expect(fingerprint360Reference(scope, keys, "event", "same-id")).not.toBe(fingerprint360Reference(otherScope, keys, "event", "same-id"));
    expect(fingerprint360Reference(scope, keys, "event", "same-id")).not.toBe(fingerprint360Reference({ ...scope, connectionId: randomUUID() }, keys, "event", "same-id"));
  });
  it("retains receipt on declared format mismatch without publishing an event", async () => {
    const repository = new MemoryRepository();
    const result = await ingestFingerprint360(repository, { ...input, apiFormat: "v3" });
    expect(result).toMatchObject({ status: "received_pending_retry", failureCode: "unsupported_shape", failureRecorded: true });
    expect(repository.receipts).toHaveLength(1); expect(repository.envelopes.size).toBe(1); expect(repository.publications).toHaveLength(0);
  });
  it("publishes explicit occurrences while provider event alone has zero arrivals", async () => {
    const repository = new MemoryRepository(); await ingestFingerprint360(repository, input);
    expect(repository.publications[0]?.arrivals).toEqual([]);
    await ingestFingerprint360(repository, { ...input, deliveryId: "delivery-two", arrivals: [
      { occurrenceId: "cp-arrival-A", occurredAt: "2026-10-02T12:00:00Z", evidenceKind: "cp_explicit_arrival", pagePath: "/aplicacao-vsl-v2", attribution: { source: "meta", medium: "paid_social", campaignId: "PRIVATE-CAMPAIGN-SENTINEL" } },
      { occurrenceId: "cp-arrival-B", occurredAt: "2026-10-02T13:00:00Z", evidenceKind: "cp_explicit_arrival", pagePath: "/checkout-wh", attribution: { source: "direct", medium: "none" } },
    ] });
    expect(repository.publications[1]?.arrivals).toHaveLength(2);
    const mapped = fingerprint360SqlPublication(repository.publications[1]!);
    expect(mapped.arrivals[0]?.basis).toBe("explicit_occurrence");
    expect(mapped.arrivals[0]).toMatchObject({ page_path: "/aplicacao-vsl-v2", attribution: { source: "meta", medium: "paid_social" } });
    expect(mapped.arrivals[0]?.attribution?.campaign_reference).toMatch(/^[a-f0-9]{64}$/);
    expect(mapped.arrivals[1]).toMatchObject({ page_path: "/checkout-wh", attribution: { source: "direct", medium: "none" } });
    expect(JSON.stringify(mapped)).not.toContain("opaque-provider-id");
    expect(JSON.stringify(mapped)).not.toContain("PRIVATE-CAMPAIGN-SENTINEL");
    expect(repository.publications[0]?.eventReference).toBe(repository.publications[1]?.eventReference);
  });
  it("rejects unrestricted page paths and attribution text before receipt", async () => {
    for (const metadata of [{ pagePath: "/private/person@example.invalid" }, { attribution: { source: "person@example.invalid" } }, { attribution: { medium: "custom" } }]) {
      const repository = new MemoryRepository();
      const arrivals = [{ occurrenceId: "explicit-arrival", occurredAt: "2026-10-02T12:00:00Z", evidenceKind: "cp_explicit_arrival", ...metadata }];
      await expect(ingestFingerprint360(repository, { ...input, arrivals: arrivals as unknown as Fingerprint360Arrival[] })).rejects.toThrow("fp360_invalid_arrival_evidence");
      expect(repository.receipts).toHaveLength(0);
    }
  });
  it("retains receipt when publication and failure recording both fail", async () => {
    const repository = new MemoryRepository(); repository.publish = async () => { throw new Error("secret SQL detail"); };
    repository.fail = async () => { throw new Error("private SQL detail"); };
    const result = await ingestFingerprint360(repository, input);
    expect(result).toMatchObject({ status: "received_pending_retry", failureCode: "publication_failed", failureRecorded: false });
    expect(repository.receipts).toHaveLength(1); expect(JSON.stringify(result)).not.toContain("SQL");
  });
  it("rejects identical encryption/HMAC keys before persistence", async () => {
    const repository = new MemoryRepository();
    await expect(ingestFingerprint360(repository, { ...input, identifierKey: keys.encryptionKey })).rejects.toThrow("fp360_invalid_keys");
    expect(repository.receipts).toHaveLength(0);
  });
  it("uses RPC-only dedicated transactions with worker role before capture", async () => {
    const query = vi.fn(async (sql: string) => ({ rows: sql.includes(" as result") ? [{ result: { artifact_id: randomUUID(), receipt_id: randomUUID() } }] : [] }));
    const repository = new PostgresFingerprint360Repository({ query }, "id.v1");
    const envelopeRepo = new MemoryRepository(); await ingestFingerprint360(envelopeRepo, input);
    await repository.receive(scope, [...envelopeRepo.envelopes.values()][0]!, "a".repeat(64));
    const sql = query.mock.calls.map(call => call[0]);
    expect(sql).toEqual(["begin", "set local role agrelli_worker", "select public.agrelli_fingerprint_capture_360_v1($1::uuid,$2::uuid,$3::jsonb) as result", "commit"]);
    expect(sql.join(" ")).not.toMatch(/insert|update|delete/i);
  });
  it("CLI dry-run uses explicit files and emits only safe status/counters", async () => {
    const directory = await mkdtemp(join(tmpdir(), "fp360-synthetic-"));
    const output: string[] = [];
    try {
      await writeFile(join(directory, "enc"), keys.encryptionKey, { mode: 0o600 });
      await writeFile(join(directory, "id"), keys.identifierKey, { mode: 0o600 });
      await writeFile(join(directory, "input"), input.body);
      const code = await runFingerprint360Cli(["--input", join(directory, "input"), "--organization", scope.organizationId,
        "--connection", scope.connectionId, "--key-file", join(directory, "enc"), "--key-version", "enc.v1",
        "--identifier-key-file", join(directory, "id"), "--identifier-key-version", "id.v1", "--api-format", "v4", "--delivery-id", "delivery-id"], line => output.push(line));
      expect(code).toBe(0); expect(JSON.parse(output[0]!)).toMatchObject({ mode: "dry_run", durable: false, status: "processed" });
      expect(output.join(" ")).not.toMatch(/opaque-provider|opaque-device|ciphertext|enc\.v1|delivery-id/);
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
  it("rejects external URLs, socket overrides and duplicate/unknown flags", () => {
    for (const url of ["postgres://user:pass@remote.example/db", "postgres://user:pass@127.0.0.1/db?host=remote.example", "postgres://127.0.0.1/db", "postgres://user:pass@localhost/db"]) {
      expect(() => localFingerprint360PostgresConfig(url)).toThrow();
    }
    expect(localFingerprint360PostgresConfig("postgres://user:pass@127.0.0.1:5555/db")).toMatchObject({ host: "127.0.0.1", port: 5555, ssl: false });
    expect(() => parseFingerprint360Args(["--apply", "--apply"])).toThrow();
    expect(() => parseFingerprint360Args(["--mystery", "value"])).toThrow();
  });
  it("refresh dry-run makes no connection and worker refresh owns a dedicated transaction", async () => {
    const output: string[] = [];
    expect(await runFingerprint360Cli(["--refresh"], line => output.push(line))).toBe(0);
    expect(JSON.parse(output[0]!)).toEqual({ mode: "dry_run", status: "refresh_planned", durable: false });
    const query = vi.fn(async (_sql: string) => ({ rows: [] }));
    await refreshFingerprint360Projections({ query });
    expect(query.mock.calls.map(call => call[0])).toEqual(["begin isolation level repeatable read", "set local role agrelli_worker", "select public.agrelli_fingerprint_refresh_360_v1()", "commit"]);
    expect(await runFingerprint360Cli(["--refresh", "--input", "forbidden"], () => undefined)).toBe(1);
  });
});

describe("T02 optional page-source bridge", () => {
  it("minimizes unknown route, keeps v1 payload unchanged and calls the private atomic writer", async () => {
    const repository = new MemoryRepository();
    const bindingId = randomUUID();
    const result = await ingestFingerprint360(repository, { ...input, arrivals: [{
      occurrenceId: "source-arrival", occurredAt: "2026-10-02T12:00:00Z", evidenceKind: "cp_explicit_arrival",
      pageSource: { bindingId, route: "/PRIVATE-UNLISTED-PAGE" },
    }] });
    expect(result.status).toBe("processed");
    const publication = repository.publications[0]!;
    expect(publication.arrivals[0]?.pageSource).toEqual({ bindingId, identifierKeyVersion: keys.identifierKeyVersion,
      routeReference: fingerprint360Reference(scope, keys, "arrival_route", "/PRIVATE-UNLISTED-PAGE") });
    const legacy = fingerprint360SqlPublication(publication);
    expect(JSON.stringify(legacy)).not.toContain("binding");
    expect(JSON.stringify(publication)).not.toContain("PRIVATE-UNLISTED-PAGE");
    const calls: { sql: string; values?: unknown[] }[] = [];
    const sqlRepo = new PostgresFingerprint360Repository({ query: async (sql, values) => { calls.push({ sql, values }); return { rows: [] }; } }, keys.identifierKeyVersion);
    await sqlRepo.publish(scope, publication);
    expect(calls.map(c => c.sql)).toEqual(["begin", "set local role agrelli_worker", "select agrelli_journey.publish_source_v1($1::uuid,$2::uuid,$3::jsonb,$4::jsonb)", "commit"]);
    expect(JSON.parse(calls[2]!.values![2] as string)).toMatchObject(legacy);
    expect(JSON.stringify(calls)).not.toContain("PRIVATE-UNLISTED-PAGE");
  });
  it("rejects malformed trusted binding before receipt", async () => {
    const repository = new MemoryRepository();
    await expect(ingestFingerprint360(repository, { ...input, arrivals: [{ occurrenceId: "bad-binding", occurredAt: "2026-10-02T12:00:00Z", evidenceKind: "cp_explicit_arrival", pageSource: { bindingId: "arbitrary", route: "/" } }] })).rejects.toThrow("fp360_invalid_arrival_evidence");
    expect(repository.receipts).toHaveLength(0);
  });
});
