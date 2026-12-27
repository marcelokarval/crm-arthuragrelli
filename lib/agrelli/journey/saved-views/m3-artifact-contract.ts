import { z } from "zod";
import { ANALYTICS_TURN_LIMITS } from "@/lib/agent-engine/agent/analytics-contract";
import { analyticsTimestampSchema } from "../analytics/contract";
import { configurationCatalogRequestSchema } from "../analytics/configuration-catalog-contract";
import { savedViewDefinitionSchema, type SavedViewDefinition } from "./contract";
import { SAVED_VIEW_M3_VERSION, savedViewM3RevisionSchema as revision, savedViewM3SelectionSchema } from "./m3-selection-contract";

const id = z.uuid().toLowerCase();
const version = z.strictObject({ object_id: id, revision, definition: savedViewDefinitionSchema });
const changedFields = z.array(z.enum(["name", "query"])).max(2);
const stable = (value: unknown) => JSON.stringify(value, (_key, item) => item && typeof item === "object" && !Array.isArray(item)
  ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);
/** Deterministic structural comparison of strict persisted definitions. Keeps
 * array order and timestamp representations; no JSON patch or executable DSL. */
export function savedViewM3ChangedFields(before: SavedViewDefinition, after: SavedViewDefinition): ("name" | "query")[] {
  const a = savedViewDefinitionSchema.parse(before), b = savedViewDefinitionSchema.parse(after);
  return [...(a.name === b.name ? [] : ["name" as const]), ...(stable(a.query) === stable(b.query) ? [] : ["query" as const])];
}
export const savedViewM3DiffSchema = z.strictObject({ before: version, after: version, changed_fields: changedFields })
  .refine(v => v.before.object_id === v.after.object_id && v.after.revision === v.before.revision + 1 &&
    stable(v.changed_fields) === stable(savedViewM3ChangedFields(v.before.definition, v.after.definition)), "version_diff_mismatch");
/** A server-owned receipt projection; UUID is a reference, never a capability. */
export const savedViewM3PublicReceiptSchema = z.strictObject({
  operation_id: id,
  object_id: id,
  action: z.enum(["update", "revert"]),
  base_revision: revision,
  revision,
  restore_revision: revision.nullable(),
  committed_at: analyticsTimestampSchema,
}).refine(v => v.revision === v.base_revision + 1 &&
  (v.action === "update" ? v.restore_revision === null : v.restore_revision !== null && v.restore_revision < v.base_revision), "receipt_revision_mismatch");
const common = { contract_version: z.literal(SAVED_VIEW_M3_VERSION) };
export const savedViewM3ProposalArtifactSchema = z.strictObject({
  ...common, kind: z.literal("proposal"), persistence: z.literal("transient"), application: z.literal("not_applied"),
  selection: savedViewM3SelectionSchema,
  before: version,
  proposed_definition: savedViewDefinitionSchema,
  changed_fields: changedFields,
}).refine(v => v.selection.object_id === v.before.object_id && v.selection.base_revision === v.before.revision &&
  stable(v.changed_fields) === stable(savedViewM3ChangedFields(v.before.definition, v.proposed_definition)), "proposal_diff_mismatch");
export const savedViewM3ChangedArtifactSchema = z.strictObject({
  ...common, kind: z.literal("changed"), receipt: savedViewM3PublicReceiptSchema, diff: savedViewM3DiffSchema,
}).refine(v => v.diff.changed_fields.length > 0 && v.receipt.object_id === v.diff.before.object_id && v.receipt.base_revision === v.diff.before.revision && v.receipt.revision === v.diff.after.revision, "receipt_diff_mismatch");
/** Server-owned early exit after ownership/current-definition read. No grant
 * evaluation is claimed; no mutation, receipt, revision increment or quota use. */
export const savedViewM3NoChangeArtifactSchema = z.strictObject({
  ...common, kind: z.literal("no_change"),
  selection: savedViewM3SelectionSchema,
  current: version,
  grant: z.literal("not_evaluated"),
  quota: z.literal("not_consumed"),
}).refine(v => v.selection.object_id === v.current.object_id && v.selection.base_revision === v.current.revision, "no_change_selection_mismatch");
export const savedViewM3UnavailableArtifactSchema = z.strictObject({
  ...common, kind: z.literal("unavailable"), selection: savedViewM3SelectionSchema.nullable(),
  code: z.enum(["selection_required", "unavailable", "not_found", "forbidden", "version_conflict", "operation_conflict", "grant_ambiguous", "run_expired"]),
});
/** These artifacts are materialized by trusted server output, not model prose.
 * This is a separate envelope; it is not analyticsStoredTurnSchema v1. */
export const savedViewM3ArtifactEnvelopeSchema = z.strictObject({
  ...common,
  artifacts: z.array(z.union([savedViewM3ProposalArtifactSchema, savedViewM3ChangedArtifactSchema, savedViewM3NoChangeArtifactSchema, savedViewM3UnavailableArtifactSchema])).max(ANALYTICS_TURN_LIMITS.tools),
}).refine(value => new TextEncoder().encode(JSON.stringify(value)).byteLength <= ANALYTICS_TURN_LIMITS.contextBytes, "limit_exceeded");
export const savedViewM3PendingHistorySchema = z.strictObject({
  ...common, state: z.literal("pending"), recovery: z.literal("lookup_only"), application: z.literal("unavailable"),
  operation_id: id, selection: savedViewM3SelectionSchema,
});
const limit = configurationCatalogRequestSchema.shape.limit; // existing technical page cap: 50
export const savedViewM3HistoryRequestSchema = z.discriminatedUnion("view", [
  z.strictObject({ ...common, view: z.literal("committed"), object_id: id, limit, after_revision: revision.nullable() }),
  z.strictObject({ ...common, view: z.literal("pending"), object_id: id, limit, after_operation: id.nullable() }),
]);
export const savedViewM3HistoryPageSchema = z.union([
  z.strictObject({ ...common, view: z.literal("committed"), object_id: id,
    items: z.array(savedViewM3ChangedArtifactSchema).max(50), next_after_revision: revision.nullable(),
  }).refine(v => v.items.every((item, i) => item.receipt.object_id === v.object_id && (i === 0 || item.receipt.revision > v.items[i-1]!.receipt.revision)) &&
    new Set(v.items.map(x => x.receipt.operation_id)).size === v.items.length &&
    (v.next_after_revision === null || v.next_after_revision === v.items.at(-1)?.receipt.revision), "history_page_mismatch"),
  z.strictObject({ ...common, view: z.literal("pending"), object_id: id,
    items: z.array(savedViewM3PendingHistorySchema).max(50), next_after_operation: id.nullable(),
  }).refine(v => v.items.every((item, i) => item.selection.object_id === v.object_id && (i === 0 || item.operation_id > v.items[i-1]!.operation_id)) &&
    (v.next_after_operation === null || v.next_after_operation === v.items.at(-1)?.operation_id), "history_page_mismatch"),
]).refine(value => new TextEncoder().encode(JSON.stringify(value)).byteLength <= ANALYTICS_TURN_LIMITS.contextBytes, "limit_exceeded");
