import { randomUUID } from "node:crypto";
import pg from "pg";
import { beforeAll, afterAll, expect, it } from "vitest";
import { ingestFingerprint360, reprocessFingerprint360 } from "../../lib/agrelli/fingerprint/360/ingest";
import { PostgresFingerprint360Repository } from "../../lib/agrelli/fingerprint/360/postgres";
import { fingerprint360ReportSchema } from "../../lib/agrelli/fingerprint/360/report";

if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const client = new pg.Client({ connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres` });
const org = randomUUID();
let connectionId: string;
const keys = { encryptionKey: new Uint8Array(32).fill(11), encryptionKeyVersion: "fixture-e1",
  identifierKey: new Uint8Array(32).fill(22), identifierKeyVersion: "fixture-h1" };
const diagnosticClient = { query: async (sql: string, values?: unknown[]) => {
  try { return await client.query(sql, values); }
  catch (error) {
    const failure = error as { code?: string; message?: string; detail?: string };
    const safeName = /^fingerprint_[a-z_]+$/.test(failure.message ?? "") ? failure.message : "postgres_failure";
    process.stderr.write(JSON.stringify({ syntheticRpcFailure: safeName, sqlState: failure.code, catalogField: /^([a-z_]+):([a-z_][a-z0-9_.]*)$/.test(failure.detail ?? "") ? failure.detail : undefined }) + "\n");
    throw error;
  }
} };
const repo = new PostgresFingerprint360Repository(diagnosticClient, keys.identifierKeyVersion);
const time = "2026-10-01T12:00:00.428Z";
// Dados integralmente sintéticos. Strings restritas servem como sentinelas de vazamento.
const payload = { event_id: "synthetic-pipeline-360", timestamp: Date.parse(time), environment_id: "fixture-environment",
  identification: { visitor_id: "synthetic-technical-id", confidence: { score: 0.99, version: "v1.1" }, visitor_found: true, first_seen_at: Date.parse(time) },
  device: "iPhone", browser_details: { browser_name: "Mobile Safari", browser_full_version: "18.1", os: "iOS", os_version: "18.1", user_agent: "PRIVATE-UA-SENTINEL" },
  ip_address: "192.0.2.44", vpn: false, suspect_score: 0,
  ip_info: { v4: { address: "192.0.2.44", asn: { asn: "64500", type: "isp", name: "PRIVATE-ASN-SENTINEL" },
    geolocation: { country_code: "BR", city_name: "PRIVATE-CITY-SENTINEL", timezone: "America/Bahia",
      subdivisions: [{ iso_code: "BA", name: "PRIVATE-STATE-ONE" }, { iso_code: "SP", name: "PRIVATE-STATE-TWO" }] } } },
  tags: { event_id: "synthetic-cp-occurrence", page_path: "/aplicacao-vsl-v2", page_url: "https://example.invalid/aplicacao-vsl-v2?private=PRIVATE-URL-SENTINEL" },
  future_signal: { "PRIVATE-UNKNOWN-KEY": "PRIVATE-UNKNOWN-VALUE" },
};
async function worker(sql: string, params: unknown[] = []) {
  await client.query("begin");
  try { await client.query("set local role agrelli_worker"); const r = await client.query(sql, params); await client.query("commit"); return r; }
  catch (e) { await client.query("rollback"); throw e; }
}
beforeAll(async () => {
  await client.connect();
  await client.query("insert into organizations(id,slug,legal_name,display_name) values($1,$2,'FP360 fixture','FP360 fixture')", [org, `fp360-pipeline-${org}`]);
  const r = await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us','fixture-h1') as value", [org, "a".repeat(64), "b".repeat(64)]);
  connectionId = r.rows[0].value.connection_id ?? r.rows[0].value;
});
afterAll(async () => { await client.end(); });
const input = (body: unknown, deliveryId: string) => ({ organizationId: org, connectionId, ...keys,
  body: Buffer.from(JSON.stringify(body, null, 4)), apiFormat: "v4" as const,
  deliveryId, adapterVersion: "fp360-pipeline-fixture-v1" });
async function report(grain = "fingerprint_event") {
  await client.query("begin");
  try {
    await client.query("set local role service_role");
    const r = await client.query("select public.agrelli_fingerprint_explorer_360_v1($1,$2::jsonb) as value", [org,
      JSON.stringify({ from: "2026-10-01T00:00:00Z", to: "2026-10-02T00:00:00Z", grain, time_basis: "occurred", limit: 100, offset: 0, filters: [] })]);
    await client.query("commit"); return fingerprint360ReportSchema.parse(r.rows[0].value);
  } catch(e) { await client.query("rollback"); throw e; }
}
it("bytes → criptografia → recibo → extrator → SQL → DTO mantém semântica e não vaza raw", async () => {
  const result = await ingestFingerprint360(repo, input(payload, "delivery-1"));
  expect(result.status).toBe("processed");
  expect(result.coverage?.pending).toBeGreaterThan(0);
  const out = await report();
  expect(out.metrics.total).toBe(1);
  const item = out.items[0];
  if (!item) throw new Error("fixture_item_missing");
  expect(item.occurred_at?.replace("+00:00", "Z")).toBe(time);
  expect(item.dimensions.signal.find(o => o.field === "vpn")).toMatchObject({ availability: "available", value: false });
  expect(item.dimensions.signal.find(o => o.field === "suspect_score")).toMatchObject({ value: 0 });
  expect(JSON.stringify(out)).not.toContain("PRIVATE-");
  expect(JSON.stringify(out)).not.toContain("192.0.2.44");
  expect((await report("arrival")).metrics.total).toBe(0);
  const restored = await repo.load({ organizationId: org, connectionId }, result.receipt.artifactId);
  expect(restored.fidelity).toBe("semantic_json");
  const replay = await reprocessFingerprint360(repo, { organizationId: org, connectionId, ...keys,
    artifactId: result.receipt.artifactId, adapterVersion: "fp360-pipeline-fixture-v1" });
  expect(replay.status).toBe("processed");
  expect((await report()).metrics.total).toBe(1);
});
it("JSON inválido deixa artefato e falha consultáveis para reprocessar, sem evento", async () => {
  const result = await ingestFingerprint360(repo, { ...input({}, "bad-json"), body: Buffer.from('{"private":"PRIVATE-BROKEN"') });
  expect(result).toMatchObject({ status: "received_pending_retry", failureCode: "invalid_json", failureRecorded: true });
  const artifact = await repo.load({ organizationId: org, connectionId }, result.receipt.artifactId);
  expect(artifact.byteLength).toBeGreaterThan(0);
  expect((await report()).metrics.total).toBe(1);
});
it("v3/v4 do mesmo request convergem sem transformar tag event_id em request", async () => {
  const legacy = { products: { identification: { data: { requestId: payload.event_id,
    visitorId: payload.identification.visitor_id, timestamp: payload.timestamp, time: "2026-10-01T12:00:00Z" } },
    botd: { data: { requestId: payload.event_id, bot: { result: "notDetected" } } } } };
  const result = await ingestFingerprint360(repo, { ...input(legacy, "delivery-legacy"), apiFormat: "v3" });
  expect(result.status).toBe("processed");
  expect((await report()).metrics.total).toBe(1);
  expect((await client.query("select count(*)::int n from contacts where organization_id=$1", [org])).rows[0].n).toBe(0);
});
