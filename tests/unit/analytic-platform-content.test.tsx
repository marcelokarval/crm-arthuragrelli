import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KPICards } from "@/components/admin/dashboard/KPICards";
import { HealthCard } from "@/components/admin/tenants/HealthCard";
import { SuspendedBanner } from "@/components/admin/tenants/SuspendedBanner";
import { DBAOnlyNotice } from "@/components/admin/platform-admins/DBAOnlyNotice";
import { LgpdRiskBanner } from "@/components/admin/lgpd/LgpdRiskBanner";
import { TenantOverview } from "@/components/admin/tenants/TenantOverview";
import { PlatformAdminsTable } from "@/components/admin/platform-admins/PlatformAdminsTable";
import type { AdminLgpdRequest } from "@/hooks/useAdminLGPDRequests";

// Componentes reais e dados tipados. Imports de hooks/API nos owners são só
// tipos: este teste não monta hooks, sessão, router ou acesso administrativo.
const pending: AdminLgpdRequest = {
  id: "synthetic-request", organization_id: "synthetic-org", request_type: "data_request",
  status: "received", received_at: "2026-10-01T00:00:00Z", due_at: "2026-10-08T00:00:00Z",
  completed_at: null, contact_id: null, external_customer_id: null, attempts: 0,
  emergency: false, scope: "contact", error_message: null, tenant_name: "Organização sintética",
  tenant_slug: "synthetic", risk_level: "at_risk",
};
const health = ["ok", "warning", "critical"] as const;
function specimen() {
  return (
    <div>
      <section data-fixture="kpis">
        <KPICards kpis={{ tenants_active: 11, conv_pending_10min: 23, waha_ban_alerts: 37,
          lgpd_at_risk: 41, ai_budget_warnings: 53, alerts: [] }} />
      </section>
      {health.map(status => (
        <section key={status} data-fixture={`health-${status}`}>
          <HealthCard title="Saúde sintética" status={status} icon={null} primaryValue="17"
            details={[{ label: "Detalhe sintético", value: "Sem dados reais" }]} />
        </section>
      ))}
      <section data-fixture="suspended">
        <SuspendedBanner suspendedAt="2026-10-01T00:00:00Z" reason="Motivo sintético" />
      </section>
      <section data-fixture="dba"><DBAOnlyNotice /></section>
      <section data-fixture="lgpd"><LgpdRiskBanner requests={[pending]} /></section>
      <section data-fixture="tenant">
        <TenantOverview
          organization={{ id: "synthetic-org", slug: "synthetic", display_name: "Organização sintética",
            legal_name: "Organização sintética", cnpj: null, status: "active", onboarded_at: null,
            suspended_at: null, created_at: "2026-10-01T00:00:00Z", settings: null }}
          counts={{ user_count: 3, conversations_count: 5, messages_count: 7, leads_count: 11,
            orders_count: 13, lgpd_requests_pending: 2, ai_invocations_30d: 17, waha_sessions_count: 0 }}
          integrations={{ nuvemshop_status: "healthy", nuvemshop_connected_at: null }}
        />
      </section>
      <section data-fixture="admins">
        <PlatformAdminsTable data={[{ id: "synthetic-admin", user_id: "synthetic-user", user_email: null,
          user_name: "Conta sintética", granted_by: null, granted_by_email: null,
          granted_at: "2026-10-01T00:00:00Z", scope: "platform", mfa_required: true,
          reason: null, revoked_at: null, revoked_by: null, revoked_by_email: null, revoke_reason: null }]} />
      </section>
    </div>
  );
}

describe("conteúdo administrativo real com dados sintéticos", () => {
  it("conserva os números recebidos e o zero, sem inferir atividade", () => {
    const html = renderToStaticMarkup(<KPICards kpis={{ tenants_active: 0, conv_pending_10min: 0,
      waha_ban_alerts: 0, lgpd_at_risk: 0, ai_budget_warnings: 0, alerts: [] }} />);
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect([...doc.querySelectorAll(".tabular-nums")].map(e => e.textContent)).toEqual(["0", "0", "0", "0", "0"]);
  });

  it.each([["ok", "OK"], ["warning", "Atenção"], ["critical", "Crítico"]] as const)(
    "mantém o estado %s anunciado também por texto", (status, label) => {
      const html = renderToStaticMarkup(<HealthCard title="Saúde" icon={null} primaryValue="17" status={status} />);
      const doc = new DOMParser().parseFromString(html, "text/html");
      expect(doc.body.textContent).toContain(label);
      expect(doc.body.textContent).toContain("17");
    },
  );

  it("mantém a contagem de risco e o destino existente, excluindo os terminais", () => {
    const html = renderToStaticMarkup(<LgpdRiskBanner requests={[pending, { ...pending, id: "terminal", status: "completed" }]} />);
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelector("strong")?.textContent).toBe("1");
    expect(doc.querySelector("a")?.getAttribute("href")).toBe("/admin/lgpd?risk_level=expired");
    expect(renderToStaticMarkup(<LgpdRiskBanner requests={[]} />)).toBe("");
  });

  it("oferece somente leitura e produz o HTML real para a prova de estilos", () => {
    const html = renderToStaticMarkup(specimen());
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelectorAll("button,input,form")).toHaveLength(0);
    expect(doc.querySelector('[role="note"]')?.textContent).toContain("restrito ao DBA");
    const path = process.env.ANALYTIC_PLATFORM_FIXTURE_PATH;
    if (path) {
      if (!isAbsolute(path)) throw new Error("Artefato requer caminho absoluto");
      writeFileSync(path, html, "utf8");
    }
  });
});
