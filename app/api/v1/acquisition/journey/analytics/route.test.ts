import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { fail } from "@/lib/api/wrappers";
vi.mock("@/lib/impersonate/support", () => ({ requireSupportWrite: vi.fn(async () => null) }));
import { dispatchAnalytics } from "@/lib/agrelli/journey/analytics/transport";
import { crmJourneyAnalytics } from "@/lib/mcp/tools/journey-analytics";
import { sessionAnalyticsDependencies } from "@/lib/agrelli/journey/analytics/auth-adapters";
vi.mock("@/lib/agrelli/journey/analytics/transport", async (original) => ({
  ...(await original<object>()),
  dispatchAnalytics: vi.fn(),
}));
vi.mock("@/lib/agrelli/journey/analytics/auth-adapters", () => ({
  sessionAnalyticsDependencies: vi.fn(),
  analyticsDependencies: vi.fn((authorize) => ({ authorize })),
}));
const input = { operation: "read_run", run_id: "10000000-0000-4000-8000-000000000001" };
const request = (body = JSON.stringify(input)) =>
  new NextRequest("http://localhost/api/v1/acquisition/journey/analytics", {
    method: "POST",
    body,
  });
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(sessionAnalyticsDependencies).mockReturnValue({
    dependencies: {} as never,
    denial: () => null,
  });
});
it.each([403, 503])("interrompe antes da consulta se a guarda de suporte devolve %i", async (status) => {
  vi.mocked(requireSupportWrite).mockResolvedValueOnce(fail("forbidden", "Acesso negado", status));
  const response = await POST(request());
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("x-request-id")).toBeTruthy();
  expect((await response.json()).error.code).toBe(status === 403 ? "forbidden" : "unavailable");
  expect(sessionAnalyticsDependencies).not.toHaveBeenCalled();
});
it("uses canonical wrappers and preserves service DTO with no-store/request id", async () => {
  const value = { run: input.run_id, totals: { episodes_total: 1000 } };
  vi.mocked(dispatchAnalytics).mockResolvedValueOnce({ ok: true, value } as never);
  const response = await POST(request());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: value });
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("x-request-id")).toBeTruthy();
  expect(dispatchAnalytics).toHaveBeenCalledWith(input, {});
});
it("propagates current session denial and does not manufacture a successful empty response", async () => {
  const denied = new Response(JSON.stringify({ error: { code: "mfa_required" } }), { status: 403 });
  vi.mocked(sessionAnalyticsDependencies).mockReturnValueOnce({
    dependencies: {} as never,
    denial: () => denied,
  } as never);
  vi.mocked(dispatchAnalytics).mockResolvedValueOnce({ ok: false, code: "forbidden" });
  expect(await POST(request())).toBe(denied);
  expect(denied.headers.get("cache-control")).toBe("no-store");
});
it("rejects malformed/oversized body and maps expired versus unavailable safely", async () => {
  expect((await POST(request("{"))).status).toBe(400);
  expect((await POST(request("x".repeat(65537)))).status).toBe(422);
  expect(dispatchAnalytics).not.toHaveBeenCalled();
  for (const code of ["run_expired", "cursor_expired", "unavailable"] as const) {
    vi.mocked(dispatchAnalytics).mockResolvedValueOnce({ ok: false, code });
    const response = await POST(request());
    expect(response.status).toBe(code === "unavailable" ? 503 : 410);
    expect(await response.json()).toEqual({
      error: { code, message: "Não foi possível concluir a leitura analítica." },
    });
  }
});

it("HTTP and MCP preserve service DTO for every exposed operation", async () => {
  const { createGoldenFixture } = await import("@/lib/agrelli/journey/analytics/golden-fixture");
  const fixture = createGoldenFixture();
  const run = fixture.result.run;
  const operations = [
    { operation: "list_configurations", request: { limit: 10, after: null } },
    { operation: "execute", query: run.query },
    { operation: "read_run", run_id: run.run_id },
    { operation: "read_configuration", funnel_version_id: run.query.funnel_version_id },
    {
      operation: "evidence",
      request: { run_id: run.run_id, selection: { kind: "all" }, limit: 20, cursor: null },
    },
    {
      operation: "episode_facts",
      request: { run_id: run.run_id, episode_id: run.run_id, limit: 20, cursor: null },
    },
  ];
  for (const op of operations) {
    const value =
      op.operation === "list_configurations"
        ? { items: [], next_after: null }
        : {
            operation: op.operation,
            totals: { episodes_total: 1000 },
            matched_total: 500,
            items: [],
          };
    vi.mocked(dispatchAnalytics)
      .mockResolvedValueOnce({ ok: true, value } as never)
      .mockResolvedValueOnce({ ok: true, value } as never);
    const http = await POST(request(JSON.stringify(op)));
    const mcp = await crmJourneyAnalytics.handler(
      { input: op } as never,
      {
        organizationId: run.organization_id,
        analyticsAuthorize: async () => ({ organization_id: run.organization_id }),
      } as never,
    );
    expect(await http.json()).toEqual({ data: value });
    expect(mcp).toEqual({ ok: true, value });
  }
});

