/** C1 preparação. PG somente após revisão e autorização do root/slot oficial. */
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import pg from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import { ingestFingerprint360, fingerprint360Reference } from "../../lib/agrelli/fingerprint/360/ingest";
import { PostgresFingerprint360Repository } from "../../lib/agrelli/fingerprint/360/postgres";
import { analyticsPageKey, type AnalyticsQuery } from "../../lib/agrelli/journey/analytics/contract";
import { JOURNEY_RETAINED_VERSIONS, type JourneyConfiguration } from "../../lib/agrelli/journey/analytics/configuration";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../../lib/agrelli/journey/analytics/investigator-contract";
import {
  COMPONENTS_CAPTURE_PATH, COMPONENTS_SOURCE_PATH, COMPONENTS_ORACLE_SQL, COMPONENTS_ORACLE_ENVELOPE_SQL,
  COMPONENTS_V1_ROWS_SQL, COMPONENTS_SHARING_SQL, componentDigest, componentsRoot, componentsExperimentSql, type ComponentKind,
} from "../fixtures/agrelli-journey-components-experiment";
import { performanceCohort, performanceDeliveries, performanceIngressInput, PERFORMANCE_PAGES, type PerformanceDelivery, type PerformanceOptions } from "../fixtures/agrelli-journey-performance";

