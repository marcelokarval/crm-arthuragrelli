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
import { WALK_SOURCE_PATH,WALK_ORIGINAL,walkExperimentSql,walkIntermediateProbe,walkPlanGate } from "../fixtures/agrelli-journey-walk-experiment";
import { performanceCohort,performanceDeliveries,performanceIngressInput,PERFORMANCE_PAGES,type PerformanceOptions } from "../fixtures/agrelli-journey-performance";
if(!process.env.TEST_DB_CONTAINER)throw new Error("official test:db harness required");
const enabled=process.env.T07_WALK_EXPERIMENT==="1";
const source=readFileSync(WALK_SOURCE_PATH,"utf8");
const pool=new pg.Pool({host:"127.0.0.1",port:Number(process.env.TEST_DB_PORT),user:"postgres",password:"postgres",database:"postgres",max:2,statement_timeout:10000,connectionTimeoutMillis:5000,options:"-c lock_timeout=5000"});
afterAll(async()=>{await pool.end();});
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const metrics:Record<string,unknown>[]=[];
const captured:{stage:string;sql:string;values:unknown[]}[]=[];
let compare=false;
async function measure<T>(stage:string,action:()=>Promise<T>){const start=performance.now();try{return await action();}finally{metrics.push({stage,elapsed_ms:performance.now()-start});}}
const aggregateSql=JOURNEY_RETAINED_SOURCE_CTES+JOURNEY_FILTERED_AGGREGATION_CTES+"\nselect "+JOURNEY_ANALYTICS_AGGREGATE_PROJECTION+" result";
async function equalPair(c:pg.PoolClient,stage:string,sql:string,values:unknown[]){
 const original=(await c.query(sql,values)).rows;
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
const safeKeys=new Set(["Plan","Plans","Node Type","Parent Relationship","Subplan Name","CTE Name","Alias","Relation Name","Join Type","Plan Rows","Actual Rows","Actual Loops","Rows Removed by Filter","Rows Removed by Join Filter","Shared Hit Blocks","Temp Read Blocks","Temp Written Blocks"]);
function sanitize(value:unknown):unknown{if(Array.isArray(value))return value.map(sanitize);if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).filter(([k])=>safeKeys.has(k)).map(([k,v])=>[k,sanitize(v)]));return value;}

(enabled?it:it.skip)("D7 complete comparisons and actual recursive plan gate; no production mutation",async()=>{
 const files=[WALK_SOURCE_PATH,"tests/fixtures/agrelli-journey-walk-experiment.ts","tests/invariants/agrelli-journey-walk-experiment.test.ts","supabase/baseline.sql",...['storage-query','aggregation-query','evidence-query','episodes','outcomes-query','filters','run-store','transaction','transaction-retention'].map(n=>`lib/agrelli/journey/analytics/${n}.ts`)];
 const hashes=()=>Object.fromEntries(files.map(p=>[p,hash(readFileSync(p,"utf8"))]));const before=hashes();
 const report:Record<string,unknown>={experiment:"D7-small-equivalence-and-plan",source_hashes_before:before,loadavg_start:loadavg(),guards:{sql:10000,helper:15000,total:480000},no_performance_claim:true};
 const output="docs/agrelli/jornada-aquisicao/artifacts/t07";const stamp=new Date().toISOString().replace(/[:.]/g,"-");
 try{
  const f=await configure({seed:"d7-small",arrivals:48,identities:1,distribution:"long_chain",revisionEvery:5,replayEvery:7});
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
   for(const edge of ["microseconds","simultaneous","partitions","late_before","late_after","no_successor","window_larger_history","empty"]){
    const doc=structuredClone(sourceDoc);const base=Date.parse("2000-01-02T00:00:00Z");
    const chosen=unique.slice(0,6);const times=edge.startsWith("late_")?[-43200000000n,0n,64800000000n,129600000000n,194400000000n,259200000000n]:[0n,999n,1000n,1001n,2000n,3000n];
    doc.arrivals=edge==="empty"?[]:doc.arrivals.filter((a:Record<string,unknown>)=>chosen.includes(String(a.arrival_id))&&(edge!=="late_before"||String(a.arrival_id)!==chosen[0])).map((a:Record<string,unknown>)=>{
     const i=chosen.indexOf(String(a.arrival_id));let us=times[i]!;if(edge==="simultaneous"&&i<2)us=0n;
     const millis=Number(us/1000n),remainder=Number(us%1000n);const instant=new Date(base+millis).toISOString();
     return {...a,occurred_at:instant.replace(/\.(\d{3})Z$/,(_m:string,ms:string)=>`.${ms}${String(remainder<0?0:remainder).padStart(3,"0")}Z`)};
    });
    if(edge==="partitions"){
     const visitor=new Map<string,string>();doc.arrivals.forEach((a:Record<string,unknown>)=>visitor.set(String(a.event_id),`synthetic-d7-partition-${chosen.indexOf(String(a.arrival_id))%2}`));doc.events=doc.events.map((e:Record<string,unknown>)=>({...e,visitor_reference:visitor.get(String(e.event_id))??e.visitor_reference}));
     doc.arrivals=doc.arrivals.map((a:Record<string,unknown>)=>({...a,visitor_reference:visitor.get(String(a.event_id))}));
    }
    const templates=new Map(captured.filter(s=>!s.stage.startsWith("edge:")).map(s=>[s.stage,s]));
    const bindEdge=(statement:{sql:string;values:unknown[]},inputDoc:unknown=doc)=>{
      const sql=statement.sql.replace("envelope->'source_document' doc","$17::jsonb doc").replace("with recursive ","with recursive d7_edge_bindings as (select $16::jsonb), ");
      expect(sql).not.toBe(statement.sql);
      const values=[...statement.values];while(values.length<16)values.push({});values.push(inputDoc);
      values[6]=edge.startsWith("late_")?86400000:edge==="no_successor"||edge==="window_larger_history"?86400000:1;
      if(edge.startsWith("late_")){values[4]=new Date(base+24*3600000).toISOString();values[5]=new Date(base+96*3600000).toISOString();}
      return {sql,values};
    };
    for(const stage of ["intermediates","episodes_complete","aggregate"]){
      const bound=bindEdge(templates.get(stage)!);
      const rows=await equalPair(c,`edge:${edge}:${stage}`,bound.sql,bound.values);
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
   const target=captured.find(s=>s.stage==="aggregate")!;
   report.original_estimated=sanitize((await c.query("explain(format json,verbose true) "+target.sql,target.values)).rows[0]["QUERY PLAN"]);
   const plan=(await c.query("explain(analyze,buffers,timing off,format json,verbose true) "+walkExperimentSql(source,target.sql),target.values)).rows[0]["QUERY PLAN"];
   report.candidate_actual=sanitize(plan);
   report.plan_gate=walkPlanGate(plan);
   expect(walkPlanGate(plan).passed,"recursive link scan/hash/Materialize rescan defeats D7 mechanism").toBe(true);
  }finally{await c.query("rollback");c.release();}
  report.state="passed_equivalence_and_plan_gate";
 }catch(error){report.state="failed";report.failure=error instanceof pg.DatabaseError?error.code:error instanceof Error?error.name:"unknown";throw error;}
 finally{const after=hashes();report.source_hashes_after=after;report.source_hashes_unchanged=JSON.stringify(before)===JSON.stringify(after);report.loadavg_end=loadavg();mkdirSync(output,{recursive:true});writeFileSync(`${output}/d7-${stamp}.json`,JSON.stringify({...report,metrics},null,4)+"\n");expect(after).toEqual(before);}
},480000);
