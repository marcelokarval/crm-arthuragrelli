// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { requireAuth } from "@/lib/auth/server";
import { requireRole, type RoleCheck } from "@/lib/auth/require-role";
import { readPersistedJourney } from "@/lib/agrelli/journey/persisted-read-model";
import type { AuthUser } from "@/lib/auth/types";
import Page from "./page";

const { received } = vi.hoisted(() => ({ received: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({ requireAuth: vi.fn() }));
vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/agrelli/journey/persisted-read-model", () => ({ readPersistedJourney: vi.fn() }));
vi.mock("./_components/analytics/AnalyticsWorkspaceClient", () => ({
  AnalyticsWorkspaceClient: (props: unknown) => {
    received(props);
    return <div data-testid="workspace-client" />;
  },
}));
const organizationId = "11111111-1111-4111-8111-111111111111";
const actorId = "22222222-2222-4222-8222-222222222222";
const user = { id: actorId, idioma: "es" } as AuthUser;
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockResolvedValue(user);
  vi.mocked(requireRole).mockResolvedValue({
    ok: true,
    user,
    org: { orgId: organizationId, name: "Org sintética", role: "agent" },
  });
});
it("monta workspace com organização e idioma autorizados, somente props serializáveis", async () => {
  const html = renderToStaticMarkup(await Page());
  expect(requireRole).toHaveBeenCalledWith("agent", { resource: "journey_analytics" });
  expect(requireAuth).not.toHaveBeenCalled();
  expect(received).toHaveBeenCalledOnce();
  const props = received.mock.calls[0]![0];
  expect(Object.keys(props).sort()).toEqual(["actorId", "locale", "organizationId"]);
  expect(JSON.parse(JSON.stringify(props))).toEqual({ organizationId, actorId, locale: "es" });
  expect(html).toContain("Jornada de adquisición");
  expect(html).toContain('data-testid="workspace-client"');
  expect(html).toContain('href="/app/journey/fingerprint/explorer"');
  expect(html).toContain('href="/app/journey/fingerprint"');
  expect(readPersistedJourney).not.toHaveBeenCalled();
  expect(html.replace(/<[^>]*>/g, "")).not.toContain("500");
  expect(html).not.toContain("7 dias");
});
it.each([403, 500])(
  "guard %s não monta cliente nem lê fatos legados, sem mensagem protegida",
  async (status) => {
    vi.mocked(requireRole).mockResolvedValue({
      ok: false,
      response: { status, json: () => ({ error: { message: "protected-sentinel" } }) },
    } as unknown as RoleCheck);
    const html = renderToStaticMarkup(await Page());
    expect(received).not.toHaveBeenCalled();
    expect(readPersistedJourney).not.toHaveBeenCalled();
    expect(requireAuth).toHaveBeenCalledOnce();
    expect(html).toContain('role="alert"');
    expect(html).toContain(
      status === 403 ? "Sin acceso a este análisis." : "No se pudo cargar el análisis.",
    );
    expect(html).not.toContain("protected-sentinel");
  },
);
it("sem autenticação conserva redirect e não cria workspace", async () => {
  vi.mocked(requireRole).mockResolvedValue({ ok: false, response: { status: 401 } } as RoleCheck);
  vi.mocked(requireAuth).mockRejectedValue(new Error("NEXT_REDIRECT"));
  await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
  expect(received).not.toHaveBeenCalled();
  expect(readPersistedJourney).not.toHaveBeenCalled();
});
