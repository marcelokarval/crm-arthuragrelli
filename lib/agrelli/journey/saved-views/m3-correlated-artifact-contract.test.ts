// @vitest-environment node
import { expect, it } from "vitest";
import { createGoldenFixture } from "../analytics/golden-fixture";
import { savedViewM3CorrelatedArtifactEnvelopeSchema as schema } from "./m3-correlated-artifact-contract";
import { SAVED_VIEW_M3_VERSION as version } from "./m3-selection-contract";

const id = (n: number) => `30000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
function envelope() {
  const selection = { object_id: id(1), base_revision: 2 };
  const item = {
    context_run_id: id(2), turn_id: id(3), server_call_id: id(4), tool_slot: 0,
    selection,
    artifact: { contract_version: version, kind: "unavailable", selection, code: "unavailable" },
  };
  return { contract_version: version, context_run_id: id(2), turn_id: id(3), selection, artifacts: [item] };
}

it("accepts ordered gaps occupied by analytical calls, including the last slot", () => {
  const value = envelope(), first = value.artifacts[0]!;
  value.artifacts.push({ ...first, server_call_id: id(5), tool_slot: 23 });
  expect(schema.safeParse(value).success).toBe(true);
});

it.each(["context_run_id", "turn_id", "server_call_id", "tool_slot"] as const)(
  "rejects divergent or duplicate correlation: %s", (field) => {
    const value = envelope(), first = value.artifacts[0]!;
    const second = { ...first, server_call_id: id(5), tool_slot: 1 };
    if (field === "tool_slot") second.tool_slot = first.tool_slot;
    else second[field] = field === "server_call_id" ? first.server_call_id : id(9);
    value.artifacts.push(second);
    expect(schema.safeParse(value).success).toBe(false);
  },
);

it("rejects descending slots, invalid slots and more than the tool budget", () => {
  const value = envelope(), first = value.artifacts[0]!;
  expect(schema.safeParse({ ...value, artifacts: [{ ...first, tool_slot: 2 }, { ...first, server_call_id: id(5), tool_slot: 1 }] }).success).toBe(false);
  for (const tool_slot of [-1, 24, 1.5])
    expect(schema.safeParse({ ...value, artifacts: [{ ...first, tool_slot }] }).success).toBe(false);
  expect(schema.safeParse({ ...value, artifacts: Array.from({ length: 25 }, (_, n) => ({ ...first, server_call_id: id(n + 10), tool_slot: n })) }).success).toBe(false);
});

it("binds both envelope and artifact to the exact selected object and revision", () => {
  const value = envelope(), first = value.artifacts[0]!;
  for (const selection of [null, { object_id: id(9), base_revision: 2 }, { object_id: id(1), base_revision: 3 }]) {
    expect(schema.safeParse({ ...value, selection }).success).toBe(false);
    expect(schema.safeParse({ ...value, artifacts: [{ ...first, artifact: { ...first.artifact, selection } }] }).success).toBe(false);
  }
  expect(schema.safeParse({ ...value, selection: null, artifacts: [{ ...first, selection: null, artifact: { ...first.artifact, selection: null, code: "selection_required" } }] }).success).toBe(true);
});

it("binds changed receipts to the original selection rather than the new revision", () => {
  const value = envelope(), first = value.artifacts[0]!;
  const definition = { contract_version: "journey.saved-view.v1", kind: "saved_view", name: "Antes", query: createGoldenFixture().result.run.query };
  const artifact = {
    contract_version: version, kind: "changed",
    receipt: { operation_id: id(6), object_id: id(1), action: "update", base_revision: 2, revision: 3, restore_revision: null, committed_at: "2026-10-03T00:00:00.000001Z" },
    diff: { before: { object_id: id(1), revision: 2, definition }, after: { object_id: id(1), revision: 3, definition: { ...definition, name: "Depois" } }, changed_fields: ["name"] },
  };
  expect(schema.safeParse({ ...value, artifacts: [{ ...first, artifact }] }).success).toBe(true);
  expect(schema.safeParse({ ...value, selection: { ...value.selection, base_revision: 3 }, artifacts: [{ ...first, selection: { ...value.selection, base_revision: 3 }, artifact }] }).success).toBe(false);
});

it.each(["organization_id", "owner_user_id", "issued_session_id", "grant_id", "manifest", "continuation"])(
  "rejects injected authority %s at both public levels", (field) => {
    const value = envelope();
    expect(schema.safeParse({ ...value, [field]: id(8) }).success).toBe(false);
    expect(schema.safeParse({ ...value, artifacts: [{ ...value.artifacts[0]!, [field]: id(8) }] }).success).toBe(false);
  },
);

it("enforces the complete UTF8 envelope budget", () => {
  const value = envelope();
  const definition = { contract_version: "journey.saved-view.v1", kind: "saved_view", name: "Antes", query: createGoldenFixture().result.run.query };
  const predicate = { field: "campaign.reference", operator: "eq", value: "a".repeat(64), key_version: "v".repeat(80), provenance: "client_declared" };
  definition.query = { ...definition.query, filters: Array.from({ length: 12 }, () => ({ scope: "entry", correlation: "same_arrival_snapshot", predicates: Array.from({ length: 8 }, () => predicate) })) } as typeof definition.query;
  const artifact = { contract_version: version, kind: "proposal", persistence: "transient", application: "not_applied", selection: value.selection, before: { object_id: id(1), revision: 2, definition }, proposed_definition: { ...definition, name: "Depois" }, changed_fields: ["name"] };
  const large = { ...value, artifacts: Array.from({ length: 24 }, (_, n) => ({ ...value.artifacts[0]!, server_call_id: id(n + 10), tool_slot: n, artifact })) };
  expect(schema.safeParse({ ...large, artifacts: large.artifacts.slice(0, 1) }).success).toBe(true);
  expect(new TextEncoder().encode(JSON.stringify(large)).byteLength).toBeGreaterThan(250000);
  expect(schema.safeParse(large).success).toBe(false);
});
