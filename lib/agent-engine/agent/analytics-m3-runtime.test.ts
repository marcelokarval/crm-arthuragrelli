// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { createGoldenFixture } from "@/lib/agrelli/journey/analytics/golden-fixture";
import { dispatchAnalytics } from "@/lib/agrelli/journey/analytics/transport";
import { createRequestSavedViewAuthority } from "@/lib/agrelli/journey/saved-views/authority";
import { createRequestSavedViewM3Store } from "@/lib/agrelli/journey/saved-views/m3-store";
import { createSavedViewStore } from "@/lib/agrelli/journey/saved-views/store";
import { getRequestPool } from "../db/request-pool";
import { createRequestAnalyticsM3Runtime } from "./analytics-m3-runtime";

vi.mock("@/lib/agrelli/journey/analytics/transport", () => ({ dispatchAnalytics: vi.fn() }));
vi.mock("@/lib/agrelli/journey/saved-views/authority", () => ({ createRequestSavedViewAuthority: vi.fn() }));
vi.mock("@/lib/agrelli/journey/saved-views/m3-store", () => ({ createRequestSavedViewM3Store: vi.fn() }));
vi.mock("@/lib/agrelli/journey/saved-views/store", () => ({ createSavedViewStore: vi.fn() }));
vi.mock("../db/request-pool", () => ({ getRequestPool: vi.fn() }));

const id = (n: number) => `90000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const result = createGoldenFixture().result;
const context = result.run.run_id;
const turn = id(4);
const actor = id(3);
const selection = { object_id: id(5), base_revision: 1 };
const definition = { contract_version: "journey.saved-view.v1" as const, kind: "saved_view" as const,
  name: "Visão sintética", query: result.run.query };
const original = { id: selection.object_id, organization_id: result.run.organization_id,
  owner_user_id: actor, revision: 1, definition };

function fixture() {
  let view = original;
  const issued: { binding: Record<string, unknown>; tool: string }[] = [];
  const events: string[] = [];
  const invocation = { organization_id: original.organization_id, actor_id: actor,
    session_id: id(6), context_run_id: context, turn_id: turn,
    expires_at: "2099-01-01T00:00:00Z", nonce: id(7),
    executor: "journey_assistant", executor_version: "journey.assistant.v1" };
  const authority = { issueInvocation: vi.fn(async () => invocation),
    revalidate: vi.fn(async () => invocation), freshHuman: vi.fn(async () => invocation) };
  const human = { readView: vi.fn(async () => view) };
  const proposal = { contract_version: "journey.saved-view.m3.v1" as const,
    kind: "proposal" as const, persistence: "transient" as const, application: "not_applied" as const,
    selection, before: { object_id: original.id, revision: 1, definition },
    proposed_definition: definition, changed_fields: [] };
  const store = {
    claimAttempt: vi.fn(async () => { events.push("claim"); return { handle: {}, receipt: { outcome: "fresh" } }; }),
    issueCall: vi.fn(async (_handle: unknown, slot: number, raw: { tool: string }) => {
      events.push(`issue:${slot}:${raw.tool}`);
      const binding = { organization_id: original.organization_id, owner_user_id: actor,
        context_run_id: context, turn_id: turn, tool_slot: slot, server_call_id: id(10 + slot) };
      issued.push({ binding, tool: raw.tool });
      return { receipt: { outcome: "fresh", binding }, ...(raw.tool.startsWith("saved_view_") ? { handle: {} } : {}) };
    }),
    propose: vi.fn(async () => { events.push("proposal"); return proposal; }),
    change: vi.fn(async () => { events.push("change"); return {
      contract_version: "journey.saved-view.m3.v1", kind: "no_change", selection,
      current: { object_id: original.id, revision: 1, definition },
      grant: "not_evaluated", quota: "not_consumed",
    }; }),
    readVersion: vi.fn(async () => view),
    recoverAttempt: vi.fn(async () => ({ state: "recovery_only",
      binding: { organization_id: original.organization_id, owner_user_id: actor },
      m3_binding: { selection }, calls: issued.map(({ binding, tool }) => ({ binding, tool })) })),
  };
  vi.mocked(createRequestSavedViewAuthority).mockReturnValue(authority as never);
  vi.mocked(createSavedViewStore).mockReturnValue(human as never);
  vi.mocked(createRequestSavedViewM3Store).mockReturnValue(store as never);
  vi.mocked(getRequestPool).mockReturnValue({ connect: vi.fn() } as never);
  vi.mocked(dispatchAnalytics).mockResolvedValue({ ok: true, value: result });
  const minimize = vi.fn();
  const conversation = { readIssuedTurn: vi.fn(async () => ({ context_run_id: context, turn_id: turn, expires_at: invocation.expires_at })) };
  const storage = { authorize: vi.fn(async () => ({ organization_id: original.organization_id })), connect: vi.fn() };
  const create = () => createRequestAnalyticsM3Runtime("request", new AbortController().signal,
    { context_run_id: context, turn_id: turn, selection }, conversation as never, storage, minimize);
  return { create, store, human, authority, minimize, conversation, events, setView: (next: typeof original) => { view = next; } };
}
beforeEach(() => vi.clearAllMocks());

it("registra cada slot antes da execução e publica apenas artefato correlacionado ao readback", async () => {
  const f = fixture();
  const m3 = await f.create();
  await m3.begin("Pergunta protegida");
  await m3.executeTool(0, "analytics_read_run", { run_id: context }, async () => {
    f.events.push("analytics"); return result;
  });
  const artifact = await m3.executeTool(1, "saved_view_proposal", { operation: "update", definition }, async () => {
    throw new Error("analytics must not run");
  });
  expect(artifact).toMatchObject({ kind: "proposal", application: "not_applied" });
  expect(f.events).toEqual(["claim", "issue:0:analytics_read_run", "analytics", "issue:1:saved_view_proposal", "proposal"]);
  const envelope = await m3.envelope();
  expect(envelope.artifacts).toHaveLength(1);
  expect(envelope.artifacts[0]).toMatchObject({ tool_slot: 1, server_call_id: id(11), artifact: { kind: "proposal" } });
  expect(f.store.recoverAttempt).toHaveBeenCalledWith({ context_run_id: context, turn_id: turn });
  expect(f.minimize).toHaveBeenCalledWith(definition);
});

it("recusa revisão trocada antes do claim e não emite ferramenta", async () => {
  const f = fixture();
  f.setView({ ...original, revision: 2 });
  await expect(f.create()).rejects.toThrow("version_conflict");
  expect(f.store.claimAttempt).not.toHaveBeenCalled();
  expect(f.store.issueCall).not.toHaveBeenCalled();
});

it("recusa recibo de outro slot antes de executar analytics", async () => {
  const f = fixture();
  f.store.issueCall.mockImplementationOnce(async () => ({ receipt: { outcome: "fresh",
    binding: { organization_id: original.organization_id, owner_user_id: actor,
      context_run_id: context, turn_id: turn, tool_slot: 3, server_call_id: id(10) } } }));
  const m3 = await f.create();
  await m3.begin("Pergunta protegida");
  const analytics = vi.fn(async () => result);
  await expect(m3.executeTool(0, "analytics_read_run", { run_id: context }, analytics)).rejects.toThrow("conversation_conflict");
  expect(analytics).not.toHaveBeenCalled();
});
