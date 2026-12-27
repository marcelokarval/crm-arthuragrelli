import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { createMcpServer } from "@/lib/mcp/server";
import { validateBearerToken } from "@/lib/mcp/auth";
vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/agent-engine/db/request-pool", () => ({ getRequestPool: vi.fn() }));
vi.mock("@/lib/mcp/server", () => ({ createMcpServer: vi.fn(() => ({ connect: vi.fn() })) }));
vi.mock("@/lib/mcp/auth", async (original) => ({
  ...(await original<object>()),
  validateBearerToken: vi.fn(),
}));
vi.mock("@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js", () => ({
  WebStandardStreamableHTTPServerTransport: class {
    async handleRequest() {
      return new Response("synthetic response");
    }
  },
}));
const origin = {
  organizationId: "10000000-0000-4000-8000-000000000001",
  apiTokenId: "synthetic-token",
  role: "agent" as const,
  actor: { type: "user" as const, id: "synthetic-token", role: "agent" as const },
  scopes: ["mcp:read"],
};
beforeEach(() => vi.clearAllMocks());
it("injects request-scoped fresh analytic authority without copying bearer to context/storage", async () => {
  vi.mocked(validateBearerToken)
    .mockResolvedValueOnce(origin)
    .mockResolvedValueOnce(origin)
    .mockResolvedValueOnce({ ...origin, scopes: [] });
  const response = await POST(
    new NextRequest("http://localhost/api/mcp", {
      method: "POST",
      headers: { authorization: "synthetic bearer" },
    }),
  );
  expect(response.status).toBe(200);
  const args = vi.mocked(createMcpServer).mock.calls[0]!;
  expect(args[0]).toBe(origin);
  expect(args[2]).toBeTypeOf("function");
  expect(await args[2]!()).toEqual({ organization_id: origin.organizationId });
  expect(await args[2]!()).toBeNull();
  expect(validateBearerToken).toHaveBeenCalledTimes(3);
  expect(response.headers.get("x-request-id")).toBeTruthy();
});
