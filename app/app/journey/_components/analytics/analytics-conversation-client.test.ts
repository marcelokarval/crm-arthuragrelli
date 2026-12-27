import { expect, it, vi } from "vitest";
import { materializeAnalyticsAnswer } from "@/lib/agent-engine/agent/analytics-contract";
import { ANALYTICS_CHANNEL_LIMITS } from "@/lib/agent-engine/agent/analytics-channel-contract";
import { syntheticResult, testId } from "./test-fixture";
import { createAnalyticsConversationClient } from "./analytics-conversation-client";

const a = syntheticResult(),
  b = syntheticResult(testId(50));
const context = () => ({ run: structuredClone(a.run), configurationVersion: "config.v1" });
const turnId = testId(30),
  question = "Qual o alcance observado?";
const json = (data: unknown) =>
  new Response(JSON.stringify({ data, meta: { requestId: "synthetic" } }), { status: 200 });
const issue = { turn_id: turnId, context_run_id: a.run.run_id, expires_at: a.run.expires_at };
function askValue(results = [a]) {
  results = structuredClone(results);
  const answer = materializeAnalyticsAnswer(
    {
      turn_id: turnId,
      context_run_id: a.run.run_id,
      question,
      response: {
        status: "answered",
        blocks: results.map((result) => ({
          kind: "metric",
          run_id: result.run.run_id,
          path: "totals.matured_rate",
        })),
      },
      run_refs: results.map((result) => ({
        run_id: result.run.run_id,
        result_digest: result.run.result_digest,
      })),
      evidence_refs: [],
    },
    new Map(results.map((result) => [result.run.run_id, result])),
  );
  return {
    answer,
    context_metadata: {
      runs: results.map((result) => ({
        run_id: result.run.run_id,
        funnel_version_id: result.run.query.funnel_version_id,
        configuration_version: "config.v1",
        pages: [...result.run.query.entry_pages, ...result.run.query.target_pages].map((page) => ({
          page,
          label: "Página sintética",
          label_status: "catalog",
        })),
      })),
    },
  };
}
function historyValue() {
  const value = askValue([a, b]);
  return {
    run_id: a.run.run_id,
    context_run_id: a.run.run_id,
    turns: [{ question, answer: value.answer }],
    context_metadata: value.context_metadata,
  };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

it("history/issue/ask POSTs separados usam sessão e schemas; ask repetido não emite outra reserva", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(json(historyValue()))
    .mockResolvedValueOnce(json(issue))
    .mockImplementation(async () => json(askValue()));
  const client = createAnalyticsConversationClient(fetcher),
    scope = context();
  expect((await client.history(scope)).ok).toBe(true);
  expect((await client.issue(scope)).ok).toBe(true);
  expect((await client.ask(scope, turnId, question)).ok).toBe(true);
  expect((await client.ask(scope, turnId, question)).ok).toBe(true);
  const bodies = fetcher.mock.calls.map(([url, init]) => {
    expect(url).toBe("/api/v1/acquisition/journey/analytics/conversation");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
    });
    const body = JSON.parse(String(init!.body));
    expect(Object.keys(body).sort()).toEqual(
      body.operation === "ask"
        ? ["context_run_id", "operation", "question", "selection", "turn_id"]
        : ["context_run_id", "operation"],
    );
    return body;
  });
  expect(bodies.map((body) => body.operation)).toEqual(["history", "issue", "ask", "ask"]);
  expect(bodies[2]).toEqual(bodies[3]);
  expect(bodies[2]).toEqual({
    operation: "ask",
    context_run_id: a.run.run_id,
    turn_id: turnId,
    question,
    selection: null,
  });
});
it("ask envia somente objeto e revisão da visão explicitamente selecionada", async () => {
  const selection = { object_id: testId(88), base_revision: 3 };
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(json({
    ...askValue(),
    m3: { contract_version: "journey.saved-view.m3.v1", context_run_id: a.run.run_id,
      turn_id: turnId, selection, artifacts: [] },
  }));
  expect((await createAnalyticsConversationClient(fetcher).ask(context(), turnId, question, undefined, selection)).ok).toBe(true);
  const body = JSON.parse(String(fetcher.mock.calls[0]![1]!.body));
  expect(body.selection).toEqual(selection);
  expect(body).not.toHaveProperty("owner_user_id");
});
it("histórico vazio autorizado mantém ausência de metadados, sem provider/issue/ask", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
    json({
      run_id: a.run.run_id,
      context_run_id: a.run.run_id,
      turns: [],
      context_metadata: { runs: [] },
    }),
  );
  expect((await createAnalyticsConversationClient(fetcher).history(context())).ok).toBe(true);
  expect(fetcher).toHaveBeenCalledOnce();
});
it.each([
  "context",
  "turn",
  "organization",
  "digest",
  "fact_set",
  "fact_digest",
  "query",
  "versions",
  "configuration_version",
  "metadata_page",
  "metadata_run",
  "metric",
  "text",
] as const)("ask fecha correlação %s divergente", async (kind) => {
  const raw = askValue();
  if (kind === "context") raw.answer.context_run_id = testId(88);
  if (kind === "turn") raw.answer.turn_id = testId(88);
  if (kind === "organization") raw.answer.cited_results[0]!.run.organization_id = testId(88);
  if (kind === "digest") raw.answer.cited_results[0]!.run.result_digest = "b".repeat(64);
  if (kind === "fact_set") raw.answer.cited_results[0]!.run.inputs.fact_set_id = testId(88);
  if (kind === "fact_digest") raw.answer.cited_results[0]!.run.inputs.digest = "e".repeat(64);
  if (kind === "query") raw.answer.cited_results[0]!.run.query.knowledge_mode = "corrected";
  if (kind === "versions") raw.answer.cited_results[0]!.run.versions.engine = "different.v1";
  if (kind === "configuration_version")
    raw.context_metadata.runs[0]!.configuration_version = "different.v1";
  if (kind === "metadata_page") raw.context_metadata.runs[0]!.pages[0]!.page.page_id = testId(88);
  if (kind === "metadata_run") raw.context_metadata.runs[0]!.run_id = testId(88);
  if (kind === "metric")
    raw.answer.blocks[0] = {
      kind: "metric",
      path: "totals.matured_rate",
      run_id: a.run.run_id,
      value: 0.99,
    };
  if (kind === "text") raw.answer.text = "forged fallback";
  const client = createAnalyticsConversationClient(
    vi.fn<typeof fetch>().mockResolvedValue(json(raw)),
  );
  expect(await client.ask(context(), turnId, question)).toEqual({ ok: false, code: "unavailable" });
});
it("B novo tem metadados próprios; B conhecido é confrontado com digest/configversion", async () => {
  const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => json(askValue([a, b])));
  const client = createAnalyticsConversationClient(fetcher);
  expect((await client.ask(context(), turnId, question)).ok).toBe(true);
  const known = {
    ...context(),
    knownRuns: [{ run: structuredClone(b.run), configurationVersion: "config.v1" }],
  };
  expect((await client.ask(known, turnId, question)).ok).toBe(true);
  known.knownRuns[0]!.run.result_digest = "c".repeat(64);
  expect((await client.ask(known, turnId, question)).ok).toBe(false);
  known.knownRuns[0]!.run = structuredClone(b.run);
  known.knownRuns[0]!.configurationVersion = "changed.v1";
  expect((await client.ask(known, turnId, question)).ok).toBe(false);
});
it("history inteiro fecha se um run citado tem outro tenant", async () => {
  const raw = historyValue();
  raw.turns[0]!.answer.cited_results[1]!.run.organization_id = testId(99);
  expect(
    (
      await createAnalyticsConversationClient(
        vi.fn<typeof fetch>().mockResolvedValue(json(raw)),
      ).history(context())
    ).ok,
  ).toBe(false);
});
it("history não colapsa snapshots conflitantes do mesmo run entre turns", async () => {
  const raw = historyValue(),
    second = structuredClone(raw.turns[0]!);
  second.answer.turn_id = testId(31);
  second.answer.cited_results[1]!.run.result_digest = "c".repeat(64);
  raw.turns.push(second);
  expect(
    (
      await createAnalyticsConversationClient(
        vi.fn<typeof fetch>().mockResolvedValue(json(raw)),
      ).history(context())
    ).ok,
  ).toBe(false);
});
it("issue exige context correto; response de outra operação e keys extras são recusados", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(json({ ...issue, context_run_id: testId(88) }))
    .mockResolvedValueOnce(json(askValue()))
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ data: issue, extra: "private" }), { status: 200 }),
    );
  const client = createAnalyticsConversationClient(fetcher);
  for (let n = 0; n < 3; n++)
    expect(await client.issue(context())).toEqual({ ok: false, code: "unavailable" });
});
it("entrada inválida e oversize não faz HTTP nem normaliza política/tempo", async () => {
  const fetcher = vi.fn<typeof fetch>(),
    client = createAnalyticsConversationClient(fetcher);
  expect(await client.ask(context(), turnId, " ")).toEqual({ ok: false, code: "invalid_query" });
  expect(await client.ask(context(), turnId, "a".repeat(2001))).toEqual({
    ok: false,
    code: "invalid_query",
  });
  expect(await client.ask(context(), "invalid", question)).toEqual({
    ok: false,
    code: "invalid_query",
  });
  expect(await client.history({ ...context(), configurationVersion: "" })).toEqual({
    ok: false,
    code: "invalid_query",
  });
  expect(fetcher).not.toHaveBeenCalled();
  expect(ANALYTICS_CHANNEL_LIMITS.bodyBytes).toBe(16384);
});
it.each([
  "forbidden_role",
  "mfa_required",
  "provider_failure",
  "conversation_conflict",
  "rate_limited",
  "run_expired",
  "not_found",
  "content_rejected",
  "invalid_model_output",
  "unexpected_secret_code",
])("erro %s seguro, sem mensagens protegidas/retry automático", async (code) => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(
      JSON.stringify({
        error: { code, message: "secret-sentinel", details: { private: "secret" } },
      }),
      { status: 503 },
    ),
  );
  const reply = await createAnalyticsConversationClient(fetcher).ask(context(), turnId, question);
  expect(reply).toEqual({
    ok: false,
    code:
      code === "forbidden_role" || code === "mfa_required"
        ? "forbidden"
        : code === "unexpected_secret_code"
          ? "unavailable"
          : code,
  });
  expect(JSON.stringify(reply)).not.toContain("secret");
  expect(fetcher).toHaveBeenCalledOnce();
});
it("falha de rede/JSON não vira histórico vazio", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockRejectedValueOnce(new Error("private-network"))
    .mockResolvedValueOnce(new Response("not-json", { status: 200 }));
  const client = createAnalyticsConversationClient(fetcher);
  expect(await client.history(context())).toEqual({ ok: false, code: "unavailable" });
  expect(await client.history(context())).toEqual({ ok: false, code: "unavailable" });
});
it("abort antes HTTP, após fetch e após JSON descarta inclusive falha antiga", async () => {
  const first = new AbortController();
  first.abort();
  const fetcher = vi.fn<typeof fetch>();
  await expect(
    createAnalyticsConversationClient(fetcher).history(context(), first.signal),
  ).rejects.toMatchObject({ name: "AbortError" });
  expect(fetcher).not.toHaveBeenCalled();
  const pending = deferred<Response>(),
    second = new AbortController();
  const client = createAnalyticsConversationClient(
    vi.fn<typeof fetch>().mockImplementation(() => pending.promise),
  );
  const read = client.issue(context(), second.signal);
  second.abort();
  pending.resolve(json(issue));
  await expect(read).rejects.toMatchObject({ name: "AbortError" });
  const body = deferred<unknown>(),
    third = new AbortController();
  const response = { ok: true, json: () => body.promise } as Response;
  const late = createAnalyticsConversationClient(
    vi.fn<typeof fetch>().mockResolvedValue(response),
  ).ask(context(), turnId, question, third.signal);
  await Promise.resolve();
  third.abort();
  body.resolve({ data: askValue() });
  await expect(late).rejects.toMatchObject({ name: "AbortError" });
  const failure = deferred<Response>(),
    fourth = new AbortController();
  const old = createAnalyticsConversationClient(
    vi.fn<typeof fetch>().mockImplementation(() => failure.promise),
  ).history(context(), fourth.signal);
  fourth.abort();
  failure.reject(new Error("old failure"));
  await expect(old).rejects.toMatchObject({ name: "AbortError" });
});
it("captura envelope conhecido antes de fetch para não aceitar mutação do namespace em voo", async () => {
  const pending = deferred<Response>(),
    scope = context();
  const client = createAnalyticsConversationClient(
    vi.fn<typeof fetch>().mockImplementation(() => pending.promise),
  );
  const read = client.issue(scope);
  scope.run.run_id = b.run.run_id;
  pending.resolve(json({ ...issue, context_run_id: b.run.run_id }));
  expect(await read).toEqual({ ok: false, code: "unavailable" });
});

