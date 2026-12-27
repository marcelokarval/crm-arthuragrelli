"use client";
import {
  SCOPE_LABELS,
  FIELD_LABELS,
  OPERATOR_LABELS,
  AVAILABILITY_LABELS,
  scalarLabel,
} from "./labels";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AnalyticsQuery } from "@/lib/agrelli/journey/analytics/contract";
import type { AnalyticsCampaignOption, Translate } from "./types";
import { AnalyticsFilterEditor } from "./AnalyticsFilterEditor";

/** Exibe o recorte aplicado e emite uma nova query validada pelo contrato. */
export function AnalyticsFilters({
  query,
  t,
  clear,
  refresh,
  busy,
  apply,
  organizationId,
  campaignOptions,
}: {
  query: AnalyticsQuery;
  t: Translate;
  clear?: () => void;
  refresh?: () => void;
  busy: boolean;
  apply?: (query: AnalyticsQuery) => void;
  organizationId: string;
  campaignOptions?: readonly AnalyticsCampaignOption[];
}) {
  const [clearVersion, setClearVersion] = useState(0);
  return (
    <section
      data-journey="filters"
      aria-label={t("Recorte da análise")}
      className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-4 text-sm"
    >
      <div className="min-w-0 flex-1">
        <p className="break-words">
          <time dateTime={query.cohort.from}>{query.cohort.from}</time> →{" "}
          <time dateTime={query.cohort.to}>{query.cohort.to}</time> · {query.cohort.timezone}
        </p>
        <p className="text-text-muted">
          {t("Janela de alcance (ms)")}: {query.policy.window_ms} · {t("Filtros ativos")}:{" "}
          {query.filters.length} · {t("Alcance eventual")}
        </p>
        {query.filters.map((group, index) => (
          <p key={index} className="text-xs break-words text-text-muted">
            {t(SCOPE_LABELS[group.scope])} ·{" "}
            {group.predicates
              .map(
                (predicate) =>
                  `${t(FIELD_LABELS[predicate.field])} ${t(OPERATOR_LABELS[predicate.operator])} ${predicate.operator === "state" ? t(AVAILABILITY_LABELS[predicate.value]) : scalarLabel(predicate.field, predicate.value, t)}`,
              )
              .join(" · ")}
          </p>
        ))}
      </div>
      <Button
        type="button"
        variant="secondary"
        onClick={() => {
          setClearVersion((value) => value + 1);
          clear?.();
        }}
        disabled={!clear || !query.filters.length || busy}
        aria-busy={busy}
      >
        {t("Limpar filtros")}
      </Button>
      <Button
        type="button"
        variant="secondary"
        onClick={refresh}
        disabled={!refresh || busy}
        aria-busy={busy}
      >
        {t("Atualizar análise")}
      </Button>
      <details className="w-full min-w-0">
        <summary className="cursor-pointer">{t("Editor de filtros")}</summary>
        <AnalyticsFilterEditor
          key={clearVersion}
          query={query}
          organizationId={organizationId}
          options={campaignOptions}
          t={t}
          apply={apply}
          busy={busy}
          initialEmpty={clearVersion > 0}
        />
      </details>
    </section>
  );
}
