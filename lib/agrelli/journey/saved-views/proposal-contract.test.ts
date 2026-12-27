// @vitest-environment node
import { expect, it } from "vitest";
import { createGoldenFixture } from "../analytics/golden-fixture";
import { SAVED_VIEW_CONTRACT_VERSION } from "./contract";
import { savedViewProposalInputSchema } from "./proposal-contract";
const base = { operation: "update", object_id: "30000000-0000-4000-8000-000000000001", base_revision: 1, definition: { contract_version: SAVED_VIEW_CONTRACT_VERSION, kind: "saved_view", name: "Sintética", query: createGoldenFixture().result.run.query } };
it.each(["grant", "issuer", "preview", "manifest", "operation_id", "code"])("rejects model field %s", key => {
  expect(savedViewProposalInputSchema.safeParse({ ...base, [key]: "forged" }).success).toBe(false);
});
it("rejects executable query fields and model definition on revert", () => {
  expect(savedViewProposalInputSchema.safeParse({ ...base, definition: { ...base.definition, query: { ...base.definition.query, sql: "SELECT 1" } } }).success).toBe(false);
  expect(savedViewProposalInputSchema.safeParse({ ...base, operation: "revert", restore_revision: 1 }).success).toBe(false);
});
