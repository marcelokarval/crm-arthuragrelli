import { z } from "zod";
import { savedViewCandidateSchema, savedViewDefinitionSchema } from "./contract";

const base = {
  object_id: z.uuid().toLowerCase(),
  base_revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
};
/** Model data only; no authority, grant, preview or persistent operation issuance. */
export const savedViewProposalInputSchema = z.discriminatedUnion("operation", [
  z.strictObject({ ...base, operation: z.literal("update"), definition: savedViewDefinitionSchema }),
  z.strictObject({ ...base, operation: z.literal("revert"), restore_revision: base.base_revision }),
]);
export const savedViewProposalSchema = z.strictObject({
  state: z.literal("validated_proposal"),
  candidate: savedViewCandidateSchema,
  application: z.literal("unavailable"),
  promotion: z.literal("unavailable"),
  grant: z.literal("not_evaluated"),
});
export type SavedViewProposal = z.infer<typeof savedViewProposalSchema>;
