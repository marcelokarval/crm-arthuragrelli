import { z } from "zod";
import {
  savedViewHttpRequestSchema,
  savedViewHttpResponseSchema,
  type SavedViewHttpRequest,
  type SavedViewHttpResponse,
} from "@/lib/agrelli/journey/saved-views/http-contract";
import { awaitAnalyticsOperation } from "@/lib/agrelli/journey/analytics/operation-wait";
import type {
  SavedViewsAdapter,
  SavedViewResponse,
  SavedViewsScope,
} from "./analytics-saved-views";
import type { savedViewLimitsSchema } from "@/lib/agrelli/journey/saved-views/store-contract";
import { SAVED_VIEW_M3_VERSION } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
import type { savedViewM3HistoryPageSchema } from "@/lib/agrelli/journey/saved-views/m3-artifact-contract";

const endpoint = "/api/v1/acquisition/journey/saved-views";
const responseBytes = 250_000;
const bodyBytes = 65_536;
const errors = z.enum([
  "forbidden",
  "not_found",
  "invalid_query",
  "unavailable",
  "operation_conflict",
  "version_conflict",
  "limit_exceeded",
  "grant_expired",
]);
const errorEnvelope = z.strictObject({
  error: z.strictObject({ code: z.string(), message: z.string(), details: z.unknown().optional() }),
});
const successEnvelope = z.strictObject({
  data: savedViewHttpResponseSchema,
  meta: z.record(z.string(), z.unknown()).optional(),
});
const scopeSchema = z.strictObject({
  organizationId: z.uuid().toLowerCase(),
  ownerId: z.uuid().toLowerCase(),
});
const unavailable = { ok: false, code: "unavailable" } as const;
const invalid = { ok: false, code: "invalid_query" } as const;
type CorrelatedResponse<T> = SavedViewResponse<T> & { requestId?: string };
type CorrelatedAdapter = {
  [Method in keyof SavedViewsAdapter]: SavedViewsAdapter[Method] extends (
    ...args: infer Args
  ) => Promise<infer Response>
    ? (...args: Args) => Promise<Response & { requestId?: string }>
    : never;
};
export type AnalyticsSavedViewsClient = CorrelatedAdapter & {
  capabilities(signal: AbortSignal): Promise<CorrelatedResponse<{ application: "unavailable" }>>;
  limits(signal: AbortSignal): Promise<CorrelatedResponse<z.infer<typeof savedViewLimitsSchema>>>;
  m3History(objectId: string, afterRevision: number | null, signal: AbortSignal): Promise<CorrelatedResponse<z.infer<typeof savedViewM3HistoryPageSchema>>>;
};
export function isSavedViewsAbort(error: unknown): boolean {
  return (
    typeof error === "object" && error !== null && "name" in error && error.name === "AbortError"
  );
}
function checkAbort(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException("Operation aborted", "AbortError");
}
// Preserve parsed content exactly, including UUID fields without a schema transform.
const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );
function matches(
  input: SavedViewHttpRequest,
  output: SavedViewHttpResponse,
  scope: z.infer<typeof scopeSchema>,
): boolean {
  if (input.operation !== output.operation) return false;
  if (input.operation === "m3_history" && output.operation === "m3_history")
    return output.value.view === "committed" && output.value.object_id === input.request.object_id &&
      output.value.items.length <= input.request.limit &&
      (input.request.after_revision === null || output.value.items.every((item) => item.receipt.revision > input.request.after_revision!));
  const own = (view: { organization_id: string; owner_user_id: string }) =>
    view.organization_id === scope.organizationId && view.owner_user_id === scope.ownerId;
  if (input.operation === "list" && output.operation === "list") {
    if (input.view !== output.view || output.value.items.length > input.request.limit) return false;
    if (output.view === "views") return output.value.items.every(own);
    return output.value.items.every((item) => item.state === "pending");
  }
  if (input.operation === "read" && output.operation === "read") {
    if (input.view !== output.view) return false;
    return output.view === "view"
      ? output.value.id === input.id && own(output.value)
      : output.value.operation_id === input.id;
  }
  if (input.operation === "grants" && output.operation === "grants")
    return (
      output.object_id === input.object_id &&
      output.value.items.length <= input.request.limit &&
      output.value.items.every((v) => v.object_id === input.object_id)
    );
  if (input.operation === "issue" && output.operation === "issue")
    return (
      output.value.state === "pending" && stable(output.value.content) === stable(input.content)
    );
  if (input.operation === "commit" && output.operation === "commit") {
    const receipt = output.value,
      content = input.content;
    return (
      receipt.operation_id === input.operation_id &&
      receipt.action === content.action &&
      (content.action === "create" || receipt.object_id === content.object_id) &&
      (content.action === "create" || content.action === "delete") ===
        (receipt.grant_id === null) &&
      (content.action !== "revoke" || receipt.grant_id === content.grant_id)
    );
  }
  if (input.operation === "discard" && output.operation === "discard")
    return output.value.operation_id === input.operation_id;
  return input.operation === "limits" || input.operation === "capabilities";
}

