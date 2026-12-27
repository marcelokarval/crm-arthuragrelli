import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import {
  useAnalyticsSavedViews,
  type SavedViewsAdapter,
  type SavedViewOperation,
} from "./analytics-saved-views";
import { syntheticResult, testId } from "./test-fixture";
import type { SavedView } from "@/lib/agrelli/journey/saved-views/contract";
afterEach(cleanup);
const scope = { organizationId: testId(11), ownerId: testId(12), scopeKey: "page" };
const view: SavedView = {
  id: testId(50),
  organization_id: scope.organizationId,
  owner_user_id: scope.ownerId,
  revision: 1,
  definition: {
    contract_version: "journey.saved-view.v1",
    kind: "saved_view",
    name: "Visão sintética",
    query: { ...syntheticResult().run.query, as_of: "2026-10-03T00:00:00.000001Z" },
  },
};
const pending: SavedViewOperation = {
  operation_id: testId(51),
  allocated_view_id: view.id,
  state: "pending",
  content: { action: "create", definition: view.definition },
  receipt: null,
};
const receipt = {
  operation_id: pending.operation_id,
  object_id: view.id,
  action: "create" as const,
  revision: 1,
  grant_id: null,
};
const committed: SavedViewOperation = { ...pending, state: "committed", receipt };
function adapter() {
  return {
    listViews: vi.fn<SavedViewsAdapter["listViews"]>(async () => ({
      ok: true,
      value: { items: [view], next_after: null },
    })),
    readView: vi.fn<SavedViewsAdapter["readView"]>(async () => ({ ok: true, value: view })),
    listPending: vi.fn<SavedViewsAdapter["listPending"]>(async () => ({
      ok: true,
      value: { items: [pending], next_after: null },
    })),
    readOperation: vi.fn<SavedViewsAdapter["readOperation"]>(async () => ({
      ok: true,
      value: committed,
    })),
    issue: vi.fn<SavedViewsAdapter["issue"]>(async () => ({ ok: true, value: pending })),
    commit: vi.fn<SavedViewsAdapter["commit"]>(async () => ({ ok: true, value: receipt })),
    discard: vi.fn<SavedViewsAdapter["discard"]>(async () => ({
      ok: true,
      value: { operation_id: pending.operation_id, state: "discarded" },
    })),
    grants: vi.fn<SavedViewsAdapter["grants"]>(async () => ({
      ok: true,
      value: { items: [], next_after: null },
    })),
  };
}
async function mounted(client = adapter()) {
  const hook = renderHook(() => useAnalyticsSavedViews(scope, client));
  await act(async () => {});
  return { ...hook, client };
}
it("salva em um gesto, emite uma vez e só confirma após readback, preservando microssegundos", async () => {
  const { result, client } = await mounted();
  await act(() => result.current.mutate(pending.content));
  expect(client.issue).toHaveBeenCalledExactlyOnceWith(pending.content, expect.any(AbortSignal));
  expect(client.commit).toHaveBeenCalledExactlyOnceWith(
    pending.operation_id,
    pending.content,
    expect.any(AbortSignal),
  );
  expect(client.issue.mock.invocationCallOrder[0]).toBeLessThan(
    client.commit.mock.invocationCallOrder[0]!,
  );
  expect(client.readView).toHaveBeenCalledExactlyOnceWith(view.id, expect.any(AbortSignal));
  expect(client.grants).not.toHaveBeenCalled();
  expect(result.current.mutation.status).toBe("confirmed");
  expect(result.current.detail).toEqual({ status: "ready", value: view });
});
it("abrir definição faz apenas leitura sem executar nem reservar", async () => {
  const { result, client } = await mounted();
  let opened;
  await act(async () => {
    opened = await result.current.openView(view.id);
  });
  expect(opened).toEqual(view);
  expect(client.issue).not.toHaveBeenCalled();
  expect(client.commit).not.toHaveBeenCalled();
});
it("issue incerto não emite de novo, mesmo com novo conteúdo; recuperação é explícita", async () => {
  const client = adapter();
  client.issue.mockRejectedValue(new DOMException("aborted", "AbortError"));
  const { result } = await mounted(client);
  await act(() => result.current.mutate(pending.content));
  expect(result.current.mutation.status).toBe("uncertain_issue");
  await act(() =>
    result.current.mutate({
      ...pending.content,
      definition: { ...view.definition, name: "Outra" },
    } as typeof pending.content),
  );
  await act(() => result.current.loadPending());
  expect(client.issue).toHaveBeenCalledTimes(1);
  expect(client.commit).not.toHaveBeenCalled();
  client.readOperation.mockResolvedValue({ ok: true, value: pending });
  await act(() => result.current.recover(pending.operation_id));
  expect(result.current.mutation.operation).toEqual(pending);
  expect(client.commit).not.toHaveBeenCalled();
  client.readOperation
    .mockResolvedValueOnce({ ok: true, value: pending })
    .mockResolvedValue({ ok: true, value: committed });
  await act(() => result.current.resume());
  expect(client.issue).toHaveBeenCalledTimes(1);
  expect(client.commit).toHaveBeenCalledExactlyOnceWith(
    pending.operation_id,
    pending.content,
    expect.any(AbortSignal),
  );
  expect(result.current.mutation.status).toBe("confirmed");
});
it("commit incerto recupera recibo por leitura da mesma operação sem repetir escrita", async () => {
  const client = adapter();
  client.commit.mockRejectedValue(new Error("lost response"));
  const { result } = await mounted(client);
  await act(() => result.current.mutate(pending.content));
  expect(result.current.mutation.status).toBe("confirmed");
  expect(client.commit).toHaveBeenCalledTimes(1);
  expect(client.issue).toHaveBeenCalledTimes(1);
  expect(client.readOperation.mock.calls.every(([id]) => id === pending.operation_id)).toBe(true);
});
it("commit incerto ainda pending não faz retry automático", async () => {
  const client = adapter();
  client.commit.mockResolvedValue({ ok: false, code: "unavailable" });
  client.readOperation.mockResolvedValue({ ok: true, value: pending });
  const { result } = await mounted(client);
  await act(() => result.current.mutate(pending.content));
  expect(result.current.mutation.status).toBe("recoverable");
  expect(client.commit).toHaveBeenCalledTimes(1);
  expect(client.issue).toHaveBeenCalledTimes(1);
});
it("readback inconsistente não confirma sucesso", async () => {
  const client = adapter();
  client.readView.mockResolvedValue({
    ok: true,
    value: { ...view, definition: { ...view.definition, name: "Diferente" } },
  });
  const { result } = await mounted(client);
  await act(() => result.current.mutate(pending.content));
  expect(result.current.mutation.status).toBe("recoverable");
  expect(result.current.mutation.error).toBe("version_conflict");
});
it("forbidden oculta leituras e recibos, aborta retornos atrasados e bloqueia novas ações", async () => {
  const client = adapter(),
    blocked = vi.fn();
  const { result } = renderHook(() => useAnalyticsSavedViews(scope, client, blocked));
  await act(async () => {});
  await act(() => result.current.openView(view.id));
  let resolve!: (value: Awaited<ReturnType<SavedViewsAdapter["listViews"]>>) => void;
  client.listViews.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  let loading!: Promise<void>;
  act(() => {
    loading = result.current.loadViews();
  });
  client.listPending.mockResolvedValue({ ok: false, code: "forbidden" });
  await act(() => result.current.loadPending());
  await act(async () => {
    resolve({ ok: true, value: { items: [view], next_after: null } });
    await loading;
  });
  expect(result.current.denied).toBe(true);
  expect(result.current.detail.status).toBe("idle");
  expect(result.current.views.status).toBe("idle");
  expect(blocked).toHaveBeenCalledTimes(1);
  await act(() => result.current.mutate(pending.content));
  expect(client.issue).not.toHaveBeenCalled();
});
it("troca de ator na mesma organização descarta recibo e resposta antiga", async () => {
  const client = adapter();
  let resolve!: (value: Awaited<ReturnType<SavedViewsAdapter["issue"]>>) => void;
  client.issue.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const { result, rerender } = renderHook(
    ({ ownerId }) => useAnalyticsSavedViews({ ...scope, ownerId }, client),
    { initialProps: { ownerId: scope.ownerId } },
  );
  await act(async () => {});
  let saving!: Promise<void>;
  act(() => {
    saving = result.current.mutate(pending.content);
  });
  rerender({ ownerId: testId(99) });
  await act(async () => {});
  await act(async () => {
    resolve({ ok: true, value: pending });
    await saving;
  });
  expect(result.current.mutation.operation).toBeNull();
  expect(result.current.mutation.receipt).toBeNull();
  expect(result.current.mutation.status).toBe("idle");
  expect(client.commit).not.toHaveBeenCalled();
  await act(() => result.current.openView(view.id));
  expect(result.current.detail).toEqual({ status: "error", code: "unavailable" });
});
it("troca da página invalida leitura pendente", async () => {
  const client = adapter();
  let resolve!: (value: Awaited<ReturnType<SavedViewsAdapter["readView"]>>) => void;
  client.readView.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const { result, rerender } = renderHook(
    ({ scopeKey }) => useAnalyticsSavedViews({ ...scope, scopeKey }, client),
    { initialProps: { scopeKey: "A" } },
  );
  await act(async () => {});
  let reading!: Promise<unknown>;
  act(() => {
    reading = result.current.openView(view.id);
  });
  rerender({ scopeKey: "B" });
  await act(async () => {});
  await act(async () => {
    resolve({ ok: true, value: view });
    await reading;
  });
  expect(result.current.detail.status).toBe("idle");
});
it("descarta pending com mesma identidade e prova de ausência", async () => {
  const client = adapter();
  client.readOperation
    .mockResolvedValueOnce({ ok: true, value: pending })
    .mockResolvedValueOnce({ ok: false, code: "not_found" });
  const { result } = await mounted(client);
  await act(() => result.current.discard(pending));
  expect(client.discard).toHaveBeenCalledExactlyOnceWith(
    pending.operation_id,
    expect.any(AbortSignal),
  );
  expect(result.current.mutation.status).toBe("discarded");
  expect(client.issue).not.toHaveBeenCalled();
});
it("CAS conflitante conserva operação para inspeção sem inventar nova reserva", async () => {
  const client = adapter();
  client.commit.mockResolvedValue({ ok: false, code: "version_conflict" });
  const { result } = await mounted(client);
  await act(() => result.current.mutate(pending.content));
  expect(result.current.mutation.error).toBe("version_conflict");
  await act(() => result.current.mutate(pending.content));
  expect(client.issue).toHaveBeenCalledTimes(1);
});
it("recuperação grant exige alvo atual e não concede ao listar/ler", async () => {
  const client = adapter();
  const operation: SavedViewOperation = {
    ...pending,
    content: {
      action: "grant",
      object_id: view.id,
      base_revision: 1,
      grant: {
        operations: ["update"],
        valid_from: "2026-10-03T00:00:00.000001Z",
        valid_until: "2026-10-04T00:00:00.000002Z",
        max_applications: 3,
      },
    },
  };
  client.readOperation.mockResolvedValue({ ok: true, value: operation });
  const { result } = await mounted(client);
  await act(() => result.current.recover(operation.operation_id));
  expect(result.current.detail).toEqual({ status: "ready", value: view });
  expect(client.commit).not.toHaveBeenCalled();
  expect(client.issue).not.toHaveBeenCalled();
});

