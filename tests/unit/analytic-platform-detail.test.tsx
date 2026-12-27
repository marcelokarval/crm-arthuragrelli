import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AlertsBanner } from "@/components/admin/dashboard/AlertsBanner";
import { LgpdRequestAdminDetail } from "@/app/admin/(protected)/lgpd/requests/[id]/_client";
import type { AdminLgpdRequestDetail } from "@/hooks/useAdminLgpdRequest";
import type { AlertItem } from "@/app/api/v1/admin/dashboard/kpis/route";

// A única fronteira de dados é substituída. Nenhum hook/API administrativo,
// sessão ou provider real é montado para revisar apresentação.
const read = vi.hoisted(() => ({
  data: undefined as { data: AdminLgpdRequestDetail } | undefined,
  isLoading: false,
  error: null as Error | null,
}));
vi.mock("@/hooks/useAdminLgpdRequest", () => ({ useAdminLgpdRequest: () => read }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => { throw new Error("Navegação não autorizada neste teste"); } }),
}));

const detail: AdminLgpdRequestDetail = {
  request: {
    id: "synthetic-request", organization_id: "synthetic-org", request_type: "data_request",
    status: "received", received_at: "2026-10-01T00:00:00Z", due_at: "2026-10-08T00:00:00Z",
    completed_at: null, contact_id: null, external_customer_id: null, attempts: 0,
    emergency: false, scope: "contact", error_message: null, tenant_name: "Organização sintética",
    tenant_slug: "synthetic", risk_level: "ok", source: null, result: null, request_payload: {},
    created_at: "2026-10-01T00:00:00Z", updated_at: "2026-10-01T00:00:00Z",
  },
  tenant: { id: "synthetic-org", display_name: "Organização sintética", slug: "synthetic", status: "active" },
  audit_trail: [{ id: "synthetic-audit", action: "fixture.observed", actor_user_id: "synthetic-user",
    resource_type: "lgpd_request", resource_id: "synthetic-request", metadata: {},
    created_at: "2026-10-01T00:00:00Z" }],
};
function requestTree() {
  return <TooltipProvider><LgpdRequestAdminDetail id="synthetic-request" /></TooltipProvider>;
}
const alert = (severity: AlertItem["severity"], id: string = severity): AlertItem => ({
  id, severity, kind: "lgpd_at_risk", tenant_id: "synthetic-org", tenant_name: "Organização sintética",
  message: "Alerta sintético, sem dados reais", link: "/admin/lgpd", created_at: "2026-10-01T00:00:00Z",
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  read.data = undefined;
  read.isLoading = false;
  read.error = null;
});

describe("detalhes administrativos de apresentação", () => {
  it.each([
    ["success", "2026-10-04T00:00:00Z", 43],
    ["warning", "2026-10-07T00:00:00Z", 86],
    ["error", "2026-10-09T00:00:00Z", 100],
  ] as const)("conserva percentual %s e dá nome ao progresso", (_role, now, percent) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(now));
    read.data = { data: detail };
    const { container } = render(requestTree());
    const bar = screen.getByRole("progressbar", { name: "Linha do tempo SLA" });
    expect(bar).toHaveAttribute("aria-valuenow", String(percent));
    expect(bar.style.width).toBe(`${percent}%`);
    expect(container.textContent).toContain("Somente leitura");
    expect(container.querySelectorAll("button,input,form")).toHaveLength(0);
    expect(container.querySelector('a[href="/admin/lgpd"]')).toBeTruthy();
  });

  it("distingue carregando, falha de leitura e prazo não definido", () => {
    read.isLoading = true;
    const view = render(requestTree());
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.queryByText("Falha ao carregar solicitação.")).toBeNull();
    read.isLoading = false;
    read.error = new Error("Leitura sintética indisponível");
    view.rerender(requestTree());
    expect(screen.getByText("Falha ao carregar solicitação.")).toBeTruthy();
    read.error = null;
    read.data = { data: { ...detail, request: { ...detail.request, due_at: null } } };
    view.rerender(requestTree());
    expect(screen.getByText("SLA não definido.")).toBeTruthy();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("mantém limite de dez alertas e informa os restantes", () => {
    const { container } = render(<AlertsBanner alerts={Array.from({ length: 12 }, (_, i) => alert("warning", `synthetic-${i}`))} />);
    expect(container.querySelectorAll("button")).toHaveLength(10);
    expect(container.textContent).toContain("+2 alertas adicionais");
  });

  it("emite HTML real dos três prazos e das severidades para o browser", () => {
    vi.useFakeTimers();
    read.data = { data: detail };
    let html = "";
    for (const [role, now] of [
      ["success", "2026-10-04T00:00:00Z"], ["warning", "2026-10-07T00:00:00Z"], ["error", "2026-10-09T00:00:00Z"],
    ]) {
      vi.setSystemTime(new Date(now!));
      html += `<section data-fixture="sla-${role}">${renderToStaticMarkup(requestTree())}</section>`;
    }
    html += `<section data-fixture="alerts-empty">${renderToStaticMarkup(<AlertsBanner alerts={[]} />)}</section>`;
    for (const severity of ["critical", "warning", "info"] as const) {
      html += `<section data-fixture="alerts-${severity}">${renderToStaticMarkup(<AlertsBanner alerts={[alert(severity)]} />)}</section>`;
    }
    const path = process.env.ANALYTIC_PLATFORM_DETAIL_FIXTURE_PATH;
    if (path) {
      if (!isAbsolute(path)) throw new Error("Artefato requer caminho absoluto");
      writeFileSync(path, html, "utf8");
    }
    expect(html).toContain("Nenhum alerta crítico");
  });
});
