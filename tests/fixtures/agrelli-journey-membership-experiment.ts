/** D9 test-only stream association on the explicitly accepted D8 walk factor. */
import { createHash } from "node:crypto";
import { arrayWalkSql } from "./agrelli-journey-array-walk-experiment";
export const MEMBERSHIP_SOURCE_PATH="lib/agrelli/journey/analytics/outcomes-query.ts";
export const OUTCOME_SOURCE_SHA256="74b13c05c7b582b523d2dd566a60e9735eac8a45dd8b4ffae79fd7ac4cdddb55";
export const MEMBERSHIP_ORIGINAL=", memberships as (\n select s.partition_key,s.anchor_arrival_id,s.started_at window_started_at,\n  f.arrival_id,f.occurred_at,f.page,f.clock_domain,f.clock_quality,(f.eligible and s.anchor_arrival_id is not null) eligible,\n  f.snapshot_ids,f.context_revision_ids,f.source_record_ids,f.event_ids,f.page_source_ids,f.lineage,\n  case when s.anchor_arrival_id is null then array(select distinct reason from unnest(f.quality_reasons||array['clock_tie']) reason order by reason)\n   else f.quality_reasons end reasons\n from selected s join facts f on f.partition_key=s.partition_key\n  and f.occurred_at>=s.started_at and f.occurred_at<s.deadline_at and f.occurred_at<=$3::timestamptz\n)";
export const MEMBERSHIP_CANDIDATE=", association_stream as materialized (\n select s.partition_key,s.started_at moment,0 kind,null::text arrival_id,null::jsonb page,null::text clock_domain,null::text clock_quality,\n null::boolean fact_eligible,null::text[] snapshot_ids,null::text[] context_revision_ids,null::text[] source_record_ids,\n null::text[] event_ids,null::text[] page_source_ids,null::jsonb lineage,null::text[] quality_reasons,\n s.ordinal anchor_ordinal,s.started_at anchor_start,s.deadline_at anchor_deadline,s.anchor_arrival_id anchor_id,s.cardinality anchor_cardinality\n from selected s\n union all\n select f.partition_key,f.occurred_at,1,f.arrival_id,f.page,f.clock_domain,f.clock_quality,f.eligible,\n f.snapshot_ids,f.context_revision_ids,f.source_record_ids,f.event_ids,f.page_source_ids,f.lineage,f.quality_reasons,\n null::bigint,null::timestamptz,null::timestamptz,null::text,null::bigint\n from facts f where f.partition_key is not null and f.occurred_at<=$3::timestamptz\n), association_groups as (\n select *,count(*) filter(where kind=0) over(partition by partition_key order by moment,kind,arrival_id nulls first\n rows between unbounded preceding and current row) window_group from association_stream\n), association_carried as (\n select *,first_value(anchor_ordinal) over w selected_ordinal,first_value(anchor_start) over w selected_start,\n first_value(anchor_deadline) over w selected_deadline,first_value(anchor_id) over w selected_anchor,\n first_value(anchor_cardinality) over w selected_cardinality\n from association_groups window w as(partition by partition_key,window_group order by moment,kind,arrival_id nulls first\n rows between unbounded preceding and current row)\n), associated_facts as materialized (\n select * from association_carried where kind=1 and window_group>0 and moment>=selected_start and moment<selected_deadline\n), memberships as (\n select partition_key,selected_anchor anchor_arrival_id,selected_start window_started_at,\n arrival_id,moment occurred_at,page,clock_domain,clock_quality,(fact_eligible and selected_anchor is not null) eligible,\n snapshot_ids,context_revision_ids,source_record_ids,event_ids,page_source_ids,lineage,\n case when selected_anchor is null then array(select distinct reason from unnest(quality_reasons||array['clock_tie']) reason order by reason)\n else quality_reasons end reasons from associated_facts\n)";
export const OUTCOME_ORIGINAL="outcome_episodes as (\n select s.*,a.page anchor_page,a.clock_domain,a.lineage anchor_lineage\n from selected s join facts a on a.arrival_id=s.anchor_arrival_id\n where s.anchor_arrival_id is not null\n)";
export const OUTCOME_CANDIDATE="outcome_episodes as (\n select partition_key,selected_ordinal ordinal,selected_start started_at,selected_deadline deadline_at,\n selected_anchor anchor_arrival_id,selected_cardinality cardinality,page anchor_page,clock_domain,lineage anchor_lineage\n from associated_facts where selected_anchor is not null and arrival_id=selected_anchor\n)";

