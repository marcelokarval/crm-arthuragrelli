import { createHash } from "node:crypto";
import { z } from "zod";
import { ANALYTICS_TURN_LIMITS } from "@/lib/agent-engine/agent/analytics-contract";
import { analyticsTransaction, AnalyticsTransactionError, type AnalyticsFinalStatement, type AnalyticsTransactionConnection } from "../analytics/transaction";
import type { JourneyStorageClient } from "../analytics/fact-set-store";
import { awaitAnalyticsOperation } from "../analytics/operation-wait";
import { parseUtcMicroseconds } from "../analytics/time";
import { ANALYTICS_CONTRACT_VERSION, analyticsEvidenceRequestSchema, analyticsQuerySchema } from "../analytics/contract";
import type { SavedViewInvocation, SavedViewRequestIdentity } from "./authority";
import { savedViewSchema } from "./contract";
import { savedViewApplicationLookupSchema, savedViewApplicationReadbackSchema } from "./application-contract";
import { savedViewM3ClaimFingerprint } from "./m3-attempt-contract";
import { SAVED_VIEW_M3_VERSION, savedViewM3ToolCallSchema } from "./m3-selection-contract";
import { savedViewM3ChangedFields, savedViewM3ChangedArtifactSchema, savedViewM3NoChangeArtifactSchema, savedViewM3ProposalArtifactSchema, savedViewM3HistoryRequestSchema, savedViewM3HistoryPageSchema, savedViewM3UnavailableArtifactSchema } from "./m3-artifact-contract";
import { savedViewM3PostgresClaimSchema, assertPostgresJson } from "./m3-postgres-ingress";
import { savedViewM3AttemptReceiptSchema, savedViewM3CallReceiptSchema, savedViewM3RecoverySchema, savedViewM3RecoveryRequestSchema, savedViewM3ManifestSchema, type SavedViewM3Manifest, type SavedViewM3AttemptHandle, type SavedViewM3CallHandle } from "./m3-store-contract";
import { proposeSavedView, type SavedViewProposalDependencies } from "./proposal-service";
import { resolveSavedViewApplicationManifest, validateJourneyAssistantCompatibility } from "./registry";
import { createSavedViewStore } from "./store";

const id=z.uuid().toLowerCase();
/** A M3 attempt records every model tool in ordinal order, including analytical
 * reads between saved-view calls. Only saved-view calls receive a capability. */
