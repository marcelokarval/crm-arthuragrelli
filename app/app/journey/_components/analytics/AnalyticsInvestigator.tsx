import { MATURITY_LABELS, REACH_LABELS, REASON_LABELS } from "./labels";
import { Button } from "@/components/ui/button";
import {
  analyticsPageKey,
  type AnalyticsEvidenceItem,
  type AnalyticsEvidencePage,
  type AnalyticsRun,
} from "@/lib/agrelli/journey/analytics/contract";
import {
  analyticsPageLabel,
  type AnalyticsPageLabels,
} from "@/lib/agrelli/journey/analytics/presentation";
import type { AnalyticsErrorCode } from "@/lib/agrelli/journey/analytics/contract";
import { AnalyticsError } from "./AnalyticsStates";
import type { AnalyticsActions, Translate } from "./types";
import { AnalyticsEpisodeFacts } from "./AnalyticsEpisodeFacts";

export type EvidenceState =
  | { status: "idle" }
  | { status: "loading"; previous?: AnalyticsEvidencePage }
  | { status: "ready"; page: AnalyticsEvidencePage }
  | { status: "error"; code: AnalyticsErrorCode };
export function AnalyticsInvestigator({
  state,
  labels,
  t,
  back,
  next,
  retry,
  selected,
  choose,
  locale,
  run,
  loadEpisodeFacts,
  onBlocked,
}: {
  state: EvidenceState;
  labels: AnalyticsPageLabels;
  t: Translate;
  back: () => void;
  next?: () => void;
  retry?: () => void;
  selected: AnalyticsEvidenceItem | null;
  choose: (item: AnalyticsEvidenceItem) => void;
  locale: string;
  run: AnalyticsRun;
  loadEpisodeFacts?: AnalyticsActions["loadEpisodeFacts"];
  onBlocked?: (code: "forbidden" | "run_expired") => void;
}) {
  const page =
    state.status === "ready" ? state.page : state.status === "loading" ? state.previous : undefined;
  return (
    <section
      className="journey-panel min-w-0 rounded-lg border border-border bg-surface p-4"
      aria-label={t("Investigator")}
      aria-busy={state.status === "loading"}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t("Investigator")}</h2>
        <Button type="button" variant="ghost" onClick={back}>
          {t("Voltar ao canvas")}
        </Button>
      </div>
      <p className="mt-2 text-sm text-text-muted">
        {t("Episódio de identidade técnica; não identifica pessoa, contato ou lead.")}
      </p>
      {state.status === "idle" && (
        <p role="status" className="mt-4 text-sm">
          {t("Selecione uma página, relação ou resultado para investigar.")}
        </p>
      )}
      {state.status === "loading" && (
        <p role="status" className="mt-4 text-sm">
          {t("Carregando evidências")}
        </p>
      )}
      {state.status === "error" && (
        <div className="mt-4">
          <AnalyticsError code={state.code} t={t} />
          {retry && state.code !== "forbidden" && state.code !== "run_expired" && (
            <Button type="button" variant="secondary" onClick={retry}>
              {t("Abrir seleção novamente")}
            </Button>
          )}
        </div>
      )}
      {page && (
        <div className="mt-4">
          <p className="text-sm tabular-nums">
            {t("Episódios correspondentes à seleção")}:{" "}
            {new Intl.NumberFormat(locale).format(page.matched_total)} · {t("Itens nesta página")}:{" "}
            {page.items.length}
          </p>
          <p className="text-xs text-text-muted">
            {t("Paginação não altera os totais do cockpit.")}
          </p>
          {page.items.length === 0 ? (
            <p role="status" className="mt-4 text-sm">
              {t("Nenhum episódio nesta seleção.")}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {page.items.map((item) => (
                <li key={item.episode_id}>
                  <Button
                    className="h-auto min-h-11 w-full flex-wrap justify-start text-left break-all whitespace-normal"
                    type="button"
                    variant="secondary"
                    aria-pressed={selected?.episode_id === item.episode_id}
                    disabled={state.status === "loading"}
                    onClick={() => choose(item)}
                  >
                    <span className="font-mono text-xs">{item.episode_id}</span>
                    <span>
                      {analyticsPageLabel(item.anchor_page, labels)} ·{" "}
                      {t(MATURITY_LABELS[item.state.maturity])} ·{" "}
                      {t(REACH_LABELS[item.state.reach])}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {page.next_cursor && (
            <Button
              type="button"
              variant="secondary"
              className="mt-3"
              disabled={!next || state.status === "loading"}
              onClick={next}
            >
              {t("Próxima página de evidências")}
            </Button>
          )}
        </div>
      )}
      {selected && (
        <div className="mt-4 border-t border-border pt-4">
          <h3 className="font-semibold">{t("Fatos do episódio selecionado")}</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-text-muted">{t("Âncora")}</dt>
              <dd className="break-all">
                {analyticsPageLabel(selected.anchor_page, labels)} ·{" "}
                <time dateTime={selected.started_at}>{selected.started_at}</time>
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">{t("Prazo exclusivo")}</dt>
              <dd>
                <time dateTime={selected.deadline_at}>{selected.deadline_at}</time>
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">{t("Página alvo")}</dt>
              <dd className="break-all">
                {selected.target_page === null
                  ? t("Sem alcance demonstrado")
                  : analyticsPageLabel(selected.target_page, labels)}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">{t("Tempo até o primeiro alcance (ms)")}</dt>
              <dd>
                {selected.elapsed_ms === null
                  ? t("Indisponível")
                  : new Intl.NumberFormat(locale).format(selected.elapsed_ms)}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">
                {t("Testemunhas mínimas · snapshots / revisões de contexto")}
              </dt>
              <dd className="font-mono text-xs break-all">
                {selected.snapshot_ids.join(" · ")} / {selected.context_revision_ids.join(" · ")}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">{t("Qualidade")}</dt>
              <dd>
                {selected.reasons.length
                  ? selected.reasons.map((reason) => t(REASON_LABELS[reason])).join(" · ")
                  : t("Sem motivo de indeterminação retornado")}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs break-all text-text-muted">
            {t("Identidade da página âncora")}: {analyticsPageKey(selected.anchor_page)}
          </p>
          <AnalyticsEpisodeFacts
            key={`${run.run_id}:${selected.episode_id}`}
            run={run}
            episode={selected}
            labels={labels}
            t={t}
            load={loadEpisodeFacts}
            onBlocked={onBlocked}
          />
        </div>
      )}
    </section>
  );
}
