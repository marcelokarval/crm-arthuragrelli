import type * as AnalyticsCore from "./analytics-turn";
import type * as AnalyticsConfiguration from "@/lib/agrelli/journey/analytics/configuration";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createGoldenFixture } from "@/lib/agrelli/journey/analytics/golden-fixture";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import { SAVED_VIEW_M3_VERSION } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
import { dispatchAnalytics } from "@/lib/agrelli/journey/analytics/transport";
import { runAnalyticsTurn, loadAnalyticsConversation } from "./analytics-turn";
import {
  createRequestAnalyticsChannel,
  awaitAnalyticsOperation,
  createAnalyticsChannel,
  createAnalyticsModelBridge,
  assertMinimizedAnalyticsData,
  type AnalyticsChannelDependencies,
} from "./analytics-channel";
import type { RunModelCallInput, runModelCall, ModelMessage } from "../edge/llm/run-model-call";

vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/agrelli/journey/analytics/auth-adapters", () => ({
  analyticsDependencies: vi.fn(),
}));
vi.mock("@/lib/agrelli/journey/analytics/transport", () => ({ dispatchAnalytics: vi.fn() }));
vi.mock("@/lib/ai/dispatcher/rate-limit", () => ({ checkRateLimit: vi.fn() }));
vi.mock("./analytics-conversation-store", () => ({ createAnalyticsConversationStore: vi.fn() }));
vi.mock("./analytics-turn", () => ({
  runAnalyticsTurn: vi.fn(),
  loadAnalyticsConversation: vi.fn(),
}));
vi.mock("../edge/llm/run-model-call", () => ({
  runModelCall: vi.fn(),
  llmEdgeConfigFromEnv: vi.fn(),
}));
vi.mock("@/lib/agrelli/journey/analytics/configuration", () => ({
  validateJourneyConfiguration: vi.fn((v: unknown) => v),
}));
const id = "90000000-0000-4000-8000-000000000001";
const fixture = createGoldenFixture().result;
const tool = (toolCallId: string, toolName = "analytics_read_run") => ({
  type: "tool-call" as const,
  toolCallId,
  toolName,
  input: { run_id: id },
});
const base = (): RunModelCallInput => ({
  tenantId: id,
  purpose: "journey_analytics",
  maxSteps: 1,
  messages: [
    { role: "user", content: "{}" },
    { role: "user", content: "{}" },
  ],
  tools: { analytics_execute: {}, analytics_read_run: {}, analytics_evidence: {} } as never,
});
const reply = (calls: ReturnType<typeof tool>[], messages?: unknown[]) =>
  ({
    result: {
      text: "",
      toolCalls: calls,
      response: { messages: messages ?? [{ role: "assistant", content: calls }] },
    },
  }) as Awaited<ReturnType<typeof runModelCall>>;
