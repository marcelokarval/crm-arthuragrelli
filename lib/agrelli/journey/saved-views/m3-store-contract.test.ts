// @vitest-environment node
import { expect, it } from "vitest";
import { savedViewM3RecoverySchema, savedViewM3AttemptReceiptSchema, savedViewM3ManifestSchema } from "./m3-store-contract";
import { savedViewM3ClaimFingerprint } from "./m3-attempt-contract";
import { createGoldenFixture } from "../analytics/golden-fixture";
const id = (n: number) => `30000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
function fixture() {
  const binding = { attempt_id: id(1), organization_id: id(2), owner_user_id: id(3), issued_session_id: id(4), context_run_id: id(5), turn_id: id(6), executor: "journey_assistant", executor_version: "journey.assistant.v1" };
  const m3_binding = savedViewM3ClaimFingerprint({ contract_version: "journey.saved-view.m3.v1", protected_question: "Pergunta", selection: null });
  const { attempt_id: _attemptId, ...callBinding } = binding;
  const call = { binding: { ...callBinding, server_call_id: id(7), tool_slot: 0 }, issued_at: "2026-10-03T00:00:00Z", input_digest: "a".repeat(64), tool: "analytics_execute" };
  return { binding, m3_binding, question_digest: "b".repeat(64), calls: [call] };
}
it("recovery is read-only, ordered and preserves the original issuer scope", () => {
  const f = fixture(), value = { state: "recovery_only", ...f };
  expect(savedViewM3RecoverySchema.safeParse(value).success).toBe(true);
  for (const patch of [{ tool_slot: 1 }, { organization_id: id(9) }, { owner_user_id: id(9) }, { issued_session_id: id(9) }, { context_run_id: id(9) }, { turn_id: id(9) }])
    expect(savedViewM3RecoverySchema.safeParse({ ...value, calls: [{ ...f.calls[0]!, binding: { ...f.calls[0]!.binding, ...patch } }] }).success).toBe(false);
  expect(savedViewM3RecoverySchema.safeParse({ ...value, continuation: "a".repeat(64) }).success).toBe(false);
  expect(savedViewM3RecoverySchema.safeParse({ ...value, calls: [f.calls[0], { ...f.calls[0]!, binding: { ...f.calls[0]!.binding, tool_slot: 1 } }] }).success).toBe(false);
});
it("attempt expiry is bounded by its issued turn and cannot expose a secret", () => {
  const f = fixture();
  const receipt = { source: "analytics_claim_turn_attempt_v2", binding: f.binding, m3_binding: f.m3_binding, question_digest: f.question_digest, issued_at: "2026-10-03T00:00:00Z", expires_at: "2026-10-03T00:01:00Z", turn_expires_at: "2026-10-03T00:01:00Z", outcome: "fresh", continuation: "internal_only" };
  expect(savedViewM3AttemptReceiptSchema.safeParse(receipt).success).toBe(true);
  for (const patch of [{ expires_at: receipt.issued_at }, { expires_at: "2026-10-03T00:02:00Z" }, { continuation: "a".repeat(64) }, { continuation_hash: "a".repeat(64) }])
    expect(savedViewM3AttemptReceiptSchema.safeParse({ ...receipt, ...patch }).success).toBe(false);
});
it("manifest descriptor rejects duplicated operations and caller promotion flags", () => {
  const value = { descriptor: { organization_id: id(2), id: id(9), executor: "journey_assistant", executor_version: "journey.assistant.v1", configuration_version: "fixture.v1", manifest_version: "fixture.v1", contract_version: "journey.saved-view.v1", versions: createGoldenFixture().result.run.versions, operations: ["update"] }, digest: "a".repeat(64) };
  expect(savedViewM3ManifestSchema.safeParse(value).success).toBe(true);
  expect(savedViewM3ManifestSchema.safeParse({ ...value, descriptor: { ...value.descriptor, operations: ["update", "update"] } }).success).toBe(false);
  expect(savedViewM3ManifestSchema.safeParse({ ...value, enabled: true }).success).toBe(false);
});
