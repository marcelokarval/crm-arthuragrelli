import { beforeEach, expect, it, vi } from "vitest";
import { crmJourneyAnalytics } from "./journey-analytics";
import { dispatchAnalytics } from "@/lib/agrelli/journey/analytics/transport";
import { analyticsDependencies } from "@/lib/agrelli/journey/analytics/auth-adapters";
vi.mock("@/lib/agrelli/journey/analytics/transport", async (original) => ({
  ...(await original<object>()),
  dispatchAnalytics: vi.fn(),
}));
vi.mock("@/lib/agrelli/journey/analytics/auth-adapters", () => ({
  analyticsDependencies: vi.fn((authorize) => ({ authorize })),
}));
const org = "10000000-0000-4000-8000-000000000001";
const input = { operation: "read_run" as const, run_id: org };
beforeEach(() => vi.clearAllMocks());
it("declares read role/scope and denies background without revalidatable principal", async () => {
  expect(crmJourneyAnalytics.requiresRole).toBe("agent");
  expect(crmJourneyAnalytics.requiresScope).toBe("mcp:read");
  expect(await crmJourneyAnalytics.handler({ input }, { organizationId: org } as never)).toEqual({
    ok: false,
    code: "unavailable",
  });
  expect(dispatchAnalytics).not.toHaveBeenCalled();
});
it("shares the exact service DTO and revalidates contextual organization", async () => {
  const authorize = vi.fn(async () => ({ organization_id: org }));
  vi.mocked(dispatchAnalytics).mockResolvedValueOnce({ ok: false, code: "run_expired" });
  expect(
    await crmJourneyAnalytics.handler({ input }, {
      organizationId: org,
      analyticsAuthorize: authorize,
    } as never),
  ).toEqual({ ok: false, code: "run_expired" });
  const deps = vi.mocked(analyticsDependencies).mock.results[0]!.value;
  expect(await deps.authorize()).toEqual({ organization_id: org });
  authorize.mockResolvedValueOnce({ organization_id: "other" });
  expect(await deps.authorize()).toBeNull();
});
it("rejects self-grants and malformed operations before service", async () => {
  expect(await crmJourneyAnalytics.handler({ input, role: "admin" } as never, {} as never)).toEqual(
    { ok: false, code: "invalid_query" },
  );
  expect(dispatchAnalytics).not.toHaveBeenCalled();
});

it("catalog requires a fresh contextual principal on every read", async () => {
  const authorize = vi.fn(async () => ({ organization_id: org }));
  const catalog = {
    operation: "list_configurations" as const,
    request: { limit: 10, after: null },
  };
  vi.mocked(dispatchAnalytics).mockImplementation(async (_input, deps) =>
    (await deps.authorize())
      ? { ok: true, value: { items: [], next_after: null } }
      : { ok: false, code: "forbidden" },
  );
  const context = { organizationId: org, analyticsAuthorize: authorize } as never;
  expect(await crmJourneyAnalytics.handler({ input: catalog }, context)).toEqual({
    ok: true,
    value: { items: [], next_after: null },
  });
  authorize.mockResolvedValueOnce(null as never);
  expect(await crmJourneyAnalytics.handler({ input: catalog }, context)).toEqual({
    ok: false,
    code: "forbidden",
  });
  expect(authorize).toHaveBeenCalledTimes(2);
  expect(
    await crmJourneyAnalytics.handler({ input: catalog }, { organizationId: org } as never),
  ).toEqual({ ok: false, code: "unavailable" });
});
it("passes server-owned transport signal without reading it from tool JSON", async () => {
  const controller = new AbortController();
  vi.mocked(dispatchAnalytics).mockResolvedValueOnce({ ok: false, code: "unavailable" });
  await crmJourneyAnalytics.handler({ input }, {
    organizationId: org,
    analyticsAuthorize: async () => ({ organization_id: org }),
    analyticsSignal: controller.signal,
  } as never);
  expect(analyticsDependencies).toHaveBeenCalledWith(expect.any(Function), controller.signal);
});
