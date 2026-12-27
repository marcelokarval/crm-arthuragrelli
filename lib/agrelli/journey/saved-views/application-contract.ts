import { z } from "zod";
import type { SavedViewInvocation } from "./authority";
import { ANALYTICS_TURN_LIMITS } from "@/lib/agent-engine/agent/analytics-contract";
import { parseUtcMicroseconds } from "../analytics/time";
import { analyticsTimestampSchema } from "../analytics/contract";
import { savedViewCandidateSchema, savedViewSchema } from "./contract";
import { savedViewIdSchema } from "./store-contract";
import { JOURNEY_ASSISTANT_EXECUTOR, JOURNEY_ASSISTANT_EXECUTOR_VERSION } from "./registry";

const id = savedViewIdSchema;
const revision = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
/** Internal persisted provenance, never an authority token or model input.
 * server_call_id requires a durable server-owned correlation with the issued T09 turn.
 * The issuing human session is provenance, not a grant lifetime constraint. */
export const savedViewApplicationBindingSchema = z.strictObject({
  organization_id: id,
  owner_user_id: id,
  // Persisted from canonical request identity on first issue; replay preserves it.
  issued_session_id: id,
  context_run_id: id,
  turn_id: id,
  server_call_id: id,
  // Runtime tool ordinal, bounded by the existing technical per-turn tool budget.
  tool_slot: z.number().int().nonnegative().max(ANALYTICS_TURN_LIMITS.tools - 1),
  executor: z.literal(JOURNEY_ASSISTANT_EXECUTOR),
  executor_version: z.literal(JOURNEY_ASSISTANT_EXECUTOR_VERSION),
});
/** Selection by SQL from an owner-only effective manifest source. Parsing these
 * identifiers or digests does not prove promotion; no caller-controlled enabled flag. */
export const savedViewApplicationSelectionSchema = z.strictObject({
  grant_id: id,
  manifest_id: id,
  manifest_digest: digest,
});
export const savedViewApplicationReceiptSchema = z.strictObject({
  operation_id: id,
  object_id: id,
  action: z.enum(["update", "revert"]),
  base_revision: revision,
  revision,
  grant_id: id,
  manifest_id: id,
  manifest_digest: digest,
  committed_at: analyticsTimestampSchema,
}).refine(v => v.revision === v.base_revision + 1, "receipt_revision_mismatch");

/** Separate from the human create/grant/revoke/delete operation DTO.
 * Committed history stays readable without evaluating preview TTL or grant state. */
export const savedViewApplicationOperationSchema = z.strictObject({
  channel: z.literal("saved_view_ai"),
  operation_id: id,
  binding: savedViewApplicationBindingSchema,
  content: savedViewCandidateSchema,
  selection: savedViewApplicationSelectionSchema,
  issued_at: analyticsTimestampSchema,
  state: z.enum(["pending", "committed"]),
  receipt: savedViewApplicationReceiptSchema.nullable(),
}).superRefine((operation, ctx) => {
  const { content, binding, selection, receipt } = operation;
  if (
    (operation.state === "committed") !== (receipt !== null) ||
    content.preview.context_run_id !== binding.context_run_id ||
    content.preview.turn_id !== binding.turn_id ||
    (content.operation === "revert" && content.restore_revision >= content.base_revision) ||
    (receipt && (
      receipt.operation_id !== operation.operation_id ||
      receipt.object_id !== content.object_id ||
      receipt.action !== content.operation ||
      receipt.base_revision !== content.base_revision ||
      receipt.grant_id !== selection.grant_id ||
      receipt.manifest_id !== selection.manifest_id ||
      receipt.manifest_digest !== selection.manifest_digest ||
      parseUtcMicroseconds(receipt.committed_at) < parseUtcMicroseconds(operation.issued_at)
    ))
  ) ctx.addIssue({ code: "custom", message: "application_operation_mismatch" });
});

