import { createHash, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { loadavg } from "node:os";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import { ingestFingerprint360, fingerprint360Reference } from "../../lib/agrelli/fingerprint/360/ingest";
import { PostgresFingerprint360Repository } from "../../lib/agrelli/fingerprint/360/postgres";
import { analyticsPageKey, type AnalyticsQuery } from "../../lib/agrelli/journey/analytics/contract";
import { JOURNEY_RETAINED_VERSIONS, type JourneyConfiguration } from "../../lib/agrelli/journey/analytics/configuration";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../../lib/agrelli/journey/analytics/investigator-contract";
import { createJourneyRun, readJourneyRun, replayJourneyRun, type JourneyStorageDependencies } from "../../lib/agrelli/journey/analytics/run-store";
import { readJourneyEvidence, readJourneyEpisodeFacts } from "../../lib/agrelli/journey/analytics/evidence-store";
import { captureExperimentSql, captureExperimentBindings, CAPTURE_MIGRATION, CAPTURE_OBSERVATIONS_ORIGINAL } from "../fixtures/agrelli-journey-capture-experiment";
import { performanceCohort, performanceDeliveries, performanceIngressInput, PERFORMANCE_PAGES, type PerformanceOptions } from "../fixtures/agrelli-journey-performance";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use official pnpm test:db harness");
const migrationPath = "supabase/migrations/20261003010000_0251_agrelli_journey_capture_observations.sql";
const migration = readFileSync(migrationPath,"utf8");
const originalSource = readFileSync(CAPTURE_MIGRATION,"utf8");
const start = originalSource.indexOf("create or replace function agrelli_journey.capture_inputs_v1(");
const originalFunction = originalSource.slice(start,originalSource.indexOf("\nend $$;",start)+"\nend $$;".length);
const sql = captureExperimentSql(originalSource);
const pool = new pg.Pool({ host:"127.0.0.1",port:Number(process.env.TEST_DB_PORT),user:"postgres",password:"postgres",database:"postgres",max:2,statement_timeout:10000,connectionTimeoutMillis:5000 });
afterAll(async()=>{await pool.end();});
const metrics: Record<string,unknown>[]=[];
let profiling=false;
const profiled=new WeakSet<pg.PoolClient>();
async function profile(c:pg.PoolClient){
 if(!profiling||profiled.has(c))return;profiled.add(c);
 c.on("notice",n=>{const message=n.message??"";if(!message.includes("plan:"))return;try{
  const plan=JSON.parse(message.slice(message.indexOf("{")));const query=String(plan["Query Text"]??"");
  metrics.push({stage:"internal_statement",kind:query.includes("observations_360")?"observations":query.includes("journey_event_revisions")?"source":query.includes("analytics_fact_sets")?"retained_document_path":"other",statement_sha256:hash(query),duration_ms:Number(message.match(/duration: ([0-9.]+) ms/)?.[1]??0)});
 }catch{metrics.push({stage:"internal_statement",status:"parse_failed_no_raw_saved"});}});
 try{await c.query("LOAD 'auto_explain'");await c.query("set auto_explain.log_nested_statements=on; set auto_explain.log_analyze=on; set auto_explain.log_timing=off; set auto_explain.log_format='json'; set auto_explain.log_level='notice'; set auto_explain.log_min_duration='100ms'; set log_parameter_max_length=0; set log_parameter_max_length_on_error=0");}
 catch(e){metrics.push({stage:"instrumentation",status:"auto_explain_unavailable",sqlstate:e instanceof pg.DatabaseError?e.code:null});}
}
async function measure<T>(stage:string,action:()=>Promise<T>):Promise<T>{
 const begin=performance.now();try{const result=await action();metrics.push({stage,status:"ok",elapsed_ms:performance.now()-begin});return result;}
 catch(error){metrics.push({stage,status:error instanceof pg.DatabaseError&&error.code==="57014"?"timeout":"error",elapsed_ms:performance.now()-begin,sqlstate:error instanceof pg.DatabaseError?error.code:undefined});throw error;}
}
async function connectMeasured(){const c=await pool.connect();await profile(c);return {query:async(text:string,values:unknown[]=[])=>{
 const known=text.includes("capture_inputs_v1")?"capture_complete_sql":text.includes("read_run_context_v1")?"read_context_full_hash_path":text.includes("finalize_run_v1")?"finalize_sql":text.includes("read_run_v1")?"read_run_full_hash_path":text.includes("cursor_v1")?"cursor_sql":null;
 return known?measure(known,()=>c.query(text,values)):c.query(text,values);
},release:()=>c.release()};}
async function worker(text:string,args:unknown[]=[]){const c=await pool.connect();try{await c.query("begin isolation level repeatable read");await c.query("set local role agrelli_worker");const r=await c.query(text,args);await c.query("commit");return r;}catch(e){await c.query("rollback");throw e;}finally{c.release();}}
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
const metadataSql="select p.oid::text oid,p.proowner::regrole::text owner,p.proacl::text acl,p.prosecdef,p.proconfig,pg_get_function_identity_arguments(p.oid) signature from pg_proc p where p.oid='agrelli_journey.capture_inputs_v1(uuid,uuid,jsonb)'::regprocedure";
async function configure(options: PerformanceOptions) {
  const org = randomUUID(), site = randomUUID(), binding = randomUUID(), funnel = randomUUID();
  const keys = { encryptionKey: new Uint8Array(32).fill(31), identifierKey: new Uint8Array(32).fill(47), encryptionKeyVersion: "t07.synthetic.v1", identifierKeyVersion: "v1" };
  const hash = (s: string) => createHash("sha256").update(s).digest("hex");
  await pool.query("insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic T07','Synthetic T07')", [org, `t07-${org}`]);
  const connection = (await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [org, hash(org), hash(site)])).rows[0].id as string;
  const scope = { organizationId: org, connectionId: connection };
  await pool.query("insert into agrelli_journey.sites(organization_id,id,owner_key) values($1,$2,'t07-synthetic')", [org, site]);
  await pool.query("insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1,$2,$3,$4,'t07.v1','t07.synthetic.clock')", [org, binding, connection, site]);
  const pages = [];
  for (const route of Object.values(PERFORMANCE_PAGES)) {
    const page = { site_id: site, page_id: randomUUID(), page_version_id: randomUUID() };
    await pool.query("insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1,$2,$3)", [org, site, page.page_id]);
    await pool.query("insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','t07.v1','1999-01-01')", [org, page.page_version_id, site, page.page_id, binding, connection, fingerprint360Reference(scope, keys, "arrival_route", route)]);
    pages.push(page);
  }
  const policy = { version: "t07.v1", window_ms: 86_400_000, interval: "half_open", reentry: "first_eligible_anchor", reach: "strictly_after_anchor", time_basis: "client_occurred_at", identity_scope: "organization_connection_technical_identity_funnel" } as const;
  const config: JourneyConfiguration = {
    organization_id: org, connection_id: connection, funnel_version_id: funnel, configuration_version: "t07.v1",
    analytic_origin: "1999-01-01T00:00:00.000000Z", policy, entry_pages: pages.slice(0, 2), target_pages: [pages[2]!], known_history_gaps: [],
    retention: { version: "t07.synthetic.retention.v1", run_ttl_ms: 3_600_000, cursor_ttl_ms: 600_000 },
    versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "t07.synthetic.retention.v1" },
    labels: pages.map(p => ({ page: analyticsPageKey(p), label: "Synthetic T07" })), investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
  };
  await pool.query("insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)", [org, funnel, connection, config]);
  const dependencies: JourneyStorageDependencies = { authorize: async () => ({ organization_id: org }), connect: connectMeasured };
  let bytes = 0, deliveries = 0;
  await measure("ingestion_total", async () => {
    const c = await connectMeasured();
    try {
      const repo = new PostgresFingerprint360Repository(c, "v1");
      const started = performance.now();
      for (const delivery of performanceDeliveries(options)) {
        if (performance.now() - started > 120_000) throw new Error("ingestion_budget_exceeded");
        bytes += Buffer.byteLength(delivery.body); deliveries++;
        const r = await ingestFingerprint360(repo, performanceIngressInput(delivery, { ...scope, ...keys }, binding));
        if (r.status !== "processed") throw new Error(`synthetic_ingestion_${r.failureCode}`);
      }
    } finally { c.release(); }
  });
  const knownAt = (await pool.query("select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') t")).rows[0].t as string;
  const query: AnalyticsQuery = { contract_version: "agrelli.journey.analytics.v1", connection_id: connection, funnel_version_id: funnel,
    cohort: performanceCohort(options), as_of: knownAt, knowledge_mode: "as_known", policy,
    entry_pages: config.entry_pages, target_pages: config.target_pages, attribution: "entry_client_declared", relation: "eventual_reach", filters: [] };
  return { org, config, dependencies, query, input_body_bytes: bytes, deliveries };
}

