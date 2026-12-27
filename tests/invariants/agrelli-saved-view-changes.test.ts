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

const claimSql = "select * from agrelli_journey.analytics_claim_turn_attempt_v2($1,$2,$3,$4,$5,$6,$7::jsonb)";
const callSql = "select * from agrelli_journey.analytics_issue_tool_call_v2($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb)";
const changeSql = "select agrelli_journey.saved_view_change_v2($1,$2,$3,$4,$5,$6,$7,$8) result";
const finalSql = "select agrelli_journey.saved_view_change_final_v2($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) result";
async function setup(baseRevision = 1) {
  const f = await fixture();
  const run = await createJourneyRun(await f.currentQuery(), f.dependencies);
  const actor = randomUUID(), session = randomUUID(), object = randomUUID();
  const definition = { contract_version: "journey.saved-view.v1", kind: "saved_view", name: "Before", query: run.run.query };
  await pool.query("insert into agrelli_journey.saved_view_limits values($1,'fixture',20,20,20,0)", [f.org]);
  await pool.query("insert into agrelli_journey.saved_views(organization_id,owner_user_id,id,revision) values($1,$2,$3,1)", [f.org,actor,object]);
  await pool.query("insert into agrelli_journey.saved_view_versions(organization_id,owner_user_id,object_id,revision,definition,content_digest,operation_id,actor_session_id) values($1,$2,$3,1,$4,encode(extensions.digest($4::jsonb::text,'sha256'),'hex'),$5,$6)", [f.org,actor,object,definition,randomUUID(),session]);
  if(baseRevision===2) {
    await pool.query("insert into agrelli_journey.saved_view_versions(organization_id,owner_user_id,object_id,revision,definition,content_digest,operation_id,actor_session_id) values($1,$2,$3,2,$4,encode(extensions.digest($4::jsonb::text,'sha256'),'hex'),$5,$6)",[f.org,actor,object,{...definition,name:"Current second"},randomUUID(),session]);
    await pool.query("update agrelli_journey.saved_views set revision=2 where id=$1",[object]);
  }
  const turn = (await worker("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3) result", [f.org,actor,run.run.run_id])).rows[0].result;
  const selection = {object_id:object,base_revision:baseRevision};
  const claimArgs = [f.org,actor,session,run.run.run_id,turn.turn_id,"Pergunta protegida",selection];
  const claim = async (changes: Record<number,unknown>={}) => (await worker(claimSql,claimArgs.map((v,i)=> i in changes ? changes[i] : v))).rows[0];
  const fresh = await claim();
  const attempt = fresh.receipt.binding.attempt_id;
  // Capacidades ficam somente nesta closure; nenhuma asserção imprime valores.
  const issue = async (input: unknown={operation:"update",definition:{...definition,name:"After"}}, slot=0, tool="saved_view_change") => {
    const row=(await worker(callSql,[f.org,actor,session,run.run.run_id,turn.turn_id,attempt,fresh.continuation,slot,tool,input])).rows[0];
    const args=[f.org,actor,session,attempt,fresh.continuation,row.receipt.binding.server_call_id,row.call_continuation,run.run.run_id];
    return {
      receipt: row.receipt, hasContinuation: typeof row.call_continuation === "string",
      async change(overrides: Record<number,unknown>={}, beforeFinal?: (client: pg.PoolClient)=>Promise<void>, afterSnapshot?: ()=>Promise<void>) {
        const c=await pool.connect();
        try {
          await c.query("begin isolation level repeatable read"); await c.query("set local role agrelli_worker");
          await c.query("select pg_current_snapshot()");
          if(afterSnapshot) await afterSnapshot();
          const values=args.map((v,i)=>i in overrides ? overrides[i] : v);
          const result=(await c.query(changeSql,values)).rows[0].result;
          if(beforeFinal) await beforeFinal(c);
          const gate=(await c.query(finalSql,[...values,result])).rows[0].result;
          if(gate !== true) throw new Error("final_gate_failed");
          await c.query("commit"); return result;
        } catch(e) {await c.query("rollback");throw e;} finally {c.release();}
      },
    };
  };
  const manifest = async () => {
    const c=await pool.connect();
    try {await c.query("begin isolation level repeatable read"); await c.query("select agrelli_journey.saved_view_manifest_put_v1($1,'fixture.v1','fixture.manifest',$2,array['update','revert'])",[f.org,f.config.versions]);await c.query("commit");}
    catch(e){await c.query("rollback");throw e;} finally{c.release();}
  };
  const grant = async (max=1) => {
    const id=randomUUID();
    await pool.query("insert into agrelli_journey.saved_view_grants(organization_id,owner_user_id,object_id,id,executor,executor_version,operations,valid_from,valid_until,max_applications,issued_session_id) values($1,$2,$3,$4,'journey_assistant','journey.assistant.v1',array['update','revert'],clock_timestamp()-interval '1 minute',clock_timestamp()+interval '1 hour',$5,$6)",[f.org,actor,object,id,max,session]);
    return id;
  };
  const recover=async()=> (await worker("select agrelli_journey.analytics_recover_turn_attempt_v2($1,$2,$3,$4) result",[f.org,actor,run.run.run_id,turn.turn_id])).rows[0].result;
  return {...f,run,actor,session,object,definition,turn,selection,claim,issue,manifest,grant,recover,attempt};
}

