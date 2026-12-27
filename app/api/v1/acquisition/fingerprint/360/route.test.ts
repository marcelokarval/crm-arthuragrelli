// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { readFingerprint360Report } from "@/lib/agrelli/fingerprint/360/report";
vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/agrelli/fingerprint/360/report", async (original) => ({
  ...(await original<object>()),
  readFingerprint360Report: vi.fn(),
}));
const org = "11111111-1111-4111-8111-111111111111";
const request = (extra = "") =>
  new NextRequest(
    "http://localhost/api/v1/acquisition/fingerprint/360?from=2026-10-01T00:00:00Z&to=2026-10-02T00:00:00Z" +
      extra,
  );
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireRole).mockResolvedValue({ ok: true, org: { orgId: org } } as never);
});
it("nega acesso antes do banco", async () => {
  vi.mocked(requireRole).mockResolvedValue({
    ok: false,
    response: new Response(null, { status: 403 }),
  } as never);
  expect((await GET(request())).status).toBe(403);
  expect(createClient).not.toHaveBeenCalled();
});
it("recusa tenant, parâmetros repetidos, filtros inválidos e limites", async () => {
  for (const extra of [
    "&organization_id=other",
    "&from=2026-10-01T00:00:00Z",
    "&filters=broken",
    "&limit=101",
    "&offset=10001",
  ])
    expect((await GET(request(extra))).status).toBe(400);
  expect(readFingerprint360Report).not.toHaveBeenCalled();
});
it("consulta organização da sessão e responde sem cache", async () => {
  vi.mocked(readFingerprint360Report).mockResolvedValue({
    metrics: { total: 200 },
    items: [],
  } as never);
  const response = await GET(request("&grain=arrival&time_basis=received"));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("x-request-id")).toBeTruthy();
  expect(readFingerprint360Report).toHaveBeenCalledWith(
    undefined,
    org,
    expect.objectContaining({ grain: "arrival", time_basis: "received", filters: [], offset: 0 }),
  );
});
it("indisponibilidade não vira zero nem expõe erro", async () => {
  vi.mocked(readFingerprint360Report).mockRejectedValue(new Error("private-sentinel"));
  const response = await GET(request());
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private-sentinel");
});
it("campo desconhecido e intervalo numérico em campo textual retornam 400 sem banco", async () => {
  for (const filter of [
    { dimension: "network", field: "v4.address", operator: "eq", value: "192.0.2.1" },
    { dimension: "signal", field: "vpn", operator: "eq", value: "false" },
    { dimension: "device", field: "browser_name", operator: "gte", value: 1 },
    { dimension: "device", field: "unknown_field", operator: "exists" },
  ]) expect((await GET(request("&filters=" + encodeURIComponent(JSON.stringify([filter]))))).status).toBe(400);
  expect(createClient).not.toHaveBeenCalled();
  expect(readFingerprint360Report).not.toHaveBeenCalled();
});
