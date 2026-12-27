import { describe, expect, it } from "vitest";
import type { Role } from "@/lib/auth/types";
import { NAV_CATALOG } from "./catalogo";
import { destinosDaInterface, type InterfaceSettings } from "./interface";
import { sidebarGroups } from "./registry";
import { analyticNavigation, type AnalyticNavigationInput } from "./analytic";

const base: AnalyticNavigationInput = {
  pathname: "/app/inbox", role: "admin", isPlatformAdmin: false, support: false,
};
const roles: (Role | null)[] = ["viewer", "agent", "manager", "admin", null];
const presets: (InterfaceSettings | undefined)[] = [
  undefined, { preset: "simplificada" },
  { preset: "completa", destinos: ["/app/contacts", "/app/ai/credentials"] },
];

describe("projeção analítica do catálogo", () => {
  it("projeta cinco módulos na ordem aprovada e conserva hubs de entrada", () => {
    const { modules } = analyticNavigation(base);
    expect(modules.map((m) => [m.id, m.href])).toEqual([
      ["journey", "/app/journey"], ["service", "/app/inbox"],
      ["commercial", "/app/crm"], ["intelligence", "/app/ai"],
      ["administration", "/app/settings"],
    ]);
  });
  for (const role of roles) for (const settings of presets) for (const isPlatformAdmin of [false, true]) for (const support of [false, true]) {
    it(`preserva destinos/itens ${role}/${settings?.preset ?? "default"}/${!!settings?.destinos}/platform=${isPlatformAdmin}/support=${support}`, () => {
      const { modules } = analyticNavigation({ ...base, role, settings, isPlatformAdmin, support });
      const platform = isPlatformAdmin && !support;
      const expected = destinosDaInterface(settings, platform, role).map((d) => d.href).sort();
      const actual = modules.flatMap((m) => m.destinations.map((d) => d.href)).sort();
      expect(actual).toEqual(expected);
      expect(new Set(actual).size).toBe(actual.length);
      const daily = sidebarGroups(platform, role, settings).flatMap((g) => g.items.map((d) => d.href)).sort();
      expect(modules.flatMap((m) => m.groups.flatMap((g) => g.items.map((d) => d.href))).sort()).toEqual(daily);
      expect(modules.every((m) => m.destinations.length > 0)).toBe(true);
    });
  }
  it("preferência ausente recua sem recuperar destinos removidos pelo preset", () => {
    const result = analyticNavigation({ ...base, settings: { preset: "completa", destinos: ["/app/metrics"] } });
    expect(result.modules.find((m) => m.id === "journey")?.href).toBe("/app/metrics");
    expect(result.modules.some((m) => m.id === "service")).toBe(false);
    const all = result.modules.flatMap((m) => m.destinations.map((d) => d.href));
    expect(all).toEqual(expect.arrayContaining(["/app/settings/profile", "/app/settings/security", "/app/team"]));
  });
  it.each([
    ["/app/settings/tenant/pipelines", "commercial", "/app/settings/tenant/pipelines"],
    ["/app/settings/tenant/pipelines/id", "commercial", "/app/settings/tenant/pipelines"],
    ["/app/ai", "intelligence", "/app/ai"],
    ["/app/analise", "journey", "/app/analise"],
    ["/app/inbox/id", "service", "/app/inbox"],
    ["/app/settings", "administration", "/app/settings"],
    ["/app/inbox-other", null, null],
    ["/admin/tenants", null, null],
    [null, null, null],
  ])("resolve rota mais específica %s", (pathname, id, href) => {
    const result = analyticNavigation({ ...base, pathname });
    expect([result.activeModuleId, result.activeHref]).toEqual([id, href]);
  });
  it("plataforma sem tenant enxerga catálogo; suporte sem papel não herda plataforma", () => {
    const input = { ...base, role: null, isPlatformAdmin: true };
    expect(analyticNavigation(input).modules.flatMap((m) => m.destinations)).toHaveLength(NAV_CATALOG.length);
    expect(analyticNavigation({ ...input, support: true }).modules).toEqual([]);
  });
  it("Nuvemshop continua no inventário, sem voltar ao menu diário", () => {
    const service = analyticNavigation(base).modules.find((m) => m.id === "service")!;
    expect(service.destinations.some((d) => d.href === "/app/integrations/nuvemshop")).toBe(true);
    expect(service.groups.flatMap((g) => g.items).some((d) => d.href === "/app/integrations/nuvemshop")).toBe(false);
  });
});
