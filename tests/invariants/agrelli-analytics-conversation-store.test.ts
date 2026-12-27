import { randomUUID, createHash } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import { createAnalyticsConversationStore } from "../../lib/agent-engine/agent/analytics-conversation-store";
import { runAnalyticsTurn } from "../../lib/agent-engine/agent/analytics-turn";
import type { AnalyticsStoredTurn } from "../../lib/agent-engine/agent/analytics-contract";
import { createJourneyRun } from "../../lib/agrelli/journey/analytics/run-store";
import {
  readJourneyEpisodes,
  type JourneyEpisodeFunnel,
} from "../../lib/agrelli/journey/analytics/episodes";
import {
  JOURNEY_RETAINED_VERSIONS,
  type JourneyConfiguration,
} from "../../lib/agrelli/journey/analytics/configuration";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../../lib/agrelli/journey/analytics/investigator-contract";
import {
  analyticsPageKey,
  type AnalyticsQuery,
} from "../../lib/agrelli/journey/analytics/contract";
import {
  formatUtcMicroseconds,
  parseUtcMicroseconds,
} from "../../lib/agrelli/journey/analytics/time";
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

async function scenario(existingOrg?: string) {
  const f = await fixture(existingOrg);
  await f.publish([{ at: at(0) }, { at: at(1), page: "target" }]);
  const run = await createJourneyRun(await f.currentQuery(), f.dependencies),
    actor = randomUUID();
  const scope = { organization_id: f.org, actor_id: actor, context_run_id: run.run.run_id };
  const principal = async () => ({ organization_id: f.org, actor_id: actor });
  const store = await createAnalyticsConversationStore({ storage: f.dependencies, principal });
  const turn = (
    turnId: string,
    refs = [{ run_id: run.run.run_id, result_digest: run.run.result_digest }],
  ): AnalyticsStoredTurn => ({
    turn_id: turnId,
    context_run_id: run.run.run_id,
    question: "Pergunta sintética",
    response: {
      status: "answered",
      blocks: [{ kind: "metric", run_id: run.run.run_id, path: "totals.episodes_total" }],
    },
    run_refs: refs,
    evidence_refs: [],
  });
  return { ...f, run, scope, actor, principal, store, turn };
}
async function rr() {
  const c = await pool.connect();
  await c.query("begin isolation level repeatable read");
  await c.query("set local role agrelli_worker");
  return c;
}
async function setRunExpiry(org: string, id: string, milliseconds: number) {
  await pool.query(
    "update agrelli_journey.analytics_runs set expires_at=clock_timestamp()+$3*interval '1 millisecond',result=jsonb_set(result,'{run,expires_at}',to_jsonb(agrelli_journey.retained_time_v1(clock_timestamp()+$3*interval '1 millisecond'))) where organization_id=$1 and id=$2",
    [org, id, milliseconds],
  );
  // Use exactly the stored timestamp, avoiding two clock evaluations in metadata.
  await pool.query(
    "update agrelli_journey.analytics_runs set result=jsonb_set(result,'{run,expires_at}',to_jsonb(agrelli_journey.retained_time_v1(expires_at))) where organization_id=$1 and id=$2",
    [org, id],
  );
}
it("durable issuance, CAS, identical retry and readback preserve history without extra reservation", async () => {
  const s = await scenario();
  expect(await s.store.load(s.scope)).toMatchObject({ revision: 0, turns: [] });
  const issue = await s.store.issueTurn(s.scope.context_run_id),
    turn = s.turn(issue.turn_id);
  expect(await s.store.readIssuedTurn(s.scope.context_run_id, issue.turn_id)).toEqual(issue);
  expect(await s.store.append(s.scope, turn, 0)).toEqual({ turn_id: issue.turn_id, revision: 1 });
  expect(await s.store.append(s.scope, turn, 0)).toEqual({ turn_id: issue.turn_id, revision: 1 });
  expect(await s.store.load(s.scope)).toEqual({ ...s.scope, revision: 1, turns: [turn] });
  await expect(s.store.append(s.scope, { ...turn, question: "Outro pedido" }, 0)).rejects.toThrow(
    "conversation_conflict",
  );
  const second = await s.store.issueTurn(s.scope.context_run_id);
  await expect(s.store.append(s.scope, s.turn(second.turn_id), 0)).rejects.toThrow(
    "conversation_conflict",
  );
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_conversation_turns where organization_id=$1",
        [s.org],
      )
    ).rows[0].n,
  ).toBe(2);
});
it("unissued IDs, wrong tenant/actor and digest mismatch never append", async () => {
  const s = await scenario(),
    issued = await s.store.issueTurn(s.scope.context_run_id);
  await expect(s.store.append(s.scope, s.turn(randomUUID()), 0)).rejects.toThrow("not_found");
  await expect(s.store.readIssuedTurn(s.scope.context_run_id, randomUUID())).rejects.toThrow(
    "not_found",
  );
  await expect(s.store.load({ ...s.scope, actor_id: randomUUID() })).rejects.toThrow("forbidden");
  const other = await scenario();
  await expect(other.store.readIssuedTurn(s.scope.context_run_id, issued.turn_id)).rejects.toThrow(
    "run_expired",
  );
  const differentActor = randomUUID();
  const actorStore = await createAnalyticsConversationStore({
    storage: s.dependencies,
    principal: async () => ({ organization_id: s.org, actor_id: differentActor }),
  });
  await expect(actorStore.readIssuedTurn(s.scope.context_run_id, issued.turn_id)).rejects.toThrow(
    "not_found",
  );
  await expect(
    s.store.append(
      s.scope,
      s.turn(issued.turn_id, [{ run_id: s.scope.context_run_id, result_digest: "0".repeat(64) }]),
      0,
    ),
  ).rejects.toThrow("unavailable");
  expect(await s.store.load(s.scope)).toMatchObject({ revision: 0, turns: [] });
});
it("concurrent issuers cannot exceed fifty reservations and retries consume none", async () => {
  const s = await scenario();
  let first = "";
  const c = await rr();
  try {
    for (let i = 0; i < 49; i++) {
      const out = (
        await c.query("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3) result", [
          s.org,
          s.actor,
          s.scope.context_run_id,
        ])
      ).rows[0].result;
      if (!i) first = out.turn_id;
    }
    await c.query("commit");
  } finally {
    c.release();
  }
  const a = await rr(),
    b = await rr();
  try {
    await b.query("select txid_current_snapshot()");
    await a.query("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3)", [
      s.org,
      s.actor,
      s.scope.context_run_id,
    ]);
    const competing = b
      .query("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3)", [
        s.org,
        s.actor,
        s.scope.context_run_id,
      ])
      .then(
        () => null,
        (error: unknown) => error as { code: string },
      );
    await a.query("commit");
    const conflict = await competing;
    expect(conflict?.code).toBe("40001");
    await b.query("rollback");
  } finally {
    await a.query("rollback");
    await b.query("rollback");
    a.release();
    b.release();
  }
  await expect(s.store.issueTurn(s.scope.context_run_id)).rejects.toThrow("limit_exceeded");
  expect((await s.store.readIssuedTurn(s.scope.context_run_id, first)).turn_id).toBe(first);
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_conversation_turns where organization_id=$1",
        [s.org],
      )
    ).rows[0].n,
  ).toBe(50);
});
it("dependency expiry invalidates whole conversation; purge retains textless shell until context deadline", async () => {
  const s = await scenario(),
    dep = await scenario(s.org);
  await setRunExpiry(dep.org, dep.run.run.run_id, 400);
  const issue = await s.store.issueTurn(s.scope.context_run_id);
  await s.store.append(
    s.scope,
    s.turn(issue.turn_id, [
      { run_id: s.run.run.run_id, result_digest: s.run.run.result_digest },
      { run_id: dep.run.run.run_id, result_digest: dep.run.run.result_digest },
    ]),
    0,
  );
  const before = (
    await pool.query(
      "select expires_at::text expiry from agrelli_journey.analytics_conversations where organization_id=$1 and actor_id=$2",
      [s.org, s.actor],
    )
  ).rows[0].expiry;
  await pool.query("select pg_sleep(0.45)");
  await expect(s.store.load(s.scope)).rejects.toThrow("run_expired");
  await expect(s.store.readIssuedTurn(s.scope.context_run_id, issue.turn_id)).rejects.toThrow(
    "run_expired",
  );
  await pool.query("select agrelli_journey.purge_retained_v1()");
  expect(
    (
      await pool.query(
        "select state,expires_at::text expiry from agrelli_journey.analytics_conversations where organization_id=$1 and actor_id=$2",
        [s.org, s.actor],
      )
    ).rows[0],
  ).toEqual({ state: "expired", expiry: before });
  expect(
    (
      await pool.query(
        "select content from agrelli_journey.analytics_conversation_turns where turn_id=$1",
        [issue.turn_id],
      )
    ).rows[0].content,
  ).toBeNull();
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_conversation_run_refs where organization_id=$1 and actor_id=$2",
        [s.org, s.actor],
      )
    ).rows[0].n,
  ).toBe(0);
  await expect(s.store.issueTurn(s.scope.context_run_id)).rejects.toThrow("run_expired");
  await setRunExpiry(s.org, s.scope.context_run_id, -1);
  await pool.query(
    "update agrelli_journey.analytics_conversations set context_expires_at=clock_timestamp()-interval '1 second',expires_at=clock_timestamp()-interval '2 seconds' where organization_id=$1 and actor_id=$2",
    [s.org, s.actor],
  );
  await pool.query("select agrelli_journey.purge_retained_v1()");
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_conversations where organization_id=$1 and actor_id=$2",
        [s.org, s.actor],
      )
    ).rows[0].n,
  ).toBe(0);
  await expect(s.store.append(s.scope, s.turn(issue.turn_id), 0)).rejects.toThrow("run_expired");
});
it("expiration at equality and real time inside long RR reject publication", async () => {
  const s = await scenario(),
    issue = await s.store.issueTurn(s.scope.context_run_id);
  await pool.query(
    "update agrelli_journey.analytics_conversations set expires_at=clock_timestamp() where organization_id=$1",
    [s.org],
  );
  await expect(s.store.append(s.scope, s.turn(issue.turn_id), 0)).rejects.toThrow("run_expired");
  const d = await scenario();
  await setRunExpiry(d.org, d.scope.context_run_id, 150);
  const c = await rr();
  try {
    await c.query("select pg_sleep(0.2)");
    await expect(
      c.query("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3)", [
        d.org,
        d.actor,
        d.scope.context_run_id,
      ]),
    ).rejects.toThrow("run_expired");
  } finally {
    await c.query("rollback");
    c.release();
  }
});
it("worker only executes public-facing private functions; owner-only purge and FK retention hold", async () => {
  const rows = (
    await pool.query(
      "select p.proname,has_function_privilege('agrelli_worker',p.oid,'EXECUTE') worker,has_function_privilege('anon',p.oid,'EXECUTE') anon,has_function_privilege('authenticated',p.oid,'EXECUTE') authenticated,has_function_privilege('service_role',p.oid,'EXECUTE') service,r.rolcanlogin,r.rolbypassrls from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_roles r on r.oid=p.proowner where n.nspname='agrelli_journey' and p.proname in ('check_conversation_live_v1','lock_conversation_runs_v1','load_conversation_v1','issue_conversation_turn_v1','read_conversation_issuance_v1','append_conversation_turn_v1','purge_retained_v1')",
    )
  ).rows;
  expect(rows).toHaveLength(7);
  for (const r of rows) {
    expect(r).toMatchObject({
      worker: !["lock_conversation_runs_v1", "purge_retained_v1"].includes(r.proname),
      anon: false,
      authenticated: false,
      service: false,
      rolcanlogin: false,
      rolbypassrls: false,
    });
  }
  for (const table of [
    "analytics_conversations",
    "analytics_conversation_turns",
    "analytics_conversation_run_refs",
  ]) {
    expect(
      (
        await pool.query(
          "select has_table_privilege('agrelli_worker',$1,'SELECT,INSERT,UPDATE,DELETE') allowed",
          ["agrelli_journey." + table],
        )
      ).rows[0].allowed,
    ).toBe(false);
    const r = (
      await pool.query(
        "select relrowsecurity,relforcerowsecurity from pg_class where oid=$1::regclass",
        ["agrelli_journey." + table],
      )
    ).rows[0];
    expect(r).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
  }
  const s = await scenario(),
    issue = await s.store.issueTurn(s.scope.context_run_id);
  await s.store.append(s.scope, s.turn(issue.turn_id), 0);
  await expect(
    pool.query("delete from agrelli_journey.analytics_runs where organization_id=$1 and id=$2", [
      s.org,
      s.scope.context_run_id,
    ]),
  ).rejects.toThrow(/foreign key/);
});
it("real core stores and rehydrates deterministic answer without provider runtime", async () => {
  const s = await scenario(),
    issue = await s.store.issueTurn(s.scope.context_run_id);
  let calls = 0;
  const deps = {
    storage: s.dependencies,
    principal: s.principal,
    turnId: issue.turn_id,
    conversation: s.store,
    protectText: async (text: string) => text,
    model: async () => {
      calls++;
      return {
        result: {
          text: JSON.stringify({
            status: "answered",
            blocks: [
              { kind: "metric", run_id: s.scope.context_run_id, path: "totals.episodes_total" },
            ],
          }),
          toolCalls: [],
        },
      };
    },
  };
  const answer = await runAnalyticsTurn(
    { run_id: s.scope.context_run_id, question: "Pergunta sintética" },
    deps,
  );
  expect(answer.ok).toBe(true);
  if (answer.ok) expect(answer.value.blocks[0]).toMatchObject({ value: 1 });
  await s.store.readIssuedTurn(s.scope.context_run_id, issue.turn_id);
  expect(
    await runAnalyticsTurn(
      { run_id: s.scope.context_run_id, question: "Pergunta sintética" },
      deps,
    ),
  ).toEqual(answer);
  expect(calls).toBe(1);
});
it("stable other actor cannot read an issued ID; purge skips a complete history reader", async () => {
  const s = await scenario(),
    issue = await s.store.issueTurn(s.scope.context_run_id);
  await s.store.append(s.scope, s.turn(issue.turn_id), 0);
  const otherActor = randomUUID(),
    other = await createAnalyticsConversationStore({
      storage: s.dependencies,
      principal: async () => ({ organization_id: s.org, actor_id: otherActor }),
    });
  await expect(other.readIssuedTurn(s.scope.context_run_id, issue.turn_id)).rejects.toThrow(
    "not_found",
  );
  expect(await other.load({ ...s.scope, actor_id: otherActor })).toMatchObject({
    revision: 0,
    turns: [],
  });
  await pool.query(
    "update agrelli_journey.analytics_conversations set expires_at=clock_timestamp()+interval '150 milliseconds' where organization_id=$1 and actor_id=$2",
    [s.org, s.actor],
  );
  const c = await rr();
  try {
    await c.query("select agrelli_journey.load_conversation_v1($1,$2,$3)", [
      s.org,
      s.actor,
      s.scope.context_run_id,
    ]);
    await pool.query("select pg_sleep(0.2)");
    await pool.query("select agrelli_journey.purge_retained_v1()");
    expect(
      (
        await pool.query(
          "select content is not null present from agrelli_journey.analytics_conversation_turns where turn_id=$1",
          [issue.turn_id],
        )
      ).rows[0].present,
    ).toBe(true);
    await c.query("commit");
  } finally {
    await c.query("rollback");
    c.release();
  }
  await pool.query("select agrelli_journey.purge_retained_v1()");
  expect(
    (
      await pool.query(
        "select content from agrelli_journey.analytics_conversation_turns where turn_id=$1",
        [issue.turn_id],
      )
    ).rows[0].content,
  ).toBeNull();
  await expect(s.store.load(s.scope)).rejects.toThrow("run_expired");
});
it("slow external authorization crossing TTL rolls back issuance at final SQL gate", async () => {
  const s = await scenario();
  await setRunExpiry(s.org, s.scope.context_run_id, 150);
  let authorizations = 0;
  const store = await createAnalyticsConversationStore({
    principal: s.principal,
    storage: {
      ...s.dependencies,
      authorize: async () => {
        if (++authorizations === 2) await pool.query("select pg_sleep(0.2)");
        return { organization_id: s.org };
      },
    },
  });
  await expect(store.issueTurn(s.scope.context_run_id)).rejects.toThrow("run_expired");
  expect(authorizations).toBe(2);
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_conversation_turns where organization_id=$1",
        [s.org],
      )
    ).rows[0].n,
  ).toBe(0);
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_conversations where organization_id=$1",
        [s.org],
      )
    ).rows[0].n,
  ).toBe(0);
});

it("actor change after valid issuance rolls back reservation and receipt", async () => {
  const s = await scenario();
  const differentActor = randomUUID();
  let guards = 0;
  const store = await createAnalyticsConversationStore({
    storage: s.dependencies,
    principal: async () => ({
      organization_id: s.org,
      actor_id: ++guards === 1 ? s.actor : differentActor,
    }),
  });
  await expect(store.issueTurn(s.scope.context_run_id)).rejects.toThrow("forbidden");
  expect(guards).toBe(2);
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.analytics_conversation_turns where organization_id=$1",
        [s.org],
      )
    ).rows[0].n,
  ).toBe(0);
  expect(await s.store.load(s.scope)).toMatchObject({ revision: 0, turns: [] });
});
