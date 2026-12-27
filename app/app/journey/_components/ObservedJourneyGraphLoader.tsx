"use client";
import { useT } from "@/lib/i18n/IdiomaProvider";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { PersistedJourneyModel } from "@/lib/agrelli/journey/persisted-read-model";
const Graph = dynamic(
  () => import("./ObservedJourneyGraph").then((module) => module.ObservedJourneyGraph),
  { ssr: false, loading: () => <GraphLoading /> },
);
export function ObservedJourneyGraphLoader({ pages, transitions }: { pages: PersistedJourneyModel["pages"]; transitions: PersistedJourneyModel["transitions"] }) {
  return <Graph pages={pages} transitions={transitions} />;
}

function GraphLoading() {
  const t = useT();
  return <div role="status" data-testid="journey-graph-loading" className="relative h-[480px] min-h-[480px] w-full shrink-0"><Skeleton className="absolute inset-0 h-full w-full" /><p className="relative p-4 text-sm text-text-muted">{t("Carregando grafo de páginas observadas…")}</p></div>;
}