it("v2 binds selection, preserves first session and never recovers continuations",async()=>{
 const f=await setup(); const replay=await f.claim();
 expect(replay.receipt.outcome).toBe("replay"); expect(replay.continuation===null).toBe(true);
 expect((await f.claim({2:randomUUID()})).receipt.binding.issued_session_id).toBe(f.session);
 await expect(f.claim({5:"Outra pergunta"})).rejects.toThrow("operation_conflict");
 await expect(f.claim({6:{...f.selection,base_revision:2}})).rejects.toThrow("operation_conflict");
 const a=await f.issue(),b=await f.issue(); expect(a.hasContinuation).toBe(true);expect(b.hasContinuation).toBe(false);
 expect(b.receipt.binding).toEqual(a.receipt.binding);
 const recovery=await f.recover(); expect(recovery.calls).toHaveLength(1);
 expect(JSON.stringify(recovery).includes("continuation_hash")).toBe(false);
 await expect(worker("select * from agrelli_journey.analytics_claim_turn_attempt_v1($1,$2,$3,$4,$5,$6)",[f.org,f.actor,f.session,f.run.run.run_id,f.turn.turn_id,"Pergunta protegida"])).rejects.toThrow("operation_conflict");
});
it("no_change needs current selected base but no manifesto or grant",async()=>{
 const f=await setup();const call=await f.issue({operation:"update",definition:f.definition});
 const artifact=await call.change({7:null});
 const {savedViewM3NoChangeArtifactSchema}=await import("../../lib/agrelli/journey/saved-views/m3-artifact-contract");
 expect(savedViewM3NoChangeArtifactSchema.safeParse(artifact).success).toBe(true);
 expect((await pool.query("select count(*) n from agrelli_journey.saved_view_ai_operations where organization_id=$1",[f.org])).rows[0].n).toBe("0");
 await pool.query("insert into agrelli_journey.saved_view_versions(organization_id,owner_user_id,object_id,revision,definition,content_digest,operation_id,actor_session_id) values($1,$2,$3,2,$4,encode(extensions.digest($4::jsonb::text,'sha256'),'hex'),$5,$6)",[f.org,f.actor,f.object,f.definition,randomUUID(),f.session]);
 await pool.query("update agrelli_journey.saved_views set revision=2 where id=$1",[f.object]);
 await expect(call.change({7:null})).rejects.toThrow("version_conflict");
});
it("manifest is absent by default; worker cannot promote or self-grant",async()=>{
 const f=await setup();await f.grant();const call=await f.issue();
 await expect(call.change()).rejects.toThrow("unavailable");
 await expect(worker("select agrelli_journey.saved_view_manifest_put_v1($1,'fixture.v1','x','{}',array['update'])",[f.org])).rejects.toThrow("permission denied");
 await expect(worker("insert into agrelli_journey.saved_view_effective_manifests(organization_id) values($1)",[f.org])).rejects.toThrow("permission denied");
});
it("atomically commits last quota unit and returns strict historical artifact",async()=>{
 const f=await setup();await f.manifest();const grant=await f.grant();const call=await f.issue();
 const result=await call.change();
 const {savedViewM3ChangedArtifactSchema,savedViewM3HistoryPageSchema}=await import("../../lib/agrelli/journey/saved-views/m3-artifact-contract");
 expect(savedViewM3ChangedArtifactSchema.safeParse(result).success).toBe(true);
 expect((await pool.query("select consumed from agrelli_journey.saved_view_grants where id=$1",[grant])).rows[0].consumed).toBe("1");
 await pool.query("update agrelli_journey.saved_view_grants set revoked_at=clock_timestamp() where id=$1",[grant]);
 expect(await call.change({4:null,6:null})).toEqual(result);
 const page=(await worker("select agrelli_journey.saved_view_committed_history_v2($1,$2,$3,50,null) result",[f.org,f.actor,f.object])).rows[0].result;
 expect(savedViewM3HistoryPageSchema.safeParse(page).success).toBe(true);
 expect(JSON.stringify(result)).not.toMatch(/issued_session_id|manifest_id|grant_id|continuation/);
});
it("refuses ambiguous grants instead of selecting a permissive one",async()=>{
 const f=await setup();await f.manifest();await f.grant();await f.grant(2);const call=await f.issue();
 await expect(call.change()).rejects.toThrow("grant_ambiguous");
});
it("rejects session, actor, call and continuation substitution before effects",async()=>{
 const f=await setup();await f.manifest();await f.grant();const call=await f.issue();
 for(const overrides of [{2:randomUUID()},{1:randomUUID()},{5:randomUUID()},{4:"0".repeat(64)},{6:"0".repeat(64)}]) await expect(call.change(overrides)).rejects.toThrow();
 expect((await pool.query("select revision from agrelli_journey.saved_views where id=$1",[f.object])).rows[0].revision).toBe("1");
});
it("same slot replay has no call capability and cannot newly apply",async()=>{
 const f=await setup();await f.manifest();await f.grant();await f.issue();const replay=await f.issue();
 await expect(replay.change()).rejects.toThrow("forbidden");
});
it("refuses arbitrary code and model-owned selection/authority",async()=>{
 const f=await setup();
 for(const input of [{operation:"execute",code:"return 1"},{operation:"update",definition:f.definition,object_id:f.object},{operation:"update",definition:f.definition,grant_id:randomUUID()}]) await expect(f.issue(input)).rejects.toThrow("invalid_query");
 await expect(f.issue(undefined,1)).rejects.toThrow("operation_conflict");
});
it("matches TS fingerprint for Unicode, escaping, null selection and canonical UUID",async()=>{
 const {savedViewM3ClaimFingerprint}=await import("../../lib/agrelli/journey/saved-views/m3-attempt-contract");
 for(const question of ["ação","a😀b","a\u2028b","a\u2029b",'a"\\b',"a\u0001\t\n\r\b\fb"]) for(const selection of [null,{object_id:randomUUID().toUpperCase(),base_revision:9007199254740991}]) {
  const actual=(await pool.query("select agrelli_journey.m3_claim_binding_v1($1,$2::jsonb) result",[question,JSON.stringify(selection)])).rows[0].result;
  expect(actual).toEqual(savedViewM3ClaimFingerprint({contract_version:"journey.saved-view.m3.v1",protected_question:question,selection}));
 }
});
it("final gate rejects turn expiry while context remains live and rolls back quota",async()=>{
 const f=await setup();await f.manifest();const grant=await f.grant();const call=await f.issue();
 await pool.query("update agrelli_journey.analytics_conversation_turns set expires_at=clock_timestamp()+interval '250 milliseconds' where turn_id=$1",[f.turn.turn_id]);
 await expect(call.change({},async c=>{await c.query("select pg_sleep(0.3)");})).rejects.toThrow("run_expired");
 expect((await pool.query("select consumed from agrelli_journey.saved_view_grants where id=$1",[grant])).rows[0].consumed).toBe("0");
 expect((await pool.query("select revision from agrelli_journey.saved_views where id=$1",[f.object])).rows[0].revision).toBe("1");
});
it("grant expiration in authorization guard prevents commit",async()=>{
 const f=await setup();await f.manifest();const grant=await f.grant();const call=await f.issue();
 await pool.query("update agrelli_journey.saved_view_grants set valid_until=clock_timestamp()+interval '250 milliseconds' where id=$1",[grant]);
 await expect(call.change({},async c=>{await c.query("select pg_sleep(0.3)");})).rejects.toThrow("forbidden");
 expect((await pool.query("select consumed from agrelli_journey.saved_view_grants where id=$1",[grant])).rows[0].consumed).toBe("0");
});
it("committed recovery survives later update, revoked grant and content purge",async()=>{
 const f=await setup();await f.manifest();const grant=await f.grant();const call=await f.issue();const expected=await call.change();
 await pool.query("insert into agrelli_journey.saved_view_versions(organization_id,owner_user_id,object_id,revision,definition,content_digest,operation_id,actor_session_id) values($1,$2,$3,3,$4,encode(extensions.digest($4::jsonb::text,'sha256'),'hex'),$5,$6)",[f.org,f.actor,f.object,{...f.definition,name:"Later"},randomUUID(),f.session]);
 await pool.query("update agrelli_journey.saved_views set revision=3 where id=$1",[f.object]);
 await pool.query("update agrelli_journey.saved_view_grants set revoked_at=clock_timestamp() where id=$1",[grant]);
 await pool.query("update agrelli_journey.analytics_conversations set state='expired' where organization_id=$1 and actor_id=$2 and context_run_id=$3",[f.org,f.actor,f.run.run.run_id]);
 expect((await f.recover()).state).toBe("not_found");
 expect(await call.change({4:null,6:null})).toEqual(expected);
 await pool.query("delete from agrelli_journey.saved_views where id=$1",[f.object]);
 await expect(call.change({4:null,6:null})).rejects.toThrow("not_found");
 const absent=(await worker("select agrelli_journey.saved_view_ai_lookup_by_call_v1($1,$2,$3) result",[f.org,f.actor,call.receipt.binding.server_call_id])).rows[0].result;
 expect(absent.state).toBe("not_found");
});
it("different existing selected target conflicts before provider replay",async()=>{
 const f=await setup();const other=randomUUID();
 await pool.query("insert into agrelli_journey.saved_views(organization_id,owner_user_id,id,revision) values($1,$2,$3,1)",[f.org,f.actor,other]);
 await expect(f.claim({6:{object_id:other,base_revision:1}})).rejects.toThrow("operation_conflict");
 await expect(f.claim({1:randomUUID()})).rejects.toThrow("not_found");
 await expect(f.claim({0:randomUUID()})).rejects.toThrow();
});
it("SQL query fingerprint agrees with TS for actual retained query",async()=>{
 const f=await setup();const {savedViewQueryDigest}=await import("../../lib/agrelli/journey/saved-views/validation");
 const digest=(await pool.query("select agrelli_journey.m3_query_digest_v1($1::jsonb) digest",[f.run.run.query])).rows[0].digest;
 expect(digest).toBe(savedViewQueryDigest(f.run.run.query));
});
it("preview must match the frozen definition, and grant quota cannot be summed",async()=>{
 const f=await setup();await f.manifest();const grant=await f.grant();
 const call=await f.issue({operation:"update",definition:{...f.definition,name:"Other",query:{...f.definition.query,as_of:"2090-01-01T00:00:00Z"}}});
 await expect(call.change()).rejects.toThrow("preview_mismatch");
 await pool.query("update agrelli_journey.saved_view_grants set consumed=max_applications where id=$1",[grant]);
 const next=await f.issue(undefined,1);await expect(next.change()).rejects.toThrow("limit_exceeded");
});
it("revert copies immutable history into a new revision",async()=>{
 const f=await setup(2);await f.manifest();await f.grant();const call=await f.issue({operation:"revert",restore_revision:1});
 const result=await call.change();expect(result.receipt.action).toBe("revert");expect(result.receipt.restore_revision).toBe(1);expect(result.receipt.revision).toBe(3);
 expect(result.diff.after.definition).toEqual(f.definition);
});
it("two concurrent fresh claims have at most one continuation",async()=>{
 const f=await setup();const turn=(await worker("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3) result",[f.org,f.actor,f.run.run.run_id])).rows[0].result;
 const args=[f.org,f.actor,f.session,f.run.run.run_id,turn.turn_id,"Concurrent",f.selection];
 const outcomes=await Promise.all([0,1].map(async()=>{
  try {const r=(await worker(claimSql,args)).rows[0];return {outcome:r.receipt.outcome,hasContinuation:typeof r.continuation==="string"};}
  catch(e){return {outcome:(e as {code?:string}).code,hasContinuation:false};}
 }));
 expect(outcomes.filter(v=>v.outcome==="fresh")).toHaveLength(1);expect(outcomes.filter(v=>v.hasContinuation)).toHaveLength(1);
 expect(outcomes.every(v=>["fresh","replay","40001"].includes(v.outcome ?? ""))).toBe(true);
 const recovered=(await worker(claimSql,args)).rows[0];expect(recovered.receipt.outcome).toBe("replay");expect(recovered.continuation===null).toBe(true);
});
it("concurrent changes do not double-consume or bypass CAS",async()=>{
 const f=await setup();await f.manifest();const grant=await f.grant(2);const first=await f.issue(),second=await f.issue({operation:"update",definition:{...f.definition,name:"Second"}},1);
 const states=await Promise.allSettled([first.change(),second.change()]);expect(states.filter(v=>v.status==="fulfilled")).toHaveLength(1);
 expect((await pool.query("select revision from agrelli_journey.saved_views where id=$1",[f.object])).rows[0].revision).toBe("2");
 expect((await pool.query("select consumed from agrelli_journey.saved_view_grants where id=$1",[grant])).rows[0].consumed).toBe("1");
});
it("new concurrent grant invalidates a stale RR snapshot before apply",async()=>{
 const f=await setup();await f.manifest();await f.grant();const call=await f.issue();
 await expect(call.change({},undefined,async()=>{
  const c=await pool.connect();try{
   await c.query("begin isolation level repeatable read");
   await c.query("select agrelli_journey.saved_view_lock_v1($1,$2,$3)",[f.org,f.actor,f.object]);
   await c.query("insert into agrelli_journey.saved_view_grants(organization_id,owner_user_id,object_id,executor,executor_version,operations,valid_from,valid_until,max_applications,issued_session_id) values($1,$2,$3,'journey_assistant','journey.assistant.v1',array['update'],clock_timestamp()-interval '1 minute',clock_timestamp()+interval '1 hour',1,$4)",[f.org,f.actor,f.object,f.session]);
   await c.query("commit");
  }catch(e){await c.query("rollback");throw e;}finally{c.release();}
 })).rejects.toMatchObject({code:"40001"});
 await expect(call.change()).rejects.toThrow("grant_ambiguous");
});
it("original claim recovers after its own change advances head, but new stale claim conflicts",async()=>{
 const f=await setup();await f.manifest();await f.grant();const call=await f.issue();await call.change();
 const replay=await f.claim();expect(replay.receipt.outcome).toBe("replay");expect(replay.receipt.continuation).toBe("recovery_only");expect(replay.continuation===null).toBe(true);
 await expect(f.claim({6:{...f.selection,base_revision:2}})).rejects.toThrow("operation_conflict");
 const newTurn=(await worker("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3) result",[f.org,f.actor,f.run.run.run_id])).rows[0].result;
 await expect(f.claim({4:newTurn.turn_id})).rejects.toThrow("version_conflict");
 await pool.query("delete from agrelli_journey.saved_views where id=$1",[f.object]);
 await expect(f.claim()).rejects.toThrow("not_found");
});
it("closed turn rejects an uncommitted fresh call but preserves committed recovery",async()=>{
 const f=await setup();await f.manifest();await f.grant(2);const applied=await f.issue();const result=await applied.change();
 const pending=await f.issue({operation:"update",definition:{...f.definition,name:"Later"}},1);
 await pool.query("update agrelli_journey.analytics_conversation_turns set committed_revision=1 where turn_id=$1",[f.turn.turn_id]);
 await expect(pending.change()).rejects.toThrow("operation_conflict");
 expect(await applied.change({4:null,6:null})).toEqual(result);
 const replay=await f.claim();expect(replay.receipt.outcome).toBe("replay");expect(replay.continuation===null).toBe(true);
});