it("envelope agregado excessivo não é truncado nem exposto parcialmente", async () => {
  const raw = historyValue();
  const turn = raw.turns[0]!;
  raw.turns = Array.from({ length: 50 }, (_, index) => ({
    ...structuredClone(turn),
    question: "a".repeat(2000),
    answer: { ...structuredClone(turn.answer), turn_id: testId(100 + index) },
  }));
  expect(new TextEncoder().encode(JSON.stringify(raw)).byteLength).toBeGreaterThan(250000);
  expect(
    await createAnalyticsConversationClient(
      vi.fn<typeof fetch>().mockResolvedValue(json(raw)),
    ).history(context()),
  ).toEqual({ ok: false, code: "unavailable" });
});
it("precisão equivalente de timestamps passa; diferença de microssegundo fecha envelope conhecido", async () => {
  const raw = askValue();
  raw.answer.cited_results[0]!.run.created_at = raw.answer.cited_results[0]!.run.created_at.replace(
    ".000Z",
    ".000000Z",
  );
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(json(raw)),
    client = createAnalyticsConversationClient(fetcher);
  expect((await client.ask(context(), turnId, question)).ok).toBe(true);
  raw.answer.cited_results[0]!.run.created_at = raw.answer.cited_results[0]!.run.created_at.replace(
    ".000000Z",
    ".000001Z",
  );
  fetcher.mockResolvedValue(json(raw));
  expect((await client.ask(context(), turnId, question)).ok).toBe(false);
});
