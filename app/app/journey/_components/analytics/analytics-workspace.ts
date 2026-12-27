import {
  savedViewDefinitionSchema,
  savedViewSchema,
  type SavedView,
  type SavedViewDefinition,
} from "@/lib/agrelli/journey/saved-views/contract";
import type { SavedViewM3Selection } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
import type { AnalyticsConversationClient } from "./analytics-conversation-client";
import {
  STANDARD_QUESTIONS_VERSION,
  type StandardQuestionId,
} from "@/lib/agrelli/journey/analytics/standard-questions-contract";
import type {
  StandardQuestionsCatalog,
  StandardQuestionPreviewResponse,
} from "@/lib/agrelli/journey/analytics/standard-questions-transport-contract";
import {
  analyticsPageKey,
  analyticsQuerySchema,
  analyticsTimestampSchema,
  type AnalyticsQuery,
  type AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";
import type { JourneyConfiguration } from "@/lib/agrelli/journey/analytics/configuration-contract";
import type { ConfigurationCatalogResponse } from "@/lib/agrelli/journey/analytics/configuration-catalog-contract";
import { parseUtcMicroseconds } from "@/lib/agrelli/journey/analytics/time";
import { useCallback, useEffect, useMemo, useRef, useState, type SetStateAction } from "react";
import { isAnalyticsAbort, type AnalyticsClient } from "./analytics-client";
import type { AnalyticsActions, AnalyticsReadResponse, AnalyticsSurfaceState } from "./types";
import type { AnalyticsErrorCode } from "@/lib/agrelli/journey/analytics/contract";

export type QueryDraft = {
  from: string;
  to: string;
  asOf: string;
  timezone: string;
  knowledgeMode: "" | AnalyticsQuery["knowledge_mode"];
};
export const emptyQueryDraft = (): QueryDraft => ({
  from: "",
  to: "",
  asOf: "",
  timezone: "",
  knowledgeMode: "",
});
/** Calendário explicitamente UTC; nenhuma inferência do fuso da máquina. */
export function utcCalendarValue(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?$/.test(value)) return null;
  const utc = value.length === 16 ? `${value}:00Z` : `${value}Z`;
  const parsed = analyticsTimestampSchema.safeParse(utc);
  return parsed.success ? parsed.data : null;
}
export function draftQuery(
  configuration: JourneyConfiguration,
  draft: QueryDraft,
  filters: AnalyticsQuery["filters"] = [],
): AnalyticsQuery | null {
  const from = utcCalendarValue(draft.from),
    to = utcCalendarValue(draft.to),
    asOf = utcCalendarValue(draft.asOf);
  if (
    !from ||
    !to ||
    !asOf ||
    !draft.timezone ||
    !draft.knowledgeMode ||
    parseUtcMicroseconds(from) < parseUtcMicroseconds(configuration.analytic_origin)
  )
    return null;
  const parsed = analyticsQuerySchema.safeParse({
    contract_version: "agrelli.journey.analytics.v1",
    connection_id: configuration.connection_id,
    funnel_version_id: configuration.funnel_version_id,
    cohort: { from, to, timezone: draft.timezone },
    as_of: asOf,
    knowledge_mode: draft.knowledgeMode,
    policy: configuration.policy,
    entry_pages: configuration.entry_pages,
    target_pages: configuration.target_pages,
    attribution: "entry_client_declared",
    relation: "eventual_reach",
    filters,
  });
  return parsed.success ? parsed.data : null;
}
export function configurationPageLabels(configuration: JourneyConfiguration) {
  return Object.fromEntries(configuration.labels.map(({ page, label }) => [page, label]));
}
export function catalogOptionLabel(item: ConfigurationCatalogResponse["items"][number]) {
  return `${item.entry_labels.join(" / ")} → ${item.target_labels.join(" / ")} · ${item.configuration_version}`;
}
/** Referências técnicas aparecem somente para opções com o mesmo rótulo humano. */
export function catalogOptionDisplay(
  item: ConfigurationCatalogResponse["items"][number],
  peers: readonly ConfigurationCatalogResponse["items"][number][],
  t: (text: string) => string,
): string {
  const label = catalogOptionLabel(item);
  const duplicates = peers.filter((peer) => catalogOptionLabel(peer) === label);
  if (!duplicates.some((peer) => peer.funnel_version_id !== item.funnel_version_id)) return label;
  const reference = (id: string, values: string[]) => {
    let size = 8;
    while (
      size < id.length &&
      values.some((value) => value !== id && value.slice(0, size) === id.slice(0, size))
    )
      size++;
    return size === id.length ? id : `${id.slice(0, size)}…`;
  };
  return `${label} · ${t("Conexão")}: ${reference(
    item.connection_id,
    duplicates.map((peer) => peer.connection_id),
  )} · ${t("Configuração")}: ${reference(
    item.funnel_version_id,
    duplicates.map((peer) => peer.funnel_version_id),
  )}`;
}
export function queryBelongsToConfiguration(
  query: AnalyticsQuery,
  configuration: JourneyConfiguration,
): boolean {
  const pages = (values: AnalyticsQuery["entry_pages"]) =>
    values
      .map((page) => analyticsPageKey(page).toLowerCase())
      .sort()
      .join("|");
  return (
    query.connection_id.toLowerCase() === configuration.connection_id.toLowerCase() &&
    query.funnel_version_id.toLowerCase() === configuration.funnel_version_id.toLowerCase() &&
    Object.entries(query.policy).every(
      ([key, value]) => configuration.policy[key as keyof typeof configuration.policy] === value,
    ) &&
    pages(query.entry_pages) === pages(configuration.entry_pages) &&
    pages(query.target_pages) === pages(configuration.target_pages)
  );
}

