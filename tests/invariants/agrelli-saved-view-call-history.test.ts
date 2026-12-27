import { randomUUID, createHash } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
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
    await c.query("begin isolation level repeatable read");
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

const issueSql = "select agrelli_journey.analytics_issue_tool_call_v1($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb) result";
async function setup(withClaim = true) {
  const f = await fixture();
  const run = await createJourneyRun(await f.currentQuery(), f.dependencies);
  const actor = randomUUID(), session = randomUUID();
  const turn = (await worker("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3) result", [f.org,actor,run.run.run_id])).rows[0].result;
  const args = [f.org,actor,session,run.run.run_id,turn.turn_id,0,"analytics_read_run",{ run_id: run.run.run_id }];
  const claim = async (question = "Pergunta protegida", currentSession = session) => (await worker("select * from agrelli_journey.analytics_claim_turn_attempt_v1($1,$2,$3,$4,$5,$6)",[f.org,actor,currentSession,run.run.run_id,turn.turn_id,question])).rows[0];
  const issued = withClaim ? await claim() : null;
  // Sensitive continuation remains only in this fixture closure, never an assertion artifact.
  const issue = async (changes: Record<number, unknown> = {}, continuation = issued?.continuation) => {
    const values=args.map((v,i) => i in changes ? changes[i] : v);
    return (await worker(issueSql,[...values.slice(0,5),issued?.receipt.binding.attempt_id ?? randomUUID(),continuation,...values.slice(5)])).rows[0].result;
  };
  const recover = async () => (await worker("select agrelli_journey.analytics_recover_turn_attempt_v1($1,$2,$3,$4) result",[f.org,actor,run.run.run_id,turn.turn_id])).rows[0].result;
  return { ...f, run, actor, session, turn, args, issue, claim, recover };
}
async function saved(f: Awaited<ReturnType<typeof setup>>, state: "pending" | "committed" = "committed") {
  const object = randomUUID(), op = randomUUID(), call = randomUUID();
  const definition = { kind: "saved_view", contract_version: "journey.saved-view.v1", name: "Synthetic", query: f.run.run.query };
  await pool.query("insert into agrelli_journey.saved_views(organization_id,owner_user_id,id,revision) values($1,$2,$3,3)",[f.org,f.actor,object]);
  const operation = {
    channel: "saved_view_ai", operation_id: op,
    binding: { organization_id:f.org,owner_user_id:f.actor,issued_session_id:f.session,context_run_id:f.run.run.run_id,turn_id:f.turn.turn_id,server_call_id:call,tool_slot:0,executor:"journey_assistant",executor_version:"journey.assistant.v1" },
    content: { operation:"update",object_id:object,base_revision:1,definition,preview:{ run_id:f.run.run.run_id,result_digest:f.run.run.result_digest,query_digest:"a".repeat(64),configuration_version:"fixture.v1",context_run_id:f.run.run.run_id,turn_id:f.turn.turn_id } },
    selection: {grant_id:randomUUID(),manifest_id:randomUUID(),manifest_digest:"b".repeat(64)},
    issued_at:f.run.run.created_at,state,receipt: null as unknown,
  };
  if(state === "committed") operation.receipt={operation_id:op,object_id:object,action:"update",base_revision:1,revision:2,...operation.selection,committed_at:f.run.run.created_at};
  for(const revision of [2,3]) await pool.query("insert into agrelli_journey.saved_view_versions(organization_id,owner_user_id,object_id,revision,definition,content_digest,operation_id,actor_session_id) values($1,$2,$3,$4,$5,encode(extensions.digest(convert_to($5::jsonb::text,'UTF8'),'sha256'),'hex'),$6,$7)",[f.org,f.actor,object,revision,{...definition,name:revision===2?"Synthetic":"Later"},op,f.session]);
  await pool.query("insert into agrelli_journey.saved_view_ai_operations(organization_id,owner_user_id,object_id,id,server_call_id,operation,content_digest) values($1,$2,$3,$4,$5,$6,encode(extensions.digest(convert_to($6::jsonb::text,'UTF8'),'sha256'),'hex'))",[f.org,f.actor,object,op,call,operation]);
  const lookup=async(actor=f.actor,org=f.org)=>(await worker("select agrelli_journey.saved_view_ai_lookup_by_call_v1($1,$2,$3) result",[org,actor,call])).rows[0].result;
  return {object,op,call,operation,lookup};
}
it("issues fresh, replays exact with original session, preserves semantic turn", async () => {
  const f=await setup();
  const first=await f.issue(), replay=await f.issue();
  const {savedViewToolCallReceiptSchema}=await import("../../lib/agrelli/journey/saved-views/application-contract");
  expect(savedViewToolCallReceiptSchema.safeParse(first).success).toBe(true);
  expect(first.outcome).toBe("fresh"); expect(replay.outcome).toBe("replay");
  expect(replay.binding).toEqual(first.binding); expect(replay.binding.issued_session_id).toBe(f.session);
  const row=(await pool.query("select committed_revision,content,tool_coordination_revision from agrelli_journey.analytics_conversation_turns where turn_id=$1",[f.turn.turn_id])).rows[0];
  expect(row.committed_revision).toBeNull(); expect(row.content).toBeNull(); expect(Number(row.tool_coordination_revision)).toBe(3);
  const absent=(await worker("select agrelli_journey.saved_view_ai_lookup_by_call_v1($1,$2,$3) result",[f.org,f.actor,first.binding.server_call_id])).rows[0].result;
  expect(absent.state).toBe("not_found"); expect((await f.issue()).outcome).toBe("replay");
});
it("rejects cross actor/org/turn and input/slot/name conflicts",async()=>{
 const f=await setup(); await f.issue();
 for(const change of [{1:randomUUID()},{0:randomUUID()},{4:randomUUID()},{5:2},{5:-1},{5:24},{2:null},{6:"sql"},{7:{run_id:randomUUID()}}]) {
  await expect(f.issue(change)).rejects.toThrow();
 }
 await expect(f.issue({6:"analytics_evidence",7:{run_id:f.run.run.run_id,limit:1,selection:{kind:"all"},cursor:null}})).rejects.toThrow("operation_conflict");
});
it("strict direct-worker inputs reject code, null and coerced types",async()=>{
 const f=await setup();
 for(const input of [{run_id:null},{run_id:123},{run_id:f.run.run.run_id,sql:"select 1"},[],{run_id:f.run.run.run_id.replaceAll("-","")}]) await expect(f.issue({7:input})).rejects.toThrow();
 for(const input of [{run_id:f.run.run.run_id,limit:null,selection:{kind:"all"},cursor:null},{run_id:f.run.run.run_id,limit:1,selection:{kind:"outcome",state:{maturity:null,reach:"reached"}},cursor:null},{run_id:f.run.run.run_id,limit:1,selection:{kind:"entry_page",page:{site_id:123,page_id:randomUUID(),page_version_id:randomUUID()}},cursor:null}]) await expect(f.issue({6:"analytics_evidence",7:input})).rejects.toThrow();
 const proposal={operation:"update",object_id:randomUUID(),base_revision:1,definition:{kind:"saved_view",contract_version:"journey.saved-view.v1",name:"Synthetic",query:f.run.run.query}};
 expect((await f.issue({6:"saved_view_proposal",7:proposal})).outcome).toBe("fresh");
 await expect(f.issue({5:1,6:"saved_view_proposal",7:{...proposal,issuer:true}})).rejects.toThrow();
 await expect(f.issue({5:1,6:"saved_view_proposal",7:{...proposal,base_revision:null}})).rejects.toThrow();
});
it("supports all four tool inputs with contiguous runtime slots",async()=>{
 const f=await setup();
 await f.issue();
 expect((await f.issue({5:1,6:"analytics_execute",7:{query:f.run.run.query}})).outcome).toBe("fresh");
 expect((await f.issue({5:2,6:"analytics_evidence",7:{run_id:f.run.run.run_id,limit:100,selection:{kind:"all"},cursor:null}})).outcome).toBe("fresh");
 expect((await f.issue({5:3,6:"saved_view_proposal",7:{operation:"revert",object_id:randomUUID(),base_revision:2,restore_revision:1}})).outcome).toBe("fresh");
});
it("RR concurrent issuers produce only one fresh call per slot",async()=>{
 const f=await setup(); const a=await pool.connect(),b=await pool.connect();
 try {
  for(const c of [a,b]){await c.query("begin isolation level repeatable read");await c.query("set local role agrelli_worker");await c.query("select 1 from agrelli_journey.read_conversation_issuance_v1($1,$2,$3,$4)",[f.org,f.actor,f.run.run.run_id,f.turn.turn_id]);}
  // Both readers hold shared turn locks; release the first snapshot before issuance via a fresh contender.
  await a.query("rollback");
  const pending=f.issue();
  await b.query("rollback");
  expect((await pending).outcome).toBe("fresh");
  const outcomes=await Promise.allSettled([f.issue({5:1}),f.issue({5:1})]);
  expect(outcomes.filter(x=>x.status==="fulfilled" && x.value.outcome==="fresh")).toHaveLength(1);
  expect(Number((await pool.query("select count(*) n from agrelli_journey.analytics_tool_calls where turn_id=$1",[f.turn.turn_id])).rows[0].n)).toBe(2);
 }finally{a.release();b.release();}
});
it("historical receipt survives later head and recovers without a call row",async()=>{
 const f=await setup(),s=await saved(f);
 const result=await s.lookup();
 const {savedViewApplicationLookupSchema}=await import("../../lib/agrelli/journey/saved-views/application-contract");
 expect(savedViewApplicationLookupSchema.safeParse(result).success).toBe(true);
 expect(result.readback.version.revision).toBe(2); expect(result.readback.version.definition.name).toBe("Synthetic");
 expect((await s.lookup(randomUUID())).state).toBe("not_found");expect((await s.lookup(f.actor,randomUUID())).state).toBe("not_found");
 expect((await worker("select agrelli_journey.saved_view_ai_lookup_final_v1($1,$2,$3,$4) result",[f.org,f.actor,s.call,result])).rows[0].result).toBe(true);
 expect((await worker("select agrelli_journey.saved_view_ai_lookup_final_v1($1,$2,$3,$4) result",[f.org,f.actor,s.call,{...result,state:"not_found"}])).rows[0].result).toBe(false);
 expect((await worker("select agrelli_journey.saved_view_ai_receipt_read_v1($1,$2,$3) result",[f.org,f.actor,s.op])).rows[0].result).toEqual(result.readback);
});
it("pending historical lookup never returns a committed receipt",async()=>{
 const f=await setup(),s=await saved(f,"pending");
 const result=await s.lookup();expect(result.state).toBe("pending");expect(result.application).toBe("unavailable");
 await expect(worker("select agrelli_journey.saved_view_ai_receipt_read_v1($1,$2,$3)",[f.org,f.actor,s.op])).rejects.toThrow("not_found");
});
it("purge deletes calls without blocking saved-view history",async()=>{
 const f=await setup(),s=await saved(f);await f.issue();
 await pool.query("update agrelli_journey.analytics_conversations set expires_at=clock_timestamp()-interval '1 second' where organization_id=$1 and actor_id=$2",[f.org,f.actor]);
 await pool.query("select agrelli_journey.purge_retained_v1()");
 expect(Number((await pool.query("select count(*) n from agrelli_journey.analytics_tool_calls where turn_id=$1",[f.turn.turn_id])).rows[0].n)).toBe(0);
 expect((await s.lookup()).state).toBe("committed");await expect(f.issue()).rejects.toThrow("run_expired");
 expect(Number((await pool.query("select count(*) n from agrelli_journey.analytics_turn_attempts where turn_id=$1",[f.turn.turn_id])).rows[0].n)).toBe(0);
 const recovered=await f.recover();expect(recovered.state).toBe("not_found");
 expect(Number((await pool.query("select count(*) n from agrelli_journey.analytics_conversations where organization_id=$1 and actor_id=$2",[f.org,f.actor])).rows[0].n)).toBe(1);
 await pool.query("delete from agrelli_journey.analytics_conversations where organization_id=$1 and actor_id=$2",[f.org,f.actor]);
 expect((await s.lookup()).state).toBe("committed");
});
it("human delete cascades AI history and lookup absence cannot recreate",async()=>{
 const f=await setup(),s=await saved(f);
 await pool.query("insert into agrelli_journey.saved_view_limits values($1,'fixture.v1',2,3,4,0)",[f.org]);
 const content={action:"delete",object_id:s.object,base_revision:3};
 const op=(await worker("select agrelli_journey.saved_view_issue_v1($1,$2,$3,$4) result",[f.org,f.actor,f.session,content])).rows[0].result;
 await worker("select agrelli_journey.saved_view_commit_v1($1,$2,$3,$4,$5)",[f.org,f.actor,f.session,op.operation_id,content]);
 expect((await s.lookup()).state).toBe("not_found");expect((await s.lookup()).state).toBe("not_found");
 expect(Number((await pool.query("select count(*) n from agrelli_journey.saved_view_ai_operations where id=$1",[s.op])).rows[0].n)).toBe(0);
});
it("ACL denies raw data/AI mutation and enforces RR on historical reads",async()=>{
 const f=await setup(),s=await saved(f);
 for(const table of ["analytics_turn_attempts","analytics_tool_calls","saved_view_ai_operations"]) await expect(worker(`select * from agrelli_journey.${table}`)).rejects.toThrow("permission denied");
 expect((await pool.query("select to_regprocedure('agrelli_journey.saved_view_ai_apply_v1(uuid,uuid,uuid,uuid,uuid,jsonb)') fn")).rows[0].fn).toBeNull();
 for(const role of ["anon","authenticated","service_role"]){ const c=await pool.connect();try{await c.query("begin");await c.query(`set local role ${role}`);await expect(c.query("select agrelli_journey.saved_view_ai_lookup_by_call_v1($1,$2,$3)",[f.org,f.actor,s.call])).rejects.toThrow("permission denied");await c.query("rollback");}finally{c.release();}}
 await expect(pool.query("select agrelli_journey.saved_view_version_read_v1($1,$2,$3,2)",[f.org,f.actor,s.object])).rejects.toThrow("snapshot_required");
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
    expect([...next].some((k) => k.endsWith("/analytics_tool_calls"))).toBe(true);
    writeFileSync("lib/database.types.ts", generated);
  },
);