it("adapter novo conserva issue incerto na mesma identidade e usa o novo adapter para recuperação", async () => {
  const first = adapter(),
    next = adapter();
  first.issue.mockRejectedValue(new Error("lost"));
  const { result, rerender } = renderHook(({ client }) => useAnalyticsSavedViews(scope, client), {
    initialProps: { client: first },
  });
  await act(async () => {});
  await act(() => result.current.mutate(pending.content));
  rerender({ client: next });
  await act(async () => {});
  expect(result.current.mutation.status).toBe("uncertain_issue");
  await act(() => result.current.mutate(pending.content));
  expect(next.issue).not.toHaveBeenCalled();
  await act(() => result.current.recover(pending.operation_id));
  expect(next.readOperation).toHaveBeenCalled();
  expect(first.readOperation).not.toHaveBeenCalled();
  expect(result.current.mutation.status).toBe("confirmed");
});
it("trocar adapter durante issue mantém barreira mesmo sem ID recebido", async () => {
  const first = adapter(),
    next = adapter();
  let resolve!: (value: Awaited<ReturnType<SavedViewsAdapter["issue"]>>) => void;
  first.issue.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const { result, rerender } = renderHook(({ client }) => useAnalyticsSavedViews(scope, client), {
    initialProps: { client: first },
  });
  await act(async () => {});
  let saving!: Promise<void>;
  act(() => {
    saving = result.current.mutate(pending.content);
  });
  rerender({ client: next });
  await act(async () => {});
  expect(result.current.mutation.status).toBe("uncertain_issue");
  await act(async () => {
    resolve({ ok: true, value: pending });
    await saving;
  });
  await act(() => result.current.mutate(pending.content));
  expect(first.commit).not.toHaveBeenCalled();
  expect(next.issue).not.toHaveBeenCalled();
  expect(result.current.mutation.operation).toBeNull();
});
it("trocar adapter durante commit conserva ID e conteúdo para readback, sem nova reserva", async () => {
  const first = adapter(),
    next = adapter();
  let resolve!: (value: Awaited<ReturnType<SavedViewsAdapter["commit"]>>) => void;
  first.commit.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const { result, rerender } = renderHook(({ client }) => useAnalyticsSavedViews(scope, client), {
    initialProps: { client: first },
  });
  await act(async () => {});
  let saving!: Promise<void>;
  await act(async () => {
    saving = result.current.mutate(pending.content);
  });
  expect(first.commit).toHaveBeenCalledTimes(1);
  rerender({ client: next });
  await act(async () => {});
  expect(result.current.mutation.status).toBe("recoverable");
  expect(result.current.mutation.operation).toEqual(pending);
  await act(async () => {
    resolve({ ok: true, value: receipt });
    await saving;
  });
  await act(() => result.current.mutate(pending.content));
  expect(next.issue).not.toHaveBeenCalled();
  await act(() => result.current.recover(pending.operation_id));
  expect(result.current.mutation.status).toBe("confirmed");
  expect(next.commit).not.toHaveBeenCalled();
});
it("ordem das propriedades não altera identidade nem reabre forbidden", async () => {
  const client = adapter();
  client.listViews.mockResolvedValue({ ok: false, code: "forbidden" });
  const { result, rerender } = renderHook(
    ({ context }) => useAnalyticsSavedViews(context, client),
    { initialProps: { context: scope } },
  );
  await act(async () => {});
  await act(() => result.current.loadViews());
  rerender({
    context: {
      scopeKey: scope.scopeKey,
      ownerId: scope.ownerId,
      organizationId: scope.organizationId,
    },
  });
  await act(async () => {});
  expect(result.current.denied).toBe(true);
  await act(() => result.current.mutate(pending.content));
  expect(client.issue).not.toHaveBeenCalled();
});
it("lista de visões iniciada antes da exclusão não recoloca item excluído após readback", async () => {
  const client = adapter();
  let resolve!: (value: Awaited<ReturnType<SavedViewsAdapter["listViews"]>>) => void;
  client.listViews.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const deletion: SavedViewOperation = {
    ...pending,
    content: { action: "delete", object_id: view.id, base_revision: 1 },
  };
  client.issue.mockResolvedValue({ ok: true, value: deletion });
  client.commit.mockResolvedValue({ ok: true, value: { ...receipt, action: "delete" } });
  client.readView.mockResolvedValue({ ok: false, code: "not_found" });
  const { result } = await mounted(client);
  let listing!: Promise<void>;
  act(() => {
    listing = result.current.loadViews();
  });
  await act(() => result.current.mutate(deletion.content));
  expect(result.current.mutation.status).toBe("confirmed");
  await act(async () => {
    resolve({ ok: true, value: { items: [view], next_after: null } });
    await listing;
  });
  expect(result.current.views.status).toBe("idle");
  expect(result.current.detail.status).toBe("idle");
});
it("lista de pendências iniciada antes de descarte não recoloca operação removida", async () => {
  const client = adapter();
  let resolve!: (value: Awaited<ReturnType<SavedViewsAdapter["listPending"]>>) => void;
  client.listPending.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  client.readOperation
    .mockResolvedValueOnce({ ok: true, value: pending })
    .mockResolvedValueOnce({ ok: false, code: "not_found" });
  const { result } = await mounted(client);
  let listing!: Promise<void>;
  act(() => {
    listing = result.current.loadPending();
  });
  await act(() => result.current.discard(pending));
  await act(async () => {
    resolve({ ok: true, value: { items: [pending], next_after: null } });
    await listing;
  });
  expect(result.current.pending.status).toBe("idle");
  expect(result.current.mutation.status).toBe("discarded");
});
