/** D8 test-only. Created exclusively in the disposable official harness database. */
import { createHash } from "node:crypto";
import { WALK_ORIGINAL,WALK_SOURCE_PATH,WALK_SOURCE_SHA256 } from "./agrelli-journey-walk-experiment";
export { WALK_ORIGINAL,WALK_SOURCE_PATH,WALK_SOURCE_SHA256 };
export const ARRAY_WALK_FUNCTION = `create function d8_walk_harness.walk_arrays(
 p_ordinals bigint[],p_times timestamptz[],p_anchors text[],p_cards bigint[],p_window_ms bigint)
returns table(ordinal bigint,started_at timestamptz,deadline_at timestamptz,anchor_arrival_id text,cardinality bigint,
 diagnostic boolean,visited bigint,emitted bigint)
language plpgsql immutable security invoker set search_path=pg_catalog as $$
declare n integer:=coalesce(array_length(p_ordinals,1),0); i integer; deadline timestamptz;
 visits bigint:=0; emissions bigint:=0;
begin
 if p_window_ms is null or p_window_ms<=0 or p_ordinals is null or p_times is null or p_anchors is null or p_cards is null
 or cardinality(p_ordinals)<>n or cardinality(p_times)<>n or cardinality(p_anchors)<>n or cardinality(p_cards)<>n
 or (n>0 and (array_ndims(p_ordinals)<>1 or array_ndims(p_times)<>1 or array_ndims(p_anchors)<>1 or array_ndims(p_cards)<>1
 or array_lower(p_ordinals,1)<>1 or array_lower(p_times,1)<>1 or array_lower(p_anchors,1)<>1 or array_lower(p_cards,1)<>1))
 then raise exception using errcode='22023',message='invalid_narrow_arrays'; end if;
 for i in 1..n loop
  visits:=visits+1;
  if p_ordinals[i] is distinct from i::bigint or p_times[i] is null or p_cards[i] is null or p_cards[i]<=0
   or (i>1 and p_times[i]<=p_times[i-1]) then raise exception using errcode='22023',message='invalid_ordered_group'; end if;
  if i=1 or p_times[i]>=deadline then
   deadline:=p_times[i]+(p_window_ms::text||' milliseconds')::interval;
   ordinal:=p_ordinals[i]; started_at:=p_times[i];deadline_at:=deadline;anchor_arrival_id:=p_anchors[i];cardinality:=p_cards[i];
   emissions:=emissions+1;diagnostic:=false;visited:=null;emitted:=null;return next;
  end if;
 end loop;
 ordinal:=null;started_at:=null;deadline_at:=null;anchor_arrival_id:=null;cardinality:=null;
 diagnostic:=true;visited:=visits;emitted:=emissions;return next;
end $$;`;
export const ARRAY_WALK_FUNCTION_SHA256="36c07c2857a2278735c07248604b12615e3048c046aefdc3c38d73b2fdb70701";
export const ARRAY_WALK_CANDIDATE=`, walk_arrays as materialized (
 select partition_key,array_agg(ordinal order by ordinal) ordinals,array_agg(occurred_at order by ordinal) times,
 array_agg(anchor_arrival_id order by ordinal) anchors,array_agg(cardinality order by ordinal) cards
 from ordered group by partition_key
), walk_execution as materialized (
 select a.partition_key,w.* from walk_arrays a
 cross join lateral d8_walk_harness.walk_arrays(a.ordinals,a.times,a.anchors,a.cards,$7::bigint) w
), walk as (
 select partition_key,ordinal,started_at,deadline_at,anchor_arrival_id,cardinality from walk_execution where not diagnostic
)`;
export function arrayWalkSql(source:string,sql:string){
 if(createHash("sha256").update(source).digest("hex")!==WALK_SOURCE_SHA256||sql.split(WALK_ORIGINAL).length!==2)throw new Error("d8_source_drift");
 return sql.replace(WALK_ORIGINAL,ARRAY_WALK_CANDIDATE);
}
export function arrayWalkPlanGate(plan:unknown,partitions:number){
 const visit=(v:unknown):Record<string,unknown>[]=>Array.isArray(v)?v.flatMap(visit):v&&typeof v==="object"?[...((v as Record<string,unknown>)["Node Type"]?[v as Record<string,unknown>]:[]),...Object.values(v).flatMap(visit)]:[];
 const ns=visit(plan),arrays=ns.filter(n=>n["Subplan Name"]==="CTE walk_arrays"),ordered=ns.filter(n=>n["Subplan Name"]==="CTE ordered");
 const scans=ns.filter(n=>n["Node Type"]==="Function Scan"&&n["Function Name"]==="walk_arrays");
 const construction=arrays.flatMap(visit).filter(n=>n["Node Type"]==="WindowAgg"||n["CTE Name"]==="ordered");
 const producer=(n:Record<string,unknown>)=>n["Function Name"]==="walk_arrays"||n["Subplan Name"]==="CTE walk_arrays"||n["Subplan Name"]==="CTE ordered";
 const repeated=ns.filter(n=>["Materialize","Hash"].includes(String(n["Node Type"]))&&Number(n["Actual Loops"])>1&&visit(n).some(producer));
 const repeatedConstruction=[...arrays,...ordered,...arrays.flatMap(visit).filter(n=>["Aggregate","Sort","WindowAgg","Materialize","Hash"].includes(String(n["Node Type"]))||n["CTE Name"]==="ordered")].filter(n=>Number(n["Actual Loops"])>1);
 const work=(n:Record<string,unknown>)=>({node_type:n["Node Type"],subplan:n["Subplan Name"],cte:n["CTE Name"],loops:n["Actual Loops"],rows:n["Actual Rows"],rows_times_loops:Number(n["Actual Rows"]??0)*Number(n["Actual Loops"]??0),inclusive_total_cost:n["Total Cost"],inclusive_startup_cost:n["Startup Cost"],inclusive_actual_total_time_ms:n["Actual Total Time"],temp_read_blocks:n["Temp Read Blocks"],temp_written_blocks:n["Temp Written Blocks"],sort_method:n["Sort Method"],sort_space_used:n["Sort Space Used"],sort_space_type:n["Sort Space Type"],peak_memory_usage:n["Peak Memory Usage"],hash_batches:n["Hash Batches"]});
 return {passed:arrays.length===1&&construction.length>0&&scans.length===1&&Number(scans[0]!["Actual Loops"])===partitions&&!ns.some(n=>n["Node Type"]==="Recursive Union")&&repeated.length===0&&repeatedConstruction.length===0,
  retained_input_cost:ns.filter(n=>n["Subplan Name"]==="CTE retained_inputs").map(work),function_scans:scans.map(work),array_producers:arrays.map(work),ordered_producers:ordered.map(work),ordered_input_work:construction.map(work),
  repeated_materializations:repeated.map(work),repeated_construction:repeatedConstruction.map(work),cost_note:"Rows times loops describe work, not exclusive elapsed cost. Do not sum ancestor/descendant timing."};
}
