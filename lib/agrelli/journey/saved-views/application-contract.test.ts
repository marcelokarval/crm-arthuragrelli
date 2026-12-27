// @vitest-environment node
import { expect, it } from "vitest";
import { createGoldenFixture } from "../analytics/golden-fixture";
import { SAVED_VIEW_CONTRACT_VERSION } from "./contract";
import { savedViewOperationSchema } from "./store-contract";
import { savedViewAttemptQuestionSchema, savedViewAttemptReceiptSchema, savedViewAttemptRecoverySchema, savedViewToolCallReceiptSchema, savedViewApplicationLookupRequestSchema, savedViewApplicationLookupSchema, savedViewApplicationOperationSchema, savedViewApplicationReadbackSchema, savedViewApplicationRetrySchema } from "./application-contract";
const id = (n: number) => `30000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
function fixture() {
  const run = createGoldenFixture().result.run;
  const definition = { contract_version: SAVED_VIEW_CONTRACT_VERSION, kind: "saved_view" as const, name: "Sintética", query: run.query };
  const operation = {
    channel: "saved_view_ai", operation_id: id(1),
    binding: { organization_id: run.organization_id, owner_user_id: id(2), issued_session_id: id(3), context_run_id: id(4), turn_id: id(5), server_call_id: id(6), tool_slot: 0, executor: "journey_assistant", executor_version: "journey.assistant.v1" },
    content: { operation: "update", object_id: id(7), base_revision: 2, definition,
      preview: { run_id: run.run_id, result_digest: run.result_digest, query_digest: "a".repeat(64), configuration_version: "fixture.v1", context_run_id: id(4), turn_id: id(5) } },
    selection: { grant_id: id(8), manifest_id: id(9), manifest_digest: "b".repeat(64) },
    issued_at: run.created_at, state: "committed",
    receipt: { operation_id: id(1), object_id: id(7), action: "update", base_revision: 2, revision: 3, grant_id: id(8), manifest_id: id(9), manifest_digest: "b".repeat(64), committed_at: run.created_at },
  };
  const version = { id: id(7), organization_id: run.organization_id, owner_user_id: id(2), revision: 3, definition };
  return { operation, version };
}
it("accepts immutable committed history without a live grant or preview", () => {
  expect(savedViewApplicationReadbackSchema.safeParse(fixture()).success).toBe(true);
});
it("keeps pending and committed receipts distinct", () => {
  const f = fixture();
  expect(savedViewApplicationOperationSchema.safeParse({ ...f.operation, state: "pending", receipt: null }).success).toBe(true);
  expect(savedViewApplicationOperationSchema.safeParse({ ...f.operation, state: "pending" }).success).toBe(false);
  expect(savedViewApplicationOperationSchema.safeParse({ ...f.operation, receipt: null }).success).toBe(false);
  expect(savedViewApplicationReadbackSchema.safeParse({ ...f, operation: { ...f.operation, state: "pending", receipt: null } }).success).toBe(false);
});
it.each(["operation_id", "object_id", "action", "base_revision", "revision", "grant_id", "manifest_id", "manifest_digest"])("rejects receipt mismatch %s", field => {
  const f = fixture();
  const original = f.operation.receipt[field as keyof typeof f.operation.receipt];
  const changed = typeof original === "number" ? original + 1 : field === "action" ? "revert" : field === "manifest_digest" ? "c".repeat(64) : id(20);
  expect(savedViewApplicationOperationSchema.safeParse({ ...f.operation, receipt: { ...f.operation.receipt, [field]: changed } }).success).toBe(false);
});
it.each(["id", "organization_id", "owner_user_id", "revision", "definition"])("rejects historical readback mismatch %s", field => {
  const f = fixture();
  const changed = field === "revision" ? 4 : field === "definition" ? { ...f.version.definition, name: "Alterada" } : id(20);
  expect(savedViewApplicationReadbackSchema.safeParse({ ...f, version: { ...f.version, [field]: changed } }).success).toBe(false);
});
it.each(["context_run_id", "turn_id"])("rejects cross-turn candidate %s", field => {
  const f = fixture();
  expect(savedViewApplicationOperationSchema.safeParse({ ...f.operation, binding: { ...f.operation.binding, [field]: id(20) } }).success).toBe(false);
});
it("revert creates the next revision rather than restoring the revision number", () => {
  const f = fixture();
  const operation = { ...f.operation, content: { ...f.operation.content, operation: "revert", restore_revision: 1 }, receipt: { ...f.operation.receipt, action: "revert" } };
  expect(savedViewApplicationReadbackSchema.safeParse({ ...f, operation }).success).toBe(true);
  expect(savedViewApplicationOperationSchema.safeParse({ ...operation, content: { ...operation.content, restore_revision: 2 } }).success).toBe(false);
  expect(savedViewApplicationOperationSchema.safeParse({ ...operation, receipt: { ...operation.receipt, revision: 1 } }).success).toBe(false);
});
it.each(["promotion", "grant_id", "issuer", "manifest", "binding", "server_call_id", "tool_slot"])("rejects privilege field %s on retry", field => {
  const { operation } = fixture();
  expect(savedViewApplicationRetrySchema.safeParse({ operation_id: operation.operation_id, content: operation.content, [field]: true }).success).toBe(false);
});
it("never reuses the human operation channel", () => {
  expect(savedViewOperationSchema.safeParse(fixture().operation).success).toBe(false);
});

it.each([-1, 24, 0.5, "0", null])("rejects invalid runtime tool slot %s", tool_slot => {
  const f = fixture();
  expect(savedViewApplicationOperationSchema.safeParse({ ...f.operation, binding: { ...f.operation.binding, tool_slot } }).success).toBe(false);
});
it("rejects a receipt preceding issuance without truncating microsseconds", () => {
  const f = fixture();
  f.operation.issued_at = "2026-10-02T00:00:00.000001Z";
  f.operation.receipt.committed_at = "2026-10-02T00:00:00.000000Z";
  expect(savedViewApplicationOperationSchema.safeParse(f.operation).success).toBe(false);
});

it("recovers frozen pending content by server call alone without TTL authority", () => {
  const f = fixture();
  const operation = { ...f.operation, state: "pending", receipt: null };
  expect(savedViewApplicationLookupRequestSchema.parse({ server_call_id: id(6) })).toEqual({ server_call_id: id(6) });
  expect(savedViewApplicationLookupSchema.safeParse({ state: "pending", server_call_id: id(6), application: "unavailable", operation }).success).toBe(true);
});
it("recovers committed receipt and its exact historical version by call", () => {
  expect(savedViewApplicationLookupSchema.safeParse({ state: "committed", server_call_id: id(6), application: "unavailable", readback: fixture() }).success).toBe(true);
});
it.each(["pending", "committed"])("rejects recovery cross-call %s", state => {
  const f = fixture();
  const body = state === "pending" ? { operation: { ...f.operation, state, receipt: null } } : { readback: f };
  expect(savedViewApplicationLookupSchema.safeParse({ state, server_call_id: id(20), application: "unavailable", ...body }).success).toBe(false);
});
it("rejects committed operation disguised as pending recovery", () => {
  expect(savedViewApplicationLookupSchema.safeParse({ state: "pending", server_call_id: id(6), application: "unavailable", operation: fixture().operation }).success).toBe(false);
});
it("rejects current revision substituted for receipt history in recovery", () => {
  const f = fixture();
  f.version.revision++;
  expect(savedViewApplicationLookupSchema.safeParse({ state: "committed", server_call_id: id(6), application: "unavailable", readback: f }).success).toBe(false);
});
it("absence has no content or instruction to recreate", () => {
  const absent = { state: "not_found", server_call_id: id(6), application: "unavailable" };
  expect(savedViewApplicationLookupSchema.safeParse(absent).success).toBe(true);
  expect(savedViewApplicationLookupSchema.safeParse({ ...absent, operation: fixture().operation }).success).toBe(false);
  expect(savedViewApplicationLookupSchema.safeParse({ ...absent, reissue: true }).success).toBe(false);
});
it.each(["operation_id", "candidate", "preview", "issuer", "toolCallId"])("lookup does not require or accept model %s", key => {
  expect(savedViewApplicationLookupRequestSchema.safeParse({ server_call_id: id(6), [key]: id(1) }).success).toBe(false);
});
it("recovery cannot enable application", () => {
  expect(savedViewApplicationLookupSchema.safeParse({ state: "committed", server_call_id: id(6), application: "available", readback: fixture() }).success).toBe(false);
});

const callReceipt = () => ({ source: "analytics_issue_tool_call_v1", binding: fixture().operation.binding, issued_at: fixture().operation.issued_at });
it("distinguishes server-issued fresh continuation from replay recovery", () => {
  expect(savedViewToolCallReceiptSchema.safeParse({ ...callReceipt(), outcome: "fresh", continuation: "same_request_only" }).success).toBe(true);
  expect(savedViewToolCallReceiptSchema.safeParse({ ...callReceipt(), outcome: "replay", continuation: "lookup_only" }).success).toBe(true);
});
it.each([
  { outcome: "fresh", continuation: "lookup_only" },
  { outcome: "replay", continuation: "same_request_only" },
  { outcome: "not_found", continuation: "same_request_only" },
  { outcome: "unknown", continuation: "same_request_only" },
  { outcome: "fresh" },
  { fresh: true, continuation: "same_request_only" },
])("rejects ambiguous call issuance receipt %j", branch => {
  expect(savedViewToolCallReceiptSchema.safeParse({ ...callReceipt(), ...branch }).success).toBe(false);
});
it.each(["fresh", "promotion", "reissue", "recovered"])("rejects caller-style flag %s on receipt", flag => {
  expect(savedViewToolCallReceiptSchema.safeParse({ ...callReceipt(), outcome: "fresh", continuation: "same_request_only", [flag]: true }).success).toBe(false);
});
it("does not accept issuance receipt as lookup or retry authority", () => {
  const receipt = { ...callReceipt(), outcome: "fresh", continuation: "same_request_only" };
  expect(savedViewApplicationLookupRequestSchema.safeParse({ server_call_id: id(6), receipt }).success).toBe(false);
  expect(savedViewApplicationRetrySchema.safeParse({ operation_id: id(1), content: fixture().operation.content, receipt }).success).toBe(false);
});

function attemptFixture() {
  const operation=fixture().operation;
  const {organization_id,owner_user_id,issued_session_id,context_run_id,turn_id,executor,executor_version}=operation.binding;
  const scope={organization_id,owner_user_id,issued_session_id,context_run_id,turn_id,executor,executor_version};
  const binding={...scope,attempt_id:id(30)};
  const receipt={source:"analytics_claim_turn_attempt_v1",binding,question_digest:"c".repeat(64),issued_at:"2026-10-03T00:00:00Z",expires_at:"2026-10-03T01:00:00Z",turn_expires_at:"2026-10-03T01:00:00Z",outcome:"fresh",continuation:"internal_only"};
  const recovery={state:"recovery_only",binding,question_digest:receipt.question_digest,calls:[{binding:operation.binding,issued_at:receipt.issued_at,tool:"saved_view_proposal",input_digest:"d".repeat(64)}]};
  return {receipt,recovery};
}
it("claim receipt separates fresh metadata from replay without capability",()=>{
 const {receipt}=attemptFixture();
 expect(savedViewAttemptReceiptSchema.safeParse(receipt).success).toBe(true);
 expect(savedViewAttemptReceiptSchema.safeParse({...receipt,outcome:"replay",continuation:"recovery_only"}).success).toBe(true);
 expect(savedViewAttemptReceiptSchema.safeParse({...receipt,outcome:"replay"}).success).toBe(false);
 expect(savedViewAttemptReceiptSchema.safeParse({...receipt,continuation:"recovery_only"}).success).toBe(false);
});
it.each(["secret","token","token_hash","capability","request_token"])("claim DTO rejects internal field %s",field=>{
 // No actual secret is generated, printed or persisted by these structural probes.
 const {receipt,recovery}=attemptFixture();
 expect(savedViewAttemptReceiptSchema.safeParse({...receipt,[field]:null}).success).toBe(false);
 expect(savedViewAttemptRecoverySchema.safeParse({...recovery,[field]:null}).success).toBe(false);
});
it.each(["2026-10-03T00:00:00Z","2026-10-03T01:00:00.000001Z"])("claim TTL is positive and bounded by turn %s",expires_at=>{
 expect(savedViewAttemptReceiptSchema.safeParse({...attemptFixture().receipt,expires_at}).success).toBe(false);
});
it("canonical protected question uses existing technical limit",()=>{
 expect(savedViewAttemptQuestionSchema.safeParse("Pergunta protegida").success).toBe(true);
 for(const value of ["", " Pergunta", "Pergunta ", "x".repeat(2001),null]) expect(savedViewAttemptQuestionSchema.safeParse(value).success).toBe(false);
});
it("recovery can enumerate an attempt with no calls and cannot resume it",()=>{
 const {recovery}=attemptFixture();
 expect(savedViewAttemptRecoverySchema.safeParse({...recovery,calls:[]}).success).toBe(true);
 expect(savedViewAttemptRecoverySchema.safeParse({...recovery,state:"fresh"}).success).toBe(false);
 expect(savedViewAttemptRecoverySchema.safeParse({...recovery,continuation:"internal_only"}).success).toBe(false);
});
it.each(["organization_id","owner_user_id","issued_session_id","context_run_id","turn_id"])("recovery rejects cross-attempt %s",field=>{
 const {recovery}=attemptFixture(),call=recovery.calls[0]!;
 expect(savedViewAttemptRecoverySchema.safeParse({...recovery,calls:[{...call,binding:{...call.binding,[field]:id(40)}}]}).success).toBe(false);
});
it("recovery rejects reordered slots and repeated call ids",()=>{
 const {recovery}=attemptFixture(),call=recovery.calls[0]!;
 expect(savedViewAttemptRecoverySchema.safeParse(recovery).success).toBe(true);
 expect(savedViewAttemptRecoverySchema.safeParse({...recovery,calls:[{...call,binding:{...call.binding,tool_slot:1}}]}).success).toBe(false);
 expect(savedViewAttemptRecoverySchema.safeParse({...recovery,calls:[call,{...call,binding:{...call.binding,tool_slot:1}}]}).success).toBe(false);
});

it("types purged attempt recovery by context/turn without capability",()=>{
 const absent={state:"not_found",context_run_id:id(4),turn_id:id(5),continuation:"unavailable"};
 expect(savedViewAttemptRecoverySchema.safeParse(absent).success).toBe(true);
 for(const field of ["binding","question_digest","server_call_id","token","calls"])
  expect(savedViewAttemptRecoverySchema.safeParse({...absent,[field]:null}).success).toBe(false);
 expect(savedViewAttemptRecoverySchema.safeParse({...absent,continuation:"internal_only"}).success).toBe(false);
 expect(savedViewAttemptRecoverySchema.safeParse({...absent,turn_id:null}).success).toBe(false);
});
