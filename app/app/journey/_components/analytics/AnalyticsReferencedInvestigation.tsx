"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  analyticsEvidencePageSchema,
  type AnalyticsEvidenceItem,
  type AnalyticsEvidenceRequest,
  type AnalyticsResult,
  type AnalyticsRun,
} from "@/lib/agrelli/journey/analytics/contract";
import { sameAnalyticsSelection } from "@/lib/agrelli/journey/analytics/presentation";
import type {
  AnalyticsEpisodeFactsRequest,
  AnalyticsEpisodeFactsResponse,
} from "@/lib/agrelli/journey/analytics/investigator-contract";
import type { AnalyticsEvidencePage } from "@/lib/agrelli/journey/analytics/contract";
import { AnalyticsInvestigator, type EvidenceState } from "./AnalyticsInvestigator";
import type { AnalyticsReadResponse, Translate } from "./types";
import type { ConversationEvidence } from "./AnalyticsConversation";
import { presentAnalyticsAnswer } from "./analytics-answer-presentation";
import { conversationLabels, sameReferencedRun } from "./analytics-context-metadata";

export type ReferencedInvestigationActions = {
  readRun: (id: string, signal: AbortSignal) => Promise<AnalyticsReadResponse<AnalyticsResult>>;
  evidence: (
    request: AnalyticsEvidenceRequest,
    run: AnalyticsRun,
    signal: AbortSignal,
  ) => Promise<AnalyticsReadResponse<AnalyticsEvidencePage>>;
  facts: (
    request: AnalyticsEpisodeFactsRequest,
    run: AnalyticsRun,
    signal: AbortSignal,
  ) => Promise<AnalyticsReadResponse<AnalyticsEpisodeFactsResponse>>;
};
type Props = {
  value: ConversationEvidence;
  actions: ReferencedInvestigationActions;
  locale: string;
  t: Translate;
  onBlocked: (code: "forbidden" | "run_expired") => void;
  onReturn: () => Promise<void>;
};
export function AnalyticsReferencedInvestigation(props: Props) {
  const [adapter, setAdapter] = useState({ actions: props.actions, generation: 0 });
  if (adapter.actions !== props.actions)
    setAdapter({ actions: props.actions, generation: adapter.generation + 1 });
  return (
    <ReferencedInvestigation
      key={`${JSON.stringify(props.value)}:${adapter.generation}`}
      {...props}
    />
  );
}
function ReferencedInvestigation({ value, actions, locale, t, onBlocked, onReturn }: Props) {
  const [run, setRun] = useState<AnalyticsResult | null>(null);
  const [evidence, setEvidence] = useState<EvidenceState>({ status: "loading" });
  const [selected, setSelected] = useState<AnalyticsEvidenceItem | null>(null);
  const [blocked, setBlocked] = useState(false),
    [returning, setReturning] = useState(false);
  const [returnError, setReturnError] = useState(false);
  const epoch = useRef(0),
    controllers = useRef(new Set<AbortController>());
  const expected = value.answer.cited_results.find((r) => r.run.run_id === value.reference.run_id);
  const labels = expected
    ? conversationLabels(
        {
          runs: value.metadata.runs.filter((m) =>
            value.answer.cited_results.some((r) => r.run.run_id === m.run_id),
          ),
        },
        value.answer.cited_results,
      )
    : {};
  const presentation = presentAnalyticsAnswer(value.answer, {}, locale, t, labels);
  const provenance = presentation.available
    ? presentation.blocks.find(
        (block) =>
          block.kind === "evidence" &&
          block.reference.run_id === value.reference.run_id &&
          sameAnalyticsSelection(block.reference.selection, value.reference.selection),
      )
    : undefined;
  // O metadata de history pode incluir outros turnos. A projeção abaixo limita somente o mapa requerido.
  const callbacks = useRef({ onBlocked });
  useLayoutEffect(() => {
    callbacks.current = { onBlocked };
  }, [onBlocked]);
  function block(code: "forbidden" | "run_expired") {
    epoch.current++;
    for (const c of controllers.current) c.abort();
    setRun(null);
    setSelected(null);
    setBlocked(true);
    setEvidence({ status: "error", code });
    callbacks.current.onBlocked(code);
  }
  async function load(cursor: string | null = null) {
    const generation = ++epoch.current;
    for (const c of controllers.current) c.abort();
    const controller = new AbortController();
    controllers.current.add(controller);
    setRun(null);
    setSelected(null);
    setEvidence({ status: "loading" });
    try {
      if (!expected || !provenance) throw new Error("unavailable");
      const fresh = await actions.readRun(expected.run.run_id, controller.signal);
      if (generation !== epoch.current) return;
      if (!fresh.ok) {
        if (fresh.code === "not_found") {
          block("run_expired");
          return;
        }
        if (fresh.code === "forbidden" || fresh.code === "run_expired") block(fresh.code);
        else setEvidence({ status: "error", code: fresh.code });
        return;
      }
      if (!sameReferencedRun(expected, fresh.value)) throw new Error("unavailable");
      const response = await actions.evidence(
        { run_id: fresh.value.run.run_id, selection: value.reference.selection, limit: 25, cursor },
        fresh.value.run,
        controller.signal,
      );
      if (generation !== epoch.current) return;
      if (!response.ok) {
        if (response.code === "not_found") {
          block("run_expired");
          return;
        }
        if (response.code === "forbidden" || response.code === "run_expired") block(response.code);
        else setEvidence({ status: "error", code: response.code });
        return;
      }
      const page = analyticsEvidencePageSchema.parse(response.value);
      if (
        page.run_id !== fresh.value.run.run_id ||
        !sameAnalyticsSelection(page.selection, value.reference.selection)
      )
        throw new Error("unavailable");
      setRun(fresh.value);
      setEvidence({ status: "ready", page });
    } catch {
      if (generation === epoch.current) setEvidence({ status: "error", code: "unavailable" });
    } finally {
      controllers.current.delete(controller);
    }
  }
  useEffect(() => {
    let disposed = false;
    const pending = controllers.current;
    void Promise.resolve().then(() => {
      if (!disposed) void load();
    });
    return () => {
      disposed = true;
      // Geração mutável, não ref de DOM: invalidar o valor corrente no cleanup.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      epoch.current++;
      for (const c of pending) c.abort();
    };
    // Valor e adapters são imutáveis durante esta montagem keyed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // montagem keyed por valor e adaptadores
  async function back() {
    if (returning) return;
    epoch.current++;
    for (const c of controllers.current) c.abort();
    setRun(null);
    setSelected(null);
    setReturning(true);
    setReturnError(false);
    try {
      await onReturn();
    } catch {
      setReturnError(true);
    } finally {
      setReturning(false);
    }
  }
  return (
    <section className="min-w-0 space-y-3" aria-label={t("Evidência da resposta")}>
      <p className="text-sm text-text-muted">
        {t("A evidência abaixo pertence à análise citada. A conversa mantém o recorte original.")}
      </p>
      <Button
        type="button"
        variant="secondary"
        disabled={returning}
        onClick={() => {
          void back();
        }}
      >
        {t("Voltar à análise original")}
      </Button>
      {returnError && <p role="alert">{t("Não foi possível revalidar a análise original.")}</p>}
      {run && !blocked ? (
        <>
          <details className="text-xs break-words text-text-muted">
            <summary>{t("Proveniência da evidência")}</summary>
            {provenance?.kind === "evidence" && (
              <dl className="space-y-1">
                {provenance.details.map((item, index) => (
                  <div key={index}>
                    <dt className="inline">{item.label}: </dt>
                    <dd className="inline">{item.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </details>
          <AnalyticsInvestigator
            state={evidence}
            labels={labels[run.run.run_id] ?? {}}
            t={t}
            locale={locale}
            run={run.run}
            selected={selected}
            choose={setSelected}
            back={() => {
              void back();
            }}
            retry={() => {
              void load();
            }}
            next={
              evidence.status === "ready" && evidence.page.next_cursor
                ? () => {
                    void load(evidence.page.next_cursor);
                  }
                : undefined
            }
            onBlocked={block}
            loadEpisodeFacts={async (request) => {
              const generation = epoch.current,
                controller = new AbortController();
              controllers.current.add(controller);
              try {
                const response = await actions.facts(request, run.run, controller.signal);
                if (generation !== epoch.current)
                  throw new DOMException("Operation aborted", "AbortError");
                if (!response.ok && response.code === "not_found") block("run_expired");
                else if (
                  !response.ok &&
                  (response.code === "forbidden" || response.code === "run_expired")
                )
                  block(response.code);
                return response;
              } finally {
                controllers.current.delete(controller);
              }
            }}
          />
        </>
      ) : (
        <p role="status">
          {t(
            blocked
              ? "A evidência não está mais disponível."
              : evidence.status === "error"
                ? "Não foi possível carregar a evidência."
                : "Revalidando a análise citada.",
          )}
        </p>
      )}
      {!run && !blocked && evidence.status === "error" && (
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            void load();
          }}
        >
          {t("Tentar carregar evidência novamente")}
        </Button>
      )}
    </section>
  );
}
