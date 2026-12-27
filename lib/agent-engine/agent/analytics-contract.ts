import { z } from "zod";
import {
  analyticsEvidenceSelectionSchema,
  analyticsCountsSchema,
  analyticsPageSchema,
  analyticsPageKey,
  analyticsResultSchema,
  type AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";

// Transport/complexity limits, not a retention policy or a commercial rule.
export const ANALYTICS_TURN_LIMITS = {
  question: 2000,
  prose: 4000,
  blocks: 32,
  runs: 16,
  evidence: 32,
  history: 50,
  calls: 12,
  tools: 24,
  modelOutput: 32000,
  contextBytes: 250000,
} as const;
const id = z.uuid().toLowerCase();
const digest = z.string().regex(/^[a-f0-9]{64}$/);

/** Names come from an authorized immutable configuration, not model input.
 * configuration_version is that configuration's provenance, not a run field. */
export const analyticsContextMetadataSchema = z.strictObject({
  runs: z
    .array(
      z.strictObject({
        run_id: id,
        funnel_version_id: id,
        configuration_version: z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/),
        pages: z
          .array(
            z.strictObject({
              page: analyticsPageSchema,
              label: z.string().min(1).max(160),
              label_status: z.enum(["catalog", "omitted"]),
            }),
          )
          .min(1)
          .max(32),
      }),
    )
    .max(ANALYTICS_TURN_LIMITS.runs),
});
export type AnalyticsContextMetadata = z.infer<typeof analyticsContextMetadataSchema>;
export function validateAnalyticsContextMetadata(
  raw: unknown,
  results: readonly AnalyticsResult[],
): AnalyticsContextMetadata {
  const metadata = analyticsContextMetadataSchema.parse(raw);
  if (
    metadata.runs.length !== results.length ||
    new Set(metadata.runs.map((r) => r.run_id)).size !== results.length
  )
    throw new Error("unavailable");
  for (const item of metadata.runs) {
    const result = results.find((r) => r.run.run_id === item.run_id);
    const expected =
      result &&
      [
        ...new Set(
          [...result.run.query.entry_pages, ...result.run.query.target_pages].map(analyticsPageKey),
        ),
      ].sort();
    const actual = item.pages.map((p) => analyticsPageKey(p.page)).sort();
    if (
      !result ||
      result.run.query.funnel_version_id !== item.funnel_version_id ||
      JSON.stringify(actual) !== JSON.stringify(expected)
    )
      throw new Error("unavailable");
  }
  return metadata;
}

/** Closed paths into the T01 DTO. No arbitrary property traversal or model value. */
export const ANALYTICS_METRIC_PATHS = [
  "totals.episodes_total",
  "totals.matured_total",
  "totals.matured_reached",
  "totals.matured_without_observed_reach",
  "totals.matured_indeterminate",
  "totals.open_total",
  "totals.open_reached",
  "totals.open_without_observed_reach",
  "totals.open_indeterminate",
  "totals.matured_evaluable",
  "totals.matured_rate",
  "elapsed.clock_compatible_n",
  "elapsed.p50_ms",
  "elapsed.p90_ms",
  "quality.examined",
  "quality.eligible",
  "quality.excluded_distinct",
] as const;
export const ANALYTICS_COUNT_METRICS = analyticsCountsSchema.keyof().options;
export const analyticsMetricReferenceSchema = z.union([
  z.strictObject({ kind: z.literal("metric"), run_id: id, path: z.enum(ANALYTICS_METRIC_PATHS) }),
  z.strictObject({
    kind: z.literal("metric"),
    run_id: id,
    path: z.literal("entry_segment.counts"),
    entry_page: analyticsPageSchema,
    metric: analyticsCountsSchema.keyof(),
  }),
]);
export const analyticsEvidenceReferenceSchema = z.strictObject({
  run_id: id,
  selection: analyticsEvidenceSelectionSchema,
});

/** Defense in depth, NOT a proof of semantic truth or a general PII detector.
 * Quantitative claims belong in metric blocks. Words can still make false claims;
 * prose is always explicitly an interpretation/hypothesis, never verified data. */
export function isNonQuantitativeProse(text: string): boolean {
  return (
    !/[\p{N}%‰]/u.test(text) &&
    !/\b(?:zero|dois|duas|três|tres|quatro|cinco|seis|sete|oito|nove|dez|vinte|cem|cento|mil|milhão|milhões|zero|two|three|four|five|six|seven|eight|nine|ten|twenty|hundred|thousand|million|percent)\b/iu.test(
      text,
    ) &&
    !/(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,})/iu.test(text)
  );
}
const prose = z
  .string()
  .trim()
  .min(1)
  .max(ANALYTICS_TURN_LIMITS.prose)
  .refine(isNonQuantitativeProse, "quantitative_or_unsafe_prose");
