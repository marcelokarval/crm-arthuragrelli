import { readFileSync } from "node:fs";
import { expect,it } from "vitest";
import { JOURNEY_EPISODES_SQL } from "../../lib/agrelli/journey/analytics/episodes-query";
import { JOURNEY_FINALIZE_SQL } from "../../lib/agrelli/journey/analytics/storage-query";
import { JOURNEY_EVIDENCE_PAGE_SQL,JOURNEY_EPISODE_FACTS_SQL } from "../../lib/agrelli/journey/analytics/evidence-query";
import { WALK_SOURCE_PATH,WALK_ORIGINAL,WALK_CANDIDATE,walkExperimentSql,successorWalk } from "./agrelli-journey-walk-experiment";
const source=readFileSync(WALK_SOURCE_PATH,"utf8");
it("anchors exact source and replaces only one walk in every complete consumer",()=>{
 for(const sql of [JOURNEY_EPISODES_SQL,JOURNEY_FINALIZE_SQL,JOURNEY_EVIDENCE_PAGE_SQL,JOURNEY_EPISODE_FACTS_SQL]){
  const candidate=walkExperimentSql(source,sql);
  expect(candidate.replace(WALK_CANDIDATE,WALK_ORIGINAL)).toBe(sql);
  expect(candidate).toContain("order by moment desc,kind desc,owner_ordinal desc");
 }
 expect(()=>walkExperimentSql(source+"\n",JOURNEY_EPISODES_SQL)).toThrow("walk_source_drift");
 expect(()=>walkExperimentSql(source,WALK_ORIGINAL+WALK_ORIGINAL)).toThrow("walk_requires_unique_original");
});
const reference=(input:bigint[],window:bigint)=>{const entries=[...new Set(input)].sort((a,b)=>a<b?-1:1);const out:bigint[]=[];for(const e of entries)if(!out.length||e>=out[out.length-1]!+window)out.push(e);return out;};
it.each([
 ["microseconds/deadline",[0n,999n,1000n,1001n,2000n],1000n],
 ["simultaneous",[0n,0n,1000n,1000n],1000n],
 ["late entry changes suffix",[-12000n,0n,18000n,36000n,54000n,72000n],24000n],
 ["no successor",[1n,2n,3n],1000n],
 ["window exceeds history",[-100000n,0n,100000n],1000000n],
 ["empty",[],1000n],
] as const)("integer microsecond sweep: %s",(_name,entries,window)=>{expect(successorWalk(entries,window)).toEqual(reference([...entries],window));});
it("partitions independent and positive window contract",()=>{
 for(const part of [[0n,1000n,2000n],[1n,1001n],[999n]])expect(successorWalk(part,1000n)).toEqual(reference(part,1000n));
 expect(()=>successorWalk([0n],0n)).toThrow("positive_window_required");
});
it("intermediate probe includes full multisets, not only anchor counts",async()=>{
 const {walkIntermediateProbe}=await import("./agrelli-journey-walk-experiment");
 const original=walkIntermediateProbe(source,JOURNEY_EPISODES_SQL,false);
 const candidate=walkIntermediateProbe(source,JOURNEY_EPISODES_SQL,true);
 expect(candidate.replace(WALK_CANDIDATE,WALK_ORIGINAL)).toBe(original);
 for(const relation of ["entry_groups","ordered","walk","selected","memberships","quality"])expect(candidate).toContain(`from ${relation} r`);
 expect(candidate).not.toContain("jsonb_agg(distinct to_jsonb(r)");
});
it("plan gate rejects repeated Materialize even if underlying links scanned once",async()=>{
 const {walkPlanGate}=await import("./agrelli-journey-walk-experiment");
 const links={"Node Type":"CTE Scan","CTE Name":"successor_links","Actual Loops":1,"Actual Rows":1000};
 const plan=(node:unknown)=>({"Node Type":"Recursive Union",Plans:[node]});
 expect(walkPlanGate(plan({"Node Type":"Materialize","Actual Loops":40,"Actual Rows":1000,Plans:[links]})).passed).toBe(false);
 expect(walkPlanGate(plan({"Node Type":"Hash","Actual Loops":40,Plans:[links]})).passed).toBe(false);
 expect(walkPlanGate(plan({...links,"Actual Loops":40})).passed).toBe(false);
 expect(walkPlanGate(plan({"Node Type":"Hash","Actual Loops":1,Plans:[links]})).passed).toBe(true);
 expect(walkPlanGate(plan({"Node Type":"Hash","Actual Loops":40,Plans:[{"Node Type":"WorkTable Scan"}]})).passed).toBe(true);
});
it("late prefix outside cohort changes later anchors; clipping source is not equivalent",()=>{
 const h=3600000000n,w=24n*h,cohort=24n*h;
 const before=[0n,18n,36n,54n,72n].map(n=>n*h),after=[-12n*h,...before];
 expect(successorWalk(before,w).map(n=>n/h)).toEqual([0n,36n,72n]);
 expect(successorWalk(after,w).map(n=>n/h)).toEqual([-12n,18n,54n]);
 expect(successorWalk(after,w).filter(n=>n>=cohort).map(n=>n/h)).toEqual([54n]);
 expect(successorWalk(after.filter(n=>n>=cohort),w).map(n=>n/h)).toEqual([36n,72n]);
});
