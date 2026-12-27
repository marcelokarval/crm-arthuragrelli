/** D7 test-only fixed SQL transformation. No production consumer/import. */
import { createHash } from "node:crypto";
export const WALK_SOURCE_PATH = "lib/agrelli/journey/analytics/episodes-query.ts";
export const WALK_SOURCE_SHA256 = "0ea854f1c3ed704143bfd6e1cf8bddd4ed7ecaf20a2bd94b61fbefa106f17533";
export const WALK_ORIGINAL = ", walk as (\n select partition_key,ordinal,occurred_at started_at,\n  occurred_at+($7::text||' milliseconds')::interval deadline_at,anchor_arrival_id,cardinality\n from ordered where ordinal=1\n union all\n select n.partition_key,n.ordinal,n.occurred_at,\n  n.occurred_at+($7::text||' milliseconds')::interval,n.anchor_arrival_id,n.cardinality\n from walk w join lateral (\n  select * from ordered o where o.partition_key=w.partition_key and o.ordinal>w.ordinal\n   and o.occurred_at>=w.deadline_at order by o.ordinal limit 1\n ) n on true\n)";
export const WALK_CANDIDATE = ", successor_timeline as (\n select partition_key,occurred_at moment,1 kind,ordinal owner_ordinal,ordinal entry_ordinal\n from ordered\n union all\n select partition_key,occurred_at+($7::text||' milliseconds')::interval,0,ordinal,null::bigint\n from ordered\n), successor_sweep as (\n select *,min(entry_ordinal) over(partition by partition_key order by moment desc,kind desc,owner_ordinal desc\n  rows between unbounded preceding and current row) successor_ordinal\n from successor_timeline\n), successor_links as materialized (\n select o.*,s.successor_ordinal from ordered o\n join successor_sweep s on s.partition_key=o.partition_key and s.owner_ordinal=o.ordinal and s.kind=0\n), walk as (\n select partition_key,ordinal,occurred_at started_at,\n  occurred_at+($7::text||' milliseconds')::interval deadline_at,anchor_arrival_id,cardinality\n from successor_links where ordinal=1\n union all\n select n.partition_key,n.ordinal,n.occurred_at,\n  n.occurred_at+($7::text||' milliseconds')::interval,n.anchor_arrival_id,n.cardinality\n from walk w join successor_links link on link.partition_key=w.partition_key and link.ordinal=w.ordinal\n join successor_links n on n.partition_key=link.partition_key and n.ordinal=link.successor_ordinal\n)";

const hash = (s:string) => createHash("sha256").update(s).digest("hex");
export function walkExperimentSql(sourceFile:string, composedSql:string) {
  if(hash(sourceFile)!==WALK_SOURCE_SHA256) throw new Error("walk_source_drift");
  if(composedSql.split(WALK_ORIGINAL).length!==2) throw new Error("walk_requires_unique_original");
  return composedSql.replace(WALK_ORIGINAL,WALK_CANDIDATE);
}
/** Test-only integer-microsecond model of grouped entries. Window must be positive
 * as in analyticsPolicySchema. Never round timestamps through JS Date. */
export function successorWalk(entries:readonly bigint[],windowUs:bigint) {
  if(windowUs<=0n) throw new Error("positive_window_required");
  const ordered=[...new Set(entries)].sort((a,b)=>a<b?-1:a>b?1:0);
  const timeline=ordered.flatMap((at,ordinal)=>[{at,kind:1,ordinal},{at:at+windowUs,kind:0,ordinal}])
    .sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:a.kind-b.kind||a.ordinal-b.ordinal);
  const links=new Map<number,number>();let next:number|undefined;
  for(const event of timeline.toReversed()){if(event.kind===1)next=event.ordinal;else if(next!==undefined)links.set(event.ordinal,next);}
  const selected:bigint[]=[];let ordinal:number|undefined=ordered.length?0:undefined;
  while(ordinal!==undefined){selected.push(ordered[ordinal]!);ordinal=links.get(ordinal);}
  return selected;
}
/** Complete intermediate multisets; sorted JSON preserves duplicates and nulls.
 * Only feed the fixed episode SQL imported by the test, never caller SQL. */
export function walkIntermediateProbe(sourceFile:string,episodeSql:string,candidate:boolean) {
  const checked=walkExperimentSql(sourceFile,episodeSql);
  const sql=candidate?checked:episodeSql;
  const marker="\nselect jsonb_build_object(";
  if(sql.split(marker).length!==2)throw new Error("episode_projection_drift");
  const relations=["entry_groups","ordered","walk","selected","memberships","quality"] as const;
  return sql.slice(0,sql.indexOf(marker))+"\nselect jsonb_build_object("+relations.map(name=>
    `'${name}',coalesce((select jsonb_agg(to_jsonb(r) order by to_jsonb(r)::text collate "C") from ${name} r),'[]'::jsonb)`
  ).join(",")+") result";
}
/** Structural gate only; neither predicates nor parameters are returned. */
export function walkPlanGate(plan:unknown){
 const visit=(value:unknown):Record<string,unknown>[]=>Array.isArray(value)?value.flatMap(visit):value&&typeof value==="object"?[...((value as Record<string,unknown>)["Node Type"]?[value as Record<string,unknown>]:[]),...Object.values(value).flatMap(visit)]:[];
 const recursive=visit(plan).filter(n=>n["Node Type"]==="Recursive Union");
 const repeated=recursive.flatMap(visit).filter(n=>Number(n["Actual Loops"])>1&&(
  n["CTE Name"]==="successor_links"||(["Hash","Materialize"].includes(String(n["Node Type"]))&&visit(n).some(c=>c["CTE Name"]==="successor_links"))));
 return {recursive_unions:recursive.length,passed:recursive.length===1&&repeated.length===0,
  repeated:repeated.map(n=>({node_type:n["Node Type"],loops:n["Actual Loops"],rows:n["Actual Rows"],cte_name:n["CTE Name"]}))};
}
