// @vitest-environment node
import { createHash } from "node:crypto";
import { expect, it, vi } from "vitest";
import { createGoldenFixture } from "../analytics/golden-fixture";
import { createRequestSavedViewM3Store } from "./m3-store";
import { savedViewM3ClaimFingerprint } from "./m3-attempt-contract";
import type { SavedViewInvocation } from "./authority";
import type { SavedViewM3AttemptHandle, SavedViewM3CallHandle } from "./m3-store-contract";
const id = (n: number) => `30000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
const identity = { organization_id: id(1), actor_id: id(2), session_id: id(3) };
const invocation: SavedViewInvocation = { ...identity, context_run_id: id(4), turn_id: id(5), expires_at: "2026-10-03T01:00:00Z", nonce: id(6), executor: "journey_assistant", executor_version: "journey.assistant.v1" };
function fixture() {
  const material = { contract_version: "journey.saved-view.m3.v1", protected_question: "Pergunta sintética", selection: { object_id: id(7), base_revision: 1 } };
  const definition = { contract_version: "journey.saved-view.v1", kind: "saved_view", name: "Visão", query: createGoldenFixture().result.run.query };
  const view = { id: id(7), organization_id: id(1), owner_user_id: id(2), revision: 1, definition };
  const attemptBinding = { attempt_id: id(8), organization_id: id(1), owner_user_id: id(2), issued_session_id: id(3), context_run_id: id(4), turn_id: id(5), executor: "journey_assistant", executor_version: "journey.assistant.v1" };
  const receipt = { source: "analytics_claim_turn_attempt_v2", binding: attemptBinding, m3_binding: savedViewM3ClaimFingerprint(material), question_digest: createHash("sha256").update(material.protected_question).digest("hex"), issued_at: "2026-10-03T00:00:00Z", expires_at: invocation.expires_at, turn_expires_at: invocation.expires_at, outcome: "fresh", continuation: "internal_only" };
  const callBinding = { organization_id: id(1), owner_user_id: id(2), issued_session_id: id(3), context_run_id: id(4), turn_id: id(5), server_call_id: id(9), tool_slot: 0, executor: "journey_assistant", executor_version: "journey.assistant.v1" };
  const callReceipt = { source: "analytics_issue_tool_call_v2", binding: callBinding, issued_at: "2026-10-03T00:00:01Z", outcome: "fresh", continuation: "same_request_only" };
  const artifact = { contract_version: "journey.saved-view.m3.v1", kind: "no_change", selection: material.selection, current: { object_id: view.id, revision: view.revision, definition }, grant: "not_evaluated", quota: "not_consumed" };
  let claimRow: Record<string, unknown> | undefined = { receipt, continuation: "a".repeat(64) };
  let callRow: Record<string, unknown> | undefined = { receipt: callReceipt, call_continuation: "b".repeat(64) };
  let finalGate = true;
  const query = vi.fn(async (sql: string, _values?: unknown[]) => {
    if (sql.includes("analytics_claim_turn_attempt_v2")) return { rows: claimRow === undefined ? [] : [claimRow] };
    if (sql.includes("analytics_issue_tool_call_v2")) return { rows: callRow === undefined ? [] : [callRow] };
    if (/check_.*_live|_final_/.test(sql)) return { rows: [{ result: finalGate }] };
    if (sql.includes("saved_view_read_v1") || sql.includes("saved_view_version_read_v1")) return { rows: [{ result: view }] };
    if (sql.includes("saved_view_change_v2")) return { rows: [{ result: artifact }] };
    if (sql.includes("saved_view_ai_lookup_by_call_v1")) return { rows: [{ result: { state: "not_found", server_call_id: id(9), application: "unavailable" } }] };
    if (sql.includes("analytics_recover_turn_attempt_v2")) return { rows: [{ result: { state: "not_found", context_run_id: id(4), turn_id: id(5), continuation: "unavailable" } }] };
    if (sql.includes("saved_view_committed_history_v2")) return { rows: [{ result: { contract_version: "journey.saved-view.m3.v1", view: "committed", object_id: view.id, items: [], next_after_revision: null } }] };
    return { rows: [] };
  });
  const freshHuman = vi.fn(async () => identity), revalidate = vi.fn(async () => invocation);
  const client = { query, release: vi.fn() };
  const connect = vi.fn(async () => client);
  const controller = new AbortController();
  const dispatch = vi.fn(async () => { throw new Error("unexpected_preview"); });
  const store = createRequestSavedViewM3Store({ authority: { freshHuman, revalidate }, connect, signal: controller.signal, proposal: { now: () => "2026-10-03T00:00:02Z", readConfiguration: async () => { throw new Error("unexpected_configuration"); }, analytics: { authorize: async () => ({ organization_id: identity.organization_id }), connect, dispatch } } });
  const tool = (name = "saved_view_change", changed = false) => ({ contract_version: "journey.saved-view.m3.v1", tool: name, input: { operation: "update", definition: changed ? { ...definition, name: "Outra" } : definition } });
  async function issue(changed = false, name = "saved_view_change") {
    const attempt = await store.claimAttempt(invocation, material);
    if (!attempt.handle) throw new Error("expected fresh");
    const call = await store.issueCall(attempt.handle, 0, tool(name, changed));
    if (!call.handle) throw new Error("expected fresh");
    return { attempt: attempt.handle, call: call.handle };
  }
  return { store, material, invocation, receipt, callReceipt, view, artifact, tool, issue, query, client, connect, freshHuman, revalidate, controller, dispatch,
    setClaim: (value: Record<string, unknown> | undefined) => { claimRow = value; }, setCall: (value: Record<string, unknown> | undefined) => { callRow = value; }, setGate: (value: boolean) => { finalGate = value; } };
}

it("issues private handles and commits no_change without manifest, preview or quota", async () => {
  const f = fixture(), handles = await f.issue();
  expect(JSON.stringify(handles)).toBe('{"attempt":{},"call":{}}');
  expect(await f.store.change(handles.call)).toEqual(f.artifact);
  expect(f.dispatch).not.toHaveBeenCalled();
  const sql = f.query.mock.calls.map(x => x[0]);
  expect(sql.indexOf(sql.find(x => x.includes("saved_view_change_final_v2"))!)).toBeGreaterThan(sql.indexOf(sql.find(x => x.includes("saved_view_change_v2"))!));
  await expect(f.store.change(handles.call)).rejects.toThrow("forbidden");
});
it("canonical request store leaves a real change unavailable without promotion", async () => {
  const f = fixture(), handles = await f.issue(true);
  expect((await f.store.change(handles.call)).kind).toBe("unavailable");
  expect(f.dispatch).not.toHaveBeenCalled();
  expect(f.query.mock.calls.some(x => x[0].includes("saved_view_change_v2"))).toBe(false);
});
it("replayed claims return no handle and cannot reconstruct a continuation", async () => {
  const f = fixture();
  f.setClaim({ receipt: { ...f.receipt, outcome: "replay", continuation: "recovery_only" }, continuation: null });
  expect(Object.hasOwn(await f.store.claimAttempt(invocation, f.material), "handle")).toBe(false);
  await expect(f.store.issueCall({} as SavedViewM3AttemptHandle, 0, f.tool())).rejects.toThrow("forbidden");
});
it.each([undefined, { receipt: {}, continuation: "a".repeat(64) }])("missing or invalid issuance cannot commit", async row => {
  const f = fixture(); f.setClaim(row);
  await expect(f.store.claimAttempt(invocation, f.material)).rejects.toThrow("unavailable");
  expect(f.query.mock.calls.some(x => x[0] === "commit")).toBe(false);
});
it("rejects valid-looking receipts with substituted owner or question", async () => {
  for (const receipt of [{ ...fixture().receipt, binding: { ...fixture().receipt.binding, owner_user_id: id(99) } }, { ...fixture().receipt, question_digest: "0".repeat(64) }]) {
    const f = fixture(); f.setClaim({ receipt, continuation: "a".repeat(64) });
    await expect(f.store.claimAttempt(invocation, f.material)).rejects.toThrow("unavailable");
    expect(f.query.mock.calls.some(x => x[0] === "commit")).toBe(false);
  }
});
it("reserves ordered slots and rejects cloned handles before SQL", async () => {
  const f = fixture(), handles = await f.issue();
  const count = f.query.mock.calls.length;
  await expect(f.store.issueCall(handles.attempt, 0, f.tool())).rejects.toThrow("operation_conflict");
  await expect(f.store.change({} as SavedViewM3CallHandle)).rejects.toThrow("forbidden");
  expect(f.query).toHaveBeenCalledTimes(count);
});
it("registra leitura analítica no slot antes da chamada de visão sem criar capability de mudança", async () => {
  const f = fixture();
  const attempt = await f.store.claimAttempt(f.invocation, f.material);
  if (!attempt.handle) throw new Error("expected fresh");
  const analytic = await f.store.issueCall(attempt.handle, 0, {
    contract_version: "journey.saved-view.m3.v1",
    tool: "analytics_read_run",
    input: { run_id: id(4) },
  });
  expect(analytic.receipt.binding.tool_slot).toBe(0);
  expect(analytic).not.toHaveProperty("handle");
  f.setCall({
    receipt: { ...f.callReceipt, binding: { ...f.callReceipt.binding, server_call_id: id(10), tool_slot: 1 } },
    call_continuation: "c".repeat(64),
  });
  const change = await f.store.issueCall(attempt.handle, 1, f.tool());
  expect(change.receipt.binding.tool_slot).toBe(1);
  expect(change).toHaveProperty("handle");
  const issued = f.query.mock.calls.filter(([sql]) => sql.includes("analytics_issue_tool_call_v2"));
  expect(issued.map(([, values]) => [values?.[7], values?.[8]])).toEqual([
    [0, "analytics_read_run"], [1, "saved_view_change"],
  ]);
});
it("replay tool closes the request instead of returning a usable handle", async () => {
  const f = fixture(); f.setCall({ receipt: { ...f.callReceipt, outcome: "replay", continuation: "lookup_only" }, call_continuation: null });
  const claim = await f.store.claimAttempt(invocation, f.material);
  if (!claim.handle) throw new Error("expected fresh");
  expect(Object.hasOwn(await f.store.issueCall(claim.handle, 0, f.tool()), "handle")).toBe(false);
  await expect(f.store.issueCall(claim.handle, 1, f.tool())).rejects.toThrow("forbidden");
});
it("wrong tool consumes the call; no retry or second tool can reuse it", async () => {
  const f = fixture(), handles = await f.issue(false, "saved_view_proposal");
  await expect(f.store.change(handles.call)).rejects.toThrow("forbidden");
  await expect(f.store.propose(handles.call)).rejects.toThrow("forbidden");
});
it("failed final SQL rolls back and never commits an issued attempt", async () => {
  const f = fixture(); f.setGate(false);
  await expect(f.store.claimAttempt(invocation, f.material)).rejects.toThrow("unavailable");
  expect(f.query).toHaveBeenLastCalledWith("rollback");
  expect(f.query.mock.calls.some(x => x[0] === "commit")).toBe(false);
});
it("identity change after issuance consumes capability and refuses mutation", async () => {
  const f = fixture(), handles = await f.issue();
  f.freshHuman.mockResolvedValue({ ...identity, session_id: id(99) });
  await expect(f.store.change(handles.call)).rejects.toThrow("forbidden");
  expect(f.query.mock.calls.some(x => x[0].includes("saved_view_change_v2"))).toBe(false);
});
it("historical reads authenticate the human without revalidating expired turn", async () => {
  const f = fixture(); f.revalidate.mockRejectedValue(new Error("run_expired"));
  expect((await f.store.lookupCall(id(9))).state).toBe("not_found");
  expect((await f.store.recoverAttempt({ context_run_id: id(4), turn_id: id(5) })).state).toBe("not_found");
  expect((await f.store.readVersion(id(7), 1)).revision).toBe(1);
  expect((await f.store.listCommittedHistory({ contract_version: "journey.saved-view.m3.v1", view: "committed", object_id: id(7), limit: 10, after_revision: null })).view).toBe("committed");
  expect(f.revalidate).not.toHaveBeenCalled();
  expect(f.freshHuman).toHaveBeenCalledTimes(8);
});
it("pending history is explicitly unavailable and cannot call a wrong-channel RPC", async () => {
  const f = fixture();
  await expect(f.store.listCommittedHistory({ contract_version: "journey.saved-view.m3.v1", view: "pending", object_id: id(7), limit: 10, after_operation: null })).rejects.toThrow("unavailable");
  expect(f.connect).not.toHaveBeenCalled();
});
it("invalid Postgres strings are rejected before any authority or SQL access", async () => {
  const f = fixture();
  await expect(f.store.claimAttempt(invocation, { ...f.material, protected_question: "invalid\u0000" })).rejects.toThrow("invalid_query");
  expect(f.freshHuman).not.toHaveBeenCalled(); expect(f.connect).not.toHaveBeenCalled();
});
it("aborted requests cannot acquire a client or issue any capability", async () => {
  const f = fixture(); f.controller.abort();
  await expect(f.store.claimAttempt(invocation, f.material)).rejects.toThrow("unavailable");
  expect(f.connect).not.toHaveBeenCalled();
});
