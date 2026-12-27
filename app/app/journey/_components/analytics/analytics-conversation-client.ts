import { z } from "zod";
import {
  ANALYTICS_CHANNEL_LIMITS,
  analyticsChannelRequestSchema,
  analyticsChannelAskValueSchema,
  analyticsChannelHistoryValueSchema,
  analyticsChannelIssuanceSchema,
  analyticsChannelErrorCodeSchema,
  analyticsChannelResultSchema,
  type AnalyticsChannelErrorCode,
} from "@/lib/agent-engine/agent/analytics-channel-contract";
import { ANALYTICS_TURN_LIMITS } from "@/lib/agent-engine/agent/analytics-contract";
import { analyticsRunSchema, type AnalyticsRun } from "@/lib/agrelli/journey/analytics/contract";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "@/lib/agrelli/journey/analytics/time";
import type { SavedViewM3Selection } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";

export type AnalyticsConversationRun = { run: AnalyticsRun; configurationVersion: string };
/** Envelope conhecido para correlação local; não concede autorização no servidor. */
export type AnalyticsConversationContext = AnalyticsConversationRun & {
  knownRuns?: readonly AnalyticsConversationRun[];
};
export type AnalyticsConversationHistory = z.infer<typeof analyticsChannelHistoryValueSchema>;
export type AnalyticsConversationAsk = z.infer<typeof analyticsChannelAskValueSchema>;
export type AnalyticsConversationIssuance = z.infer<typeof analyticsChannelIssuanceSchema>;
export type AnalyticsConversationResponse<T> =
  { ok: true; value: T } | { ok: false; code: AnalyticsChannelErrorCode };
const unavailable = { ok: false, code: "unavailable" } as const;
const invalid = { ok: false, code: "invalid_query" } as const;
const versionSchema = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/);
const errorEnvelope = z.strictObject({
  error: z.strictObject({ code: z.string(), message: z.string(), details: z.unknown().optional() }),
});
const authErrors = new Set([
  "unauthenticated",
  "unauthorized",
  "forbidden",
  "forbidden_role",
  "forbidden_tenant",
  "mfa_required",
]);
export const isAnalyticsConversationAbort = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";
function checkAbort(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException("Operation aborted", "AbortError");
}
/** Equivalência temporal preserva microssegundos; ordenação só de chaves de objeto. */
const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, item) => {
    if (typeof item === "string" && /^\d{4}-\d{2}-\d{2}T.*Z$/.test(item))
      return formatUtcMicroseconds(parseUtcMicroseconds(item));
    if (typeof item === "string" && /(^id$|_id$)/.test(_key) && z.uuid().safeParse(item).success)
      return item.toLowerCase();
    return item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item;
  });
function knownContext(
  context: AnalyticsConversationContext,
): Map<string, AnalyticsConversationRun> | null {
  try {
    if (!context || (context.knownRuns?.length ?? 0) > ANALYTICS_TURN_LIMITS.runs) return null;
    const known = new Map<string, AnalyticsConversationRun>();
    for (const item of [context, ...(context.knownRuns ?? [])]) {
      const run = analyticsRunSchema.parse(item.run),
        configurationVersion = versionSchema.parse(item.configurationVersion);
      const key = run.run_id.toLowerCase(),
        prior = known.get(key);
      if (
        run.organization_id.toLowerCase() !== context.run.organization_id.toLowerCase() ||
        (prior &&
          (stable(prior.run) !== stable(run) ||
            prior.configurationVersion !== configurationVersion))
      )
        return null;
      known.set(key, { run, configurationVersion });
    }
    return known.size <= ANALYTICS_TURN_LIMITS.runs ? known : null;
  } catch {
    return null;
  }
}
function correlated(
  context: AnalyticsConversationContext,
  known: Map<string, AnalyticsConversationRun>,
  value: AnalyticsConversationAsk | AnalyticsConversationHistory,
): boolean {
  const contextId = context.run.run_id.toLowerCase();
  const answers = "answer" in value ? [value.answer] : value.turns.map((turn) => turn.answer);
  if (!("answer" in value) && (value.run_id !== contextId || value.context_run_id !== contextId))
    return false;
  const seen = new Map<string, string>();
  for (const answer of answers) {
    if (answer.run_id !== contextId || answer.context_run_id !== contextId) return false;
    for (const result of answer.cited_results) {
      const run = result.run,
        id = run.run_id.toLowerCase();
      if (run.organization_id.toLowerCase() !== context.run.organization_id.toLowerCase())
        return false;
      const snapshot = stable(result),
        previous = seen.get(id);
      if (previous !== undefined && previous !== snapshot) return false;
      seen.set(id, snapshot);
      const expected = known.get(id);
      if (expected && stable(expected.run) !== stable(run)) return false;
    }
  }
  for (const metadata of value.context_metadata.runs) {
    const expected = known.get(metadata.run_id);
    if (
      expected &&
      (metadata.configuration_version !== expected.configurationVersion ||
        metadata.funnel_version_id !== expected.run.query.funnel_version_id.toLowerCase())
    )
      return false;
  }
  return true;
}

