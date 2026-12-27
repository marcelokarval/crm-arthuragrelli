// @vitest-environment node
import { expect, it, vi } from "vitest";
import { createSavedViewStore } from "./store";
const identity = {
  organization_id: "10000000-0000-4000-8000-000000000001",
  actor_id: "10000000-0000-4000-8000-000000000002",
  session_id: "10000000-0000-4000-8000-000000000003",
};
const limits = {
  configuration_version: "fixture.v1",
  max_pending_reservations: 1,
  max_pending_operations: 2,
  max_views: 3,
};
function setup() {
  const client = {
    query: vi.fn(async (sql: string) => ({
      rows: sql.includes("saved_view_read")
        ? [{ result: limits }]
        : sql.includes("saved_view_final")
          ? [{ result: true }]
          : [],
    })),
    release: vi.fn(),
  };
  const freshHuman = vi.fn(async () => identity);
  return {
    client,
    freshHuman,
    store: createSavedViewStore({ freshHuman, connect: async () => client }),
  };
}
it("human fresh/final precede final SQL and commit, no T09 issuer", async () => {
  const f = setup();
  expect(await f.store.readLimits()).toEqual(limits);
  expect(f.freshHuman).toHaveBeenCalledTimes(2);
  const calls = f.client.query.mock.calls.map((c) => c[0]);
  expect(calls.findIndex((s) => s.includes("saved_view_final"))).toBeLessThan(
    calls.indexOf("commit"),
  );
  expect(f.freshHuman.mock.invocationCallOrder[1]).toBeLessThan(
    f.client.query.mock.invocationCallOrder[
      calls.findIndex((s) => s.includes("saved_view_final"))
    ]!,
  );
});
it("auth failure rolls back and unknown SQL error is masked", async () => {
  const f = setup();
  f.freshHuman.mockRejectedValueOnce(new Error("forbidden"));
  await expect(f.store.readLimits()).rejects.toThrow("forbidden");
  expect(f.client.query).not.toHaveBeenCalled();
  const g = setup();
  g.client.query.mockImplementation(async (sql) => {
    if (sql.includes("saved_view_read")) throw new Error("private payload");
    return { rows: [] };
  });
  await expect(g.store.readLimits()).rejects.toThrow(/^unavailable$/);
  expect(g.client.query).toHaveBeenLastCalledWith("rollback");
});
it("changed identity or false final gate never commits", async () => {
  const f = setup();
  f.freshHuman
    .mockResolvedValueOnce(identity)
    .mockResolvedValueOnce({ ...identity, session_id: "20000000-0000-4000-8000-000000000001" });
  await expect(f.store.readLimits()).rejects.toThrow("forbidden");
  expect(f.client.query.mock.calls.some((c) => c[0] === "commit")).toBe(false);
  const g = setup();
  g.client.query.mockImplementation(async (sql) => ({
    rows: sql.includes("saved_view_read")
      ? [{ result: limits }]
      : sql.includes("saved_view_final")
        ? [{ result: false }]
        : [],
  }));
  await expect(g.store.readLimits()).rejects.toThrow("unavailable");
  expect(g.client.query.mock.calls.some((c) => c[0] === "commit")).toBe(false);
});

it("response oversized retains limit_exceeded for explicit smaller page; missing payload unavailable", async () => {
  for (const [payload, code] of [
    [{ items: ["x".repeat(250001)], next_after: null }, "limit_exceeded"],
    [undefined, "unavailable"],
  ] as const) {
    const f = setup();
    f.client.query.mockImplementation(
      async (sql) =>
        ({ rows: sql.includes("saved_view_read") ? [{ result: payload }] : [] }) as never,
    );
    await expect(f.store.list("views", { limit: 50, after: null })).rejects.toThrow(code);
    expect(f.client.query.mock.calls.some((c) => c[0] === "commit")).toBe(false);
  }
});
