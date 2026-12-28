import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_APP_URL: "https://crm.example.test" } }));
vi.mock("@/lib/agrelli/journey/saved-views/http-transport", () => ({
  createRequestSavedViewHttp: vi.fn(),
  savedViewHttpStatus: (code: string) =>
    code === "forbidden" ? 403 : code === "invalid_query" ? 422 : 503,
}));
import { POST } from "./route";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { fail } from "@/lib/api/wrappers";
vi.mock("@/lib/impersonate/support", () => ({ requireSupportWrite: vi.fn(async () => null) }));
import { createRequestSavedViewHttp } from "@/lib/agrelli/journey/saved-views/http-transport";
const value = { operation: "capabilities", value: { application: "unavailable" } };
function request(
  body = JSON.stringify({ operation: "capabilities" }),
  origin: string | null = "https://crm.example.test",
) {
  return new NextRequest("http://untrusted-host/api/v1/acquisition/journey/saved-views", {
    method: "POST",
    body,
    headers: { "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) },
  });
}
afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});
it.each([403, 503])("interrompe antes das visões se a guarda de suporte devolve %i", async (status) => {
  vi.mocked(requireSupportWrite).mockResolvedValueOnce(fail("forbidden", "Acesso negado", status));
  const response = await POST(request());
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("x-request-id")).toBeTruthy();
  expect((await response.json()).error.code).toBe(status === 403 ? "forbidden" : "unavailable");
  expect(createRequestSavedViewHttp).not.toHaveBeenCalled();
});
it("wraps safe service DTO and uses canonical origin rather than request Host", async () => {
  const dispatch = vi.fn(async () => ({ ok: true, value }));
  vi.mocked(createRequestSavedViewHttp).mockReturnValueOnce(dispatch as never);
  const response = await POST(request());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: value });
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("x-request-id")).toBeTruthy();
});
it("rejects absent/wrong origin even for reads, malformed and oversized bodies", async () => {
  for (const origin of [null, "http://untrusted-host", "http://localhost:3020"])
    expect((await POST(request(undefined, origin))).status).toBe(403);
  expect((await POST(request("{"))).status).toBe(400);
  expect((await POST(request("x".repeat(65_537)))).status).toBe(413);
  expect(createRequestSavedViewHttp).not.toHaveBeenCalled();
});
it("deadline covers an indefinitely pending body and cancels it", async () => {
  vi.useFakeTimers();
  const cancel = vi.fn();
  const stream = new ReadableStream({ pull: () => new Promise(() => undefined), cancel });
  const req = new NextRequest("https://crm.example.test/api/v1/acquisition/journey/saved-views", {
    method: "POST",
    body: stream,
    duplex: "half",
    headers: { Origin: "https://crm.example.test", "Content-Type": "application/json" },
  } as never);
  const pending = POST(req);
  await vi.advanceTimersByTimeAsync(60_000);
  expect((await pending).status).toBe(503);
  expect(cancel).toHaveBeenCalled();
  expect(createRequestSavedViewHttp).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
it("request abort suppresses late dispatch output and clears deadline", async () => {
  vi.useFakeTimers();
  const c = new AbortController(),
    dispatch = vi.fn(() => new Promise(() => undefined));
  vi.mocked(createRequestSavedViewHttp).mockReturnValueOnce(dispatch as never);
  const req = new NextRequest("https://crm.example.test/api/v1/acquisition/journey/saved-views", {
    method: "POST",
    body: JSON.stringify({ operation: "capabilities" }),
    signal: c.signal,
    headers: { Origin: "https://crm.example.test", "Content-Type": "application/json" },
  });
  const pending = POST(req);
  await vi.advanceTimersByTimeAsync(0);
  expect(dispatch).toHaveBeenCalled();
  c.abort();
  expect((await pending).status).toBe(503);
  expect(vi.getTimerCount()).toBe(0);
});
