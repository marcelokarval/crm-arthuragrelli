"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/auth/AuthProvider";
import { useT } from "@/hooks/i18n/useT";
import { useMarcaDaInstalacao } from "@/lib/branding/contexto";
import type { ApresentacaoDaMarcaAnalitica } from "@/lib/branding/analitica";
import { analyticNavigation } from "@/lib/navigation/analytic";
import { toggleSidebar } from "@/app/actions/shell/toggleSidebar";
import { CaretDoubleLeft, CaretDoubleRight, Gear, List, DotsThree } from "@/lib/ui/icons";
import { LogotipoAnalitico, SimboloAnalitico } from "@/components/branding/MarcaAnalitica";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AnalyticBreadcrumb, AnalyticSidebarNavigation } from "./AnalyticNavigation";
import { AlertsBell } from "./AlertsBell";
import { SearchTrigger } from "./SearchTrigger";
import { TenantSwitcher } from "./TenantSwitcher";
import { UserMenu } from "./UserMenu";
import { VersionFooter } from "./VersionFooter";
import { ConnectionHealthDot } from "@/components/connections/ConnectionHealthDot";

// O breakpoint escolhe onde montar os controles com hooks de autenticação.
// SSR e hidratação começam no desktop; a leitura do media query segue no cliente.
const mobileQuery = "(width < 1024px)";
function subscribeMobile(onChange: () => void) {
  const media = window.matchMedia?.(mobileQuery);
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}
function mobileSnapshot() { return window.matchMedia?.(mobileQuery).matches ?? false; }

/** Adaptador autenticado: catálogo e ferramentas reais; o frame continua puro. */
export function useAnalyticChrome({ pathname, collapsed, brand, enabled = true }: {
  pathname: string | null;
  enabled?: boolean;
  collapsed: boolean;
  brand?: ApresentacaoDaMarcaAnalitica;
}) {
  const t = useT();
  const { user, activeOrg } = useAuth();
  const installation = useMarcaDaInstalacao();
  const [open, setOpen] = useState(false);
  const mobile = useSyncExternalStore(subscribeMobile, mobileSnapshot, () => false);
  const [pending, startTransition] = useTransition();
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsId = useId();
  const toolsRef = useRef<HTMLDivElement>(null);
  const toolsTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!toolsOpen || !enabled) return;
    const escape = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") { setToolsOpen(false); toolsTrigger.current?.focus(); }
    };
    const outside = (event: PointerEvent) => {
      // Portals das ferramentas conservam seus próprios handlers de foco.
      if (event.target instanceof Node && !toolsRef.current?.contains(event.target) &&
        event.target instanceof Element && !event.target.closest('[data-radix-popper-content-wrapper], [role="dialog"]')) setToolsOpen(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", escape); document.removeEventListener("pointerdown", outside); };
  }, [toolsOpen, enabled]);
  const navigation = analyticNavigation({ pathname, role: activeOrg?.role ?? null,
    isPlatformAdmin: user.is_platform_admin, support: Boolean(user.support), settings: activeOrg?.interface_settings });
  // O servidor entrega a apresentação resolvida. Callers antigos usam a marca
  // existente, sem presumir que ausência da prop autoriza a assinatura 08A.
  const name = brand?.name ?? activeOrg?.marca?.nome ?? installation.name;
  const logo = brand ? brand.logoUrl : activeOrg?.marca?.logoUrl || installation.logoUrl;
  const initial = brand?.initial ?? name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const settings = navigation.modules.find((item) => item.id === "administration")?.groups.find((group) => group.id === "organizacao")?.hub;
  const close = () => setOpen(false);
  const renderIndicator = () => <ConnectionHealthDot className="ml-auto shrink-0" />;
  function footer(compact: boolean, drawer = false) {
    return <TooltipProvider delayDuration={200}>
      {settings && <Tooltip><TooltipTrigger asChild>
        <Link href={settings.href} data-ui="analytic-local-link" aria-label={t(settings.label)}
          aria-current={compact && navigation.activeHref === settings.href ? "page" : undefined} onClick={drawer ? close : undefined}>
          <Gear size={20} weight="regular" aria-hidden /><span data-ui="analytic-local-label" className={compact ? "sr-only" : undefined}>{t(settings.label)}</span>
        </Link>
      </TooltipTrigger><TooltipContent side="right">{t(settings.label)}</TooltipContent></Tooltip>}
      <VersionFooter collapsed={compact} onNavigate={drawer ? close : undefined} />
      {!drawer && <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="hidden lg:inline-flex" disabled={pending}
        aria-expanded={!collapsed} aria-label={t(collapsed ? "Expandir sidebar" : "Recolher sidebar")}
        onClick={() => startTransition(() => toggleSidebar(collapsed))}>
        {collapsed ? <CaretDoubleRight size={18} weight="regular" aria-hidden /> : <CaretDoubleLeft size={18} weight="regular" aria-hidden />}
      </Button></TooltipTrigger><TooltipContent side="right">{t(collapsed ? "Expandir sidebar" : "Recolher sidebar")}</TooltipContent></Tooltip>}
    </TooltipProvider>;
  }
  function identity(compact = false) {
    return <div data-ui="analytic-sidebar-identity" data-collapsed={compact}>
      <div data-ui="analytic-brand">
      {brand?.usarMarcaPadrao ? compact ? <SimboloAnalitico nome={name} className="h-auto w-8" /> : <LogotipoAnalitico nome={name} className="h-7 w-auto" /> : logo ? (
        // Logo de instalação/organização pode usar domínio configurado em runtime.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={name} className="h-7 w-auto max-w-40 object-contain" />
      ) : <span className="block max-w-40 truncate font-semibold" aria-label={name} title={name}>{compact ? initial : name}</span>}
      </div>
      {(user.organizations.length > 1 || user.is_platform_admin) && <div data-ui="analytic-organization">
        <TenantSwitcher />
      </div>}
    </div>;
  }
  return {
    identity: !mobile ? identity(collapsed) : undefined,
    breadcrumb: <AnalyticBreadcrumb navigation={navigation} />,
    tools: <><SearchTrigger /><div ref={toolsRef} data-ui="analytic-secondary-tools" data-tools-open={toolsOpen}>
      <Button ref={toolsTrigger} variant="ghost" size="icon" data-ui="analytic-secondary-trigger"
        aria-label={t("Mais opções")} aria-expanded={toolsOpen} aria-controls={toolsId} onClick={() => setToolsOpen(!toolsOpen)}>
        <DotsThree size={24} weight="regular" aria-hidden />
      </Button>
      <div id={toolsId} data-ui="analytic-secondary-content"><AlertsBell /><UserMenu /></div>
    </div></>,
    sidebar: <AnalyticSidebarNavigation navigation={navigation} routePathname={pathname} collapsed={collapsed} renderIndicator={renderIndicator} />,
    footer: footer(collapsed),
    mobileNavigation: <Sheet open={open && mobile} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={t("Abrir navegação")}><List size={22} weight="regular" aria-hidden /></Button></SheetTrigger>
      <SheetContent side="left" data-ui="analytic-navigation-drawer" aria-describedby={undefined}>
        <SheetTitle className="sr-only">{t("Navegação principal")}</SheetTitle>
        {mobile && identity()}
        <div data-ui="analytic-drawer-navigation">
          <AnalyticSidebarNavigation navigation={navigation} routePathname={pathname} onNavigate={close} renderIndicator={renderIndicator} />
        </div>
        <div data-ui="analytic-drawer-footer">{footer(false, true)}</div>
      </SheetContent>
    </Sheet>,
  };
}
