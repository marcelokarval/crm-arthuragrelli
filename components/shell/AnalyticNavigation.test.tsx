import { cleanup, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyticSidebarNavigation, AnalyticBreadcrumb } from "./AnalyticNavigation";
import { analyticNavigation } from "@/lib/navigation/analytic";

const project = (pathname: string, role: "admin" | "agent" = "admin") => analyticNavigation({ pathname, role, isPlatformAdmin: false, support: false });
afterEach(cleanup);

describe("sidebar unificada", () => {
  it("identifica uma única página atual sem selecionar também o módulo pai", () => {
    for (const [pathname, label] of [
      ["/app/inbox", "Inbox"],
      ["/app/journey", "Jornada de aquisição"],
      ["/app/crm", "Comercial"],
    ]) {
      const { container, unmount } = render(<AnalyticSidebarNavigation navigation={project(pathname!)} />);
      const current = container.querySelectorAll('[aria-current="page"]');
      expect(current, pathname).toHaveLength(1);
      expect(current[0]?.getAttribute("aria-label") ?? current[0]?.textContent).toBe(label);
      unmount();
    }
  });
  it("não repete Atendimento como título dos filhos e conserva a seção Canais", () => {
    render(<AnalyticSidebarNavigation navigation={project("/app/inbox")} />);
    expect(screen.queryByRole("heading", { name: "Atendimento" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Canais" })).toBeTruthy();
    for (const name of ["Inbox", "Radar", "Agenda", "Respostas rápidas", "Conexões", "Webhooks"]) {
      expect(screen.getByRole("link", { name })).toBeTruthy();
    }
  });
  it("separa acesso ao módulo e expansão e abre módulo da nova rota", () => {
    const navigate = vi.fn((_href, event) => event.preventDefault());
    const { rerender } = render(<AnalyticSidebarNavigation navigation={project("/app/inbox")} onNavigate={navigate} />);
    expect(screen.getByRole("button", { name: "Atendimento" }).getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Comercial" }));
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Funis" }).getAttribute("href")).toBe("/app/kanban");
    fireEvent.click(screen.getByRole("link", { name: "Comercial" }));
    expect(navigate.mock.calls[0]?.[0]).toBe("/app/crm");
    rerender(<AnalyticSidebarNavigation navigation={project("/app/settings/security")} onNavigate={navigate} />);
    expect(screen.getByRole("button", { name: "Administração" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Comercial" }).getAttribute("aria-expanded")).toBe("false");
    rerender(<AnalyticSidebarNavigation navigation={project("/app/inbox")} onNavigate={navigate} />);
    expect(screen.getByRole("button", { name: "Atendimento" }).getAttribute("aria-expanded")).toBe("true");
  });
  it("reabre o módulo entre lista e detalhe com o mesmo destino ativo", () => {
    const list = project("/app/contacts");
    const detail = project("/app/contacts/fixture");
    expect(detail.activeHref).toBe(list.activeHref);
    const { rerender } = render(<AnalyticSidebarNavigation navigation={list} routePathname="/app/contacts" />);
    const toggle = screen.getByRole("button", { name: "Comercial" });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    rerender(<AnalyticSidebarNavigation navigation={detail} routePathname="/app/contacts/fixture" />);
    expect(screen.getByRole("button", { name: "Comercial" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "Contatos" }).getAttribute("aria-current")).toBe("page");
  });
  it("preserva todos os destinos e hubs permitidos, incluindo catálogo longo", () => {
    for (const role of ["admin", "agent"] as const) {
      const navigation = project("/app/inbox", role);
      const { container, unmount } = render(<AnalyticSidebarNavigation navigation={navigation} />);
      const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
      const allowed = navigation.modules.flatMap((module) => [module.href, ...module.destinations.map((item) => item.href), ...module.groups.flatMap((group) => group.hub ? [group.hub.href] : [])]);
      expect(new Set(hrefs)).toEqual(new Set(allowed));
      unmount();
    }
  });
  it("sem rota ativa conserva módulos sem inventar seleção", () => {
    render(<AnalyticSidebarNavigation navigation={project("/forbidden")} />);
    expect(screen.getAllByRole("button")).toHaveLength(5);
    expect(screen.getAllByRole("button").every((button) => button.getAttribute("aria-expanded") === "false")).toBe(true);
  });
  it("rail abre por teclado, respeita tema portal, Tab, Escape e retorno do foco", async () => {
    const user = userEvent.setup();
    render(<AnalyticSidebarNavigation navigation={project("/app/kanban")} collapsed portalScope={{ className: "ag-review fixture-font", theme: "dark" }} />);
    const trigger = screen.getByRole("button", { name: "Comercial" });
    trigger.focus();
    await user.keyboard("{Enter}");
    const dialog = screen.getByRole("dialog", { name: "Comercial" });
    expect(dialog.getAttribute("data-theme")).toBe("dark");
    expect(dialog.classList.contains("fixture-font")).toBe(true);
    expect(within(dialog).getByRole("link", { name: "Funis" }).getAttribute("aria-current")).toBe("page");
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });
  it("rail permite clique em destino e encerra menu sem navegação imposta", async () => {
    const navigate = vi.fn((_href, event) => event.preventDefault());
    const user = userEvent.setup();
    render(<AnalyticSidebarNavigation navigation={project("/app/inbox")} collapsed onNavigate={navigate} />);
    await user.click(screen.getByRole("button", { name: "Comercial" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Funis" }));
    expect(navigate.mock.calls[0]?.[0]).toBe("/app/kanban");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("breadcrumb mostra destino inicial com um único aria-current", () => {
    const { container } = render(<AnalyticBreadcrumb navigation={project("/app/inbox")} />);
    expect(screen.getByRole("link", { name: "Atendimento" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByText("Inbox").getAttribute("aria-current")).toBe("page");
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });
  it("breadcrumb mostra o contexto sem seletor de módulos", () => {
    render(<AnalyticBreadcrumb navigation={project("/app/kanban/fixture")} />);
    expect(screen.getByRole("link", { name: "Comercial" }).getAttribute("href")).toBe("/app/crm");
    expect(screen.getByText("Funis").getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("combobox")).toBeNull();
  });
});
