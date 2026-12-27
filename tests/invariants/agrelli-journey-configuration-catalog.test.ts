import { randomUUID, createHash } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import { listJourneyConfigurations } from "../../lib/agrelli/journey/analytics/configuration-catalog";
import { JOURNEY_RETAINED_VERSIONS } from "../../lib/agrelli/journey/analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../../lib/agrelli/journey/analytics/investigator-contract";
import { createGoldenFixture } from "../../lib/agrelli/journey/analytics/golden-fixture";
import { analyticsPageKey } from "../../lib/agrelli/journey/analytics/contract";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({
  connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres`,
});
afterAll(async () => {
  await pool.end();
});
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
async function tenant() {
  const org = randomUUID();
  await pool.query(
    "insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic','Synthetic')",
    [org, org],
  );
  const connection = (
    await pool.query("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [
      org,
      digest(org),
      digest(org + "site"),
    ])
  ).rows[0].id as string;
  const deps = { authorize: async () => ({ organization_id: org }), connect: () => pool.connect() };
  async function add(id = randomUUID(), delta: Record<string, unknown> = {}) {
    const run = createGoldenFixture().result.run;
    const q = run.query;
    const cfg = {
      organization_id: org,
      connection_id: connection,
      funnel_version_id: id,
      configuration_version: "synthetic.v1",
      analytic_origin: run.inputs.anchor_replay.partition_origin,
      policy: q.policy,
      entry_pages: q.entry_pages,
      target_pages: q.target_pages,
      known_history_gaps: [],
      retention: { version: "synthetic.v1", run_ttl_ms: 1000, cursor_ttl_ms: 100 },
      versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "synthetic.v1" },
      investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
      labels: [...q.entry_pages, ...q.target_pages].map((p, i) => ({
        page: analyticsPageKey(p),
        label: i === 0 ? "Entrada A" : i === 1 ? "Entrada B" : "Alvo",
      })),
      ...delta,
    };
    await pool.query(
      "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
      [org, id, connection, cfg],
    );
    return cfg;
  }
  return { org, connection, deps, add };
}
async function raw(org: string, limit: number | null, after: string | null = null) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("set local role agrelli_worker");
    return (
      await c.query("select agrelli_journey.list_configurations_v1($1,$2,$3) result", [
        org,
        limit,
        after,
      ])
    ).rows[0].result;
  } finally {
    await c.query("rollback");
    c.release();
  }
}
it("empty tenant is distinct from failure and catalog pagination is bounded/stable", async () => {
  const f = await tenant();
  expect(await listJourneyConfigurations({ limit: 50, after: null }, f.deps)).toEqual({
    items: [],
    next_after: null,
  });
  const ids = Array.from({ length: 51 }, () => randomUUID()).sort();
  for (const id of [...ids].reverse()) await f.add(id);
  const first = await listJourneyConfigurations({ limit: 50, after: null }, f.deps);
  expect(first.items.map((x) => x.funnel_version_id)).toEqual(ids.slice(0, 50));
  expect(first.next_after).toBe(ids[49]);
  const last = await listJourneyConfigurations({ limit: 50, after: first.next_after }, f.deps);
  expect(last.items.map((x) => x.funnel_version_id)).toEqual(ids.slice(50));
  expect(last.next_after).toBeNull();
  expect(first.items[0]).toMatchObject({
    entry_labels: ["Entrada A", "Entrada B"],
    target_labels: ["Alvo"],
  });
  expect(Object.keys(first.items[0]!).sort()).toEqual([
    "configuration_version",
    "connection_id",
    "entry_labels",
    "funnel_version_id",
    "target_labels",
  ]);
});
it("isolates tenants and foreign after is only an ordering bound", async () => {
  const a = await tenant(),
    b = await tenant();
  await a.add();
  const other = await b.add();
  const all = await listJourneyConfigurations({ limit: 1, after: null }, a.deps);
  expect(all.items).toHaveLength(1);
  expect(all.items[0]!.connection_id).toBe(a.connection);
  const bounded = await listJourneyConfigurations(
    { limit: 1, after: other.funnel_version_id },
    a.deps,
  );
  expect(
    bounded.items.every(
      (x) => x.connection_id === a.connection && x.funnel_version_id > other.funnel_version_id,
    ),
  ).toBe(true);
});
it("SQL rejects invalid limit and missing tenant; worker has only execute", async () => {
  const f = await tenant();
  for (const n of [null, 0, 51, -1]) await expect(raw(f.org, n)).rejects.toThrow("invalid_query");
  await expect(raw(null as never, 1)).rejects.toThrow("invalid_query");
  const acl = (
    await pool.query(
      "select has_function_privilege('agrelli_worker','agrelli_journey.list_configurations_v1(uuid,integer,uuid)','EXECUTE') worker,has_table_privilege('agrelli_worker','agrelli_journey.analytics_configurations','SELECT') table_read,has_function_privilege('anon','agrelli_journey.list_configurations_v1(uuid,integer,uuid)','EXECUTE') anon,has_function_privilege('authenticated','agrelli_journey.list_configurations_v1(uuid,integer,uuid)','EXECUTE') authenticated,has_function_privilege('service_role','agrelli_journey.list_configurations_v1(uuid,integer,uuid)','EXECUTE') service",
    )
  ).rows[0];
  expect(acl).toEqual({
    worker: true,
    table_read: false,
    anon: false,
    authenticated: false,
    service: false,
  });
  const def = (
    await pool.query(
      "select p.prosecdef,r.rolname,r.rolcanlogin,r.rolbypassrls from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_roles r on r.oid=p.proowner where n.nspname='agrelli_journey' and p.proname='list_configurations_v1'",
    )
  ).rows[0];
  expect(def).toEqual({
    prosecdef: true,
    rolname: "agrelli_fingerprint_owner",
    rolcanlogin: false,
    rolbypassrls: false,
  });
});
it("missing, duplicate and wrong-version label keys fail instead of inventing labels", async () => {
  const q = createGoldenFixture().result.run.query;
  for (const labels of [
    [],
    [
      { page: analyticsPageKey(q.entry_pages[0]!), label: "A" },
      { page: analyticsPageKey(q.entry_pages[0]!), label: "B" },
    ],
    [...q.entry_pages, ...q.target_pages].map((p) => ({
      page: analyticsPageKey({ ...p, page_version_id: randomUUID() }),
      label: "Wrong",
    })),
  ]) {
    const f = await tenant();
    await f.add(undefined, { labels });
    await expect(raw(f.org, 1)).rejects.toThrow("unavailable");
  }
});
it("unsupported descriptors and malformed full configuration remain unavailable", async () => {
  const f = await tenant();
  await f.add(undefined, {
    versions: { ...JOURNEY_RETAINED_VERSIONS, engine: "unknown", retention: "synthetic.v1" },
  });
  await expect(raw(f.org, 1)).rejects.toThrow("unavailable");
  const g = await tenant();
  await g.add(undefined, {
    known_history_gaps: [{ from: "invalid", to: null, reason: "retention" }],
  });
  await expect(listJourneyConfigurations({ limit: 1, after: null }, g.deps)).rejects.toThrow(
    "unavailable",
  );
});
it("same label text is preserved independently for each configured page", async () => {
  const f = await tenant(),
    q = createGoldenFixture().result.run.query;
  await f.add(undefined, {
    labels: [...q.entry_pages, ...q.target_pages].map((p) => ({
      page: analyticsPageKey(p),
      label: "Same",
    })),
  });
  expect(
    (await listJourneyConfigurations({ limit: 1, after: null }, f.deps)).items[0],
  ).toMatchObject({ entry_labels: ["Same", "Same"], target_labels: ["Same"] });
});