it("claim is single fresh, replay cannot recover continuation and question divergence conflicts",async()=>{
 const f=await setup(false),first=await f.claim();
 const {savedViewAttemptReceiptSchema,savedViewAttemptRecoverySchema}=await import("../../lib/agrelli/journey/saved-views/application-contract");
 expect(savedViewAttemptReceiptSchema.safeParse(first.receipt).success).toBe(true);
 expect(first.receipt.outcome).toBe("fresh");expect(typeof first.continuation === "string").toBe(true);
 const replay=await f.claim("Pergunta protegida",randomUUID());
 expect(replay.receipt.outcome).toBe("replay");expect(replay.continuation===null).toBe(true);
 expect(replay.receipt.binding.issued_session_id).toBe(f.session);
 await expect(f.claim("Pergunta diferente")).rejects.toThrow("operation_conflict");
 const recovery=await f.recover();expect(savedViewAttemptRecoverySchema.safeParse(recovery).success).toBe(true);expect(recovery.calls).toEqual([]);
 expect(JSON.stringify(recovery).includes(first.continuation)).toBe(false);
 expect(JSON.stringify(first.receipt).includes(first.continuation)).toBe(false);
 // Lost response cannot supply the original request-scoped capability.
 await expect(f.issue()).rejects.toThrow("forbidden");
 expect((await f.recover()).calls).toEqual([]);
});
it("concurrent claims have exactly one fresh continuation",async()=>{
 const f=await setup(false);
 const outcomes=await Promise.allSettled([f.claim(),f.claim()]);
 expect(outcomes.filter(x=>x.status==="fulfilled"&&x.value.receipt.outcome==="fresh").length).toBe(1);
 expect(outcomes.filter(x=>x.status==="fulfilled"&&x.value.continuation!==null).length).toBe(1);
 expect((await f.claim()).continuation===null).toBe(true);
});
it("recovered attempt cannot add slots without capability or in another session",async()=>{
 const f=await setup();await f.issue();
 const replay=await f.claim();expect(replay.receipt.outcome).toBe("replay");
 await expect(f.issue({5:1},null)).rejects.toThrow("forbidden");
 await expect(f.issue({5:1},"0".repeat(64))).rejects.toThrow("forbidden");
 await expect(f.issue({5:1,2:randomUUID()})).rejects.toThrow("forbidden");
 const recovery=await f.recover();expect(recovery.calls.map((x:{binding:{tool_slot:number}})=>x.binding.tool_slot)).toEqual([0]);
 const {savedViewAttemptRecoverySchema}=await import("../../lib/agrelli/journey/saved-views/application-contract");expect(savedViewAttemptRecoverySchema.safeParse(recovery).success).toBe(true);
 expect((await worker("select agrelli_journey.analytics_recover_turn_attempt_final_v1($1,$2,$3,$4,$5) result",[f.org,f.actor,f.run.run.run_id,f.turn.turn_id,recovery])).rows[0].result).toBe(true);
});
it("attempt expiry is enforced before issuance without deleting committed history",async()=>{
 const f=await setup(),s=await saved(f);
 // Advance the authoritative turn clock, not the immutable attempt row.
 await pool.query("update agrelli_journey.analytics_conversation_turns set expires_at=clock_timestamp()-interval '1 second' where turn_id=$1",[f.turn.turn_id]);
 await expect(f.issue()).rejects.toThrow("run_expired");await expect(f.claim()).rejects.toThrow("run_expired");
 expect((await s.lookup()).state).toBe("committed");
});

