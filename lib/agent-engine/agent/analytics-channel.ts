import { Buffer } from "node:buffer";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { analyticsDependencies } from "@/lib/agrelli/journey/analytics/auth-adapters";
import { dispatchAnalytics } from "@/lib/agrelli/journey/analytics/transport";
import { analyticsPageKey, type AnalyticsResult } from "@/lib/agrelli/journey/analytics/contract";
import { validateJourneyConfiguration } from "@/lib/agrelli/journey/analytics/configuration";
import { getRequestPool } from "../db/request-pool";
import {
  runModelCall,
  llmEdgeConfigFromEnv,
  type ModelMessage,
  type RunModelCallInput,
} from "../edge/llm/run-model-call";
import {
  createAnalyticsConversationStore,
  type DurableAnalyticsConversationStore,
} from "./analytics-conversation-store";
import {
  runAnalyticsTurn,
  loadAnalyticsConversation,
  type AnalyticsModel,
  type AnalyticsTurnDependencies,
} from "./analytics-turn";
import { ANALYTICS_TURN_LIMITS, validateAnalyticsContextMetadata } from "./analytics-contract";
import {
  analyticsChannelAskValueSchema,
  analyticsChannelHistoryValueSchema,
  analyticsChannelIssuanceSchema,
  analyticsChannelRequestSchema,
  ANALYTICS_CHANNEL_LIMITS,
} from "./analytics-channel-contract";
import { protectAnalyticsText, minimizeAnalyticsLabel } from "./analytics-text-policy";
import { checkRateLimit } from "@/lib/ai/dispatcher/rate-limit";
import { awaitAnalyticsOperation } from "@/lib/agrelli/journey/analytics/operation-wait";
import { createRequestAnalyticsM3Runtime } from "./analytics-m3-runtime";
import type { AnalyticsM3Runtime } from "./analytics-turn";
import type { SavedViewM3Selection } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";

export { awaitAnalyticsOperation };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const bounded = (v: unknown) => {
  if (Buffer.byteLength(JSON.stringify(v), "utf8") > ANALYTICS_TURN_LIMITS.contextBytes)
    throw new Error("limit_exceeded");
};
const record = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("invalid_model_output");
  return v as Record<string, unknown>;
};
const callShape = z.object({
  type: z.literal("tool-call"),
  toolCallId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
  toolName: z.enum(["analytics_execute", "analytics_read_run", "analytics_evidence", "saved_view_proposal", "saved_view_change"]),
  input: z.unknown(),
  providerExecuted: z.boolean().optional(),
});
const canonicalCall = (v: unknown) => {
  const call = callShape.parse(v);
  if (call.providerExecuted) throw new Error("invalid_model_output");
  return {
    type: call.type,
    toolCallId: call.toolCallId,
    toolName: call.toolName,
    input: call.input,
  };
};
type Round = { calls: ReturnType<typeof canonicalCall>[]; assistant: ModelMessage[] };

/** Request-only bridge. Provider messages are never authority or persisted history.
 * A must first validate and execute every call; only its matching results can
 * unlock replay. Unknown messages/ordering fail closed instead of guessing a
 * provider's protocol. Real-provider compatibility is a separate gate. */
