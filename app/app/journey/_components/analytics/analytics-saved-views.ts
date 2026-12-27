import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { z } from "zod";
import { savedViewSchema, type SavedView } from "@/lib/agrelli/journey/saved-views/contract";
import {
  savedViewMutationSchema,
  savedViewOperationSchema,
  savedViewReceiptSchema,
  savedViewListSchema,
  savedViewOperationsListSchema,
  savedViewGrantsListSchema,
  type SavedViewMutation,
} from "@/lib/agrelli/journey/saved-views/store-contract";

export type SavedViewOperation = z.infer<typeof savedViewOperationSchema>;
export type SavedViewReceipt = z.infer<typeof savedViewReceiptSchema>;
export type SavedViewsPage = z.infer<typeof savedViewListSchema>;
export type SavedViewOperationsPage = z.infer<typeof savedViewOperationsListSchema>;
export type SavedViewGrantsPage = z.infer<typeof savedViewGrantsListSchema>;
export type SavedViewError =
  | "forbidden"
  | "not_found"
  | "invalid_query"
  | "unavailable"
  | "operation_conflict"
  | "version_conflict"
  | "limit_exceeded"
  | "grant_expired";
export type SavedViewResponse<T> = { ok: true; value: T } | { ok: false; code: SavedViewError };
export type SavedViewPageRequest = { limit: number; after: string | null };
/** Interface injetada de UI, não contrato HTTP. Identidade nunca é argumento de mutação. */
export type SavedViewsAdapter = {
  listViews: (
    request: SavedViewPageRequest,
    signal: AbortSignal,
  ) => Promise<SavedViewResponse<SavedViewsPage>>;
  readView: (id: string, signal: AbortSignal) => Promise<SavedViewResponse<SavedView>>;
  listPending: (
    request: SavedViewPageRequest,
    signal: AbortSignal,
  ) => Promise<SavedViewResponse<SavedViewOperationsPage>>;
  readOperation: (
    id: string,
    signal: AbortSignal,
  ) => Promise<SavedViewResponse<SavedViewOperation>>;
  issue: (
    content: SavedViewMutation,
    signal: AbortSignal,
  ) => Promise<SavedViewResponse<SavedViewOperation>>;
  commit: (
    id: string,
    content: SavedViewMutation,
    signal: AbortSignal,
  ) => Promise<SavedViewResponse<SavedViewReceipt>>;
  discard: (
    id: string,
    signal: AbortSignal,
  ) => Promise<SavedViewResponse<{ operation_id: string; state: "discarded" }>>;
  grants: (
    id: string,
    request: SavedViewPageRequest,
    signal: AbortSignal,
  ) => Promise<SavedViewResponse<SavedViewGrantsPage>>;
};
export type SavedViewsScope = { organizationId: string; ownerId: string; scopeKey: string };
export const savedViewsScopeIdentity = (scope: SavedViewsScope): string =>
  JSON.stringify([scope.organizationId, scope.ownerId, scope.scopeKey]);
export type SavedViewReadState<T> =
  | { status: "idle" | "loading" }
  | { status: "ready"; value: T }
  | { status: "error"; code: SavedViewError };