it("catálogo candidato exige sessão atual e preserva envelope HTTP", async () => {
  const authorize = vi.fn(async () => ({ organization_id: input.run_id }));
  vi.mocked(sessionAnalyticsDependencies).mockReturnValue({
    dependencies: { authorize, connect: vi.fn() },
    denial: () => null,
  });
  const response = await POST(request(JSON.stringify({ operation: "standard_questions" })));
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.data).toHaveLength(6);
  expect(body.data.every((entry: { state: string }) => entry.state === "candidate")).toBe(true);
  expect(authorize).toHaveBeenCalledTimes(1);
  expect(dispatchAnalytics).not.toHaveBeenCalled();
});
it("preview HTTP preserva run e dá motivo humano mapeável às perguntas futuras", async () => {
  const { createGoldenFixture } = await import("@/lib/agrelli/journey/analytics/golden-fixture");
  const { JOURNEY_RETAINED_VERSIONS } =
    await import("@/lib/agrelli/journey/analytics/configuration-contract");
  const { STANDARD_QUESTIONS_VERSION } =
    await import("@/lib/agrelli/journey/analytics/standard-questions-contract");
  const result = createGoldenFixture().result;
  Object.assign(result.run.versions, JOURNEY_RETAINED_VERSIONS);
  vi.mocked(sessionAnalyticsDependencies).mockReturnValue({
    dependencies: {
      authorize: async () => ({ organization_id: result.run.organization_id }),
      connect: vi.fn(),
    },
    denial: () => null,
  });
  vi.mocked(dispatchAnalytics).mockResolvedValueOnce({ ok: true, value: result });
  const candidate = {
    catalog_version: STANDARD_QUESTIONS_VERSION,
    question_id: "pages_to_form",
    question_version: 1,
    query: result.run.query,
  };
  const response = await POST(
    request(JSON.stringify({ operation: "preview_standard_question", request: candidate })),
  );
  expect(response.status).toBe(200);
  expect((await response.json()).data.result).toEqual(result);
  const unavailable = await POST(
    request(
      JSON.stringify({
        operation: "preview_standard_question",
        request: { ...candidate, question_id: "video_retention" },
      }),
    ),
  );
  expect(unavailable.status).toBe(503);
  expect((await unavailable.json()).error.details).toEqual({
    reason: "observed_playback_intervals_unavailable",
  });
});
it("cancelamento durante a guarda interrompe a espera e impede a consulta tardia", async () => {
  const controller = new AbortController();
  const req = new NextRequest("http://localhost/api/v1/acquisition/journey/analytics", {
    method: "POST", body: JSON.stringify(input), signal: controller.signal,
  });
  let release!: (value: null) => void;
  const guard = new Promise<null>((resolve) => { release = resolve; });
  vi.mocked(requireSupportWrite).mockReturnValueOnce(guard);
  vi.useFakeTimers();
  try {
    const completed = vi.fn();
    const pending = POST(req).then((response) => { completed(); return response; });
    await vi.advanceTimersByTimeAsync(0);
    expect(requireSupportWrite).toHaveBeenCalledOnce();
    controller.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(completed).toHaveBeenCalledOnce();
    const response = await pending;
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-request-id")).toBeTruthy();
    expect((await response.json()).error.code).toBe("unavailable");
    release(null);
    await vi.advanceTimersByTimeAsync(0);
    expect(sessionAnalyticsDependencies).not.toHaveBeenCalled();
    expect(dispatchAnalytics).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});
it("passes request-owned AbortSignal to storage dependencies", async () => {
  vi.mocked(dispatchAnalytics).mockResolvedValueOnce({ ok: false, code: "unavailable" });
  const req = request();
  await POST(req);
  expect(sessionAnalyticsDependencies).toHaveBeenCalledWith(expect.any(String), req.signal);
});
