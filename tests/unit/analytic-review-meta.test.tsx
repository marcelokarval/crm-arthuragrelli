import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MetaAdsPage from "@/app/app/ads/meta/page";
import type { Role } from "@/lib/auth/types";

const fixture = vi.hoisted(() => ({
  role: "admin" as Role, org: true, platform: false, support: false,
}));
// Fronteiras servidor/credenciais isoladas antes da importação; jamais banco,
// token ou provider. A página real e seu estado sem conexão permanecem reais.
vi.mock("@/lib/auth/server", () => ({
  requireAuth: async () => ({ idioma: "pt-BR", is_platform_admin: fixture.platform, support: fixture.support }),
  resolveActiveOrg: async () => fixture.org ? { orgId: "synthetic-org", role: fixture.role } : null,
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));
vi.mock("@/lib/plataformas-de-anuncio/credenciais-de-leitura", () => ({
  existeConexaoDeLeitura: async () => ({ conectada: false, contaPadrao: null }),
}));
vi.mock("@/hooks/ads/useMetaAds", () => ({
  useMetaAdAccounts: () => { throw new Error("Provider proibido nesta prova"); },
  useMetaCampaigns: () => { throw new Error("Provider proibido nesta prova"); },
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); },
}));
beforeEach(() => {
  fixture.role = "admin"; fixture.org = true; fixture.platform = false; fixture.support = false;
});
describe("página real Meta Ads sem conexão", () => {
  it("conserva a explicação honesta e o destino autorizado", async () => {
    const html = renderToStaticMarkup(await MetaAdsPage());
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelector("h1")?.textContent).toBe("Meta Ads");
    expect(doc.querySelector("a")?.getAttribute("href")).toBe("/app/settings/meta-ads");
    expect(doc.body.textContent).toContain("Nenhuma conta de anúncios conectada.");
    const path = process.env.ANALYTIC_META_FIXTURE_PATH;
    if (path) {
      if (!isAbsolute(path)) throw new Error("Artefato requer caminho absoluto");
      writeFileSync(path, html);
    }
  });
  it("não manda manager para a configuração admin", async () => {
    fixture.role = "manager";
    const html = renderToStaticMarkup(await MetaAdsPage());
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelector("a")).toBeNull();
    expect(doc.body.textContent).toContain("Peça a quem administra");
  });
  it("preserva a negação do atendente", async () => {
    fixture.role = "agent";
    await expect(MetaAdsPage()).rejects.toThrow("REDIRECT:/403");
  });
  it("sem organização preserva saída e suporte não eleva papel", async () => {
    fixture.org = false;
    await expect(MetaAdsPage()).rejects.toThrow("REDIRECT:/app");
    fixture.org = true; fixture.role = "agent"; fixture.platform = true; fixture.support = true;
    await expect(MetaAdsPage()).rejects.toThrow("REDIRECT:/403");
  });
});
