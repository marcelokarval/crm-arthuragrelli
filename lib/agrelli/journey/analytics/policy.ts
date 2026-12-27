import { z } from "zod";
import { assertUtcMicrosecondsRange, parseUtcMicroseconds } from "./time";
import {
  analyticsCountsSchema, analyticsEpisodeStateSchema, analyticsPolicySchema,
  analyticsRunSchema, analyticsTimestampSchema,
  type AnalyticsCounts, type AnalyticsEpisodeState, type AnalyticsErrorCode,
  type AnalyticsPolicy, type AnalyticsRun,
} from "./contract";

/** Domínio resolvido no servidor, nunca gerado a partir de UUID/ordem de ingestão. */
const clockSchema = z.strictObject({
  at: analyticsTimestampSchema,
  domain: z.string().min(1).max(128),
  basis: z.enum(["provider_occurred_at", "client_occurred_at"]),
});
export type AnalyticsClock = z.infer<typeof clockSchema>;

function interval(anchor: AnalyticsClock, policy: AnalyticsPolicy) {
  clockSchema.parse(anchor);
  analyticsPolicySchema.parse(policy);
  if (anchor.basis !== policy.time_basis) throw new Error("anchor_clock_incompatible");
  const start = parseUtcMicroseconds(anchor.at);
  const deadline = start + BigInt(policy.window_ms) * 1000n;
  assertUtcMicrosecondsRange(deadline);
  return { start, deadline };
}

export function episodeBoundaryDecision(anchor: AnalyticsClock, candidate: AnalyticsClock, policy: AnalyticsPolicy): "same_episode" | "new_episode" | "before_anchor" | "ambiguous_order" | "incompatible_clock" {
  const { start, deadline } = interval(anchor, policy);
  clockSchema.parse(candidate);
  if (candidate.domain !== anchor.domain || candidate.basis !== anchor.basis) return "incompatible_clock";
  const time = parseUtcMicroseconds(candidate.at);
  if (time < start) return "before_anchor";
  if (time === start) return "ambiguous_order";
  return time < deadline ? "same_episode" : "new_episode";
}

export function reachDecision(anchor: AnalyticsClock, target: AnalyticsClock, policy: AnalyticsPolicy): "reached" | "outside_window" | "indeterminate" {
  const decision = episodeBoundaryDecision(anchor, target, policy);
  if (decision === "ambiguous_order" || decision === "incompatible_clock") return "indeterminate";
  return decision === "same_episode" ? "reached" : "outside_window";
}

/** A observabilidade é decidida por T02–T04; ausência de linha não vira negativo aqui. */
export function classifyEpisode(anchor: AnalyticsClock, policy: AnalyticsPolicy, asOf: string, reach: AnalyticsEpisodeState["reach"]): AnalyticsEpisodeState {
  const { start, deadline } = interval(anchor, policy);
  const now = parseUtcMicroseconds(analyticsTimestampSchema.parse(asOf));
  if (now < start) throw new Error("knowledge_before_anchor");
  return analyticsEpisodeStateSchema.parse({ maturity: now >= deadline ? "matured" : "open", reach });
}

/** Referência aritmética para fixtures/consumidores; não busca nem forma episódios. */
export function summarizeEpisodes(episodes: readonly AnalyticsEpisodeState[]): AnalyticsCounts {
  const c: AnalyticsCounts = {
    episodes_total: episodes.length, matured_total: 0, matured_reached: 0,
    matured_without_observed_reach: 0, matured_indeterminate: 0,
    open_total: 0, open_reached: 0, open_without_observed_reach: 0, open_indeterminate: 0,
    matured_evaluable: 0, matured_rate: null,
  };
  for (const value of episodes) {
    const e = analyticsEpisodeStateSchema.parse(value);
    if (e.maturity === "matured") {
      c.matured_total++;
      if (e.reach === "reached") c.matured_reached++;
      else if (e.reach === "indeterminate") c.matured_indeterminate++;
      else c.matured_without_observed_reach++;
    } else {
      c.open_total++;
      if (e.reach === "reached") c.open_reached++;
      else if (e.reach === "indeterminate") c.open_indeterminate++;
      else c.open_without_observed_reach++;
    }
  }
  c.matured_evaluable = c.matured_reached + c.matured_without_observed_reach;
  c.matured_rate = c.matured_evaluable === 0 ? null : c.matured_reached / c.matured_evaluable;
  return analyticsCountsSchema.parse(c);
}

export interface AnalyticsReadDependencies {
  /** Adapter servidor obrigatório: requireRole("agent") ou gate MCP canônico
   * com mcp:read, token/grants efetivos, MFA/revogação. Nunca JSON do candidato.
   */
  authorize(minimumRole: "agent"): Promise<{ organization_id: string } | null>;
  /** Consulta deve filtrar organization_id ANTES da leitura. */
  loadRun(runId: string, organizationId: string): Promise<unknown | null>;
  /** Confere conteúdo imutável recuperável, versões executáveis, catálogo,
   * checkpoint certificado e digest. Manifesto existente sozinho não basta.
   */
  verifyRetainedInputs(run: AnalyticsRun, organizationId: string): Promise<boolean>;
  now(): string;
}

/** Gate puro/injetado. Não implementa auth, armazenamento ou reprodução. */
export async function authorizeAnalyticsRead(runId: string, dependencies: AnalyticsReadDependencies): Promise<
  { ok: true; run: AnalyticsRun; organization_id: string } | { ok: false; code: AnalyticsErrorCode }
> {
  try {
    // Revalidar inclusive runs/evidências antigos. Não memoizar essa decisão.
    const actor = await dependencies.authorize("agent");
    if (!actor || !z.uuid().safeParse(actor.organization_id).success) return { ok: false, code: "forbidden" };
    if (!z.uuid().safeParse(runId).success) return { ok: false, code: "invalid_query" };
    const raw = await dependencies.loadRun(runId, actor.organization_id);
    if (raw === null) return { ok: false, code: "not_found" };
    const parsed = analyticsRunSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, code: "unavailable" };
    const run = parsed.data;
    if (run.organization_id !== actor.organization_id || run.run_id !== runId) return { ok: false, code: "not_found" };
    const now = parseUtcMicroseconds(analyticsTimestampSchema.parse(dependencies.now()));
    if (now < parseUtcMicroseconds(run.created_at)) return { ok: false, code: "unavailable" };
    if (now >= parseUtcMicroseconds(run.expires_at) || now >= parseUtcMicroseconds(run.inputs.facts_expires_at)) return { ok: false, code: "run_expired" };
    if (!await dependencies.verifyRetainedInputs(run, actor.organization_id)) return { ok: false, code: "run_expired" };
    return { ok: true, run, organization_id: actor.organization_id };
  } catch {
    return { ok: false, code: "unavailable" };
  }
}
