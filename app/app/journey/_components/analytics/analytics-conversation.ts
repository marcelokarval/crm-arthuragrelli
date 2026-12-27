import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  analyticsChannelHistoryValueSchema,
  type AnalyticsChannelErrorCode,
} from "@/lib/agent-engine/agent/analytics-channel-contract";
import { ANALYTICS_TURN_LIMITS } from "@/lib/agent-engine/agent/analytics-contract";
import type {
  AnalyticsConversationClient,
  AnalyticsConversationContext,
  AnalyticsConversationHistory,
} from "./analytics-conversation-client";
import { conversationLabels, analyticsSnapshotIdentity } from "./analytics-context-metadata";
import type { SavedViewM3Selection } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
import type { SavedViewM3CorrelatedArtifactEnvelope } from "@/lib/agrelli/journey/saved-views/m3-correlated-artifact-contract";
import type { z } from "zod";
import type { savedViewM3ChangedArtifactSchema } from "@/lib/agrelli/journey/saved-views/m3-artifact-contract";

type Status =
  | "loading"
  | "ready"
  | "busy"
  | "unavailable"
  | "uncertain"
  | "conflict"
  | "forbidden"
  | "run_expired";
type State = {
  key: string;
  status: Status;
  history: AnalyticsConversationHistory | null;
  error: AnalyticsChannelErrorCode | null;
  pending: { id: string; question: string; selection: SavedViewM3Selection | null } | null;
  m3: SavedViewM3CorrelatedArtifactEnvelope | null;
};
export type ConversationOptions = {
  context: AnalyticsConversationContext;
  client: AnalyticsConversationClient;
  selectedView?: { selection: SavedViewM3Selection; name: string } | null;
  onBlocked?: (code: "forbidden" | "run_expired") => void;
  onM3Changed?: (artifact: z.infer<typeof savedViewM3ChangedArtifactSchema>) => void;
};
/** Cada montagem pertence a um contexto; a geração também fecha respostas de adapters antigos. */
export function useAnalyticsConversation({ context, client, selectedView, onBlocked, onM3Changed }: ConversationOptions) {
  const key = JSON.stringify(context);
  const [state, setState] = useState<State>({
    key,
    status: "loading",
    history: null,
    error: null,
    pending: null,
    m3: null,
  });
  const epoch = useRef(0),
    active = useRef<AbortController | null>(null),
    lock = useRef(false);
  const callbacks = useRef({ onBlocked, onM3Changed });
  useLayoutEffect(() => {
    callbacks.current = { onBlocked, onM3Changed };
  }, [onBlocked, onM3Changed]);
  const scope = useMemo(() => JSON.parse(key) as AnalyticsConversationContext, [key]);
  const valid = (generation: number) => generation === epoch.current;
  const fail = useCallback(
    (inputCode: AnalyticsChannelErrorCode, generation: number, issuance = false) => {
      if (!valid(generation)) return;
      const code = inputCode === "not_found" ? "run_expired" : inputCode;
      const blocked = code === "forbidden" || code === "run_expired";
      setState((s) => ({
        ...s,
        status: blocked
          ? code
          : code === "conversation_conflict"
            ? "conflict"
            : issuance && code === "unavailable"
              ? "uncertain"
              : s.history
                ? "ready"
                : "unavailable",
        error: code,
        ...(blocked ? { history: null, pending: null, m3: null } : {}),
      }));
      if (blocked) callbacks.current.onBlocked?.(code);
    },
    [],
  );
  const reload = useCallback(async () => {
    const generation = ++epoch.current;
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    lock.current = true;
    setState((s) => ({ key, status: "loading", history: null, error: null, pending: null,
      m3: s.key === key ? s.m3 : null }));
    try {
      const response = await client.history(scope, controller.signal);
      if (!valid(generation)) return false;
      if (!response.ok) {
        fail(response.code, generation);
        return false;
      }
      analyticsChannelHistoryValueSchema.parse(response.value);
      for (const turn of response.value.turns) {
        for (const result of turn.answer.cited_results) {
          if (
            result.run.organization_id !== scope.run.organization_id ||
            (result.run.run_id === scope.run.run_id &&
              analyticsSnapshotIdentity(result.run) !== analyticsSnapshotIdentity(scope.run))
          )
            throw new Error("unavailable");
        }
      }
      if (
        response.value.context_run_id !== scope.run.run_id ||
        response.value.run_id !== scope.run.run_id
      )
        throw new Error("unavailable");
      for (const metadata of response.value.context_metadata.runs) {
        const known = [scope, ...(scope.knownRuns ?? [])].find(
          (item) => item.run.run_id === metadata.run_id,
        );
        if (
          known &&
          (known.configurationVersion !== metadata.configuration_version ||
            known.run.query.funnel_version_id !== metadata.funnel_version_id)
        )
          throw new Error("unavailable");
      }
      conversationLabels(
        response.value.context_metadata,
        response.value.turns.flatMap((turn) => turn.answer.cited_results),
      );
      setState((s) => ({ key, status: "ready", history: response.value, error: null, pending: null,
        m3: s.key === key && s.m3 && response.value.turns.some((turn) => turn.answer.turn_id === s.m3?.turn_id)
          ? s.m3 : null }));
      return true;
    } catch {
      fail("unavailable", generation);
      return false;
    } finally {
      if (valid(generation)) lock.current = false;
    }
  }, [client, fail, key, scope]);
  useEffect(() => {
    let disposed = false;
    void Promise.resolve().then(() => {
      if (!disposed) void reload();
    });
    return () => {
      disposed = true;
      // Geração mutável, não ref de DOM: invalidar o valor corrente no cleanup.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      epoch.current++;
      active.current?.abort();
      lock.current = false;
    };
  }, [reload]);
  async function send(question: string, retry = false) {
    if (lock.current || state.key !== key || state.status !== "ready") return;
    const prompt = retry ? state.pending?.question : question.trim();
    if (!prompt || prompt.length > ANALYTICS_TURN_LIMITS.question || (!retry && state.pending))
      return;
    lock.current = true;
    const generation = epoch.current,
      controller = new AbortController();
    active.current = controller;
    let pending = retry ? state.pending : null;
    let issuing = !pending;
    setState((s) => ({ ...s, status: "busy", error: null, m3: retry ? s.m3 : null }));
    try {
      if (!pending) {
        const issued = await client.issue(scope, controller.signal);
        if (!valid(generation)) return;
        if (!issued.ok) {
          fail(issued.code, generation, true);
          return;
        }
        if (issued.value.context_run_id !== scope.run.run_id) throw new Error("unavailable");
        pending = { id: issued.value.turn_id, question: prompt, selection: selectedView?.selection ?? null };
        setState((s) => ({ ...s, pending }));
      }
      issuing = false;
      const response = await client.ask(scope, pending.id, pending.question, controller.signal, pending.selection);
      if (!valid(generation)) return;
      if (!response.ok) {
        fail(response.code, generation);
        return;
      }
      setState((s) => ({ ...s, m3: response.value.m3 }));
      for (const item of response.value.m3?.artifacts ?? [])
        if (item.artifact.kind === "changed") callbacks.current.onM3Changed?.(item.artifact);
      // Store é a autoridade do histórico; readback também reautoriza dependências.
      return await reload();
    } catch {
      fail("unavailable", generation, issuing);
    } finally {
      if (valid(generation)) lock.current = false;
    }
  }
  return {
    ...state,
    history: state.key === key ? state.history : null,
    status: state.key === key ? state.status : ("loading" as Status),
    send,
    reload,
    retry: () => send("", true),
  };
}