export function createAnalyticsModelBridge(
  invoke: (input: RunModelCallInput) => Promise<Awaited<ReturnType<typeof runModelCall>>>,
  signal: AbortSignal,
): AnalyticsModel {
  const rounds: Round[] = [];
  const ids = new Set<string>();
  let previousInput: ModelMessage[] | undefined;
  let configuredToolKeys: string | undefined;
  return async (input) => {
    signal.throwIfAborted();
    const toolKeys = Object.keys(input.tools ?? {}).sort().join();
    if (
      input.purpose !== "journey_analytics" ||
      input.maxSteps !== 1 ||
      ![
        "analytics_evidence,analytics_execute,analytics_read_run",
        "analytics_evidence,analytics_execute,analytics_read_run,saved_view_change,saved_view_proposal",
      ].includes(toolKeys) ||
      (configuredToolKeys !== undefined && configuredToolKeys !== toolKeys) ||
      Object.values(input.tools ?? {}).some((t) => typeof t.execute === "function")
    )
      throw new Error("invalid_model_output");
    bounded(input.messages);
    // Core may refresh only the explicit metadata slot. Other prior content is immutable.
    if (previousInput)
      for (let i = 0; i < previousInput.length; i++) {
        if (i !== 1 && !same(input.messages[i], previousInput[i]))
          throw new Error("invalid_model_output");
      }
    const effective: ModelMessage[] = input.messages.slice(0, 2);
    if (effective.length !== 2 || effective.some((m) => m.role !== "user"))
      throw new Error("invalid_model_output");
    let offset = 2;
    for (const round of rounds) {
      const validatedResults: unknown[] = [];
      for (const call of round.calls) {
        if (!input.tools?.[call.toolName]) throw new Error("invalid_model_output");
        const assistant = input.messages[offset++],
          tool = input.messages[offset++];
        if (
          assistant?.role !== "assistant" ||
          !Array.isArray(assistant.content) ||
          assistant.content.length !== 1 ||
          !same(canonicalCall(assistant.content[0]), call) ||
          tool?.role !== "tool" ||
          tool.content.length !== 1
        )
          throw new Error("invalid_model_output");
        const result = record(tool.content[0]);
        if (
          result.type !== "tool-result" ||
          result.toolCallId !== call.toolCallId ||
          result.toolName !== call.toolName ||
          record(result.output).type !== "json"
        )
          throw new Error("invalid_model_output");
        validatedResults.push(tool.content[0]);
      }
      effective.push(...structuredClone(round.assistant));
      effective.push({ role: "tool", content: validatedResults } as ModelMessage);
    }
    if (offset !== input.messages.length) throw new Error("invalid_model_output");
    bounded({ system: input.system, messages: effective, tools: Object.keys(input.tools ?? {}) });
    signal.throwIfAborted();
    const response = await awaitAnalyticsOperation(signal, () =>
      invoke({
        ...input,
        messages: effective,
        abortSignal: signal,
        maxRetries: 0,
      }),
    );
    signal.throwIfAborted();
    const calls = response.result.toolCalls.map(canonicalCall);
    if (calls.length) {
      for (const call of calls) {
        if (!input.tools?.[call.toolName] || ids.has(call.toolCallId)) throw new Error("invalid_model_output");
        ids.add(call.toolCallId);
      }
      const messages = response.result.response.messages;
      bounded(messages);
      if (!messages.length) throw new Error("invalid_model_output");
      const observed: ReturnType<typeof canonicalCall>[] = [];
      const assistant: ModelMessage[] = [];
      for (const message of messages) {
        if (message.role !== "assistant" || !Array.isArray(message.content))
          throw new Error("invalid_model_output");
        const parts = message.content.map((part) => {
          const p = record(part);
          if (p.type === "tool-call") observed.push(canonicalCall(p));
          else if ((p.type !== "text" && p.type !== "reasoning") || typeof p.text !== "string")
            throw new Error("invalid_model_output");
          // Preserve only canonical protocol fields and opaque SDK providerOptions.
          const allowed =
            p.type === "tool-call"
              ? ["type", "toolCallId", "toolName", "input", "providerExecuted", "providerOptions"]
              : ["type", "text", "providerOptions"];
          if (Object.keys(p).some((k) => !allowed.includes(k)))
            throw new Error("invalid_model_output");
          return structuredClone(p);
        });
        if (Object.keys(message).some((k) => !["role", "content", "providerOptions"].includes(k)))
          throw new Error("invalid_model_output");
        assistant.push({ ...message, content: parts } as ModelMessage);
      }
      if (!same(observed, calls)) throw new Error("invalid_model_output");
      rounds.push({ calls, assistant });
    }
    previousInput = structuredClone(input.messages);
    configuredToolKeys = toolKeys;
    // No reasoning/provider messages/provenance payload crosses into persisted A state.
    return { result: { text: response.result.text, toolCalls: response.result.toolCalls } };
  };
}

/** Known-pattern check for DTO strings. UUID/digest/time are technical references,
 * not phone numbers; free strings still pass the same disclosure boundary. */
export function assertMinimizedAnalyticsData(value: unknown): void {
  if (typeof value === "string") {
    const uuid = "[a-f\\d]{8}-[a-f\\d]{4}-[a-f\\d]{4}-[a-f\\d]{4}-[a-f\\d]{12}";
    const page = `${uuid}/${uuid}/${uuid}`;
    if (new RegExp(`^eventual_reach:${page}:${page}$`, "i").test(value)) return;
    if (
      /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value) ||
      /^[a-f\d]{64}$/i.test(value) ||
      /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(value)
    )
      return;
    if (value && protectAnalyticsText(value) === null) throw new Error("content_rejected");
  } else if (Array.isArray(value)) value.forEach(assertMinimizedAnalyticsData);
  else if (value && typeof value === "object")
    Object.values(value).forEach(assertMinimizedAnalyticsData);
}