/** Readback must be the committed revision, not whatever revision is current now. */
export const savedViewApplicationReadbackSchema = z.strictObject({
  operation: savedViewApplicationOperationSchema,
  version: savedViewSchema,
}).superRefine(({ operation, version }, ctx) => {
  const receipt = operation.receipt;
  if (!receipt || operation.state !== "committed" ||
    version.id !== operation.content.object_id ||
    version.organization_id !== operation.binding.organization_id ||
    version.owner_user_id !== operation.binding.owner_user_id ||
    version.revision !== receipt.revision ||
    JSON.stringify(version.definition) !== JSON.stringify(operation.content.definition)
  ) ctx.addIssue({ code: "custom", message: "application_readback_mismatch" });
});

/** Internal retry payload only. This schema does not authorize apply or issue;
 * the binding is supplied separately by canonical authority + durable T09 lookup. */
export const savedViewApplicationRetrySchema = z.strictObject({
  operation_id: id,
  content: savedViewCandidateSchema,
});
export const savedViewApplicationHistoryRequestSchema = z.strictObject({
  object_id: id,
  revision,
});
export type SavedViewApplicationOperation = z.infer<typeof savedViewApplicationOperationSchema>;
export type SavedViewApplicationReadback = z.infer<typeof savedViewApplicationReadbackSchema>;

/** Recovery input from the trusted runtime, not model/provider toolCallId.
 * Identity/ownership are checked outside JSON by freshHuman and the future SQL. */
export const savedViewApplicationLookupRequestSchema = z.strictObject({ server_call_id: id });
/** Read-only recovery after unknown outcome. No branch authorizes apply or
 * reissuance; not_found after delete/purge must never recreate an operation. */
export const savedViewApplicationLookupSchema = z.discriminatedUnion("state", [
  z.strictObject({
    state: z.literal("pending"),
    server_call_id: id,
    application: z.literal("unavailable"),
    operation: savedViewApplicationOperationSchema,
  }).superRefine((v, ctx) => {
    if (v.operation.state !== "pending" || v.operation.binding.server_call_id !== v.server_call_id)
      ctx.addIssue({ code: "custom", message: "application_lookup_mismatch" });
  }),
  z.strictObject({
    state: z.literal("committed"),
    server_call_id: id,
    application: z.literal("unavailable"),
    readback: savedViewApplicationReadbackSchema,
  }).superRefine((v, ctx) => {
    if (v.readback.operation.binding.server_call_id !== v.server_call_id)
      ctx.addIssue({ code: "custom", message: "application_lookup_mismatch" });
  }),
  z.strictObject({
    state: z.literal("not_found"),
    server_call_id: id,
    application: z.literal("unavailable"),
  }),
]);
export type SavedViewApplicationLookup = z.infer<typeof savedViewApplicationLookupSchema>;

/** Output of the future owner-only T09 issuance RPC, not a request parameter.
 * Even a valid fresh DTO is not an authority certificate: only the issuing
 * runtime's same-request continuation may proceed. Deserialized/replayed DTOs
 * require lookup, and lookup absence never proves freshness. */
const toolCallReceipt = {
  source: z.literal("analytics_issue_tool_call_v1"),
  binding: savedViewApplicationBindingSchema,
  issued_at: analyticsTimestampSchema,
};
export const savedViewToolCallReceiptSchema = z.discriminatedUnion("outcome", [
  z.strictObject({
    ...toolCallReceipt,
    outcome: z.literal("fresh"),
    continuation: z.literal("same_request_only"),
  }),
  z.strictObject({
    ...toolCallReceipt,
    outcome: z.literal("replay"),
    continuation: z.literal("lookup_only"),
  }),
]);
export type SavedViewToolCallReceipt = z.infer<typeof savedViewToolCallReceiptSchema>;

/** The future adapter supplies the already-protected canonical question. Parsing
 * here does not perform text protection or authenticate the caller. */
export const savedViewAttemptQuestionSchema = z.string().min(1).max(ANALYTICS_TURN_LIMITS.question)
  .refine(value => value === value.trim(), "question_not_canonical");
export const savedViewAttemptBindingSchema = z.strictObject({
  attempt_id: id,
  organization_id: id,
  owner_user_id: id,
  issued_session_id: id,
  context_run_id: id,
  turn_id: id,
  executor: z.literal(JOURNEY_ASSISTANT_EXECUTOR),
  executor_version: z.literal(JOURNEY_ASSISTANT_EXECUTOR_VERSION),
});
const attemptReceipt = {
  source: z.literal("analytics_claim_turn_attempt_v1"),
  binding: savedViewAttemptBindingSchema,
  question_digest: digest,
  issued_at: analyticsTimestampSchema,
  expires_at: analyticsTimestampSchema,
  turn_expires_at: analyticsTimestampSchema,
};
/** Serializable receipt excludes the secret AND its hash. A valid JSON receipt
 * cannot recreate the request-scoped continuation or prove a fresh claim. */
