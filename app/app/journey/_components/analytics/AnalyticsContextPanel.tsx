"use client";
import { MATURITY_LABELS, REACH_LABELS } from "./labels";
import { Button } from "@/components/ui/button";
import {
  analyticsPageLabel,
  type AnalyticsPageLabels,
} from "@/lib/agrelli/journey/analytics/presentation";
import type {
  AnalyticsEvidenceSelection,
  AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";
import type { AnalyticsActions, Translate } from "./types";
import { AnalyticsConversation, type ConversationEvidence } from "./AnalyticsConversation";
export function AnalyticsContextPanel({
  result,
  labels,
  selection,
  t,
  locale,
  conversation,
  conversationGeneration,
  onBlocked,
  investigate,
  onEvidence,
}: {
  result: AnalyticsResult;
  labels: AnalyticsPageLabels;
  selection: AnalyticsEvidenceSelection | null;
  t: Translate;
  locale: string;
  conversation?: AnalyticsActions["conversation"];
  conversationGeneration?: number;
  onBlocked?: (code: "forbidden" | "run_expired") => void;
  investigate?: () => void;
  onEvidence?: (value: ConversationEvidence) => void;
}) {
  const relation =
    selection?.kind === "relation"
      ? result.relations.find((item) => item.relation_id === selection.relation_id)
      : undefined;
  return (
    <aside className="min-w-0 space-y-4" aria-label={t("Contexto e IA")}>
      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">{t("Investigação contextual")}</h2>
        <p className="mt-2 text-sm break-all">
          {relation
            ? `${analyticsPageLabel(relation.source_page, labels)} → ${analyticsPageLabel(relation.target_page, labels)}`
            : selection?.kind === "entry_page"
              ? t("Página âncora selecionada")
              : selection?.kind === "outcome"
                ? `${t("Resultado selecionado")}: ${t(MATURITY_LABELS[selection.state.maturity])} · ${t(REACH_LABELS[selection.state.reach])}`
                : selection?.kind === "all"
                  ? t("Todos os episódios do recorte selecionados")
                  : t("Selecione uma relação ou página no canvas.")}
        </p>
        {selection?.kind === "entry_page" && (
          <p className="mt-2 text-sm break-all">{analyticsPageLabel(selection.page, labels)}</p>
        )}
        {relation && (
          <dl className="mt-3 text-sm">
            <dt>{t("Alcances maturados / abertos")}</dt>
            <dd className="tabular-nums">
              {relation.matured_reached} / {relation.open_reached}
            </dd>
          </dl>
        )}
        <Button
          type="button"
          className="mt-3"
          variant="secondary"
          onClick={investigate}
          disabled={!selection || !investigate}
        >
          {t("Abrir evidências")}
        </Button>
      </section>
      {conversation ? (
        <AnalyticsConversation
          key={conversationGeneration}
          {...conversation}
          onBlocked={onBlocked}
          t={t}
          locale={locale}
          onEvidence={onEvidence}
        />
      ) : (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h2 className="text-base font-semibold">{t("Explorar com IA")}</h2>
          <p role="status" className="mt-2 text-sm text-text-muted">
            {t("Conversa indisponível nesta análise.")}
          </p>
        </section>
      )}
    </aside>
  );
}
