// @vitest-environment node
import { expect, it } from "vitest";
import { createGoldenFixture } from "../analytics/golden-fixture";
import { SAVED_VIEW_CONTRACT_VERSION } from "./contract";
import { savedViewApplicationReceiptSchema } from "./application-contract";
import { analyticsStoredTurnSchema } from "@/lib/agent-engine/agent/analytics-contract";
import { SAVED_VIEW_M3_VERSION as V, SAVED_VIEW_M3_TOOL_EFFECTS, savedViewM3SelectionSchema, savedViewM3ToolCallSchema } from "./m3-selection-contract";
import { matchesSavedViewM3Attempt, savedViewM3ClaimFingerprint, savedViewM3ClaimMaterialSchema } from "./m3-attempt-contract";
import { savedViewM3NoChangeArtifactSchema, savedViewM3ArtifactEnvelopeSchema, savedViewM3ChangedArtifactSchema, savedViewM3ChangedFields, savedViewM3HistoryPageSchema, savedViewM3HistoryRequestSchema, savedViewM3PendingHistorySchema, savedViewM3ProposalArtifactSchema, savedViewM3PublicReceiptSchema } from "./m3-artifact-contract";
const id = (n: number) => `30000000-0000-4000-8000-${n.toString().padStart(12,"0")}`;
function fixture() {
 const definition={contract_version:SAVED_VIEW_CONTRACT_VERSION,kind:"saved_view" as const,name:"Anterior",query:createGoldenFixture().result.run.query};
 const selection={object_id:id(1),base_revision:2};
 const before={object_id:id(1),revision:2,definition};
 const after={object_id:id(1),revision:3,definition:{...definition,name:"Posterior"}};
 const receipt={operation_id:id(2),object_id:id(1),action:"update",base_revision:2,revision:3,restore_revision:null as number|null,committed_at:"2026-10-03T00:00:00.000001Z"};
 const changed={contract_version:V,kind:"changed",receipt,diff:{before,after,changed_fields:["name"]}};
 const claim={contract_version:V,protected_question:"Altere a visão selecionada",selection};
 return {definition,selection,before,after,receipt,changed,claim};
}
it("binds same question to the exact selected object and revision",()=>{
 const f=fixture(),binding=savedViewM3ClaimFingerprint(f.claim);
 expect(matchesSavedViewM3Attempt(binding,f.claim)).toBe(true);
 for(const selection of [null,{object_id:id(9),base_revision:2},{object_id:id(1),base_revision:3}]) expect(matchesSavedViewM3Attempt(binding,{...f.claim,selection})).toBe(false);
 expect(matchesSavedViewM3Attempt(binding,{...f.claim,protected_question:"Outra pergunta"})).toBe(false);
 expect(matchesSavedViewM3Attempt({...binding,selection:null},f.claim)).toBe(false);
 expect(Object.hasOwn(binding,"protected_question")).toBe(false);
});
it("canonicalizes selection keys and UUID casing before fingerprint",()=>{
 const f=fixture();
 const value={selection:{base_revision:2,object_id:f.selection.object_id.toUpperCase()},protected_question:f.claim.protected_question,contract_version:V};
 expect(savedViewM3ClaimFingerprint(value)).toEqual(savedViewM3ClaimFingerprint(f.claim));
});
it("requires explicit version and explicit nullable selection",()=>{
 const f=fixture();
 expect(savedViewM3ClaimMaterialSchema.safeParse({...f.claim,contract_version:undefined}).success).toBe(false);
 expect(savedViewM3ClaimMaterialSchema.safeParse({...f.claim,selection:undefined}).success).toBe(false);
 expect(savedViewM3ClaimMaterialSchema.safeParse({...f.claim,selection:null}).success).toBe(true);
 expect(savedViewM3SelectionSchema.safeParse({...f.selection,grant:true}).success).toBe(false);
});
it.each(["object_id","base_revision","grant","issuer","manifest","continuation","operation_id","proposal_id"])("model cannot inject %s into either tool",field=>{
 const f=fixture();
 for(const tool of ["saved_view_proposal","saved_view_change"]){
  const input={operation:"update",definition:f.definition};
  expect(savedViewM3ToolCallSchema.safeParse({contract_version:V,tool,input}).success).toBe(true);
  expect(savedViewM3ToolCallSchema.safeParse({contract_version:V,tool,input:{...input,[field]:id(3)}}).success).toBe(false);
 }
});
it("keeps tool names/effects distinct and refuses apply of old proposal",()=>{
 expect(SAVED_VIEW_M3_TOOL_EFFECTS.saved_view_proposal).toBe("read_only");
 expect(SAVED_VIEW_M3_TOOL_EFFECTS.saved_view_change).toBe("mutates_selected_view_in_same_fresh_call");
 expect(savedViewM3ToolCallSchema.safeParse({contract_version:V,tool:"saved_view_apply",input:{proposal_id:id(1)}}).success).toBe(false);
 expect(savedViewM3ToolCallSchema.safeParse({contract_version:V,tool:"saved_view_change",input:{operation:"revert",restore_revision:1}}).success).toBe(true);
});
it("computes deterministic diff without arbitrary patch/code",()=>{
 const f=fixture();
 expect(savedViewM3ChangedFields(f.definition,f.after.definition)).toEqual(["name"]);
 expect(savedViewM3ChangedFields(f.definition,{...f.definition,query:{...f.definition.query,filters:[]}})).toEqual([]);
 expect(savedViewM3ChangedArtifactSchema.safeParse(f.changed).success).toBe(true);
 expect(savedViewM3ChangedArtifactSchema.safeParse({...f.changed,diff:{...f.changed.diff,changed_fields:["query"]}}).success).toBe(false);
 expect(savedViewM3ChangedArtifactSchema.safeParse({...f.changed,diff:{...f.changed.diff,patch:"arbitrary code"}}).success).toBe(false);
});
it("proposal is transient/not_applied and cannot carry receipt or assigned revision",()=>{
 const f=fixture(),proposal={contract_version:V,kind:"proposal",persistence:"transient",application:"not_applied",selection:f.selection,before:f.before,proposed_definition:f.after.definition,changed_fields:["name"]};
 expect(savedViewM3ProposalArtifactSchema.safeParse(proposal).success).toBe(true);
 expect(savedViewM3ProposalArtifactSchema.safeParse({...proposal,receipt:f.receipt}).success).toBe(false);
 expect(savedViewM3ProposalArtifactSchema.safeParse({...proposal,persistence:"durable"}).success).toBe(false);
 expect(savedViewM3ProposalArtifactSchema.safeParse({...proposal,selection:{...f.selection,base_revision:3}}).success).toBe(false);
});
it.each(["issued_session_id","session_id","grant_id","manifest_id","manifest_digest","continuation","token"])("browser receipt rejects %s",field=>{
 expect(savedViewM3PublicReceiptSchema.safeParse({...fixture().receipt,[field]:id(4)}).success).toBe(false);
});
it("receipt and diff must identify the same object and exact revisions",()=>{
 const f=fixture();
 for(const changed of [{object_id:id(9)},{base_revision:1},{revision:4}]) expect(savedViewM3ChangedArtifactSchema.safeParse({...f.changed,receipt:{...f.receipt,...changed}}).success).toBe(false);
 expect(savedViewM3ChangedArtifactSchema.safeParse({...f.changed,diff:{...f.changed.diff,after:{...f.after,object_id:id(9)}}}).success).toBe(false);
});
it("revert creates base+1 instead of restoring its revision number",()=>{
 const f=fixture(),receipt={...f.receipt,action:"revert",restore_revision:1};
 expect(savedViewM3ChangedArtifactSchema.safeParse({...f.changed,receipt}).success).toBe(true);
 expect(savedViewM3PublicReceiptSchema.safeParse({...receipt,revision:1}).success).toBe(false);
 expect(savedViewM3PublicReceiptSchema.safeParse({...receipt,restore_revision:2}).success).toBe(false);
 expect(savedViewM3PublicReceiptSchema.safeParse({...receipt,restore_revision:null}).success).toBe(false);
});
it("safe artifacts are separate from turnsV1 and private A receipts",()=>{
 const f=fixture();
 expect(savedViewM3ArtifactEnvelopeSchema.safeParse({contract_version:V,artifacts:[f.changed]}).success).toBe(true);
 expect(analyticsStoredTurnSchema.safeParse(f.changed).success).toBe(false);
 expect(savedViewApplicationReceiptSchema.safeParse(f.receipt).success).toBe(false);
});
it("committed history reads exact old revisions without TTL/grant fields",()=>{
 const f=fixture(),page={contract_version:V,view:"committed",object_id:id(1),items:[f.changed],next_after_revision:3};
 expect(savedViewM3HistoryPageSchema.safeParse(page).success).toBe(true);
 expect(savedViewM3HistoryPageSchema.safeParse({...page,next_after_revision:4}).success).toBe(false);
 expect(savedViewM3HistoryPageSchema.safeParse({...page,items:[f.changed,f.changed]}).success).toBe(false);
 expect(savedViewM3HistoryPageSchema.safeParse({...page,object_id:id(9)}).success).toBe(false);
 expect(savedViewM3HistoryPageSchema.safeParse({...page,ttl_live:true}).success).toBe(false);
});
it("pending is lookup-only and cannot carry apply authority or a receipt",()=>{
 const f=fixture(),pending={contract_version:V,state:"pending",recovery:"lookup_only",application:"unavailable",operation_id:id(2),selection:f.selection};
 expect(savedViewM3PendingHistorySchema.safeParse(pending).success).toBe(true);
 expect(savedViewM3PendingHistorySchema.safeParse({...pending,application:"available"}).success).toBe(false);
 expect(savedViewM3PendingHistorySchema.safeParse({...pending,receipt:f.receipt}).success).toBe(false);
 expect(savedViewM3HistoryPageSchema.safeParse({contract_version:V,view:"pending",object_id:id(1),items:[pending],next_after_operation:id(2)}).success).toBe(true);
});
it("uses existing page limit and rejects unknown history fields",()=>{
 const request={contract_version:V,view:"committed",object_id:id(1),limit:50,after_revision:null};
 expect(savedViewM3HistoryRequestSchema.safeParse(request).success).toBe(true);
 expect(savedViewM3HistoryRequestSchema.safeParse({...request,limit:51}).success).toBe(false);
 expect(savedViewM3HistoryRequestSchema.safeParse({...request,owner_user_id:id(3)}).success).toBe(false);
});
it("bounds artifact bytes with the existing context budget",()=>{
 const f=fixture();
 const predicate={field:"campaign.reference",operator:"eq",value:"a".repeat(64),key_version:"v".repeat(80),provenance:"client_declared"};
 const definition={...f.definition,query:{...f.definition.query,filters:Array.from({length:12},()=>({scope:"entry",correlation:"same_arrival_snapshot",predicates:Array.from({length:8},()=>predicate)}))}};
 const changed={...f.changed,diff:{before:{...f.before,definition},after:{...f.after,definition:{...definition,name:"Posterior"}},changed_fields:["name"]}};
 expect(savedViewM3ChangedArtifactSchema.safeParse(changed).success).toBe(true);
 const envelope={contract_version:V,artifacts:Array.from({length:24},()=>changed)};
 expect(new TextEncoder().encode(JSON.stringify(envelope)).byteLength>250000).toBe(true);
 expect(savedViewM3ArtifactEnvelopeSchema.safeParse(envelope).success).toBe(false);
});
it("refuses arbitrary code in a change query",()=>{
 const f=fixture();
 expect(savedViewM3ToolCallSchema.safeParse({contract_version:V,tool:"saved_view_change",input:{operation:"update",definition:{...f.definition,query:{...f.definition.query,sql:"select 1"}}}}).success).toBe(false);
});

