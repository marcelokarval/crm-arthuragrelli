import { readFileSync } from "node:fs";
import { expect,it } from "vitest";
import { JOURNEY_EPISODES_SQL } from "../../lib/agrelli/journey/analytics/episodes-query";
import { JOURNEY_FINALIZE_SQL } from "../../lib/agrelli/journey/analytics/storage-query";
import { JOURNEY_EVIDENCE_PAGE_SQL,JOURNEY_EPISODE_FACTS_SQL } from "../../lib/agrelli/journey/analytics/evidence-query";
import { WALK_SOURCE_PATH,arrayWalkSql } from "./agrelli-journey-array-walk-experiment";
import { MEMBERSHIP_SOURCE_PATH,MEMBERSHIP_ORIGINAL,MEMBERSHIP_CANDIDATE,OUTCOME_ORIGINAL,OUTCOME_CANDIDATE,membershipSql,membershipPlanGate } from "./agrelli-journey-membership-experiment";
it("D9 changes only two association CTEs on explicit D8 factor",()=>{const source=readFileSync(WALK_SOURCE_PATH,"utf8"),out=readFileSync(MEMBERSHIP_SOURCE_PATH,"utf8");for(const sql of [JOURNEY_EPISODES_SQL,JOURNEY_FINALIZE_SQL,JOURNEY_EVIDENCE_PAGE_SQL,JOURNEY_EPISODE_FACTS_SQL])expect(membershipSql(source,out,sql).replace(MEMBERSHIP_CANDIDATE,MEMBERSHIP_ORIGINAL).replace(OUTCOME_CANDIDATE,OUTCOME_ORIGINAL)).toBe(arrayWalkSql(source,sql));expect(()=>membershipSql(source,out+"\n",JOURNEY_FINALIZE_SQL)).toThrow("d9_source_drift");});
it("stream shape preserves anchor-before-fact, null ties and half-open boundaries",()=>{expect(MEMBERSHIP_CANDIDATE).toContain("order by moment,kind,arrival_id nulls first");expect(MEMBERSHIP_CANDIDATE).toContain("first_value(anchor_id)");expect(MEMBERSHIP_CANDIDATE).toContain("moment>=selected_start and moment<selected_deadline");expect(MEMBERSHIP_CANDIDATE).not.toContain("where f.eligible");expect(MEMBERSHIP_CANDIDATE).not.toContain("union all select distinct");});
it("plan requires N+K stream and rejects repeated producers/consumers",()=>{const stream={"Node Type":"Append","Subplan Name":"CTE association_stream","Actual Rows":36,"Actual Loops":1,Plans:[{"Node Type":"CTE Scan","CTE Name":"facts","Actual Rows":24,"Actual Loops":1},{"Node Type":"CTE Scan","CTE Name":"selected","Actual Rows":12,"Actual Loops":1}]};const assigned={"Node Type":"Subquery Scan","Subplan Name":"CTE associated_facts","Actual Rows":24,"Actual Loops":1,Plans:[{"Node Type":"WindowAgg","Actual Rows":36,"Actual Loops":1}]};const plan=(s:unknown,a:unknown)=>({Plan:{Plans:[s,a,{"Node Type":"CTE Scan","Subplan Name":"CTE memberships","Actual Loops":1},{"Node Type":"CTE Scan","Subplan Name":"CTE outcome_episodes","Actual Loops":1}]}});expect(membershipPlanGate(plan(stream,assigned),24,12).passed).toBe(true);expect(membershipPlanGate(plan(stream,assigned),25,12).passed).toBe(false);expect(membershipPlanGate(plan({...stream,"Actual Loops":2},assigned),24,12).passed).toBe(false);expect(membershipPlanGate(plan(stream,{...assigned,Plans:[{"Node Type":"Materialize","Actual Loops":24}]}),24,12).passed).toBe(false);});

it("rejects repeated facts hidden below stream even with N+K root output",()=>{
 const facts={"Node Type":"CTE Scan","CTE Name":"facts","Actual Rows":24,"Actual Loops":1};
 const selected={"Node Type":"CTE Scan","CTE Name":"selected","Actual Rows":12,"Actual Loops":1};
 const plan=(children:unknown[])=>({Plan:{Plans:[{"Node Type":"Append","Subplan Name":"CTE association_stream","Actual Rows":36,"Actual Loops":1,Plans:children},{"Node Type":"Result","Subplan Name":"CTE associated_facts","Actual Rows":24,"Actual Loops":1},{"Node Type":"Result","Subplan Name":"CTE memberships","Actual Loops":1},{"Node Type":"Result","Subplan Name":"CTE outcome_episodes","Actual Loops":1}]}});
 expect(membershipPlanGate(plan([facts,selected]),24,12).passed).toBe(true);
 expect(membershipPlanGate(plan([{...facts,"Actual Loops":12},selected]),24,12).passed).toBe(false);
 expect(membershipPlanGate(plan([{"Node Type":"Materialize","Actual Loops":12,"Actual Rows":24,Plans:[facts]},selected]),24,12).passed).toBe(false);
 expect(membershipPlanGate(plan([{"Node Type":"Hash","Actual Loops":12,Plans:[facts]},selected]),24,12).passed).toBe(false);
 expect(membershipPlanGate(plan([{...facts,"Rows Removed by Filter":5},selected]),24,12).passed).toBe(false);
 expect(membershipPlanGate(plan([{...facts,"Rows Removed by Filter":5},selected]),24,12,29).passed).toBe(true);
 expect(membershipPlanGate(plan([{...facts,"Actual Rows":12},{...facts,"Actual Rows":12},selected]),24,12).passed).toBe(true);
});

it("primary D9 mode rejects conflicting diagnostics and volume flags",async()=>{
 const {membershipPerformanceMode:mode}=await import("./agrelli-journey-membership-experiment");
 expect(mode("1",true,"1000",false,false)).toBe(true);expect(mode(undefined,false,undefined,false,false)).toBe(false);
 for(const args of [["1",false,"1000",false,false],["1",true,"500,1000",false,false],["1",true,"1000",true,false],["1",true,"1000",false,true],["yes",true,"1000",false,false]] as const){const [flag,pilot,stages,d6,d8]=args;expect(()=>mode(flag,pilot,stages,d6,d8)).toThrow();}
});
