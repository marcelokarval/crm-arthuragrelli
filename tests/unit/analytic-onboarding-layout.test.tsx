import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import OnboardingLayout from "@/app/onboarding/layout";

// Somente fronteiras de sessão/dados/ações. Layout, marca, Stepper e
// controles de saída permanecem reais; nenhuma conexão ou ação é executada.
const fixture = vi.hoisted(() => ({
  support: false,
  org: { orgId: "synthetic-org", name: "Organização sintética" } as
    { orgId: string; name: string } | null,
  onboardedAt: null as string | null,
  settings: null as unknown,
}));
vi.mock("@/lib/auth/server", () => ({
  requireAuth: async () => ({
    support: fixture.support, locale: "pt-BR", organizations: [],
  }),
  resolveActiveOrg: async () => fixture.org,
}));
vi.mock("@/app/actions/onboarding/_shared", () => ({
  loadOnboardingState: async () => ({ state: {}, onboardedAt: fixture.onboardedAt }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { settings: fixture.settings }, error: null }),
        }),
      }),
    }),
  }),
}));
vi.mock("@/lib/branding/instalacao", () => ({ marcaDaInstalacao: async () => null }));
vi.mock("@/lib/env", () => ({
  env: { NUVEMSHOP_ENABLED: false, APP_NAME: "", APP_LOGO_URL: "", APP_ACCENT_HEX: "" },
}));
vi.mock("@/app/actions/onboarding/finishOnboarding", () => ({
  finishOnboarding: () => { throw new Error("Ação real proibida na apresentação"); },
}));
vi.mock("@/app/actions/shell/setActiveOrg", () => ({
  setActiveOrg: () => { throw new Error("Troca real proibida na apresentação"); },
}));
vi.mock("@/components/shell/OrganizationTransitionProvider", () => ({
  useOrganizationTransition: () => ({ begin: vi.fn(), cancel: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/onboarding/welcome",
  redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); },
}));

const children = (
  <section aria-label="Dados sintéticos">
    <h2 className="text-2xl font-bold leading-8">Dados sintéticos</h2>
    <p>Composição do layout real. Nenhum cadastro ou envio é executado.</p>
  </section>
);
async function layout() {
  return renderToStaticMarkup(await OnboardingLayout({ children }));
}
function parse(html: string) {
  return new DOMParser().parseFromString(html, "text/html");
}
beforeEach(() => {
  fixture.support = false;
  fixture.org = { orgId: "synthetic-org", name: "Organização sintética" };
  fixture.onboardedAt = null;
  fixture.settings = null;
});

describe("layout real de onboarding sem serviços", () => {
  it("mantém conteúdo, progresso pela rota e ausência do passo não oferecido", async () => {
    const html = await layout();
    const doc = parse(html);
    expect(doc.querySelector("main")?.textContent).toContain("Dados sintéticos");
    expect(doc.querySelector('[aria-current="step"]')?.textContent).toContain("Seu negócio");
    expect(doc.querySelector("ol")?.textContent).not.toContain("Sua loja");
    expect(doc.querySelectorAll("ol > li")).toHaveLength(6);
    expect(doc.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 561 108");
    const output = process.env.ANALYTIC_ONBOARDING_FIXTURE_PATH;
    if (output) {
      if (!isAbsolute(output)) throw new Error("Artefato requer caminho absoluto");
      writeFileSync(output, html, "utf8");
    }
  });
  it("conserva a marca explícita da organização", async () => {
    fixture.settings = { branding: { app_name: "Marca sintética", logo_path: null, accent_hex: null } };
    const doc = parse(await layout());
    expect(doc.querySelector('[data-ui="analytic-onboarding"]')?.textContent).toContain("Marca sintética");
    expect(doc.querySelector("svg")).toBeNull();
    expect(doc.querySelector("main")?.textContent).toContain("Dados sintéticos");
  });
  it("sessão de acompanhamento conserva o destino fora do wizard", async () => {
    fixture.support = true;
    await expect(layout()).rejects.toThrow("REDIRECT:/app/inbox");
  });
  it("sem organização conserva a saída de criação já existente", async () => {
    fixture.org = null;
    await expect(layout()).rejects.toThrow("REDIRECT:/get-started");
  });
  it("organização concluída conserva o redirecionamento para o Inbox", async () => {
    fixture.onboardedAt = "2026-10-01T00:00:00Z";
    await expect(layout()).rejects.toThrow("REDIRECT:/app/inbox");
  });
});
