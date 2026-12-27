import { expect, it } from "vitest";
import { savedViewHttpRequestSchema, savedViewHttpResponseSchema } from "./http-contract";
const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
it("rejects supplied authority, unknown operations and invalid pagination", () => {
  for (const value of [
    { operation: "capabilities", actor_id: id },
    { operation: "apply" },
    { operation: "list", view: "views", request: { limit: 51, after: null } },
    {
      operation: "commit",
      operation_id: id,
      content: { action: "delete", object_id: id, base_revision: 1, owner_user_id: id },
    },
  ])
    expect(savedViewHttpRequestSchema.safeParse(value).success).toBe(false);
});
it("canonicalizes operation, object and pagination UUIDs", () => {
  expect(
    savedViewHttpRequestSchema.parse({
      operation: "grants",
      object_id: id.toUpperCase(),
      request: { limit: 1, after: id.toUpperCase() },
    }),
  ).toEqual({ operation: "grants", object_id: id, request: { limit: 1, after: id } });
});
it("checks response discrimination and impossible operation receipts", () => {
  expect(
    savedViewHttpResponseSchema.safeParse({
      operation: "capabilities",
      value: { application: "available" },
    }).success,
  ).toBe(false);
  expect(
    savedViewHttpResponseSchema.safeParse({
      operation: "read",
      view: "operation",
      value: {
        operation_id: id,
        allocated_view_id: id,
        state: "pending",
        content: { action: "delete", object_id: id, base_revision: 1 },
        receipt: { operation_id: id, object_id: id, action: "delete", revision: 2, grant_id: null },
      },
    }).success,
  ).toBe(false);
});
