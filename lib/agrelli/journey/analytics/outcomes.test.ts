import { expect, it, vi } from "vitest";
import { readJourneyOutcomes, OUTCOME_RULE_VERSION } from "./outcomes";
import { createGoldenFixture } from "./golden-fixture";
import { JOURNEY_OUTCOMES_SQL } from "./outcomes-query";
import type { JourneyEpisodeFunnel } from "./episodes";
const g=createGoldenFixture(), query=g.result.run.query;
const config:JourneyEpisodeFunnel={organization_id:g.result.run.organization_id,connection_id:query.connection_id,
 funnel_version_id:query.funnel_version_id,configuration_version:"fixture.v1",analytic_origin:query.cohort.from,
 policy:query.policy,entry_pages:query.entry_pages,target_pages:query.target_pages,known_history_gaps:[]};
const empty={integrity_ok:true,source_digest:"a".repeat(64),outcomes:[],adjacency:[],
 elapsed:{clock_compatible_n:0,p50_ms:null,p90_ms:null},excluded_tied_windows:0};
const client=(value:unknown=empty)=>({query:vi.fn(async(_sql:string,_args:unknown[])=>({rows:[{result:value}]}))});
const deps={resolveFunnel:async()=>config};
const coverage={organization_id:config.organization_id,connection_id:config.connection_id,
 funnel_version_id:config.funnel_version_id,configuration_version:config.configuration_version,rule_version:OUTCOME_RULE_VERSION,
 target_page:query.target_pages[0],clock_domain:"fixture",from:query.cohort.from,through:query.cohort.to,
 known_at:query.as_of,evidence_ref:config.organization_id,evidence_digest:"b".repeat(64)};
it("fixed single statement, unknown coverage default and no client authority",async()=>{
 const c=client();const r=await readJourneyOutcomes(c,config.organization_id,query,deps);
 expect(c.query).toHaveBeenCalledTimes(1);expect(c.query.mock.calls[0]?.[0]).toBe(JOURNEY_OUTCOMES_SQL);
 expect(c.query.mock.calls[0]?.[1][11]).toBe("[]");expect(r.provenance.observations).toBe("unknown");
 await expect(readJourneyOutcomes(c,config.organization_id,{...query,coverage:true} as typeof query,deps)).rejects.toThrow("journey_outcomes_unavailable");
});
it("rejects uncompiled filters and mismatched server scope before SQL",async()=>{
 for(const q of [{...query,filters:[{scope:"target",correlation:"same_arrival_snapshot",predicates:[{field:"signal.vpn",operator:"eq",value:false}]}]},
 {...query,connection_id:config.organization_id}]){
 const c=client();await expect(readJourneyOutcomes(c,config.organization_id,q as typeof query,deps)).rejects.toThrow();expect(c.query).not.toHaveBeenCalled();}
});
it("coverage is server evidence, scoped and versioned, never a sufficient flag",async()=>{
 for(const c of [{...coverage,organization_id:config.connection_id},{...coverage,rule_version:"wrong"},
 {...coverage,target_page:query.entry_pages[0]},{...coverage,sufficient:true},{...coverage,through:coverage.from}]){
 const db=client();await expect(readJourneyOutcomes(db,config.organization_id,query,{...deps,loadVerifiedCoverage:async()=>[c]})).rejects.toThrow();expect(db.query).not.toHaveBeenCalled();}
});
it("coverage digest ignores record order and equivalent timestamp precision",async()=>{
 const a={...coverage},b={...coverage,evidence_ref:config.connection_id};
 const one=await readJourneyOutcomes(client(),config.organization_id,query,{...deps,loadVerifiedCoverage:async()=>[a,b]});
 const six=(s:string)=>s.replace(/\.000Z$/,'.000000Z');
 const two=await readJourneyOutcomes(client(),config.organization_id,query,{...deps,loadVerifiedCoverage:async()=>[b,a].map(c=>({...c,from:six(c.from),through:six(c.through),known_at:six(c.known_at)}))});
 expect(two.provenance.coverage_digest).toBe(one.provenance.coverage_digest);
});
it("fails closed on integrity or unsafe result and hides storage details",async()=>{
 for(const v of [{...empty,integrity_ok:false},{...empty,raw:"private"},{...empty,elapsed:{clock_compatible_n:1,p50_ms:1,p90_ms:1}}])
 await expect(readJourneyOutcomes(client(v),config.organization_id,query,deps)).rejects.toThrow(/^journey_outcomes_unavailable$/);
 await expect(readJourneyOutcomes({query:async()=>{throw new Error("private")}},config.organization_id,query,deps)).rejects.toThrow(/^journey_outcomes_unavailable$/);
});