it("final attempt/call gate rejects turn expiry after guard while context remains live",async()=>{
 const f=await setup(),call=await f.issue(),attempt=(await f.claim()).receipt.binding.attempt_id;
 const c=await pool.connect();
 try{
  await c.query("begin isolation level repeatable read");
  // Simulates the clock boundary encountered after an external guard; no real sleep/timeout increase.
  await c.query("update agrelli_journey.analytics_conversation_turns set expires_at=clock_timestamp()-interval '1 microsecond' where turn_id=$1",[f.turn.turn_id]);
  await c.query("set local role agrelli_worker");
  expect((await c.query("select agrelli_journey.check_conversation_live_v1($1,$2,$3) result",[f.org,f.actor,f.run.run.run_id])).rows[0].result).toBe(true);
  await expect(c.query("select agrelli_journey.check_tool_call_live_v1($1,$2,$3,$4,$5,$6,$7)",[f.org,f.actor,f.session,f.run.run.run_id,f.turn.turn_id,attempt,call.binding.server_call_id])).rejects.toThrow("run_expired");
  await c.query("rollback");
 }finally{c.release();}
 expect((await worker("select agrelli_journey.check_turn_attempt_live_v1($1,$2,$3,$4,$5) result",[f.org,f.actor,f.run.run.run_id,f.turn.turn_id,attempt])).rows[0].result).toBe(true);
});