const registeredToolCallSchema=z.discriminatedUnion("tool",[
 z.strictObject({contract_version:z.literal(SAVED_VIEW_M3_VERSION),tool:z.literal("analytics_execute"),input:z.strictObject({query:analyticsQuerySchema})}),
 z.strictObject({contract_version:z.literal(SAVED_VIEW_M3_VERSION),tool:z.literal("analytics_read_run"),input:z.strictObject({run_id:id})}),
 z.strictObject({contract_version:z.literal(SAVED_VIEW_M3_VERSION),tool:z.literal("analytics_evidence"),input:analyticsEvidenceRequestSchema}),
 savedViewM3ToolCallSchema.options[0],savedViewM3ToolCallSchema.options[1],
]);
const identitySchema=z.strictObject({organization_id:id,actor_id:id,session_id:id});
const same=(a:unknown,b:unknown):boolean=>JSON.stringify(a,stableKeys)===JSON.stringify(b,stableKeys);
function stableKeys(_key:string,value:unknown):unknown {
  return value && typeof value==="object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))) : value;
}
function fail(code:string):never {throw new Error(code);}
const codes=new Set(["forbidden","not_found","invalid_query","unavailable","operation_conflict","version_conflict","limit_exceeded","grant_ambiguous","run_expired","selection_required","preview_mismatch","preview_expired","invalid_candidate","restore_mismatch","invalid_configuration","incompatible_versions"]);
const SQL={
 claim:"select * from agrelli_journey.analytics_claim_turn_attempt_v2($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::text,$7::jsonb)",
 call:"select * from agrelli_journey.analytics_issue_tool_call_v2($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::uuid,$7::text,$8::integer,$9::text,$10::jsonb)",
 attemptGate:"select agrelli_journey.check_turn_attempt_live_v1($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid) result",
 callGate:"select agrelli_journey.check_tool_call_live_v1($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::uuid,$7::uuid) result",
 recover:"select agrelli_journey.analytics_recover_turn_attempt_v2($1::uuid,$2::uuid,$3::uuid,$4::uuid) result",
 recoverGate:"select agrelli_journey.analytics_recover_turn_attempt_final_v2($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::jsonb) result",
 lookup:"select agrelli_journey.saved_view_ai_lookup_by_call_v1($1::uuid,$2::uuid,$3::uuid) result",
 lookupGate:"select agrelli_journey.saved_view_ai_lookup_final_v1($1::uuid,$2::uuid,$3::uuid,$4::jsonb) result",
 version:"select agrelli_journey.saved_view_version_read_v1($1::uuid,$2::uuid,$3::uuid,$4::bigint) result",
 versionGate:"select agrelli_journey.saved_view_version_final_v1($1::uuid,$2::uuid,$3::uuid,$4::bigint,$5::jsonb) result",
 change:"select agrelli_journey.saved_view_change_v2($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::text,$6::uuid,$7::text,$8::uuid) result",
 changeGate:"select agrelli_journey.saved_view_change_final_v2($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::text,$6::uuid,$7::text,$8::uuid,$9::jsonb) result",
 history:"select agrelli_journey.saved_view_committed_history_v2($1::uuid,$2::uuid,$3::uuid,$4::integer,$5::bigint) result",
 historyGate:"select agrelli_journey.saved_view_committed_history_final_v2($1::uuid,$2::uuid,$3::uuid,$4::integer,$5::bigint,$6::jsonb) result",
} as const;
export interface SavedViewM3StoreDependencies {
 authority:{freshHuman():Promise<SavedViewRequestIdentity>;revalidate(invocation:unknown):Promise<SavedViewInvocation>};
 connect():Promise<AnalyticsTransactionConnection>;
 signal:AbortSignal;
 proposal:Pick<SavedViewProposalDependencies,"analytics"|"readConfiguration"|"now">;
}
/** Seam exclusivo de composition-root/testes. A fonte autentica origem fora de
 * JSON. WeakMap local comprova emissão nesta instância, não autentica issuer. */
