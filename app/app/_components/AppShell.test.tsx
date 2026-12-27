import { act, useEffect, useState } from "react";
import { renderToString } from "react-dom/server";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "./AppShell";
import { toggleSidebar } from "@/app/actions/shell/toggleSidebar";

const route = vi.hoisted(() => ({ pathname: "/app/inbox" as string | null }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/shell/Sidebar", () => ({ Sidebar: () => <nav>Sidebar</nav> }));
vi.mock("@/components/shell/TopBar", () => ({ TopBar: () => <header>TopBar</header> }));
vi.mock("@/hooks/notifications/useInboundMessageAlerts", () => ({ useInboundMessageAlerts: vi.fn() }));
vi.mock("@/hooks/notifications/useCrmAlerts", () => ({ useCrmAlerts: vi.fn() }));
vi.mock("@/lib/notifications/notify_open", () => ({ useNotifyOpenFromServiceWorker: vi.fn() }));

vi.mock("@/hooks/auth/AuthProvider", () => ({ useAuth: () => ({ user: { is_platform_admin: false, organizations: [{ organization_id: "org-a" }, { organization_id: "org-b" }] }, activeOrg: { role: "admin" } }) }));
vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (key: string) => key }));
vi.mock("@/lib/branding/contexto", () => ({ useMarcaDaInstalacao: () => ({ name: "Marca teste", initial: "M", logoUrl: null }) }));
vi.mock("@/app/actions/shell/toggleSidebar", () => ({ toggleSidebar: vi.fn() }));
vi.mock("@/components/shell/AlertsBell", () => ({ AlertsBell: () => <button aria-label="Alertas" /> }));
vi.mock("@/components/shell/SearchTrigger", () => ({ SearchTrigger: () => <button aria-label="Buscar" /> }));
vi.mock("@/components/shell/UserMenu", () => ({ UserMenu: () => <button aria-label="Conta" /> }));
vi.mock("@/components/shell/TenantSwitcher", () => ({ TenantSwitcher: () => <button aria-label="Organização" /> }));
vi.mock("@/components/shell/VersionFooter", () => ({ VersionFooter: () => <span>versão sintética</span> }));
vi.mock("@/components/connections/ConnectionHealthDot", () => ({ ConnectionHealthDot: () => <span /> }));

beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); });

let root: Root | undefined;
let container: HTMLDivElement;
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  container?.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function mountContainer() {
  container = document.createElement("div");
  document.body.append(container);
}

