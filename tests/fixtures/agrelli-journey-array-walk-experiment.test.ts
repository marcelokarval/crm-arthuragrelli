import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect,it } from "vitest";
import { JOURNEY_EPISODES_SQL } from "../../lib/agrelli/journey/analytics/episodes-query";
import { JOURNEY_FINALIZE_SQL } from "../../lib/agrelli/journey/analytics/storage-query";
import { JOURNEY_EVIDENCE_PAGE_SQL,JOURNEY_EPISODE_FACTS_SQL } from "../../lib/agrelli/journey/analytics/evidence-query";
import { ARRAY_WALK_CANDIDATE,ARRAY_WALK_FUNCTION,ARRAY_WALK_FUNCTION_SHA256,WALK_ORIGINAL,WALK_SOURCE_PATH,arrayWalkSql,arrayWalkPlanGate } from "./agrelli-journey-array-walk-experiment";
it("only walk changes in four complete consumers",()=>{const source=readFileSync(WALK_SOURCE_PATH,"utf8");for(const sql of [JOURNEY_EPISODES_SQL,JOURNEY_FINALIZE_SQL,JOURNEY_EVIDENCE_PAGE_SQL,JOURNEY_EPISODE_FACTS_SQL])expect(arrayWalkSql(source,sql).replace(ARRAY_WALK_CANDIDATE,WALK_ORIGINAL)).toBe(sql);expect(()=>arrayWalkSql(source+"\n",JOURNEY_EPISODES_SQL)).toThrow();});
it("function has one forward input pass and only narrow arguments",()=>{expect(ARRAY_WALK_FUNCTION.match(/for i in 1\.\.n loop/g)).toHaveLength(1);expect(ARRAY_WALK_FUNCTION).not.toMatch(/jsonb|insert into|update |delete |execute /i);expect(ARRAY_WALK_FUNCTION).toContain("p_window_ms::text||' milliseconds'");});
it("plan gate covers construction and rejects repeat producers/materialization/recursion",()=>{
 const scan={"Node Type":"Function Scan","Function Name":"walk_arrays","Actual Loops":2,"Actual Rows":4};
 const window={"Node Type":"WindowAgg","Actual Loops":1,"Actual Rows":24};
 const producer={"Node Type":"Aggregate","Subplan Name":"CTE walk_arrays","Actual Loops":1,"Actual Rows":2,Plans:[window]};
 const plan=(parts:unknown[])=>({"Node Type":"Result",Plans:parts});
 expect(arrayWalkPlanGate(plan([producer,scan]),2).passed).toBe(true);
 expect(arrayWalkPlanGate(plan([producer,scan]),1).passed).toBe(false);
 expect(arrayWalkPlanGate(plan([producer,{"Node Type":"Materialize","Actual Loops":40,Plans:[scan]}]),2).passed).toBe(false);
 expect(arrayWalkPlanGate(plan([{...producer,"Actual Loops":2},scan]),2).passed).toBe(false);
 expect(arrayWalkPlanGate(plan([{...producer,Plans:[{...window,"Actual Loops":2}]},scan]),2).passed).toBe(false);
 expect(arrayWalkPlanGate(plan([{...producer,Plans:[{"Node Type":"Materialize","Actual Loops":20,Plans:[window]}]},scan]),2).passed).toBe(false);
 expect(arrayWalkPlanGate({"Node Type":"Recursive Union",Plans:[producer,scan]},2).passed).toBe(false);
 expect(arrayWalkPlanGate(scan,2).passed).toBe(false);
});

it("fixed function SQL hash is pinned",()=>{expect(createHash("sha256").update(ARRAY_WALK_FUNCTION).digest("hex")).toBe(ARRAY_WALK_FUNCTION_SHA256);});