it("represents no_change without receipt, revision increment or quota use",()=>{
 const f=fixture(),artifact={contract_version:V,kind:"no_change",selection:f.selection,current:f.before,grant:"not_evaluated",quota:"not_consumed"};
 expect(savedViewM3NoChangeArtifactSchema.safeParse(artifact).success).toBe(true);
 expect(savedViewM3ArtifactEnvelopeSchema.safeParse({contract_version:V,artifacts:[artifact]}).success).toBe(true);
 for(const extra of [{receipt:f.receipt},{revision:3},{quota:"consumed"},{grant:"authorized"},{current:f.after}])
  expect(savedViewM3NoChangeArtifactSchema.safeParse({...artifact,...extra}).success).toBe(false);
});
it("empty proposal remains valid but cannot become a changed receipt",()=>{
 const f=fixture();
 const proposal={contract_version:V,kind:"proposal",persistence:"transient",application:"not_applied",selection:f.selection,before:f.before,proposed_definition:f.definition,changed_fields:[]};
 expect(savedViewM3ProposalArtifactSchema.safeParse(proposal).success).toBe(true);
 const changed={...f.changed,diff:{before:f.before,after:{...f.after,definition:f.definition},changed_fields:[]}};
 expect(savedViewM3ChangedArtifactSchema.safeParse(changed).success).toBe(false);
 expect(savedViewM3HistoryPageSchema.safeParse({contract_version:V,view:"committed",object_id:id(1),items:[changed],next_after_revision:null}).success).toBe(false);
});
