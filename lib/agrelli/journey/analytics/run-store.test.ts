import { expect, it, vi } from "vitest";
import {
  journeyStorageTransaction,
  type JourneyStorageDependencies,
  readJourneyRun,
  replayJourneyRun,
} from "./run-store";
import { createGoldenFixture } from "./golden-fixture";
const result = createGoldenFixture().result;
function deps() {
  const client = {
    query: vi.fn(
      async (_sql: string, _values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> => ({
        rows: [],
      }),
    ),
    release: vi.fn(),
  };
  const dependencies = {
    authorize: vi.fn(async (): Promise<{ organization_id: string } | null> => ({
      organization_id: result.run.organization_id,
    })),
    connect: vi.fn(async () => client),
  } satisfies JourneyStorageDependencies;
  return { client, dependencies };
}
it("revalidates every operation and owns dedicated RR lifecycle", async () => {
  const d = deps();
  await journeyStorageTransaction(d.dependencies, async () => 42);
  await journeyStorageTransaction(d.dependencies, async () => 43);
  expect(d.dependencies.authorize).toHaveBeenCalledTimes(4);
  expect(
    d.client.query.mock.calls.map((c) => c[0]).filter((sql) => !sql.includes("set_config")),
  ).toEqual([
    "begin isolation level repeatable read",
    "set local role agrelli_worker",
    "commit",
    "begin isolation level repeatable read",
    "set local role agrelli_worker",
    "commit",
  ]);
  expect(d.client.release).toHaveBeenCalledTimes(2);
});
it("denial never acquires connection and failure rolls back without leaking SQL errors", async () => {
  const d = deps();
  d.dependencies.authorize.mockResolvedValueOnce(null);
  await expect(journeyStorageTransaction(d.dependencies, async () => 1)).rejects.toThrow(
    "forbidden",
  );
  expect(d.dependencies.connect).not.toHaveBeenCalled();
  await expect(
    journeyStorageTransaction(d.dependencies, async () => {
      throw new Error("sensitive SQL details");
    }),
  ).rejects.toThrow("unavailable");
  expect(d.client.query).toHaveBeenLastCalledWith("rollback");
  expect(d.client.release).toHaveBeenCalledOnce();
});
it("read and replay reject engines not explicitly executable", async () => {
  const d = deps();
  d.client.query.mockImplementation(
    async (sql?: string) =>
      ({
        rows: sql?.includes("read_run_context")
          ? [{ result: { result, configuration: {} } }]
          : sql?.includes("read_run_v1")
            ? [{ result }]
            : [],
      }) as never,
  );
  await expect(readJourneyRun(result.run.run_id, d.dependencies)).rejects.toThrow("unavailable");
  await expect(replayJourneyRun(result.run.run_id, d.dependencies)).rejects.toThrow("unavailable");
});
it("fresh denial prevents semantic gates and commit after the action", async () => {
  const d = deps();
  d.dependencies.authorize
    .mockResolvedValueOnce({ organization_id: result.run.organization_id })
    .mockResolvedValueOnce(null);
  await expect(
    journeyStorageTransaction(d.dependencies, async (_c, _org, retention) => {
      retention.retainRun(result.run);
    }),
  ).rejects.toThrow("forbidden");
  expect(
    d.client.query.mock.calls.some(([sql]) => sql.includes("read_run_v1") || sql === "commit"),
  ).toBe(false);
  expect(d.client.query).toHaveBeenLastCalledWith("rollback");
});
it("run gate executes after fresh guard and altered digest fails closed", async () => {
  const d = deps();
  const order: string[] = [];
  d.dependencies.authorize.mockImplementation(async () => {
    order.push("guard");
    return { organization_id: result.run.organization_id };
  });
  d.client.query.mockImplementation(async (sql) => {
    order.push(sql);
    return {
      rows:
        sql ===
        "select agrelli_journey.check_run_live_v1($1::uuid,$2::uuid,$3::uuid,$4::text,$5::text) valid"
          ? [{ valid: false }]
          : [],
    };
  });
  await expect(
    journeyStorageTransaction(d.dependencies, async (_c, _org, retention) =>
      retention.retainRun(result.run),
    ),
  ).rejects.toThrow("unavailable");
  const gate = order.findIndex(
    (s) =>
      s ===
      "select agrelli_journey.check_run_live_v1($1::uuid,$2::uuid,$3::uuid,$4::text,$5::text) valid",
  );
  expect(gate).toBeGreaterThanOrEqual(0);
  expect(d.client.query).toHaveBeenLastCalledWith("rollback");
  expect(order.slice(0, gate).filter((s) => s === "guard")).toHaveLength(2);
  expect(order).not.toContain("commit");
});
it("already aborted transport signal never acquires and retains outcome metadata", async () => {
  const d = deps();
  const controller = new AbortController();
  controller.abort();
  await expect(
    journeyStorageTransaction({ ...d.dependencies, signal: controller.signal }, async () => 0),
  ).rejects.toMatchObject({ reason: "aborted", outcome: "not_started" });
  expect(d.dependencies.connect).not.toHaveBeenCalled();
});
