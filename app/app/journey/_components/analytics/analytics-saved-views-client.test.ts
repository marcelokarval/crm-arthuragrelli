import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useAnalyticsSavedViews } from "./analytics-saved-views";
import { createAnalyticsSavedViewsClient } from "./analytics-saved-views-client";
import { createGoldenFixture } from "@/lib/agrelli/journey/analytics/golden-fixture";
import { SAVED_VIEW_M3_VERSION } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  other = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
afterEach(cleanup);
const scope = { organizationId: id, ownerId: id, scopeKey: "synthetic-session" };
const signal = () => new AbortController().signal;
const content = { action: "delete" as const, object_id: id, base_revision: 1 };
const pending = {
  operation_id: id,
  allocated_view_id: id,
  state: "pending",
  content,
  receipt: null,
};
const receipt = { operation_id: id, object_id: id, action: "delete", revision: 2, grant_id: null };
const view = {
  id,
  organization_id: id,
  owner_user_id: id,
  revision: 1,
  definition: {
    contract_version: "journey.saved-view.v1",
    kind: "saved_view",
    name: "Synthetic",
    query: createGoldenFixture().result.run.query,
  },
};
const reply = (data: unknown) =>
  new Response(JSON.stringify({ data }), { headers: { "X-Request-Id": id } });
