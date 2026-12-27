import type { Role } from "@/lib/auth/types";
import { NAV_GROUPS, type NavGroupId } from "./catalogo";
import type { InterfaceSettings } from "./interface";
import { searchable, sidebarGroups, type NavDestination } from "./registry";

export type AnalyticModuleId = "journey" | "service" | "commercial" | "intelligence" | "administration";

/** Metadados de apresentação; os destinos continuam no catálogo proprietário. */
const MODULES: readonly {
  id: AnalyticModuleId;
  label: string;
  groups: readonly NavGroupId[];
  preferredHref: string;
}[] = [
  { id: "journey", label: "Jornada", groups: ["analise"], preferredHref: "/app/journey" },
  { id: "service", label: "Atendimento", groups: ["atendimento", "canais"], preferredHref: "/app/inbox" },
  { id: "commercial", label: "Comercial", groups: ["crm"], preferredHref: "/app/crm" },
  { id: "intelligence", label: "Inteligência", groups: ["ia"], preferredHref: "/app/ai" },
  { id: "administration", label: "Administração", groups: ["organizacao"], preferredHref: "/app/settings" },
];

export interface AnalyticNavigationInput {
  pathname: string | null;
  role: Role | null;
  isPlatformAdmin: boolean;
  /** Suporte não herda os poderes de apresentação da plataforma. */
  support: boolean;
  settings?: InterfaceSettings;
}

export interface AnalyticNavigationGroup {
  id: NavGroupId;
  /** Chave PT-BR do dicionário existente, traduzida pelo consumidor. */
  label: string;
  /** Uso diário; destinos ocultos continuam no inventário/busca. */
  items: NavDestination[];
  /** Hub existente, nunca uma rota nova. Pode ser apresentado como Visão geral. */
  hub?: { href: string; label: string };
}

export interface AnalyticNavigationModule {
  id: AnalyticModuleId;
  /** Chave de tradução, não texto já localizado. */
  label: string;
  href: string;
  groups: AnalyticNavigationGroup[];
  /** Inventário completo visível: não usar como lista lateral sem critério. */
  destinations: NavDestination[];
}

export interface AnalyticNavigation {
  modules: AnalyticNavigationModule[];
  activeModuleId: AnalyticModuleId | null;
  /** Destino ou hub mais específico; não concede autorização à rota. */
  activeHref: string | null;
}

function matchesPath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Projeção sem estado e sem efeitos. Preserva filtros/portas essenciais e a
 * distinção sidebar/hub/busca. Portas externas de plataforma e atualização
 * mantêm seus próprios consumidores e gates; não nascem nesta projeção.
 */
export function analyticNavigation(input: AnalyticNavigationInput): AnalyticNavigation {
  const platform = input.isPlatformAdmin && !input.support;
  const visible = searchable(platform, input.role, input.settings);
  const sidebar = sidebarGroups(platform, input.role, input.settings);
  const modules: AnalyticNavigationModule[] = [];

  for (const definition of MODULES) {
    const destinations = visible.filter((d) => definition.groups.includes(d.group));
    if (destinations.length === 0) continue;
    const groups = definition.groups.flatMap((id): AnalyticNavigationGroup[] => {
      if (!destinations.some((d) => d.group === id)) return [];
      const group = NAV_GROUPS.find((g) => g.id === id)!;
      const items = sidebar.find((g) => g.group.id === id)?.items ?? [];
      return [{ id, label: group.label, items, ...(group.hub ? { hub: group.hub } : {}) }];
    });
    // Hubs não são entradas de NAV_CATALOG. Sua disponibilidade vem dos
    // filhos já filtrados; procurar somente href no catálogo os perderia.
    const preferredAvailable = destinations.some((d) => d.href === definition.preferredHref) ||
      groups.some((g) => g.hub?.href === definition.preferredHref);
    modules.push({
      id: definition.id,
      label: definition.label,
      href: preferredAvailable ? definition.preferredHref : destinations[0]!.href,
      groups,
      destinations,
    });
  }

  let activeModuleId: AnalyticModuleId | null = null;
  let activeHref: string | null = null;
  if (input.pathname !== null) {
    for (const definition of modules) {
      const hrefs = [
        ...definition.destinations.map((d) => d.href),
        ...definition.groups.flatMap((g) => g.hub ? [g.hub.href] : []),
      ];
      for (const href of hrefs) {
        if (matchesPath(input.pathname, href) && href.length > (activeHref?.length ?? 0)) {
          activeModuleId = definition.id;
          activeHref = href;
        }
      }
    }
  }
  return { modules, activeModuleId, activeHref };
}
