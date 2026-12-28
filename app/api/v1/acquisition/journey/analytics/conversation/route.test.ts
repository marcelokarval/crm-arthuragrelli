import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { fail } from "@/lib/api/wrappers";
vi.mock("@/lib/impersonate/support", () => ({ requireSupportWrite: vi.fn(async () => null) }));
import { createRequestAnalyticsChannel } from "@/lib/agent-engine/agent/analytics-channel";
vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_APP_URL: "https://crm.example.test" } }));
vi.mock("@/lib/agent-engine/agent/analytics-channel", () => ({
  createRequestAnalyticsChannel: vi.fn(),
}));
const run = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  run.mockResolvedValue({ ok: true, value: { turns: [] } });
  vi.mocked(createRequestAnalyticsChannel).mockReturnValue(run);
});
function request(body = "{}", headers: Record<string, string> = {}) {
  return new NextRequest("https://untrusted-host.test/api", {
    method: "POST",
    headers: { origin: "https://crm.example.test", "content-type": "application/json", ...headers },
    body,
  });
}
it.each([403, 503])("interrompe antes do canal se a guarda de suporte devolve %i", async (status) => {
  vi.mocked(requireSupportWrite).mockResolvedValueOnce(fail("forbidden", "Acesso negado", status));
  const response = await POST(request());
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("x-request-id")).toBeTruthy();
  expect((await response.json()).error.code).toBe(status === 403 ? "forbidden" : "unavailable");
  expect(createRequestAnalyticsChannel).not.toHaveBeenCalled();
});
it("uses configured origin, not request host, and no-store responses", async () => {
  const response = await POST(request());
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(vi.mocked(createRequestAnalyticsChannel).mock.calls[0]?.[1]).toBeInstanceOf(AbortSignal);
});
it.each(["https://evil.test", "null", "https://untrusted-host.test", ""])(
  "rejects origin %s before the channel",
  async (origin) => {
    expect((await POST(request("{}", { origin }))).status).toBe(403);
    expect(run).not.toHaveBeenCalled();
  },
);
it("rejects media types and malformed JSON", async () => {
  expect((await POST(request("{}", { "content-type": "text/plain" }))).status).toBe(415);
  expect((await POST(request("not json"))).status).toBe(400);
  expect(run).not.toHaveBeenCalled();
});
it("counts actual UTF8 bytes even if content-length lies", async () => {
  expect(
    (await POST(request(JSON.stringify({ text: "é".repeat(9000) }), { "content-length": "1" })))
      .status,
  ).toBe(413);
  expect(run).not.toHaveBeenCalled();
});
it("maps retained history, CAS, limiter and provider failures without raw error", async () => {
  for (const [code, status] of [
    ["run_expired", 410],
    ["conversation_conflict", 409],
    ["rate_limited", 429],
    ["provider_failure", 503],
  ] as const) {
    run.mockResolvedValue({ ok: false, code });
    expect((await POST(request())).status).toBe(status);
  }
});
it("propagates actual request abort and refuses a late response", async () => {
  const controller = new AbortController();
  const req = new NextRequest("https://crm.example.test/api", {
    method: "POST",
    headers: { origin: "https://crm.example.test", "content-type": "application/json" },
    body: "{}",
    signal: controller.signal,
  });
  run.mockImplementation(async () => {
    controller.abort();
    return { ok: true, value: {} };
  });
  expect((await POST(req)).status).toBe(503);
  expect(vi.mocked(createRequestAnalyticsChannel).mock.calls[0]![1].aborted).toBe(true);
});
