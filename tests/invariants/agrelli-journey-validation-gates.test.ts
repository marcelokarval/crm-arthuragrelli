import { readJourneyEvidence } from "../../lib/agrelli/journey/analytics/evidence-store";
import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  readJourneyEpisodes,
  type JourneyEpisodeFunnel,
} from "../../lib/agrelli/journey/analytics/episodes";

import {
  createJourneyRun,
  readJourneyRun,
  replayJourneyRun,
  journeyStorageTransaction,
} from "../../lib/agrelli/journey/analytics/run-store";
import {
  JOURNEY_RETAINED_VERSIONS,
  type JourneyConfiguration,
} from "../../lib/agrelli/journey/analytics/configuration";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../../lib/agrelli/journey/analytics/investigator-contract";
import {
  createJourneyCursor,
  readJourneyCursor,
  type JourneyCursorBinding,
} from "../../lib/agrelli/journey/analytics/cursor-store";
import { analyticsPageKey } from "../../lib/agrelli/journey/analytics/contract";
import {
  formatUtcMicroseconds,
  parseUtcMicroseconds,
} from "../../lib/agrelli/journey/analytics/time";
import type { AnalyticsQuery } from "../../lib/agrelli/journey/analytics/contract";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({
  connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres`,
});
afterAll(async () => {
  await pool.end();
});
const ref = (v: string) => createHash("sha256").update(v).digest("hex");
const origin = parseUtcMicroseconds("2026-01-01T00:00:00Z");
const at = (hour: number, microseconds = 0) =>
  formatUtcMicroseconds(origin + BigInt(hour) * 3_600_000_000n + BigInt(microseconds));
async function worker(sql: string, values: unknown[] = []) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("set local role agrelli_worker");
    const out = await c.query(sql, values);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
async function fixture(existingOrganization?: string) {
  const org = existingOrganization ?? randomUUID(),
    funnel = randomUUID(),
    site = randomUUID(),
    binding = randomUUID();
  await pool.query(
    "insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic','Synthetic') on conflict(id) do nothing",
    [org, `episodes-${org}`],
  );
  const connection = (
    await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [
      org,
      ref(org),
      ref(site),
    ])
  ).rows[0].id as string;
  await pool.query(
    "insert into agrelli_journey.sites(organization_id,id,owner_key) values($1,$2,'fixture')",
    [org, site],
  );
  await pool.query(
    "insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1,$2,$3,$4,'fixture.v1','fixture.clock')",
    [org, binding, connection, site],
  );
  const pages = [];
  for (const name of ["A", "B", "target"]) {
    const page = randomUUID(),
      version = randomUUID();
    await pool.query(
      "insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1,$2,$3)",
      [org, site, page],
    );
    await pool.query(
      "insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','fixture.v1','2025-01-01')",
      [org, version, site, page, binding, connection, ref(name)],
    );
    pages.push({ site_id: site, page_id: page, page_version_id: version });
  }
  const policy = {
    version: "fixture.v1",
    window_ms: 86_400_000,
    interval: "half_open",
    reentry: "first_eligible_anchor",
    reach: "strictly_after_anchor",
    time_basis: "client_occurred_at",
    identity_scope: "organization_connection_technical_identity_funnel",
  } as const;
  const config: JourneyEpisodeFunnel = {
    organization_id: org,
    connection_id: connection,
    funnel_version_id: funnel,
    configuration_version: "fixture.v1",
    analytic_origin: at(-24),
    policy,
    entry_pages: [pages[0]!, pages[1]!],
    target_pages: [pages[2]!],
    known_history_gaps: [],
  };
  const query: AnalyticsQuery = {
    contract_version: "agrelli.journey.analytics.v1",
    connection_id: connection,
    funnel_version_id: funnel,
    cohort: { from: at(-24), to: at(120), timezone: "UTC" },
    as_of: "2090-01-01T00:00:00Z",
    knowledge_mode: "as_known",
    policy,
    entry_pages: config.entry_pages,
    target_pages: config.target_pages,
    attribution: "entry_client_declared",
    relation: "eventual_reach",
    filters: [],
  };
  const read = (q: AnalyticsQuery = query, cfg = config) =>
    readJourneyEpisodes({ query: worker }, org, q, { resolveFunnel: async () => cfg });
  async function publish(
    rows: { at: string; page?: string; occurrence?: string; clock?: string }[],
    event = randomUUID(),
    adapter = "fixture.v1",
    visitor = "visitor",
    publicationBinding = binding,
  ) {
    const payload = {
      contract_version: "fingerprint.ingest.360.v1",
      identifier_key_version: "v1",
      delivery_reference: ref(event + adapter),
      artifact: {
        ciphertext: Buffer.from("synthetic").toString("base64"),
        iv: Buffer.alloc(12).toString("base64"),
        auth_tag: Buffer.alloc(16).toString("base64"),
        key_version: "fixture",
        body_sha256: ref(event),
        byte_length: 9,
        body_fidelity: "semantic_json",
        api_format: "v4",
      },
      event: { event_reference: ref(event), visitor_reference: ref(visitor), occurred_at: at(0) },
      extraction: {
        adapter_version: adapter,
        schema_version: "fingerprint.extract.360.v1",
        coverage: [],
        projection: {
          identity: [
            {
              field: "visitor_id",
              source_path: "/identification/visitor_id",
              schema_path: "identification.visitor_id",
              availability: "available",
              reference: ref(visitor),
            },
          ],
        },
      },
      arrivals: rows.map((r, i) => ({
        occurrence_reference: ref(r.occurrence ?? `${event}-${i}`),
        occurred_at: r.at,
        clock_quality: r.clock ?? "browser_observation",
        basis: "explicit_occurrence",
        page_path: r.page === "B" ? "/aplicacao-vsl-v3" : "/aplicacao-vsl-v2",
      })),
    };
    const sources = rows.map((r, i) => ({
      occurrence_reference: payload.arrivals[i]!.occurrence_reference,
      binding_id: publicationBinding,
      route_reference: ref(r.page ?? "A"),
      identifier_key_version: "v1",
    }));
    const run = () =>
      worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4) result", [
        org,
        connection,
        payload,
        JSON.stringify(sources),
      ]);
    await run();
    return { run, payload, sources };
  }
  const stored: JourneyConfiguration = {
    ...config,
    retention: { version: "fixture.retention.v1", run_ttl_ms: 3600000, cursor_ttl_ms: 60000 },
    versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture.retention.v1" },
    labels: pages.map((page) => ({ page: analyticsPageKey(page), label: "Synthetic" })),
    investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
  };
  await pool.query(
    "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
    [org, funnel, connection, stored],
  );
  const dependencies = {
    authorize: async () => ({ organization_id: org }),
    connect: () => pool.connect(),
  };
  async function currentQuery() {
    return {
      ...query,
      as_of: (
        await pool.query(
          "select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') t",
        )
      ).rows[0].t as string,
    };
  }
  return {
    org,
    connection,
    config: stored,
    query,
    read,
    publish,
    binding,
    pages,
    dependencies,
    currentQuery,
  };
}
// Test-only instrumentation counts entries to the real full validator. Not timing evidence.
let validatorDefinition = "";
beforeAll(async () => {
  validatorDefinition = (
    await pool.query(
      "select pg_get_functiondef('agrelli_journey.read_retained_inputs_v1(uuid,uuid,text)'::regprocedure) d",
    )
  ).rows[0].d;
  await pool.query(
    "create table public.validation_calls(n integer); grant insert,select on public.validation_calls to agrelli_fingerprint_owner",
  );
  await pool.query(
    validatorDefinition.replace(
      /\bbegin\b/i,
      "begin\n insert into public.validation_calls values(1);",
    ),
  );
});

async function measured<T>(action: () => Promise<T>, expected: number) {
  await pool.query("truncate public.validation_calls");
  const result = await action();
  expect((await pool.query("select count(*)::int n from public.validation_calls")).rows[0].n).toBe(
    expected,
  );
  return result;
}
async function sample() {
  const f = await fixture();
  await f.publish([
    { at: at(0) },
    { at: at(1), page: "target" },
    { at: at(30) },
    { at: at(31), page: "target" },
    { at: at(60) },
  ]);
  const result = await createJourneyRun(await f.currentQuery(), f.dependencies);
  const run = result.run;
  const binding: JourneyCursorBinding = {
    run_id: run.run_id,
    fact_set_id: run.inputs.fact_set_id,
    fact_digest: run.inputs.digest,
    result_digest: run.result_digest,
    view: "episodes",
    selection_digest: "a".repeat(64),
    episode_id: null,
    ordering_version: "journey.keyset.v1",
    limit: 1,
  };
  return { ...f, result, run, binding };
}
it("public reads fully validate once; Q first/middle/last count3/4/3 and results remain replayable", async () => {
  const s = await sample();
  expect(await measured(() => readJourneyRun(s.run.run_id, s.dependencies), 1)).toEqual(s.result);
  expect(await replayJourneyRun(s.run.run_id, s.dependencies)).toEqual(s.result);
  const context = await measured(
    () => worker("select agrelli_journey.read_run_context_v1($1,$2) result", [s.org, s.run.run_id]),
    1,
  );
  expect(context.rows[0].result.result).toEqual(s.result);
  const request = {
    run_id: s.run.run_id,
    selection: { kind: "all" as const },
    limit: 1,
    cursor: null as string | null,
  };
  const first = await measured(() => readJourneyEvidence(request, s.dependencies), 3);
  expect(first.items).toHaveLength(1);
  expect(first.next_cursor).not.toBeNull();
  const middle = await measured(
    () => readJourneyEvidence({ ...request, cursor: first.next_cursor }, s.dependencies),
    4,
  );
  const last = await measured(
    () => readJourneyEvidence({ ...request, cursor: middle.next_cursor }, s.dependencies),
    3,
  );
  expect(last.next_cursor).toBeNull();
  const all = await measured(
    () => readJourneyEvidence({ ...request, limit: 100 }, s.dependencies),
    2,
  );
  expect([...first.items, ...middle.items, ...last.items]).toEqual(all.items);
});
it("owner-only composition denies forged content; every data-returning RPC rejects tampered facts", async () => {
  const s = await sample();
  const cursor = await createJourneyCursor(s.binding, ["synthetic"], s.dependencies);
  await expect(
    worker("select agrelli_journey.validate_run_record_v1($1,$2,$3,$4,$5)", [
      s.org,
      s.run.run_id,
      s.run.inputs.fact_set_id,
      s.run.inputs.digest,
      {},
    ]),
  ).rejects.toMatchObject({ code: "42501" });
  for (const role of ["public", "anon", "authenticated", "service_role", "agrelli_worker"]) {
    const acl = await pool.query(
      "select has_function_privilege($1,'agrelli_journey.validate_run_record_v1(uuid,uuid,uuid,text,jsonb)','execute') allowed",
      [role],
    );
    expect(acl.rows[0].allowed).toBe(false);
  }
  await pool.query(
    "update agrelli_journey.analytics_fact_sets set content=content||'{\"tampered\":true}'::jsonb where organization_id=$1 and id=$2",
    [s.org, s.run.inputs.fact_set_id],
  );
  for (const sql of [
    "select agrelli_journey.read_run_v1($1,$2)",
    "select agrelli_journey.read_run_context_v1($1,$2)",
  ])
    await expect(worker(sql, [s.org, s.run.run_id])).rejects.toThrow("unavailable");
  await expect(readJourneyCursor(cursor.cursor, s.binding, s.dependencies)).rejects.toThrow(
    "unavailable",
  );
  await expect(createJourneyCursor(s.binding, ["synthetic"], s.dependencies)).rejects.toThrow(
    "unavailable",
  );
});
it("gates return only boolean, reject changed binds/tenant and perform zero full validations", async () => {
  const s = await sample();
  const c = await createJourneyCursor(s.binding, ["synthetic"], s.dependencies);
  const hash = ref(c.cursor);
  const args = [
    s.org,
    s.run.run_id,
    s.run.inputs.fact_set_id,
    s.run.inputs.digest,
    s.run.result_digest,
  ];
  const sql = "select agrelli_journey.check_run_live_v1($1,$2,$3,$4,$5) valid";
  expect((await measured(() => worker(sql, args), 0)).rows).toEqual([{ valid: true }]);
  expect(
    (
      await measured(
        () =>
          worker("select agrelli_journey.check_cursor_live_v1($1,$2,$3) valid", [
            s.org,
            hash,
            s.binding,
          ]),
        0,
      )
    ).rows,
  ).toEqual([{ valid: true }]);
  await expect(worker(sql, [randomUUID(), ...args.slice(1)])).rejects.toThrow("run_expired");
  await expect(worker(sql, [...args.slice(0, 4), "0".repeat(64)])).rejects.toThrow("unavailable");
  await expect(
    worker("select agrelli_journey.check_cursor_live_v1($1,$2,$3)", [
      s.org,
      hash,
      { ...s.binding, limit: 2 },
    ]),
  ).rejects.toThrow("invalid_cursor");
});
it("validated fact locks block concurrent updates and purge until transaction ends", async () => {
  const s = await sample(),
    c = await pool.connect(),
    other = await pool.connect();
  try {
    await c.query("begin isolation level repeatable read");
    await c.query("set local role agrelli_worker");
    await c.query("select agrelli_journey.read_run_v1($1,$2)", [s.org, s.run.run_id]);
    await other.query("begin");
    await other.query("set local lock_timeout='100ms'");
    await expect(
      other.query(
        "update agrelli_journey.analytics_fact_sets set content=content where organization_id=$1 and id=$2",
        [s.org, s.run.inputs.fact_set_id],
      ),
    ).rejects.toMatchObject({ code: "55P03" });
    await other.query("rollback");
    await other.query("begin");
    await other.query("set local lock_timeout='100ms'");
    await expect(
      other.query(
        "delete from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",
        [s.org, s.run.inputs.fact_set_id],
      ),
    ).rejects.toMatchObject({ code: "55P03" });
  } finally {
    await other.query("rollback");
    other.release();
    await c.query("rollback");
    c.release();
  }
  expect(await readJourneyRun(s.run.run_id, s.dependencies)).toEqual(s.result);
});
it("fresh guard crossing TTL refuses final gate and rolls back action effects", async () => {
  const s = await sample();
  await pool.query(
    "update agrelli_journey.analytics_runs set expires_at=clock_timestamp()+interval '200 milliseconds' where organization_id=$1 and id=$2",
    [s.org, s.run.run_id],
  );
  await pool.query(
    "update agrelli_journey.analytics_runs set result=jsonb_set(result,'{run,expires_at}',to_jsonb(agrelli_journey.retained_time_v1(expires_at))) where organization_id=$1 and id=$2",
    [s.org, s.run.run_id],
  );
  let guards = 0;
  await expect(
    journeyStorageTransaction(
      {
        ...s.dependencies,
        authorize: async () => {
          if (++guards === 2) await pool.query("select pg_sleep(0.25)");
          return { organization_id: s.org };
        },
      },
      async (c, org, retention) => {
        const result = (
          await c.query("select agrelli_journey.read_run_v1($1,$2) result", [org, s.run.run_id])
        ).rows[0]?.result as typeof s.result;
        retention.retainRun(result.run);
        await c.query("select agrelli_journey.create_cursor_v1($1,$2,$3,$4)", [
          org,
          "e".repeat(64),
          s.binding,
          JSON.stringify(["rollback"]),
        ]);
      },
    ),
  ).rejects.toThrow("run_expired");
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_cursors where organization_id=$1",
        [s.org],
      )
    ).rows[0].n,
  ).toBe(0);
});
it("owner purge skips a validated locked factset and removes it after release", async () => {
  const s = await sample();
  await pool.query(
    "update agrelli_journey.analytics_fact_sets set expires_at=clock_timestamp()+interval '250 milliseconds' where organization_id=$1 and id=$2",
    [s.org, s.run.inputs.fact_set_id],
  );
  await pool.query(
    "update agrelli_journey.analytics_runs r set expires_at=f.expires_at,result=jsonb_set(jsonb_set(r.result,'{run,expires_at}',to_jsonb(agrelli_journey.retained_time_v1(f.expires_at))),'{run,inputs,facts_expires_at}',to_jsonb(agrelli_journey.retained_time_v1(f.expires_at))) from agrelli_journey.analytics_fact_sets f where r.organization_id=$1 and r.id=$2 and f.organization_id=r.organization_id and f.id=r.fact_set_id",
    [s.org, s.run.run_id],
  );
  const c = await pool.connect();
  try {
    await c.query("begin isolation level repeatable read");
    await c.query("set local role agrelli_worker");
    await c.query("select agrelli_journey.read_run_v1($1,$2)", [s.org, s.run.run_id]);
    await pool.query("select pg_sleep(0.3)");
    await pool.query("select agrelli_journey.purge_retained_v1()");
    expect(
      (
        await pool.query(
          "select count(*)::int n from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",
          [s.org, s.run.inputs.fact_set_id],
        )
      ).rows[0].n,
    ).toBe(1);
  } finally {
    await c.query("rollback");
    c.release();
  }
  await pool.query("select agrelli_journey.purge_retained_v1()");
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",
        [s.org, s.run.inputs.fact_set_id],
      )
    ).rows[0].n,
  ).toBe(0);
});
