import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  analyticsTransaction,
  AnalyticsTransactionError,
  ANALYTICS_TRANSACTION_LIMITS,
} from "./transaction";
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
};
const flush = async () => {
  for (let i = 0; i < 150; i++) await Promise.resolve();
};
function fixture() {
  const client = {
    query: vi.fn(async (_sql: string, _values?: unknown[]) => ({ rows: [] })),
    release: vi.fn(),
  };
  const options = {
    connect: vi.fn(async () => client),
    authorize: vi.fn(async () => {}),
    beforeCommit: vi.fn(async () => {}),
  };
  return { client, options };
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
it("applies local bounds and final SQL follows guard without another external callback", async () => {
  const f = fixture(),
    sequence: string[] = [];
  f.options.beforeCommit.mockImplementation(async () => {
    sequence.push("guard");
  });
  f.client.query.mockImplementation(async (sql) => {
    sequence.push(sql);
    return { rows: [] };
  });
  expect(
    await analyticsTransaction(
      { ...f.options, finalStatements: [{ sql: "select final_ttl_gate()", accept: () => true }] },
      async (c) => {
        await c.query("select bounded_action()");
        return 42;
      },
    ),
  ).toBe(42);
  expect(sequence.indexOf("guard")).toBeLessThan(sequence.indexOf("select final_ttl_gate()"));
  expect(sequence.slice(sequence.indexOf("select final_ttl_gate()"))).toEqual([
    "select final_ttl_gate()",
    "commit",
  ]);
  expect(
    f.client.query.mock.calls
      .filter((c) => c[0].includes("set_config"))
      .every(
        (c) =>
          Number(c[1]?.[0]) <= 10000 && Number(c[1]?.[1]) <= 1000 && Number(c[1]?.[2]) <= 15000,
      ),
  ).toBe(true);
  expect(f.client.release).toHaveBeenCalledExactlyOnceWith(false);
});
it("timed-out checkout releases late client exactly once and never begins", async () => {
  const f = fixture(),
    connection = deferred<typeof f.client>();
  f.options.connect.mockReturnValue(connection.promise);
  const result = analyticsTransaction(f.options, async () => 1).catch((e) => e);
  await vi.advanceTimersByTimeAsync(3001);
  expect(await result).toMatchObject({ reason: "checkout", outcome: "not_started" });
  connection.resolve(f.client);
  await flush();
  expect(f.client.release).toHaveBeenCalledOnce();
  expect(f.client.query).not.toHaveBeenCalled();
});
it("expired checkout counts toward the cap until resolve or reject", async () => {
  const waits = Array.from({ length: ANALYTICS_TRANSACTION_LIMITS.acquisitions }, () =>
    deferred<ReturnType<typeof fixture>["client"]>(),
  );
  const outcomes = waits.map((w) =>
    analyticsTransaction({ ...fixture().options, connect: () => w.promise }, async () => 0).catch(
      (e) => e,
    ),
  );
  await vi.advanceTimersByTimeAsync(3001);
  expect((await Promise.all(outcomes)).every((e) => e.reason === "checkout")).toBe(true);
  const f = fixture();
  await expect(analyticsTransaction(f.options, async () => 0)).rejects.toMatchObject({
    reason: "capacity",
  });
  expect(f.options.connect).not.toHaveBeenCalled();
  waits.forEach((w) => w.reject(new Error("late pool rejection")));
  await flush();
  expect(await analyticsTransaction(f.options, async () => 1)).toBe(1);
});
it("total deadline covers authorization before acquiring a connection", async () => {
  const f = fixture(),
    auth = deferred<void>();
  f.options.authorize.mockReturnValue(auth.promise);
  const result = analyticsTransaction(f.options, async () => 1).catch((e) => e);
  await vi.advanceTimersByTimeAsync(15001);
  expect(await result).toMatchObject({ reason: "deadline", outcome: "not_started" });
  auth.resolve();
  await flush();
  expect(f.options.connect).not.toHaveBeenCalled();
});
it("abort closes facade before rollback; delayed action cannot use the released client", async () => {
  const f = fixture(),
    controller = new AbortController(),
    pause = deferred<void>();
  let facade: Parameters<Parameters<typeof analyticsTransaction>[1]>[0] | undefined;
  const result = analyticsTransaction({ ...f.options, signal: controller.signal }, async (c) => {
    facade = c;
    await pause.promise;
    await c.query("select late_write()");
  }).catch((e) => e);
  await flush();
  controller.abort();
  const error = await result;
  expect(error).toMatchObject({ reason: "aborted", outcome: "rolled_back" });
  expect(f.client.query).toHaveBeenLastCalledWith("rollback");
  expect(f.client.release).toHaveBeenCalledExactlyOnceWith(false);
  pause.resolve();
  await flush();
  await expect(facade!.query("select later()")).rejects.toBeInstanceOf(AnalyticsTransactionError);
  expect(f.client.query.mock.calls.some((c) => c[0].includes("late"))).toBe(false);
});
it("deadline during active BEGIN destroys checkout and blocks late action", async () => {
  const f = fixture(),
    begin = deferred<{ rows: [] }>(),
    action = vi.fn(async () => 1);
  f.client.query.mockImplementation((sql) =>
    sql.startsWith("begin") ? begin.promise : Promise.resolve({ rows: [] }),
  );
  const result = analyticsTransaction(f.options, action).catch((e) => e);
  await vi.advanceTimersByTimeAsync(15001);
  expect(await result).toMatchObject({ reason: "deadline", outcome: "unknown" });
  expect(f.client.release).toHaveBeenCalledExactlyOnceWith(true);
  begin.resolve({ rows: [] });
  await flush();
  expect(action).not.toHaveBeenCalled();
  expect(f.client.query).toHaveBeenCalledTimes(1);
});
it("rollback failure or cleanup timeout destroys rather than recycles connection", async () => {
  for (const mode of ["reject", "timeout"]) {
    const f = fixture(),
      cleanup = deferred<{ rows: [] }>();
    f.client.query.mockImplementation(async (sql) => {
      if (sql === "rollback") {
        if (mode === "reject") throw new Error("broken");
        return cleanup.promise;
      }
      return { rows: [] };
    });
    const original = new Error("conversation_conflict");
    const result = analyticsTransaction(f.options, async () => {
      throw original;
    }).catch((e) => e);
    await flush();
    if (mode === "timeout") await vi.advanceTimersByTimeAsync(1001);
    expect(await result).toBe(original);
    expect(f.client.release).toHaveBeenCalledExactlyOnceWith(true);
    cleanup.resolve({ rows: [] });
    await flush();
  }
});
it("abort during COMMIT reports unknown outcome and never claims rollback", async () => {
  const f = fixture(),
    commit = deferred<{ rows: [] }>(),
    controller = new AbortController();
  f.client.query.mockImplementation((sql) =>
    sql === "commit" ? commit.promise : Promise.resolve({ rows: [] }),
  );
  const result = analyticsTransaction(
    { ...f.options, signal: controller.signal },
    async () => 42,
  ).catch((e) => e);
  await flush();
  expect(f.client.query).toHaveBeenLastCalledWith("commit", undefined);
  controller.abort();
  expect(await result).toMatchObject({ reason: "aborted", outcome: "unknown" });
  expect(f.client.release).toHaveBeenCalledExactlyOnceWith(true);
  expect(f.client.query.mock.calls.some((c) => c[0] === "rollback")).toBe(false);
  commit.resolve({ rows: [] });
  await flush();
});
it("late guard cannot commit after deadline and successful facade also stays closed", async () => {
  const f = fixture(),
    guard = deferred<void>();
  f.options.beforeCommit.mockReturnValue(guard.promise);
  const result = analyticsTransaction(f.options, async () => 1).catch((e) => e);
  await vi.advanceTimersByTimeAsync(15001);
  expect(await result).toMatchObject({ reason: "deadline" });
  guard.resolve();
  await flush();
  expect(f.client.query.mock.calls.some((c) => c[0] === "commit")).toBe(false);
  expect(f.client.release).toHaveBeenCalledExactlyOnceWith(true);
  const g = fixture();
  let facade: Parameters<Parameters<typeof analyticsTransaction>[1]>[0] | undefined;
  await analyticsTransaction(g.options, async (c) => {
    facade = c;
  });
  const calls = g.client.query.mock.calls.length;
  await expect(facade!.query("select late()")).rejects.toBeInstanceOf(AnalyticsTransactionError);
  expect(g.client.query).toHaveBeenCalledTimes(calls);
});
it("cleanup uses only remaining total budget after an action fails at 14950ms", async () => {
  const f = fixture(),
    action = deferred<void>(),
    cleanup = deferred<{ rows: [] }>();
  f.client.query.mockImplementation((sql) =>
    sql === "rollback" ? cleanup.promise : Promise.resolve({ rows: [] }),
  );
  const original = new Error("conversation_conflict");
  let finished = false;
  const result = analyticsTransaction(f.options, async () => {
    await action.promise;
    throw original;
  })
    .catch((error) => error)
    .finally(() => {
      finished = true;
    });
  await vi.advanceTimersByTimeAsync(14950);
  action.resolve();
  await flush();
  expect(f.client.query).toHaveBeenLastCalledWith("rollback");
  await vi.advanceTimersByTimeAsync(49);
  expect(finished).toBe(false);
  expect(f.client.release).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(finished).toBe(true);
  expect(await result).toBe(original);
  expect(f.client.release).toHaveBeenCalledExactlyOnceWith(true);
  cleanup.resolve({ rows: [] });
  await flush();
  expect(f.client.release).toHaveBeenCalledOnce();
});