/** Métodos independentes: jamais emite reserva ou repete ask automaticamente. */
export function createAnalyticsConversationClient(fetcher: typeof fetch = globalThis.fetch) {
  async function post<T>(
    request: unknown,
    schema: z.ZodType<T>,
    signal?: AbortSignal,
  ): Promise<AnalyticsConversationResponse<T>> {
    checkAbort(signal);
    const input = analyticsChannelRequestSchema.safeParse(request);
    if (!input.success) return invalid;
    const body = JSON.stringify(input.data);
    if (new TextEncoder().encode(body).byteLength > ANALYTICS_CHANNEL_LIMITS.bodyBytes)
      return { ok: false, code: "limit_exceeded" };
    try {
      const response = await fetcher("/api/v1/acquisition/journey/analytics/conversation", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body,
        signal,
      });
      checkAbort(signal);
      const raw: unknown = await response.json();
      checkAbort(signal);
      if (!response.ok) {
        const parsed = errorEnvelope.safeParse(raw);
        if (!parsed.success) return unavailable;
        if (authErrors.has(parsed.data.error.code)) return { ok: false, code: "forbidden" };
        const code = analyticsChannelErrorCodeSchema.safeParse(parsed.data.error.code);
        return code.success ? { ok: false, code: code.data } : unavailable;
      }
      const parsed = z
        .strictObject({ data: schema, meta: z.record(z.string(), z.unknown()).optional() })
        .safeParse(raw);
      if (
        !parsed.success ||
        !analyticsChannelResultSchema.safeParse({ ok: true, value: parsed.data.data }).success
      )
        return unavailable;
      return { ok: true, value: parsed.data.data };
    } catch (error) {
      checkAbort(signal);
      if (isAnalyticsConversationAbort(error)) throw error;
      return unavailable;
    }
  }
  return {
    async history(
      context: AnalyticsConversationContext,
      signal?: AbortSignal,
    ): Promise<AnalyticsConversationResponse<AnalyticsConversationHistory>> {
      checkAbort(signal);
      const known = knownContext(context);
      if (!known) return invalid;
      const scope = known.get(context.run.run_id.toLowerCase())!;
      const response = await post(
        { operation: "history", context_run_id: scope.run.run_id },
        analyticsChannelHistoryValueSchema,
        signal,
      );
      checkAbort(signal);
      return response.ok && !correlated(scope, known, response.value) ? unavailable : response;
    },
    async issue(
      context: AnalyticsConversationContext,
      signal?: AbortSignal,
    ): Promise<AnalyticsConversationResponse<AnalyticsConversationIssuance>> {
      checkAbort(signal);
      const known = knownContext(context);
      if (!known) return invalid;
      const scope = known.get(context.run.run_id.toLowerCase())!;
      const response = await post(
        { operation: "issue", context_run_id: scope.run.run_id },
        analyticsChannelIssuanceSchema,
        signal,
      );
      checkAbort(signal);
      return response.ok && response.value.context_run_id !== scope.run.run_id.toLowerCase()
        ? unavailable
        : response;
    },
    async ask(
      context: AnalyticsConversationContext,
      turnId: string,
      question: string,
      signal?: AbortSignal,
      selection: SavedViewM3Selection | null = null,
    ): Promise<AnalyticsConversationResponse<AnalyticsConversationAsk>> {
      checkAbort(signal);
      const known = knownContext(context);
      if (!known) return invalid;
      const scope = known.get(context.run.run_id.toLowerCase())!;
      const input = analyticsChannelRequestSchema.safeParse({
        operation: "ask",
        context_run_id: scope.run.run_id,
        turn_id: turnId,
        question,
        selection,
      });
      if (!input.success || input.data.operation !== "ask") return invalid;
      const response = await post(input.data, analyticsChannelAskValueSchema, signal);
      checkAbort(signal);
      return response.ok &&
        (response.value.answer.turn_id !== input.data.turn_id ||
          (selection === null ? response.value.m3 !== null :
            response.value.m3 === null || stable(response.value.m3.selection) !== stable(selection)) ||
          !correlated(scope, known, response.value))
        ? unavailable
        : response;
    },
  };
}
export type AnalyticsConversationClient = ReturnType<typeof createAnalyticsConversationClient>;