function pairs(calls: ReturnType<typeof tool>[]): ModelMessage[] {
  return calls.flatMap((call) => [
    { role: "assistant", content: [call] },
    {
      role: "tool",
      content: [
        {
          type: "tool-result",
          toolCallId: call.toolCallId,
          toolName: call.toolName,
          output: { type: "json", value: { authorized: true } },
        },
      ],
    },
  ]) as ModelMessage[];
}
beforeEach(() => vi.clearAllMocks());
describe("request-only canonical replay", () => {
  it("roundtrips grouped multi-tools with protocol metadata and only A results", async () => {
    const calls = [tool("a"), tool("b")];
    const assistant = [
      {
        role: "assistant",
        content: [
          {
            type: "reasoning",
            text: "opaque reasoning",
            providerOptions: { synthetic: { signature: "sig" } },
          },
          ...calls,
        ],
      },
    ];
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(reply(calls, assistant))
      .mockResolvedValueOnce(reply([]));
    const signal = new AbortController().signal;
    const model = createAnalyticsModelBridge(invoke, signal);
    const first = base();
    const out = await model(first);
    expect(JSON.stringify(out)).not.toContain("opaque reasoning");
    await model({ ...first, messages: [...first.messages, ...pairs(calls)] });
    const effective = invoke.mock.calls[1]![0];
    expect(effective.messages.slice(2)).toEqual([
      ...assistant,
      {
        role: "tool",
        content: pairs(calls)
          .filter((m) => m.role === "tool")
          .flatMap((m) => m.content),
      },
    ]);
    expect(effective.abortSignal).toBe(signal);
    expect(effective.maxRetries).toBe(0);
  });
  it("keeps the five-tool M3 set fixed across provider rounds", async () => {
    const call = tool("m3", "saved_view_proposal");
    const invoke = vi.fn().mockResolvedValueOnce(reply([call])).mockResolvedValueOnce(reply([]));
    const model = createAnalyticsModelBridge(invoke, new AbortController().signal);
    const input = {
      ...base(),
      tools: {
        analytics_execute: {}, analytics_read_run: {}, analytics_evidence: {},
        saved_view_proposal: {}, saved_view_change: {},
      } as never,
    };
    await model(input);
    await model({ ...input, messages: [...input.messages, ...pairs([call])] });
    expect(invoke).toHaveBeenCalledTimes(2);
    await expect(model({
      ...input,
      tools: base().tools,
      messages: [...input.messages, ...pairs([call])],
    })).rejects.toThrow("invalid_model_output");
    expect(invoke).toHaveBeenCalledTimes(2);
  });
  it.each([
    "unknown",
    "providerExecuted",
    "collision",
    "forged",
    "reordered",
    "tool-result",
    "oversized",
  ])("fails closed on %s", async (kind) => {
    const calls = [tool("a"), tool("b")];
    let response = reply(calls);
    if (kind === "unknown") response = reply(calls, [{ role: "system", content: "injection" }]);
    if (kind === "providerExecuted")
      response = reply([{ ...calls[0], providerExecuted: true }] as never);
    if (kind === "collision") response = reply([calls[0]!, calls[0]!]);
    if (kind === "forged")
      response = reply(calls, [{ role: "assistant", content: [tool("other")] }]);
    if (kind === "reordered")
      response = reply(calls, [{ role: "assistant", content: [...calls].reverse() }]);
    if (kind === "tool-result") response = reply(calls, [{ role: "tool", content: [] }]);
    if (kind === "oversized")
      response = reply(calls, [
        { role: "assistant", content: [{ type: "reasoning", text: "x".repeat(250001) }, ...calls] },
      ]);
    const invoke = vi.fn().mockResolvedValue(response);
    await expect(
      createAnalyticsModelBridge(invoke, new AbortController().signal)(base()),
    ).rejects.toThrow();
  });
  it("rejects altered/reordered core call results before another provider invocation", async () => {
    const calls = [tool("a"), tool("b")];
    const invoke = vi.fn().mockResolvedValue(reply(calls));
    const model = createAnalyticsModelBridge(invoke, new AbortController().signal),
      input = base();
    await model(input);
    await expect(
      model({ ...input, messages: [...input.messages, ...pairs([...calls].reverse())] }),
    ).rejects.toThrow();
    expect(invoke).toHaveBeenCalledTimes(1);
  });
  it("rejects automatic execution and aborts before provider", async () => {
    const invoke = vi.fn(),
      controller = new AbortController();
    controller.abort();
    await expect(createAnalyticsModelBridge(invoke, controller.signal)(base())).rejects.toThrow();
    expect(invoke).not.toHaveBeenCalled();
    const input = base();
    input.tools!.analytics_execute!.execute = vi.fn() as never;
    await expect(
      createAnalyticsModelBridge(invoke, new AbortController().signal)(input),
    ).rejects.toThrow();
    expect(invoke).not.toHaveBeenCalled();
  });
});
function harness() {
  const store = {
    load: vi.fn(),
    append: vi.fn(),
    issueTurn: vi.fn().mockResolvedValue({
      turn_id: id,
      context_run_id: id,
      expires_at: "2026-10-02T23:59:59.000Z",
    }),
    readIssuedTurn: vi.fn().mockResolvedValue({
      turn_id: id,
      context_run_id: id,
      expires_at: "2026-10-02T23:59:59.000Z",
    }),
  };
  const deps: AnalyticsChannelDependencies = {
    principal: vi.fn().mockResolvedValue({ organization_id: id, actor_id: id }),
    storage: { authorize: vi.fn().mockResolvedValue({ organization_id: id }), connect: vi.fn() },
    store: vi.fn().mockResolvedValue(store),
    model: vi.fn(() => vi.fn().mockResolvedValue({ result: { text: "{}", toolCalls: [] } })),
    limit: vi.fn().mockResolvedValue(true),
  };
  return { deps, store, run: createAnalyticsChannel(new AbortController().signal, deps) };
}
describe("trusted lazy channel", () => {
  it("recusa seleção M3 sem dispatcher antes de configurar provider", async () => {
    const h = harness();
    const response = await h.run({
      operation: "ask", context_run_id: id, turn_id: id,
      question: "Proponha uma visão", selection: { object_id: id, base_revision: 1 },
    });
    expect(response).toEqual({ ok: false, code: "unavailable" });
    expect(h.store.readIssuedTurn).toHaveBeenCalledWith(id, id);
    expect(h.deps.model).not.toHaveBeenCalled();
    expect(runAnalyticsTurn).not.toHaveBeenCalled();
  });
  it("history and issuance never create a provider", async () => {
    const h = harness();
    vi.mocked(loadAnalyticsConversation).mockResolvedValue({ ok: false, code: "not_found" });
    await h.run({ operation: "history", context_run_id: id });
    expect(await h.run({ operation: "issue", context_run_id: id })).toMatchObject({ ok: true });
    expect(h.deps.model).not.toHaveBeenCalled();
    expect(runAnalyticsTurn).not.toHaveBeenCalled();
  });
  it.each(["issuance", "text", "rate", "revoked"])(
    "does not reach core/provider after %s refusal",
    async (kind) => {
      const h = harness();
      if (kind === "issuance") h.store.readIssuedTurn.mockRejectedValue(new Error("not_found"));
      if (kind === "rate") vi.mocked(h.deps.limit).mockResolvedValue(false);
      if (kind === "revoked") vi.mocked(h.deps.principal).mockResolvedValue(null);
      expect(
        await h.run({
          operation: "ask",
          context_run_id: id,
          turn_id: id,
          question: kind === "text" ? "https://private.test" : "Compare 30 dias",
        }),
      ).toMatchObject({ ok: false });
      expect(h.deps.model).not.toHaveBeenCalled();
      expect(runAnalyticsTurn).not.toHaveBeenCalled();
    },
  );
  it("a completed retry avoids provider config and new issuance", async () => {
    const h = harness();
    vi.mocked(runAnalyticsTurn).mockResolvedValue({ ok: false, code: "conversation_conflict" });
    await h.run({ operation: "ask", context_run_id: id, turn_id: id, question: "Compare 30 dias" });
    expect(h.store.readIssuedTurn).toHaveBeenCalledWith(id, id);
    expect(h.store.issueTurn).not.toHaveBeenCalled();
    expect(h.deps.model).not.toHaveBeenCalled();
  });
  it("loads minimized labels under current authority and rejects version drift", async () => {
    const h = harness();
    const pages = [...fixture.run.query.entry_pages, ...fixture.run.query.target_pages];
    const config = {
      ...fixture.run.query,
      configuration_version: "config.v1",
      versions: fixture.run.versions,
      labels: pages.map((page) => ({
        page: analyticsPageKey(page),
        label: "https://private.test",
      })),
    };
    vi.mocked(dispatchAnalytics).mockResolvedValue({ ok: true, value: config } as never);
    vi.mocked(runAnalyticsTurn).mockImplementation(async (_input, deps) => {
      const metadata = (await deps.contextMetadata!([fixture])) as {
        runs: { pages: { label_status: string }[] }[];
      };
      expect(metadata.runs[0]!.pages.every((p) => p.label_status === "omitted")).toBe(true);
      vi.mocked(dispatchAnalytics).mockResolvedValue({
        ok: true,
        value: { ...config, configuration_version: "changed" },
      } as never);
      await expect(deps.contextMetadata!([fixture])).rejects.toThrow("unavailable");
      return { ok: false, code: "unavailable" };
    });
    await h.run({ operation: "ask", context_run_id: id, turn_id: id, question: "Compare páginas" });
    expect(dispatchAnalytics).toHaveBeenCalledWith(
      { operation: "read_configuration", funnel_version_id: fixture.run.query.funnel_version_id },
      expect.anything(),
    );
  });
  it("rejects known sensitive DTO strings but permits technical references", () => {
    expect(() => assertMinimizedAnalyticsData(fixture)).not.toThrow();
    expect(() => assertMinimizedAnalyticsData({ label: "a@example.test" })).toThrow(
      "content_rejected",
    );
  });
});

