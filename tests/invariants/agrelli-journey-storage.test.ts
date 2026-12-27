import {
  ingestFingerprint360,
  fingerprint360Reference,
} from "../../lib/agrelli/fingerprint/360/ingest";
import { PostgresFingerprint360Repository } from "../../lib/agrelli/fingerprint/360/postgres";
import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import {
  readJourneyEpisodes,
  type JourneyEpisodeFunnel,
} from "../../lib/agrelli/journey/analytics/episodes";

import {
  createJourneyRun,
  readJourneyRun,
  replayJourneyRun,
  journeyStorageTransaction,
  retainedRunParameters,
} from "../../lib/agrelli/journey/analytics/run-store";
import { JOURNEY_FINALIZE_SQL } from "../../lib/agrelli/journey/analytics/storage-query";
import { captureJourneyInputs } from "../../lib/agrelli/journey/analytics/fact-set-store";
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

it("atomic retained run, original replay and factset reuse without renewed expiry", async () => {
  const f = await fixture();
  await f.publish([{ at: at(0) }, { at: at(1), page: "target" }]);
  const q = await f.currentQuery();
  const a = await createJourneyRun(q, f.dependencies),
    b = await createJourneyRun(q, f.dependencies);
  expect(a.totals).toMatchObject({ episodes_total: 1, matured_reached: 1 });
  expect(a.coverage.observations).toBe("unknown");
  expect(b.run.inputs).toEqual(a.run.inputs);
  expect(b.run.expires_at).toBe(a.run.expires_at);
  expect(await readJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
  expect(await replayJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
  const next = await f.publish([{ at: at(30) }], randomUUID(), "fixture.v2");
  await next.run();
  expect(await replayJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
  expect(
    (await createJourneyRun(await f.currentQuery(), f.dependencies)).totals.episodes_total,
  ).toBe(2);
});
it("failed finalization rolls back factset and never creates run", async () => {
  const f = await fixture(),
    q = await f.currentQuery();
  await expect(
    journeyStorageTransaction(f.dependencies, async (c, org) => {
      await captureJourneyInputs(c, org, q);
      throw new Error("unavailable");
    }),
  ).rejects.toThrow("unavailable");
  expect(
    (
      await pool.query(
        "select count(*) n from agrelli_journey.analytics_fact_sets where organization_id=$1",
        [f.org],
      )
    ).rows[0].n,
  ).toBe("0");
});
it("tenant isolation and execute-only private surface including purge", async () => {
  const f = await fixture(),
    other = await fixture();
  const a = await createJourneyRun(await f.currentQuery(), f.dependencies);
  await expect(readJourneyRun(a.run.run_id, other.dependencies)).rejects.toThrow("not_found");
  await expect(worker("select * from agrelli_journey.analytics_fact_sets")).rejects.toMatchObject({
    code: "42501",
  });
  await expect(worker("select agrelli_journey.purge_retained_v1()")).rejects.toMatchObject({
    code: "42501",
  });
  for (const role of ["anon", "authenticated", "service_role"]) {
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query(`set local role ${role}`);
      await expect(
        c.query("select agrelli_journey.read_run_v1($1,$2)", [f.org, a.run.run_id]),
      ).rejects.toMatchObject({ code: "42501" });
    } finally {
      await c.query("rollback");
      c.release();
    }
  }
  const tables = (
    await pool.query(
      "select relrowsecurity,relforcerowsecurity from pg_class where oid in ('agrelli_journey.analytics_fact_sets'::regclass,'agrelli_journey.analytics_runs'::regclass,'agrelli_journey.analytics_cursors'::regclass)",
    )
  ).rows;
  expect(tables).toHaveLength(3);
  expect(tables.every((t) => t.relrowsecurity && t.relforcerowsecurity)).toBe(true);
});
it("cursor hash binding, tenant/selection/limit tamper and expiration", async () => {
  const f = await fixture(),
    a = await createJourneyRun(await f.currentQuery(), f.dependencies);
  const b: JourneyCursorBinding = {
    run_id: a.run.run_id,
    fact_set_id: a.run.inputs.fact_set_id,
    fact_digest: a.run.inputs.digest,
    result_digest: a.run.result_digest,
    view: "episodes",
    selection_digest: ref("all"),
    episode_id: null,
    ordering_version: "journey.keyset.v1",
    limit: 10,
  };
  const c = await createJourneyCursor(
    b,
    ["2026-01-01T00:00:00.000001Z", randomUUID()],
    f.dependencies,
  );
  expect((await readJourneyCursor(c.cursor, b, f.dependencies)).last_key).toHaveLength(2);
  await expect(readJourneyCursor(c.cursor, { ...b, limit: 11 }, f.dependencies)).rejects.toThrow(
    "invalid_cursor",
  );
  await expect(
    readJourneyCursor(c.cursor, { ...b, selection_digest: ref("other") }, f.dependencies),
  ).rejects.toThrow("invalid_cursor");
  const stored = (
    await pool.query(
      "select handle_hash,binding from agrelli_journey.analytics_cursors where organization_id=$1",
      [f.org],
    )
  ).rows[0];
  expect(stored.handle_hash).toBe(ref(c.cursor));
  expect(JSON.stringify(stored)).not.toContain(c.cursor);
  await pool.query(
    "update agrelli_journey.analytics_cursors set created_at=clock_timestamp()-interval '2 second',expires_at=clock_timestamp()-interval '1 microsecond' where organization_id=$1",
    [f.org],
  );
  await expect(readJourneyCursor(c.cursor, b, f.dependencies)).rejects.toThrow("cursor_expired");
});
it("fact corruption and incompatible stored descriptors fail closed", async () => {
  const f = await fixture(),
    a = await createJourneyRun(await f.currentQuery(), f.dependencies);
  await pool.query(
    "update agrelli_journey.analytics_fact_sets set content=jsonb_set(content,'{storage_version}','\"unsupported\"') where organization_id=$1",
    [f.org],
  );
  await expect(readJourneyRun(a.run.run_id, f.dependencies)).rejects.toThrow("unavailable");
  await pool.query(
    "update agrelli_journey.analytics_fact_sets set digest=encode(extensions.digest(content::text,'sha256'),'hex') where organization_id=$1",
    [f.org],
  );
  await expect(replayJourneyRun(a.run.run_id, f.dependencies)).rejects.toThrow("unavailable");
});
it("expiry at microsecond precision, parent lock prevents concurrent purge", async () => {
  const f = await fixture(),
    a = await createJourneyRun(await f.currentQuery(), f.dependencies),
    c = await pool.connect();
  try {
    await c.query("begin isolation level repeatable read");
    await c.query("set local role agrelli_worker");
    await c.query("select agrelli_journey.read_run_v1($1,$2)", [f.org, a.run.run_id]);
    // A competing writer cannot change or purge the locked parent.
    const other = await pool.connect();
    try {
      await other.query("begin");
      await other.query("set local lock_timeout='50ms'");
      await expect(
        other.query(
          "update agrelli_journey.analytics_fact_sets set expires_at=created_at+interval '1 microsecond' where organization_id=$1",
          [f.org],
        ),
      ).rejects.toMatchObject({ code: "55P03" });
    } finally {
      await other.query("rollback");
      other.release();
    }
  } finally {
    await c.query("rollback");
    c.release();
  }
  await pool.query(
    "update agrelli_journey.analytics_fact_sets set expires_at=created_at+interval '1 microsecond' where organization_id=$1",
    [f.org],
  );
  await expect(readJourneyRun(a.run.run_id, f.dependencies)).rejects.toThrow("run_expired");
  expect(
    Number((await pool.query("select agrelli_journey.purge_retained_v1() n")).rows[0].n),
  ).toBeGreaterThanOrEqual(1);
  expect(
    (
      await pool.query(
        "select count(*) n from agrelli_journey.analytics_fact_sets where organization_id=$1",
        [f.org],
      )
    ).rows[0].n,
  ).toBe("0");
});
it("original observations survive newer extraction and withheld state remains available", async () => {
  const f = await fixture();
  const p = await f.publish([{ at: at(0) }]);
  const source = await worker(
    "select agrelli_journey.source_facts_v1($1,$2,clock_timestamp()) result",
    [f.org, f.connection],
  );
  const snap = source.rows[0].result.events[0].snapshot_id;
  await pool.query(
    'update agrelli_source.extraction_runs set coverage=\'[{"path":"/device","disposition":"restricted_only"}]\' where organization_id=$1',
    [f.org],
  );
  await pool.query(
    "insert into agrelli_identity.device_observations(organization_id,snapshot_id,field,source_path,schema_path,availability,value,ordinal,applicability) values($1,$2,'device','/device','device','available',null,990,'unknown')",
    [f.org, snap],
  );
  const q = {
    ...(await f.currentQuery()),
    filters: [
      {
        scope: "entry",
        correlation: "same_arrival_snapshot",
        predicates: [{ field: "device.device", operator: "state", value: "available" }],
      },
    ],
  } as AnalyticsQuery;
  const a = await createJourneyRun(q, f.dependencies);
  expect(a.totals.episodes_total).toBe(1);
  const retained = (
    await pool.query(
      "select content from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",
      [f.org, a.run.inputs.fact_set_id],
    )
  ).rows[0].content;
  expect(retained.observations.find((o: { field: string }) => o.field === "device")).toMatchObject({
    availability: "available",
    value: null,
    projection: "withheld",
    reference: null,
    source_format: "v4",
    coverage: [{ schema_path: "device", disposition: "restricted_only", reason: null }],
  });
  p.payload.extraction.adapter_version = "fixture.v2";
  await worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [
    f.org,
    f.connection,
    p.payload,
    JSON.stringify(p.sources),
  ]);
  expect(await replayJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
  const eq = {
    ...q,
    filters: [
      {
        scope: "entry",
        correlation: "same_arrival_snapshot",
        predicates: [{ field: "device.device", operator: "eq", value: "desktop" }],
      },
    ],
  } as AnalyticsQuery;
  expect((await createJourneyRun(eq, f.dependencies)).totals.episodes_total).toBe(0);
});
it("snapshot transaction is required and corrupted integrity cannot finalize", async () => {
  const f = await fixture(),
    q = await f.currentQuery();
  await expect(
    worker("select agrelli_journey.capture_inputs_v1($1,$2,$3)", [
      f.org,
      f.config.funnel_version_id,
      q,
    ]),
  ).rejects.toThrow("snapshot_required");
  await expect(
    journeyStorageTransaction(f.dependencies, async (c, org) => {
      const m = await captureJourneyInputs(c, org, q);
      await c.query("select agrelli_journey.finalize_run_v1($1,$2,$3,$4,$5)", [
        org,
        m.fact_set_id,
        m.digest,
        { run_id: randomUUID(), query: q },
        { integrity_ok: false },
      ]);
    }),
  ).rejects.toThrow("unavailable");
});
it("long transaction cannot finalize after the retained TTL elapsed", async () => {
  const f = await fixture(),
    q = await f.currentQuery();
  const cfg = {
    ...f.config,
    funnel_version_id: randomUUID(),
    retention: { ...f.config.retention, run_ttl_ms: 40, cursor_ttl_ms: 10 },
  };
  await pool.query(
    "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
    [f.org, cfg.funnel_version_id, f.connection, cfg],
  );
  q.funnel_version_id = cfg.funnel_version_id;
  await expect(
    journeyStorageTransaction(f.dependencies, async (c, org) => {
      const m = await captureJourneyInputs(c, org, q);
      await c.query("select pg_sleep(0.06)");
      await c.query(
        JOURNEY_FINALIZE_SQL,
        retainedRunParameters(org, q, m.configuration, m.fact_set_id, m.digest, randomUUID()),
      );
    }),
  ).rejects.toThrow("run_expired");
  expect(
    (
      await pool.query(
        "select count(*) n from agrelli_journey.analytics_fact_sets where organization_id=$1",
        [f.org],
      )
    ).rows[0].n,
  ).toBe("0");
});
it("original factset digest ignores connection timezone and descriptor claims fail closed", async () => {
  const f = await fixture(),
    q = await f.currentQuery();
  await f.publish([{ at: at(0) }]);
  q.as_of = (await f.currentQuery()).as_of;
  const read = async (zone: string) =>
    journeyStorageTransaction(f.dependencies, async (c, org) => {
      await c.query("select set_config('TimeZone',$1,true)", [zone]);
      return captureJourneyInputs(c, org, q);
    });
  const a = await read("UTC"),
    b = await read("America/Bahia");
  expect(b.digest).toBe(a.digest);
  expect(b.fact_set_id).toBe(a.fact_set_id);
  expect(b.expires_at).toBe(a.expires_at);
  for (const key of ["extractor", "page_catalog", "page_resolver", "identity", "attribution"]) {
    const cfg = {
      ...f.config,
      funnel_version_id: randomUUID(),
      versions: { ...f.config.versions, [key]: "fabricated.v1" },
    };
    await pool.query(
      "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
      [f.org, cfg.funnel_version_id, f.connection, cfg],
    );
    await expect(
      createJourneyRun({ ...q, funnel_version_id: cfg.funnel_version_id }, f.dependencies),
    ).rejects.toThrow("unavailable");
  }
});
it("purge skips expired factsets with an admitted reader until its transaction ends", async () => {
  const f = await fixture(),
    q = await f.currentQuery();
  const cfg = {
    ...f.config,
    funnel_version_id: randomUUID(),
    retention: { ...f.config.retention, run_ttl_ms: 250, cursor_ttl_ms: 200 },
  };
  await pool.query(
    "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
    [f.org, cfg.funnel_version_id, f.connection, cfg],
  );
  q.funnel_version_id = cfg.funnel_version_id;
  const a = await createJourneyRun(q, f.dependencies),
    reader = await pool.connect();
  try {
    await reader.query("begin isolation level repeatable read");
    await reader.query("set local role agrelli_worker");
    await reader.query("select agrelli_journey.read_run_v1($1,$2)", [f.org, a.run.run_id]);
    await pool.query("select pg_sleep(0.26)");
    await pool.query("select agrelli_journey.purge_retained_v1()");
    expect(
      (
        await pool.query(
          "select count(*) n from agrelli_journey.analytics_fact_sets where organization_id=$1",
          [f.org],
        )
      ).rows[0].n,
    ).toBe("1");
    await expect(
      reader.query("select agrelli_journey.read_run_v1($1,$2)", [f.org, a.run.run_id]),
    ).rejects.toThrow("run_expired");
  } finally {
    await reader.query("rollback");
    reader.release();
  }
  await pool.query("select agrelli_journey.purge_retained_v1()");
  expect(
    (
      await pool.query(
        "select count(*) n from agrelli_journey.analytics_runs where organization_id=$1",
        [f.org],
      )
    ).rows[0].n,
  ).toBe("0");
});
it("mixed supported extractor versions are retained; unsupported factual schema is rejected", async () => {
  const f = await fixture();
  await f.publish([{ at: at(0) }], randomUUID(), "fixture.v1", "one");
  await f.publish([{ at: at(0) }], randomUUID(), "fixture.v2", "two");
  const a = await createJourneyRun(await f.currentQuery(), f.dependencies);
  const manifest = (
    await pool.query(
      "select content->'extraction_manifest' manifest,content->'page_catalog' pages from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",
      [f.org, a.run.inputs.fact_set_id],
    )
  ).rows[0];
  expect(
    new Set(manifest.manifest.map((v: { adapter_version: string }) => v.adapter_version)),
  ).toEqual(new Set(["fixture.v1", "fixture.v2"]));
  expect(manifest.pages.length).toBeGreaterThan(0);
  const unsupported = await f.publish([{ at: at(30) }], randomUUID(), "fixture.v3", "three");
  unsupported.payload.extraction.schema_version = "unsupported.v5";
  await worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4)", [
    f.org,
    f.connection,
    unsupported.payload,
    JSON.stringify(unsupported.sources),
  ]);
  await expect(createJourneyRun(await f.currentQuery(), f.dependencies)).rejects.toThrow(
    "unavailable",
  );
  expect(await replayJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
  // Privileged synthetic corruption tests read admission, not a product mutation path.
  await pool.query(
    "update agrelli_journey.analytics_runs set result=jsonb_set(result,'{run,result_digest}',to_jsonb(repeat('0',64))) where organization_id=$1",
    [f.org],
  );
  await expect(readJourneyRun(a.run.run_id, f.dependencies)).rejects.toThrow("unavailable");
});
it("1000 persisted episodes reconcile 600/400 and160 reaches; absent coverage keeps840 indeterminate", async () => {
  const f = await fixture();
  for (let i = 0; i < 1000; i++) {
    const page = i < 600 ? "A" : "B",
      reached = i < 120 || (i >= 600 && i < 640);
    await f.publish(
      [{ at: at(0), page }, ...(reached ? [{ at: at(1), page: "target" }] : [])],
      randomUUID(),
      "fixture.v1",
      `synthetic-${i}`,
    );
  }
  const a = await createJourneyRun(await f.currentQuery(), f.dependencies);
  expect(a.totals).toMatchObject({
    episodes_total: 1000,
    matured_reached: 160,
    matured_indeterminate: 840,
    matured_without_observed_reach: 0,
    matured_evaluable: 160,
  });
  const byPage = new Map(a.entry_segments.map((s) => [s.entry_page.page_id, s.counts]));
  expect(byPage.get(f.pages[0]!.page_id)).toMatchObject({
    episodes_total: 600,
    matured_reached: 120,
    matured_indeterminate: 480,
  });
  expect(byPage.get(f.pages[1]!.page_id)).toMatchObject({
    episodes_total: 400,
    matured_reached: 40,
    matured_indeterminate: 360,
  });
  expect(await replayJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
}, 120000);
it("SQL cursor boundary rejects JSON nulls/types even when worker bypasses TypeScript", async () => {
  const f = await fixture(),
    a = await createJourneyRun(await f.currentQuery(), f.dependencies);
  const binding = {
    run_id: a.run.run_id,
    fact_set_id: a.run.inputs.fact_set_id,
    fact_digest: a.run.inputs.digest,
    result_digest: a.run.result_digest,
    view: "episodes",
    selection_digest: ref("all"),
    episode_id: null,
    ordering_version: "journey.keyset.v1",
    limit: 10,
  };
  for (const key of ["view", "ordering_version", "limit", "run_id", "selection_digest"]) {
    await expect(
      worker("select agrelli_journey.create_cursor_v1($1,$2,$3,$4)", [
        f.org,
        ref(randomUUID()),
        { ...binding, [key]: null },
        JSON.stringify(["x"]),
      ]),
    ).rejects.toThrow("invalid_cursor");
  }
  await expect(
    worker("select agrelli_journey.create_cursor_v1($1,$2,$3,$4)", [
      f.org,
      ref(randomUUID()),
      { ...binding, limit: "10" },
      JSON.stringify(["x"]),
    ]),
  ).rejects.toThrow("invalid_cursor");
  const read = await worker("select agrelli_journey.read_configuration_v1($1,$2) result", [
    f.org,
    f.config.funnel_version_id,
  ]);
  expect(read.rows[0].result.configuration_version).toBe(f.config.configuration_version);
  await expect(
    worker("select agrelli_journey.read_configuration_v1($1,$2)", [
      randomUUID(),
      f.config.funnel_version_id,
    ]),
  ).rejects.toThrow("unavailable");
});
it("real extractor/publication/bridge reaches retained run with original coverage and format", async () => {
  const f = await fixture(),
    scope = { organizationId: f.org, connectionId: f.connection },
    keys = {
      encryptionKey: Buffer.alloc(32, 1),
      encryptionKeyVersion: "fixture",
      identifierKey: Buffer.alloc(32, 2),
      identifierKeyVersion: "v1",
    };
  const route = "/synthetic-entry",
    version = randomUUID();
  await pool.query(
    "insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','fixture.v1','2025-01-01')",
    [
      f.org,
      version,
      f.pages[0]!.site_id,
      f.pages[0]!.page_id,
      f.binding,
      f.connection,
      fingerprint360Reference(scope, keys, "arrival_route", route),
    ],
  );
  const entry = { ...f.pages[0]!, page_version_id: version };
  const cfg = {
    ...f.config,
    funnel_version_id: randomUUID(),
    entry_pages: [entry],
    labels: [entry, ...f.config.target_pages].map((page) => ({
      page: analyticsPageKey(page),
      label: "Synthetic",
    })),
  };
  await pool.query(
    "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
    [f.org, cfg.funnel_version_id, f.connection, cfg],
  );
  const c = await pool.connect();
  try {
    const ingestion = await ingestFingerprint360(new PostgresFingerprint360Repository(c, "v1"), {
      ...scope,
      ...keys,
      body: Buffer.from(
        JSON.stringify({
          event_id: "synthetic-pipeline-event",
          timestamp: Number(origin / 1000n),
          identification: { visitor_id: "synthetic-pipeline-visitor", confidence: { score: 0 } },
          browser_details: { device: "desktop" },
          device: "unrecognized-synthetic-label",
        }),
      ),
      apiFormat: "v4",
      deliveryId: "synthetic-pipeline-delivery",
      adapterVersion: "fixture.actual-extractor.v1",
      arrivals: [
        {
          occurrenceId: "synthetic-arrival",
          occurredAt: at(0),
          evidenceKind: "cp_explicit_arrival",
          pagePath: "/aplicacao-vsl-v2",
          pageSource: { bindingId: f.binding, route },
          attribution: { source: "meta", medium: "paid", campaignId: "synthetic-campaign" },
        },
      ],
    });
    expect(ingestion.status).toBe("processed");
  } finally {
    c.release();
  }
  const q = {
    ...(await f.currentQuery()),
    funnel_version_id: cfg.funnel_version_id,
    entry_pages: cfg.entry_pages,
  };
  const a = await createJourneyRun(q, f.dependencies);
  expect(a.totals.episodes_total).toBe(1);
  const stored = (
    await pool.query(
      "select content from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",
      [f.org, a.run.inputs.fact_set_id],
    )
  ).rows[0].content;
  expect(stored.extraction_manifest[0]).toMatchObject({
    schema_version: "fingerprint.extract.360.v1",
    source_format: "v4",
  });
  expect(
    stored.observations.find((o: { schema_path: string }) => o.schema_path === "device"),
  ).toMatchObject({
    availability: "available",
    value: null,
    reference: null,
    source_format: "v4",
    projection: "withheld",
    coverage: [{ disposition: "restricted_only", reason: null, schema_path: "device" }],
  });
  expect(stored.attributions[0]).toMatchObject({
    availability: "available",
    campaign_reference: fingerprint360Reference(
      scope,
      keys,
      "arrival_campaign",
      "synthetic-campaign",
    ),
    reference_namespace: "arrival_campaign",
    identifier_key_version: "v1",
    trust: "client_declared",
    projection: "projected",
  });
  expect(await replayJourneyRun(a.run.run_id, f.dependencies)).toEqual(a);
});
it("retained metadata cannot claim an unverified checkpoint or a longer factual lifetime", async () => {
  const f = await fixture(),
    a = await createJourneyRun(await f.currentQuery(), f.dependencies);
  const forged = {
    kind: "checkpoint",
    checkpoint_id: randomUUID(),
    checkpoint_version: "fake.v1",
    partition_origin: f.config.analytic_origin,
    before: f.config.analytic_origin,
  };
  await pool.query(
    "update agrelli_journey.analytics_runs set result=jsonb_set(result,'{run,inputs,anchor_replay}',$2::jsonb) where organization_id=$1",
    [f.org, forged],
  );
  await expect(readJourneyRun(a.run.run_id, f.dependencies)).rejects.toThrow("unavailable");
  await pool.query(
    "update agrelli_journey.analytics_runs set result=jsonb_set(jsonb_set(result,'{run,inputs,anchor_replay}',$2::jsonb),'{run,inputs,facts_expires_at}','\"2090-01-01T00:00:00Z\"') where organization_id=$1",
    [f.org, a.run.inputs.anchor_replay],
  );
  await expect(readJourneyRun(a.run.run_id, f.dependencies)).rejects.toThrow("unavailable");
});
it("concurrent stale RR cannot duplicate the same factset or renew TTL", async () => {
  const f = await fixture(),
    q = await f.currentQuery(),
    a = await pool.connect(),
    b = await pool.connect();
  let original: { fact_set_id: string; expires_at: string } | undefined;
  try {
    await a.query("begin isolation level repeatable read");
    await b.query("begin isolation level repeatable read");
    await a.query("set local role agrelli_worker");
    await b.query("set local role agrelli_worker");
    const pid = (await b.query("select pg_backend_pid() pid,txid_current_snapshot() snapshot"))
      .rows[0].pid;
    original = (
      await a.query("select agrelli_journey.capture_inputs_v1($1,$2,$3) result", [
        f.org,
        f.config.funnel_version_id,
        q,
      ])
    ).rows[0].result;
    const pending = b
      .query("select agrelli_journey.capture_inputs_v1($1,$2,$3) result", [
        f.org,
        f.config.funnel_version_id,
        q,
      ])
      .then(
        () => ({ code: "unexpected_success" }),
        (e) => ({ code: (e as { code: string }).code }),
      );
    let blocked = false;
    for (let i = 0; i < 100; i++) {
      blocked =
        (
          await pool.query(
            "select wait_event_type='Lock' blocked from pg_stat_activity where pid=$1",
            [pid],
          )
        ).rows[0]?.blocked === true;
      if (blocked) break;
      await pool.query("select pg_sleep(0.005)");
    }
    expect(blocked).toBe(true);
    await a.query("commit");
    expect(["23505", "40001"]).toContain((await pending).code);
    await b.query("rollback");
  } finally {
    await a.query("rollback");
    await b.query("rollback");
    a.release();
    b.release();
  }
  const reused = await journeyStorageTransaction(f.dependencies, (c, org) =>
    captureJourneyInputs(c, org, q),
  );
  expect(reused.fact_set_id).toBe(original!.fact_set_id);
  expect(reused.expires_at).toBe(original!.expires_at);
  expect(
    (
      await pool.query(
        "select count(*) n from agrelli_journey.analytics_fact_sets where organization_id=$1",
        [f.org],
      )
    ).rows[0].n,
  ).toBe("1");
  expect(
    (
      await pool.query(
        "select indisunique from pg_index where indexrelid='agrelli_journey.analytics_fact_sets_digest'::regclass",
      )
    ).rows[0].indisunique,
  ).toBe(true);
});
it("expired content remains unavailable until owner purge; recapture afterwards is a new factset", async () => {
  const f = await fixture(),
    q = await f.currentQuery(),
    cfg = {
      ...f.config,
      funnel_version_id: randomUUID(),
      retention: { ...f.config.retention, run_ttl_ms: 100, cursor_ttl_ms: 50 },
    };
  await pool.query(
    "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
    [f.org, cfg.funnel_version_id, f.connection, cfg],
  );
  q.funnel_version_id = cfg.funnel_version_id;
  const capture = () =>
    journeyStorageTransaction(f.dependencies, (c, org) => captureJourneyInputs(c, org, q));
  const a = await capture();
  await pool.query("select pg_sleep(0.11)");
  await expect(capture()).rejects.toThrow("run_expired");
  expect(
    (
      await pool.query(
        "select count(*) n from agrelli_journey.analytics_fact_sets where organization_id=$1",
        [f.org],
      )
    ).rows[0].n,
  ).toBe("1");
  await pool.query("select agrelli_journey.purge_retained_v1()");
  const b = await capture();
  expect(b.fact_set_id).not.toBe(a.fact_set_id);
  expect(b.digest).toBe(a.digest);
  expect(parseUtcMicroseconds(b.expires_at)).toBeGreaterThan(parseUtcMicroseconds(a.expires_at));
});

it("page order is immaterial while page content and multiplicity remain exact", async () => {
  const f = await fixture();
  await f.publish([{ at: at(0) }, { at: at(1), page: "target" }]);
  const q = { ...(await f.currentQuery()), entry_pages: [...f.config.entry_pages].reverse() };
  const run = await createJourneyRun(q, f.dependencies);
  expect(run.totals.matured_reached).toBe(1);
  expect(await replayJourneyRun(run.run.run_id, f.dependencies)).toEqual(run);
  for (const field of ["site_id", "page_id", "page_version_id"] as const) {
    for (const kind of ["entry_pages", "target_pages"] as const) {
      const bad = {
        ...q,
        [kind]: q[kind].map((page, i) => (i === 0 ? { ...page, [field]: randomUUID() } : page)),
      };
      await expect(
        journeyStorageTransaction(f.dependencies, async (c, org) => {
          await c.query("select agrelli_journey.capture_inputs_v1($1,$2,$3)", [
            org,
            q.funnel_version_id,
            bad,
          ]);
        }),
      ).rejects.toThrow("invalid_query");
      await expect(
        journeyStorageTransaction(f.dependencies, async (c, org) => {
          await c.query("select agrelli_journey.finalize_run_v1($1,$2,$3,$4,$5)", [
            org,
            run.run.inputs.fact_set_id,
            run.run.inputs.digest,
            { run_id: randomUUID(), query: bad },
            {},
          ]);
        }),
      ).rejects.toThrow("invalid_query");
    }
  }
  const duplicate = { ...q, entry_pages: [...q.entry_pages, q.entry_pages[0]!] };
  await expect(
    journeyStorageTransaction(f.dependencies, async (c, org) => {
      await c.query("select agrelli_journey.capture_inputs_v1($1,$2,$3)", [
        org,
        q.funnel_version_id,
        duplicate,
      ]);
    }),
  ).rejects.toThrow("invalid_query");
});