it("0251 changes only the anchored observations block",()=>{
 const expectedBlock=" "+sql.variantLateral.replaceAll("($1::uuid)","p_org").replaceAll("($2::jsonb)","cfg").replaceAll("($3::jsonb)","src").replace(" as result from ("," into obs from (")+";";
 const actual=migration.slice(migration.indexOf("create or replace function"));
 expect(actual.trim()).toBe(originalFunction.replace(CAPTURE_OBSERVATIONS_ORIGINAL,expectedBlock).trim());
 expect(actual).not.toMatch(/\bgrant\b|\brevoke\b|\balter table\b/i);
});

it("0251 full retained document, revision/replay, ACL and small observation edges",async()=>{
 const f=await configure({seed:"candidate-small",arrivals:12,identities:1,distribution:"long_chain",revisionEvery:3,replayEvery:2});
 const c=await pool.connect();await c.query("begin isolation level repeatable read");
 try{
  const meta=(await c.query(metadataSql)).rows[0];
  expect(meta.owner).toBe("agrelli_fingerprint_owner");expect(meta.prosecdef).toBe(true);
  // Require coordinator-integrated baseline; do not silently apply candidate here.
  const installed=(await c.query("select prosrc from pg_proc where oid='agrelli_journey.capture_inputs_v1(uuid,uuid,jsonb)'::regprocedure")).rows[0].prosrc;
  expect(installed).toContain("join lateral (select coverage");
  const captures:Record<string,unknown>[]=[];
  for(const definition of [originalFunction,migration]){
   await c.query("savepoint function_version");await c.query(definition);
   expect((await c.query(metadataSql)).rows[0]).toEqual(meta);
   await c.query("set local role agrelli_worker");
   const result=(await c.query("select agrelli_journey.capture_inputs_v1($1,$2,$3) r",[f.org,f.config.funnel_version_id,f.query])).rows[0].r;
   await c.query("reset role");
   const row=(await c.query("select content,digest,expires_at-created_at ttl,(select count(*) from agrelli_journey.analytics_fact_sets where organization_id=$1) factsets from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",[f.org,result.fact_set_id])).rows[0];
   expect(Number(row.factsets)).toBe(1);captures.push(row);
   await c.query("rollback to savepoint function_version");
  }
  expect(captures[1]).toEqual(captures[0]);
  expect((await c.query(metadataSql)).rows[0]).toEqual(meta);
  const content=captures[1]!.content as {source_document:{events:Record<string,unknown>[]};observations:unknown[]};
  expect(content.source_document.events.length).toBeGreaterThan(12); // official revisions, exact delivery replay deduplicated
  const event=content.source_document.events[0]!;
  for(const edge of ["empty","duplicate","missing_source","missing_extraction","coverage_null"]){
   await c.query("savepoint edge");
   const e=edge==="missing_source"?{...event,source_record_id:randomUUID()}:edge==="missing_extraction"?{...event,extraction_run_id:randomUUID()}:event;
   const source={...content.source_document,events:edge==="empty"?[]:edge==="duplicate"?[e,e]:[e]};
   if(edge==="coverage_null"){
    await c.query("update agrelli_source.extraction_runs set coverage='[]'::jsonb where id=$1",[event.extraction_run_id]);
    await c.query("update agrelli_identity.device_observations set availability='available',value=null where snapshot_id=$1 and field='device'",[event.snapshot_id]);
   }
   await c.query("set local role agrelli_fingerprint_owner");await c.query("set local search_path=pg_catalog,agrelli_journey,extensions");await c.query("set local timezone='UTC'");
   const row=(await c.query(sql.equalityLateral,[...captureExperimentBindings(f.org,f.config,source)])).rows[0];
   expect(row.equal_jsonb).toBe(true);expect(row.original_digest).toBe(row.variant_digest);
   if(["empty","missing_source","missing_extraction"].includes(edge))expect(row.original_rows).toBe(0);
   if(edge==="duplicate")expect(row.original_rows).toBe(14);
   await c.query("rollback to savepoint edge");
  }
 }finally{await c.query("rollback");c.release();}
},60000);

