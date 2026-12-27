import { createHash,randomUUID } from "node:crypto";
import { readFileSync,writeFileSync,mkdirSync } from "node:fs";
import { loadavg } from "node:os";
import pg from "pg";
import { afterAll,expect,it } from "vitest";
import { ingestFingerprint360,fingerprint360Reference } from "../../lib/agrelli/fingerprint/360/ingest";
import { PostgresFingerprint360Repository } from "../../lib/agrelli/fingerprint/360/postgres";
import { analyticsPageKey,type AnalyticsQuery } from "../../lib/agrelli/journey/analytics/contract";
import { JOURNEY_RETAINED_VERSIONS,type JourneyConfiguration } from "../../lib/agrelli/journey/analytics/configuration";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../../lib/agrelli/journey/analytics/investigator-contract";
import { createJourneyRun,replayJourneyRun,type JourneyStorageDependencies } from "../../lib/agrelli/journey/analytics/run-store";
import { readJourneyEvidence,readJourneyEpisodeFacts } from "../../lib/agrelli/journey/analytics/evidence-store";
import { JOURNEY_EPISODES_SQL,JOURNEY_EPISODES_LIVE_SOURCE_CTE } from "../../lib/agrelli/journey/analytics/episodes-query";
import { JOURNEY_RETAINED_SOURCE_CTES } from "../../lib/agrelli/journey/analytics/storage-query";
import { JOURNEY_FILTERED_AGGREGATION_CTES,JOURNEY_ANALYTICS_AGGREGATE_PROJECTION } from "../../lib/agrelli/journey/analytics/aggregation-query";
import { walkIntermediateProbe } from "../fixtures/agrelli-journey-walk-experiment";
import { WALK_SOURCE_PATH,WALK_ORIGINAL,arrayWalkSql as arrayWalkBaseSql,arrayWalkPlanGate,ARRAY_WALK_FUNCTION,ARRAY_WALK_FUNCTION_SHA256 } from "../fixtures/agrelli-journey-array-walk-experiment";
import { membershipSql,membershipPlanGate,MEMBERSHIP_SOURCE_PATH } from "../fixtures/agrelli-journey-membership-experiment";
import { performanceCohort,performanceDeliveries,performanceIngressInput,PERFORMANCE_PAGES,type PerformanceOptions } from "../fixtures/agrelli-journey-performance";
if(!process.env.TEST_DB_CONTAINER)throw new Error("official test:db harness required");
const enabled=process.env.T07_MEMBERSHIP_EXPERIMENT==="1";
const source=readFileSync(WALK_SOURCE_PATH,"utf8");
const outcomeSource=readFileSync(MEMBERSHIP_SOURCE_PATH,"utf8");
const walkExperimentSql=(episodes:string,sql:string)=>membershipSql(episodes,outcomeSource,sql);
const pool=new pg.Pool({host:"127.0.0.1",port:Number(process.env.TEST_DB_PORT),user:"postgres",password:"postgres",database:"postgres",max:2,statement_timeout:10000,connectionTimeoutMillis:5000,options:"-c lock_timeout=5000"});
afterAll(async()=>{await pool.end();});
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const metrics:Record<string,unknown>[]=[];
const captured:{stage:string;sql:string;values:unknown[]}[]=[];
let compare=false;
async function measure<T>(stage:string,action:()=>Promise<T>){const start=performance.now();try{return await action();}finally{metrics.push({stage,elapsed_ms:performance.now()-start});}}
const aggregateSql=JOURNEY_RETAINED_SOURCE_CTES+JOURNEY_FILTERED_AGGREGATION_CTES+"\nselect "+JOURNEY_ANALYTICS_AGGREGATE_PROJECTION+" result";
async function equalPair(c:pg.PoolClient,stage:string,sql:string,values:unknown[]){
 const original=(await c.query(arrayWalkBaseSql(source,sql),values)).rows;
 const candidate=(await c.query(walkExperimentSql(source,sql),values)).rows;
 expect(candidate,stage).toEqual(original);
 metrics.push({stage,equal:true,original_sha256:hash(JSON.stringify(original)),candidate_sha256:hash(JSON.stringify(candidate)),rows:original.length});
 captured.push({stage,sql,values});
 return original;
}
async function connectMeasured(){const c=await pool.connect();return {query:async(sql:string,values:unknown[]=[])=>{
 if(compare&&sql.includes(WALK_ORIGINAL)){
  if(sql.includes("finalize_run_v1")){
   const live=JOURNEY_EPISODES_SQL.replace(JOURNEY_EPISODES_LIVE_SOURCE_CTE,JOURNEY_RETAINED_SOURCE_CTES);
   await equalPair(c,"intermediates",walkIntermediateProbe(source,live,false).replace("with recursive ","with recursive d7_bindings as (select $11::jsonb,$12::text,$13::jsonb), "),values.slice(0,15));
   await equalPair(c,"episodes_complete",live.replace("with recursive ","with recursive d7_bindings as (select $11::jsonb,$12::text,$13::jsonb), "),values.slice(0,15));
   await equalPair(c,"aggregate",aggregateSql,values.slice(0,15));
   await equalPair(c,"association_outcome_intermediates",aggregateSql.slice(0,aggregateSql.lastIndexOf("\nselect "))+"\nselect jsonb_build_object("+["memberships","outcome_episodes","quality","target_candidates","filtered_target_candidates","outcomes"].map(name=>`'${name}',coalesce((select jsonb_agg(to_jsonb(r) order by to_jsonb(r)::text collate "C") from ${name} r),'[]'::jsonb)`).join(",")+") result",values.slice(0,15));
   // Original creates once; candidate must independently recompute the identical
   // aggregate digest before idempotently returning the exact stored full result.
   await equalPair(c,"finalize_complete",sql,values);
  }else await equalPair(c,sql.includes("q_fact_items")?"facts":"evidence",sql,values);
  return c.query(walkExperimentSql(source,sql),values);
 }return c.query(sql,values);
},release:()=>c.release()};}
async function worker(sql:string,args:unknown[]=[]){const c=await pool.connect();try{await c.query("begin isolation level repeatable read");await c.query("set local role agrelli_worker");const r=await c.query(sql,args);await c.query("commit");return r;}catch(e){await c.query("rollback");throw e;}finally{c.release();}}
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
const safeKeys=new Set(["Plan","Plans","Node Type","Parent Relationship","Subplan Name","CTE Name","Function Name","Alias","Relation Name","Join Type","Plan Rows","Actual Rows","Actual Loops","Rows Removed by Filter","Rows Removed by Join Filter","Shared Hit Blocks","Temp Read Blocks","Temp Written Blocks","Startup Cost","Total Cost","Plan Width","Execution Time","Planning Time","Actual Startup Time","Actual Total Time","Sort Method","Sort Space Used","Sort Space Type","Peak Memory Usage","Hash Batches","Original Hash Batches","Hash Buckets","Original Hash Buckets","Disk Usage","Shared Read Blocks","Shared Dirtied Blocks","Shared Written Blocks","Local Hit Blocks","Local Read Blocks","Local Written Blocks","I/O Read Time","I/O Write Time","Temp I/O Read Time","Temp I/O Write Time"]);
function sanitize(value:unknown):unknown{if(Array.isArray(value))return value.map(sanitize);if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).filter(([k])=>safeKeys.has(k)).map(([k,v])=>[k,sanitize(v)]));return value;}

