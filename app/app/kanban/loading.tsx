import { Skeleton } from "@/components/ui/skeleton";

export default function KanbanLoading() {
  return (
    <div
      data-ui="commercial-funnels-page"
      className="commercial-page p-6"
      aria-busy="true"
      aria-label="Carregando funis"
    >
      <div data-ui="commercial-funnels-loading">
        <div data-ui="commercial-funnels-loading-header">
          <Skeleton className="mb-6 h-8 w-64" />
          <div data-ui="commercial-funnels-loading-actions" className="gap-2">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>
        <div
          data-ui="commercial-funnels-loading-analytic"
          className="space-y-4 rounded-md border border-border p-4"
        >
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, col) => (
              <Skeleton key={col} className="h-4 w-full" />
            ))}
          </div>
          {Array.from({ length: 3 }).map((_, row) => (
            <Skeleton key={row} className="h-11 w-full" />
          ))}
        </div>
        <div data-ui="commercial-funnels-loading-legacy" className="flex gap-4 overflow-x-auto">
          {Array.from({ length: 5 }).map((_, col) => (
            <div key={col} className="w-72 shrink-0 space-y-3">
              <Skeleton className="h-6 w-32" />
              {Array.from({ length: 3 }).map((_, card) => (
                <Skeleton key={card} className="h-24 w-full" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