it("integrates the actual A core through issuance, authenticated labels, deterministic answer and persistent retry", async () => {
  const actual = await vi.importActual<typeof AnalyticsCore>("./analytics-turn");
  const configuration = await vi.importActual<typeof AnalyticsConfiguration>(
    "@/lib/agrelli/journey/analytics/configuration",
  );
  const { validateJourneyConfiguration } =
    await import("@/lib/agrelli/journey/analytics/configuration");
  const { JOURNEY_RETAINED_VERSIONS } =
    await import("@/lib/agrelli/journey/analytics/configuration-contract");
  const { ANALYTICS_INVESTIGATOR_CATALOG } =
    await import("@/lib/agrelli/journey/analytics/investigator-contract");
  const retained = {
    ...fixture,
    run: {
      ...fixture.run,
      versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture-retention-v1" },
    },
  };
  const h = harness();
  vi.mocked(h.deps.principal).mockResolvedValue({
    organization_id: retained.run.organization_id,
    actor_id: id,
  });
  vi.mocked(h.deps.storage.authorize).mockResolvedValue({
    organization_id: retained.run.organization_id,
  });
  const pages = [...retained.run.query.entry_pages, ...retained.run.query.target_pages];
  // Synthetic configuration for the A/channel boundary; authoritative configuration has its own suite.
  const config = {
    organization_id: retained.run.organization_id,
    connection_id: retained.run.query.connection_id,
    funnel_version_id: retained.run.query.funnel_version_id,
    configuration_version: "config.v1",
    analytic_origin: retained.run.inputs.anchor_replay.partition_origin,
    policy: retained.run.query.policy,
    entry_pages: retained.run.query.entry_pages,
    target_pages: retained.run.query.target_pages,
    known_history_gaps: [],
    retention: { version: "fixture-retention-v1", run_ttl_ms: 100000, cursor_ttl_ms: 10000 },
    investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
    versions: retained.run.versions,
    labels: pages.map((page, i) => ({ page: analyticsPageKey(page), label: `Página ${i}` })),
  };
  vi.mocked(validateJourneyConfiguration).mockImplementation(
    configuration.validateJourneyConfiguration,
  );
  vi.mocked(dispatchAnalytics).mockImplementation(async (raw) => {
    const op = raw as { operation: string };
    return { ok: true, value: op.operation === "read_configuration" ? config : retained } as never;
  });
  let turns: unknown[] = [],
    revision = 0;
  h.store.load.mockImplementation(async (scope) => ({ ...scope, turns, revision }));
  h.store.append.mockImplementation(async (_scope, turn, expected) => {
    expect(expected).toBe(revision);
    turns = [...turns, turn];
    return { turn_id: turn.turn_id, revision: ++revision };
  });
  const model = vi.fn().mockResolvedValue({
    result: {
      text: JSON.stringify({
        status: "answered",
        blocks: [{ kind: "metric", run_id: retained.run.run_id, path: "totals.matured_rate" }],
      }),
      toolCalls: [],
    },
  });
  vi.mocked(h.deps.model).mockReturnValue(model);
  vi.mocked(runAnalyticsTurn).mockImplementation(actual.runAnalyticsTurn);
  const request = {
    operation: "ask",
    context_run_id: retained.run.run_id,
    turn_id: id,
    question: "Compare os últimos 30 dias",
  };
  const first = await h.run(request);
  expect(first).toMatchObject({
    ok: true,
    value: {
      answer: {
        context_run_id: retained.run.run_id,
        blocks: [{ value: retained.totals.matured_rate }],
      },
      context_metadata: { runs: [{ run_id: retained.run.run_id }] },
    },
  });
  expect(JSON.stringify(turns)).not.toContain("Página 0");
  expect(await h.run(request)).toEqual(first);
  expect(model).toHaveBeenCalledTimes(1);
  expect(h.store.append).toHaveBeenCalledTimes(1);
  const secondTurn = "90000000-0000-4000-8000-000000000002";
  const selection = { object_id: id, base_revision: 1 };
  const m3 = {
    modelContext: { selection, definition: { name: "Visão sintética" } },
    begin: vi.fn(), revalidate: vi.fn(), executeTool: vi.fn(),
    envelope: vi.fn(async () => ({
      contract_version: SAVED_VIEW_M3_VERSION,
      context_run_id: retained.run.run_id, turn_id: secondTurn, selection, artifacts: [],
    })),
  };
  h.deps.m3 = vi.fn(async () => m3);
  const selected = await h.run({ ...request, turn_id: secondTurn, selection });
  expect(selected).toMatchObject({ ok: true, value: { m3: { turn_id: secondTurn, selection, artifacts: [] } } });
  expect(h.deps.m3).toHaveBeenCalledWith(selection, retained.run.run_id, secondTurn, expect.anything());
  expect(m3.begin).toHaveBeenCalledWith(request.question);
  expect(m3.envelope).toHaveBeenCalledOnce();
  expect(h.store.append).toHaveBeenCalledTimes(2);
  expect(await h.run({ ...request, turn_id: secondTurn, selection })).toEqual({
    ok: false, code: "conversation_conflict",
  });
  expect(h.deps.m3).toHaveBeenCalledTimes(1);
  expect(model).toHaveBeenCalledTimes(2);
  expect(h.store.append).toHaveBeenCalledTimes(2);
});