type MutationState = {
  status: "idle" | "busy" | "uncertain_issue" | "recoverable" | "confirmed" | "discarded" | "error";
  operation: SavedViewOperation | null;
  receipt: SavedViewReceipt | null;
  error: SavedViewError | null;
};
type State = {
  boundary: string;
  identity: string;
  denied: boolean;
  views: SavedViewReadState<SavedViewsPage>;
  pending: SavedViewReadState<SavedViewOperationsPage>;
  detail: SavedViewReadState<SavedView>;
  grants: SavedViewReadState<SavedViewGrantsPage>;
  mutation: MutationState;
};
const emptyMutation = (): MutationState => ({
  status: "idle",
  operation: null,
  receipt: null,
  error: null,
});
const initial = (boundary: string, identity: string): State => ({
  boundary,
  identity,
  denied: false,
  views: { status: "idle" },
  pending: { status: "idle" },
  detail: { status: "idle" },
  grants: { status: "idle" },
  mutation: emptyMutation(),
});
function recoveryAfterAdapterChange(mutation: MutationState): MutationState {
  if (mutation.status === "busy")
    return {
      ...mutation,
      status: mutation.operation ? "recoverable" : "uncertain_issue",
      error: "unavailable",
    };
  return mutation.status === "uncertain_issue" || mutation.status === "recoverable"
    ? mutation
    : emptyMutation();
}
export const savedViewContentIdentity = (value: unknown): string =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );
class ReadFailure extends Error {
  constructor(readonly code: SavedViewError) {
    super(code);
  }
}
function value<T>(response: SavedViewResponse<T>): T {
  if (!response.ok) throw new ReadFailure(response.code);
  return response.value;
}
function code(error: unknown): SavedViewError {
  return error instanceof ReadFailure ? error.code : "unavailable";
}
type Lane = "views" | "pending" | "detail" | "mutation";
export function useAnalyticsSavedViews(
  scope: SavedViewsScope,
  client: SavedViewsAdapter,
  onForbidden?: () => void,
) {
  const identity = savedViewsScopeIdentity(scope);
  const [adapter, setAdapter] = useState({ identity, client, generation: 0 });
  if (adapter.identity !== identity || adapter.client !== client)
    setAdapter({ identity, client, generation: adapter.generation + 1 });
  const boundary = `${identity}:${adapter.generation}`;
  const [state, setState] = useState<State>(() => initial(boundary, identity));
  const [deniedIdentity, setDeniedIdentity] = useState<string | null>(null);
  const denied = state.denied || deniedIdentity === identity;
  const epoch = useRef(0),
    controllers = useRef(new Map<Lane, AbortController>()),
    locked = useRef(false);
  const callback = useRef(onForbidden);
  useLayoutEffect(() => {
    callback.current = onForbidden;
  }, [onForbidden]);
  const cancelAll = useCallback(() => {
    epoch.current++;
    for (const controller of controllers.current.values()) controller.abort();
    controllers.current.clear();
    locked.current = false;
  }, []);
  const block = useCallback(() => {
    cancelAll();
    setDeniedIdentity(identity);
    setState({ ...initial(boundary, identity), denied: true });
    callback.current?.();
  }, [boundary, cancelAll, identity]);
  function begin(lane: Lane) {
    controllers.current.get(lane)?.abort();
    const controller = new AbortController();
    controllers.current.set(lane, controller);
    const generation = epoch.current;
    return {
      signal: controller.signal,
      current: () =>
        generation === epoch.current &&
        !controller.signal.aborted &&
        controllers.current.get(lane) === controller,
    };
  }
  function invalidateReads() {
    for (const lane of ["views", "pending", "detail"] as const) {
      controllers.current.get(lane)?.abort();
      controllers.current.delete(lane);
    }
    setState((s) => ({
      ...s,
      views: { status: "idle" },
      pending: { status: "idle" },
      grants: { status: "idle" },
    }));
  }
  function own(raw: unknown): SavedView {
    const view = savedViewSchema.parse(raw);
    if (view.organization_id !== scope.organizationId || view.owner_user_id !== scope.ownerId)
      throw new ReadFailure("unavailable");
    return view;
  }
  function failure(error: unknown, current: () => boolean): SavedViewError | null {
    if (!current()) return null;
    const result = code(error);
    if (result === "forbidden") block();
    return result;
  }
  async function loadViews(after: string | null = null) {
    if (denied || locked.current) return;
    const task = begin("views");
    setState((s) => ({ ...s, boundary, views: { status: "loading" } }));
    try {
      const page = savedViewListSchema.parse(
        value(await client.listViews({ limit: 25, after }, task.signal)),
      );
      if (!task.current()) return;
      page.items.forEach(own);
      setState((s) => ({ ...s, views: { status: "ready", value: page } }));
    } catch (error) {
      const failureCode = failure(error, task.current);
      if (failureCode && failureCode !== "forbidden")
        setState((s) => ({ ...s, views: { status: "error", code: failureCode } }));
    }
  }
  async function loadPending(after: string | null = null) {
    if (denied || locked.current) return;
    const task = begin("pending");
    setState((s) => ({ ...s, pending: { status: "loading" } }));
    try {
      const page = savedViewOperationsListSchema.parse(
        value(await client.listPending({ limit: 25, after }, task.signal)),
      );
      if (!task.current()) return;
      if (page.items.some((operation) => operation.state !== "pending"))
        throw new ReadFailure("unavailable");
      setState((s) => ({ ...s, pending: { status: "ready", value: page } }));
    } catch (error) {
      const failureCode = failure(error, task.current);
      if (failureCode && failureCode !== "forbidden")
        setState((s) => ({ ...s, pending: { status: "error", code: failureCode } }));
    }
  }
  async function openView(id: string): Promise<SavedView | null> {
    if (denied || locked.current) return null;
    const task = begin("detail");
    setState((s) => ({ ...s, detail: { status: "loading" }, grants: { status: "idle" } }));
    try {
      const view = own(value(await client.readView(id, task.signal)));
      if (!task.current()) return null;
      if (view.id !== id) throw new ReadFailure("unavailable");
      setState((s) => ({ ...s, detail: { status: "ready", value: view } }));
      return view;
    } catch (error) {
      const failureCode = failure(error, task.current);
      if (failureCode && failureCode !== "forbidden")
        setState((s) => ({ ...s, detail: { status: "error", code: failureCode } }));
      return null;
    }
  }
  async function loadGrants(id: string, after: string | null = null) {
    if (denied || locked.current) return;
    const task = begin("detail");
    setState((s) => ({ ...s, grants: { status: "loading" } }));
    try {
      const fresh = own(value(await client.readView(id, task.signal)));
      if (!task.current()) return;
      if (fresh.id !== id) throw new ReadFailure("unavailable");
      const page = savedViewGrantsListSchema.parse(
        value(await client.grants(id, { limit: 25, after }, task.signal)),
      );
      if (!task.current()) return;
      if (page.items.some((grant) => grant.object_id !== id)) throw new ReadFailure("unavailable");
      setState((s) => ({
        ...s,
        detail: { status: "ready", value: fresh },
        grants: { status: "ready", value: page },
      }));
    } catch (error) {
      const failureCode = failure(error, task.current);
      if (failureCode && failureCode !== "forbidden")
        setState((s) => ({ ...s, grants: { status: "error", code: failureCode } }));
    }
  }
  async function readback(
    operation: SavedViewOperation,
    receipt: SavedViewReceipt,
    task: ReturnType<typeof begin>,
  ) {
    const parsed = savedViewReceiptSchema.parse(receipt);
    savedViewOperationSchema.parse({ ...operation, state: "committed", receipt: parsed });
    if (operation.content.action === "delete") {
      const absent = await client.readView(parsed.object_id, task.signal);
      if (!task.current()) return false;
      if (absent.ok || absent.code !== "not_found")
        throw new ReadFailure(absent.ok ? "unavailable" : absent.code);
      setState((s) => ({ ...s, detail: { status: "idle" }, grants: { status: "idle" } }));
    } else {
      const back = savedViewOperationSchema.parse(
        value(await client.readOperation(operation.operation_id, task.signal)),
      );
      if (!task.current()) return false;
      if (
        back.operation_id !== operation.operation_id ||
        back.state !== "committed" ||
        savedViewContentIdentity(back.content) !== savedViewContentIdentity(operation.content) ||
        savedViewContentIdentity(back.receipt) !== savedViewContentIdentity(parsed)
      )
        throw new ReadFailure("unavailable");
      const view = own(value(await client.readView(parsed.object_id, task.signal)));
      if (!task.current()) return false;
      if (
        view.id !== parsed.object_id ||
        view.revision !== parsed.revision ||
        (operation.content.action === "create" &&
          savedViewContentIdentity(view.definition) !==
            savedViewContentIdentity(operation.content.definition))
      )
        throw new ReadFailure("version_conflict");
      setState((s) => ({
        ...s,
        detail: { status: "ready", value: view },
        grants: { status: "idle" },
      }));
    }
    setState((s) => ({
      ...s,
      views: { status: "idle" },
      pending: { status: "idle" },
      mutation: {
        status: "confirmed",
        operation: { ...operation, state: "committed", receipt: parsed },
        receipt: parsed,
        error: null,
      },
    }));
    return true;
  }
  async function runMutation(raw: SavedViewMutation, recovered?: SavedViewOperation) {
    if (
      denied ||
      locked.current ||
      (!recovered && ["busy", "uncertain_issue", "recoverable"].includes(state.mutation.status))
    )
      return;
    const parsed = savedViewMutationSchema.safeParse(raw);
    if (!parsed.success) {
      setState((s) => ({
        ...s,
        mutation: { ...emptyMutation(), status: "error", error: "invalid_query" },
      }));
      return;
    }
    const content = parsed.data;
    locked.current = true;
    invalidateReads();
    const task = begin("mutation");
    let operation = recovered ?? null;
    let receipt: SavedViewReceipt | null = recovered?.receipt ?? null;
    setState((s) => ({
      ...s,
      grants: { status: "idle" },
      mutation: { status: "busy", operation, receipt, error: null },
    }));
    try {
      if (recovered) {
        operation = savedViewOperationSchema.parse(
          value(await client.readOperation(recovered.operation_id, task.signal)),
        );
        if (!task.current()) return;
        if (
          operation.operation_id !== recovered.operation_id ||
          savedViewContentIdentity(operation.content) !== savedViewContentIdentity(content)
        )
          throw new ReadFailure("operation_conflict");
      } else {
        const issued = savedViewOperationSchema.parse(
          value(await client.issue(content, task.signal)),
        );
        if (!task.current()) return;
        if (
          issued.state !== "pending" ||
          savedViewContentIdentity(issued.content) !== savedViewContentIdentity(content)
        )
          throw new ReadFailure("unavailable");
        operation = issued;
      }
      setState((s) => ({ ...s, mutation: { ...s.mutation, operation } }));
      receipt =
        operation.state === "committed"
          ? operation.receipt!
          : savedViewReceiptSchema.parse(
              value(await client.commit(operation.operation_id, operation.content, task.signal)),
            );
      if (!task.current()) return;
      setState((s) => ({ ...s, mutation: { ...s.mutation, receipt } }));
      await readback(operation, receipt, task);
    } catch (error) {
      let failureCode = failure(error, task.current);
      if (failureCode === "unavailable" && operation && !receipt && task.current()) {
        try {
          const back = savedViewOperationSchema.parse(
            value(await client.readOperation(operation.operation_id, task.signal)),
          );
          if (!task.current()) return;
          if (
            back.operation_id !== operation.operation_id ||
            savedViewContentIdentity(back.content) !== savedViewContentIdentity(content)
          )
            throw new ReadFailure("operation_conflict");
          operation = back;
          if (back.state === "committed") {
            receipt = back.receipt;
            await readback(back, receipt!, task);
            return;
          }
        } catch (readError) {
          failureCode = failure(readError, task.current);
        }
      }
      if (failureCode && failureCode !== "forbidden")
        setState((s) => ({
          ...s,
          mutation: {
            status: operation
              ? "recoverable"
              : failureCode === "unavailable"
                ? "uncertain_issue"
                : "error",
            operation,
            receipt,
            error: failureCode,
          },
        }));
    } finally {
      if (task.current()) locked.current = false;
    }
  }
  async function recover(id: string) {
    if (denied || locked.current) return;
    locked.current = true;
    invalidateReads();
    const task = begin("mutation");
    setState((s) => ({ ...s, mutation: { ...s.mutation, status: "busy", error: null } }));
    try {
      const operation = savedViewOperationSchema.parse(
        value(await client.readOperation(id, task.signal)),
      );
      if (!task.current()) return;
      if (operation.operation_id !== id) throw new ReadFailure("unavailable");
      if (operation.state === "committed") await readback(operation, operation.receipt!, task);
      else {
        if (operation.content.action !== "create") {
          const view = own(value(await client.readView(operation.content.object_id, task.signal)));
          if (!task.current()) return;
          if (
            view.id !== operation.content.object_id ||
            view.revision !== operation.content.base_revision
          )
            throw new ReadFailure("version_conflict");
          setState((s) => ({
            ...s,
            detail: { status: "ready", value: view },
            grants: { status: "idle" },
          }));
        }
        setState((s) => ({
          ...s,
          mutation: { status: "recoverable", operation, receipt: null, error: null },
        }));
      }
    } catch (error) {
      const failureCode = failure(error, task.current);
      if (failureCode && failureCode !== "forbidden")
        setState((s) => ({
          ...s,
          mutation: {
            ...s.mutation,
            status: s.mutation.operation ? "recoverable" : "uncertain_issue",
            error: failureCode,
          },
        }));
    } finally {
      if (task.current()) locked.current = false;
    }
  }
  async function discard(operation: SavedViewOperation) {
    if (denied || locked.current || operation.state !== "pending") return;
    locked.current = true;
    invalidateReads();
    const task = begin("mutation");
    setState((s) => ({
      ...s,
      mutation: { status: "busy", operation, receipt: null, error: null },
    }));
    try {
      const fresh = savedViewOperationSchema.parse(
        value(await client.readOperation(operation.operation_id, task.signal)),
      );
      if (!task.current()) return;
      if (
        fresh.operation_id !== operation.operation_id ||
        fresh.state !== "pending" ||
        savedViewContentIdentity(fresh.content) !== savedViewContentIdentity(operation.content)
      )
        throw new ReadFailure("operation_conflict");
      const result = value(await client.discard(operation.operation_id, task.signal));
      if (!task.current()) return;
      if (result.operation_id !== operation.operation_id || result.state !== "discarded")
        throw new ReadFailure("unavailable");
      const gone = await client.readOperation(operation.operation_id, task.signal);
      if (!task.current()) return;
      if (gone.ok || gone.code !== "not_found")
        throw new ReadFailure(gone.ok ? "unavailable" : gone.code);
      setState((s) => ({
        ...s,
        pending: { status: "idle" },
        mutation: { status: "discarded", operation: null, receipt: null, error: null },
      }));
    } catch (error) {
      const failureCode = failure(error, task.current);
      if (failureCode && failureCode !== "forbidden")
        setState((s) => ({
          ...s,
          mutation: { status: "recoverable", operation, receipt: null, error: failureCode },
        }));
    } finally {
      if (task.current()) locked.current = false;
    }
  }
  useLayoutEffect(() => {
    let disposed = false;
    cancelAll();
    void Promise.resolve().then(() => {
      if (!disposed)
        setState((previous) => ({
          ...initial(boundary, identity),
          mutation:
            previous.identity === identity
              ? recoveryAfterAdapterChange(previous.mutation)
              : emptyMutation(),
        }));
    });
    return () => {
      disposed = true;
      cancelAll();
    };
  }, [boundary, cancelAll, identity]);
  const visible =
    state.boundary === boundary
      ? state
      : {
          ...initial(boundary, identity),
          mutation:
            state.identity === identity
              ? recoveryAfterAdapterChange(state.mutation)
              : emptyMutation(),
        };
  return {
    ...visible,
    denied,
    loadViews,
    loadPending,
    openView,
    loadGrants,
    mutate: (content: SavedViewMutation) => runMutation(content),
    recover,
    resume: () =>
      state.mutation.operation
        ? runMutation(state.mutation.operation.content, state.mutation.operation)
        : Promise.resolve(),
    discard,
  };
}