/** Scope validates returned data only; authentication stays in the current server session. */
export function createAnalyticsSavedViewsClient(
  scope: Pick<SavedViewsScope, "organizationId" | "ownerId">,
  fetcher: typeof fetch = globalThis.fetch,
): AnalyticsSavedViewsClient {
  const owned = scopeSchema.safeParse({
    organizationId: scope?.organizationId,
    ownerId: scope?.ownerId,
  });
  async function post(
    raw: unknown,
    signal: AbortSignal,
  ): Promise<CorrelatedResponse<SavedViewHttpResponse>> {
    checkAbort(signal);
    const parsed = savedViewHttpRequestSchema.safeParse(raw);
    if (!owned.success || !parsed.success) return invalid;
    // Parsing copies nested content before any asynchronous IO.
    const input = parsed.data,
      body = JSON.stringify(input);
    if (new TextEncoder().encode(body).byteLength > bodyBytes)
      return { ok: false, code: "limit_exceeded" };
    let requestId: string | undefined;
    const correlate = <T>(value: SavedViewResponse<T>): CorrelatedResponse<T> =>
      requestId ? { ...value, requestId } : value;
    try {
      const response = await awaitAnalyticsOperation(signal, () =>
        fetcher(endpoint, {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body,
          signal,
        }),
      );
      checkAbort(signal);
      const correlation = z.uuid().safeParse(response.headers.get("x-request-id"));
      if (correlation.success) requestId = correlation.data.toLowerCase();
      const length = response.headers.get("content-length");
      if (length !== null && (!/^\d+$/.test(length) || Number(length) > responseBytes)) {
        void response.body?.cancel().catch(() => undefined);
        return correlate(
          /^\d+$/.test(length) ? { ok: false, code: "limit_exceeded" } : unavailable,
        );
      }
      const reader = response.body?.getReader();
      if (!reader) return correlate(unavailable);
      let completed = false,
        cancelled = false;
      const cancel = () => {
        if (cancelled) return;
        cancelled = true;
        void reader.cancel().catch(() => undefined);
      };
      signal.addEventListener("abort", cancel, { once: true });
      let text = "",
        bytes = 0;
      try {
        const decoder = new TextDecoder("utf-8", { fatal: true });
        while (true) {
          checkAbort(signal);
          const chunk = await awaitAnalyticsOperation(signal, () => reader.read());
          checkAbort(signal);
          if (chunk.done) break;
          bytes += chunk.value.byteLength;
          if (bytes > responseBytes) {
            cancel();
            return correlate({ ok: false, code: "limit_exceeded" });
          }
          text += decoder.decode(chunk.value, { stream: true });
        }
        text += decoder.decode();
        completed = true;
      } finally {
        if (!completed) cancel();
        signal.removeEventListener("abort", cancel);
        reader.releaseLock();
      }
      checkAbort(signal);
      const json: unknown = JSON.parse(text);
      checkAbort(signal);
      if (!response.ok) {
        const failure = errorEnvelope.safeParse(json);
        if (!failure.success) return correlate(unavailable);
        const code = errors.safeParse(failure.data.error.code);
        return correlate(code.success ? { ok: false, code: code.data } : unavailable);
      }
      const output = successEnvelope.safeParse(json);
      if (!output.success) return correlate(unavailable);
      const data = output.data.data;
      if (!matches(input, data, owned.data)) return correlate(unavailable);
      checkAbort(signal);
      return correlate({ ok: true, value: data });
    } catch (error) {
      checkAbort(signal);
      if (isSavedViewsAbort(error)) throw error;
      return correlate(unavailable);
    }
  }
  async function value<T>(raw: unknown, signal: AbortSignal): Promise<CorrelatedResponse<T>> {
    const result = await post(raw, signal);
    checkAbort(signal);
    return result.ok ? { ...result, value: result.value.value as T } : result;
  }
  return {
    listViews: (request, signal) => value({ operation: "list", view: "views", request }, signal),
    listPending: (request, signal) =>
      value({ operation: "list", view: "pending", request }, signal),
    readView: (id, signal) => value({ operation: "read", view: "view", id }, signal),
    readOperation: (id, signal) => value({ operation: "read", view: "operation", id }, signal),
    issue: (content, signal) => value({ operation: "issue", content }, signal),
    commit: (operation_id, content, signal) =>
      value({ operation: "commit", operation_id, content }, signal),
    discard: (operation_id, signal) => value({ operation: "discard", operation_id }, signal),
    grants: (object_id, request, signal) =>
      value({ operation: "grants", object_id, request }, signal),
    capabilities: (signal) => value({ operation: "capabilities" }, signal),
    limits: (signal) => value({ operation: "limits" }, signal),
    m3History: (object_id, after_revision, signal) => value({ operation: "m3_history",
      request: { contract_version: SAVED_VIEW_M3_VERSION, view: "committed", object_id,
        limit: 10, after_revision } }, signal),
  };
}
