import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface AnalyticShellFrameProps {
  visualMode?: "legacy" | "analytic";
  collapsed: boolean;
  /** Vitrine já possui main; manter este valor estável no consumidor. */
  contentAs?: "main" | "div";
  identity?: ReactNode;
  breadcrumb?: ReactNode;
  tools?: ReactNode;
  sidebar?: ReactNode;
  footer?: ReactNode;
  /** Trigger/drawer fornecido pelo adaptador; o frame não persiste preferências. */
  mobileNavigation?: ReactNode;
  legacyHeader?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Geometria compartilhada, sem autenticação, efeitos ou dados de domínio. */
export function AnalyticShellFrame({
  visualMode = "analytic", collapsed, contentAs: Content = "main", identity, breadcrumb, tools,
  sidebar, footer, mobileNavigation, legacyHeader, children, className,
}: AnalyticShellFrameProps) {
  return (
    <div data-ui="analytic-shell-frame" data-frame-mode={visualMode} data-collapsed={collapsed} className={cn("min-w-0", className)}>
      <div data-ui="shell-header" role={visualMode === "analytic" ? "banner" : undefined}>
        <div data-ui="shell-legacy-header">{legacyHeader}</div>
        <div data-ui="shell-mobile-navigation">{mobileNavigation}</div>
        <div data-ui="shell-breadcrumb">{breadcrumb}</div>
        <div data-ui="shell-tools">{tools}</div>
      </div>
      <aside data-ui="shell-sidebar">
        <div data-ui="shell-identity">{identity}</div>
        <div data-ui="shell-sidebar-content">{sidebar}</div>
        <div data-ui="shell-footer">{footer}</div>
      </aside>
      <Content data-ui="shell-main">{children}</Content>
    </div>
  );
}
