import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import { createSavedViewStore } from "../../lib/agrelli/journey/saved-views/store";
import { createGoldenFixture } from "../../lib/agrelli/journey/analytics/golden-fixture";
import { JOURNEY_RETAINED_VERSIONS } from "../../lib/agrelli/journey/analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../../lib/agrelli/journey/analytics/investigator-contract";
import { analyticsPageKey } from "../../lib/agrelli/journey/analytics/contract";
import { SAVED_VIEW_CONTRACT_VERSION } from "../../lib/agrelli/journey/saved-views/contract";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({
  connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres`,
});
afterAll(() => pool.end());
async function worker(sql: string, values: unknown[] = []) {
  const c = await pool.connect();
  try {
    await c.query("begin isolation level repeatable read");
    await c.query("set local role agrelli_worker");
    const result = await c.query(sql, values);
    await c.query("commit");
    return result;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
async function fixture(limits = true) {
  const org = randomUUID(),
    actor = randomUUID(),
    session = randomUUID();
  await pool.query(
    "insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic','Synthetic')",
    [org, `saved-${org}`],
  );
  const connection = (
    await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [
      org,
      "a".repeat(64),
      "b".repeat(64),
    ])
  ).rows[0].id;
  const run = createGoldenFixture().result.run;
  const query = { ...run.query, connection_id: connection, funnel_version_id: randomUUID() };
  const cfg = {
    organization_id: org,
    connection_id: connection,
    funnel_version_id: query.funnel_version_id,
    configuration_version: "fixture.v1",
    analytic_origin: run.inputs.anchor_replay.partition_origin,
    policy: query.policy,
    entry_pages: query.entry_pages,
    target_pages: query.target_pages,
    known_history_gaps: [],
    retention: { version: "fixture.v1", run_ttl_ms: 10000, cursor_ttl_ms: 1000 },
    versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture.v1" },
    labels: [...query.entry_pages, ...query.target_pages].map((p) => ({
      page: analyticsPageKey(p),
      label: "Sintético",
    })),
    investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
  };
  await pool.query(
    "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
    [org, query.funnel_version_id, connection, JSON.stringify(cfg)],
  );
  if (limits)
    await pool.query(
      "insert into agrelli_journey.saved_view_limits(organization_id,configuration_version,max_pending_reservations,max_pending_operations,max_views) values($1,'fixture.v1',2,3,2)",
      [org],
    );
  const identity = { organization_id: org, actor_id: actor, session_id: session };
  const deps = { freshHuman: async () => identity, connect: () => pool.connect() };
  const store = createSavedViewStore(deps);
  const content = {
    action: "create" as const,
    definition: {
      kind: "saved_view" as const,
      contract_version: SAVED_VIEW_CONTRACT_VERSION,
      name: "Sintética",
      query,
    },
  };
  return { org, actor, session, identity, deps, store, content };
}
const issueSql = "select agrelli_journey.saved_view_issue_v1($1,$2,$3,$4::jsonb) result";
it("salva, retry exato, reopen independente run, grant/revoke e exclusão eliminam recibos", async () => {
  const f = await fixture(),
    op = await f.store.issue(f.content);
  expect((await f.store.list("pending", { limit: 50, after: null })).items).toHaveLength(1);
  const receipt = await f.store.commit(op.operation_id, f.content);
  expect(await f.store.commit(op.operation_id, f.content)).toEqual(receipt);
  expect((await f.store.readView(receipt.object_id)).definition).toEqual(f.content.definition);
  const grant = {
    action: "grant" as const,
    object_id: receipt.object_id,
    base_revision: 1,
    grant: {
      operations: ["update" as const],
      valid_from: "2020-01-01T00:00:00Z",
      valid_until: "2090-01-01T00:00:00Z",
      max_applications: 2,
    },
  };
  const go = await f.store.issue(grant),
    gr = await f.store.commit(go.operation_id, grant);
  expect(
    (await f.store.listGrants(receipt.object_id, { limit: 50, after: null })).items[0],
  ).toMatchObject({ grant_id: gr.grant_id, consumed: 0, state: "active" });
  const revoke = {
    action: "revoke" as const,
    object_id: receipt.object_id,
    base_revision: 1,
    grant_id: gr.grant_id!,
  };
  const ro = await f.store.issue(revoke);
  await f.store.commit(ro.operation_id, revoke);
  expect(
    (await f.store.listGrants(receipt.object_id, { limit: 50, after: null })).items[0]?.state,
  ).toBe("revoked");
  const del = { action: "delete" as const, object_id: receipt.object_id, base_revision: 1 };
  const d = await f.store.issue(del);
  await f.store.commit(d.operation_id, del);
  await expect(f.store.commit(op.operation_id, f.content)).rejects.toThrow("not_found");
  for (const table of [
    "saved_views",
    "saved_view_versions",
    "saved_view_grants",
    "saved_view_operations",
  ])
    expect(
      (
        await pool.query(
          `select count(*)::int n from agrelli_journey.${table} where organization_id=$1`,
          [f.org],
        )
      ).rows[0].n,
    ).toBe(0);
});
it("pending conta futuro objeto uma vez, é recuperável e descartável", async () => {
  const f = await fixture(),
    a = await f.store.issue(f.content),
    b = await f.store.issue(f.content);
  await expect(f.store.issue(f.content)).rejects.toThrow("limit_exceeded");
  await f.store.commit(a.operation_id, f.content);
  await f.store.commit(b.operation_id, f.content);
  expect((await f.store.list("views", { limit: 50, after: null })).items).toHaveLength(2);
  const g = await fixture(),
    p = await g.store.issue(g.content);
  await g.store.discard(p.operation_id);
  await expect(g.store.commit(p.operation_id, g.content)).rejects.toThrow("not_found");
  expect((await g.store.issue(g.content)).operation_id).not.toBe(p.operation_id);
});
it("scope owner/tenant, ID não emitido, conteúdo divergente e CAS falham", async () => {
  const f = await fixture(),
    op = await f.store.issue(f.content);
  await expect(f.store.commit(randomUUID(), f.content)).rejects.toThrow("not_found");
  await expect(
    f.store.commit(op.operation_id, {
      ...f.content,
      definition: { ...f.content.definition, name: "Outro" },
    }),
  ).rejects.toThrow("operation_conflict");
  for (const identity of [
    { ...f.identity, actor_id: randomUUID() },
    { ...f.identity, organization_id: randomUUID() },
  ]) {
    const other = createSavedViewStore({ ...f.deps, freshHuman: async () => identity });
    await expect(other.readOperation(op.operation_id)).rejects.toThrow("not_found");
  }
  const r = await f.store.commit(op.operation_id, f.content);
  const del = { action: "delete" as const, object_id: r.object_id, base_revision: 2 };
  const d = await f.store.issue(del);
  await expect(f.store.commit(d.operation_id, del)).rejects.toThrow("version_conflict");
});
it("sem capacidade configurada emissão indisponível e RPC worker rejeita null/tipos/código", async () => {
  const f = await fixture(false);
  await expect(f.store.issue(f.content)).rejects.toThrow("unavailable");
  const g = await fixture();
  for (const key of ["knowledge_mode", "as_of"]) {
    const bad = {
      ...g.content,
      definition: {
        ...g.content.definition,
        query: { ...g.content.definition.query, [key]: null },
      },
    };
    await expect(
      worker(issueSql, [g.org, g.actor, g.session, JSON.stringify(bad)]),
    ).rejects.toThrow();
  }
  for (const cohort of [
    { ...g.content.definition.query.cohort, from: null },
    { ...g.content.definition.query.cohort, to: null },
    { ...g.content.definition.query.cohort, timezone: "not-a-timezone" },
  ])
    await expect(
      worker(issueSql, [
        g.org,
        g.actor,
        g.session,
        JSON.stringify({
          ...g.content,
          definition: { ...g.content.definition, query: { ...g.content.definition.query, cohort } },
        }),
      ]),
    ).rejects.toThrow();
  await expect(
    worker(issueSql, [
      g.org,
      g.actor,
      g.session,
      JSON.stringify({ ...g.content, sql: "select 1" }),
    ]),
  ).rejects.toThrow();
});
it("reautorização revogada após SQL desfaz emissão; grant expira no gate final", async () => {
  const f = await fixture();
  let calls = 0;
  const revoked = createSavedViewStore({
    ...f.deps,
    freshHuman: async () => {
      if (++calls > 1) throw new Error("forbidden");
      return f.identity;
    },
  });
  await expect(revoked.issue(f.content)).rejects.toThrow("forbidden");
  expect((await f.store.list("pending", { limit: 50, after: null })).items).toHaveLength(0);
  const p = await f.store.issue(f.content),
    r = await f.store.commit(p.operation_id, f.content);
  const content = {
    action: "grant" as const,
    object_id: r.object_id,
    base_revision: 1,
    grant: {
      operations: ["update" as const],
      valid_from: "2020-01-01T00:00:00Z",
      valid_until: new Date(Date.now() + 500).toISOString(),
      max_applications: 1,
    },
  };
  const op = await f.store.issue(content);
  let c = 0;
  const slow = createSavedViewStore({
    ...f.deps,
    freshHuman: async () => {
      if (++c === 2) await new Promise((resolve) => setTimeout(resolve, 600));
      return f.identity;
    },
  });
  await expect(slow.commit(op.operation_id, content)).rejects.toThrow("grant_expired");
  expect((await f.store.listGrants(r.object_id, { limit: 50, after: null })).items).toHaveLength(0);
});
it("RR concorrente de capacidade não ultrapassa quota", async () => {
  const f = await fixture();
  await pool.query(
    "update agrelli_journey.saved_view_limits set max_pending_reservations=1,max_views=1 where organization_id=$1",
    [f.org],
  );
  const values = [f.org, f.actor, f.session, JSON.stringify(f.content)];
  const results = await Promise.allSettled([worker(issueSql, values), worker(issueSql, values)]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect((await f.store.list("pending", { limit: 50, after: null })).items).toHaveLength(1);
});
it("privilégios privados, sem IA apply ou FK para run/conversa", async () => {
  for (const role of ["anon", "authenticated", "service_role", "agrelli_worker"])
    for (const privilege of ["SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE"])
      expect(
        (
          await pool.query("select has_table_privilege($1,'agrelli_journey.saved_views',$2) ok", [
            role,
            privilege,
          ])
        ).rows[0].ok,
      ).toBe(false);
  for (const role of ["anon", "authenticated", "service_role"])
    expect(
      (
        await pool.query(
          "select has_function_privilege($1,'agrelli_journey.saved_view_issue_v1(uuid,uuid,uuid,jsonb)','EXECUTE') ok",
          [role],
        )
      ).rows[0].ok,
    ).toBe(false);
  expect(
    (
      await pool.query(
        "select count(*)::int n from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_class dest on dest.oid=c.confrelid where t.relname like 'saved_view%' and dest.relname in ('analytics_runs','analytics_fact_sets','analytics_conversations')",
      )
    ).rows[0].n,
  ).toBe(0);
  expect(
    (
      await pool.query(
        "select count(*)::int n from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='agrelli_journey' and p.proname='saved_view_apply_v1'",
      )
    ).rows[0].n,
  ).toBe(0);
});

it("purge analítico não elimina definição ou recibos e versões não aceitam UPDATE", async () => {
  const f = await fixture(),
    op = await f.store.issue(f.content),
    r = await f.store.commit(op.operation_id, f.content);
  const fact = randomUUID(),
    run = randomUUID();
  await pool.query(
    "insert into agrelli_journey.analytics_fact_sets(organization_id,id,configuration_id,content,digest,created_at,expires_at) values($1,$2,$3,'{}',$4,'2020-01-01','2020-01-02')",
    [f.org, fact, f.content.definition.query.funnel_version_id, "c".repeat(64)],
  );
  await pool.query(
    "insert into agrelli_journey.analytics_runs(organization_id,id,fact_set_id,result,digest,created_at,expires_at) values($1,$2,$3,'{}',$4,'2020-01-01','2020-01-02')",
    [f.org, run, fact, "d".repeat(64)],
  );
  await pool.query("select agrelli_journey.purge_retained_v1()");
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_runs where organization_id=$1",
        [f.org],
      )
    ).rows[0].n,
  ).toBe(0);
  expect((await f.store.readView(r.object_id)).definition).toEqual(f.content.definition);
  expect((await f.store.readOperation(op.operation_id)).receipt).toEqual(r);
  await expect(
    pool.query(
      "update agrelli_journey.saved_view_versions set definition='{}' where organization_id=$1",
      [f.org],
    ),
  ).rejects.toThrow();
});
it("discard/commit concorrentes linearizam sem ressuscitar ID", async () => {
  const f = await fixture(),
    op = await f.store.issue(f.content);
  const results = await Promise.allSettled([
    worker("select agrelli_journey.saved_view_discard_v1($1,$2,$3)", [
      f.org,
      f.actor,
      op.operation_id,
    ]),
    worker("select agrelli_journey.saved_view_commit_v1($1,$2,$3,$4,$5::jsonb)", [
      f.org,
      f.actor,
      f.session,
      op.operation_id,
      JSON.stringify(f.content),
    ]),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const row = await pool.query(
    "select state from agrelli_journey.saved_view_operations where organization_id=$1 and id=$2",
    [f.org, op.operation_id],
  );
  if (row.rowCount === 0)
    await expect(f.store.commit(op.operation_id, f.content)).rejects.toThrow("not_found");
  else expect(row.rows[0].state).toBe("committed");
});
it("delete/revoke e emissões concorrentes preservam exclusão e quotas", async () => {
  const f = await fixture(),
    op = await f.store.issue(f.content),
    view = await f.store.commit(op.operation_id, f.content);
  const grant = {
    action: "grant" as const,
    object_id: view.object_id,
    base_revision: 1,
    grant: {
      operations: ["revert" as const],
      valid_from: "2020-01-01T00:00:00Z",
      valid_until: "2090-01-01T00:00:00Z",
      max_applications: 1,
    },
  };
  const gi = await f.store.issue(grant),
    gr = await f.store.commit(gi.operation_id, grant);
  const revoke = {
      action: "revoke" as const,
      object_id: view.object_id,
      base_revision: 1,
      grant_id: gr.grant_id!,
    },
    del = { action: "delete" as const, object_id: view.object_id, base_revision: 1 };
  const ri = await f.store.issue(revoke),
    di = await f.store.issue(del);
  const results = await Promise.allSettled([
    worker("select agrelli_journey.saved_view_commit_v1($1,$2,$3,$4,$5::jsonb)", [
      f.org,
      f.actor,
      f.session,
      ri.operation_id,
      JSON.stringify(revoke),
    ]),
    worker("select agrelli_journey.saved_view_commit_v1($1,$2,$3,$4,$5::jsonb)", [
      f.org,
      f.actor,
      f.session,
      di.operation_id,
      JSON.stringify(del),
    ]),
  ]);
  expect(results.filter((r) => r.status === "fulfilled").length).toBeGreaterThanOrEqual(1);
  const exists = (
    await pool.query("select 1 from agrelli_journey.saved_views where organization_id=$1", [f.org])
  ).rowCount;
  if (exists) await f.store.commit(di.operation_id, del);
  await expect(f.store.commit(ri.operation_id, revoke)).rejects.toThrow("not_found");
});

it.runIf(process.env.T11_GENERATE_TYPES === "true")(
  "official cached typegen preserves existing schema objects",
  async () => {
    const { execFileSync } = await import("node:child_process");
    const { readFileSync, writeFileSync } = await import("node:fs");
    const ts = await import("typescript");
    const name = `${process.env.TEST_DB_CONTAINER}-types`;
    const args = [
      "run",
      "--rm",
      "--pull=never",
      "--name",
      name,
      "--network",
      `container:${process.env.TEST_DB_CONTAINER}`,
      "-e",
      "PG_META_DB_HOST=127.0.0.1",
      "-e",
      "PG_META_DB_PORT=5432",
      "-e",
      "PG_META_DB_NAME=inv_baseline",
      "-e",
      "PG_META_DB_USER=postgres",
      "-e",
      "PG_META_DB_PASSWORD=postgres",
      "-e",
      "PG_META_DB_SSL_MODE=disable",
      "-e",
      "PG_META_GENERATE_TYPES=typescript",
      "-e",
      "PG_META_GENERATE_TYPES_INCLUDED_SCHEMAS=public,agrelli_analytics,agrelli_identity,agrelli_journey,agrelli_source,application,integration",
      "-e",
      "PG_META_GENERATE_TYPES_DETECT_ONE_TO_ONE_RELATIONSHIPS=true",
      "public.ecr.aws/supabase/postgres-meta:v0.99.0",
    ];
    const generated = execFileSync("docker", args, {
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
      timeout: 60000,
    });
    function objects(source: string) {
      const tree = ts.createSourceFile("database.types.ts", source, ts.ScriptTarget.Latest, true);
      const out = new Set<string>();
      const db = tree.statements.find(
        (n) => ts.isTypeAliasDeclaration(n) && n.name.text === "Database",
      );
      if (!db || !ts.isTypeAliasDeclaration(db) || !ts.isTypeLiteralNode(db.type))
        throw new Error("typegen_invalid");
      for (const schema of db.type.members) {
        if (!ts.isPropertySignature(schema) || !schema.type || !ts.isTypeLiteralNode(schema.type))
          continue;
        for (const family of schema.type.members) {
          if (!ts.isPropertySignature(family) || !family.type || !ts.isTypeLiteralNode(family.type))
            continue;
          if (
            !["Tables", "Views", "Functions"].includes(
              family.name.getText(tree).replaceAll('"', ""),
            )
          )
            continue;
          for (const entry of family.type.members)
            if (ts.isPropertySignature(entry))
              out.add(
                `${schema.name.getText(tree)}/${family.name.getText(tree)}/${entry.name.getText(tree)}`,
              );
        }
      }
      return out;
    }
    const previous = objects(readFileSync("lib/database.types.ts", "utf8")),
      next = objects(generated);
    expect([...previous].filter((k) => !next.has(k))).toEqual([]);
    expect([...next].some((k) => k.endsWith("/saved_view_operations"))).toBe(true);
    writeFileSync("lib/database.types.ts", generated);
  },
);

it("SQL worker respeita origem analítica e rejects grant null sem confiar no schema TS", async () => {
  const f = await fixture();
  const invalid = {
    ...f.content,
    definition: {
      ...f.content.definition,
      query: {
        ...f.content.definition.query,
        cohort: {
          ...f.content.definition.query.cohort,
          from: "2000-01-01T00:00:00Z",
          to: "2000-01-02T00:00:00Z",
        },
      },
    },
  };
  await expect(
    worker(issueSql, [f.org, f.actor, f.session, JSON.stringify(invalid)]),
  ).rejects.toThrow("invalid_query");
  const op = await f.store.issue(f.content),
    v = await f.store.commit(op.operation_id, f.content);
  for (const key of ["valid_from", "valid_until", "max_applications", "operations"]) {
    const content = {
      action: "grant",
      object_id: v.object_id,
      base_revision: 1,
      grant: {
        operations: ["update"],
        valid_from: "2020-01-01T00:00:00Z",
        valid_until: "2090-01-01T00:00:00Z",
        max_applications: 1,
        [key]: null,
      },
    };
    await expect(
      worker(issueSql, [f.org, f.actor, f.session, JSON.stringify(content)]),
    ).rejects.toThrow("invalid_query");
  }
});

it("worker rejeita coerção textual em campaign key_version e demais strings", async () => {
  const f = await fixture();
  const predicate = {
    field: "campaign.reference",
    operator: "eq",
    value: "a".repeat(64),
    key_version: "fixture.v1",
    provenance: "client_declared",
  };
  const content = (pred: unknown) => ({
    ...f.content,
    definition: {
      ...f.content.definition,
      query: {
        ...f.content.definition.query,
        filters: [{ scope: "entry", correlation: "same_arrival_snapshot", predicates: [pred] }],
      },
    },
  });
  for (const key_version of [123, true, false, {}, [], null]) {
    await expect(
      worker(issueSql, [
        f.org,
        f.actor,
        f.session,
        JSON.stringify(content({ ...predicate, key_version })),
      ]),
    ).rejects.toThrow("invalid_query");
  }
  for (const [key, value] of [
    ["provenance", 123],
    ["value", 123],
    ["field", 123],
    ["operator", true],
  ] as const)
    await expect(
      worker(issueSql, [
        f.org,
        f.actor,
        f.session,
        JSON.stringify(content({ ...predicate, [key]: value })),
      ]),
    ).rejects.toThrow("invalid_query");
  const valid = await f.store.issue(content(predicate));
  expect((await f.store.readOperation(valid.operation_id)).content).toEqual(content(predicate));
  const viewReservation = await f.store.issue(f.content),
    view = await f.store.commit(viewReservation.operation_id, f.content);
  await expect(
    worker(issueSql, [
      f.org,
      f.actor,
      f.session,
      JSON.stringify({
        action: "revoke",
        object_id: view.object_id,
        base_revision: 1,
        grant_id: 123,
      }),
    ]),
  ).rejects.toThrow("invalid_query");
});

it("worker exige string JSON para UUIDs antes do cast PostgreSQL permissivo", async () => {
  const f = await fixture();
  const numericJSON = (input: unknown) =>
    JSON.stringify(input).replace('"NUMERIC_UUID"', "11111111111111111111111111111111");
  const op = await f.store.issue(f.content),
    view = await f.store.commit(op.operation_id, f.content);
  for (const key of ["object_id", "grant_id"]) {
    const body = {
      action: "revoke",
      object_id: view.object_id,
      base_revision: 1,
      grant_id: "10000000-0000-4000-8000-000000000001",
      [key]: "NUMERIC_UUID",
    };
    await expect(worker(issueSql, [f.org, f.actor, f.session, numericJSON(body)])).rejects.toThrow(
      "invalid_query",
    );
  }
  for (const key of ["funnel_version_id", "connection_id"]) {
    const body = {
      ...f.content,
      definition: {
        ...f.content.definition,
        query: { ...f.content.definition.query, [key]: "NUMERIC_UUID" },
      },
    };
    await expect(worker(issueSql, [f.org, f.actor, f.session, numericJSON(body)])).rejects.toThrow(
      "invalid_query",
    );
  }
});
