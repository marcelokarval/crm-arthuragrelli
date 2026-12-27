"use client";

import { Button } from "@/components/ui/button";
import type {
  AnalyticsAnswer,
  AnalyticsEvidenceReference,
} from "@/lib/agent-engine/agent/analytics-contract";
import type { AnalyticsPageLabels } from "@/lib/agrelli/journey/analytics/presentation";
import {
  presentAnalyticsAnswer,
  type AnswerDetail,
  type AnalyticsAnswerLabelsByRun,
} from "./analytics-answer-presentation";
import type { Translate } from "./types";

function Details({ items }: { items: AnswerDetail[] }) {
  return (
    <dl className="mt-2 space-y-1 text-sm text-text-muted">
      {items.map((item, index) => (
        <div key={index} className="min-w-0 break-words">
          <dt className="inline">{item.label}: </dt>
          <dd className="inline">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Texto React simples: sem HTML/Markdown executável, busca ou autoridade local. */
export function AnalyticsAnswerBlocks({
  answer,
  labels,
  labelsByRun,
  locale,
  t,
  onEvidence,
}: {
  answer: AnalyticsAnswer;
  labels: AnalyticsPageLabels;
  labelsByRun?: AnalyticsAnswerLabelsByRun;
  locale: string;
  t: Translate;
  onEvidence?: (reference: AnalyticsEvidenceReference) => void;
}) {
  const presentation = presentAnalyticsAnswer(answer, labels, locale, t, labelsByRun);
  if (!presentation.available) return <p role="status">{t("Resposta analítica indisponível")}</p>;
  return (
    <section aria-label={t("Resposta analítica")} className="min-w-0 space-y-3">
      <p className="text-sm text-text-muted">
        {t("Alcance observado entre páginas não equivale a clique ou conversão.")}
      </p>
      {presentation.blocks.map((block, index) => (
        <div key={index} className="min-w-0 rounded-sm border border-border p-3">
          {block.kind === "metric" ? (
            <>
              <dl>
                <dt className="text-sm text-text-muted">{block.label}</dt>
                <dd className="journey-metric-value font-semibold break-words tabular-nums">
                  {block.value}
                </dd>
              </dl>
              <Details items={block.details} />
            </>
          ) : block.kind === "evidence" ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!onEvidence}
                onClick={() => onEvidence?.(block.reference)}
              >
                {block.label}
              </Button>
              <Details items={block.details} />
            </>
          ) : (
            <>
              <h3 className="text-sm font-semibold">{block.label}</h3>
              <p className="text-sm break-words whitespace-pre-wrap">{block.text}</p>
            </>
          )}
        </div>
      ))}
    </section>
  );
}
