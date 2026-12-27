import type { JourneyStorageClient } from "./fact-set-store";

/** Technical execution bounds, not SLA, retention or a global pool configuration. */
export const ANALYTICS_TRANSACTION_LIMITS = Object.freeze({
  checkoutMs: 3000,
  lockMs: 1000,
  statementMs: 10000,
  totalMs: 15000,
  cleanupMs: 1000,
  acquisitions: 8,
});
export interface AnalyticsTransactionConnection extends JourneyStorageClient {
  release(destroy?: boolean): void;
}
export type AnalyticsTransactionOutcome = "not_started" | "rolled_back" | "unknown";
export class AnalyticsTransactionError extends Error {
  readonly code = "unavailable";
  constructor(
    readonly reason: "aborted" | "deadline" | "checkout" | "capacity" | "cleanup" | "closed",
    public outcome: AnalyticsTransactionOutcome = "not_started",
  ) {
    super("unavailable");
    this.name = "AnalyticsTransactionError";
  }
}
export interface AnalyticsFinalStatement {
  /** Fixed server-owned SQL only. Never supplied by a request/model. */
  sql: string;
  values?: unknown[];
  /** Synchronous validation; there is no external await between gate and COMMIT. */
  accept?(result: Awaited<ReturnType<JourneyStorageClient["query"]>>): boolean;
}
export interface AnalyticsTransactionOptions {
  connect(): Promise<AnalyticsTransactionConnection>;
  authorize(): Promise<void>;
  beforeCommit(): Promise<void>;
  finalStatements?: readonly AnalyticsFinalStatement[];
  signal?: AbortSignal;
}
// Includes expired acquisitions until their underlying connect promise settles.
let acquisitions = 0;

export async function analyticsTransaction<T>(
  options: AnalyticsTransactionOptions,
  action: (client: JourneyStorageClient) => Promise<T>,
): Promise<T> {
  const limits = ANALYTICS_TRANSACTION_LIMITS;
  const end = performance.now() + limits.totalMs;
  let closed = false,
    released = false,
    started = false,
    committed = false,
    committing = false;
  let active = false;
  let client: AnalyticsTransactionConnection | undefined;
  let failure: AnalyticsTransactionError | undefined;
  let rejectStop!: (error: AnalyticsTransactionError) => void;
  const stopped = new Promise<never>((_, reject) => {
    rejectStop = reject;
  });
  // Stop can occur before the first race; explicitly observe its rejection.
  void stopped.catch(() => undefined);
  const stop = (reason: "aborted" | "deadline") => {
    if (closed) return;
    closed = true;
    failure = new AnalyticsTransactionError(
      reason,
      started || committing ? "unknown" : "not_started",
    );
    rejectStop(failure);
  };
  const timer = setTimeout(() => stop("deadline"), limits.totalMs);
  const onAbort = () => stop("aborted");
  options.signal?.addEventListener("abort", onAbort, { once: true });
  if (options.signal?.aborted) stop("aborted");
  function assertOpen() {
    if (!closed && performance.now() >= end) stop("deadline");
    if (closed)
      throw (
        failure ?? new AnalyticsTransactionError("closed", committed ? "unknown" : "not_started")
      );
  }
  const release = (destroy: boolean) => {
    if (!client || released) return;
    released = true;
    client.release(destroy);
  };
  async function wait<R>(operation: () => Promise<R>): Promise<R> {
    assertOpen();
    return Promise.race([
      Promise.resolve().then(() => {
        assertOpen();
        return operation();
      }),
      stopped,
    ]);
  }
  async function raw(sql: string, values?: unknown[]) {
    assertOpen();
    if (!client || active) throw new Error("unavailable");
    active = true;
    // Keep active true until the real driver settles, even when the race stops.
    const pending = Promise.resolve().then(() => {
      assertOpen();
      return client!.query(sql, values);
    });
    const settled = pending.finally(() => {
      active = false;
    });
    return Promise.race([settled, stopped]);
  }
  async function settings() {
    const remaining = Math.max(1, Math.floor(end - performance.now()));
    await raw(
      "select set_config('statement_timeout',$1,true),set_config('lock_timeout',$2,true),set_config('idle_in_transaction_session_timeout',$3,true)",
      [
        String(Math.min(limits.statementMs, remaining)),
        String(Math.min(limits.lockMs, remaining)),
        String(remaining),
      ],
    );
  }
  const facade: JourneyStorageClient = {
    query: async (sql, values) => {
      assertOpen();
      await settings();
      assertOpen();
      return raw(sql, values);
    },
  };
  try {
    await wait(options.authorize);
    assertOpen();
    if (acquisitions >= limits.acquisitions) throw new AnalyticsTransactionError("capacity");
    acquisitions++;
    const pending = Promise.resolve()
      .then(options.connect)
      .then(
        (value) => {
          acquisitions--;
          if (closed) {
            value.release();
            return undefined;
          }
          return value;
        },
        (error) => {
          acquisitions--;
          throw error;
        },
      );
    let checkoutTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const checkout = new Promise<never>((_, reject) => {
        checkoutTimer = setTimeout(
          () => reject(new AnalyticsTransactionError("checkout")),
          limits.checkoutMs,
        );
      });
      client = await Promise.race([pending, checkout, stopped]);
      if (!client) throw new AnalyticsTransactionError("checkout");
    } catch (error) {
      // A late checkout is released by the pending continuation, never used.
      closed = true;
      void pending.then(
        (value) => {
          if (value && value !== client) value.release();
        },
        () => undefined,
      );
      throw error;
    } finally {
      if (checkoutTimer) clearTimeout(checkoutTimer);
    }
    assertOpen();
    started = true; // BEGIN outcome may be unknown if transport stops during it.
    await raw("begin isolation level repeatable read");
    await settings();
    await raw("set local role agrelli_worker");
    const result = await wait(() => action(facade));
    await wait(options.beforeCommit);
    await settings();
    for (const statement of options.finalStatements ?? []) {
      const value = await facade.query(statement.sql, statement.values);
      if (statement.accept && statement.accept(value) !== true) throw new Error("unavailable");
    }
    assertOpen();
    committing = true;
    await raw("commit");
    committing = false;
    committed = true;
    closed = true;
    return result;
  } catch (error) {
    closed = true; // Close the facade BEFORE rollback/release; late callbacks cannot reuse it.
    if (client && !released) {
      if (active || committing || committed || performance.now() >= end) {
        if (error instanceof AnalyticsTransactionError) error.outcome = "unknown";
        release(true);
      } else if (started) {
        let cleanupTimer: ReturnType<typeof setTimeout> | undefined;
        try {
          const cleanupBudget = Math.min(limits.cleanupMs, Math.floor(end - performance.now()));
          if (cleanupBudget <= 0) throw new AnalyticsTransactionError("cleanup", "unknown");
          await Promise.race([
            Promise.resolve().then(() => {
              if (performance.now() >= end)
                throw new AnalyticsTransactionError("cleanup", "unknown");
              return client!.query("rollback");
            }),
            new Promise<never>((_, reject) => {
              cleanupTimer = setTimeout(
                () => reject(new AnalyticsTransactionError("cleanup", "unknown")),
                cleanupBudget,
              );
            }),
          ]);
          if (error instanceof AnalyticsTransactionError) error.outcome = "rolled_back";
          release(false);
        } catch {
          if (error instanceof AnalyticsTransactionError) error.outcome = "unknown";
          release(true);
        } finally {
          if (cleanupTimer) clearTimeout(cleanupTimer);
        }
      } else release(false);
    }
    throw error;
  } finally {
    closed = true;
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
    if (client && !released) release(false);
  }
}