export interface AnalyticsChannelDependencies {
  principal: AnalyticsTurnDependencies["principal"];
  storage: AnalyticsTurnDependencies["storage"];
  store(): Promise<DurableAnalyticsConversationStore>;
  model(): AnalyticsModel;
  limit(bucket: string): Promise<boolean>;
  m3?(selection: SavedViewM3Selection, contextRunId: string, turnId: string, conversation: DurableAnalyticsConversationStore): Promise<AnalyticsM3Runtime>;
}
export function createAnalyticsChannel(signal: AbortSignal, deps: AnalyticsChannelDependencies) {
  const active = <T>(operation: () => Promise<T>) => awaitAnalyticsOperation(signal, operation);
  let origin: Awaited<ReturnType<AnalyticsTurnDependencies["principal"]>>;
  async function principal() {
    signal.throwIfAborted();
    const current = await active(() => deps.principal());
    if (!current || (origin && !same(current, origin))) return null;
    origin ??= current;
    return current;
  }
  const storage = {
    ...deps.storage,
    authorize: async () => {
      const identity = await principal(),
        authorized = await active(() => deps.storage.authorize());
      return identity && authorized?.organization_id === identity.organization_id
        ? authorized
        : null;
    },
  };
  const configurationVersions = new Map<string, string>();
  async function contextMetadata(results: readonly AnalyticsResult[]) {
    const runs = [];
    for (const result of results) {
      const response = await active(() =>
        dispatchAnalytics(
          {
            operation: "read_configuration",
            funnel_version_id: result.run.query.funnel_version_id,
          },
          storage,
        ),
      );
      if (!response.ok) throw new Error(response.code);
      const config = validateJourneyConfiguration(
        response.value,
        result.run.organization_id,
        result.run.query,
      );
      if (!same(config.versions, result.run.versions)) throw new Error("unavailable");
      const previous = configurationVersions.get(config.funnel_version_id);
      if (previous && previous !== config.configuration_version) throw new Error("unavailable");
      configurationVersions.set(config.funnel_version_id, config.configuration_version);
      const pages = [
        ...new Map(
          [...config.entry_pages, ...config.target_pages].map((p) => [analyticsPageKey(p), p]),
        ).values(),
      ];
      runs.push({
        run_id: result.run.run_id,
        funnel_version_id: config.funnel_version_id,
        configuration_version: config.configuration_version,
        pages: pages.map((page) => ({
          page,
          ...minimizeAnalyticsLabel(
            config.labels.find((l) => l.page === analyticsPageKey(page))!.label,
          ),
        })),
      });
    }
    return validateAnalyticsContextMetadata({ runs }, results);
  }
  async function responseMetadata(results: readonly AnalyticsResult[]) {
    const unique = [...new Map(results.map((r) => [r.run.run_id, r])).values()];
    const metadata = await contextMetadata(unique);
    for (const result of unique) {
      const fresh = await active(() =>
        dispatchAnalytics({ operation: "read_run", run_id: result.run.run_id }, storage),
      );
      if (!fresh.ok) throw new Error(fresh.code);
      if (!same(fresh.value, result)) throw new Error("unavailable");
    }
    if (!(await storage.authorize())) throw new Error("forbidden");
    bounded(metadata);
    return metadata;
  }
  const execute = async (raw: unknown) => {
    const parsed = analyticsChannelRequestSchema.safeParse(raw);
    if (!parsed.success) return { ok: false as const, code: "invalid_query" };
    try {
      const who = await principal();
      if (!who || !(await storage.authorize())) return { ok: false as const, code: "forbidden" };
      if (
        !(await active(() =>
          deps.limit(`journey-analytics:${who.organization_id}:${who.actor_id}`),
        ))
      )
        return { ok: false as const, code: "rate_limited" };
      const store = await active(() => deps.store());
      const conversation: DurableAnalyticsConversationStore = {
        load: (scope) => active(() => store.load(scope)),
        append: (scope, turn, expected) => active(() => store.append(scope, turn, expected)),
        issueTurn: (context) => active(() => store.issueTurn(context)),
        readIssuedTurn: (context, turn) => active(() => store.readIssuedTurn(context, turn)),
      };
      if (!(await storage.authorize())) throw new Error("forbidden");
      const request = parsed.data;
      const base = {
        storage,
        principal,
        conversation,
        contextMetadata,
        turnId: request.operation === "ask" ? request.turn_id : request.context_run_id,
        protectText: async (text: string) => protectAnalyticsText(text),
        model: async () => {
          throw new Error("unavailable");
        },
      } satisfies AnalyticsTurnDependencies;
      if (request.operation === "history") {
        const result = await active(() => loadAnalyticsConversation(request.context_run_id, base));
        if (!(await storage.authorize())) throw new Error("forbidden");
        if (!result.ok) return result;
        const value = {
          ...result.value,
          context_metadata: await responseMetadata(
            result.value.turns.flatMap((t) => t.answer.cited_results),
          ),
        };
        bounded(value);
        return { ok: true as const, value: analyticsChannelHistoryValueSchema.parse(value) };
      }
      if (request.operation === "issue") {
        const value = await conversation.issueTurn(request.context_run_id);
        if (!(await storage.authorize())) throw new Error("forbidden");
        return { ok: true as const, value: analyticsChannelIssuanceSchema.parse(value) };
      }
      // Issuance and text policy precede any provider configuration/credential read.
      await conversation.readIssuedTurn(request.context_run_id, request.turn_id);
      if (!protectAnalyticsText(request.question))
        return { ok: false as const, code: "content_rejected" };
      if (request.selection !== null && !deps.m3) throw new Error("unavailable");
      let m3: AnalyticsM3Runtime | undefined;
      let model: AnalyticsModel | undefined;
      const result = await active(() =>
        runAnalyticsTurn(
          { run_id: request.context_run_id, question: request.question },
          {
            ...base,
            m3Factory: request.selection === null ? undefined : async () => {
              m3 = await active(() => deps.m3!(request.selection!, request.context_run_id, request.turn_id, conversation));
              return m3;
            },
            model: async (input) => {
              if (!(await storage.authorize())) throw new Error("forbidden");
              for (const message of input.messages) {
                if (message.role === "user" && typeof message.content === "string")
                  assertMinimizedAnalyticsData(JSON.parse(message.content));
                if (message.role === "tool" || message.role === "assistant")
                  assertMinimizedAnalyticsData(message.content);
              }
              signal.throwIfAborted();
              model ??= deps.model();
              return active(() => model!(input));
            },
          },
        ),
      );
      signal.throwIfAborted();
      if (!result.ok) return result;
      const value = {
        answer: result.value,
        context_metadata: await responseMetadata(result.value.cited_results),
        m3: m3 ? await m3.envelope() : null,
      };
      if (value.m3 && !same(value.m3.selection, request.selection)) throw new Error("unavailable");
      bounded(value);
      return { ok: true as const, value: analyticsChannelAskValueSchema.parse(value) };
    } catch (error) {
      const code = error instanceof Error ? error.message : "unavailable";
      return {
        ok: false as const,
        code: [
          "forbidden",
          "not_found",
          "run_expired",
          "conversation_conflict",
          "limit_exceeded",
          "content_rejected",
        ].includes(code)
          ? code
          : "unavailable",
      };
    }
  };
  return async (raw: unknown) => {
    try {
      return await active(() => execute(raw));
    } catch {
      return { ok: false as const, code: "unavailable" };
    }
  };
}

