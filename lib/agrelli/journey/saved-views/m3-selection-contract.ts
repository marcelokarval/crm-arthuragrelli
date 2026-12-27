import { z } from "zod";
import { savedViewDefinitionSchema } from "./contract";

/** Explicit extension; never changes the A SQL transport or analytical turnsV1. */
export const SAVED_VIEW_M3_VERSION = "journey.saved-view.m3.v1" as const;
export const savedViewM3RevisionSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
export const savedViewM3SelectionSchema = z.strictObject({
  object_id: z.uuid().toLowerCase(),
  base_revision: savedViewM3RevisionSchema,
});
const change = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("update"), definition: savedViewDefinitionSchema }),
  z.strictObject({ operation: z.literal("revert"), restore_revision: savedViewM3RevisionSchema }),
]);
/** Model input describes the change, not its target or authority. Both tools must
 * use the server-checked selection. change must run within its own fresh call;
 * it cannot accept an old proposal/operation ID as a continuation. */
export const savedViewM3ToolCallSchema = z.discriminatedUnion("tool", [
  z.strictObject({ contract_version: z.literal(SAVED_VIEW_M3_VERSION), tool: z.literal("saved_view_proposal"), input: change }),
  z.strictObject({ contract_version: z.literal(SAVED_VIEW_M3_VERSION), tool: z.literal("saved_view_change"), input: change }),
]);
export type SavedViewM3Selection = z.infer<typeof savedViewM3SelectionSchema>;
/** Descriptive server registry for the future dispatcher; no runtime activation. */
export const SAVED_VIEW_M3_TOOL_EFFECTS = Object.freeze({
  saved_view_proposal: "read_only" as const,
  saved_view_change: "mutates_selected_view_in_same_fresh_call" as const,
});
