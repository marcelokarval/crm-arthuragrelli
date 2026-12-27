import { Button } from "@/components/ui/button";
import { AnalyticsError } from "./AnalyticsStates";
import type { StandardQuestionId } from "@/lib/agrelli/journey/analytics/standard-questions-contract";
import type { StandardQuestionPreviewResponse } from "@/lib/agrelli/journey/analytics/standard-questions-transport-contract";
import type { AnalyticsPageLabels } from "@/lib/agrelli/journey/analytics/presentation";
import type { Translate } from "./types";
import {
  STANDARD_QUESTION_LABELS,
  STANDARD_QUESTION_REASONS,
  standardQuestionRows,
  type StandardQuestionsState,
} from "./standard-questions-presentation";

type Props = {
  catalog: StandardQuestionsState;
  preview: StandardQuestionPreviewResponse | null;
  queryAvailable: boolean;
  busy: boolean;
  pageLabels: AnalyticsPageLabels;
  locale: string;
  t: Translate;
  reload: () => Promise<void>;
  compare: (id: StandardQuestionId) => Promise<void>;
};
export function AnalyticsStandardQuestions({
  catalog,
  preview,
  queryAvailable,
  busy,
  pageLabels,
  locale,
  t,
  reload,
  compare,
}: Props) {
  const integer = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  return (
    <section
      className="space-y-3 rounded-lg border border-border bg-surface p-4"
      aria-label={t("Perguntas padrão")}
    >
      <h2 className="text-lg font-semibold">{t("Perguntas padrão")}</h2>
      <p className="text-sm text-text-muted">
        {t(
          "Comparações usam a configuração, o período e os filtros aplicados. Perguntas padrão complementam a conversa livre quando disponível.",
        )}
      </p>
      {(catalog.status === "loading" || catalog.status === "idle") && (
        <p role="status">{t("Carregando perguntas padrão")}</p>
      )}
      {catalog.status === "error" && (
        <>
          <AnalyticsError code={catalog.code} t={t} />
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              void reload();
            }}
          >
            {t("Recarregar perguntas padrão")}
          </Button>
        </>
      )}
      {catalog.status === "ready" && (
        <>
          <div className="flex flex-wrap gap-2">
            {catalog.value
              .filter((item) => item.execution === "deterministic_preview")
              .map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant="secondary"
                  disabled={!queryAvailable || busy}
                  aria-busy={busy}
                  onClick={() => {
                    void compare(item.id).catch(() => {});
                  }}
                >
                  {t(STANDARD_QUESTION_LABELS[item.id])}
                </Button>
              ))}
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">
              {t("Outras perguntas e disponibilidade")}
            </summary>
            <ul className="mt-2 space-y-2">
              {catalog.value
                .filter((item) => item.execution === "unavailable")
                .map((item) => (
                  <li key={item.id}>
                    <Button type="button" variant="secondary" disabled>
                      {t(STANDARD_QUESTION_LABELS[item.id])}
                    </Button>
                    {item.unavailable_reason && (
                      <p className="mt-1 text-text-muted">
                        {t(STANDARD_QUESTION_REASONS[item.unavailable_reason])}
                      </p>
                    )}
                  </li>
                ))}
            </ul>
          </details>
        </>
      )}
      {preview && (
        <div className="space-y-3" data-standard-comparison="ready">
          <p className="text-sm text-text-muted">
            {t("Análise em validação. Confira a cobertura e as evidências do recorte selecionado.")}
          </p>
          <p className="text-sm text-text-muted">
            {t(
              "Volume conta episódios maduros que chegaram ao alvo. Taxa divide esse volume pelos episódios maduros avaliáveis; não mede causalidade.",
            )}
          </p>
          {(["volume", "rate"] as const).map((order) => (
            <div key={order} className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="text-left font-semibold">
                  {order === "volume"
                    ? t("Ordem por volume maduro")
                    : t("Ordem por taxa de alcance maduro")}
                </caption>
                <thead>
                  <tr>
                    {[
                      t("Página de entrada"),
                      t("Episódios maduros que chegaram"),
                      t("Episódios maduros avaliáveis"),
                      t("Taxa de alcance maduro"),
                      t("Episódios abertos"),
                      t("Maduros indeterminados"),
                      t("Abertos indeterminados"),
                    ].map((label) => (
                      <th key={label} scope="col" className="p-2 text-left font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {standardQuestionRows(preview, order).map((row) => (
                    <tr key={row.key}>
                      <th scope="row" className="p-2 text-left font-medium">
                        {pageLabels[row.key] ?? t("Página desconhecida")}
                      </th>
                      <td className="p-2">{integer.format(row.counts.matured_reached)}</td>
                      <td className="p-2">{integer.format(row.counts.matured_evaluable)}</td>
                      <td className="p-2">
                        {row.counts.matured_rate === null
                          ? t("Não disponível")
                          : percent.format(row.counts.matured_rate)}
                      </td>
                      <td className="p-2">{integer.format(row.counts.open_total)}</td>
                      <td className="p-2">{integer.format(row.counts.matured_indeterminate)}</td>
                      <td className="p-2">{integer.format(row.counts.open_indeterminate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
