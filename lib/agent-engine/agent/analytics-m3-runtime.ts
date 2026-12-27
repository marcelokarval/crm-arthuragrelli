import { z } from "zod";
import { getRequestPool } from "../db/request-pool";
import { dispatchAnalytics } from "@/lib/agrelli/journey/analytics/transport";
import { analyticsResultSchema, type AnalyticsResult } from "@/lib/agrelli/journey/analytics/contract";
import type { JourneyStorageDependencies } from "@/lib/agrelli/journey/analytics/run-store";
import { awaitAnalyticsOperation } from "@/lib/agrelli/journey/analytics/operation-wait";
import { createRequestSavedViewAuthority } from "@/lib/agrelli/journey/saved-views/authority";
import { createRequestSavedViewM3Store } from "@/lib/agrelli/journey/saved-views/m3-store";
import { createSavedViewStore } from "@/lib/agrelli/journey/saved-views/store";
import { savedViewQueryDigest } from "@/lib/agrelli/journey/saved-views/validation";
import { savedViewSchema, type SavedView } from "@/lib/agrelli/journey/saved-views/contract";
import { SAVED_VIEW_M3_VERSION, savedViewM3SelectionSchema, type SavedViewM3Selection } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
import { savedViewM3CorrelatedArtifactEnvelopeSchema, type SavedViewM3CorrelatedArtifact } from "@/lib/agrelli/journey/saved-views/m3-correlated-artifact-contract";
import type { SavedViewM3AttemptHandle } from "@/lib/agrelli/journey/saved-views/m3-store-contract";
import type { DurableAnalyticsConversationStore } from "./analytics-conversation-store";
import type { AnalyticsM3Runtime, AnalyticsToolName } from "./analytics-turn";

type Scope = { context_run_id: string; turn_id: string; selection: SavedViewM3Selection };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Request-only composition root. The browser supplies only object/revision;
 * the existing T09 issuance, current session and owned view supply authority. */
