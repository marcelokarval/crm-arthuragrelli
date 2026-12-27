"use client";

import { useState } from "react";
import { useTheme } from "@/lib/theme";
import { useT } from "@/hooks/i18n/useT";
import { analyticNavigation } from "@/lib/navigation/analytic";
import { AnalyticShellFrame } from "@/components/shell/AnalyticShellFrame";
import { AnalyticBreadcrumb, AnalyticSidebarNavigation } from "@/components/shell/AnalyticNavigation";
import { LogotipoAnalitico, SimboloAnalitico } from "@/components/branding/MarcaAnalitica";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { List, CaretDoubleLeft, CaretDoubleRight, Gear } from "@/lib/ui/icons";

/** Usa frame/navegação reais; todos os estados e callbacks ficam nesta página. */
export function ShellSpecimen({ fontClass }: { fontClass: string }) {
  const t = useT();
  const { resolvedTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [pathname, setPathname] = useState("/app/inbox");
  const [open, setOpen] = useState(false);
  const [organization, setOrganization] = useState("01");
  const navigation = analyticNavigation({ pathname, role: "admin", isPlatformAdmin: false, support: false });
  const active = navigation.modules.find((item) => item.id === navigation.activeModuleId);
  const sidebar = <AnalyticSidebarNavigation navigation={navigation} routePathname={pathname} portalScope={{className:`ag-review ${fontClass}`,theme:resolvedTheme}} collapsed={collapsed}
    onNavigate={(href, event) => { event.preventDefault(); setPathname(href); }} />;
  const organizationControl = <select aria-label={t("Organizações")} data-ui="analytic-demo-organization" value={organization} onChange={(event) => setOrganization(event.target.value)}>
    <option value="01">{t("Demonstração")} 01</option><option value="02">{t("Demonstração")} 02</option>
  </select>;
  return (
    <section id="template" className="review-section">
      <div className="review-section-heading">
        <div><p className="review-eyebrow">06 / {t("Template")}</p><h2>{t("Estrutura real, dados sintéticos")}</h2></div>
        <Button variant="secondary" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed}>
          {collapsed ? t("Expandir sidebar") : t("Recolher sidebar")}
        </Button>
      </div>
      <p>{t("Navegação demonstrativa. Nenhum registro ou preferência do CRM é alterado.")}</p>
      <AnalyticShellFrame collapsed={collapsed} contentAs="div" className="review-shell-preview"
        identity={<div data-ui="analytic-sidebar-identity" data-collapsed={collapsed}><div data-ui="analytic-brand">{collapsed ? <SimboloAnalitico nome="AGX Media" className="h-auto w-8" /> : <LogotipoAnalitico nome="AGX Media" className="h-7 w-auto" />}</div><div data-ui="analytic-organization">{organizationControl}</div></div>}
        breadcrumb={<AnalyticBreadcrumb navigation={navigation} onNavigate={(href, event) => { event.preventDefault(); setPathname(href); }} />}
        tools={<span className="text-xs text-muted-foreground">{t("Demonstração")}</span>}
        mobileNavigation={<Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild><Button size="icon" variant="ghost" aria-label={t("Abrir navegação do exemplo")}><List aria-hidden /></Button></SheetTrigger>
          <SheetContent side="left" data-ui="analytic-navigation-drawer" className={`ag-review ${fontClass}`} data-theme={resolvedTheme} aria-describedby={undefined}>
            <SheetTitle className="sr-only">{t("Navegação do exemplo")}</SheetTitle>
            <div data-ui="analytic-sidebar-identity"><div data-ui="analytic-brand"><LogotipoAnalitico nome="AGX Media" className="h-7 w-auto" /></div><div data-ui="analytic-organization">{organizationControl}</div></div>
            <div data-ui="analytic-drawer-navigation">
              <AnalyticSidebarNavigation navigation={navigation} routePathname={pathname} portalScope={{className:`ag-review ${fontClass}`,theme:resolvedTheme}} onNavigate={(href,event)=>{event.preventDefault();setPathname(href);setOpen(false);}} />
            </div>
            <div data-ui="analytic-drawer-footer">
              <Button variant="ghost" onClick={() => { setPathname("/app/settings"); setOpen(false); }}><Gear aria-hidden />{t("Configurações")}</Button>
            </div>
          </SheetContent>
        </Sheet>}
        sidebar={sidebar}
        footer={<div className="flex flex-col gap-2">
          <Button variant="ghost" onClick={()=>setPathname("/app/settings")} aria-label={t("Configurações")}><Gear aria-hidden />{!collapsed&&t("Configurações")}</Button>
          <Button variant="ghost" onClick={()=>setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-label={collapsed?t("Expandir sidebar"):t("Recolher sidebar")}>
            {collapsed?<CaretDoubleRight aria-hidden />:<CaretDoubleLeft aria-hidden />}{!collapsed&&t("Recolher")}
          </Button>
        </div>}>
        <div className="flex flex-col gap-4">
          <p className="text-xs text-muted-foreground">{t("Dados sintéticos")}</p>
          <h3 className="text-2xl font-bold">{t(active?.label ?? "Visão geral")}</h3>
          <p>{t("O conteúdo permanece montado ao recolher a sidebar ou alternar o tema.")}</p>
          <Input aria-label={t("Rascunho de demonstração do template")} placeholder={t("Digite para conferir a preservação do estado")} />
          <div className="rounded-lg border bg-card p-6">
            <h4 className="font-semibold">{t("Área de conteúdo")}</h4>
            <p className="mt-2 text-sm text-muted-foreground">{t("Header, navegação local e rodapé compartilham a mesma estrutura utilizada pelo piloto.")}</p>
          </div>
        </div>
      </AnalyticShellFrame>
    </section>
  );
}