const client = (data: unknown) => {
  const fetcher = vi.fn(async () => reply(data));
  return { fetcher, adapter: createAnalyticsSavedViewsClient(scope, fetcher) };
};
it("implements every hook operation with validated DTO and server-owned helpers", async () => {
  const cases = [
    [
      { operation: "list", view: "views", value: { items: [view], next_after: id } },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) =>
        a.listViews({ limit: 1, after: null }, signal()),
    ],
    [
      { operation: "list", view: "pending", value: { items: [pending], next_after: null } },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) =>
        a.listPending({ limit: 1, after: null }, signal()),
    ],
    [
      { operation: "read", view: "view", value: view },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) => a.readView(id, signal()),
    ],
    [
      { operation: "read", view: "operation", value: pending },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) => a.readOperation(id, signal()),
    ],
    [
      { operation: "issue", value: pending },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) => a.issue(content, signal()),
    ],
    [
      { operation: "commit", value: receipt },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) => a.commit(id, content, signal()),
    ],
    [
      { operation: "discard", value: { operation_id: id, state: "discarded" } },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) => a.discard(id, signal()),
    ],
    [
      { operation: "grants", object_id: id, value: { items: [], next_after: null } },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) =>
        a.grants(id, { limit: 1, after: null }, signal()),
    ],
    [
      {
        operation: "limits",
        value: {
          configuration_version: "v1",
          max_pending_reservations: 1,
          max_pending_operations: 1,
          max_views: 1,
        },
      },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) => a.limits(signal()),
    ],
    [
      { operation: "capabilities", value: { application: "unavailable" } },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) => a.capabilities(signal()),
    ],
    [
      { operation: "m3_history", value: { contract_version: SAVED_VIEW_M3_VERSION,
        view: "committed", object_id: id, items: [], next_after_revision: null } },
      (a: ReturnType<typeof createAnalyticsSavedViewsClient>) => a.m3History(id, null, signal()),
    ],
  ] as const;
  for (const [data, call] of cases) {
    const { adapter, fetcher } = client(data);
    expect(await call(adapter)).toEqual({ ok: true, value: data.value, requestId: id });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]).toEqual([
      "/api/v1/acquisition/journey/saved-views",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
        signal: expect.any(AbortSignal),
      }),
    ]);
    const body = JSON.parse(
      (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].body as string,
    );
    expect(body.organizationId).toBeUndefined();
    expect(body.ownerId).toBeUndefined();
    expect(body.scopeKey).toBeUndefined();
  }
});
it("snapshots parsed inputs and scope before IO, preserving schema-defined UUID behavior", async () => {
  const target = { ...content, object_id: id.toUpperCase() },
    local = { ...scope, organizationId: id.toUpperCase() };
  const fetcher = vi.fn(async (_url: unknown, _init: RequestInit) => {
    target.base_revision = 99;
    local.ownerId = other;
    return reply({ operation: "issue", value: pending });
  });
  const adapter = createAnalyticsSavedViewsClient(local, fetcher as typeof fetch);
  expect((await adapter.issue(target, signal())).ok).toBe(true);
  expect(JSON.parse(fetcher.mock.calls[0]![1].body as string)).toEqual({
    operation: "issue",
    content,
  });
  const { adapter: reader } = client({
    operation: "read",
    view: "view",
    value: {
      ...view,
      id: id.toUpperCase(),
      definition: { ...view.definition, name: id.toUpperCase() },
    },
  });
  const result = await reader.readView(id.toUpperCase(), signal());
  expect(result.ok && result.value.id).toBe(id);
  expect(result.ok && result.value.definition.name).toBe(id.toUpperCase());
  const create = {
    action: "create",
    definition: {
      ...view.definition,
      query: {
        ...view.definition.query,
        connection_id: other.toUpperCase(),
        funnel_version_id: other.toUpperCase(),
      },
    },
  };
  const snapshot = {
    ...create,
    definition: {
      ...create.definition,
      query: { ...create.definition.query },
    },
  };
  const creator = vi.fn(async (_url: unknown, _init: RequestInit) => {
    create.definition.query.connection_id = id;
    return reply({ operation: "issue", value: { ...pending, content: snapshot } });
  });
  expect(
    (
      await createAnalyticsSavedViewsClient(scope, creator as typeof fetch).issue(
        create as never,
        signal(),
      )
    ).ok,
  ).toBe(true);
  expect(JSON.parse(creator.mock.calls[0]![1].body as string).content).toEqual(snapshot);
});
it("refuses invalid input and authority-bearing fields before fetch", async () => {
  const { adapter, fetcher } = client({ operation: "issue", value: pending });
  expect(await adapter.issue({ ...content, owner_user_id: id } as never, signal())).toEqual({
    ok: false,
    code: "invalid_query",
  });
  expect(await adapter.readView(" " + id, signal())).toEqual({ ok: false, code: "invalid_query" });
  expect(await adapter.listViews({ limit: 51, after: null }, signal())).toEqual({
    ok: false,
    code: "invalid_query",
  });
  expect(fetcher).not.toHaveBeenCalled();
});
it("checks operation, view, IDs, owner, org and issue content", async () => {
  for (const data of [
    { operation: "read", view: "operation", value: pending },
    { operation: "read", view: "view", value: { ...view, id: other } },
    { operation: "read", view: "view", value: { ...view, organization_id: other } },
    { operation: "read", view: "view", value: { ...view, owner_user_id: other } },
  ])
    expect(await client(data).adapter.readView(id, signal())).toMatchObject({
      ok: false,
      code: "unavailable",
    });
  expect(
    await client({
      operation: "issue",
      value: { ...pending, content: { ...content, base_revision: 2 } },
    }).adapter.issue(content, signal()),
  ).toMatchObject({ ok: false, code: "unavailable" });
  expect(
    await client({
      operation: "capabilities",
      value: { application: "available" },
    }).adapter.capabilities(signal()),
  ).toMatchObject({ ok: false, code: "unavailable" });
});
it("rejects inconsistent receipts and pending list contents", async () => {
  for (const changed of [
    { operation_id: other },
    { object_id: other },
    { action: "create" },
    { grant_id: other },
  ]) {
    expect(
      await client({ operation: "commit", value: { ...receipt, ...changed } }).adapter.commit(
        id,
        content,
        signal(),
      ),
    ).toMatchObject({ ok: false, code: "unavailable" });
  }
  const committed = { ...pending, state: "committed", receipt };
  expect(
    await client({
      operation: "list",
      view: "pending",
      value: { items: [committed], next_after: null },
    }).adapter.listPending({ limit: 1, after: null }, signal()),
  ).toMatchObject({ ok: false, code: "unavailable" });
  expect(
    await client({
      operation: "discard",
      value: { operation_id: other, state: "discarded" },
    }).adapter.discard(id, signal()),
  ).toMatchObject({ ok: false, code: "unavailable" });
});
it("bounds response bytes in the stream even with a misleading content-length", async () => {
  let cancelled = false;
  const body = new ReadableStream({
    start(c) {
      c.enqueue(new TextEncoder().encode("x".repeat(250_001)));
    },
    cancel() {
      cancelled = true;
    },
  });
  const fetcher = vi.fn(async () => new Response(body, { headers: { "Content-Length": "1" } }));
  expect(await createAnalyticsSavedViewsClient(scope, fetcher).capabilities(signal())).toEqual({
    ok: false,
    code: "limit_exceeded",
  });
  expect(cancelled).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it("preserves safe errors and pagination; never retries a failed mutation", async () => {
  const fetcher = vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          error: {
            code: "limit_exceeded",
            message: "raw private message",
            details: { secret: true },
          },
        }),
        { status: 422, headers: { "X-Request-Id": id } },
      ),
  );
  const adapter = createAnalyticsSavedViewsClient(scope, fetcher);
  expect(await adapter.listPending({ limit: 50, after: id.toUpperCase() }, signal())).toEqual({
    ok: false,
    code: "limit_exceeded",
    requestId: id,
  });
  expect(
    JSON.parse((fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)
      .request,
  ).toEqual({ limit: 50, after: id });
  expect(await adapter.commit(id, content, signal())).toEqual({
    ok: false,
    code: "limit_exceeded",
    requestId: id,
  });
  expect(fetcher).toHaveBeenCalledTimes(2);
  const broken = vi.fn(
    async () =>
      new Response(JSON.stringify({ error: { code: "SQL_SECRET", message: "raw detail" } }), {
        status: 500,
        headers: { "X-Request-Id": "secret detail" },
      }),
  );
  expect(await createAnalyticsSavedViewsClient(scope, broken).capabilities(signal())).toEqual({
    ok: false,
    code: "unavailable",
  });
});
it("rejects an aborted request before IO and after late fetch", async () => {
  const c = new AbortController(),
    fetcher = vi.fn(async () =>
      reply({ operation: "capabilities", value: { application: "unavailable" } }),
    );
  c.abort();
  await expect(
    createAnalyticsSavedViewsClient(scope, fetcher).capabilities(c.signal),
  ).rejects.toMatchObject({ name: "AbortError" });
  expect(fetcher).not.toHaveBeenCalled();
  const d = new AbortController();
  let resolve!: (value: Response) => void;
  const late = vi.fn(
    () =>
      new Promise<Response>((r) => {
        resolve = r;
      }),
  );
  const pendingCall = createAnalyticsSavedViewsClient(scope, late).capabilities(d.signal);
  const assertion = expect(pendingCall).rejects.toMatchObject({ name: "AbortError" });
  await vi.waitFor(() => expect(late).toHaveBeenCalled());
  d.abort();
  await assertion;
  resolve(reply({ operation: "capabilities", value: { application: "unavailable" } }));
  expect(late).toHaveBeenCalledTimes(1);
});
it("aborts a pending response stream without exposing late JSON", async () => {
  const c = new AbortController(),
    cancelled = vi.fn();
  const stream = new ReadableStream({
    pull: () => new Promise(() => undefined),
    cancel: cancelled,
  });
  const fetcher = vi.fn(async () => new Response(stream));
  const call = createAnalyticsSavedViewsClient(scope, fetcher).capabilities(c.signal);
  const assertion = expect(call).rejects.toMatchObject({ name: "AbortError" });
  await vi.waitFor(() => expect(fetcher).toHaveBeenCalled());
  c.abort();
  await assertion;
  expect(cancelled).toHaveBeenCalled();
});
it("rejects grant target mismatch, page overflow and malformed JSON/UTF-8", async () => {
  const grant = {
    grant_id: id,
    object_id: other,
    executor: "journey_assistant",
    executor_version: "journey.assistant.v1",
    operations: ["update"],
    valid_from: "2026-01-01T00:00:00Z",
    valid_until: "2027-01-01T00:00:00Z",
    max_applications: 1,
    consumed: 0,
    state: "active",
    revoked_at: null,
  };
  expect(
    await client({
      operation: "grants",
      object_id: id,
      value: { items: [grant], next_after: null },
    }).adapter.grants(id, { limit: 1, after: null }, signal()),
  ).toMatchObject({ ok: false, code: "unavailable" });
  expect(
    await client({
      operation: "list",
      view: "views",
      value: { items: [view, view], next_after: null },
    }).adapter.listViews({ limit: 1, after: null }, signal()),
  ).toMatchObject({ ok: false, code: "unavailable" });
  for (const body of ["{", new Uint8Array([0xff])]) {
    const fetcher = vi.fn(async () => new Response(body));
    expect(await createAnalyticsSavedViewsClient(scope, fetcher).capabilities(signal())).toEqual({
      ok: false,
      code: "unavailable",
    });
  }
});
it("preserves uppercase query content through the real hook issue/commit/readback correlation", async () => {
  const definition = {
    ...view.definition,
    query: {
      ...view.definition.query,
      connection_id: other.toUpperCase(),
      funnel_version_id: other.toUpperCase(),
    },
  };
  const content = { action: "create" as const, definition };
  const operation = { ...pending, content };
  const receipt = {
    operation_id: id,
    object_id: id,
    action: "create" as const,
    revision: 1,
    grant_id: null,
  };
  const committed = { ...operation, state: "committed", receipt };
  const storedView = { ...view, definition };
  const fetcher = vi.fn(async (_url: unknown, init: RequestInit) => {
    const input = JSON.parse(init.body as string);
    if (input.operation === "issue") {
      expect(input.content).toEqual(content);
      return reply({ operation: "issue", value: operation });
    }
    if (input.operation === "commit") {
      expect(input.content).toEqual(content);
      return reply({ operation: "commit", value: receipt });
    }
    if (input.operation === "read" && input.view === "operation")
      return reply({ operation: "read", view: "operation", value: committed });
    if (input.operation === "read" && input.view === "view")
      return reply({ operation: "read", view: "view", value: storedView });
    throw new Error("unexpected_operation");
  });
  const adapter = createAnalyticsSavedViewsClient(scope, fetcher as typeof fetch);
  const { result } = renderHook(() => useAnalyticsSavedViews(scope, adapter));
  await act(async () => {});
  await act(() => result.current.mutate(content as never));
  expect(result.current.mutation.status).toBe("confirmed");
  expect(result.current.mutation.operation?.content).toEqual(content);
  expect(fetcher.mock.calls.map(([, init]) => JSON.parse(init.body as string).operation)).toEqual([
    "issue",
    "commit",
    "read",
    "read",
  ]);
});
it("cancels open invalid UTF-8 streams without awaiting cancel or leaking its rejection", async () => {
  for (const mode of ["resolved", "rejected", "pending"]) {
    const cancel = vi.fn(() =>
      mode === "rejected"
        ? Promise.reject(new Error("cancel_failure"))
        : mode === "pending"
          ? new Promise<void>(() => undefined)
          : Promise.resolve(),
    );
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([255]));
      },
      cancel,
    });
    const response = new Response(stream),
      fetcher = vi.fn(async () => response);
    expect(await createAnalyticsSavedViewsClient(scope, fetcher).capabilities(signal())).toEqual({
      ok: false,
      code: "unavailable",
    });
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(response.body?.locked).toBe(false);
    await Promise.resolve();
  }
});
it("does not cancel a successfully consumed stream", async () => {
  const cancel = vi.fn();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        new TextEncoder().encode(
          JSON.stringify({
            data: { operation: "capabilities", value: { application: "unavailable" } },
          }),
        ),
      );
      controller.close();
    },
    cancel,
  });
  const response = new Response(stream),
    fetcher = vi.fn(async () => response);
  expect(await createAnalyticsSavedViewsClient(scope, fetcher).capabilities(signal())).toEqual({
    ok: true,
    value: { application: "unavailable" },
  });
  expect(cancel).not.toHaveBeenCalled();
  expect(response.body?.locked).toBe(false);
});
