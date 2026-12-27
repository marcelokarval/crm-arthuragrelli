import { REASON_LABELS } from "./labels";
import { Button } from "@/components/ui/button";
import {
  analyticsPageKey,
  type AnalyticsEvidenceSelection,
  type AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";
import {
  analyticsPageLabel,
  type AnalyticsPageLabels,
} from "@/lib/agrelli/journey/analytics/presentation";
import type { Translate } from "./types";

export function AnalyticsCockpit({
  result,
  labels,
  locale,
  t,
  select,
  canInvestigate,
}: {
  result: AnalyticsResult;
  labels: AnalyticsPageLabels;
  locale: string;
  t: Translate;
  select: (selection: AnalyticsEvidenceSelection) => void;
  canInvestigate: boolean;
}) {
  const c = result.totals;
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const metrics: { label: string; value: number; selection: AnalyticsEvidenceSelection }[] = [
    { label: t("Episódios técnicos"), value: c.episodes_total, selection: { kind: "all" } },
    {
      label: t("Alcançaram o alvo · maturados"),
      value: c.matured_reached,
      selection: { kind: "outcome", state: { maturity: "matured", reach: "reached" } },
    },
    {
      label: t("Sem alcance observado · maturados"),
      value: c.matured_without_observed_reach,
      selection: { kind: "outcome", state: { maturity: "matured", reach: "not_observed" } },
    },
    {
      label: t("Indeterminados · maturados"),
      value: c.matured_indeterminate,
      selection: { kind: "outcome", state: { maturity: "matured", reach: "indeterminate" } },
    },
  ];
  return (
    <section
      className="journey-panel min-w-0 rounded-lg border border-border bg-surface p-4"
      aria-label={t("Cockpit")}
    >
      <h2 className="text-lg font-semibold">{t("Cockpit")}</h2>
      <p className="mb-4 text-sm text-text-muted">
        {t("Mesmo recorte · episódios de identidade técnica")}
      </p>
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-sm border border-border p-3">
            <dt className="text-sm text-text-muted">{metric.label}</dt>
            <dd className="journey-metric-value font-semibold tabular-nums">
              {number.format(metric.value)}
            </dd>
            <dd>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!canInvestigate}
                onClick={() => select(metric.selection)}
                aria-label={`${t("Investigar")}: ${metric.label}`}
              >
                {t("Investigar")}
              </Button>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm">
        <strong title={t("Proporção de episódios maturados avaliáveis que alcançaram o alvo.")}>
          {t("Taxa maturada")}:{" "}
          {c.matured_rate === null ? t("Indisponível") : percent.format(c.matured_rate)}
        </strong>{" "}
        · {number.format(c.matured_reached)} / {number.format(c.matured_evaluable)}{" "}
        {t("episódios avaliáveis")}
      </p>
      <p className="text-sm text-text-muted">
        {t(
          "Indeterminados e janelas abertas ficam fora desta taxa. Sem alcance observado não prova abandono.",
        )}
      </p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {(
          [
            [t("Janelas abertas · alcançadas"), c.open_reached, "reached"],
            [
              t("Janelas abertas · sem alcance observado"),
              c.open_without_observed_reach,
              "not_observed",
            ],
            [t("Janelas abertas · indeterminadas"), c.open_indeterminate, "indeterminate"],
          ] as const
        ).map(([label, value, reach]) => (
          <div key={reach}>
            <dt className="text-sm">{label}</dt>
            <dd className="tabular-nums">{number.format(value)}</dd>
            <dd>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!canInvestigate}
                onClick={() => select({ kind: "outcome", state: { maturity: "open", reach } })}
                aria-label={`${t("Investigar")}: ${label}`}
              >
                {t("Investigar")}
              </Button>
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 border-t border-border pt-4">
        <h3 className="font-semibold">{t("Comparar páginas de entrada")}</h3>
        {result.entry_segments.map((segment) => (
          <div
            key={analyticsPageKey(segment.entry_page)}
            className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm"
          >
            <span className="break-all">{analyticsPageLabel(segment.entry_page, labels)}</span>
            <span className="tabular-nums">
              {segment.counts.matured_rate === null
                ? t("Indisponível")
                : percent.format(segment.counts.matured_rate)}{" "}
              ({number.format(segment.counts.matured_reached)} /{" "}
              {number.format(segment.counts.matured_evaluable)})
            </span>
          </div>
        ))}
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt>{t("Chegadas excluídas distintas · prefixo analítico e sem data")}</dt>
          <dd className="tabular-nums">
            {number.format(result.quality.excluded_distinct)} /{" "}
            {number.format(result.quality.examined)}
          </dd>
        </div>
        <div>
          <dt>{t("Tempo até o primeiro alcance · p50 / p90 (ms)")}</dt>
          <dd className="tabular-nums">
            {result.elapsed.p50_ms === null
              ? t("Indisponível")
              : number.format(result.elapsed.p50_ms)}{" "}
            /{" "}
            {result.elapsed.p90_ms === null
              ? t("Indisponível")
              : number.format(result.elapsed.p90_ms)}
          </dd>
        </div>
        <div>
          <dt>{t("Episódios maturados alcançados com relógio compatível")}</dt>
          <dd className="tabular-nums">{number.format(result.elapsed.clock_compatible_n)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-sm text-text-muted">
        {t(
          "Qualidade tem grão de chegada; não somar motivos sobrepostos nem somar chegadas a episódios.",
        )}
      </p>
      <section className="mt-3 space-y-1 text-sm" aria-label={t("Escopo da qualidade")}>
        <p className="font-semibold">
          {t("Qualidade do prefixo analítico, separada do período de entrada da coorte")}
        </p>
        <p>
          {t("Origem inclusiva do prefixo")}:{" "}
          <time dateTime={result.quality.bounds.occurred_from}>
            {result.quality.bounds.occurred_from}
          </time>
        </p>
        <p>
          {t("Corte de conhecimento da qualidade")}:{" "}
          <time dateTime={result.quality.bounds.known_at}>{result.quality.bounds.known_at}</time>
        </p>
        <p>
          {t(
            "Inclui chegadas sem data de ocorrência; não há limite superior de ocorrência declarado nesta população. Motivos podem se sobrepor.",
          )}
        </p>
        <p>
          {t("Cobertura de observação não certifica causalidade nem autoriza ranking comercial.")}
        </p>
      </section>
      <ul className="mt-2 text-sm text-text-muted">
        {result.quality.reasons.map((reason) => (
          <li key={reason.reason}>
            {t(REASON_LABELS[reason.reason])}: {number.format(reason.count)}
          </li>
        ))}
      </ul>
    </section>
  );
}
