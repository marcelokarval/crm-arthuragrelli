import { expect, it, vi } from "vitest";
vi.mock("./authority", () => ({ createRequestSavedViewAuthority: vi.fn() }));
vi.mock("./store", () => ({ createSavedViewStore: vi.fn() }));
vi.mock("@/lib/agent-engine/db/request-pool", () => ({ getRequestPool: vi.fn() }));
import {
  dispatchSavedViewHttp,
  savedViewHttpStatus,
  type SavedViewHttpDependencies,
} from "./http-transport";
import { SAVED_VIEW_M3_VERSION } from "./m3-selection-contract";
const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const who = { organization_id: id, actor_id: id, session_id: id };
const content = { action: "delete" as const, object_id: id, base_revision: 1 };
const operation = {
  operation_id: id,
  allocated_view_id: id,
  state: "pending",
  content,
  receipt: null,
};
const receipt = { operation_id: id, object_id: id, action: "delete", revision: 2, grant_id: null };
function deps() {
  return {
    freshHuman: vi.fn(async () => who),
    signal: new AbortController().signal,
    applicationManifest: () => null,
    store: {
      list: vi.fn(async () => ({ items: [], next_after: null })),
      listGrants: vi.fn(async () => ({ items: [], next_after: null })),
      readOperation: vi.fn(async () => operation),
      readView: vi.fn(),
      readLimits: vi.fn(async () => ({
        configuration_version: "v1",
        max_pending_reservations: 1,
        max_pending_operations: 1,
        max_views: 1,
      })),
      issue: vi.fn(async () => operation),
      commit: vi.fn(async () => receipt),
      discard: vi.fn(async () => ({ operation_id: id, state: "discarded" })),
    },
  } as unknown as SavedViewHttpDependencies;
}
it("dispatches human operations with final fresh identity and validated DTO", async () => {
  for (const input of [
    { operation: "list", view: "views", request: { limit: 1, after: null } },
    { operation: "list", view: "pending", request: { limit: 1, after: null } },
    { operation: "grants", object_id: id, request: { limit: 1, after: null } },
    { operation: "read", view: "operation", id },
    { operation: "limits" },
    { operation: "capabilities" },
    { operation: "issue", content },
    { operation: "commit", operation_id: id, content },
    { operation: "discard", operation_id: id },
  ]) {
    const d = deps();
    const result = await dispatchSavedViewHttp(input, d);
    expect(result.ok).toBe(true);
    expect(d.freshHuman).toHaveBeenCalledTimes(2);
  }
});
it("lê histórico M3 committed com owner atual e recusa resposta de outro objeto", async () => {
  const d = deps();
  d.m3History = vi.fn(async () => ({ contract_version: SAVED_VIEW_M3_VERSION,
    view: "committed", object_id: id, items: [], next_after_revision: null }));
  const request = { operation: "m3_history", request: { contract_version: SAVED_VIEW_M3_VERSION,
    view: "committed", object_id: id, limit: 10, after_revision: null } };
  expect(await dispatchSavedViewHttp(request, d)).toMatchObject({ ok: true, value: {
    operation: "m3_history", value: { view: "committed", object_id: id, items: [] },
  } });
  expect(d.freshHuman).toHaveBeenCalledTimes(2);
  d.m3History = vi.fn(async () => ({ contract_version: SAVED_VIEW_M3_VERSION,
    view: "committed", object_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", items: [], next_after_revision: null }));
  expect(await dispatchSavedViewHttp(request, d)).toEqual({ ok: false, code: "unavailable" });
});
it("refuses revoked or changed principal before returning any output", async () => {
  const d = deps();
  vi.mocked(d.freshHuman).mockRejectedValueOnce(new Error("forbidden"));
  expect(await dispatchSavedViewHttp({ operation: "issue", content }, d)).toEqual({
    ok: false,
    code: "forbidden",
  });
  expect(d.store.issue).not.toHaveBeenCalled();
  for (const field of ["organization_id", "actor_id", "session_id"]) {
    const d = deps();
    vi.mocked(d.freshHuman)
      .mockResolvedValueOnce(who)
      .mockResolvedValueOnce({ ...who, [field]: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" });
    expect(
      await dispatchSavedViewHttp({ operation: "commit", operation_id: id, content }, d),
    ).toEqual({ ok: false, code: "forbidden" });
    expect(d.store.commit).toHaveBeenCalledTimes(1);
  }
});
it("rejects mismatched receipt and masks unexpected SQL/provider errors", async () => {
  const d = deps();
  vi.mocked(d.store.commit).mockResolvedValueOnce({
    ...receipt,
    operation_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  } as never);
  expect(
    await dispatchSavedViewHttp({ operation: "commit", operation_id: id, content }, d),
  ).toEqual({ ok: false, code: "unavailable" });
  vi.mocked(d.store.commit).mockRejectedValueOnce(new Error("SQL secret details"));
  expect(
    await dispatchSavedViewHttp({ operation: "commit", operation_id: id, content }, d),
  ).toEqual({ ok: false, code: "unavailable" });
  expect(savedViewHttpStatus("operation_conflict")).toBe(409);
  expect(savedViewHttpStatus("grant_expired")).toBe(410);
});
it("aborts late work without retrying a mutation", async () => {
  const d = deps(),
    c = new AbortController();
  d.signal = c.signal;
  vi.mocked(d.store.commit).mockImplementationOnce(() => new Promise(() => undefined));
  const pending = dispatchSavedViewHttp({ operation: "commit", operation_id: id, content }, d);
  await vi.waitFor(() => expect(d.store.commit).toHaveBeenCalledTimes(1));
  c.abort();
  expect(await pending).toEqual({ ok: false, code: "unavailable" });
});
it("preserves byte-limit errors and pagination without automatic retries", async () => {
  const d = deps();
  vi.mocked(d.store.list).mockRejectedValueOnce(new Error("limit_exceeded"));
  expect(
    await dispatchSavedViewHttp(
      { operation: "list", view: "pending", request: { limit: 50, after: id } },
      d,
    ),
  ).toEqual({ ok: false, code: "limit_exceeded" });
  expect(d.store.list).toHaveBeenCalledTimes(1);
  vi.mocked(d.store.list).mockResolvedValueOnce({ items: [operation], next_after: id } as never);
  expect(
    await dispatchSavedViewHttp(
      { operation: "list", view: "pending", request: { limit: 1, after: id.toUpperCase() } },
      d,
    ),
  ).toEqual({
    ok: true,
    value: { operation: "list", view: "pending", value: { items: [operation], next_after: id } },
  });
  expect(d.store.list).toHaveBeenLastCalledWith("pending", { limit: 1, after: id });
});
it("validates read IDs, view ownership and grant target before output", async () => {
  const d = deps();
  vi.mocked(d.store.readOperation).mockResolvedValueOnce({
    ...operation,
    operation_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  } as never);
  expect(await dispatchSavedViewHttp({ operation: "read", view: "operation", id }, d)).toEqual({
    ok: false,
    code: "unavailable",
  });
  const { createGoldenFixture } = await import("../analytics/golden-fixture");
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
  vi.mocked(d.store.readView).mockResolvedValueOnce(view as never);
  expect((await dispatchSavedViewHttp({ operation: "read", view: "view", id }, d)).ok).toBe(true);
  vi.mocked(d.store.readView).mockResolvedValueOnce({
    ...view,
    owner_user_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  } as never);
  expect(await dispatchSavedViewHttp({ operation: "read", view: "view", id }, d)).toEqual({
    ok: false,
    code: "unavailable",
  });
  vi.mocked(d.store.listGrants).mockResolvedValueOnce({
    items: [
      {
        grant_id: id,
        object_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        executor: "journey_assistant",
        executor_version: "journey.assistant.v1",
        operations: ["update"],
        valid_from: "2026-01-01T00:00:00Z",
        valid_until: "2027-01-01T00:00:00Z",
        max_applications: 1,
        consumed: 0,
        state: "active",
        revoked_at: null,
      },
    ],
    next_after: null,
  } as never);
  expect(
    await dispatchSavedViewHttp(
      { operation: "grants", object_id: id, request: { limit: 1, after: null } },
      d,
    ),
  ).toEqual({ ok: false, code: "unavailable" });
});