async function realJourney(f:Awaited<ReturnType<typeof configure>>,label:string){
 const result=await measure(label+":create_run",()=>createJourneyRun(f.query,f.dependencies));
 expect(await measure(label+":read_run",()=>readJourneyRun(result.run.run_id,f.dependencies))).toEqual(result);
 expect(await measure(label+":replay",()=>replayJourneyRun(result.run.run_id,f.dependencies))).toEqual(result);
 const request={run_id:result.run.run_id,selection:{kind:"all"} as const,limit:5,cursor:null};
 const first=await measure(label+":evidence_first",()=>readJourneyEvidence(request,f.dependencies));
 if(first.next_cursor){const next=await measure(label+":evidence_cursor",()=>readJourneyEvidence({...request,cursor:first.next_cursor},f.dependencies));expect(next.items.some(n=>first.items.some(p=>p.episode_id===n.episode_id))).toBe(false);}
 const firstEpisode=first.items[0];
 if(firstEpisode)await measure(label+":episode_facts",()=>readJourneyEpisodeFacts({run_id:result.run.run_id,episode_id:firstEpisode.episode_id,limit:5,cursor:null},f.dependencies));
 return {result,first,request};
}
it("0251 real wrappers preserve tenant, TTL and factset reuse",async()=>{
 const f=await configure({seed:"candidate-lifecycle",arrivals:24,identities:1,distribution:"long_chain",revisionEvery:4,replayEvery:3});
 const {result,first,request}=await realJourney(f,"small");
 const again=await createJourneyRun(f.query,f.dependencies);
 expect(again.run.inputs.fact_set_id).toBe(result.run.inputs.fact_set_id);expect(again.run.inputs.facts_expires_at).toBe(result.run.inputs.facts_expires_at);
 const foreignOrg=randomUUID();const foreign={...f.dependencies,authorize:async()=>({organization_id:foreignOrg})};
 await expect(readJourneyRun(result.run.run_id,foreign)).rejects.toThrow("not_found");
 await expect(readJourneyEvidence(request,foreign)).rejects.toThrow("not_found");
 if(first.next_cursor){await pool.query("update agrelli_journey.analytics_cursors set created_at=clock_timestamp()-interval '2 second',expires_at=clock_timestamp()-interval '1 second' where organization_id=$1",[f.org]);await expect(readJourneyEvidence({...request,cursor:first.next_cursor},f.dependencies)).rejects.toThrow("cursor_expired");}
 await pool.query("update agrelli_journey.analytics_fact_sets set created_at=clock_timestamp()-interval '2 second',expires_at=clock_timestamp()-interval '1 second' where organization_id=$1",[f.org]);
 await expect(replayJourneyRun(result.run.run_id,f.dependencies)).rejects.toThrow("run_expired");
 await expect(createJourneyRun(f.query,f.dependencies)).rejects.toThrow("run_expired");
},60000);