it("counts reconciled opaque metadata together with current context and aborts late provider output", async () => {
  const calls = [tool("a")],
    input = base();
  const invoke = vi
    .fn()
    .mockResolvedValue(
      reply(calls, [
        { role: "assistant", content: [{ type: "reasoning", text: "x".repeat(130000) }, ...calls] },
      ]),
    );
  const controller = new AbortController(),
    model = createAnalyticsModelBridge(invoke, controller.signal);
  await model(input);
  const messages = [...input.messages, ...pairs(calls)];
  messages[1] = { role: "user", content: JSON.stringify({ context_metadata: "x".repeat(130000) }) };
  await expect(model({ ...input, messages })).rejects.toThrow("limit_exceeded");
  expect(invoke).toHaveBeenCalledTimes(1);
  const late = createAnalyticsModelBridge(async () => {
    controller.abort();
    return reply([]);
  }, controller.signal);
  await expect(late(base())).rejects.toThrow();
});

// ai's installed toResponseMessages includes this property even when undefined.
// These are protocol fixtures, not evidence of a live provider's behavior.
it.each([undefined, false])(
  "roundtrips canonical SDK providerExecuted=%s",
  async (providerExecuted) => {
    const calls = [tool("canonical")];
    const assistant = [
      {
        role: "assistant",
        content: [
          {
            ...calls[0],
            providerExecuted,
            providerOptions: { synthetic: { signature: "protocol-only" } },
          },
        ],
      },
    ];
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(reply(calls, assistant))
      .mockResolvedValueOnce(reply([]));
    const model = createAnalyticsModelBridge(invoke, new AbortController().signal);
    const input = base();
    await model(input);
    await model({ ...input, messages: [...input.messages, ...pairs(calls)] });
    expect(invoke.mock.calls[1]![0].messages[2]).toEqual(assistant[0]);
  },
);
it.each([true, null, "false"])(
  "rejects providerExecuted=%s in SDK response messages even if returned calls omit it",
  async (providerExecuted) => {
    const calls = [tool("canonical")];
    const invoke = vi
      .fn()
      .mockResolvedValue(
        reply(calls, [{ role: "assistant", content: [{ ...calls[0], providerExecuted }] }]),
      );
    await expect(
      createAnalyticsModelBridge(invoke, new AbortController().signal)(base()),
    ).rejects.toThrow();
    expect(invoke).toHaveBeenCalledTimes(1);
  },
);

