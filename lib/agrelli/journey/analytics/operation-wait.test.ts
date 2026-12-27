import { describe, expect, it, vi } from "vitest";
import { awaitAnalyticsOperation } from "./operation-wait";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("awaitAnalyticsOperation", () => {
  it("does not start an operation when already aborted", async () => {
    const controller = new AbortController();
    const operation = vi.fn().mockResolvedValue(1);
    controller.abort();

    await expect(awaitAnalyticsOperation(controller.signal, operation)).rejects.toThrow(
      "unavailable",
    );
    expect(operation).not.toHaveBeenCalled();
  });

  it("does not start an operation when aborted before its scheduled start", async () => {
    const controller = new AbortController();
    const operation = vi.fn().mockResolvedValue(1);
    const result = awaitAnalyticsOperation(controller.signal, operation);
    controller.abort();

    await expect(result).rejects.toThrow("unavailable");
    expect(operation).not.toHaveBeenCalled();
  });

  it("observes a late rejection and removes the abort listener", async () => {
    const controller = new AbortController();
    const pending = deferred<number>();
    const add = vi.spyOn(controller.signal, "addEventListener");
    const remove = vi.spyOn(controller.signal, "removeEventListener");
    const result = awaitAnalyticsOperation(controller.signal, () => pending.promise);
    await Promise.resolve();
    controller.abort();

    await expect(result).rejects.toThrow("unavailable");
    pending.reject(new Error("late synthetic failure"));
    await Promise.resolve();
    await Promise.resolve();

    expect(remove).toHaveBeenCalledWith("abort", add.mock.calls[0]![1]);
  });

  it("removes the abort listener after success", async () => {
    const controller = new AbortController();
    const add = vi.spyOn(controller.signal, "addEventListener");
    const remove = vi.spyOn(controller.signal, "removeEventListener");

    await expect(awaitAnalyticsOperation(controller.signal, async () => 7)).resolves.toBe(7);

    expect(remove).toHaveBeenCalledWith("abort", add.mock.calls[0]![1]);
  });

  it("preserves an operation error observed before abort", async () => {
    const controller = new AbortController();
    const error = new Error("original synthetic failure");

    await expect(awaitAnalyticsOperation(controller.signal, async () => Promise.reject(error))).rejects.toBe(
      error,
    );
    controller.abort();
  });
});
