import { expect, it, vi } from "vitest";
import { createAnalyticsConversationStore } from "./analytics-conversation-store";
import type { AnalyticsStoredTurn } from "./analytics-contract";
const id = (n: number) => `90000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const scope = { organization_id: id(1), actor_id: id(2), context_run_id: id(3) };
const turn: AnalyticsStoredTurn = {
  turn_id: id(4),
  context_run_id: id(3),
  question: "Pergunta sintética",
  response: {
    status: "answered",
    blocks: [{ kind: "interpretation", text: "Interpretação sintética" }],
  },
  run_refs: [{ run_id: id(3), result_digest: "a".repeat(64) }],
  evidence_refs: [],
};
function setup() {
  const history = { ...scope, revision: 0, turns: [] as AnalyticsStoredTurn[] };
  const issued = {
    turn_id: id(4),
    context_run_id: id(3),
    expires_at: "2090-01-01T00:00:00.000001Z",
  };
  const client = {
    query: vi.fn(async (sql: string, _values?: unknown[]) => {
      if (sql.includes("check_conversation_live")) return { rows: [{ result: true }] } as never;
      if (sql.includes("append_conversation")) {
        history.turns = [turn];
        history.revision = 1;
        return { rows: [{ result: { turn_id: id(4), revision: 1 } }] };
      }
      if (sql.includes("load_conversation")) return { rows: [{ result: history }] };
      if (sql.includes("issue_conversation") || sql.includes("read_conversation_issuance"))
        return { rows: [{ result: issued }] };
      return { rows: [] };
    }),
    release: vi.fn(),
  };
  const principal = vi.fn(
    async (): Promise<{ organization_id: string; actor_id: string } | null> => ({
      organization_id: scope.organization_id,
      actor_id: scope.actor_id,
    }),
  );
  const authorize = vi.fn(async () => ({ organization_id: scope.organization_id }));
  return {
    history,
    client,
    principal,
    dependencies: { principal, storage: { authorize, connect: vi.fn(async () => client) } },
  };
}
it("pins trusted actor/org and rejects scope swaps before connection", async () => {
  const f = setup(),
    store = await createAnalyticsConversationStore(f.dependencies);
  await expect(store.load({ ...scope, actor_id: id(9) })).rejects.toThrow("forbidden");
  expect(f.dependencies.storage.connect).not.toHaveBeenCalled();
  f.principal.mockResolvedValueOnce(null);
  await expect(store.load(scope)).rejects.toThrow("forbidden");
  expect(f.dependencies.storage.connect).not.toHaveBeenCalled();
});
it("issues server ID and performs fresh committed issuance readback; retry never issues", async () => {
  const f = setup(),
    store = await createAnalyticsConversationStore(f.dependencies);
  const receipt = await store.issueTurn(id(3));
  expect(receipt.turn_id).toBe(id(4));
  expect(
    f.client.query.mock.calls.filter((c) => c[0].includes("issue_conversation_turn_v1")),
  ).toHaveLength(1);
  expect(f.client.query.mock.calls.filter((c) => c[0] === "commit")).toHaveLength(2);
  await store.readIssuedTurn(id(3), id(4));
  expect(
    f.client.query.mock.calls.filter((c) => c[0].includes("issue_conversation_turn_v1")),
  ).toHaveLength(1);
  expect(f.principal.mock.calls.length).toBeGreaterThan(4);
});
it("append receipt is followed by separate durable readback", async () => {
  const f = setup(),
    store = await createAnalyticsConversationStore(f.dependencies);
  expect(await store.append(scope, turn, 0)).toEqual({ turn_id: id(4), revision: 1 });
  expect(f.client.query.mock.calls.filter((c) => c[0] === "commit")).toHaveLength(2);
  expect(f.client.release).toHaveBeenCalledTimes(2);
  const ops = f.client.query.mock.calls.map((c) => c[0]);
  expect(ops.findIndex((x) => x.includes("load_conversation"))).toBeGreaterThan(
    ops.indexOf("commit"),
  );
});
it("preserves safe CAS errors and rolls back without exposing SQL details", async () => {
  for (const [raw, safe] of [
    ["conversation_conflict", "conversation_conflict"],
    ["private SQL detail", "unavailable"],
  ]) {
    const f = setup(),
      store = await createAnalyticsConversationStore(f.dependencies);
    f.client.query.mockImplementation(async (sql) => {
      if (sql.includes("append_conversation")) throw new Error(raw);
      return { rows: [] };
    });
    await expect(store.append(scope, turn, 0)).rejects.toThrow(safe);
    expect(f.client.query).toHaveBeenLastCalledWith("rollback");
    expect(f.client.release).toHaveBeenCalledOnce();
  }
});
it("revocation after SQL rolls back; wrong readback never reports success", async () => {
  const f = setup(),
    store = await createAnalyticsConversationStore(f.dependencies);
  f.principal
    .mockResolvedValueOnce({ organization_id: scope.organization_id, actor_id: scope.actor_id })
    .mockResolvedValueOnce(null);
  await expect(store.append(scope, turn, 0)).rejects.toThrow("forbidden");
  expect(f.client.query).toHaveBeenLastCalledWith("rollback");
  const g = setup(),
    other = await createAnalyticsConversationStore(g.dependencies);
  const original = g.client.query.getMockImplementation()!;
  g.client.query.mockImplementation(async (sql, values) =>
    sql.includes("load_conversation")
      ? { rows: [{ result: { ...scope, revision: 0, turns: [] } }] }
      : original(sql, values),
  );
  await expect(other.append(scope, turn, 0)).rejects.toThrow("unavailable");
});
it("invalid turn/revision fails before SQL and complete history stays bounded", async () => {
  const f = setup(),
    store = await createAnalyticsConversationStore(f.dependencies);
  await expect(store.append(scope, { ...turn, context_run_id: id(8) }, 0)).rejects.toThrow(
    "invalid_query",
  );
  await expect(store.append(scope, turn, -1)).rejects.toThrow("invalid_query");
  expect(f.dependencies.storage.connect).not.toHaveBeenCalled();
});
it("factory is lazy and a changed actor at final guard rolls back before the TTL gate", async () => {
  const f = setup();
  const store = await createAnalyticsConversationStore(f.dependencies);
  expect(f.principal).not.toHaveBeenCalled();
  f.principal
    .mockResolvedValueOnce({ organization_id: scope.organization_id, actor_id: scope.actor_id })
    .mockResolvedValueOnce({ organization_id: scope.organization_id, actor_id: id(9) });
  await expect(store.load(scope)).rejects.toThrow("forbidden");
  expect(
    f.client.query.mock.calls.some(
      ([sql]) => sql.includes("check_conversation_live") || sql === "commit",
    ),
  ).toBe(false);
  expect(f.client.query).toHaveBeenLastCalledWith("rollback");
});