function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
describe("whole channel deadline", () => {
  it.each(["principal", "limit", "store"] as const)(
    "settles with never-resolving %s and prevents late next steps",
    async (dependency) => {
      const h = harness(),
        controller = new AbortController(),
        pending = deferred<unknown>();
      vi.mocked(h.deps[dependency]).mockReturnValue(pending.promise as never);
      const run = createAnalyticsChannel(controller.signal, h.deps);
      const response = run({ operation: "issue", context_run_id: id });
      await vi.waitFor(() => expect(h.deps[dependency]).toHaveBeenCalled());
      controller.abort();
      expect(await response).toEqual({ ok: false, code: "unavailable" });
      pending.resolve(
        dependency === "principal"
          ? { organization_id: id, actor_id: id }
          : dependency === "limit"
            ? true
            : h.store,
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (dependency === "principal") expect(h.deps.limit).not.toHaveBeenCalled();
      if (dependency !== "store") expect(h.deps.store).not.toHaveBeenCalled();
      expect(h.store.issueTurn).not.toHaveBeenCalled();
      expect(h.deps.model).not.toHaveBeenCalled();
    },
  );
  it("does not call any dependency when already aborted", async () => {
    const h = harness(),
      controller = new AbortController();
    controller.abort();
    expect(
      await createAnalyticsChannel(
        controller.signal,
        h.deps,
      )({ operation: "issue", context_run_id: id }),
    ).toEqual({ ok: false, code: "unavailable" });
    expect(h.deps.principal).not.toHaveBeenCalled();
    expect(h.deps.store).not.toHaveBeenCalled();
  });
  it("observes late rejection and cleans listeners both on success and abort", async () => {
    const controller = new AbortController(),
      pending = deferred<number>();
    const add = vi.spyOn(controller.signal, "addEventListener"),
      remove = vi.spyOn(controller.signal, "removeEventListener");
    const operation = awaitAnalyticsOperation(controller.signal, () => pending.promise);
    await Promise.resolve();
    controller.abort();
    await expect(operation).rejects.toThrow("unavailable");
    pending.reject(new Error("late synthetic failure"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(remove).toHaveBeenCalledWith("abort", add.mock.calls[0]![1]);
    const fresh = new AbortController(),
      removeSuccess = vi.spyOn(fresh.signal, "removeEventListener");
    expect(await awaitAnalyticsOperation(fresh.signal, async () => 7)).toBe(7);
    expect(removeSuccess).toHaveBeenCalledTimes(1);
  });
  it("aborts a pending history load and prevents late append/provider", async () => {
    const h = harness(),
      controller = new AbortController(),
      pending = deferred<unknown>();
    h.store.load.mockReturnValue(pending.promise);
    vi.mocked(loadAnalyticsConversation).mockImplementation(async (_run, deps) => {
      const scope = { organization_id: id, actor_id: id, context_run_id: id };
      await deps.conversation.load(scope);
      await deps.conversation.append(scope, {} as never, 0);
      return { ok: false, code: "unavailable" };
    });
    const response = createAnalyticsChannel(
      controller.signal,
      h.deps,
    )({ operation: "history", context_run_id: id });
    await vi.waitFor(() => expect(h.store.load).toHaveBeenCalled());
    controller.abort();
    expect(await response).toEqual({ ok: false, code: "unavailable" });
    pending.resolve({});
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(h.store.append).not.toHaveBeenCalled();
    expect(h.deps.model).not.toHaveBeenCalled();
  });
  it.each(["issuance", "metadata", "provider"])(
    "aborts during %s without a late provider or append",
    async (stage) => {
      const h = harness(),
        controller = new AbortController(),
        pending = deferred<unknown>();
      const model = vi.fn().mockReturnValue(pending.promise);
      if (stage === "issuance") h.store.readIssuedTurn.mockReturnValue(pending.promise);
      if (stage === "metadata")
        vi.mocked(dispatchAnalytics).mockReturnValue(pending.promise as never);
      if (stage === "provider") vi.mocked(h.deps.model).mockReturnValue(model);
      vi.mocked(runAnalyticsTurn).mockImplementation(async (_input, deps) => {
        if (stage === "metadata") await deps.contextMetadata!([fixture]);
        else await deps.model(base());
        await deps.conversation.append(
          { organization_id: id, actor_id: id, context_run_id: id },
          {} as never,
          0,
        );
        return { ok: false, code: "unavailable" };
      });
      const response = createAnalyticsChannel(
        controller.signal,
        h.deps,
      )({ operation: "ask", context_run_id: id, turn_id: id, question: "Compare páginas" });
      await vi.waitFor(() =>
        expect(
          stage === "issuance"
            ? h.store.readIssuedTurn
            : stage === "metadata"
              ? dispatchAnalytics
              : model,
        ).toHaveBeenCalled(),
      );
      controller.abort();
      expect(await response).toEqual({ ok: false, code: "unavailable" });
      pending.reject(new Error("late synthetic dependency rejection"));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(h.store.append).not.toHaveBeenCalled();
      if (stage !== "provider") expect(h.deps.model).not.toHaveBeenCalled();
    },
  );
});

it("passes request deadline through canonical storage into the durable store factory", async () => {
  const { analyticsDependencies } = await import("@/lib/agrelli/journey/analytics/auth-adapters");
  const { createAnalyticsConversationStore } = await import("./analytics-conversation-store");
  const { requireRole } = await import("@/lib/auth/require-role");
  const { checkRateLimit } = await import("@/lib/ai/dispatcher/rate-limit");
  const h = harness(),
    controller = new AbortController();
  vi.mocked(analyticsDependencies).mockImplementation((authorize, signal) => ({
    ...h.deps.storage,
    authorize,
    signal,
  }));
  vi.mocked(requireRole).mockResolvedValue({ ok: true, org: { orgId: id }, user: { id } } as never);
  vi.mocked(checkRateLimit).mockResolvedValue({
    allowed: true,
    count: 1,
    limit: 60,
    window_sec: 60,
  });
  vi.mocked(createAnalyticsConversationStore).mockResolvedValue(h.store);
  const channel = createRequestAnalyticsChannel("synthetic-request", controller.signal);
  expect(await channel({ operation: "issue", context_run_id: id })).toMatchObject({ ok: true });
  expect(analyticsDependencies).toHaveBeenCalledWith(expect.any(Function), controller.signal);
  expect(createAnalyticsConversationStore).toHaveBeenCalledWith(
    expect.objectContaining({ storage: expect.objectContaining({ signal: controller.signal }) }),
  );
  expect(h.deps.model).not.toHaveBeenCalled();
});
