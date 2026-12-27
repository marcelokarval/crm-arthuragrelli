import { z } from "zod";
import { savedViewDefinitionSchema, savedViewSchema } from "./contract";
import { analyticsTimestampSchema } from "../analytics/contract";
import { parseUtcMicroseconds } from "../analytics/time";
import { configurationCatalogRequestSchema } from "../analytics/configuration-catalog-contract";
export const savedViewIdSchema = z.uuid().toLowerCase();
const id = savedViewIdSchema;
const revision = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const operations = z
  .array(z.enum(["update", "revert"]))
  .min(1)
  .max(2)
  .refine((v) => new Set(v).size === v.length);
export const savedViewGrantInputSchema = z
  .strictObject({
    operations,
    valid_from: analyticsTimestampSchema,
    valid_until: analyticsTimestampSchema,
    max_applications: revision,
  })
  .refine(
    (v) => parseUtcMicroseconds(v.valid_until) > parseUtcMicroseconds(v.valid_from),
    "invalid_validity",
  );
export const savedViewMutationSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("create"), definition: savedViewDefinitionSchema }),
  z.strictObject({
    action: z.literal("grant"),
    object_id: id,
    base_revision: revision,
    grant: savedViewGrantInputSchema,
  }),
  z.strictObject({
    action: z.literal("revoke"),
    object_id: id,
    base_revision: revision,
    grant_id: id,
  }),
  z.strictObject({ action: z.literal("delete"), object_id: id, base_revision: revision }),
]);
export const savedViewReceiptSchema = z.strictObject({
  operation_id: id,
  object_id: id,
  action: z.enum(["create", "grant", "revoke", "delete"]),
  revision,
  grant_id: id.nullable(),
});
export const savedViewOperationSchema = z
  .strictObject({
    operation_id: id,
    allocated_view_id: id,
    state: z.enum(["pending", "committed"]),
    content: savedViewMutationSchema,
    receipt: savedViewReceiptSchema.nullable(),
  })
  .superRefine((v, ctx) => {
    const r = v.receipt;
    if (
      (v.state === "committed") !== (r !== null) ||
      (v.content.action !== "create" && v.content.object_id !== v.allocated_view_id) ||
      (r &&
        (r.operation_id !== v.operation_id ||
          r.object_id !== v.allocated_view_id ||
          r.action !== v.content.action ||
          (r.action === "create" || r.action === "delete") !== (r.grant_id === null) ||
          (v.content.action === "revoke" && r.grant_id !== v.content.grant_id)))
    )
      ctx.addIssue({ code: "custom", message: "operation_receipt_mismatch" });
  });
export const savedViewListRequestSchema = configurationCatalogRequestSchema;
export const savedViewListSchema = z.strictObject({
  items: z.array(savedViewSchema).max(50),
  next_after: id.nullable(),
});
export const savedViewOperationsListSchema = z.strictObject({
  items: z.array(savedViewOperationSchema).max(50),
  next_after: id.nullable(),
});
export const savedViewLimitsSchema = z.strictObject({
  configuration_version: z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/),
  max_pending_reservations: revision,
  max_pending_operations: revision,
  max_views: revision,
});
export type SavedViewMutation = z.infer<typeof savedViewMutationSchema>;

export const savedViewGrantSchema = z
  .strictObject({
    grant_id: id,
    object_id: id,
    executor: z.literal("journey_assistant"),
    executor_version: z.literal("journey.assistant.v1"),
    operations,
    valid_from: analyticsTimestampSchema,
    valid_until: analyticsTimestampSchema,
    max_applications: revision,
    consumed: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    state: z.enum(["upcoming", "active", "expired", "revoked"]),
    revoked_at: analyticsTimestampSchema.nullable(),
  })
  .refine(
    (v) =>
      v.consumed <= v.max_applications &&
      parseUtcMicroseconds(v.valid_until) > parseUtcMicroseconds(v.valid_from) &&
      (v.state === "revoked") === (v.revoked_at !== null),
  );
export const savedViewGrantsListSchema = z.strictObject({
  items: z.array(savedViewGrantSchema).max(50),
  next_after: id.nullable(),
});