export async function createRequestAnalyticsM3Runtime(
  requestId: string,
  signal: AbortSignal,
  rawScope: Scope,
  conversation: DurableAnalyticsConversationStore,
  storage: JourneyStorageDependencies,
  minimize: (value: unknown) => void,
): Promise<AnalyticsM3Runtime> {
  const context = z.uuid().toLowerCase().parse(rawScope.context_run_id);
  const turn = z.uuid().toLowerCase().parse(rawScope.turn_id);
  const selection = savedViewM3SelectionSchema.parse(rawScope.selection);
  const issuer = {
    readCurrent: async (identity: { organization_id: string; actor_id: string }) => ({
      ...identity,
      ...(await conversation.readIssuedTurn(context, turn)),
    }),
    readIssued: async (identity: { organization_id: string; actor_id: string }, requestedContext: string, requestedTurn: string) => {
      if (requestedContext !== context || requestedTurn !== turn) throw new Error("forbidden");
      return { ...identity, ...(await conversation.readIssuedTurn(context, turn)) };
    },
  };
  const authority = createRequestSavedViewAuthority({ requestId, signal, issuer, wait: awaitAnalyticsOperation });
  const invocation = await authority.issueInvocation();
  const connect = () => getRequestPool().connect();
  const humanStore = createSavedViewStore({ freshHuman: authority.freshHuman, connect, signal });
  const readContext = async (): Promise<AnalyticsResult> => {
    const response = await dispatchAnalytics({ operation: "read_run", run_id: context }, storage);
    if (!response.ok) throw new Error(response.code);
    const result = analyticsResultSchema.parse(response.value);
    if (result.run.run_id !== context || result.run.organization_id !== invocation.organization_id)
      throw new Error("unavailable");
    return result;
  };
  const sourceRun = await readContext();
  const sourceView = savedViewSchema.parse(await humanStore.readView(selection.object_id));
  if (sourceView.revision !== selection.base_revision ||
      sourceView.organization_id !== invocation.organization_id ||
      sourceView.owner_user_id !== invocation.actor_id ||
      savedViewQueryDigest(sourceView.definition.query) !== savedViewQueryDigest(sourceRun.run.query))
    throw new Error("version_conflict");
  minimize(sourceView.definition);
  let expectedView: SavedView = sourceView;
  let attempt: SavedViewM3AttemptHandle | undefined;
  let changed = false;
  const artifacts: SavedViewM3CorrelatedArtifact[] = [];
  const artifactTools = new Map<number, AnalyticsToolName>();
  const store = createRequestSavedViewM3Store({
    authority, connect, signal,
    proposal: {
      now: () => new Date().toISOString(),
      analytics: { ...storage, dispatch: dispatchAnalytics },
      readConfiguration: async (_invocation, funnelId) => {
        const response = await dispatchAnalytics({ operation: "read_configuration", funnel_version_id: funnelId }, storage);
        if (!response.ok) throw new Error(response.code);
        return response.value;
      },
    },
  });
  async function revalidate() {
    await authority.revalidate(invocation);
    const run = await readContext();
    if (run.run.result_digest !== sourceRun.run.result_digest ||
        savedViewQueryDigest(run.run.query) !== savedViewQueryDigest(sourceRun.run.query))
      throw new Error("unavailable");
    const current = savedViewSchema.parse(await humanStore.readView(selection.object_id));
    if (current.revision !== expectedView.revision || !same(current.definition, expectedView.definition))
      throw new Error("version_conflict");
    minimize(current.definition);
  }
  return {
    modelContext: { selection, definition: sourceView.definition },
    async begin(protectedQuestion) {
      await revalidate();
      const claim = await store.claimAttempt(invocation, {
        contract_version: SAVED_VIEW_M3_VERSION, protected_question: protectedQuestion, selection,
      });
      if (!claim.handle) throw new Error("conversation_conflict");
      attempt = claim.handle;
    },
    revalidate,
    async executeTool(slot: number, name: AnalyticsToolName, input: unknown, analytics: () => Promise<unknown>) {
      if (!attempt) throw new Error("unavailable");
      await revalidate();
      minimize(input);
      if ((name === "saved_view_proposal" || name === "saved_view_change") &&
          typeof input === "object" && input !== null && "operation" in input && input.operation === "revert" &&
          "restore_revision" in input && typeof input.restore_revision === "number") {
        const old = await store.readVersion(selection.object_id, input.restore_revision);
        minimize(old.definition);
      }
      if (name === "saved_view_change" && changed) throw new Error("operation_conflict");
      const issued = await store.issueCall(attempt, slot, { contract_version: SAVED_VIEW_M3_VERSION, tool: name, input });
      const binding = issued.receipt.binding;
      if (issued.receipt.outcome !== "fresh" || binding.context_run_id !== context ||
          binding.turn_id !== turn || binding.tool_slot !== slot ||
          binding.organization_id !== invocation.organization_id || binding.owner_user_id !== invocation.actor_id)
        throw new Error("conversation_conflict");
      if (name === "analytics_execute" || name === "analytics_read_run" || name === "analytics_evidence")
        return analytics();
      if (!("handle" in issued) || !issued.handle) throw new Error("unavailable");
      const artifact = name === "saved_view_proposal"
        ? await store.propose(issued.handle)
        : await store.change(issued.handle);
      minimize(artifact);
      if (artifact.kind === "changed") {
        expectedView = savedViewSchema.parse({
          ...expectedView,
          revision: artifact.diff.after.revision,
          definition: artifact.diff.after.definition,
        });
        changed = true;
      }
      artifacts.push({ context_run_id: context, turn_id: turn, server_call_id: binding.server_call_id,
        tool_slot: slot, selection, artifact });
      artifactTools.set(slot, name);
      await revalidate();
      return artifact;
    },
    async envelope() {
      const recovery = await store.recoverAttempt({ context_run_id: context, turn_id: turn });
      if (recovery.state !== "recovery_only" ||
          recovery.binding.organization_id !== invocation.organization_id ||
          recovery.binding.owner_user_id !== invocation.actor_id ||
          !same(recovery.m3_binding.selection, selection))
        throw new Error("unavailable");
      for (const item of artifacts) {
        const call = recovery.calls[item.tool_slot];
        if (!call || call.binding.server_call_id !== item.server_call_id ||
            call.binding.context_run_id !== context || call.binding.turn_id !== turn ||
            call.tool !== artifactTools.get(item.tool_slot))
          throw new Error("unavailable");
      }
      return savedViewM3CorrelatedArtifactEnvelopeSchema.parse({
        contract_version: SAVED_VIEW_M3_VERSION, context_run_id: context, turn_id: turn,
        selection, artifacts,
      });
    },
  };
}
