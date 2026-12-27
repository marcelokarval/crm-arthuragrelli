// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { readFingerprintReport } from "@/lib/agrelli/fingerprint/report";
vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/agrelli/fingerprint/report", async importOriginal => ({
  ...await importOriginal<object>(), readFingerprintReport: vi.fn(),
}));
const request = (extra = "") => new NextRequest("http://localhost/api/v1/acquisition/fingerprint?from=2026-09-01T00:00:00Z&to=2026-09-02T00:00:00Z" + extra);
const org = "11111111-1111-4111-8111-111111111111";
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireRole).mockResolvedValue({ ok: true, org: {orgId: org} } as never);
});
it("recusa sessão não autorizada antes de consultar o banco", async () => {
  vi.mocked(requireRole).mockResolvedValue({ ok: false, response: new Response(null, {status: 401}) } as never);
  expect((await GET(request())).status).toBe(401);
  expect(createClient).not.toHaveBeenCalled();
});
it("não permite ao cliente escolher organização ou ultrapassar limite", async () => {
  expect((await GET(request("&organization_id=other"))).status).toBe(400);
  expect((await GET(request("&limit=101"))).status).toBe(400);
  expect(readFingerprintReport).not.toHaveBeenCalled();
});
it("consulta tenant da sessão e retorna leitura sem cache", async () => {
  vi.mocked(readFingerprintReport).mockResolvedValue({contract_version: "fingerprint.report.v1"} as never);
  const res = await GET(request());
  expect(res.status).toBe(200); expect(res.headers.get("cache-control")).toBe("no-store");
  expect(readFingerprintReport).toHaveBeenCalledWith(undefined, org, {from:"2026-09-01T00:00:00Z",to:"2026-09-02T00:00:00Z",limit:25});
});
it("falha de leitura não se apresenta como lista vazia nem revela erro interno", async () => {
  vi.mocked(readFingerprintReport).mockRejectedValue(new Error("private-db-sentinel"));
  const res = await GET(request());
  expect(res.status).toBe(503); expect(await res.text()).not.toContain("private-db-sentinel");
});
