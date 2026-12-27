"use client";

import { useId, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useT } from "@/hooks/i18n/useT";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ArrowRight, CaretDown, ChartBar, Inbox, Kanban, Brain, Gear } from "@/lib/ui/icons";
import type { AnalyticNavigation, AnalyticNavigationModule, AnalyticModuleId } from "@/lib/navigation/analytic";

export type AnalyticNavigateHandler = (href: string, event: MouseEvent<HTMLAnchorElement>) => void;

export interface AnalyticPortalScope {
  className: string;
  theme: "light" | "dark";
}

interface NavigationProps {
  navigation: AnalyticNavigation;
  /** Rota completa do adaptador: mudanças de detalhe podem manter activeHref. */
  routePathname?: string | null;
  /** Vitrine isolada: portals no body não herdam seu escopo local. */
  portalScope?: AnalyticPortalScope;
  /** Fixture pode impedir navegação; adaptador autenticado pode fechar drawer. */
  onNavigate?: AnalyticNavigateHandler;
}

export interface AnalyticSidebarNavigationProps extends NavigationProps {
  collapsed?: boolean;
  /** Indicador real de saúde só no adaptador; fixtures não montam consultas. */
  renderIndicator?: (href: string) => ReactNode;
}

const moduleIcons = { journey: ChartBar, service: Inbox, commercial: Kanban, intelligence: Brain, administration: Gear };

/** O inventário já filtrado inclui também os destinos menos frequentes. */
function ModuleDestinations({ module, navigation, onNavigate, renderIndicator, close }: AnalyticSidebarNavigationProps & {
  module: AnalyticNavigationModule;
  close?: () => void;
}) {
  const t = useT();
  return <>{module.groups.map((group) => <section key={group.id} data-ui="analytic-local-group" aria-label={t(group.label)}>
    {module.groups.length > 1 && group.label !== module.label && <h3 data-ui="analytic-local-heading">{t(group.label)}</h3>}
    <ul>
      {module.destinations.filter((item) => item.group === group.id).map((item) => {
        const Icon = item.icon;
        return <li key={item.href}><Link href={item.href} prefetch={false} data-ui="analytic-local-link"
          aria-label={t(item.label)} aria-current={navigation.activeHref === item.href ? "page" : undefined}
          onClick={(event) => { onNavigate?.(item.href, event); close?.(); }}>
          <Icon size={20} weight="regular" aria-hidden />
          <span data-ui="analytic-local-label">{t(item.label)}</span>
          {item.healthDot && renderIndicator?.(item.href)}
        </Link></li>;
      })}
      {group.hub && group.hub.href !== module.href && <li><Link href={group.hub.href} prefetch={false}
        data-ui="analytic-local-link" aria-label={t(group.hub.label)}
        aria-current={navigation.activeHref === group.hub.href ? "page" : undefined}
        onClick={(event) => { onNavigate?.(group.hub!.href, event); close?.(); }}>
        <ArrowRight size={20} aria-hidden /><span data-ui="analytic-local-label">{t(group.hub.label)}</span>
      </Link></li>}
    </ul>
  </section>)}</>;
}

function RailModule({ module, ...props }: AnalyticSidebarNavigationProps & { module: AnalyticNavigationModule }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const Icon = moduleIcons[module.id];
  return <Popover open={open} onOpenChange={setOpen}>
    <Tooltip><TooltipTrigger asChild><PopoverTrigger asChild>
      <button type="button" data-ui="analytic-rail-module" aria-label={t(module.label)}
        data-active={props.navigation.activeModuleId === module.id}>
        <Icon size={20} weight="regular" aria-hidden />
      </button>
    </PopoverTrigger></TooltipTrigger>
      <TooltipContent side="right" className={props.portalScope?.className} data-theme={props.portalScope?.theme}>{t(module.label)}</TooltipContent>
    </Tooltip>
    <PopoverContent side="right" align="start" sideOffset={12} data-ui="analytic-module-popover"
      className={props.portalScope?.className} data-theme={props.portalScope?.theme} aria-labelledby={titleId}>
      <Link id={titleId} href={module.href} prefetch={false} data-ui="analytic-popover-hub"
        aria-current={props.navigation.activeHref === module.href && !module.destinations.some(item => item.href === props.navigation.activeHref) ? "page" : undefined}
        onClick={(event) => { props.onNavigate?.(module.href, event); setOpen(false); }}>{t(module.label)}</Link>
      <nav aria-label={t(module.label)}><ModuleDestinations module={module} {...props} close={() => setOpen(false)} /></nav>
    </PopoverContent>
  </Popover>;
}