type ReadState<T> =
  | { status: "loading" | "idle" }
  | { status: "ready"; value: T }
  | { status: "error"; code: AnalyticsErrorCode };
/** Referência local de UX; ownership e grants continuam sendo responsabilidade do servidor. */
export type SelectedSavedView = {
  selection: SavedViewM3Selection;
  definition: SavedViewDefinition;
};
export function matchesSelectedSavedViewQuery(selection: SelectedSavedView, query: AnalyticsQuery) {
  const stable = (value: unknown) => JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item);
  return stable(selection.definition.query) === stable(query);
}
export function useAnalyticsWorkspace(
  organizationId: string,
  client: AnalyticsClient,
  conversationClient?: AnalyticsConversationClient,
  ownerId?: string,
) {
  const [catalog, setCatalog] = useState<ReadState<ConfigurationCatalogResponse>>({
    status: "loading",
  });
  const [configuration, setConfiguration] = useState<ReadState<JourneyConfiguration>>({
    status: "idle",
  });
  const [selected, setSelected] = useState<ConfigurationCatalogResponse["items"][number] | null>(
    null,
  );
  const [questions, setQuestions] = useState<ReadState<StandardQuestionsCatalog>>({
    status: "loading",
  });
  const [comparison, setComparison] = useState<StandardQuestionPreviewResponse | null>(null);
  const questionsController = useRef<AbortController | null>(null);
  const questionsVersion = useRef(0);
  const invalidateQuestions = useCallback(() => {
    questionsVersion.current++;
    questionsController.current?.abort();
    questionsController.current = null;
  }, []);
  const [draft, setDraftState] = useState<QueryDraft>(emptyQueryDraft);
  const [loadedDefinition, setLoadedDefinition] = useState<SavedViewDefinition | null>(null);
  const [selectedSavedView, setSelectedSavedView] = useState<SelectedSavedView | null>(null);
  const [surface, setSurface] = useState<AnalyticsSurfaceState | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<AnalyticsQuery["filters"]>([]);
  const selectedRef = useRef<ConfigurationCatalogResponse["items"][number] | null>(null);
  const lastQuery = useRef<AnalyticsQuery | null>(null);
  const epoch = useRef(0),
    catalogVersion = useRef(0);
  const alive = useRef(true);
  const [contextVersion, setContextVersion] = useState(0);
  const catalogController = useRef<AbortController | null>(null);
  const invalidateCatalog = useCallback(() => {
    catalogVersion.current++;
    catalogController.current?.abort();
    catalogController.current = null;
  }, []);
  const controllers = useRef(new Map<AbortController, boolean>());
  const runEpoch = useRef(0);
  const invalidate = useCallback((preserveAppliedRun = false) => {
    epoch.current++;
    if (!preserveAppliedRun) runEpoch.current++;
    setContextVersion(epoch.current);
    setComparison(null);
    for (const [controller, appliedRun] of controllers.current) {
      if (preserveAppliedRun && appliedRun) continue;
      controller.abort();
      controllers.current.delete(controller);
    }
  }, []);
  function setDraft(update: SetStateAction<QueryDraft>) {
    const next = typeof update === "function" ? update(draft) : update;
    if (JSON.stringify(next) !== JSON.stringify(draft)) {
      // O rascunho não substitui o run exibido nem suas evidências em trânsito.
      invalidate(true);
      setSelectedSavedView(null);
    }
    setDraftState(next);
  }
  const read = useCallback(
    async <T>(operation: (signal: AbortSignal) => Promise<T>, appliedRun = false): Promise<T> => {
      const boundary = appliedRun ? runEpoch : epoch;
      const generation = boundary.current,
        controller = new AbortController();
      controllers.current.set(controller, appliedRun);
      try {
        const response = await operation(controller.signal);
        if (!alive.current || generation !== boundary.current || controller.signal.aborted)
          throw new DOMException("Operation aborted", "AbortError");
        return response;
      } catch (error) {
        if (!alive.current || generation !== boundary.current || controller.signal.aborted)
          throw new DOMException("Operation aborted", "AbortError");
        throw error;
      } finally {
        controllers.current.delete(controller);
      }
    },
    [],
  );
  const loadCatalog = useCallback(
    async (after: string | null = null) => {
      invalidateCatalog();
      const version = catalogVersion.current;
      const controller = new AbortController();
      catalogController.current = controller;
      setCatalog({ status: "loading" });
      try {
        const response = await client.listConfigurations({ limit: 25, after }, controller.signal);
        if (!alive.current || controller.signal.aborted || version !== catalogVersion.current)
          return;
        setCatalog(
          response.ok
            ? { status: "ready", value: response.value }
            : { status: "error", code: response.code },
        );
        if (!response.ok && response.code === "forbidden") {
          setSelectedSavedView(null);
          invalidate();
          setConfiguration({ status: "idle" });
          setSelected(null);
          setSurface({ status: "denied" });
        }
      } catch (error) {
        if (
          alive.current &&
          !controller.signal.aborted &&
          version === catalogVersion.current &&
          !isAnalyticsAbort(error)
        )
          setCatalog({ status: "error", code: "unavailable" });
      } finally {
        if (catalogController.current === controller) catalogController.current = null;
      }
    },
    [client, invalidate, invalidateCatalog],
  );
  const loadQuestions = useCallback(async () => {
    invalidateQuestions();
    const version = questionsVersion.current;
    const controller = new AbortController();
    questionsController.current = controller;
    setQuestions({ status: "loading" });
    try {
      const response = await client.standardQuestions(controller.signal);
      if (!alive.current || controller.signal.aborted || version !== questionsVersion.current)
        return;
      setQuestions(
        response.ok
          ? { status: "ready", value: response.value }
          : { status: "error", code: response.code },
      );
      if (!response.ok && response.code === "forbidden") {
        setSelectedSavedView(null);
        invalidate();
        setSurface({ status: "denied" });
      }
    } catch (error) {
      if (
        alive.current &&
        !controller.signal.aborted &&
        version === questionsVersion.current &&
        !isAnalyticsAbort(error)
      )
        setQuestions({ status: "error", code: "unavailable" });
    } finally {
      if (questionsController.current === controller) questionsController.current = null;
    }
  }, [client, invalidate, invalidateQuestions]);
  useEffect(() => {
    let current = true;
    void Promise.resolve().then(() => {
      if (current) void loadQuestions();
    });
    return () => {
      current = false;
      invalidateQuestions();
    };
  }, [invalidateQuestions, loadQuestions]);
  useEffect(() => {
    let current = true;
    alive.current = true;
    void Promise.resolve().then(() => {
      if (current) void loadCatalog();
    });
    return () => {
      current = false;
      alive.current = false;
      invalidate();
      invalidateCatalog();
    };
  }, [invalidate, invalidateCatalog, loadCatalog]);
  async function selectConfiguration(id: string) {
    const item =
      catalog.status === "ready"
        ? (catalog.value.items.find((option) => option.funnel_version_id === id) ??
          (selectedRef.current?.funnel_version_id === id ? selectedRef.current : null))
        : selectedRef.current?.funnel_version_id === id
          ? selectedRef.current
          : null;
    if (!item) return;
    invalidate();
    selectedRef.current = item;
    lastQuery.current = null;
    setSelected(item);
    setConfiguration({ status: "loading" });
    setSurface(null);
    setDraftState(emptyQueryDraft());
    setLoadedDefinition(null);
    setSelectedSavedView(null);
    setAppliedFilters([]);
    try {
      const response = await read((signal) =>
        client.readConfiguration(item, organizationId, signal),
      );
      setConfiguration(
        response.ok
          ? { status: "ready", value: response.value }
          : { status: "error", code: response.code },
      );
      if (!response.ok && response.code === "forbidden") setSurface({ status: "denied" });
    } catch (error) {
      if (alive.current && !isAnalyticsAbort(error))
        setConfiguration({ status: "error", code: "unavailable" });
    }
  }
  async function loadSavedDefinition(input: SavedViewDefinition, personal: SelectedSavedView | null) {
    if (surface?.status === "denied" || contextVersion !== epoch.current) return;
    invalidate();
    lastQuery.current = null;
    selectedRef.current = null;
    setSelected(null);
    setLoadedDefinition(null);
    setSelectedSavedView(null);
    setDraftState(emptyQueryDraft());
    setAppliedFilters([]);
    setSurface(null);
    setConfiguration({ status: "loading" });
    const parsed = savedViewDefinitionSchema.safeParse(input);
    if (!parsed.success) {
      setConfiguration({ status: "error", code: "invalid_query" });
      return;
    }
    try {
      const response = await read((signal) =>
        client.readConfigurationById(parsed.data.query.funnel_version_id, organizationId, signal),
      );
      if (!response.ok) {
        setConfiguration({ status: "error", code: response.code });
        if (response.code === "forbidden") setSurface({ status: "denied" });
        return;
      }
      const config = response.value;
      if (
        !queryBelongsToConfiguration(parsed.data.query, config) ||
        parseUtcMicroseconds(parsed.data.query.cohort.from) <
          parseUtcMicroseconds(config.analytic_origin)
      ) {
        setConfiguration({ status: "error", code: "invalid_query" });
        return;
      }
      const labels = configurationPageLabels(config);
      const item = {
        funnel_version_id: config.funnel_version_id,
        connection_id: config.connection_id,
        configuration_version: config.configuration_version,
        entry_labels: config.entry_pages.map((page) => labels[analyticsPageKey(page)]!),
        target_labels: config.target_pages.map((page) => labels[analyticsPageKey(page)]!),
      };
      selectedRef.current = item;
      setSelected(item);
      setConfiguration({ status: "ready", value: config });
      setLoadedDefinition(parsed.data);
      setSelectedSavedView(personal);
      setAppliedFilters(parsed.data.query.filters);
    } catch (error) {
      if (alive.current && !isAnalyticsAbort(error))
        setConfiguration({ status: "error", code: "unavailable" });
    }
  }
  async function openSavedDefinition(input: SavedViewDefinition) {
    await loadSavedDefinition(input, null);
  }
  async function openSavedView(input: SavedView) {
    // Zod copia a definição antes de IO; o DTO nunca estabelece autoridade.
    if (surface?.status === "denied" || contextVersion !== epoch.current) return;
    const parsed = savedViewSchema.safeParse(input);
    if (!parsed.success || !ownerId ||
      parsed.data.organization_id !== organizationId.toLowerCase() ||
      parsed.data.owner_user_id !== ownerId.toLowerCase()) {
      denyAccess();
      return;
    }
    const view = parsed.data;
    await loadSavedDefinition(view.definition, {
      selection: { object_id: view.id, base_revision: view.revision },
      definition: view.definition,
    });
  }
  function prepareNewQuery() {
    invalidate();
    lastQuery.current = null;
    setLoadedDefinition(null);
    setSelectedSavedView(null);
    setSurface(null);
    setDraftState(emptyQueryDraft());
    setAppliedFilters([]);
  }
  const denyAccess = useCallback(() => {
    invalidate();
    invalidateCatalog();
    invalidateQuestions();
    selectedRef.current = null;
    lastQuery.current = null;
    setSelected(null);
    setLoadedDefinition(null);
    setSelectedSavedView(null);
    setDraftState(emptyQueryDraft());
    setAppliedFilters([]);
    setConfiguration({ status: "idle" });
    setSurface({ status: "denied" });
  }, [invalidate, invalidateCatalog, invalidateQuestions]);
  const executeQuery = useCallback(
    async (query: AnalyticsQuery, questionId?: StandardQuestionId): Promise<void> => {
      const item = selectedRef.current;
      if (
        !item ||
        query.funnel_version_id.toLowerCase() !== item.funnel_version_id.toLowerCase() ||
        query.connection_id.toLowerCase() !== item.connection_id.toLowerCase()
      )
        throw new Error("invalid_query");
      invalidate();
      setSelectedSavedView((current) =>
        current && matchesSelectedSavedViewQuery(current, query) ? current : null,
      );
      lastQuery.current = query;
      setSurface({ status: "loading" });
      try {
        // Nova execução só recebe envelope após leitura de configuração e execução autorizadas.
        const config = await read((signal) =>
          client.readConfiguration(item, organizationId, signal),
        );
        if (!config.ok) {
          if (config.code === "forbidden") setSelectedSavedView(null);
          setSurface(
            config.code === "forbidden"
              ? { status: "denied" }
              : { status: "error", code: config.code },
          );
          return;
        }
        if (!queryBelongsToConfiguration(query, config.value)) {
          setSelectedSavedView(null);
          setSurface({ status: "error", code: "invalid_query" });
          return;
        }
        const response = questionId
          ? await read((signal) =>
              client.previewStandardQuestion(
                {
                  catalog_version: STANDARD_QUESTIONS_VERSION,
                  question_id: questionId,
                  question_version: 1,
                  query,
                },
                organizationId,
                signal,
              ),
            )
          : await read((signal) => client.execute(query, organizationId, signal));
        if (response.ok) {
          const preview = "result" in response.value ? response.value : null;
          const result = preview ? preview.result : (response.value as AnalyticsResult);
          setConfiguration({ status: "ready", value: config.value });
          setSurface({ status: "ready", result });
          setComparison(preview);
          setAppliedFilters(result.run.query.filters);
        } else {
          if (response.code === "forbidden") setSelectedSavedView(null);
          setSurface(
            response.code === "forbidden"
              ? { status: "denied" }
              : response.code === "run_expired"
                ? { status: "run_expired" }
                : { status: "error", code: response.code },
          );
        }
      } catch (error) {
        if (alive.current && !isAnalyticsAbort(error)) {
          setSurface({ status: "error", code: "unavailable" });
          throw new Error("unavailable");
        }
      }
    },
    [client, invalidate, organizationId, read],
  );
  const baseActions: AnalyticsActions = useMemo(() => {
    const run = surface?.status === "ready" ? surface.result.run : null;
    async function guarded<T>(
      operation: (signal: AbortSignal) => Promise<AnalyticsReadResponse<T>>,
    ) {
      const response = await read(operation, true);
      if (!response.ok && (response.code === "forbidden" || response.code === "run_expired")) {
        if (response.code === "forbidden") setSelectedSavedView(null);
        invalidate();
        setSurface({ status: response.code === "forbidden" ? "denied" : "run_expired" });
      }
      return response;
    }
    return {
      refresh: async () => {
        if (!lastQuery.current) throw new Error("invalid_query");
        await executeQuery(lastQuery.current);
      },
      ...(run
        ? ({
            loadEvidence: (request) => guarded((signal) => client.evidence(request, run, signal)),
            loadEpisodeFacts: (request) =>
              guarded((signal) => client.episodeFacts(request, run, signal)),
            referenced: {
              readRun: (id, signal) => client.readRun(id, organizationId, signal),
              evidence: (request, referencedRun, signal) =>
                client.evidence(request, referencedRun, signal),
              facts: (request, referencedRun, signal) =>
                client.episodeFacts(request, referencedRun, signal),
            },
            applyQuery: executeQuery,
            clearFilters: executeQuery,
          } satisfies AnalyticsActions)
        : {}),
    };
  }, [
    client,
    organizationId,
    executeQuery,
    invalidate,
    read,
    surface,
  ]);
  const actions: AnalyticsActions = useMemo(() => {
    const run = surface?.status === "ready" ? surface.result.run : null;
    if (!run || !conversationClient || configuration.status !== "ready") return baseActions;
    return { ...baseActions, conversation: {
      client: conversationClient,
      selectedView: selectedSavedView && matchesSelectedSavedViewQuery(selectedSavedView, run.query) ? {
        selection: selectedSavedView.selection,
        name: selectedSavedView.definition.name,
      } : null,
      onM3Changed: (artifact) => setSelectedSavedView((current) =>
        current && current.selection.object_id === artifact.receipt.object_id &&
        current.selection.base_revision === artifact.receipt.base_revision
          ? { selection: { object_id: artifact.receipt.object_id, base_revision: artifact.receipt.revision },
              definition: artifact.diff.after.definition }
          : current),
      context: { run, configurationVersion: configuration.value.configuration_version },
    } };
  }, [baseActions, surface, conversationClient, configuration, selectedSavedView]);
  const query =
    configuration.status === "ready"
      ? (loadedDefinition?.query ?? draftQuery(configuration.value, draft, appliedFilters))
      : null;
  async function reopenCatalog() {
    invalidate();
    selectedRef.current = null;
    lastQuery.current = null;
    setSelected(null);
    setConfiguration({ status: "idle" });
    setSurface(null);
    setDraftState(emptyQueryDraft());
    setLoadedDefinition(null);
    setSelectedSavedView(null);
    setAppliedFilters([]);
    await loadCatalog();
  }
  return {
    catalog,
    loadedDefinition,
    selectedSavedView,
    openSavedView,
    openSavedDefinition,
    prepareNewQuery,
    denyAccess,
    questions,
    loadQuestions,
    comparison: surface?.status === "ready" ? comparison : null,
    previewQuestion: async (id: StandardQuestionId) => {
      if (
        query &&
        questions.status === "ready" &&
        questions.value.some((item) => item.id === id && item.execution === "deterministic_preview")
      )
        await executeQuery(query, id);
    },
    configuration,
    selected,
    draft,
    setDraft,
    surface,
    actions,
    query,
    loadCatalog,
    selectConfiguration,
    retryConfiguration: async () => {
      if (selectedRef.current) await selectConfiguration(selectedRef.current.funnel_version_id);
    },
    reopenCatalog,
    execute: async () => {
      if (query) await executeQuery(query);
    },
  };
}
