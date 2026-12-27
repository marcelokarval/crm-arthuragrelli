import { beforeEach, expect, it, vi } from "vitest";
import { requireRole } from "@/lib/auth/require-role";
import { getRequestPool } from "@/lib/agent-engine/db/request-pool";
import { validateBearerToken, McpAuthError } from "@/lib/mcp/auth";
import {
  sessionAnalyticsDependencies,
  bearerAnalyticsAuthorizer,
  analyticsDependencies,
} from "./auth-adapters";
vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/agent-engine/db/request-pool", () => ({ getRequestPool: vi.fn() }));
vi.mock("@/lib/mcp/auth", async (original) => ({
  ...(await original<object>()),
  validateBearerToken: vi.fn(),
}));
const org = "10000000-0000-4000-8000-000000000001";
const origin = {
  organizationId: org,
  apiTokenId: "token",
  role: "agent" as const,
  actor: { type: "user" as const, id: "token", role: "agent" as const },
  scopes: ["mcp:read"],
};
beforeEach(() => vi.clearAllMocks());
it("calls fresh canonical session guard and retains its denial including MFA", async () => {
  const denied = new Response(null, { status: 403 });
  vi.mocked(requireRole)
    .mockResolvedValueOnce({ ok: true, org: { orgId: org } } as never)
    .mockResolvedValueOnce({ ok: false, response: denied } as never);
  const d = sessionAnalyticsDependencies("request");
  expect(await d.dependencies.authorize()).toEqual({ organization_id: org });
  expect(await d.dependencies.authorize()).toBeNull();
  expect(d.denial()).toBe(denied);
  expect(requireRole).toHaveBeenCalledTimes(2);
  expect(requireRole).toHaveBeenLastCalledWith("agent", {
    requestId: "request",
    resource: "journey_analytics",
  });
  expect(getRequestPool).not.toHaveBeenCalled();
});
it("uses existing pool and lets storage release the dedicated connection", async () => {
  const client = { release: vi.fn() };
  vi.mocked(getRequestPool).mockReturnValue({ connect: vi.fn(async () => client) } as never);
  expect(await analyticsDependencies(async () => null).connect()).toBe(client);
  expect(client.release).not.toHaveBeenCalled();
});
it("revalidates bearer each time and stops on revocation", async () => {
  vi.mocked(validateBearerToken)
    .mockResolvedValueOnce(origin)
    .mockRejectedValueOnce(new McpAuthError(-32001, 401, "revoked"));
  const authorize = bearerAnalyticsAuthorizer(() => "synthetic-header", origin);
  expect(await authorize()).toEqual({ organization_id: org });
  expect(await authorize()).toBeNull();
  expect(validateBearerToken).toHaveBeenCalledTimes(2);
});
it("denies revoked/expired token, reduced role/scope and mismatched identity/organization", async () => {
  const authorize = bearerAnalyticsAuthorizer(() => "synthetic-header", origin);
  for (const delta of [
    { scopes: [] },
    { role: "viewer" },
    { organizationId: "other" },
    { apiTokenId: "other" },
  ]) {
    vi.mocked(validateBearerToken).mockResolvedValueOnce({ ...origin, ...delta } as never);
    expect(await authorize()).toBeNull();
  }
  for (const reason of ["expired", "revoked"]) {
    vi.mocked(validateBearerToken).mockRejectedValueOnce(new McpAuthError(-32001, 401, reason));
    expect(await authorize()).toBeNull();
  }
});
it("sanitizes lookup errors instead of returning provider messages", async () => {
  vi.mocked(validateBearerToken).mockRejectedValueOnce(
    new McpAuthError(-32603, 500, "private database details"),
  );
  await expect(bearerAnalyticsAuthorizer(() => null, origin)()).rejects.toThrow(/^unavailable$/);
});

it("sanitizes canonical guard internal errors at the analytic boundary", async () => {
  vi.mocked(requireRole).mockResolvedValueOnce({
    ok: false,
    response: new Response("private database detail", { status: 500 }),
  } as never);
  const d = sessionAnalyticsDependencies("request");
  expect(await d.dependencies.authorize()).toBeNull();
  expect(d.denial()?.status).toBe(503);
  expect(await d.denial()?.text()).not.toContain("private database detail");
});
