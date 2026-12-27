// @vitest-environment node
import { expect, it } from "vitest";
import {
  savedViewMutationSchema,
  savedViewGrantInputSchema,
  savedViewLimitsSchema,
} from "./store-contract";
it("grant e limites são explícitos, sem defaults ou autoridade cliente", () => {
  expect(savedViewGrantInputSchema.safeParse({}).success).toBe(false);
  expect(savedViewLimitsSchema.safeParse({}).success).toBe(false);
  const grant = {
    operations: ["update"],
    valid_from: "2026-01-01T00:00:00Z",
    valid_until: "2027-01-01T00:00:00Z",
    max_applications: 1,
  };
  expect(savedViewGrantInputSchema.safeParse(grant).success).toBe(true);
  for (const value of [
    { ...grant, operations: ["update", "update"] },
    { ...grant, valid_until: grant.valid_from },
    { ...grant, executor: "journey_assistant" },
    { ...grant, max_applications: 0 },
  ])
    expect(savedViewGrantInputSchema.safeParse(value).success).toBe(false);
  expect(
    savedViewMutationSchema.safeParse({
      action: "update",
      object_id: crypto.randomUUID(),
      base_revision: 1,
    }).success,
  ).toBe(false);
});

it("recibo não pode trocar objeto/operação/ação/grant", async () => {
  const { savedViewOperationSchema } = await import("./store-contract");
  const object = "10000000-0000-4000-8000-000000000001",
    operation = "10000000-0000-4000-8000-000000000002",
    grant = "10000000-0000-4000-8000-000000000003";
  const value = {
    operation_id: operation,
    allocated_view_id: object,
    state: "committed",
    content: { action: "revoke", object_id: object, base_revision: 1, grant_id: grant },
    receipt: {
      operation_id: operation,
      object_id: object,
      action: "revoke",
      revision: 1,
      grant_id: grant,
    },
  };
  expect(savedViewOperationSchema.safeParse(value).success).toBe(true);
  for (const receipt of [
    { ...value.receipt, operation_id: object },
    { ...value.receipt, object_id: operation },
    { ...value.receipt, action: "create" },
    { ...value.receipt, grant_id: null },
    { ...value.receipt, grant_id: operation },
  ])
    expect(savedViewOperationSchema.safeParse({ ...value, receipt }).success).toBe(false);
  expect(
    savedViewOperationSchema.safeParse({ ...value, allocated_view_id: operation }).success,
  ).toBe(false);
});