export function membershipSql(episodesSource:string,outcomeSource:string,sql:string){
 if(createHash("sha256").update(outcomeSource).digest("hex")!==OUTCOME_SOURCE_SHA256||sql.split(MEMBERSHIP_ORIGINAL).length!==2||sql.split(OUTCOME_ORIGINAL).length>2)throw new Error("d9_source_drift");
 return arrayWalkSql(episodesSource,sql).replace(MEMBERSHIP_ORIGINAL,MEMBERSHIP_CANDIDATE).replace(OUTCOME_ORIGINAL,OUTCOME_CANDIDATE);
}
export function membershipPlanGate(plan:unknown,n:number,k:number,factsTotal=n){
 const visit=(x:unknown):Record<string,unknown>[]=>Array.isArray(x)?x.flatMap(visit):x&&typeof x==="object"?[...((x as Record<string,unknown>)["Node Type"]?[x as Record<string,unknown>]:[]),...Object.values(x).flatMap(visit)]:[];
 const nodes=visit(plan),stream=nodes.filter(x=>x["Subplan Name"]==="CTE association_stream"),assigned=nodes.filter(x=>x["Subplan Name"]==="CTE associated_facts");
 const consumers=nodes.filter(x=>["CTE memberships","CTE outcome_episodes"].includes(String(x["Subplan Name"])));
 const producerNodes=stream.flatMap(visit);
 const constructionNodes=[...producerNodes,...assigned.flatMap(visit)];
 const repeated=[...stream,...assigned,...constructionNodes.filter(x=>["Sort","WindowAgg","Materialize","Hash"].includes(String(x["Node Type"]))||["association_stream","facts","selected"].includes(String(x["CTE Name"]))),...consumers.flatMap(visit).filter(x=>["selected","facts","associated_facts"].includes(String(x["CTE Name"])))].filter(x=>Number(x["Actual Loops"])>1);
 const work=(x:Record<string,unknown>)=>({node_type:x["Node Type"],cte:x["CTE Name"],subplan:x["Subplan Name"],loops:x["Actual Loops"],rows:x["Actual Rows"],rows_removed_by_filter:x["Rows Removed by Filter"]??0,rows_times_loops:Number(x["Actual Loops"])*Number(x["Actual Rows"]),examined_rows_times_loops:Number(x["Actual Loops"])*(Number(x["Actual Rows"])+Number(x["Rows Removed by Filter"]??0))});
 const leafBudget=(cte:string,emitted:number,examined:number)=>{
  const scans=producerNodes.filter(x=>x["Node Type"]==="CTE Scan"&&x["CTE Name"]===cte).map(work);
  const output=scans.reduce((sum,x)=>sum+x.rows_times_loops,0),read=scans.reduce((sum,x)=>sum+x.examined_rows_times_loops,0);
  return {cte,scans,output,examined:read,expected_output:emitted,expected_examined:examined,passed:scans.length>0&&output===emitted&&read===examined};
 };
 const factBudget=leafBudget("facts",n,factsTotal),selectedBudget=leafBudget("selected",k,k);
 return {passed:stream.length===1&&assigned.length===1&&consumers.length===2&&Number(stream[0]!["Actual Rows"])===n+k&&Number(stream[0]!["Actual Loops"])===1&&repeated.length===0&&factBudget.passed&&selectedBudget.passed,
 stream:stream.map(work),assigned:assigned.map(work),consumers:consumers.map(work),producer_work:producerNodes.map(work),fact_budget:factBudget,selected_budget:selectedBudget,repeated:repeated.map(work),scope:"association only; budgets count leaf reads once, not sums of inclusive parent/child work; downstream quality/target/filter costs not claimed eliminated"};
}

/** Primary-latency mode is single-chain1000 and mutually exclusive with D8-only/D6. */
export function membershipPerformanceMode(flag:string|undefined,pilot:boolean,stages:string|undefined,d6:boolean,d8:boolean){
 if(flag!==undefined&&flag!=="0"&&flag!=="1")throw new Error("invalid_D9_performance_flag");
 if(flag!=="1")return false;
 if(!pilot||stages!=="1000"||d6||d8)throw new Error("D9 requires pilot, exclusive1000, no D6 or D8-only flag");
 return true;
}