if (!process.env.TEST_DB_CONTAINER) throw new Error("official test:db harness required");
const enabled = process.env.T07_COMPONENTS_EXPERIMENT === "1";
const pool = new pg.Pool({ host: "127.0.0.1", port: Number(process.env.TEST_DB_PORT), user: "postgres", password: "postgres", database: "postgres", max: 3, statement_timeout: 10000, connectionTimeoutMillis: 5000, options: "-c lock_timeout=5000" });
const c2Reports: Record<string, unknown>[] = [];
const frozenPaths = [COMPONENTS_SOURCE_PATH, COMPONENTS_CAPTURE_PATH, "tests/fixtures/agrelli-journey-components-experiment.ts", "tests/fixtures/agrelli-journey-components-experiment.test.ts", "tests/invariants/agrelli-journey-components-experiment.test.ts", "docs/agrelli/jornada-aquisicao/T07-COMPONENTES-EXPERIMENTO.md", "vitest.config.ts", "vitest.db.config.ts", "scripts/check-test-env-isolation.mjs"];
let hashesBefore: Record<string, string> = {};
const fileHashes = () => Object.fromEntries(frozenPaths.map(p => [p, createHash("sha256").update(readFileSync(p)).digest("hex")]));
afterAll(async () => {
  await pool.end();
  if (!enabled || !c2Reports.length) return;
  const after = fileHashes(), stable = JSON.stringify(after) === JSON.stringify(hashesBefore);
  const directory = "docs/agrelli/jornada-aquisicao/artifacts/t07";
  mkdirSync(directory, { recursive: true });
  writeFileSync(`${directory}/c2-components-${new Date().toISOString().replace(/[:.]/g, "-")}.json`, JSON.stringify({
    experiment: "C2-finite-retained-semantics", arrivals_per_fixture: 24, no_performance_claim: true,
    source_hashes_before: hashesBefore, source_hashes_after: after, stable, cases: c2Reports,
    cleanup: "official harness teardown and individual resource readback belong to root execution receipt",
  }, null, 4) + "\n");
  expect(stable, "C2 frozen sources changed during execution").toBe(true);
});
beforeAll(async () => {
  if (!enabled) return;
  if (process.env.TEST_LOAD_LOCAL_ENV !== "false") throw new Error("explicit_no_local_environment_required");
  hashesBefore = fileHashes();
  await pool.query(componentsExperimentSql(readFileSync(COMPONENTS_SOURCE_PATH, "utf8"), readFileSync(COMPONENTS_CAPTURE_PATH, "utf8")));
});
const test = enabled ? it : it.skip;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
interface Manifest { fact_set_id: string; digest: string; created_at: string; expires_at: string; configuration: unknown }
async function capture(c: pg.PoolClient, org: string, q: AnalyticsQuery): Promise<Manifest> {
  return (await c.query("select c1_components_harness.capture($1,$2,$3) result", [org, q.funnel_version_id, q])).rows[0].result as Manifest;
}
async function read(c: pg.PoolClient, org: string, m: Manifest) {
  return (await c.query("select * from c1_components_harness.read_rows($1,$2,$3)", [org, m.fact_set_id, m.digest])).rows;
}
async function rejected(c: pg.PoolClient, sql: string, args: unknown[], error: string) {
  await c.query("savepoint negative");
  try { await expect(c.query(sql, args)).rejects.toThrow(error); }
  finally { await c.query("rollback to savepoint negative"); await c.query("release savepoint negative"); }
}
async function configure(settings: { deferRevisions?: boolean; runTtlMs?: number } = {}) {
  const options: PerformanceOptions = { seed: "c1", arrivals: 24, identities: 1, distribution: "long_chain", revisionEvery: 3, replayEvery: 5 };
  const org = randomUUID(), site = randomUUID(), binding = randomUUID(), funnel = randomUUID();
  const keys = { encryptionKey: new Uint8Array(32).fill(31), identifierKey: new Uint8Array(32).fill(47), encryptionKeyVersion: "t07.synthetic.v1", identifierKeyVersion: "v1" };
  const c = await pool.connect();
  try {
    await c.query("insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic C1','Synthetic C1')", [org, `c1-${org}`]);
    const connection = (await c.query("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [org, sha(org), sha(site)])).rows[0].id as string;
    const scope = { organizationId: org, connectionId: connection };
    await c.query("insert into agrelli_journey.sites(organization_id,id,owner_key) values($1,$2,'c1-synthetic')", [org, site]);
    await c.query("insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1,$2,$3,$4,'t07.v1','t07.synthetic.clock')", [org, binding, connection, site]);
    const pages = [];
    for (const route of Object.values(PERFORMANCE_PAGES)) {
      const page = { site_id: site, page_id: randomUUID(), page_version_id: randomUUID() };
      await c.query("insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1,$2,$3)", [org, site, page.page_id]);
      await c.query("insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','t07.v1','1999-01-01')", [org, page.page_version_id, site, page.page_id, binding, connection, fingerprint360Reference(scope, keys, "arrival_route", route)]);
      pages.push(page);
    }
    const policy = { version: "t07.v1", window_ms: 86_400_000, interval: "half_open", reentry: "first_eligible_anchor", reach: "strictly_after_anchor", time_basis: "client_occurred_at", identity_scope: "organization_connection_technical_identity_funnel" } as const;
    const config: JourneyConfiguration = {
      organization_id: org, connection_id: connection, funnel_version_id: funnel, configuration_version: "t07.v1",
      analytic_origin: "1999-01-01T00:00:00.000000Z", policy, entry_pages: pages.slice(0, 2), target_pages: [pages[2]!], known_history_gaps: [],
      retention: { version: "t07.synthetic.retention.v1", run_ttl_ms: settings.runTtlMs ?? 3600000, cursor_ttl_ms: Math.min(600000, settings.runTtlMs ?? 3600000) },
      versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "t07.synthetic.retention.v1" },
      labels: pages.map(p => ({ page: analyticsPageKey(p), label: "Synthetic C1" })), investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
    };
    await c.query("insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)", [org, funnel, connection, config]);
    const repo = new PostgresFingerprint360Repository(c, "v1");
    const pending: PerformanceDelivery[] = [];
    for (const delivery of performanceDeliveries(options)) {
      if (settings.deferRevisions && delivery.revision > 0) { pending.push(delivery); continue; }
      const result = await ingestFingerprint360(repo, performanceIngressInput(delivery, { ...scope, ...keys }, binding));
      expect(result.status).toBe("processed");
    }
    const known = (await c.query("select agrelli_journey.retained_time_v1(clock_timestamp()) t")).rows[0].t as string;
    const query: AnalyticsQuery = { contract_version: "agrelli.journey.analytics.v1", connection_id: connection, funnel_version_id: funnel, cohort: performanceCohort(options), as_of: known, knowledge_mode: "as_known", policy, entry_pages: config.entry_pages, target_pages: config.target_pages, attribution: "entry_client_declared", relation: "eventual_reach", filters: [] };
    return { org, query, config, pages, pending, binding, scope, keys };
  } finally { c.release(); }
}

test("C1 relational capture preserves complete V1 multisets/order and independent PG/JS hashes", async () => {
  const f = await configure(), c = await pool.connect();
  try {
    await c.query("begin isolation level repeatable read");
    const v1 = (await c.query("select agrelli_journey.capture_inputs_v1($1,$2,$3) result", [f.org, f.query.funnel_version_id, f.query])).rows[0].result as Manifest;
    const envelope = (await c.query("select agrelli_journey.read_retained_inputs_v1($1,$2,$3) doc", [f.org, v1.fact_set_id, v1.digest])).rows[0].doc;
    const m = await capture(c, f.org, f.query);
    const oracle = (await c.query(COMPONENTS_ORACLE_SQL, [envelope, f.org, m.fact_set_id, m.digest])).rows[0];
    expect(oracle).toMatchObject({ missing: "0", extra: "0", ordered_missing: "0", ordered_extra: "0" });
    expect(oracle.expected_count).toBe(oracle.actual_count);
    const rows = (await c.query("select r.kind,r.ordinal::int,r.payload::text canonical,c1_components_harness.component_digest($1,r.kind,r.payload) digest from c1_components_harness.read_rows($1,$2,$3) r order by r.kind collate \"C\",r.ordinal", [f.org, m.fact_set_id, m.digest])).rows as { kind: ComponentKind; ordinal: number; canonical: string; digest: string }[];
    for (const row of rows) expect(componentDigest(f.org, row.kind, row.canonical)).toBe(row.digest);
    expect(componentsRoot(rows)).toBe(m.digest);
    const restored = (await c.query(COMPONENTS_ORACLE_ENVELOPE_SQL, [f.org, m.fact_set_id, m.digest])).rows[0].envelope;
    expect((await c.query(COMPONENTS_V1_ROWS_SQL, [restored])).rows).toEqual((await c.query(COMPONENTS_V1_ROWS_SQL, [envelope])).rows);
    // Eliminar uma observação do oracle precisa acusar diferença, sem tocar C.
    const damaged = structuredClone(envelope) as { observations: unknown[] };
    expect(damaged.observations.length).toBeGreaterThan(0); damaged.observations.pop();
    expect((await c.query(COMPONENTS_ORACLE_SQL, [damaged, f.org, m.fact_set_id, m.digest])).rows[0].extra).toBe("1");
    const reused = await capture(c, f.org, f.query);
    expect(reused).toEqual(m);
    await c.query("rollback");
    expect((await c.query("select count(*) n from c1_components_harness.fact_sets where organization_id=$1", [f.org])).rows[0].n).toBe("0");
    expect((await c.query("select count(*) n from c1_components_harness.components where organization_id=$1", [f.org])).rows[0].n).toBe("0");
  } finally { await c.query("rollback"); c.release(); }
}, 120000);

async function committedCapture(c: pg.PoolClient, org: string, query: AnalyticsQuery) {
  await c.query("begin isolation level repeatable read");
  try { const m = await capture(c, org, query); await c.query("commit"); return m; }
  catch (error) { await c.query("rollback"); throw error; }
}
async function oracle(c: pg.PoolClient, org: string, query: AnalyticsQuery, m: Manifest) {
  const v1 = (await c.query("select agrelli_journey.capture_inputs_v1($1,$2,$3) result", [org, query.funnel_version_id, query])).rows[0].result as Manifest;
  const envelope = (await c.query("select agrelli_journey.read_retained_inputs_v1($1,$2,$3) doc", [org, v1.fact_set_id, v1.digest])).rows[0].doc;
  const counts = (await c.query(COMPONENTS_ORACLE_SQL, [envelope, org, m.fact_set_id, m.digest])).rows[0];
  expect(counts).toMatchObject({ missing: "0", extra: "0", ordered_missing: "0", ordered_extra: "0" });
  expect(counts.expected_count).toBe(counts.actual_count);
  return counts;
}
test("C2 committed revisions preserve historical knowledge and share physical components", async () => {
  const f = await configure({ deferRevisions: true }), c = await pool.connect();
  try {
    const initial = await committedCapture(c, f.org, f.query);
    await c.query("begin isolation level repeatable read");
    const initialRows = await read(c, f.org, initial);
    const initialOracle = await oracle(c, f.org, f.query, initial);
    await c.query("commit");
    expect(f.pending).toHaveLength(8);
    const repo = new PostgresFingerprint360Repository(c, "v1");
    for (const delivery of f.pending)
      expect((await ingestFingerprint360(repo, performanceIngressInput(delivery, { ...f.scope, ...f.keys }, f.binding))).status).toBe("processed");
    // The old knowledge cut keeps the original snapshot despite later publication.
    expect(await committedCapture(c, f.org, f.query)).toEqual(initial);
    const asOf = (await c.query("select agrelli_journey.retained_time_v1(clock_timestamp()) t")).rows[0].t as string;
    const newQuery = { ...f.query, as_of: asOf }, current = await committedCapture(c, f.org, newQuery);
    expect(current.digest).not.toBe(initial.digest);
    await c.query("begin isolation level repeatable read");
    expect(await read(c, f.org, initial)).toEqual(initialRows);
    const currentOracle = await oracle(c, f.org, newQuery, current);
    const sharing = (await c.query(COMPONENTS_SHARING_SQL, [f.org, initial.fact_set_id, current.fact_set_id])).rows[0];
    expect(sharing.shared_components).toBeGreaterThan(0);
    expect(sharing.physical_rows).toBe(sharing.union_components);
    expect(sharing.physical_rows).toBeLessThan(sharing.a_members + sharing.b_members);
    // Each factset retains its own full member multiset, even when storage is shared.
    expect(sharing.a_members).toBe(Number(initialOracle.actual_count));
    expect(sharing.b_members).toBe(Number(currentOracle.actual_count));
    expect(sharing.unreferenced_components).toBe(0);
    await c.query("commit");
    const successor = randomUUID();
    await c.query("insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,supersedes_version_id,catalog_version,valid_from) select organization_id,$2,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,id,'c2.v2',valid_from from agrelli_journey.page_versions where organization_id=$1 and id=$3", [f.org, successor, f.pages[0]!.page_version_id]);
    const nextFunnel = randomUUID(), nextPages = [{ ...f.pages[0]!, page_version_id: successor }, f.pages[1]!];
    const configuration = { ...f.config, funnel_version_id: nextFunnel, configuration_version: "c2.v2", entry_pages: nextPages, labels: [...nextPages, f.pages[2]!].map(page => ({ page: analyticsPageKey(page), label: "Synthetic C2" })) };
    await c.query("insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)", [f.org, nextFunnel, f.scope.connectionId, configuration]);
    const latestKnown = (await c.query("select agrelli_journey.retained_time_v1(clock_timestamp()) t")).rows[0].t as string;
    const latestQuery = { ...newQuery, funnel_version_id: nextFunnel, entry_pages: nextPages, as_of: latestKnown };
    const latest = await committedCapture(c, f.org, latestQuery);
    await c.query("begin isolation level repeatable read");
    const latestOracle = await oracle(c, f.org, latestQuery, latest);
    expect(await read(c, f.org, initial)).toEqual(initialRows);
    expect(latest.configuration).toEqual(configuration);
    expect((await read(c, f.org, latest)).some(row => row.kind === "page_catalog" && row.payload.id === successor)).toBe(true);
    await c.query("commit");
    c2Reports.push({ case: "committed_revisions_and_catalog_configuration", state: "passed", arrivals: 24, later_revisions: f.pending.length, initialOracle, currentOracle, latestOracle, sharing, old_retained_unchanged: true });
  } finally { await c.query("rollback"); c.release(); }
}, 120000);

test("C2 competing RR captures fail closed; explicit new transaction reuses original TTL", async () => {
  const f = await configure(), first = await pool.connect(), second = await pool.connect();
  try {
    await first.query("begin isolation level repeatable read");
    await second.query("begin isolation level repeatable read");
    await first.query("select pg_current_snapshot()"); await second.query("select pg_current_snapshot()");
    const m = await capture(first, f.org, f.query);
    // This is a bounded concurrency counterexample inside one sequential task.
    const competing = capture(second, f.org, f.query).then(value => ({ value, code: null }), (error: unknown) => ({ value: null, code: (error as { code?: string }).code }));
    await first.query("commit");
    const conflict = await competing;
    expect(["40001", "23505"]).toContain(conflict.code);
    await second.query("rollback");
    const reused = await committedCapture(second, f.org, f.query);
    expect(reused).toEqual(m);
    expect((await second.query("select count(*) n from c1_components_harness.fact_sets where organization_id=$1", [f.org])).rows[0].n).toBe("1");
    c2Reports.push({ case: "competing_rr", state: "passed", conflict_code: conflict.code, explicit_new_transaction: true, original_ttl_preserved: true });
  } finally { await first.query("rollback"); await second.query("rollback"); first.release(); second.release(); }
}, 120000);

test("C2 natural expiration never renews retained content", async () => {
  const f = await configure({ runTtlMs: 5000 }), c = await pool.connect();
  try {
    const m = await committedCapture(c, f.org, f.query);
    expect(await committedCapture(c, f.org, f.query)).toEqual(m);
    await c.query("select pg_sleep(greatest(0,extract(epoch from $1::timestamptz-clock_timestamp()))+0.02)", [m.expires_at]);
    await c.query("begin isolation level repeatable read");
    await rejected(c, "select * from c1_components_harness.read_rows($1,$2,$3)", [f.org, m.fact_set_id, m.digest], "run_expired");
    await rejected(c, "select c1_components_harness.capture($1,$2,$3)", [f.org, f.query.funnel_version_id, f.query], "run_expired");
    await c.query("commit");
    expect((await c.query("select agrelli_journey.retained_time_v1(expires_at) expiry from c1_components_harness.fact_sets where organization_id=$1 and id=$2", [f.org, m.fact_set_id])).rows[0].expiry).toBe(m.expires_at);
    c2Reports.push({ case: "natural_expiry", state: "passed", fixture_ttl_ms: 5000, no_expiry_update: true, no_ttl_renewal: true });
  } finally { await c.query("rollback"); c.release(); }
}, 120000);

test("C1 frozen catalogs, tenant binding, corruption, duplicate membership and original expiry fail closed", async () => {
  const f = await configure(), c = await pool.connect();
  try {
    await c.query("begin isolation level repeatable read");
    const m = await capture(c, f.org, f.query), original = await read(c, f.org, m);
    await c.query("savepoint catalog_change");
    await c.query("update agrelli_source.field_catalog set filterable=not filterable where dimension='device' and field='os'");
    expect(await read(c, f.org, m)).toEqual(original);
    const changed = await capture(c, f.org, f.query);
    expect(changed.digest).not.toBe(m.digest);
    expect(await read(c, f.org, m)).toEqual(original);
    await c.query("rollback to savepoint catalog_change"); await c.query("release savepoint catalog_change");
    await rejected(c, "select * from c1_components_harness.read_rows($1,$2,$3)", [randomUUID(), m.fact_set_id, m.digest], "run_expired");
    await rejected(c, "select * from c1_components_harness.read_rows($1,$2,$3)", [f.org, m.fact_set_id, "0".repeat(64)], "unavailable");
    await rejected(c, "update c1_components_harness.components set payload=payload||'{\"tamper\":true}'::jsonb where organization_id=$1 and kind='event'", [f.org], "c1_immutable_component");
    await c.query("savepoint omitted");
    await c.query("delete from c1_components_harness.members where organization_id=$1 and fact_set_id=$2 and kind='observation' and ordinal=1", [f.org, m.fact_set_id]);
    await rejected(c, "select * from c1_components_harness.read_rows($1,$2,$3)", [f.org, m.fact_set_id, m.digest], "unavailable");
    await c.query("rollback to savepoint omitted"); await c.query("release savepoint omitted");
    await c.query("savepoint multiplicity");
    await c.query("insert into c1_components_harness.members select organization_id,fact_set_id,kind,(select max(ordinal)+1 from c1_components_harness.members where organization_id=$1 and fact_set_id=$2 and kind='observation'),component_digest from c1_components_harness.members where organization_id=$1 and fact_set_id=$2 and kind='observation' and ordinal=1", [f.org, m.fact_set_id]);
    await rejected(c, "select * from c1_components_harness.read_rows($1,$2,$3)", [f.org, m.fact_set_id, m.digest], "unavailable");
    await c.query("rollback to savepoint multiplicity"); await c.query("release savepoint multiplicity");
    await c.query("update c1_components_harness.fact_sets set expires_at=clock_timestamp() where organization_id=$1 and id=$2", [f.org, m.fact_set_id]);
    await rejected(c, "select c1_components_harness.capture($1,$2,$3)", [f.org, f.query.funnel_version_id, f.query], "run_expired");
    await rejected(c, "select * from c1_components_harness.read_rows($1,$2,$3)", [f.org, m.fact_set_id, m.digest], "run_expired");
  } finally { await c.query("rollback"); c.release(); }
}, 120000);
