"use client";
import { AnalyticsReferencedInvestigation } from "./AnalyticsReferencedInvestigation";
import type { ConversationEvidence } from "./AnalyticsConversation";
import { sameReferencedRun } from "./analytics-context-metadata";
import { KNOWLEDGE_LABELS } from "./labels";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  analyticsEvidencePageSchema,
  analyticsPageKey,
  type AnalyticsEvidenceItem,
  type AnalyticsEvidenceSelection,
  type AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";
import {
  analyticsPageLabel,
  sameAnalyticsSelection,
} from "@/lib/agrelli/journey/analytics/presentation";
import { AnalyticsCanvasLoader } from "./AnalyticsCanvasLoader";
import { AnalyticsCockpit } from "./AnalyticsCockpit";
import { AnalyticsContextPanel } from "./AnalyticsContextPanel";
import { AnalyticsFilters } from "./AnalyticsFilters";
import { AnalyticsInvestigator, type EvidenceState } from "./AnalyticsInvestigator";
import { AnalyticsError, AnalyticsStates } from "./AnalyticsStates";
import { AnalyticsWorkspaceOverview } from "./AnalyticsWorkspaceOverview";
import type { AnalyticsErrorCode } from "@/lib/agrelli/journey/analytics/contract";
import type { JourneyAnalyticsProps } from "./types";

/** O envelope delimita o gate; a capability de evidência só invalida sua seleção. */
export function JourneyAnalytics(props: JourneyAnalyticsProps) {
  const [retryBusy, setRetryBusy] = useState(false);
  const [retryError, setRetryError] = useState(false);
  if (props.state.status === "ready")
    return (
      <ReadyAnalytics
        key={`${props.state.result.run.organization_id}:${props.state.result.run.query.connection_id}:${props.state.result.run.run_id}:${props.state.result.run.result_digest}:${props.state.result.run.inputs.fact_set_id}:${props.state.result.run.inputs.digest}`}
        {...props}
        result={props.state.result}
        refreshing={props.state.refreshing ?? false}
      />
    );
  const retry = props.actions?.refresh
    ? async () => {
        if (retryBusy) return;
        setRetryBusy(true);
        setRetryError(false);
        try {
          await props.actions?.refresh?.();
        } catch {
          setRetryError(true);
        } finally {
          setRetryBusy(false);
        }
      }
    : undefined;
  return (
    <div>
      {props.state.status === "loading" ? (
        <p role="status" className="mb-4 text-sm text-text-muted">{props.t("Carregando análise")}</p>
      ) : <AnalyticsStates
        status={props.state.status}
        code={props.state.status === "error" ? props.state.code : undefined}
        t={props.t}
        retry={retry}
        busy={retryBusy}
      />}
      {retryError && <AnalyticsError code="unavailable" t={props.t} />}
      {props.state.status !== "denied" && (
        <AnalyticsWorkspaceOverview t={props.t} configured status={props.state.status} />
      )}
    </div>
  );
}