export function AnalyticSidebarNavigation(props: AnalyticSidebarNavigationProps) {
  const { navigation, collapsed = false, onNavigate, routePathname } = props;
  const t = useT();
  const id = useId();
  const routeKey = routePathname ?? `${navigation.activeModuleId}:${navigation.activeHref}`;
  // Uma escolha manual vale para a rota atual; uma nova rota abre seu módulo.
  const [selection, setSelection] = useState<{ routeKey: string; module: AnalyticModuleId | null }>({ routeKey, module: navigation.activeModuleId });
  if (selection.routeKey !== routeKey) {
    setSelection({ routeKey, module: navigation.activeModuleId });
  }
  const expanded = selection.routeKey === routeKey ? selection.module : navigation.activeModuleId;
  if (navigation.modules.length === 0) return null;
  return <TooltipProvider delayDuration={200}>
    <nav data-ui="analytic-unified-navigation" data-collapsed={collapsed} aria-label={t("Módulos")}>
      {navigation.modules.map((module) => {
        if (collapsed) return <RailModule key={module.id} module={module} {...props} />;
        const Icon = moduleIcons[module.id];
        const isExpanded = expanded === module.id;
        const contentId = `${id}-${module.id}`;
        return <section key={module.id} data-ui="analytic-sidebar-module" data-active={navigation.activeModuleId === module.id}>
          <div data-ui="analytic-sidebar-module-row">
            <Link href={module.href} prefetch={false} data-ui="analytic-sidebar-module-link"
              aria-current={navigation.activeHref === module.href && !module.destinations.some(item => item.href === navigation.activeHref) ? "page" : undefined}
              onClick={(event) => onNavigate?.(module.href, event)}>
              <Icon size={20} weight="regular" aria-hidden /><span>{t(module.label)}</span>
            </Link>
            <button type="button" data-ui="analytic-module-toggle" aria-label={t(module.label)}
              aria-expanded={isExpanded} aria-controls={contentId}
              onClick={() => setSelection({ routeKey, module: isExpanded ? null : module.id })}>
              <CaretDown size={16} aria-hidden />
            </button>
          </div>
          <div id={contentId} hidden={!isExpanded} data-ui="analytic-module-destinations">
            <ModuleDestinations module={module} {...props} />
          </div>
        </section>;
      })}
    </nav>
  </TooltipProvider>;
}

/** Contexto da rota, sem um segundo seletor de módulos no header. */
export function AnalyticBreadcrumb({ navigation, onNavigate }: NavigationProps) {
  const t = useT();
  const activeModule = navigation.modules.find((entry) => entry.id === navigation.activeModuleId);
  if (!activeModule) return null;
  const destination = activeModule.destinations.find((entry) => entry.href === navigation.activeHref);
  const label = destination?.label ?? activeModule.groups.find((group) => group.hub?.href === navigation.activeHref)?.hub?.label;
  const showDestination = !!label && (navigation.activeHref !== activeModule.href || (!!destination && label !== activeModule.label));
  return <nav data-ui="analytic-breadcrumb" aria-label={t("Caminho de navegação")}>
    <Link href={activeModule.href} prefetch={false} onClick={(event) => onNavigate?.(activeModule.href, event)}
      aria-current={!showDestination && navigation.activeHref === activeModule.href ? "page" : undefined}>{t(activeModule.label)}</Link>
    {showDestination && label && <><span aria-hidden>/</span><span aria-current="page">{t(label)}</span></>}
  </nav>;
}
