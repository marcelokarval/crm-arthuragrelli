"use client";
import type { ReactNode } from "react";
import type { ApresentacaoDaMarcaAnalitica } from "@/lib/branding/analitica";
import { usePathname } from "next/navigation";
import { resolveVisualMode, type VisualMode } from "@/lib/ui/visual-mode";
import { AnalyticShellFrame } from "@/components/shell/AnalyticShellFrame";
import { useAnalyticChrome } from "@/components/shell/AnalyticChrome";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { useInboundMessageAlerts } from "@/hooks/notifications/useInboundMessageAlerts";
import { useCrmAlerts } from "@/hooks/notifications/useCrmAlerts";
import { useNotifyOpenFromServiceWorker } from "@/lib/notifications/notify_open";

interface AppShellProps {
  sidebarCollapsed: boolean;
  visualMode?: VisualMode;
  children: ReactNode;
  analyticBrand?: ApresentacaoDaMarcaAnalitica;
  analyticBrandCss?: string | null;
}

export function AppShell({ sidebarCollapsed, visualMode = "legacy", analyticBrand, analyticBrandCss, children }: AppShellProps) {
  const pathname = usePathname();
  const resolvedVisualMode = resolveVisualMode(visualMode, pathname);
  useInboundMessageAlerts();
  useCrmAlerts();
  useNotifyOpenFromServiceWorker();
  const analytic = resolvedVisualMode === "analytic";
  const chrome = useAnalyticChrome({ pathname, collapsed: sidebarCollapsed, brand: analyticBrand, enabled: analytic });
  return (
    <div data-visual-mode={resolvedVisualMode} data-content-layout={pathname === "/app/inbox" || pathname?.startsWith("/app/inbox/") ? "inbox" : "page"} className="min-h-screen w-full min-w-0 bg-background">
      {analyticBrandCss && <style id="marca-analitica" dangerouslySetInnerHTML={{ __html: analyticBrandCss }} />}
      {/* Mesmo frame e mesmo main em ambos os modos: o conteúdo não remonta. */}
      <AnalyticShellFrame visualMode={resolvedVisualMode} collapsed={sidebarCollapsed}
        identity={analytic ? chrome.identity : undefined}
        breadcrumb={analytic ? chrome.breadcrumb : undefined}
        tools={analytic ? chrome.tools : undefined}
        mobileNavigation={analytic ? chrome.mobileNavigation : undefined}
        sidebar={analytic ? chrome.sidebar : <Sidebar collapsed={sidebarCollapsed} />}
        footer={analytic ? chrome.footer : undefined}
        legacyHeader={analytic ? undefined : <TopBar />}>
        {children}
      </AnalyticShellFrame>
    </div>
  );
}
