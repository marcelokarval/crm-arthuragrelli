import { z } from "zod";
import { savedViewSchema } from "./contract";
import { savedViewM3HistoryRequestSchema, savedViewM3HistoryPageSchema } from "./m3-artifact-contract";
import {
  savedViewIdSchema as id,
  savedViewListRequestSchema,
  savedViewListSchema,
  savedViewOperationsListSchema,
  savedViewGrantsListSchema,
  savedViewLimitsSchema,
  savedViewMutationSchema,
  savedViewOperationSchema,
  savedViewReceiptSchema,
} from "./store-contract";

// Browser-safe transport only. Authority is supplied by the current server session.
const page = savedViewListRequestSchema.transform((v) => ({
  ...v,
  after: v.after?.toLowerCase() ?? null,
}));
export const savedViewHttpRequestSchema = z.discriminatedUnion("operation", [
  z.strictObject({
    operation: z.literal("list"),
    view: z.enum(["views", "pending"]),
    request: page,
  }),
  z.strictObject({ operation: z.literal("grants"), object_id: id, request: page }),
  z.strictObject({ operation: z.literal("read"), view: z.enum(["view", "operation"]), id }),
  z.strictObject({ operation: z.literal("limits") }),
  z.strictObject({ operation: z.literal("capabilities") }),
  z.strictObject({ operation: z.literal("m3_history"), request: savedViewM3HistoryRequestSchema.options[0] }),
  z.strictObject({ operation: z.literal("issue"), content: savedViewMutationSchema }),
  z.strictObject({
    operation: z.literal("commit"),
    operation_id: id,
    content: savedViewMutationSchema,
  }),
  z.strictObject({ operation: z.literal("discard"), operation_id: id }),
]);
export const savedViewHttpResponseSchema = z.union([
  z.strictObject({
    operation: z.literal("list"),
    view: z.literal("views"),
    value: savedViewListSchema,
  }),
  z.strictObject({
    operation: z.literal("list"),
    view: z.literal("pending"),
    value: savedViewOperationsListSchema,
  }),
  z.strictObject({
    operation: z.literal("grants"),
    object_id: id,
    value: savedViewGrantsListSchema,
  }),
  z.strictObject({ operation: z.literal("read"), view: z.literal("view"), value: savedViewSchema }),
  z.strictObject({
    operation: z.literal("read"),
    view: z.literal("operation"),
    value: savedViewOperationSchema,
  }),
  z.strictObject({ operation: z.literal("limits"), value: savedViewLimitsSchema }),
  z.strictObject({ operation: z.literal("m3_history"), value: savedViewM3HistoryPageSchema }),
  z.strictObject({
    operation: z.literal("capabilities"),
    value: z.strictObject({ application: z.literal("unavailable") }),
  }),
  z.strictObject({ operation: z.literal("issue"), value: savedViewOperationSchema }),
  z.strictObject({ operation: z.literal("commit"), value: savedViewReceiptSchema }),
  z.strictObject({
    operation: z.literal("discard"),
    value: z.strictObject({ operation_id: id, state: z.literal("discarded") }),
  }),
]);
export type SavedViewHttpRequest = z.infer<typeof savedViewHttpRequestSchema>;
export type SavedViewHttpResponse = z.infer<typeof savedViewHttpResponseSchema>;
