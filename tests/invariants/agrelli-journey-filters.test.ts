import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import { JOURNEY_FILTERED_AGGREGATION_CTES, JOURNEY_ANALYTICS_AGGREGATE_PROJECTION } from "../../lib/agrelli/journey/analytics/aggregation-query";
import { compileAnalyticsFilters } from "../../lib/agrelli/journey/analytics/filters";
import { analyticsResultSchema, type AnalyticsFilterGroup } from "../../lib/agrelli/journey/analytics/contract";
import { createGoldenFixture } from "../../lib/agrelli/journey/analytics/golden-fixture";

if (!process.env.TEST_DB_CONTAINER) throw new Error("use official pnpm test:db harness");
const pool = new pg.Pool({ connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres` });
afterAll(async () => { await pool.end(); });
// SQL-only synthetic retained input. $14 is fixture JSON here, NOT production fact_set_id.
const fixtureSource = `with recursive input as(select $14::jsonb d),
source as materialized(select d->'source' doc from input),
retained_observations as(select o.* from input,jsonb_to_recordset(d->'observations') as o(
 organization_id uuid,snapshot_id uuid,dimension text,field text,availability text,value jsonb,reference text)),
retained_attributions as(select a.* from input,jsonb_to_recordset(d->'attributions') as a(
 organization_id uuid,context_revision_id uuid,availability text,campaign_reference text,reference_namespace text,identifier_key_version text,trust text)),
retained_lineage as(select l.* from input,jsonb_to_recordset(d->'lineage') as l(
 organization_id uuid,arrival_id uuid,event_id uuid,snapshot_id uuid,context_revision_id uuid,context_digest text,source_record_id uuid,page_source_id uuid))
`;
const sql = fixtureSource + JOURNEY_FILTERED_AGGREGATION_CTES + `select ${JOURNEY_ANALYTICS_AGGREGATE_PROJECTION} result,(select ok from integrity) integrity_ok`;
type Row = Record<string, unknown>;
function fixture() {
 const golden=createGoldenFixture(),run=golden.result.run,q=structuredClone(run.query),org=run.organization_id;
 q.policy={...q.policy,time_basis:"client_occurred_at"};
 q.cohort={from:"2026-01-01T00:00:00Z",to:"2026-01-02T00:00:00Z",timezone:"UTC"};q.as_of="2026-01-03T00:00:00Z";
 const source={contract_version:"agrelli.journey.sources.v1",organization_id:org,connection_id:q.connection_id,known_at:q.as_of,events:[] as Row[],arrivals:[] as Row[]};
 const data={source,observations:[] as Row[],attributions:[] as Row[],lineage:[] as Row[]};
 function arrival(hour:number,page=q.entry_pages[0]!,visitor="a".repeat(64),snapshot=randomUUID(),id=randomUUID()) {
  const event=randomUUID(),context=randomUUID(),sourceId=randomUUID(),extraction=randomUUID();
  const occurred_at=new Date(Date.UTC(2026,0,1,hour)).toISOString();
  const hist={event_id:event,snapshot_id:snapshot,source_record_id:sourceId,extraction_run_id:extraction,revision:1,identity_state:"resolved",visitor_reference:visitor,adapter_version:"synthetic.v1",schema_version:"v4",output_digest:"b".repeat(64)};
  source.events.push({...hist,organization_id:org,connection_id:q.connection_id,occurred_at,clock_quality:"browser_observation",source_received_at:occurred_at,first_received_at:occurred_at,revision_recorded_at:occurred_at});
  const a={...hist,arrival_id:id,connection_id:q.connection_id,occurred_at,clock_quality:"browser_observation",first_received_at:occurred_at,context_revision_id:context,context_digest:"c".repeat(64),context_recorded_at:occurred_at,original_safe_path:null,page_source_id:randomUUID(),route_reference:"d".repeat(64),identifier_key_version:"v1",page_source_recorded_at:occurred_at,binding_version:"synthetic.v1",clock_domain:"fixture.clock",page_status:"resolved",catalog_version:"synthetic.v1",resolver_version:"journey.page.resolver.v1",...page};
  source.arrivals.push(a);data.lineage.push({organization_id:org,...a});return a;
 }
 function observe(a:ReturnType<typeof arrival>,field:string,value:unknown,availability="available",tenant=org){
  const dot=field.indexOf(".");data.observations.push({organization_id:tenant,snapshot_id:a.snapshot_id,dimension:field.slice(0,dot),field:field.slice(dot+1),availability,...(value===undefined?{}:{value})});
 }
 async function read(filters:AnalyticsFilterGroup[]=[],coverage:boolean|Row[]=true){
  q.filters=filters;const compiled=compileAnalyticsFilters(q);
  const args=[org,q.connection_id,q.as_of,"2026-01-01T00:00:00Z",q.cohort.from,q.cohort.to,q.policy.window_ms,JSON.stringify(q.entry_pages),q.policy.time_basis,q.funnel_version_id,JSON.stringify(q.target_pages[0]),JSON.stringify(Array.isArray(coverage)?coverage:coverage?[{clock_domain:"fixture.clock",target_page:q.target_pages[0],from:"2026-01-01T00:00:00Z",through:q.as_of}]:[]),JSON.stringify(compiled),JSON.stringify(data)];
  const result=(await pool.query(sql,args)).rows[0];expect(result.integrity_ok).toBe(true);
  const candidate={...result.result,run:{...run,query:q,created_at:q.as_of,expires_at:"2026-01-04T00:00:00Z",inputs:{...run.inputs,facts_expires_at:"2026-01-04T00:00:00Z",anchor_replay:{kind:"complete_prefix",partition_origin:"2026-01-01T00:00:00Z"}},data_through:null}};
  return analyticsResultSchema.parse(candidate);
 }
 return {q,org,data,arrival,observe,read};
}
const group=(scope:AnalyticsFilterGroup["scope"],predicates:AnalyticsFilterGroup["predicates"]):AnalyticsFilterGroup=>({scope,correlation:"same_arrival_snapshot",predicates});
const vpn={field:"signal.vpn",operator:"eq",value:false} as const;
const device={field:"device.device",operator:"eq",value:"desktop"} as const;

it("entry and any groups correlate one arrival/snapshot; distinct any groups may differ",async()=>{
 const f=fixture(),a=f.arrival(0),b=f.arrival(1),t=f.arrival(2,f.q.target_pages[0]);
 f.observe(a,"signal.vpn",false);f.observe(b,"device.device","desktop");f.observe(t,"device.device","desktop");
 expect((await f.read([group("entry",[vpn,device])])).totals.episodes_total).toBe(0);
 expect((await f.read([group("episode_any",[vpn,device])])).totals.episodes_total).toBe(0);
 expect((await f.read([group("episode_any",[vpn]),group("episode_any",[device])])).totals).toMatchObject({episodes_total:1,matured_reached:1});
 f.observe(a,"device.device","desktop");expect((await f.read([group("entry",[vpn,device])])).totals.episodes_total).toBe(1);
});
it("target filters find a later qualifying target without removing denominator or changing quality",async()=>{
 const f=fixture();f.arrival(0);const first=f.arrival(1,f.q.target_pages[0]),later=f.arrival(2,f.q.target_pages[0]);
 f.observe(first,"signal.vpn",true);f.observe(later,"signal.vpn",false);
 const all=await f.read(),filtered=await f.read([group("target",[vpn])]);
 expect(all.elapsed.p50_ms).toBe(3_600_000);expect(filtered.elapsed.p50_ms).toBe(7_200_000);
 expect(filtered.totals).toEqual(all.totals);expect(filtered.quality).toEqual(all.quality);
 expect((await f.read([group("target",[device])])).totals).toMatchObject({episodes_total:1,matured_reached:0,matured_without_observed_reach:1});
});
it("available withheld is state available but cannot equal a missing value; false and zero survive",async()=>{
 const f=fixture(),a=f.arrival(0);f.observe(a,"device.device",undefined);f.observe(a,"signal.vpn",false);f.observe(a,"identity.confidence.score",0);
 expect((await f.read([group("entry",[{field:"device.device",operator:"state",value:"available"}])])).totals.episodes_total).toBe(1);
 expect((await f.read([group("entry",[device])])).totals.episodes_total).toBe(0);
 expect((await f.read([group("entry",[vpn,{field:"identity.confidence.score",operator:"eq",value:0}])])).totals.episodes_total).toBe(1);
 expect((await f.read([group("entry",[{field:"identity.confidence.score",operator:"gte",value:.1}])])).totals.episodes_total).toBe(0);
});
it.each(["absent","null","empty_object","empty_array","provider_error","invalid"] as const)("preserves explicit %s without coalescing to false",async(state)=>{
 const f=fixture(),a=f.arrival(0);f.observe(a,"signal.vpn",state==="null"?null:undefined,state);
 expect((await f.read([group("entry",[{field:"signal.vpn",operator:"state",value:state}])])).totals.episodes_total).toBe(1);
 expect((await f.read([group("entry",[vpn])])).totals.episodes_total).toBe(0);
});
it("campaign requires exact context, historical version, namespace and tenant",async()=>{
 const f=fixture(),a=f.arrival(0),b=f.arrival(1);f.observe(a,"signal.vpn",false);
 const attr={organization_id:f.org,context_revision_id:b.context_revision_id,availability:"available",campaign_reference:"a".repeat(64),reference_namespace:"arrival_campaign",identifier_key_version:"v1",trust:"client_declared"};f.data.attributions.push(attr);
 const p={field:"campaign.reference",operator:"eq",value:"a".repeat(64),key_version:"v1",provenance:"client_declared"} as const;
 expect((await f.read([group("entry",[p])])).totals.episodes_total).toBe(0);
 attr.context_revision_id=a.context_revision_id;expect((await f.read([group("entry",[vpn,p])])).totals.episodes_total).toBe(1);
 for(const [key,value] of [["identifier_key_version","v2"],["reference_namespace","other"],["organization_id",randomUUID()],["trust","provider_observed"]]){
  const previous=attr[key as keyof typeof attr];Object.assign(attr,{[key!]:value});expect((await f.read([group("entry",[p])])).totals.episodes_total).toBe(0);Object.assign(attr,{[key!]:previous});
 }
});
it("duplicate observations never multiply episodes and another tenant cannot satisfy a predicate",async()=>{
 const f=fixture(),a=f.arrival(0);f.arrival(1,f.q.target_pages[0]);f.observe(a,"signal.vpn",false,"available",randomUUID());
 expect((await f.read([group("entry",[vpn])])).totals.episodes_total).toBe(0);
 for(let i=0;i<5;i++)f.observe(a,"signal.vpn",false);
 expect((await f.read([group("entry",[vpn])])).totals).toMatchObject({episodes_total:1,matured_reached:1});
});
it("same arrival with two snapshots cannot assemble one group from both",async()=>{
 const f=fixture(),a=f.arrival(0),b=f.arrival(0,f.q.entry_pages[0],"a".repeat(64),randomUUID(),a.arrival_id);
 f.observe(a,"signal.vpn",false);f.observe(b,"device.device","desktop");
 expect((await f.read([group("entry",[vpn,device])])).totals.episodes_total).toBe(0);
 f.observe(b,"signal.vpn",false);expect((await f.read([group("entry",[vpn,device])])).totals.episodes_total).toBe(1);
 // Neither a fabricated pair nor another tenant's lineage can authorize the witness.
 f.data.lineage=f.data.lineage.map(l=>({...l,organization_id:randomUUID()}));
 expect((await f.read([group("entry",[vpn,device])])).totals.episodes_total).toBe(0);
});
it("entry filtering does not reanchor at a qualifying reentry",async()=>{
 const f=fixture();f.arrival(0);const reentry=f.arrival(1);f.observe(reentry,"signal.vpn",false);f.arrival(2,f.q.target_pages[0]);
 expect((await f.read([group("entry",[vpn])])).totals.episodes_total).toBe(0);
 expect((await f.read([group("episode_any",[vpn])])).elapsed.p50_ms).toBe(7_200_000);
});
it("filtered quantiles use matured reached episodes only and retain open counts",async()=>{
 const f=fixture(),a=f.arrival(0),b=f.arrival(0,f.q.entry_pages[1],"b".repeat(64));
 f.arrival(1,f.q.target_pages[0]);f.arrival(3,f.q.target_pages[0],"b".repeat(64));f.observe(a,"signal.vpn",false);f.observe(b,"signal.vpn",true);
 expect((await f.read()).elapsed).toMatchObject({clock_compatible_n:2,p50_ms:7_200_000,p90_ms:10_080_000});
 expect((await f.read([group("entry",[vpn])])).elapsed).toMatchObject({clock_compatible_n:1,p50_ms:3_600_000,p90_ms:3_600_000});
 f.q.as_of="2026-01-01T04:00:00Z";f.data.source.known_at=f.q.as_of;
 const open=await f.read([group("entry",[vpn])]);expect(open.totals).toMatchObject({open_total:1,open_reached:1,matured_evaluable:0,matured_rate:null});
 expect(open.elapsed).toMatchObject({clock_compatible_n:0,p50_ms:null,p90_ms:null});
});
it("empty and thousand-episode golden aggregates reconcile independently of evidence pages",async()=>{
 const f=fixture();expect((await f.read()).totals).toMatchObject({episodes_total:0,matured_rate:null});
 for(let i=0;i<1000;i++){
  const visitor=i.toString(16).padStart(64,"0"),a=f.arrival(0,f.q.entry_pages[i<600?0:1]!,visitor);
  f.observe(a,"signal.bot",i<600?"good":"bad");
  if(i<120||(i>=600&&i<640))f.arrival(1,f.q.target_pages[0],visitor);
 }
 const all=await f.read();expect(all.totals).toMatchObject({episodes_total:1000,matured_reached:160,matured_without_observed_reach:840,matured_rate:.16});
 const filtered=await f.read([group("entry",[{field:"signal.bot",operator:"eq",value:"good"}])]);
 expect(filtered.totals).toMatchObject({episodes_total:600,matured_reached:120,matured_without_observed_reach:480,matured_rate:.2});
 expect(filtered.quality).toEqual(all.quality);f.data.source.arrivals.reverse();f.data.observations.reverse();expect(await f.read()).toEqual(all);
},30_000);
it("coverage distinguishes unknown, mixed, incomplete and isolated target clock ties",async()=>{
 const f=fixture();f.arrival(0);f.arrival(1,f.q.target_pages[0]);f.arrival(1,f.q.target_pages[0]);
 expect((await f.read([],false)).coverage.observations).toBe("unknown");
 expect((await f.read()).coverage.observations).toBe("sufficient");
 f.arrival(2,f.q.entry_pages[1],"b".repeat(64));
 const coverage=[{clock_domain:"fixture.clock",target_page:f.q.target_pages[0],from:"2026-01-01T00:00:00Z",through:"2026-01-02T00:00:00Z"}];
 expect((await f.read([],coverage)).coverage.observations).toBe("partial");
 const unknown=f.arrival(3);unknown.page_status="unknown_page";
 expect((await f.read()).coverage.observations).toBe("partial");
});