const proseBlock = z.strictObject({
  kind: z.enum(["interpretation", "hypothesis", "clarification"]),
  text: prose,
});
export const analyticsResponseBlockSchema = z.union([
  proseBlock,
  analyticsMetricReferenceSchema,
  analyticsEvidenceReferenceSchema.extend({ kind: z.literal("evidence") }),
]);
export const analyticsModelResponseSchema = z.strictObject({
  status: z.enum(["answered", "clarification", "unavailable"]),
  blocks: z.array(analyticsResponseBlockSchema).min(1).max(ANALYTICS_TURN_LIMITS.blocks),
});
export const analyticsAskSchema = z.strictObject({
  run_id: id,
  question: z.string().trim().min(1).max(ANALYTICS_TURN_LIMITS.question),
});
export const analyticsStoredTurnSchema = z
  .strictObject({
    turn_id: id,
    context_run_id: id,
    question: z.string().min(1).max(ANALYTICS_TURN_LIMITS.question),
    response: analyticsModelResponseSchema,
    run_refs: z
      .array(z.strictObject({ run_id: id, result_digest: digest }))
      .min(1)
      .max(ANALYTICS_TURN_LIMITS.runs),
    evidence_refs: z.array(analyticsEvidenceReferenceSchema).max(ANALYTICS_TURN_LIMITS.evidence),
  })
  .superRefine((turn, ctx) => {
    const ids = new Set(turn.run_refs.map((r) => r.run_id));
    if (
      ids.size !== turn.run_refs.length ||
      !ids.has(turn.context_run_id) ||
      turn.evidence_refs.some((r) => !ids.has(r.run_id)) ||
      turn.response.blocks.some((b) => "run_id" in b && !ids.has(b.run_id))
    ) {
      ctx.addIssue({ code: "custom", message: "invalid_run_reference" });
    }
  });
export const analyticsStoredConversationSchema = z
  .strictObject({
    organization_id: id,
    actor_id: id,
    context_run_id: id,
    revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    turns: z.array(analyticsStoredTurnSchema).max(ANALYTICS_TURN_LIMITS.history),
  })
  .superRefine((value, ctx) => {
    if (
      new Set(value.turns.map((t) => t.turn_id)).size !== value.turns.length ||
      value.turns.some((t) => t.context_run_id !== value.context_run_id)
    ) {
      ctx.addIssue({ code: "custom", message: "invalid_conversation_binding" });
    }
  });

export type AnalyticsModelResponse = z.infer<typeof analyticsModelResponseSchema>;
export type AnalyticsStoredTurn = z.infer<typeof analyticsStoredTurnSchema>;
export type AnalyticsEvidenceReference = z.infer<typeof analyticsEvidenceReferenceSchema>;
export type AnalyticsMetricReference = z.infer<typeof analyticsMetricReferenceSchema>;
export type AnalyticsAnswerBlock =
  | Exclude<AnalyticsModelResponse["blocks"][number], AnalyticsMetricReference>
  | (AnalyticsMetricReference & { value: number | null });
export interface AnalyticsAnswer {
  /** Compatibility with T08: this is the ORIGINAL context, not metric provenance. */
  run_id: string;
  context_run_id: string;
  turn_id: string;
  status: AnalyticsModelResponse["status"];
  blocks: AnalyticsAnswerBlock[];
  /** Deterministically rendered, with prose explicitly labelled as unverified. */
  text: string;
  cited_results: AnalyticsResult[];
  evidence_refs: AnalyticsEvidenceReference[];
}

export function resolveAnalyticsMetric(
  ref: AnalyticsMetricReference,
  result: AnalyticsResult,
): number | null {
  analyticsMetricReferenceSchema.parse(ref);
  const validated = analyticsResultSchema.parse(result);
  if (validated.run.run_id !== ref.run_id) throw new Error("invalid_model_output");
  if (ref.path === "entry_segment.counts") {
    const matches = validated.entry_segments.filter(
      (s) => analyticsPageKey(s.entry_page) === analyticsPageKey(ref.entry_page),
    );
    if (matches.length !== 1) throw new Error("invalid_model_output");
    return matches[0]!.counts[ref.metric];
  }
  // Every path is a closed two-part DTO path validated above; no user JS/SQL.
  const [group, key] = ref.path.split(".");
  const source = validated[group as "totals" | "elapsed" | "quality"];
  const value: unknown = source[key as keyof typeof source];
  if (value !== null && typeof value !== "number") throw new Error("invalid_model_output");
  return value;
}

export function materializeAnalyticsAnswer(
  turn: AnalyticsStoredTurn,
  results: ReadonlyMap<string, AnalyticsResult>,
): AnalyticsAnswer {
  analyticsStoredTurnSchema.parse(turn);
  const cited = turn.run_refs.map((ref) => {
    const result = results.get(ref.run_id);
    if (!result || result.run.result_digest !== ref.result_digest)
      throw new Error("invalid_model_output");
    return result;
  });
  const blocks: AnalyticsAnswerBlock[] = turn.response.blocks.map((block) => {
    if (block.kind !== "metric") return block;
    const result = results.get(block.run_id);
    if (!result) throw new Error("invalid_model_output");
    return { ...block, value: resolveAnalyticsMetric(block, result) };
  });
  const text = blocks
    .map((block) => {
      if (block.kind === "metric")
        return `${block.path === "entry_segment.counts" ? `${block.path}.${block.metric} (página ${analyticsPageKey(block.entry_page)})` : block.path} [${block.run_id}]: ${block.value === null ? "indisponível" : String(block.value)}`;
      if (block.kind === "evidence")
        return `Referência de evidência [${block.run_id}]: ${block.selection.kind}`;
      const label = {
        interpretation: "Interpretação não verificada",
        hypothesis: "Hipótese não verificada",
        clarification: "Esclarecimento",
      }[block.kind];
      return `${label}: ${block.text}`;
    })
    .join("\n\n");
  return {
    run_id: turn.context_run_id,
    context_run_id: turn.context_run_id,
    turn_id: turn.turn_id,
    status: turn.response.status,
    blocks,
    text,
    cited_results: cited,
    evidence_refs: turn.evidence_refs,
  };
}
