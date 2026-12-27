import { z } from "zod";
import { ANALYTICS_TURN_LIMITS } from "@/lib/agent-engine/agent/analytics-contract";
import { analyticsTimestampSchema, analyticsVersionsSchema } from "../analytics/contract";
import { parseUtcMicroseconds } from "../analytics/time";
import { savedViewApplicationBindingSchema, savedViewAttemptBindingSchema } from "./application-contract";
import { savedViewM3AttemptBindingSchema } from "./m3-attempt-contract";
import { SAVED_VIEW_CONTRACT_VERSION } from "./contract";
import { JOURNEY_ASSISTANT_EXECUTOR, JOURNEY_ASSISTANT_EXECUTOR_VERSION } from "./registry";

const id = z.uuid().toLowerCase();
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const version = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/);
const attempt = {
  source: z.literal("analytics_claim_turn_attempt_v2"), binding: savedViewAttemptBindingSchema,
  m3_binding: savedViewM3AttemptBindingSchema, question_digest: digest,
  issued_at: analyticsTimestampSchema, expires_at: analyticsTimestampSchema, turn_expires_at: analyticsTimestampSchema,
};
/** Recibos internos sem segredos: parsing não certifica emissão. */
export const savedViewM3AttemptReceiptSchema = z.discriminatedUnion("outcome", [
  z.strictObject({...attempt,outcome:z.literal("fresh"),continuation:z.literal("internal_only")}),
  z.strictObject({...attempt,outcome:z.literal("replay"),continuation:z.literal("recovery_only")}),
]).refine(v=>parseUtcMicroseconds(v.issued_at)<parseUtcMicroseconds(v.expires_at) && parseUtcMicroseconds(v.expires_at)<=parseUtcMicroseconds(v.turn_expires_at),"attempt_expiry_invalid");
const call = {source:z.literal("analytics_issue_tool_call_v2"),binding:savedViewApplicationBindingSchema,issued_at:analyticsTimestampSchema};
export const savedViewM3CallReceiptSchema = z.discriminatedUnion("outcome",[
  z.strictObject({...call,outcome:z.literal("fresh"),continuation:z.literal("same_request_only")}),
  z.strictObject({...call,outcome:z.literal("replay"),continuation:z.literal("lookup_only")}),
]);
export const savedViewM3RecoveryRequestSchema=z.strictObject({context_run_id:id,turn_id:id});
export const savedViewM3RecoverySchema=z.union([
  z.strictObject({state:z.literal("not_found"),context_run_id:id,turn_id:id,continuation:z.literal("unavailable")}),
  z.strictObject({state:z.literal("recovery_only"),binding:savedViewAttemptBindingSchema,m3_binding:savedViewM3AttemptBindingSchema,question_digest:digest,
    calls:z.array(z.strictObject({binding:savedViewApplicationBindingSchema,issued_at:analyticsTimestampSchema,input_digest:digest,
      tool:z.enum(["analytics_execute","analytics_read_run","analytics_evidence","saved_view_proposal","saved_view_change"]),
    })).max(ANALYTICS_TURN_LIMITS.tools),
  }).refine(v=>new Set(v.calls.map(c=>c.binding.server_call_id)).size===v.calls.length && v.calls.every((c,i)=>c.binding.tool_slot===i &&
    c.binding.organization_id===v.binding.organization_id && c.binding.owner_user_id===v.binding.owner_user_id && c.binding.issued_session_id===v.binding.issued_session_id &&
    c.binding.context_run_id===v.binding.context_run_id && c.binding.turn_id===v.binding.turn_id),"recovery_binding_mismatch"),
]);
/** Descriptor completo da fonte PRIVADA confiável; não é input HTTP/modelo.
 * Hash/UUID e schema não autenticam a fonte. O composition-root faz essa ligação. */
export const savedViewM3ManifestSchema=z.strictObject({
  descriptor:z.strictObject({organization_id:id,id,executor:z.literal(JOURNEY_ASSISTANT_EXECUTOR),executor_version:z.literal(JOURNEY_ASSISTANT_EXECUTOR_VERSION),
    configuration_version:version,manifest_version:version,contract_version:z.literal(SAVED_VIEW_CONTRACT_VERSION),versions:analyticsVersionsSchema,
    operations:z.array(z.enum(["update","revert"])).min(1).max(2).refine(v=>new Set(v).size===v.length),
  }),digest,
});
export type SavedViewM3Manifest=z.infer<typeof savedViewM3ManifestSchema>;
/** Opacidade de compilação somente. Membership nas WeakMaps privadas é necessária. */
declare const attemptHandle: unique symbol;
declare const callHandle: unique symbol;
export interface SavedViewM3AttemptHandle {readonly [attemptHandle]:never}
export interface SavedViewM3CallHandle {readonly [callHandle]:never}