export const savedViewAttemptReceiptSchema = z.discriminatedUnion("outcome", [
  z.strictObject({ ...attemptReceipt, outcome: z.literal("fresh"), continuation: z.literal("internal_only") }),
  z.strictObject({ ...attemptReceipt, outcome: z.literal("replay"), continuation: z.literal("recovery_only") }),
]).refine(value => parseUtcMicroseconds(value.issued_at) < parseUtcMicroseconds(value.expires_at) &&
  parseUtcMicroseconds(value.expires_at) <= parseUtcMicroseconds(value.turn_expires_at), "attempt_expiry_invalid");
export type SavedViewAttemptReceipt = z.infer<typeof savedViewAttemptReceiptSchema>;

/** Compile-time opacity only, NOT authentication. The future trusted runtime must
 * maintain private issuance membership and bind the handle to request identity.
 * No secret bytes, hash, serialization or string accessor belong to this type. */
declare const savedViewContinuationBrand: unique symbol;
export interface SavedViewAttemptContinuation {
  readonly [savedViewContinuationBrand]: never;
}
export type SavedViewAttemptClaim =
  | { receipt: Extract<SavedViewAttemptReceipt, { outcome: "fresh" }>; continuation: SavedViewAttemptContinuation }
  | { receipt: Extract<SavedViewAttemptReceipt, { outcome: "replay" }>; continuation?: never };

/** Server-only seam; implementation and durable claim RPC do not exist yet.
 * Raw capability bytes cross only the private DB adapter, never these receipts. */
export interface SavedViewAttemptAuthority {
  claim(invocation: SavedViewInvocation, protectedQuestion: string, signal: AbortSignal): Promise<SavedViewAttemptClaim>;
  revalidateContinuation(invocation: SavedViewInvocation, continuation: SavedViewAttemptContinuation, signal: AbortSignal): Promise<void>;
}

const recoveredCall = {
  binding: savedViewApplicationBindingSchema,
  issued_at: analyticsTimestampSchema,
};
/** Enumeration does not ask the provider to reproduce IDs/order. Content is read
 * from the immutable server rows; protected question is represented by digest. */
const savedViewAttemptRecoveryFoundSchema = z.strictObject({
  state: z.literal("recovery_only"),
  binding: savedViewAttemptBindingSchema,
  question_digest: digest,
  calls: z.array(z.strictObject({
    ...recoveredCall,
    tool: z.enum(["analytics_execute", "analytics_read_run", "analytics_evidence", "saved_view_proposal"]),
    input_digest: digest,
  })).max(ANALYTICS_TURN_LIMITS.tools),
}).superRefine((value, ctx) => {
  const ids = new Set<string>();
  for (const [slot, call] of value.calls.entries()) {
    if (call.binding.tool_slot !== slot || ids.has(call.binding.server_call_id) ||
      call.binding.organization_id !== value.binding.organization_id ||
      call.binding.owner_user_id !== value.binding.owner_user_id ||
      call.binding.context_run_id !== value.binding.context_run_id ||
      call.binding.turn_id !== value.binding.turn_id ||
      call.binding.issued_session_id !== value.binding.issued_session_id ||
      call.binding.executor !== value.binding.executor ||
      call.binding.executor_version !== value.binding.executor_version
    ) ctx.addIssue({ code: "custom", message: "attempt_recovery_mismatch" });
    ids.add(call.binding.server_call_id);
  }
});

/** Purged/absent attempts have no attempt binding, question digest or capability.
 * Context/turn identify the recovery request; canonical identity stays out of JSON. */
export const savedViewAttemptRecoverySchema = z.union([
  savedViewAttemptRecoveryFoundSchema,
  z.strictObject({
    state: z.literal("not_found"),
    context_run_id: id,
    turn_id: id,
    continuation: z.literal("unavailable"),
  }),
]);
