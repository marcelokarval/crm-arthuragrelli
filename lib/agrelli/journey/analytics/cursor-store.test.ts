import { expect, it, vi } from "vitest";
import { createJourneyCursor, readJourneyCursor, type JourneyCursorBinding } from "./cursor-store";
import { createGoldenFixture } from "./golden-fixture";
import { createHash } from "node:crypto";
const run = createGoldenFixture().result.run;
const binding: JourneyCursorBinding = {
  run_id: run.run_id,
  fact_set_id: run.inputs.fact_set_id,
  fact_digest: run.inputs.digest,
  result_digest: run.result_digest,
  view: "episodes",
  selection_digest: "a".repeat(64),
  episode_id: null,
  ordering_version: "journey.keyset.v1",
  limit: 20,
};
it("stores only random handle hash and sends full selection binding", async () => {
  const query = vi.fn(async (sql: string) => ({
    rows: sql.includes("check_cursor_live_v1")
      ? [{ valid: true }]
      : sql.includes("create_cursor")
      ? [{ result: { expires_at: "2026-01-01T01:00:00.000001Z" } }]
      : sql.includes("read_cursor")
        ? [{ result: { last_key: ["x"], expires_at: "2026-01-01T01:00:00.000001Z" } }]
        : [],
  }));
  const dependencies = {
    authorize: async () => ({ organization_id: run.organization_id }),
    connect: async () => ({ query, release() {} }),
  };
  const a = await createJourneyCursor(binding, ["x"], dependencies),
    b = await createJourneyCursor(binding, ["x"], dependencies);
  expect(a.cursor).not.toBe(b.cursor);
  expect(a.cursor).toHaveLength(43);
  const calls = query.mock.calls as unknown as [string, unknown[]][];
  const create = calls.find(([sql]) => sql.includes("create_cursor"))!;
  expect(create[1][1]).toBe(createHash("sha256").update(a.cursor).digest("hex"));
  expect(JSON.stringify(create)).not.toContain(a.cursor);
  const gate = calls.find(([sql]) => sql.includes("check_cursor_live_v1"))!;
  expect(gate[1]).toEqual([
    run.organization_id,
    createHash("sha256").update(a.cursor).digest("hex"),
    JSON.stringify(binding),
  ]);
  expect(JSON.stringify(gate)).not.toContain(a.cursor);
  expect(calls.findIndex(([sql]) => sql.includes("check_cursor_live_v1"))).toBeLessThan(
    calls.findIndex(([sql]) => sql === "commit"),
  );
  expect(await readJourneyCursor(a.cursor, binding, dependencies)).toMatchObject({
    last_key: ["x"],
  });
  await expect(readJourneyCursor("forged", binding, dependencies)).rejects.toThrow(
    "invalid_cursor",
  );
});

it.each(["create", "read"] as const)("refuses %s when the final cursor gate is false", async (operation) => {
  const query = vi.fn(async (sql: string) => ({
    rows: sql.includes("check_cursor_live_v1")
      ? [{ valid: false }]
      : sql.includes("create_cursor")
        ? [{ result: { expires_at: "2026-01-01T01:00:00.000001Z" } }]
        : sql.includes("read_cursor")
          ? [{ result: { last_key: ["x"], expires_at: "2026-01-01T01:00:00.000001Z" } }]
          : [],
  }));
  const dependencies = {
    authorize: async () => ({ organization_id: run.organization_id }),
    connect: async () => ({ query, release() {} }),
  };
  const result = operation === "create"
    ? createJourneyCursor(binding, ["x"], dependencies)
    : readJourneyCursor(Buffer.alloc(32, 1).toString("base64url"), binding, dependencies);
  await expect(result).rejects.toThrow("unavailable");
  const statements = query.mock.calls.map(([sql]) => sql);
  expect(statements.some((sql) => sql.includes("check_cursor_live_v1"))).toBe(true);
  expect(statements).toContain("rollback");
  expect(statements).not.toContain("commit");
});
