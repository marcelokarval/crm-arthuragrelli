import { describe, expect, it, vi, afterEach } from "vitest";
import { resolveVisualMode } from "./visual-mode";

describe("escopo da identidade analítica", () => {
  it.each(["/app/inbox", "/app/inbox/", "/app/inbox/conversa-sintetica"])(
    "libera somente o segmento Inbox: %s",
    (pathname) => {
      expect(resolveVisualMode("analytic-pilot", pathname)).toBe("analytic");
      expect(resolveVisualMode("legacy", pathname)).toBe("legacy");
    },
  );
  it.each([null, "", "/app", "/app/inbox-other", "/app/inboxes", "/app/journey", "/admin", "/login", "/onboarding", "/design-agrelli"])(
    "mantém legado fora do escopo ou sem rota: %s",
    (pathname) => expect(resolveVisualMode("analytic-pilot", pathname)).toBe("legacy"),
  );
});

describe("configuração servidor da identidade", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });
  async function config(value: string | undefined) {
    vi.resetModules();
    vi.stubEnv("CRM_VISUAL_MODE", value);
    vi.stubEnv("NEXT_PHASE", "");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    return (await import("@/lib/env")).env.CRM_VISUAL_MODE;
  }
  it("ausência habilita tenant aprovado", async () => expect(await config(undefined)).toBe("analytic-tenant"));
  it.each(["legacy", "analytic-pilot", "analytic-tenant"])("aceita %s", async (value) => {
    expect(await config(value)).toBe(value);
  });
  it.each(["", "analytic-all", "invalid"])("recusa configuração não suportada: %s", async (value) => {
    await expect(config(value)).rejects.toThrow("Variáveis de ambiente inválidas");
  });
});

// Expansão mantém fronteira tenant e reversão explícita.
describe("expansão tenant", () => {
  it.each(["/app", "/app/journey", "/app/journey/fingerprint", "/app/crm", "/app/kanban", "/app/contacts/synthetic", "/app/ai", "/app/settings/profile"])("ativa %s", (path) => {
    expect(resolveVisualMode("analytic-tenant", path)).toBe("analytic");
    expect(resolveVisualMode("legacy", path)).toBe("legacy");
  });
  it.each([null, "", "/application", "/app-other", "/admin", "/login", "/onboarding", "/design-agrelli"])("preserva fronteira %s", (path) => {
    expect(resolveVisualMode("analytic-tenant", path)).toBe("legacy");
  });
});