/** Production factory: request/session supplies all authority; no commercial agent. */
export function createRequestAnalyticsChannel(requestId: string, signal: AbortSignal) {
  let bound: { organization_id: string; actor_id: string } | undefined;
  const principal = async () => {
    signal.throwIfAborted();
    const auth = await awaitAnalyticsOperation(signal, () =>
      requireRole("agent", { requestId, resource: "journey_analytics" }),
    );
    if (!auth.ok) return null;
    const current = { organization_id: auth.org.orgId, actor_id: auth.user.id };
    if (bound && !same(current, bound)) return null;
    bound ??= current;
    return current;
  };
  const storage = analyticsDependencies(async () => {
    const current = await principal();
    return current ? { organization_id: current.organization_id } : null;
  }, signal);
  return createAnalyticsChannel(signal, {
    principal,
    storage,
    store: () => createAnalyticsConversationStore({ principal, storage }),
    limit: async (bucket) =>
      (
        await checkRateLimit(
          bucket,
          ANALYTICS_CHANNEL_LIMITS.requests,
          ANALYTICS_CHANNEL_LIMITS.windowSeconds,
        )
      ).allowed,
    model: () =>
      createAnalyticsModelBridge(async (input) => {
        signal.throwIfAborted();
        const { env } = await import("@/lib/env");
        signal.throwIfAborted();
        return runModelCall(getRequestPool(), llmEdgeConfigFromEnv(env), input);
      }, signal),
    m3: (selection, contextRunId, turnId, conversation) => createRequestAnalyticsM3Runtime(
      requestId, signal,
      { selection, context_run_id: contextRunId, turn_id: turnId },
      conversation, storage, assertMinimizedAnalyticsData,
    ),
  });
}
