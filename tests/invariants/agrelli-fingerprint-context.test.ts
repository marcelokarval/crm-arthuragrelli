import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import { normalizeEvent, persistEvent, persistFingerprintContext } from "../../scripts/agrelli-import-fingerprint-local.mjs";
import { fingerprintReportSchema } from "../../lib/agrelli/fingerprint/report";
import { beforeAll, afterAll, it, expect } from "vitest";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({ connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres` });
const org = randomUUID(); const other = randomUUID(); const source = randomUUID();
const context = { contract_version: "fingerprint.context.v1", provider_environment: "fixture",
  event_reference: "a".repeat(64), visitor_reference: "b".repeat(64), occurred_at: "2026-09-01T00:00:00Z",
  device: { model: "iPhone" }, location: { country: "US" }, page: { path: "/aplicacao-vsl-v2" },
  signals: [{ code: "vpn", state: "available", value: false }], velocity: [] };
async function queryAs(role: string, sql: string, values: unknown[] = []) {
  const c = await pool.connect();
  try { await c.query("begin"); await c.query(`set local role ${role}`); const r = await c.query(sql, values); await c.query("commit"); return r; }
  catch (error) { await c.query("rollback"); throw error; } finally { c.release(); }
}
beforeAll(async () => {
  for (const id of [org, other]) await pool.query("insert into organizations(id,slug,legal_name,display_name) values($1,$2,'FP','FP')", [id, `fp-${id}`]);
  await pool.query("insert into agrelli_source.source_records(id,organization_id,namespace,object_type,external_id_hmac,source_revision,content_sha256,occurred_at,received_at,clock_quality,payload_class) values($1,$2,'fp','fingerprint_event','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',1,'hash','2026-09-01',now(),'provider_event','minimized')", [source, org]);
});
afterAll(async () => { await pool.end(); }); // banco efêmero do arquivo é removido pelo harness
const store = (payload: unknown = context, tenant = org, origin = source) => queryAs("agrelli_worker", "select agrelli_identity.store_fingerprint_context_v1($1,$2,$3::jsonb) as receipt", [tenant, origin, JSON.stringify(payload)]);
const report = (tenant = org, limit = 1) => queryAs("service_role", "select public.agrelli_fingerprint_report_v1($1,'2026-09-01','2026-09-02',$2) as report", [tenant, limit]);
it("replay é idempotente e concorrência mantém um evento", async () => {
  const replies = await Promise.all([store(), store(), store()]);
  expect(new Set(replies.map(r => r.rows[0].receipt.event_id)).size).toBe(1);
  expect(replies.filter(r => !r.rows[0].receipt.duplicate)).toHaveLength(1);
  expect((await pool.query("select count(*)::int n from agrelli_identity.fingerprint_context_snapshots where organization_id=$1", [org])).rows[0].n).toBe(1);
});
it("origem de outra organização é recusada e leitura não mistura tenants", async () => {
  await expect(store(context, other)).rejects.toMatchObject({ code: "42501" });
  expect((await report(other)).rows[0].report.metrics.events).toBe(0);
});
it("cliente sem membership não lê e anon não executa", async () => {
  await expect(queryAs("authenticated", "select public.agrelli_fingerprint_report_v1($1,'2026-09-01','2026-09-02',1)", [org])).rejects.toMatchObject({ code: "42501" });
  await expect(queryAs("anon", "select public.agrelli_fingerprint_report_v1($1,'2026-09-01','2026-09-02',1)", [org])).rejects.toMatchObject({ code: "42501" });
  await expect(queryAs("authenticated", "select * from agrelli_identity.fingerprint_events")).rejects.toMatchObject({ code: "42501" });
});
it("mesmo evento com visitor diferente conflita; revisão velha reaparecendo não sobrescreve", async () => {
  await expect(store({ ...context, visitor_reference: "c".repeat(64) })).rejects.toMatchObject({ code: "23505" });
  await store({ ...context, signals: [{ code: "vpn", state: "available", value: true }] });
  await expect(store()).rejects.toMatchObject({ code: "23505" });
  expect((await report()).rows[0].report.items[0].signals[0].value).toBe(true);
});
it("limite de detalhes não reduz totais e não há promoção comercial", async () => {
  const secondSource = randomUUID();
  await pool.query("insert into agrelli_source.source_records(id,organization_id,namespace,object_type,external_id_hmac,source_revision,content_sha256,occurred_at,received_at,clock_quality,payload_class) values($1,$2,'fp','fingerprint_event',$3,1,'hash','2026-09-01',now(),'provider_event','minimized')", [secondSource, org, "d".repeat(64)]);
  await store({ ...context, event_reference: "d".repeat(64) }, org, secondSource);
  const r = (await report()).rows[0].report;
  expect(r.metrics.events).toBe(2); expect(r.items).toHaveLength(1); expect(r.items_truncated).toBe(true);
  expect(r.metrics_complete).toBe(true); expect(r.unit).toBe("fingerprint_event");
  expect((await pool.query("select count(*)::int n from integration.outbox where organization_id=$1", [org])).rows[0].n).toBe(0);
  expect((await pool.query("select count(*)::int n from contacts where organization_id=$1", [org])).rows[0].n).toBe(0);
});
it("janela e limite inválidos são recusados no banco", async () => {
  await expect(report(org, 0)).rejects.toMatchObject({ code: "22023" });
  await expect(queryAs("service_role", "select public.agrelli_fingerprint_report_v1($1,'2026-01-01','2026-09-02',1)", [org])).rejects.toMatchObject({ code: "22023" });
});

it("origem de outro evento e sinais malformados são recusados antes da escrita", async () => {
  await expect(store({ ...context, event_reference: "e".repeat(64) })).rejects.toMatchObject({ code: "42501" });
  await expect(store({ ...context, signals: {} })).rejects.toMatchObject({ code: "22023" });
  await expect(store({ ...context, signals: [...context.signals, ...context.signals] })).rejects.toMatchObject({ code: "22023" });
});

it("adaptador → origem/jornada → snapshot → contrato CRM/IA, com replay e rollback", async () => {
  const raw = { event_id: "synthetic-bridge", timestamp: Date.parse("2026-09-01T12:00:00.428Z"), identification: { visitor_id: "synthetic-browser", confidence: { score: 0.99, version: "v1.1" } }, url: "https://example.invalid/aplicacao-vsl-v2?utm_source=meta", device: "iPhone", vpn: false };
  const hmac = (kind: string, value: unknown) => createHash("sha256").update(JSON.stringify([kind, value])).digest("hex");
  const normalized = normalizeEvent(raw, hmac, "fingerprint:fixture");
  expect(normalized).not.toBeNull();
  if (!normalized) throw new Error("synthetic fixture rejected");
  const c = await pool.connect();
  try {
    await c.query("begin");
    // O importador local usa conexão administrativa; a RPC isolada tem teste como worker acima.
    expect(await persistEvent(c, normalized, org, "bridge", new Date())).toBe("created");
    const receipt = await persistFingerprintContext(c, raw, normalized, org, "bridge");
    expect(receipt.duplicate).toBe(false);
    const legacy = { products: { identification: { data: { requestId: raw.event_id, visitorId: raw.identification.visitor_id, timestamp: raw.timestamp, time: "2026-09-01T12:00:00Z", url: raw.url, confidence: {score:0.99,revision:"v1.1"} } } } };
    const legacyNormalized = normalizeEvent(legacy, hmac, "fingerprint:fixture");
    if (!legacyNormalized) throw new Error("synthetic legacy rejected");
    await persistEvent(c, legacyNormalized, org, "bridge", new Date());
    const legacyReceipt = await persistFingerprintContext(c, legacy, legacyNormalized, org, "bridge");
    expect(legacyReceipt.event_id).toBe(receipt.event_id);
    // O retorno V4 antigo é A→B→A, portanto a fronteira recusa reativá-lo.
    await c.query("savepoint replay_conflict");
    await expect(persistFingerprintContext(c, raw, normalized, org, "bridge")).rejects.toMatchObject({code:"23505"});
    await c.query("rollback to savepoint replay_conflict");
    expect(await persistEvent(c, normalized, org, "bridge", new Date())).toBe("duplicate");
    expect((await persistFingerprintContext(c, legacy, legacyNormalized, org, "bridge")).duplicate).toBe(true);
    await c.query("commit");
    const output = fingerprintReportSchema.parse((await report(org, 100)).rows[0].report);
    const item = output.items.find(i => i.event_id === receipt.event_id)!;
    expect(item.signals.find(i => i.code === "vpn")).toMatchObject({ state: "not_returned", value: null });
    expect(item.occurred_at).toBe("2026-09-01T12:00:00.428+00:00");
    expect(item.velocity).toHaveLength(21);
    expect(item.attribution?.trust).toBe("client_declared");
    await c.query("begin");
    // O importador local usa conexão administrativa; a RPC isolada tem teste como worker acima.
    const another = normalizeEvent({...raw, event_id: "synthetic-rollback"}, hmac, "fingerprint:fixture");
    if (!another) throw new Error("synthetic fixture rejected");
    await persistEvent(c, another, org, "bridge", new Date());
    await expect(persistFingerprintContext(c, raw, {...another, visitor: "invalid"}, org, "bridge")).rejects.toThrow();
    await c.query("rollback");
    expect((await pool.query("select count(*)::int n from agrelli_source.source_records where organization_id=$1 and external_id_hmac=$2", [org, another.request])).rows[0].n).toBe(0);
  } finally { await c.query("rollback"); c.release(); }
});
