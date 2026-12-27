import { createRequestSavedViewAuthority, type SavedViewRequestIdentity } from "./authority";
import { createSavedViewStore } from "./store";
import { createRequestSavedViewM3Store } from "./m3-store";
import { resolveSavedViewApplicationManifest } from "./registry";
import { getRequestPool } from "@/lib/agent-engine/db/request-pool";
import { awaitAnalyticsOperation } from "../analytics/operation-wait";
import { analyticsDependencies } from "../analytics/auth-adapters";
import { dispatchAnalytics } from "../analytics/transport";
import {
  savedViewHttpRequestSchema,
  savedViewHttpResponseSchema,
  type SavedViewHttpResponse,
} from "./http-contract";

type Store = ReturnType<typeof createSavedViewStore>;
export interface SavedViewHttpDependencies {
  freshHuman(): Promise<SavedViewRequestIdentity>;
  store: Store;
  signal: AbortSignal;
  applicationManifest(): unknown;
  m3History?(request: unknown): Promise<unknown>;
}
export const savedViewHttpStatus = (code: string): number =>
  ({
    forbidden: 403,
    not_found: 404,
    invalid_query: 422,
    operation_conflict: 409,
    version_conflict: 409,
    limit_exceeded: 422,
    grant_expired: 410,
  })[code] ?? 503;
const safeCodes = new Set([
  "forbidden",
  "not_found",
  "invalid_query",
  "operation_conflict",
  "version_conflict",
  "limit_exceeded",
  "grant_expired",
]);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export async function dispatchSavedViewHttp(
  raw: unknown,
  deps: SavedViewHttpDependencies,
): Promise<{ ok: true; value: SavedViewHttpResponse } | { ok: false; code: string }> {
  const parsed = savedViewHttpRequestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, code: "invalid_query" };
  const input = parsed.data;
  const active = <T>(operation: () => Promise<T>) =>
    awaitAnalyticsOperation(deps.signal, operation);
  try {
    const who = await active(deps.freshHuman);
    let result: unknown;
    switch (input.operation) {
      case "list":
        result = {
          operation: input.operation,
          view: input.view,
          value: await active(() => deps.store.list(input.view, input.request)),
        };
        break;
      case "grants": {
        result = {
          operation: input.operation,
          object_id: input.object_id,
          value: await active(() => deps.store.listGrants(input.object_id, input.request)),
        };
        break;
      }
      case "read":
        result = {
          operation: input.operation,
          view: input.view,
          value: await active<unknown>(() =>
            input.view === "view"
              ? deps.store.readView(input.id)
              : deps.store.readOperation(input.id),
          ),
        };
        break;
      case "limits":
        result = { operation: input.operation, value: await active(() => deps.store.readLimits()) };
        break;
      case "capabilities": {
        if (deps.applicationManifest() !== null) throw new Error("unavailable");
        result = { operation: input.operation, value: { application: "unavailable" } };
        break;
      }
      case "m3_history":
        if (!deps.m3History) throw new Error("unavailable");
        result = { operation: input.operation, value: await active(() => deps.m3History!(input.request)) };
        break;
      case "issue":
        result = {
          operation: input.operation,
          value: await active(() => deps.store.issue(input.content)),
        };
        break;
      case "commit":
        result = {
          operation: input.operation,
          value: await active(() => deps.store.commit(input.operation_id, input.content)),
        };
        break;
      case "discard":
        result = {
          operation: input.operation,
          value: await active(() => deps.store.discard(input.operation_id)),
        };
        break;
    }
    const value = savedViewHttpResponseSchema.parse(result);
    if (value.operation === "list" && value.view === "views") {
      if (
        value.value.items.some(
          (v) => v.organization_id !== who.organization_id || v.owner_user_id !== who.actor_id,
        )
      )
        throw new Error("unavailable");
    }
    if (value.operation === "read") {
      if (input.operation !== "read") throw new Error("unavailable");
      if (
        value.view === "view"
          ? value.value.id !== input.id ||
            value.value.organization_id !== who.organization_id ||
            value.value.owner_user_id !== who.actor_id
          : value.value.operation_id !== input.id
      )
        throw new Error("unavailable");
    }
    if (
      value.operation === "grants" &&
      value.value.items.some((v) => v.object_id !== value.object_id)
    )
      throw new Error("unavailable");
    if (value.operation === "m3_history" &&
      (input.operation !== "m3_history" || value.value.view !== "committed" ||
        value.value.object_id !== input.request.object_id))
      throw new Error("unavailable");
    if (
      value.operation === "issue" &&
      input.operation === "issue" &&
      (value.value.state !== "pending" || !same(value.value.content, input.content))
    )
      throw new Error("unavailable");
    if (
      value.operation === "commit" &&
      input.operation === "commit" &&
      (value.value.operation_id !== input.operation_id ||
        value.value.action !== input.content.action ||
        (input.content.action !== "create" && value.value.object_id !== input.content.object_id) ||
        (input.content.action === "revoke" && value.value.grant_id !== input.content.grant_id) ||
        (input.content.action === "create" || input.content.action === "delete") !==
          (value.value.grant_id === null))
    )
      throw new Error("unavailable");
    if (
      value.operation === "discard" &&
      input.operation === "discard" &&
      value.value.operation_id !== input.operation_id
    )
      throw new Error("unavailable");
    if (!same(who, await active(deps.freshHuman))) throw new Error("forbidden");
    deps.signal.throwIfAborted();
    return { ok: true, value };
  } catch (error) {
    const code =
      error instanceof Error && safeCodes.has(error.message)
        ? error.message
        : error instanceof Error && "code" in error && error.code === "forbidden"
          ? "forbidden"
          : "unavailable";
    return { ok: false, code };
  }
}
export function createRequestSavedViewHttp(requestId: string, signal: AbortSignal) {
  const authority = createRequestSavedViewAuthority({
    requestId,
    signal,
    wait: awaitAnalyticsOperation,
  });
  const store = createSavedViewStore({
    freshHuman: authority.freshHuman,
    signal,
    connect: () => getRequestPool().connect(),
  });
  const analytics = analyticsDependencies(async () => ({
    organization_id: (await authority.freshHuman()).organization_id,
  }), signal);
  const m3 = createRequestSavedViewM3Store({
    authority,
    signal,
    connect: () => getRequestPool().connect(),
    proposal: {
      now: () => new Date().toISOString(),
      analytics: { ...analytics, dispatch: dispatchAnalytics },
      readConfiguration: async (_invocation, funnelId) => {
        const response = await dispatchAnalytics({ operation: "read_configuration", funnel_version_id: funnelId }, analytics);
        if (!response.ok) throw new Error(response.code);
        return response.value;
      },
    },
  });
  return (input: unknown) =>
    dispatchSavedViewHttp(input, {
      store,
      signal,
      freshHuman: authority.freshHuman,
      applicationManifest: resolveSavedViewApplicationManifest,
      m3History: (request) => m3.listCommittedHistory(request),
    });
}