(process.env.T07_CAPTURE_CANDIDATE_PERFORMANCE==="1"?it:it.skip)("0251 full capture old/fresh at 500, real wrappers and retained footprint",async()=>{
 const files=[migrationPath,CAPTURE_MIGRATION,"supabase/baseline.sql","scripts/test-db.sh","vitest.db.config.ts","tests/db/banco-limpo-por-arquivo.ts","tests/invariants/agrelli-journey-capture-candidate.test.ts","tests/fixtures/agrelli-journey-performance.ts",...['run-store','fact-set-store','evidence-store','evidence-query','cursor-store','storage-query','configuration','source','episodes','episodes-query','transaction','transaction-retention'].map(n=>`lib/agrelli/journey/analytics/${n}.ts`)];
 const hashes=()=>Object.fromEntries(files.map(f=>[f,hash(readFileSync(f,"utf8"))]));
 const before=hashes(),started=performance.now(),offset=metrics.length;
 const output="docs/agrelli/jornada-aquisicao/artifacts/t07";const stamp=new Date().toISOString().replace(/[:.]/g,"-");
 const report:Record<string,unknown>={experiment:"0251-full-capture",source_hashes_before:before,loadavg_start:loadavg(),query_guard_ms:10000,total_budget_ms:480000,percentile_claim:"none",container:process.env.TEST_DB_CONTAINER};
 const observer=await pool.connect();
 const relations=[...["event","identity","device","network","geo","signal","velocity","provider_seen","context_claim","identifier_claim"].map(n=>`agrelli_identity.${n}_observations`),"agrelli_identity.fingerprint_context_snapshots",...["source_records","extraction_runs","payload_artifacts","field_catalog"].map(n=>`agrelli_source.${n}`),...["arrivals","arrival_context_revisions","arrival_page_sources","site_connection_bindings","page_versions","attribution_observations","analytics_configurations","analytics_fact_sets"].map(n=>`agrelli_journey.${n}`),"integration.provider_connections"];
 async function stats(){await observer.query("select pg_stat_clear_snapshot()");expect((await observer.query("select pid from pg_stat_progress_vacuum where relid=any($1::regclass[]) union all select pid from pg_stat_progress_analyze where relid=any($1::regclass[])",[relations])).rows).toEqual([]);return (await observer.query("select schemaname,relname,last_analyze,last_autoanalyze,n_mod_since_analyze,n_live_tup from pg_stat_user_tables where (schemaname||'.'||relname)=any($1::text[]) order by schemaname,relname",[relations])).rows;}
 async function analyze(){for(const r of relations)await observer.query(`analyze ${r}`);await observer.query("select pg_stat_force_next_flush()");}
 try{
  for(const r of relations)await observer.query(`alter table ${r} set (autovacuum_enabled=false)`);
  for(const distribution of ["uniform","skew","long_chain"] as const)await configure({seed:`candidate-ref-${distribution}`,arrivals:100,identities:distribution==="long_chain"?1:10,distribution,revisionEvery:5,replayEvery:7});
  await analyze();report.stats_checkpoint=await stats();
  let target:Awaited<ReturnType<typeof configure>>|undefined;
  for(const distribution of ["uniform","skew","long_chain"] as const){if(performance.now()-started>300000)throw new Error("candidate_budget_before_ingestion");target=await configure({seed:`candidate-${distribution}`,arrivals:500,identities:distribution==="long_chain"?1:10,distribution,revisionEvery:5,replayEvery:7});}
  const f=target!;profiling=true;report.stats_old_before=await stats();
  const rollbackDependencies:JourneyStorageDependencies={...f.dependencies,connect:async()=>{
   const c=await connectMeasured();return {query:async(text:string,values:unknown[]=[])=>{
    if(text.trim().toLowerCase()==="commit"){
     await c.query("reset role");report.old_footprint=(await c.query("select octet_length(content::text) retained_jsonb_text_bytes,octet_length((content->'source_document')::text) source_jsonb_text_bytes,pg_column_size(content) stored_column_bytes from agrelli_journey.analytics_fact_sets where organization_id=$1",[f.org])).rows[0];
     return c.query("rollback");
    }return c.query(text,values);
   },release:c.release};
  }};
  try{await measure("old:create_run_rolled_back_after_guard",()=>createJourneyRun(f.query,rollbackDependencies));report.old_status="ok";}catch(error){report.old_status="failed_or_timeout";report.old_error=error instanceof Error?error.name:"unknown";}
  expect(Number((await observer.query("select count(*) n from agrelli_journey.analytics_fact_sets where organization_id=$1",[f.org])).rows[0].n)).toBe(0);
  report.stats_old_after=await stats();
  const stamps=(rows:Record<string,unknown>[])=>rows.map(r=>[r.schemaname,r.relname,r.last_analyze,r.last_autoanalyze]);
  expect(stamps(report.stats_old_after as Record<string,unknown>[])).toEqual(stamps(report.stats_old_before as Record<string,unknown>[]));
  await analyze();report.stats_fresh=await stats();
  const {result}=await realJourney(f,"fresh");
  report.footprint=(await observer.query("select octet_length(content::text) retained_jsonb_text_bytes,octet_length((content->'source_document')::text) source_jsonb_text_bytes,pg_column_size(content) stored_column_bytes,pg_total_relation_size('agrelli_journey.analytics_fact_sets') cumulative_relation_bytes,jsonb_array_length(content->'observations') observations,expires_at-created_at retention from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",[f.org,result.run.inputs.fact_set_id])).rows[0];
  await measure("sidecar:jsonb_text_bytes",()=>observer.query("select octet_length(content::text) n from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",[f.org,result.run.inputs.fact_set_id]));
  await measure("sidecar:jsonb_text_plus_sha256",()=>observer.query("select encode(extensions.digest(content::text,'sha256'),'hex') digest from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",[f.org,result.run.inputs.fact_set_id]));
  report.inference="sidecar probes are not exclusive component costs; direct adapter counts omit nested calls; internal statements over100ms are sampled; old transaction rolled back after runtime guards, fresh wrappers committed";
 }finally{
  profiling=false;observer.release();const after=hashes();Object.assign(report,{elapsed_ms:performance.now()-started,source_hashes_after:after,source_hashes_unchanged:JSON.stringify(before)===JSON.stringify(after),metrics:metrics.slice(offset),loadavg_end:loadavg()});
  mkdirSync(output,{recursive:true});writeFileSync(`${output}/capture-candidate-${stamp}.json`,JSON.stringify(report,null,4)+"\n");expect(after).toEqual(before);
 }
},480000);