export interface SavedViewM3TrustedManifestSource {resolve(invocation:SavedViewInvocation):Promise<unknown|null>}
interface AttemptState {
 invocation:SavedViewInvocation; snapshot:SavedViewInvocation; receipt:z.infer<typeof savedViewM3AttemptReceiptSchema>;
 secret:string; nextSlot:number; busy:boolean; closed:boolean;
}
interface CallState {attempt:AttemptState;receipt:z.infer<typeof savedViewM3CallReceiptSchema>;secret:string;tool:z.infer<typeof savedViewM3ToolCallSchema>}
/** Entrada canônica: não aceita fonte/manifesto/flag vindos de um request. */
export function createRequestSavedViewM3Store(deps:SavedViewM3StoreDependencies) {
 return createSavedViewM3Store(deps,{resolve:async()=>resolveSavedViewApplicationManifest()});
}
export function createSavedViewM3Store(deps:SavedViewM3StoreDependencies,manifestSource:SavedViewM3TrustedManifestSource) {
 const attempts=new WeakMap<object,AttemptState>(),calls=new WeakMap<object,CallState>();
 const manifests=new WeakMap<object,SavedViewM3Manifest>();
 let origin:SavedViewRequestIdentity|undefined;
 const wait=<T>(action:()=>Promise<T>)=>awaitAnalyticsOperation(deps.signal,action);
 async function guard(invocation?:SavedViewInvocation,snapshot?:SavedViewInvocation) {
  const human=identitySchema.parse(await wait(()=>deps.authority.freshHuman()));
  if(origin && !same(origin,human)) fail("forbidden");
  origin??=Object.freeze(structuredClone(human));
  if(invocation) {
   const current=await wait(()=>deps.authority.revalidate(invocation));
   if(!same(identitySchema.parse({organization_id:current.organization_id,actor_id:current.actor_id,session_id:current.session_id}),human) || (snapshot && !same(current,snapshot))) fail("forbidden");
   return Object.freeze(structuredClone(current));
  }
 }
 async function sanitized<T>(action:()=>Promise<T>):Promise<T> {
  try{return await action();}catch(error){
   if(error instanceof AnalyticsTransactionError) throw error;
   throw new Error(error instanceof Error && codes.has(error.message)?error.message:"unavailable");
  }
 }
 const bounded=(raw:unknown)=>{
  if(raw===undefined) fail("unavailable");
  if(Buffer.byteLength(JSON.stringify(raw),"utf8")>ANALYTICS_TURN_LIMITS.contextBytes) fail("limit_exceeded");
  return raw;
 };
 async function result(c:JourneyStorageClient,sql:string,values:unknown[]) {return bounded((await c.query(sql,values)).rows[0]?.result);}
 const final=(out:AnalyticsFinalStatement[],sql:string,values:unknown[])=>out.push({sql,values,accept:r=>r.rows[0]?.result===true});
 async function tx<T>(action:(c:JourneyStorageClient,who:SavedViewRequestIdentity,finals:AnalyticsFinalStatement[])=>Promise<T>,a?:AttemptState,before?:()=>Promise<void>):Promise<T> {
  const finals:AnalyticsFinalStatement[]=[];
  return sanitized(()=>analyticsTransaction({connect:deps.connect,signal:deps.signal,authorize:async()=>{await guard(a?.invocation,a?.snapshot);},
   beforeCommit:async()=>{await guard(a?.invocation,a?.snapshot);if(before)await before();},finalStatements:finals},c=>action(c,origin!,finals)));
 }
 const human=createSavedViewStore({freshHuman:async()=>{await guard();return origin!;},connect:deps.connect,signal:deps.signal});
 async function readVersion(objectId:string,revision:number) {
  const object=id.parse(objectId),rev=z.number().int().positive().max(Number.MAX_SAFE_INTEGER).parse(revision);
  return tx(async(c,who,finals)=>{
   const args=[who.organization_id,who.actor_id,object,rev];const value=savedViewSchema.parse(await result(c,SQL.version,args));
   if(value.id!==object || value.revision!==rev || value.organization_id!==who.organization_id || value.owner_user_id!==who.actor_id) fail("unavailable");
   final(finals,SQL.versionGate,[...args,JSON.stringify(value)]);return value;
  });
 }
 async function claimAttempt(invocation:SavedViewInvocation,raw:unknown) {
  return sanitized(async()=>{
   assertPostgresJson(raw);const material=savedViewM3PostgresClaimSchema.parse(raw);assertPostgresJson(material);
   const snapshot=(await guard(invocation))!;
   const temporary={invocation,snapshot} as AttemptState;
   const issued=await tx(async(c,who,finals)=>{
    const row=(await c.query(SQL.claim,[who.organization_id,who.actor_id,who.session_id,snapshot.context_run_id,snapshot.turn_id,material.protected_question,JSON.stringify(material.selection)])).rows[0];
    if(!row) fail("unavailable");
    const receipt=savedViewM3AttemptReceiptSchema.parse(bounded(row.receipt));
    if(receipt.binding.organization_id!==who.organization_id || receipt.binding.owner_user_id!==who.actor_id || receipt.binding.context_run_id!==snapshot.context_run_id || receipt.binding.turn_id!==snapshot.turn_id ||
     !same(receipt.m3_binding,savedViewM3ClaimFingerprint(material)) || receipt.question_digest!==createHash("sha256").update(material.protected_question).digest("hex") ||
     (receipt.outcome==="fresh" && receipt.binding.issued_session_id!==who.session_id) || parseUtcMicroseconds(receipt.expires_at)>parseUtcMicroseconds(snapshot.expires_at)) fail("unavailable");
    if(receipt.outcome==="fresh" ? typeof row.continuation!=="string" || !/^[a-f0-9]{64}$/.test(row.continuation) : row.continuation!==null) fail("unavailable");
    final(finals,SQL.attemptGate,[who.organization_id,who.actor_id,snapshot.context_run_id,snapshot.turn_id,receipt.binding.attempt_id]);
    return {receipt,secret:row.continuation as string|null};
   },temporary);
   if(issued.receipt.outcome==="replay") return {receipt:issued.receipt} as const;
   const handle=Object.freeze({}) as SavedViewM3AttemptHandle;
   attempts.set(handle,{invocation,snapshot,receipt:issued.receipt,secret:issued.secret!,nextSlot:0,busy:false,closed:false});
   return {receipt:issued.receipt,handle} as const;
  });
 }
 async function issueCall(handle:SavedViewM3AttemptHandle,slot:number,raw:unknown) {
  return sanitized(async()=>{
   const a=attempts.get(handle);if(!a || a.closed || a.busy) fail("forbidden");
   assertPostgresJson(raw);const tool=registeredToolCallSchema.parse(raw);assertPostgresJson(tool);
   if(!Number.isInteger(slot) || slot!==a.nextSlot || slot>=ANALYTICS_TURN_LIMITS.tools) fail("operation_conflict");
   if(!a.receipt.m3_binding.selection) fail("selection_required");
   a.busy=true;a.nextSlot++; // reserva o slot antes de qualquer espera
   try {
    const issued=await tx(async(c,who,finals)=>{
     const row=(await c.query(SQL.call,[who.organization_id,who.actor_id,who.session_id,a.snapshot.context_run_id,a.snapshot.turn_id,a.receipt.binding.attempt_id,a.secret,slot,tool.tool,JSON.stringify(tool.input)])).rows[0];
     if(!row) fail("unavailable");
     const receipt=savedViewM3CallReceiptSchema.parse(bounded(row.receipt));const b=receipt.binding;
     if(b.organization_id!==who.organization_id || b.owner_user_id!==who.actor_id || b.issued_session_id!==who.session_id || b.context_run_id!==a.snapshot.context_run_id || b.turn_id!==a.snapshot.turn_id || b.tool_slot!==slot) fail("unavailable");
     if(receipt.outcome==="fresh" ? typeof row.call_continuation!=="string" || !/^[a-f0-9]{64}$/.test(row.call_continuation) : row.call_continuation!==null) fail("unavailable");
     final(finals,SQL.callGate,[who.organization_id,who.actor_id,who.session_id,b.context_run_id,b.turn_id,a.receipt.binding.attempt_id,b.server_call_id]);
     return {receipt,secret:row.call_continuation as string|null};
    },a);
    if(issued.receipt.outcome==="replay") {a.closed=true;return {receipt:issued.receipt} as const;}
    if(tool.tool==="analytics_execute"||tool.tool==="analytics_read_run"||tool.tool==="analytics_evidence") return {receipt:issued.receipt} as const;
    const callHandle=Object.freeze({}) as SavedViewM3CallHandle;
    calls.set(callHandle,{attempt:a,receipt:issued.receipt,secret:issued.secret!,tool:structuredClone(tool)});
    return {receipt:issued.receipt,handle:callHandle} as const;
   }catch(e){a.closed=true;throw e;}finally{a.busy=false;}
  });
 }
 function consume(handle:SavedViewM3CallHandle,tool:"saved_view_proposal"|"saved_view_change") {
  const state=calls.get(handle);calls.delete(handle); // antes do primeiro await
  if(!state || state.tool.tool!==tool || state.attempt.closed) fail("forbidden");
  return state;
 }
 const proposalDeps:SavedViewProposalDependencies={...deps.proposal,authority:deps.authority,signal:deps.signal,
  readView:async(_inv,obj)=>human.readView(obj),readVersion:async(_inv,obj,rev)=>readVersion(obj,rev)};
 async function ownedCurrent(s:CallState) {
  await guard(s.attempt.invocation,s.attempt.snapshot);
  const selection=s.attempt.receipt.m3_binding.selection!;
  const view=await human.readView(selection.object_id);
  await guard(s.attempt.invocation,s.attempt.snapshot);
  if(view.revision!==selection.base_revision) fail("version_conflict");
  return view;
 }
 async function proposed(s:CallState) {
  const selection=s.attempt.receipt.m3_binding.selection!;
  const reply=await proposeSavedView({...s.tool.input,...selection},s.attempt.invocation,proposalDeps);
  if(!reply.ok) fail(reply.code);
  return reply.value;
 }
 async function propose(handle:SavedViewM3CallHandle) {
  const s=consume(handle,"saved_view_proposal");
  return sanitized(async()=>{
   const before=await ownedCurrent(s),value=await proposed(s);
   return savedViewM3ProposalArtifactSchema.parse({contract_version:SAVED_VIEW_M3_VERSION,kind:"proposal",persistence:"transient",application:"not_applied",selection:s.attempt.receipt.m3_binding.selection,
    before:{object_id:before.id,revision:before.revision,definition:before.definition},proposed_definition:value.candidate.definition,changed_fields:savedViewM3ChangedFields(before.definition,value.candidate.definition)});
  });
 }
 async function manifest(s:CallState) {
  await guard(s.attempt.invocation,s.attempt.snapshot);
  const raw=await wait(()=>manifestSource.resolve(s.attempt.invocation));
  await guard(s.attempt.invocation,s.attempt.snapshot);
  if(raw===null)return null;
  const value=savedViewM3ManifestSchema.parse(raw),d=value.descriptor;
  if(d.organization_id!==s.attempt.snapshot.organization_id || !d.operations.includes(s.tool.input.operation) || !validateJourneyAssistantCompatibility({executor:d.executor,executor_version:d.executor_version,saved_view_contract:d.contract_version,analytics_contract:ANALYTICS_CONTRACT_VERSION,versions:d.versions}).ok) fail("unavailable");
  const capability=Object.freeze({});manifests.set(capability,structuredClone(value));return capability;
 }
 async function change(handle:SavedViewM3CallHandle) {
  const s=consume(handle,"saved_view_change");
  return sanitized(async()=>{
   const before=await ownedCurrent(s),selection=s.attempt.receipt.m3_binding.selection!;
   const definition=s.tool.input.operation==="update" ? s.tool.input.definition : (await readVersion(selection.object_id,s.tool.input.restore_revision)).definition;
   await guard(s.attempt.invocation,s.attempt.snapshot);
   const noChange=savedViewM3ChangedFields(before.definition,definition).length===0;
   const cap=noChange?null:await manifest(s);
   if(!noChange && !cap) return savedViewM3UnavailableArtifactSchema.parse({contract_version:SAVED_VIEW_M3_VERSION,kind:"unavailable",selection,code:"unavailable"});
   const expectedManifest=cap?manifests.get(cap)!:null;
   const preview=noChange?null:await proposed(s);
   if(preview && (!same(preview.candidate.definition,definition) || preview.candidate.preview.configuration_version!==expectedManifest!.descriptor.configuration_version)) fail("unavailable");
   return tx(async(c,who,finals)=>{
    const args=[who.organization_id,who.actor_id,who.session_id,s.attempt.receipt.binding.attempt_id,s.attempt.secret,s.receipt.binding.server_call_id,s.secret,preview?.candidate.preview.run_id??null];
    const raw=await result(c,SQL.change,args);
    const artifact=noChange?savedViewM3NoChangeArtifactSchema.parse(raw):savedViewM3ChangedArtifactSchema.parse(raw);
    if(artifact.kind==="no_change") {
     if(!same(artifact.selection,selection)||!same(artifact.current.definition,definition))fail("unavailable");
    }else{
     const lookup=savedViewApplicationLookupSchema.parse(await result(c,SQL.lookup,[who.organization_id,who.actor_id,s.receipt.binding.server_call_id]));
     if(lookup.state!=="committed")fail("unavailable");
     const back=savedViewApplicationReadbackSchema.parse(lookup.readback),op=back.operation;
     if(!same(op.binding,s.receipt.binding)||!same(op.content,preview!.candidate)||op.selection.manifest_id!==expectedManifest!.descriptor.id||op.selection.manifest_digest!==expectedManifest!.digest||
      !same(artifact.diff.before,{object_id:before.id,revision:before.revision,definition:before.definition})||!same(artifact.diff.after,{object_id:back.version.id,revision:back.version.revision,definition:back.version.definition})||
      artifact.receipt.operation_id!==op.operation_id||artifact.receipt.action!==op.content.operation||artifact.receipt.committed_at!==op.receipt!.committed_at)fail("unavailable");
    }
    final(finals,SQL.changeGate,[...args,JSON.stringify(artifact)]);return artifact;
   },s.attempt,expectedManifest?async()=>{const currentCap=await manifest(s);if(!currentCap||!same(manifests.get(currentCap),expectedManifest))fail("unavailable");}:undefined);
  });
 }
 async function lookupCall(callId:string) {
  const call=id.parse(callId);
  return tx(async(c,who,finals)=>{
   const args=[who.organization_id,who.actor_id,call],value=savedViewApplicationLookupSchema.parse(await result(c,SQL.lookup,args));
   if(value.server_call_id!==call)fail("unavailable");
   const op=value.state==="committed"?value.readback.operation:value.state==="pending"?value.operation:null;
   if(op&&(op.binding.organization_id!==who.organization_id||op.binding.owner_user_id!==who.actor_id))fail("unavailable");
   final(finals,SQL.lookupGate,[...args,JSON.stringify(value)]);return value;
  });
 }
 async function recoverAttempt(raw:unknown) {
  const request=savedViewM3RecoveryRequestSchema.parse(raw);
  return tx(async(c,who,finals)=>{
   const args=[who.organization_id,who.actor_id,request.context_run_id,request.turn_id],value=savedViewM3RecoverySchema.parse(await result(c,SQL.recover,args));
   const scope=value.state==="not_found"?value:value.binding;
   if(scope.context_run_id!==request.context_run_id||scope.turn_id!==request.turn_id||(value.state==="recovery_only"&&(value.binding.organization_id!==who.organization_id||value.binding.owner_user_id!==who.actor_id)))fail("unavailable");
   final(finals,SQL.recoverGate,[...args,JSON.stringify(value)]);return value;
  });
 }
 async function listCommittedHistory(raw:unknown) {
  const request=savedViewM3HistoryRequestSchema.parse(raw);
  if(request.view!=="committed")fail("unavailable");
  return tx(async(c,who,finals)=>{
   const args=[who.organization_id,who.actor_id,request.object_id,request.limit,request.after_revision];
   const value=savedViewM3HistoryPageSchema.parse(await result(c,SQL.history,args));
   if(value.view!=="committed"||value.object_id!==request.object_id||(request.after_revision!==null&&value.items.some(v=>v.receipt.revision<=request.after_revision!)))fail("unavailable");
   final(finals,SQL.historyGate,[...args,JSON.stringify(value)]);return value;
  });
 }
 return Object.freeze({claimAttempt,issueCall,propose,change,lookupCall,recoverAttempt,readVersion,listCommittedHistory});
}