describe("marcador do shell sem trocar a árvore", () => {
  // Prova React com pathname controlado; não substitui navegação do Next real.
  it.each(["/app/inbox", "/app/inbox/id-sintetico", "/app/journey", null])(
    "SSR e hidratação concordam para %s",
    async (pathname) => {
      route.pathname = pathname;
      const shell = <AppShell sidebarCollapsed={false} visualMode="analytic-pilot"><input defaultValue="rascunho" /></AppShell>;
      mountContainer();
      container.innerHTML = renderToString(shell);
      const initialHtml = container.querySelector("main")!.innerHTML;
      const initialMode = container.firstElementChild?.getAttribute("data-visual-mode");
      const initialInput = container.querySelector("input");
      const errors: unknown[] = [];
      const consoleErrors = vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args));
      await act(async () => { root = hydrateRoot(container, shell, { onRecoverableError: (error) => errors.push(error) }); });
      expect(errors).toEqual([]);
      expect(consoleErrors).not.toHaveBeenCalled();
      // Radix instala opções/ARIA por efeito; a árvore de conteúdo e o modo
      // inicial permanecem iguais, sem erro recuperável de hidratação.
      expect(container.querySelector("main")!.innerHTML).toBe(initialHtml);
      expect(container.firstElementChild?.getAttribute("data-visual-mode")).toBe(initialMode);
      expect(container.querySelector("input")).toBe(initialInput);
      expect(container.firstElementChild?.getAttribute("data-visual-mode")).toBe(pathname?.startsWith("/app/inbox") ? "analytic" : "legacy");
    },
  );
  it("navegação nos dois sentidos e rollback conservam estado e nó filho", async () => {
    let mounts = 0;
    function Draft() {
      const [count, setCount] = useState(0);
      useEffect(() => { mounts++; }, []);
      return <button onClick={() => setCount(count + 1)}>{count}</button>;
    }
    mountContainer();
    root = createRoot(container);
    route.pathname = "/app/inbox";
    const render = async (visualMode: "legacy" | "analytic-pilot" = "analytic-pilot", collapsed = false) => {
      await act(async () => root!.render(<AppShell sidebarCollapsed={collapsed} visualMode={visualMode}><Draft /></AppShell>));
    };
    await render();
    const button = container.querySelector<HTMLButtonElement>("main button")!;
    await act(async () => button.click());
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Recolher sidebar"]')!.click());
    expect(toggleSidebar).toHaveBeenCalledWith(false);
    await render("analytic-pilot", true);
    expect(container.querySelector("main button")).toBe(button);
    expect(button.textContent).toBe("1");
    for (const pathname of ["/app/journey", "/app/inbox", "/app/inbox-other", "/app/inbox"]) {
      route.pathname = pathname;
      await render();
      expect(container.firstElementChild?.getAttribute("data-visual-mode")).toBe(pathname === "/app/inbox" ? "analytic" : "legacy");
      expect(container.querySelector("main button")).toBe(button);
      expect(button.textContent).toBe("1");
    }
    await render("legacy");
    expect(container.firstElementChild?.getAttribute("data-visual-mode")).toBe("legacy");
    expect(mounts).toBe(1);
  });
  it("usa navegação filtrada e ferramentas únicas, respeitando marca resolvida", async () => {
    route.pathname = "/app/inbox";
    mountContainer();
    root = createRoot(container);
    await act(async () => root!.render(<AppShell sidebarCollapsed={false} visualMode="analytic-pilot"
      analyticBrand={{ name: "Empresa sintética", initial: "E", logoUrl: null, usarMarcaPadrao: false }}>Conteúdo</AppShell>));
    expect(container.querySelector('[data-ui="analytic-brand"]')?.textContent).toBe("Empresa sintética");
    expect(container.querySelector('[data-ui="analytic-brand"] svg')).toBeNull();
    expect(container.querySelectorAll('[aria-label="Buscar"]')).toHaveLength(1);
    expect(container.querySelectorAll('button[aria-label="Alertas"]')).toHaveLength(1);
    expect(container.querySelectorAll('[aria-label="Conta"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-ui="analytic-module-link"], [data-ui="analytic-module-select"]')).toHaveLength(0);
    expect(container.querySelectorAll('[data-ui="analytic-module-toggle"]')).toHaveLength(5);
    expect(container.querySelector('[data-ui="shell-header"] button[aria-label="Organização"]')).toBeNull();
    expect(container.querySelectorAll('button[aria-label="Organização"]')).toHaveLength(1);
    expect(container.querySelector('[data-ui="shell-sidebar"] button[aria-label="Organização"]')).not.toBeNull();
    expect(container.querySelector('[data-ui="analytic-local-link"][aria-current="page"]')?.getAttribute("href")).toBe("/app/inbox");
    expect(container.querySelectorAll('a[href="/app/settings"]')).toHaveLength(2); // Visão geral de Administração e acesso persistente no footer.
    const more = container.querySelector<HTMLButtonElement>('[data-ui="analytic-secondary-trigger"]')!;
    await act(async () => more.click());
    expect(more.getAttribute("aria-expanded")).toBe("true");
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(more.getAttribute("aria-expanded")).toBe("false");
  });
  it("trilho mostra inicial da marca personalizada com nome acessível completo", async () => {
    route.pathname = "/app/inbox";
    mountContainer();
    root = createRoot(container);
    await act(async () => root!.render(<AppShell sidebarCollapsed visualMode="analytic-pilot" analyticBrand={{ name: "Empresa sintética", initial: "E", logoUrl: null, usarMarcaPadrao: false }}>Conteúdo</AppShell>));
    const brand = container.querySelector('[data-ui="analytic-brand"] span');
    expect(brand?.textContent).toBe("E");
    expect(brand?.getAttribute("aria-label")).toBe("Empresa sintética");
    expect(brand?.getAttribute("title")).toBe("Empresa sintética");
  });
  it("tablet monta organização só no drawer, com contexto no header", async () => {
    route.pathname = "/app/inbox";
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    mountContainer();
    root = createRoot(container);
    await act(async () => root!.render(<AppShell sidebarCollapsed={false} visualMode="analytic-pilot">Conteúdo</AppShell>));
    expect(container.querySelector('[data-ui="shell-header"] button[aria-label="Organização"]')).toBeNull();
    expect(container.querySelector('[data-ui="shell-sidebar"] button[aria-label="Organização"]')).toBeNull();
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Abrir navegação"]')!.click());
    const drawer = document.querySelector('[data-ui="analytic-navigation-drawer"]');
    expect(drawer?.querySelector('button[aria-label="Organização"]')).not.toBeNull();
    expect(document.querySelectorAll('button[aria-label="Organização"]')).toHaveLength(1);
    expect(drawer?.querySelectorAll('[data-ui="analytic-module-toggle"]')).toHaveLength(5);
    expect(drawer?.querySelector('[data-ui="analytic-module-select"]')).toBeNull();
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(document.querySelector('[data-ui="analytic-navigation-drawer"]')).toBeNull();
  });
  it("caller antigo sem opção continua legado", () => {
    route.pathname = "/app/inbox";
    expect(renderToString(<AppShell sidebarCollapsed={false}>Conteúdo</AppShell>)).toContain('data-visual-mode="legacy"');
  });
});
