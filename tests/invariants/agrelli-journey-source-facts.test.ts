import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import { journeySourceSchema } from "../../lib/agrelli/journey/analytics/source";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({ connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres` });
const org = randomUUID(), other = randomUUID();
let connection: string, foreignConnection: string;
const ref = (s: string) => s.repeat(64);
async function worker(sql: string, values: unknown[] = []) {
  const c = await pool.connect();
  try { await c.query("begin"); await c.query("set local role agrelli_worker"); const out = await c.query(sql, values); await c.query("commit"); return out; }
  catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}
function payload(event: string, delivery = event, visitor: string | null = "b") {
  return { contract_version: "fingerprint.ingest.360.v1", identifier_key_version: "v1", delivery_reference: ref(delivery),
    artifact: { ciphertext: Buffer.from("ciphertext").toString("base64"), iv: Buffer.alloc(12).toString("base64"), auth_tag: Buffer.alloc(16).toString("base64"), key_version: "fixture", body_sha256: ref(event), byte_length: 10, body_fidelity: "semantic_json", api_format: "v4" },
    event: { event_reference: ref(event), visitor_reference: visitor ? ref(visitor) : null, occurred_at: "2026-10-02T10:00:00Z" },
    extraction: { adapter_version: "fixture.v1", schema_version: "v4", coverage: [], projection: { identity: visitor ? [{ field: "visitor_id", source_path: "/identification/visitor_id", schema_path: "identification.visitor_id", availability: "available", reference: ref(visitor) }] : [] } },
    arrivals: [] as { occurrence_reference: string; occurred_at: string; clock_quality: string; basis: string; page_path?: string }[],
  };
}
const ingest = async (p: ReturnType<typeof payload>) => (await worker("select public.agrelli_fingerprint_ingest_360_v1($1,$2,$3) result", [org, connection, p])).rows[0].result;
const read = async (known = "2090-01-01T00:00:00Z") => journeySourceSchema.parse((await worker("select agrelli_journey.source_facts_v1($1,$2,$3) result", [org, connection, known])).rows[0].result);
async function catalog(route = ref("c")) {
  const site = randomUUID(), binding = randomUUID(), page = randomUUID(), version = randomUUID();
  await pool.query("insert into agrelli_journey.sites(organization_id,id,owner_key) values($1,$2,'fixture')", [org, site]);
  await pool.query("insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1,$2,$3,$4,'fixture.v1','fixture.clock')", [org, binding, connection, site]);
  await pool.query("insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1,$2,$3)", [org, site, page]);
  await pool.query("insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','fixture.v1','2026-01-01')", [org, version, site, page, binding, connection, route]);
  return { site, binding, page, version };
}
beforeAll(async () => {
  for (const id of [org, other]) await pool.query("insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic','Synthetic')", [id, `source-${id}`]);
  connection = (await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [org, ref("a"), ref("b")])).rows[0].id;
  foreignConnection = (await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [other, ref("a"), ref("b")])).rows[0].id;
});
afterAll(async () => { await pool.end(); });
it("preserves first reception and historical absence after enrichment; replay adds no factual revision", async () => {
  const initial = payload("a", "a", null);
  const first = await ingest(initial);
  const cut = (await pool.query("select clock_timestamp()::text cut")).rows[0].cut;
  const before = await read();
  const enriched = payload("a", "c", "b");
  enriched.extraction.adapter_version = "fixture.v2";
  await ingest(enriched);
  await ingest(enriched);
  const historical = await read(cut);
  expect(historical.events).toHaveLength(1);
  expect(historical.events[0]?.visitor_reference).toBeNull();
  const current = (await read()).events.filter(e => e.event_id === first.event_id);
  expect(current).toHaveLength(2);
  expect(current.map(e => e.visitor_reference)).toEqual([null, ref("b")]);
  if (!before.events[0] || !current[0] || !current[1]) throw new Error("synthetic_revisions_missing");
  expect(new Set(current.map(e => e.first_received_at))).toEqual(new Set([before.events[0].first_received_at]));
  expect(current[1].revision_recorded_at >= current[0].revision_recorded_at).toBe(true);
});
it("keeps arrivals with no context, and never derives site from the legacy path", async () => {
  await pool.query("insert into agrelli_journey.arrivals(organization_id,connection_id,occurrence_reference,clock_quality,basis) values($1,$2,$3,'indeterminate','explicit_occurrence')", [org, connection, ref("d")]);
  const p = payload("e");
  p.arrivals = [{ occurrence_reference: ref("e"), occurred_at: "2026-10-02T10:00:01Z", clock_quality: "browser_observation", basis: "explicit_occurrence", page_path: "/aplicacao-vsl-v2" }];
  await ingest(p);
  const facts = (await read()).arrivals;
  expect(facts.some(a => a.page_status === "missing_context" && a.snapshot_id === null)).toBe(true);
  expect(facts.some(a => a.original_safe_path === "/aplicacao-vsl-v2" && a.page_status === "unknown_site" && a.site_id === null)).toBe(true);
});
it("same route resolves to different authorized sites; concurrent replay is idempotent", async () => {
  const one = await catalog(), two = await catalog();
  for (const [i, cat] of [["1", one], ["2", two]] as const) {
    const p = payload(i);
    p.arrivals = [{ occurrence_reference: ref(i), occurred_at: "2026-10-02T10:00:02Z", clock_quality: "browser_observation", basis: "explicit_occurrence" }];
    const contexts = [{ occurrence_reference: ref(i), binding_id: cat.binding, route_reference: ref("c"), identifier_key_version: "v1" }];
    await Promise.all([0, 1].map(() => worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [org, connection, p, JSON.stringify(contexts)])));
  }
  const resolved = (await read()).arrivals.filter(a => a.page_status === "resolved");
  expect(resolved).toHaveLength(2);
  expect(new Set(resolved.map(a => a.site_id))).toEqual(new Set([one.site, two.site]));
  expect(resolved.every(a => a.route_reference === ref("c"))).toBe(true);
});
it("preserves unknown route and unknown site without a fabricated page", async () => {
  const p = payload("3");
  p.arrivals = [{ occurrence_reference: ref("3"), occurred_at: "2026-10-02T10:00:03Z", clock_quality: "browser_observation", basis: "explicit_occurrence" }];
  await worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [org, connection, p, JSON.stringify([{ occurrence_reference: ref("3"), binding_id: null, route_reference: ref("f"), identifier_key_version: "v1" }])]);
  expect((await read()).arrivals.find(a => a.route_reference === ref("f"))).toMatchObject({ page_status: "unknown_site", site_id: null, page_version_id: null });
});
it("new catalog knowledge never retroactively resolves an older cutoff", async () => {
  const cat = await catalog(ref("8"));
  const p = payload("4");
  p.arrivals = [{ occurrence_reference: ref("4"), occurred_at: "2026-10-02T10:00:04Z", clock_quality: "browser_observation", basis: "explicit_occurrence" }];
  await worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [org, connection, p, JSON.stringify([{ occurrence_reference: ref("4"), binding_id: cat.binding, route_reference: ref("9"), identifier_key_version: "v1" }])]);
  const cut = (await pool.query("select clock_timestamp()::text cut")).rows[0].cut;
  await pool.query("insert into agrelli_journey.page_versions(organization_id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,'v1','fixture.v2','2026-01-01')", [org, cat.site, cat.page, cat.binding, connection, ref("9")]);
  expect((await read(cut)).arrivals.find(a => a.route_reference === ref("9"))?.page_status).toBe("unknown_page");
  expect((await read()).arrivals.find(a => a.route_reference === ref("9"))?.page_status).toBe("resolved");
});
it("rejects cross-tenant bindings and foreign connection reads", async () => {
  const cat = await catalog();
  await expect(pool.query("insert into agrelli_journey.site_connection_bindings(organization_id,connection_id,site_id,version) values($1,$2,$3,'v1')", [org, foreignConnection, cat.site])).rejects.toMatchObject({ code: "23503" });
  await expect(worker("select agrelli_journey.source_facts_v1($1,$2,now())", [org, foreignConnection])).rejects.toMatchObject({ code: "42501" });
  await expect(pool.query("update agrelli_journey.sites set owner_key='changed' where organization_id=$1 and id=$2", [org, cat.site])).rejects.toMatchObject({ code: "55000" });
});
it("anon/authenticated/service_role cannot call internal functions or mutate catalog", async () => {
  for (const role of ["anon", "authenticated", "service_role"]) {
    const r = await pool.query("select has_function_privilege($1,'agrelli_journey.source_facts_v1(uuid,uuid,timestamptz)','EXECUTE') read,has_function_privilege($1,'agrelli_journey.publish_source_v1(uuid,uuid,jsonb,jsonb)','EXECUTE') write,has_table_privilege($1,'agrelli_journey.sites','INSERT') catalog", [role]);
    expect(r.rows[0]).toEqual({ read: false, write: false, catalog: false });
  }
});
it("does not pick a UUID when page validity overlaps, or certify an unconfigured clock", async () => {
  const cat = await catalog(ref("7"));
  await pool.query("insert into agrelli_journey.page_versions(organization_id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,'v1','fixture.overlap','2026-01-01')", [org, cat.site, cat.page, cat.binding, connection, ref("7")]);
  const p = payload("5");
  p.arrivals = [{ occurrence_reference: ref("5"), occurred_at: "2026-10-02T10:00:05Z", clock_quality: "browser_observation", basis: "explicit_occurrence" }];
  await worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [org, connection, p, JSON.stringify([{ occurrence_reference: ref("5"), binding_id: cat.binding, route_reference: ref("7"), identifier_key_version: "v1" }])]);
  expect((await read()).arrivals.find(a => a.route_reference === ref("7"))).toMatchObject({ page_status: "ambiguous_page", page_version_id: null });
  const binding = randomUUID();
  await pool.query("insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version) values($1,$2,$3,$4,'untrusted-clock')", [org, binding, connection, cat.site]);
  await pool.query("insert into agrelli_journey.page_versions(organization_id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,'v1','fixture.unknown-clock','2026-01-01')", [org, cat.site, cat.page, binding, connection, ref("6")]);
  const unknown = payload("6");
  unknown.arrivals = [{ occurrence_reference: ref("6"), occurred_at: "2026-10-02T10:00:06Z", clock_quality: "browser_observation", basis: "explicit_occurrence" }];
  await worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [org, connection, unknown, JSON.stringify([{ occurrence_reference: ref("6"), binding_id: binding, route_reference: ref("6"), identifier_key_version: "v1" }])]);
  expect((await read()).arrivals.find(a => a.route_reference === ref("6"))).toMatchObject({ page_status: "unknown_page", clock_domain: null, page_version_id: null });
});
it("distinguishes absent, single and conflicting historical identity references", async () => {
  const p = payload("7");
  p.extraction.projection.identity.push({ ...p.extraction.projection.identity[0]!, reference: ref("c") });
  const result = await ingest(p);
  const events = (await read()).events;
  expect(events.find(e => e.event_id === result.event_id)).toMatchObject({ identity_state: "ambiguous_identity", visitor_reference: null });
  expect(events.some(e => e.identity_state === "missing_identity" && e.visitor_reference === null)).toBe(true);
  expect(events.some(e => e.identity_state === "resolved" && e.visitor_reference === ref("b"))).toBe(true);
});

async function replaceVersion(predecessor: string, options: { id?: string; until?: string | null; revoked?: boolean; page?: string } = {}, executor = pool) {
  const id = options.id ?? randomUUID();
  await executor.query(`insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from,valid_to,supersedes_version_id,revoked)
    select organization_id,$2,site_id,coalesce($5::uuid,page_id),binding_id,connection_id,route_reference,identifier_key_version,'fixture.correction',valid_from,$3::timestamptz,id,$4
    from agrelli_journey.page_versions where organization_id=$1 and id=$6`, [org, id, options.until ?? null, options.revoked ?? false, options.page ?? null, predecessor]);
  return id;
}
it("closes an open version and provisions its next phase atomically, with historical cuts and correction chains", async () => {
  const cat = await catalog(ref("a"));
  const p = payload("8");
  p.arrivals = [{ occurrence_reference: ref("8"), occurred_at: "2026-10-02T10:00:08Z", clock_quality: "browser_observation", basis: "explicit_occurrence" }];
  await worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [org, connection, p, JSON.stringify([{ occurrence_reference: ref("8"), binding_id: cat.binding, route_reference: ref("a"), identifier_key_version: "v1" }])]);
  const oldCut = (await pool.query("select clock_timestamp()::text cut")).rows[0].cut;
  const client = await pool.connect();
  const next = randomUUID();
  try {
    await client.query("begin");
    await client.query(`insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from,valid_to,supersedes_version_id)
      select organization_id,$2,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,'fixture.closed',valid_from,'2026-10-02T10:00:00Z',id from agrelli_journey.page_versions where organization_id=$1 and id=$3`, [org, randomUUID(), cat.version]);
    await client.query("insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','fixture.next','2026-10-02T10:00:00Z')", [org, next, cat.site, cat.page, cat.binding, connection, ref("a")]);
    await client.query("commit");
  } catch (e) { await client.query("rollback"); throw e; } finally { client.release(); }
  const phaseCut = (await pool.query("select clock_timestamp()::text cut")).rows[0].cut;
  expect((await read(oldCut)).arrivals.find(a => a.route_reference === ref("a"))?.page_version_id).toBe(cat.version);
  expect((await read(phaseCut)).arrivals.find(a => a.route_reference === ref("a"))?.page_version_id).toBe(next);
  const newPage = randomUUID();
  await pool.query("insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1,$2,$3)", [org, cat.site, newPage]);
  const corrected = await replaceVersion(next, { page: newPage });
  expect((await read()).arrivals.find(a => a.route_reference === ref("a"))).toMatchObject({ page_status: "resolved", page_id: newPage, page_version_id: corrected });
  const correctionCut = (await pool.query("select clock_timestamp()::text cut")).rows[0].cut;
  const revoked = await replaceVersion(corrected, { revoked: true });
  expect((await read()).arrivals.find(a => a.route_reference === ref("a"))).toMatchObject({ page_status: "unknown_page", page_version_id: null });
  expect((await read(correctionCut)).arrivals.find(a => a.route_reference === ref("a"))?.page_version_id).toBe(corrected);
  expect((await read(phaseCut)).arrivals.find(a => a.route_reference === ref("a"))?.page_version_id).toBe(next);
  const restored = await replaceVersion(revoked);
  expect((await read()).arrivals.find(a => a.route_reference === ref("a"))?.page_version_id).toBe(restored);
});
it("rejects predecessor-before-existence, cycles, backdating, namespace crossing and concurrent forks", async () => {
  const cat = await catalog(ref("b"));
  const insert = (id: string, parent: string, binding = cat.binding, recorded?: string) => pool.query(`insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from,supersedes_version_id,recorded_at)
    values($1,$2,$3,$4,$5,$6,$7,'v1','fixture.negative','2026-01-01',$8,coalesce($9::timestamptz,clock_timestamp()))`, [org, id, cat.site, cat.page, binding, connection, ref("b"), parent, recorded ?? null]);
  await expect(insert(randomUUID(), randomUUID())).rejects.toMatchObject({ code: "23503" });
  const self = randomUUID();
  await expect(insert(self, self)).rejects.toMatchObject({ code: "23503" });
  await expect(insert(randomUUID(), cat.version, cat.binding, "2000-01-01T00:00:00Z")).rejects.toMatchObject({ code: "23514" });
  const different = await catalog(ref("b"));
  await expect(insert(randomUUID(), different.version)).rejects.toMatchObject({ code: "23503" });
  const attempts = await Promise.allSettled([replaceVersion(cat.version), replaceVersion(cat.version)]);
  expect(attempts.filter(a => a.status === "fulfilled")).toHaveLength(1);
  expect(attempts.filter(a => a.status === "rejected")).toHaveLength(1);
  expect((await pool.query("select count(*)::int n from agrelli_journey.page_versions where organization_id=$1 and supersedes_version_id=$2", [org, cat.version])).rows[0].n).toBe(1);
  await expect(pool.query("update agrelli_journey.page_versions set supersedes_version_id=id where organization_id=$1 and id=$2", [org, cat.version])).rejects.toMatchObject({ code: "55000" });
});
it("exposes divergent context digests sharing the same snapshot without raw", async () => {
  const p = payload("9");
  p.arrivals = [{ occurrence_reference: ref("9"), occurred_at: "2026-10-02T10:00:09Z", clock_quality: "browser_observation", basis: "explicit_occurrence", page_path: "/" }];
  const original = await ingest(p);
  p.arrivals[0]!.page_path = "/aplicacao-vsl-v2";
  await ingest(p);
  const contexts = (await read()).arrivals.filter(a => a.snapshot_id === original.snapshot_id);
  expect(contexts).toHaveLength(2);
  expect(new Set(contexts.map(c => c.context_digest)).size).toBe(2);
  expect(contexts.every(c => /^[a-f0-9]{64}$/.test(c.context_digest ?? ""))).toBe(true);
});
it("rolls back event/context publication on invalid page source while keeping the captured receipt", async () => {
  const p = payload("b", "f");
  const capture = (await worker("select public.agrelli_fingerprint_capture_360_v1($1,$2,$3) result", [org, connection, p])).rows[0].result;
  const captured = { ...p, receipt_id: capture.receipt_id, arrivals: [{ occurrence_reference: ref("f"), occurred_at: "2026-10-02T10:00:09Z", clock_quality: "browser_observation", basis: "explicit_occurrence" }] };
  await expect(worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [org, connection, captured, JSON.stringify([{ occurrence_reference: ref("f"), binding_id: randomUUID(), route_reference: ref("f"), identifier_key_version: "v1" }])])).rejects.toMatchObject({ code: "42501" });
  expect((await pool.query("select count(*)::int n from agrelli_identity.fingerprint_events where organization_id=$1 and event_reference=$2", [org, ref("b")])).rows[0].n).toBe(0);
  expect((await pool.query("select source_record_id from agrelli_source.ingestion_receipts where organization_id=$1 and id=$2", [org, capture.receipt_id])).rows[0].source_record_id).toBeNull();
  expect((await pool.query("select count(*)::int n from agrelli_journey.arrivals where organization_id=$1 and occurrence_reference=$2", [org, ref("f")])).rows[0].n).toBe(0);
});
it("excludes a snapshot whose source reception is after the knowledge cutoff", async () => {
  const p = payload("c", "d");
  const capture = (await worker("select public.agrelli_fingerprint_capture_360_v1($1,$2,$3) result", [org, connection, p])).rows[0].result;
  await pool.query("update agrelli_source.ingestion_receipts set received_at='2080-01-01' where organization_id=$1 and id=$2", [org, capture.receipt_id]);
  const result = (await worker("select public.agrelli_fingerprint_ingest_360_v1($1,$2,$3) result", [org, connection, { ...p, receipt_id: capture.receipt_id }])).rows[0].result;
  const cut = (await pool.query("select clock_timestamp()::text cut")).rows[0].cut;
  expect((await read(cut)).events.some(e => e.event_id === result.event_id)).toBe(false);
  expect((await read()).events.find(e => e.event_id === result.event_id)?.source_received_at).toContain("2080");
});