function ReadyAnalytics({
  result,
  refreshing,
  actions = {},
  pageLabels,
  t,
  locale,
  synthetic,
  campaignOptions,
}: JourneyAnalyticsProps & { result: AnalyticsResult; refreshing: boolean }) {
  const [selection, setSelection] = useState<AnalyticsEvidenceSelection | null>(null);
  const [evidence, setEvidence] = useState<EvidenceState>({ status: "idle" });
  const [selected, setSelected] = useState<AnalyticsEvidenceItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AnalyticsErrorCode | null>(null);
  const [blocked, setBlocked] = useState<"denied" | "run_expired" | null>(null);
  const [reference, setReference] = useState<ConversationEvidence | null>(null);
  const [conversationExpired, setConversationExpired] = useState(false);
  const [conversationGeneration, setConversationGeneration] = useState(0);
  const recoveryVersion = useRef(0);
  const recoveryController = useRef<AbortController | null>(null);
  useLayoutEffect(() => {
    recoveryVersion.current++;
    recoveryController.current?.abort();
    return () => {
      // Invalidar a geração corrente, não capturar uma geração antiga.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      recoveryVersion.current++;
      recoveryController.current?.abort();
    };
  }, [actions.referenced, actions.conversation?.client]);
  const blockConversation = useCallback((code: "forbidden" | "run_expired") => {
    recoveryVersion.current++;
    setReference(null);
    setSelection(null);
    setSelected(null);
    setEvidence({ status: "idle" });
    if (code === "run_expired") setConversationExpired(true);
    setBlocked(code === "forbidden" ? "denied" : "run_expired");
  }, []);
  const requestVersion = useRef(0);
  const alive = useRef(true);
  const actionLock = useRef(false);
  const canvasHeading = useRef<HTMLHeadingElement>(null);
  const investigator = useRef<HTMLDivElement>(null);
  const [evidenceAdapter, setEvidenceAdapter] = useState({
    loader: actions.loadEvidence,
    generation: 0,
  });
  // Re-render antes do commit oculta a seleção anterior. O gate blocked pertence
  // ao envelope e permanece até o integrador fornecer um novo envelope autorizado.
  if (evidenceAdapter.loader !== actions.loadEvidence) {
    setEvidenceAdapter({
      loader: actions.loadEvidence,
      generation: evidenceAdapter.generation + 1,
    });
    setSelection(null);
    setSelected(null);
    setEvidence({ status: "idle" });
  }
  useLayoutEffect(() => {
    requestVersion.current++;
  }, [evidenceAdapter.generation]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      // Invalidar a geração corrente, não capturar uma geração antiga.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      recoveryVersion.current++;
    };
  }, []);

  async function read(chosen: AnalyticsEvidenceSelection, cursor: string | null = null) {
    const version = ++requestVersion.current;
    setSelection(chosen);
    setSelected(null);
    if (!actions.loadEvidence) {
      setEvidence({ status: "error", code: "unavailable" });
      return;
    }
    const previous = cursor && evidence.status === "ready" ? evidence.page : undefined;
    setEvidence({ status: "loading", previous });
    try {
      const response = await actions.loadEvidence({
        run_id: result.run.run_id,
        selection: chosen,
        limit: 25,
        cursor,
      });
      if (!alive.current || version !== requestVersion.current) return;
      if (!response.ok) {
        setEvidence({ status: "error", code: response.code });
        if (response.code === "forbidden" || response.code === "run_expired")
          setBlocked(response.code === "forbidden" ? "denied" : "run_expired");
        return;
      }
      const parsed = analyticsEvidencePageSchema.safeParse(response.value);
      if (
        !parsed.success ||
        parsed.data.run_id !== result.run.run_id ||
        !sameAnalyticsSelection(parsed.data.selection, chosen)
      ) {
        setEvidence({ status: "error", code: "unavailable" });
        return;
      }
      setEvidence({ status: "ready", page: parsed.data });
    } catch {
      if (alive.current && version === requestVersion.current)
        setEvidence({ status: "error", code: "unavailable" });
    }
  }
  function back() {
    requestVersion.current++;
    setSelection(null);
    setSelected(null);
    setEvidence({ status: "idle" });
    canvasHeading.current?.focus();
  }
  async function act(action: (() => Promise<void>) | undefined, clear = false) {
    if (!action || actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    setError(null);
    if (clear) {
      requestVersion.current++;
      setSelection(null);
      setSelected(null);
      setEvidence({ status: "idle" });
    }
    try {
      await action();
    } catch {
      if (alive.current) setError("unavailable");
    } finally {
      actionLock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function returnOriginal(expired = false) {
    if (!actions.referenced) throw new Error("unavailable");
    const version = ++recoveryVersion.current;
    recoveryController.current?.abort();
    const controller = new AbortController();
    recoveryController.current = controller;
    const response = await actions.referenced.readRun(result.run.run_id, controller.signal);
    if (!alive.current || version !== recoveryVersion.current) return;
    if (!response.ok) {
      if (response.code === "not_found") blockConversation("run_expired");
      if (response.code === "forbidden" || response.code === "run_expired")
        blockConversation(response.code);
      throw new Error("unavailable");
    }
    if (!sameReferencedRun(result, response.value)) throw new Error("unavailable");
    if (!expired) {
      if (!actions.conversation) throw new Error("unavailable");
      const history = await actions.conversation.client.history(
        actions.conversation.context,
        controller.signal,
      );
      if (!alive.current || version !== recoveryVersion.current) return;
      if (!history.ok) {
        if (history.code === "not_found") blockConversation("run_expired");
        if (history.code === "forbidden" || history.code === "run_expired")
          blockConversation(history.code);
        throw new Error("unavailable");
      }
    }
    requestVersion.current++;
    setReference(null);
    setSelection(null);
    setSelected(null);
    setEvidence({ status: "idle" });
    setBlocked(null);
    if (!expired) setConversationGeneration((n) => n + 1);
  }
  if (blocked)
    return (
      <div>
        <AnalyticsStates
          status={blocked}
          t={t}
          retry={
            actions.refresh
              ? () => {
                  void act(actions.refresh);
                }
              : undefined
          }
          busy={busy}
        />
        {blocked === "run_expired" && conversationExpired && actions.referenced && (
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              void act(() => returnOriginal(true));
            }}
          >
            {t("Reabrir análise original")}
          </Button>
        )}
        {error && <AnalyticsError code={error} t={t} />}
      </div>
    );
  if (reference && !actions.referenced)
    return <AnalyticsStates status="error" code="unavailable" t={t} />;
  if (reference && actions.referenced)
    return (
      <AnalyticsReferencedInvestigation
        value={reference}
        actions={actions.referenced}
        t={t}
        locale={locale}
        onBlocked={blockConversation}
        onReturn={() => returnOriginal()}
      />
    );
  const partial = result.coverage.observations !== "sufficient";
  return (
    <div
      className="min-w-0 space-y-4"
      data-journey="page"
      data-run-id={result.run.run_id}
      aria-busy={refreshing || busy}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold">{t("Jornada de aquisição")}</h1>
        {synthetic && <Badge variant="info">{t("Dados sintéticos")}</Badge>}
        <Badge variant="neutral">{t("Identidade técnica")}</Badge>
      </div>
      <p className="text-sm text-text-muted">
        {t("Camada 1 · até a chegada à página alvo. Chegada à página não é envio do formulário.")}
      </p>
      <AnalyticsFilters
        query={result.run.query}
        t={t}
        organizationId={result.run.organization_id}
        campaignOptions={campaignOptions}
        apply={
          actions.applyQuery
            ? (query) => {
                void act(() => actions.applyQuery!(query), true);
              }
            : undefined
        }
        clear={
          actions.clearFilters
            ? () => {
                void act(() => actions.clearFilters!({ ...result.run.query, filters: [] }), true);
              }
            : undefined
        }
        refresh={
          actions.refresh
            ? () => {
                void act(actions.refresh);
              }
            : undefined
        }
        busy={busy || refreshing}
      />
      {error && <AnalyticsError code={error} t={t} />}
      {refreshing && (
        <p role="status" className="text-sm">
          {t("Atualizando análise; o resultado exibido mantém seu recorte original.")}
        </p>
      )}
      {partial && (
        <p role="status" className="journey-warning rounded-sm border border-border p-3 text-sm">
          {t(
            result.coverage.observations === "partial"
              ? "Observação parcial; agregação integral dos fatos disponíveis não prova navegação completa."
              : "Cobertura de observação desconhecida; não interpretar lacunas como zero.",
          )}
        </p>
      )}
      {result.totals.episodes_total === 0 && (
        <p role="status" className="text-sm">
          {t("Nenhum episódio neste recorte; qualidade de chegadas permanece disponível.")}
        </p>
      )}
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(280px,1fr)]">
        <section className="min-w-0" aria-label={t("Canvas")}>
          <h2 ref={canvasHeading} tabIndex={-1} className="mb-2 text-lg font-semibold">
            {t("Canvas")}
          </h2>
          <AnalyticsCanvasLoader
            result={result}
            labels={pageLabels}
            t={t}
            locale={locale}
            canInvestigate={Boolean(actions.loadEvidence)}
            selection={selection}
            select={(chosen) => {
              void read(chosen);
            }}
          />
          <p className="mt-2 text-xs text-text-muted">
            {t(
              "Arestas contínuas representam alcance eventual, incluindo zero; seleção inclui maturados e abertos. Arestas tracejadas explicam contribuições maturadas sem alcance observado, sem selecionar interseções. Não representam adjacência ou clique. Layout não altera fatos.",
            )}
          </p>
          <div
            className="mt-3 flex flex-wrap gap-2"
            role="group"
            aria-label={t("Selecionar evidência do canvas")}
          >
            {result.entry_segments.map((segment) => (
              <Button
                key={analyticsPageKey(segment.entry_page)}
                type="button"
                variant="secondary"
                className="h-auto min-h-11 max-w-full text-left break-all whitespace-normal"
                disabled={!actions.loadEvidence}
                aria-pressed={
                  selection?.kind === "entry_page" &&
                  analyticsPageKey(selection.page) === analyticsPageKey(segment.entry_page)
                }
                onClick={() => {
                  void read({ kind: "entry_page", page: segment.entry_page });
                }}
              >
                {t("Investigar página")}: {analyticsPageLabel(segment.entry_page, pageLabels)}
              </Button>
            ))}
            {result.relations.map((relation) => (
              <Button
                key={relation.relation_id}
                type="button"
                variant="secondary"
                className="h-auto min-h-11 max-w-full text-left break-all whitespace-normal"
                disabled={!actions.loadEvidence}
                aria-pressed={
                  selection?.kind === "relation" && selection.relation_id === relation.relation_id
                }
                onClick={() => {
                  void read({ kind: "relation", relation_id: relation.relation_id });
                }}
              >
                {t("Investigar alcance")}: {analyticsPageLabel(relation.source_page, pageLabels)} →{" "}
                {analyticsPageLabel(relation.target_page, pageLabels)} ({relation.matured_reached})
              </Button>
            ))}
          </div>
        </section>
        <AnalyticsContextPanel
          result={result}
          labels={pageLabels}
          selection={selection}
          t={t}
          locale={locale}
          conversation={conversationExpired ? undefined : actions.conversation}
          conversationGeneration={conversationGeneration}
          onEvidence={
            actions.referenced
              ? (value) => {
                  requestVersion.current++;
                  setSelection(null);
                  setSelected(null);
                  setEvidence({ status: "idle" });
                  setReference(value);
                }
              : undefined
          }
          onBlocked={blockConversation}
          investigate={
            actions.loadEvidence
              ? () => {
                  investigator.current?.focus();
                }
              : undefined
          }
        />
      </div>
      <div className="grid min-w-0 gap-4 2xl:grid-cols-2">
        <AnalyticsCockpit
          result={result}
          labels={pageLabels}
          locale={locale}
          t={t}
          canInvestigate={Boolean(actions.loadEvidence)}
          select={(chosen) => {
            void read(chosen);
          }}
        />
        <div ref={investigator} tabIndex={-1} className="min-w-0">
          <AnalyticsInvestigator
            state={evidence}
            labels={pageLabels}
            t={t}
            locale={locale}
            run={result.run}
            loadEpisodeFacts={actions.loadEpisodeFacts}
            onBlocked={blockConversation}
            back={back}
            selected={selected}
            choose={setSelected}
            retry={
              selection
                ? () => {
                    void read(selection);
                  }
                : undefined
            }
            next={
              selection && evidence.status === "ready" && evidence.page.next_cursor
                ? () => {
                    void read(selection, evidence.page.next_cursor);
                  }
                : undefined
            }
          />
        </div>
      </div>
      <footer className="space-y-1 text-xs break-all text-text-muted">
        <p>
          {t("Run")}: {result.run.run_id} · {t("Conhecimento em")}: {result.run.query.as_of} ·{" "}
          {t("Dados recebidos até")}: {result.run.data_through ?? t("Desconhecido")}
        </p>
        <p>
          {t("Política")}: {result.run.query.policy.version} · {t("Catálogo")}:{" "}
          {result.run.versions.catalog} · {t("Modo de conhecimento")}:{" "}
          {t(KNOWLEDGE_LABELS[result.run.query.knowledge_mode])}
        </p>
      </footer>
    </div>
  );
}
