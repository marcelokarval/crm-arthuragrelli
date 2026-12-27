import { createHash } from "node:crypto";
import { z } from "zod";
import { savedViewAttemptQuestionSchema } from "./application-contract";
import { SAVED_VIEW_M3_VERSION, savedViewM3SelectionSchema } from "./m3-selection-contract";

/** INTERNAL server material after text protection and ownership/revision read.
 * Neither parsing nor hashing authenticates the selection or protects question
 * text. Existing A RPC remains unchanged and does not consume this extension. */
export const savedViewM3ClaimMaterialSchema = z.strictObject({
  contract_version: z.literal(SAVED_VIEW_M3_VERSION),
  protected_question: savedViewAttemptQuestionSchema,
  selection: savedViewM3SelectionSchema.nullable(),
});
/** Digest of canonical protected question AND explicit selection. Scope
 * org/actor/context/turn remains the trusted durable claim key outside this DTO.
 * Returns no question text; the future DB must independently compute/verify it. */
export function savedViewM3ClaimFingerprint(raw: unknown) {
  const parsed = savedViewM3ClaimMaterialSchema.parse(raw);
  return {
    contract_version: SAVED_VIEW_M3_VERSION,
    selection: parsed.selection,
    intent_digest: createHash("sha256").update(JSON.stringify(parsed), "utf8").digest("hex"),
  };
}
export const savedViewM3AttemptBindingSchema = z.strictObject({
  contract_version: z.literal(SAVED_VIEW_M3_VERSION),
  selection: savedViewM3SelectionSchema.nullable(),
  intent_digest: z.string().regex(/^[a-f0-9]{64}$/),
});
/** Pure replay comparison, not permission to claim/replay/provider/apply. The
 * caller must compare this before replay using persisted server-owned binding. */
export function matchesSavedViewM3Attempt(persisted: unknown, current: unknown): boolean {
  const before = savedViewM3AttemptBindingSchema.safeParse(persisted);
  const after = savedViewM3ClaimMaterialSchema.safeParse(current);
  if (!before.success || !after.success) return false;
  return JSON.stringify(before.data) === JSON.stringify(savedViewM3ClaimFingerprint(after.data));
}
