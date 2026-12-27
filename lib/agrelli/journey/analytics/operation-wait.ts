/** Logical deadline: observe late rejection, remove listeners on every exit,
 * and never resume the caller after abort. This does not cancel external work. */
export function awaitAnalyticsOperation<T>(
  signal: AbortSignal,
  operation: () => Promise<T>,
): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error("unavailable"));
  return new Promise<T>((resolve, reject) => {
    const cleanup = () => signal.removeEventListener("abort", aborted);
    const aborted = () => {
      cleanup();
      reject(new Error("unavailable"));
    };
    signal.addEventListener("abort", aborted, { once: true });
    Promise.resolve()
      .then(() => {
        signal.throwIfAborted();
        return operation();
      })
      .then(
        (value) => {
          cleanup();
          if (signal.aborted) reject(new Error("unavailable"));
          else resolve(value);
        },
        (error) => {
          cleanup();
          reject(error);
        },
      );
  });
}