async function m3StoreFixture(f: Awaited<ReturnType<typeof setup>>, testManifest = false) {
 const {createRequestSavedViewM3Store,createSavedViewM3Store}=await import("../../lib/agrelli/journey/saved-views/m3-store");
 const {dispatchAnalytics}=await import("../../lib/agrelli/journey/analytics/transport");
 const turn=(await worker("select agrelli_journey.issue_conversation_turn_v1($1,$2,$3) result",[f.org,f.actor,f.run.run.run_id])).rows[0].result;
 const identity={organization_id:f.org,actor_id:f.actor,session_id:f.session};
 const invocation={...identity,context_run_id:f.run.run.run_id,turn_id:turn.turn_id as string,expires_at:turn.expires_at as string,nonce:randomUUID(),executor:"journey_assistant" as const,executor_version:"journey.assistant.v1" as const};
 const deps={authority:{freshHuman:async()=>identity,revalidate:async()=>invocation},connect:()=>pool.connect(),signal:new AbortController().signal,
  proposal:{analytics:{...f.dependencies,dispatch:dispatchAnalytics},readConfiguration:async()=>f.config,now:()=>new Date().toISOString()}};
 // Explicit synthetic trusted source in the disposable harness; no runtime promotion.
 const store=testManifest?createSavedViewM3Store(deps,{resolve:async()=>{
  const row=(await pool.query("select to_jsonb(m) descriptor,encode(extensions.digest(convert_to(to_jsonb(m)::text,'UTF8'),'sha256'),'hex') digest from agrelli_journey.saved_view_effective_manifests m where organization_id=$1",[f.org])).rows[0];
  return row??null;
 }}):createRequestSavedViewM3Store(deps);
 const material={contract_version:"journey.saved-view.m3.v1",protected_question:"Store sintético",selection:f.selection};
 const claim=await store.claimAttempt(invocation,material);
 if(!claim.handle)throw new Error("expected fresh synthetic claim");
 const issue=async(definition:unknown,slot=0)=>{
  const call=await store.issueCall(claim.handle,slot,{contract_version:"journey.saved-view.m3.v1",tool:"saved_view_change",input:{operation:"update",definition}});
  if(!call.handle)throw new Error("expected fresh synthetic call");return {...call,handle:call.handle};
 };
 return {store,issue,claim,invocation,material};
}
it("M3 store integration — commits no_change and preserves recovery without granting mutation",async()=>{
 const f=await setup(),s=await m3StoreFixture(f);
 const call=await s.issue(f.definition);
 const artifact=await s.store.change(call.handle);
 expect(artifact.kind).toBe("no_change");
 expect((await pool.query("select count(*) n from agrelli_journey.saved_view_ai_operations where organization_id=$1",[f.org])).rows[0].n).toBe("0");
 await expect(s.store.change(call.handle)).rejects.toThrow("forbidden");
 const changed=await s.issue({...f.definition,name:"Sem promoção"},1);
 expect((await s.store.change(changed.handle)).kind).toBe("unavailable");
 expect((await s.store.recoverAttempt({context_run_id:s.invocation.context_run_id,turn_id:s.invocation.turn_id})).state).toBe("recovery_only");
 expect((await s.store.claimAttempt(s.invocation,s.material)).receipt.outcome).toBe("replay");
});
it("M3 store integration — test-owned manifest commits exact preview and reads durable receipt",async()=>{
 const f=await setup();await f.manifest();const grant=await f.grant();
 const s=await m3StoreFixture(f,true),call=await s.issue({...f.definition,name:"Store after"});
 const artifact=await s.store.change(call.handle);
 expect(artifact.kind).toBe("changed");
 expect((await pool.query("select consumed from agrelli_journey.saved_view_grants where id=$1",[grant])).rows[0].consumed).toBe("1");
 expect((await s.store.lookupCall(call.receipt.binding.server_call_id)).state).toBe("committed");
 const page=await s.store.listCommittedHistory({contract_version:"journey.saved-view.m3.v1",view:"committed",object_id:f.object,limit:10,after_revision:null});
 expect(page.items).toEqual([artifact]);
 expect((await s.store.readVersion(f.object,1)).definition.name).toBe("Before");
 await pool.query("update agrelli_journey.analytics_conversation_turns set expires_at=clock_timestamp()-interval '1 second' where turn_id=$1",[s.invocation.turn_id]);
 await pool.query("update agrelli_journey.saved_view_grants set revoked_at=clock_timestamp() where id=$1",[grant]);
 expect((await s.store.lookupCall(call.receipt.binding.server_call_id)).state).toBe("committed");
 expect((await s.store.listCommittedHistory({contract_version:"journey.saved-view.m3.v1",view:"committed",object_id:f.object,limit:10,after_revision:null})).items).toEqual([artifact]);
});
