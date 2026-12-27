import { readFile, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import {
  ingestFingerprint360, reprocessFingerprint360, validateFingerprint360Scope,
  type Fingerprint360Repository, type Fingerprint360Scope, type Fingerprint360Arrival,
} from "../lib/agrelli/fingerprint/360/ingest";
import { MAX_FINGERPRINT_ARTIFACT_BYTES, type EncryptedFingerprintArtifact } from "../lib/agrelli/fingerprint/360/artifact";

import { PostgresFingerprint360Repository, refreshFingerprint360Projections } from "../lib/agrelli/fingerprint/360/postgres";

/** Explicit dry-run simulation: no durable success is claimed and nothing is written. */
class DryRunRepository implements Fingerprint360Repository {
  private envelope?: EncryptedFingerprintArtifact;
  constructor(envelope?: EncryptedFingerprintArtifact) { this.envelope = envelope; }
  async receive(_scope: Fingerprint360Scope, envelope: EncryptedFingerprintArtifact, deliveryReference: string) {
    this.envelope = envelope;
    return { artifactId: randomUUID(), receiptId: randomUUID(), deliveryReference };
  }
  async load() { if (!this.envelope) throw new Error("fp360_invalid_artifact"); return this.envelope; }
  async replay(_scope: Fingerprint360Scope, artifactId: string) { return { artifactId, receiptId: randomUUID(), deliveryReference: "0".repeat(64) }; }
  async publish() {}
  async fail() {}
}
const allowed = new Set(["input", "organization", "connection", "key-file", "key-version", "identifier-key-file", "identifier-key-version",
  "delivery-id", "api-format", "adapter-version", "arrivals-file", "replay-artifact", "artifact-file", "postgres-url"]);
export function parseFingerprint360Args(args: string[]): Record<string, string | boolean> {
  const options: Record<string, string | boolean> = {};
  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (!token?.startsWith("--")) throw new Error("fp360_invalid_arguments");
    const key = token.slice(2);
    if (Object.hasOwn(options, key)) throw new Error("fp360_duplicate_argument");
    if (["apply", "refresh", "help"].includes(key)) { options[key] = true; continue; }
    const value = args[++i];
    if (!allowed.has(key) || !value || value.startsWith("--")) throw new Error("fp360_invalid_arguments");
    options[key] = value;
  }
  return options;
}
function required(options: Record<string, string | boolean>, key: string): string {
  const value = options[key]; if (typeof value !== "string" || !value) throw new Error("fp360_missing_argument"); return value;
}
export function localFingerprint360PostgresConfig(value: string) {
  let url: URL; try { url = new URL(value); } catch { throw new Error("fp360_local_postgres_required"); }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !["127.0.0.1", "[::1]"].includes(url.hostname)
    || url.search || url.hash || !url.username || !url.password || !/^\/[A-Za-z0-9_-]+$/.test(url.pathname)) throw new Error("fp360_local_postgres_required");
  return { host: url.hostname === "[::1]" ? "::1" : url.hostname, port: Number(url.port || "5432"),
    user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: url.pathname.slice(1),
    ssl: false as const, connectionTimeoutMillis: 5000 };
}
async function boundedFile(path: string, maxBytes: number): Promise<Buffer> {
  const info = await stat(path);
  if (!info.isFile() || info.size > maxBytes) throw new Error("fp360_invalid_file");
  const body = await readFile(path);
  if (body.byteLength > maxBytes) throw new Error("fp360_invalid_file");
  return body;
}
export async function runFingerprint360Cli(args: string[], output: (line: string) => void = line => process.stdout.write(line + "\n")): Promise<number> {
  let client: { end(): Promise<void> } | undefined;
  let applyRequested = false;
  try {
    const options = parseFingerprint360Args(args);
    applyRequested = Boolean(options.apply);
    if (options.help) { output("FP360 local: --input FILE --organization UUID --connection UUID --api-format v3|v4 --delivery-id ID --key-file FILE --key-version VERSION --identifier-key-file FILE --identifier-key-version VERSION [--apply --postgres-url LOOPBACK_URL]. Replay: --replay-artifact UUID, dry-run also --artifact-file FILE. Projections: --refresh [--apply --postgres-url LOOPBACK_URL]. See docs/agrelli/fingerprint/operacao-360.md."); return 0; }
    if (options.refresh) {
      if (Object.keys(options).some(key => !["refresh", "apply", "postgres-url"].includes(key))) throw new Error("fp360_refresh_input_forbidden");
      if (options.apply) {
        const { Client } = await import("pg");
        const pgClient = new Client(localFingerprint360PostgresConfig(required(options, "postgres-url")));
        client = pgClient;
        await pgClient.connect(); await refreshFingerprint360Projections(pgClient);
      } else if (options["postgres-url"]) throw new Error("fp360_apply_required_for_database");
      output(JSON.stringify({ mode: options.apply ? "apply" : "dry_run", status: options.apply ? "projections_refreshed" : "refresh_planned", durable: Boolean(options.apply) }, null, 4));
      return 0;
    }
    const scope = { organizationId: required(options, "organization"), connectionId: required(options, "connection") };
    validateFingerprint360Scope(scope);
    const keys = { encryptionKey: await boundedFile(required(options, "key-file"), 32), encryptionKeyVersion: required(options, "key-version"),
      identifierKey: await boundedFile(required(options, "identifier-key-file"), 32), identifierKeyVersion: required(options, "identifier-key-version") };
    const adapterVersion = typeof options["adapter-version"] === "string" ? options["adapter-version"] : "360.v1";
    const replayId = typeof options["replay-artifact"] === "string" ? options["replay-artifact"] : undefined;
    let repository: Fingerprint360Repository;
    if (options.apply) {
      const config = localFingerprint360PostgresConfig(required(options, "postgres-url"));
      const { Client } = await import("pg");
      const pgClient = new Client(config); client = pgClient;
      await pgClient.connect(); repository = new PostgresFingerprint360Repository(pgClient, keys.identifierKeyVersion);
    } else {
      if (options["postgres-url"]) throw new Error("fp360_apply_required_for_database");
      const envelope = replayId ? JSON.parse((await boundedFile(required(options, "artifact-file"), MAX_FINGERPRINT_ARTIFACT_BYTES * 2)).toString("utf8")) as EncryptedFingerprintArtifact : undefined;
      repository = new DryRunRepository(envelope);
    }
    const input = { ...scope, ...keys, adapterVersion };
    let result;
    if (replayId) {
      if (options.input || options["arrivals-file"]) throw new Error("fp360_replay_input_forbidden");
      result = await reprocessFingerprint360(repository, { ...input, artifactId: replayId });
    } else {
      const apiFormat = required(options, "api-format"); if (apiFormat !== "v3" && apiFormat !== "v4") throw new Error("fp360_invalid_api_format");
      const body = await boundedFile(required(options, "input"), MAX_FINGERPRINT_ARTIFACT_BYTES);
      const arrivals = typeof options["arrivals-file"] === "string" ? JSON.parse((await boundedFile(options["arrivals-file"], 65536)).toString("utf8")) as Fingerprint360Arrival[] : [];
      if (!Array.isArray(arrivals)) throw new Error("fp360_invalid_arrival_evidence");
      result = await ingestFingerprint360(repository, { ...input, body, apiFormat, deliveryId: required(options, "delivery-id"),
        fidelity: "semantic_json", arrivals });
    }
    output(JSON.stringify({ mode: options.apply ? "apply" : "dry_run", durable: Boolean(options.apply),
      ...result, retry: result.status === "received_pending_retry" ? "replay_artifact_with_adapter_version" : undefined }, null, 4));
    return result.status === "processed" ? 0 : 2;
  } catch { output(JSON.stringify({ error: "fp360_local_operation_failed", durable: applyRequested ? "unconfirmed" : false }, null, 4)); return 1; }
  finally { if (client) await client.end().catch(() => undefined); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void runFingerprint360Cli(process.argv.slice(2)).then(code => { process.exitCode = code; });
}