(enabled?it:it.skip)("D9 complete comparisons and actual recursive plan gate; no production mutation",async()=>{
 const files=[WALK_SOURCE_PATH,MEMBERSHIP_SOURCE_PATH,"tests/fixtures/agrelli-journey-membership-experiment.ts","tests/fixtures/agrelli-journey-array-walk-experiment.ts","tests/fixtures/agrelli-journey-walk-experiment.ts","tests/invariants/agrelli-journey-membership-experiment.test.ts","supabase/baseline.sql",...['storage-query','aggregation-query','evidence-query','episodes','outcomes-query','filters','run-store','transaction','transaction-retention'].map(n=>`lib/agrelli/journey/analytics/${n}.ts`)];
 const hashes=()=>Object.fromEntries(files.map(p=>[p,hash(readFileSync(p,"utf8"))]));const before=hashes();
 const report:Record<string,unknown>={experiment:"D9-association-with-D8-walk-small",source_hashes_before:before,loadavg_start:loadavg(),guards:{sql:10000,helper:15000,total:480000},no_performance_claim:true};
 const output="docs/agrelli/jornada-aquisicao/artifacts/t07";const stamp=new Date().toISOString().replace(/[:.]/g,"-");
 try{
  expect(hash(ARRAY_WALK_FUNCTION)).toBe(ARRAY_WALK_FUNCTION_SHA256);
  report.pg_settings=(await pool.query("select version() version,current_setting('work_mem') work_mem,current_setting('statement_timeout') statement_timeout")).rows[0];
  await pool.query("create schema d8_walk_harness authorization postgres");
  await pool.query(ARRAY_WALK_FUNCTION);
  await pool.query("revoke all on schema d8_walk_harness from public; grant usage on schema d8_walk_harness to agrelli_worker; revoke all on function d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint) from public; grant execute on function d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint) to agrelli_worker");
  const meta=(await pool.query("select proowner::regrole::text owner,provolatile,prosecdef,proconfig,prosrc from pg_proc where oid='d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint)'::regprocedure")).rows[0];
  expect(meta.owner).toBe("postgres");expect(meta.provolatile).toBe("i");expect(meta.prosecdef).toBe(false);expect(meta.prosrc).toBe(ARRAY_WALK_FUNCTION.split("$$")[1]);
  expect(meta.proconfig).toEqual(["search_path=pg_catalog"]);
  const schema=(await pool.query("select nspowner::regrole::text owner,nspacl::text acl from pg_namespace where nspname='d8_walk_harness'")).rows[0];expect(schema.owner).toBe("postgres");
  const publicAcl=(await pool.query("select (select count(*) from pg_namespace n, lateral aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a where n.nspname='d8_walk_harness' and a.grantee=0) schema_public,(select count(*) from pg_proc p, lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where p.oid='d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint)'::regprocedure and a.grantee=0) function_public")).rows[0];
  expect(Number(publicAcl.schema_public)).toBe(0);expect(Number(publicAcl.function_public)).toBe(0);
  const roles=(await pool.query("select rolname,has_schema_privilege(oid,'d8_walk_harness','USAGE') schema_usage,has_schema_privilege(oid,'d8_walk_harness','CREATE') schema_create,has_function_privilege(oid,'d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint)','EXECUTE') function_execute from pg_roles where rolname in ('anon','authenticated','service_role','agrelli_worker') order by rolname")).rows;
  for(const role of roles){expect(role.schema_usage).toBe(role.rolname==="agrelli_worker");expect(role.schema_create).toBe(false);expect(role.function_execute).toBe(role.rolname==="agrelli_worker");}
  expect(roles.some(r=>r.rolname==="agrelli_worker")).toBe(true);
  report.access_readback={schema,public_acl:publicAcl,roles,roles_absent:["anon","authenticated","service_role","agrelli_worker"].filter(name=>!roles.some(r=>r.rolname===name))};
  report.function_definition_sha256=ARRAY_WALK_FUNCTION_SHA256;report.function_metadata={owner:meta.owner,volatility:meta.provolatile,security_definer:meta.prosecdef,configuration:meta.proconfig};
  for(const [ords,times,anchors,cards,window] of [
    [[1,2],["2000-01-01T00:00:00Z"],["a","b"],[1,1],1],
    [[1],["2000-01-01T00:00:00Z"],["a"],[1],0],
    [[1],["2000-01-01T00:00:00Z"],["a"],[1],-1],
  ])await expect(pool.query("select * from d8_walk_harness.walk_arrays($1,$2,$3,$4,$5)",[ords,times,anchors,cards,window])).rejects.toMatchObject({code:"22023"});
  const empty=(await pool.query("select * from d8_walk_harness.walk_arrays('{}','{}','{}','{}',1)")).rows;
  expect(empty).toHaveLength(1);expect(empty[0].diagnostic).toBe(true);expect(Number(empty[0].visited)).toBe(0);expect(Number(empty[0].emitted)).toBe(0);
  compare=true;
  const small=await configure({seed:"d9-small24",arrivals:24,identities:1,distribution:"long_chain",revisionEvery:5,replayEvery:7});
  await createJourneyRun(small.query,small.dependencies);
  const target24=captured.find(s=>s.stage==="aggregate")!;
  captured.length=0;
  const f=await configure({seed:"d9-small",arrivals:48,identities:1,distribution:"long_chain",revisionEvery:5,replayEvery:7});
  compare=true;
  const result=await createJourneyRun(f.query,f.dependencies);
  expect(await replayJourneyRun(result.run.run_id,f.dependencies)).toEqual(result);
  const request={run_id:result.run.run_id,selection:{kind:"all"} as const,limit:1,cursor:null};
  let evidenceCursor:string|null=null;const episodes:string[]=[];let evidenceTotal=0;
  do{const page=await readJourneyEvidence({...request,cursor:evidenceCursor},f.dependencies);evidenceTotal=page.matched_total;episodes.push(...page.items.map(i=>i.episode_id));evidenceCursor=page.next_cursor;expect(episodes.length).toBeLessThanOrEqual(evidenceTotal);}while(evidenceCursor);
  expect(episodes.length).toBe(evidenceTotal);expect(new Set(episodes).size).toBe(episodes.length);expect(episodes.length).toBeGreaterThan(1);
  let factsCursor:string|null=null;const factIds:string[]=[];let factsTotal=0;
  do{const page=await readJourneyEpisodeFacts({run_id:result.run.run_id,episode_id:episodes[0]!,limit:1,cursor:factsCursor},f.dependencies);factsTotal=page.matched_total;factIds.push(...page.items.map(i=>i.item_id));factsCursor=page.next_cursor;expect(factIds.length).toBeLessThanOrEqual(factsTotal);}while(factsCursor);
  expect(factsTotal).toBeGreaterThan(0);expect(factIds.length).toBe(factsTotal);expect(new Set(factIds).size).toBe(factIds.length);
  compare=false;
  const sourceDoc=(await pool.query("select content->'source_document' doc from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2",[f.org,result.run.inputs.fact_set_id])).rows[0].doc;
  const unique=Array.from(new Set((sourceDoc.arrivals as Record<string,unknown>[]).filter(a=>f.config.entry_pages.some(p=>p.page_id===a.page_id)).map(a=>String(a.arrival_id))));
  const c=await pool.connect();await c.query("begin isolation level repeatable read");
  try{
   await c.query("set local role agrelli_worker");
   const edgeRows:Record<string,unknown>[]=[];
   for(const edge of ["microseconds","gaps","simultaneous","partitions","late_before","late_after","future","unknown","ineligible","target_filters_pass","target_filters_reject","no_successor","window_larger_history","empty"]){
    const doc=structuredClone(sourceDoc);const base=Date.parse("2000-01-02T00:00:00Z");
    const chosen=unique.slice(0,6);const times=edge==="gaps"?[0n,2000n,4000n,4500n,9000n,9500n]:edge.startsWith("late_")?[-43200000000n,0n,64800000000n,129600000000n,194400000000n,259200000000n]:[0n,999n,1000n,1001n,2000n,3000n];
    doc.arrivals=edge==="empty"?[]:doc.arrivals.filter((a:Record<string,unknown>)=>chosen.includes(String(a.arrival_id))&&(edge!=="late_before"||String(a.arrival_id)!==chosen[0])).map((a:Record<string,unknown>)=>{
     const i=chosen.indexOf(String(a.arrival_id));let us=times[i]!;if(edge==="simultaneous"&&i<2)us=0n;if(edge==="ineligible"&&i===5)us=2500n;
     const millis=Number(us/1000n),remainder=Number(us%1000n);const instant=new Date(base+millis).toISOString();
     return {...a,occurred_at:instant.replace(/\.(\d{3})Z$/,(_m:string,ms:string)=>`.${ms}${String(remainder<0?0:remainder).padStart(3,"0")}Z`)};
    });
    if(edge==="gaps"||edge.startsWith("target_filters_"))doc.arrivals=doc.arrivals.map((a:Record<string,unknown>)=>a.arrival_id===chosen[1]?{...a,...f.config.target_pages[0],page_status:"resolved"}:a);
    if(["future","unknown","ineligible"].includes(edge))doc.arrivals=doc.arrivals.map((a:Record<string,unknown>)=>a.arrival_id!==chosen[5]?a:{...a,...(edge==="future"?{occurred_at:new Date(Date.now()+86400000).toISOString()}:edge==="unknown"?{occurred_at:null}:{page_status:"unresolved_page"})});
    if(edge==="partitions"){
     const visitor=new Map<string,string>();doc.arrivals.forEach((a:Record<string,unknown>)=>visitor.set(String(a.event_id),`synthetic-d9-partition-${chosen.indexOf(String(a.arrival_id))%2}`));doc.events=doc.events.map((e:Record<string,unknown>)=>({...e,visitor_reference:visitor.get(String(e.event_id))??e.visitor_reference}));
     doc.arrivals=doc.arrivals.map((a:Record<string,unknown>)=>({...a,visitor_reference:visitor.get(String(a.event_id))}));
    }
    const templates=new Map(captured.filter(s=>!s.stage.startsWith("edge:")).map(s=>[s.stage,s]));
    const bindEdge=(statement:{sql:string;values:unknown[]},inputDoc:unknown=doc)=>{
      const sql=statement.sql.replace("envelope->'source_document' doc","$17::jsonb doc").replace("with recursive ","with recursive d7_edge_bindings as (select $16::jsonb), ");
      expect(sql).not.toBe(statement.sql);
      const values=[...statement.values];while(values.length<16)values.push({});values.push(inputDoc);
      values[6]=edge.startsWith("late_")?86400000:edge==="no_successor"||edge==="window_larger_history"?86400000:1;
      if(edge.startsWith("target_filters_"))values[12]=JSON.stringify([{scope:"target",correlation:"same_arrival_snapshot",predicates:[{field:"device.device",operator:"eq",value:edge==="target_filters_pass"?"iphone":"desktop"}]}]);
      if(edge.startsWith("late_")){values[4]=new Date(base+24*3600000).toISOString();values[5]=new Date(base+96*3600000).toISOString();}
      return {sql,values};
    };
    for(const stage of ["intermediates","episodes_complete","aggregate","association_outcome_intermediates"]){
      const bound=bindEdge(templates.get(stage)!);
      const rows=await equalPair(c,`edge:${edge}:${stage}`,bound.sql,bound.values);
      if(stage==="association_outcome_intermediates"){
       const probe=rows[0].result as {memberships:{arrival_id:string;eligible:boolean}[];target_candidates:unknown[];filtered_target_candidates:unknown[];quality:unknown[]};
       if(edge==="gaps")expect(probe.memberships.some(m=>m.arrival_id===chosen[1])).toBe(false);
       if(edge==="ineligible")expect(probe.memberships.some(m=>m.arrival_id===chosen[5]&&!m.eligible)).toBe(true);
       if(edge==="future"||edge==="unknown"){expect(probe.memberships.some(m=>m.arrival_id===chosen[5])).toBe(false);expect(probe.quality.length).toBeGreaterThan(0);}
       if(edge.startsWith("target_filters_")){expect(probe.target_candidates.length).toBeGreaterThan(0);if(edge==="target_filters_pass")expect(probe.filtered_target_candidates.length).toBeGreaterThan(0);else expect(probe.filtered_target_candidates).toHaveLength(0);}
      }
      if(stage==="intermediates"){
       const probe=rows[0].result as {walk:{cardinality:number;partition_key:string;started_at:string}[];selected:{started_at:string}[]};
       if(edge==="empty")expect(probe.walk).toHaveLength(0);else expect(probe.walk.length).toBeGreaterThan(0);
       if(edge==="simultaneous")expect(probe.walk.some(w=>w.cardinality>1)).toBe(true);
       if(edge==="partitions")expect(new Set(probe.walk.map(w=>w.partition_key)).size).toBe(2);
       if(edge.startsWith("late_")){
        const hours=(rows:{started_at:string}[])=>rows.map(r=>(Date.parse(r.started_at)-base)/3600000).sort((a,b)=>a-b);
        expect(hours(probe.walk)).toEqual(edge==="late_before"?[0,36,72]:[-12,18,54]);
        expect(hours(probe.selected)).toEqual(edge==="late_before"?[36,72]:[54]);
        if(edge==="late_after"){
         const clipped={...doc,arrivals:doc.arrivals.filter((a:Record<string,unknown>)=>Date.parse(String(a.occurred_at))>=base+24*3600000)};
         const cut=bindEdge(templates.get(stage)!,clipped);
         const cutRows=await equalPair(c,"edge:late_after:illicit_cohort_clip",cut.sql,cut.values);
         expect(hours(cutRows[0].result.selected)).toEqual([36,72]);
         expect(cutRows[0].result.selected).not.toEqual(probe.selected);
        }
       }
      }
    }
    const edgePage=async(stage:"evidence"|"facts",request:Record<string,unknown>)=>{
      const bound=bindEdge(templates.get(stage)!);bound.values[15]=JSON.stringify(request);
      return (await equalPair(c,`edge:${edge}:${stage}`,bound.sql,bound.values))[0].result as {integrity_ok:boolean;exists:boolean;matched_total:number;rows:{item:Record<string,unknown>;key:unknown[]}[]};
    };
    const edgeItems:Record<string,unknown>[]=[];let key:unknown[]|null=null;let total=0;
    do{const page=await edgePage("evidence",{selection:{kind:"all"},limit:2,lastKey:key});expect(page.integrity_ok).toBe(true);total=Number(page.matched_total);const taken=page.rows.slice(0,2);edgeItems.push(...taken.map(r=>r.item));key=page.rows.length>2?taken.at(-1)!.key:null;expect(edgeItems.length).toBeLessThanOrEqual(total);}while(key);
    expect(edgeItems.length).toBe(total);expect(new Set(edgeItems.map(i=>i.episode_id)).size).toBe(total);
    if(edge!=="empty")expect(total).toBeGreaterThan(0);
    for(const episode of edgeItems){
      const ids:unknown[]=[];key=null;let matched=0;
      do{const page=await edgePage("facts",{episode_id:episode.episode_id,limit:2,lastKey:key});expect(page.exists).toBe(true);expect(page.integrity_ok).toBe(true);matched=Number(page.matched_total);const taken=page.rows.slice(0,2);ids.push(...taken.map(r=>r.item.item_id));key=page.rows.length>2?taken.at(-1)!.key:null;expect(ids.length).toBeLessThanOrEqual(matched);}while(key);
      expect(matched).toBeGreaterThan(0);expect(ids.length).toBe(matched);expect(new Set(ids).size).toBe(matched);
    }
    edgeRows.push({edge,arrivals:doc.arrivals.length});
   }
   report.edges=edgeRows;
   const target48=captured.find(s=>s.stage==="aggregate")!;
   const countProof:Record<string,unknown>[]=[];
   for(const [size,target] of [[24,target24],[48,target48]] as const){
    const candidate=walkExperimentSql(source,target.sql);
    const prefix=candidate.slice(0,candidate.lastIndexOf("\nselect "));
    const counts=(await c.query(prefix+`\nselect (select count(*) from ordered) input_n,
      (select count(*) from walk_arrays) partitions,
      (select count(*) from walk_execution where diagnostic) calls,
      (select coalesce(sum(visited),0) from walk_execution where diagnostic) visited,
      (select coalesce(sum(emitted),0) from walk_execution where diagnostic) emitted,
      (select count(*) from walk) output_k,
      (select count(*) from facts where partition_key is not null and occurred_at<=$3::timestamptz) stream_n,
      (select count(*) from selected) stream_k,(select count(*) from facts) facts_total`,target.values)).rows[0];
    expect(Number(counts.input_n)).toBe(size);expect(Number(counts.visited)).toBe(size);expect(Number(counts.calls)).toBe(Number(counts.partitions));expect(Number(counts.emitted)).toBe(Number(counts.output_k));
    const explainStarted=performance.now();
    const plan=(await c.query("explain(analyze,buffers,timing on,format json,verbose true) "+candidate,target.values)).rows[0]["QUERY PLAN"];
    const explainRoundTripMs=performance.now()-explainStarted;
    const walkGate=arrayWalkPlanGate(plan,Number(counts.partitions));
    const gate=membershipPlanGate(plan,Number(counts.stream_n),Number(counts.stream_k),Number(counts.facts_total));
    countProof.push({size,counts,plan:sanitize(plan),gate,walkGate,explain_round_trip_ms:explainRoundTripMs,timing_note:"Node timing ON adds diagnostic overhead. All node costs/timings inclusive and nested; no sum or SLA/rigid N-to-2N timing ratio."});report.work_count_proof=countProof;
    expect(walkGate.passed,"accepted D8 walk gate must remain satisfied").toBe(true);
    expect(gate.passed,"D9 association must be N+K with no repeated producer/consumer scans").toBe(true);
   }
   expect(Number((countProof[1]!.counts as Record<string,unknown>).visited)).toBe(2*Number((countProof[0]!.counts as Record<string,unknown>).visited));

  }finally{await c.query("rollback");c.release();}
  report.state="passed_equivalence_and_plan_gate";
 }catch(error){report.state="failed";report.failure=error instanceof pg.DatabaseError?error.code:error instanceof Error?error.name:"unknown";throw error;}
 finally{const after=hashes();report.source_hashes_after=after;report.source_hashes_unchanged=JSON.stringify(before)===JSON.stringify(after);report.loadavg_end=loadavg();mkdirSync(output,{recursive:true});writeFileSync(`${output}/d9-${stamp}.json`,JSON.stringify({...report,metrics},null,4)+"\n");expect(after).toEqual(before);}
},480000);
