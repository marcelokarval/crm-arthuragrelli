import { z } from "zod";
import { savedViewM3SelectionSchema } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
import { savedViewM3CorrelatedArtifactEnvelopeSchema } from "@/lib/agrelli/journey/saved-views/m3-correlated-artifact-contract";
import {
  type AnalyticsAnswer,
  type AnalyticsContextMetadata,
  ANALYTICS_TURN_LIMITS,
} from "./analytics-contract";

/** Browser-safe request contract. Identity, model and provider are never payload. */
const context = z.uuid().toLowerCase();
export const analyticsChannelRequestSchema = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("history"), context_run_id: context }),
  z.strictObject({ operation: z.literal("issue"), context_run_id: context }),
  z.strictObject({
    operation: z.literal("ask"),
    context_run_id: context,
    turn_id: z.uuid().toLowerCase(),
    question: z.string().trim().min(1).max(ANALYTICS_TURN_LIMITS.question),
    selection: savedViewM3SelectionSchema.nullable().default(null),
  }),
]);
export type AnalyticsChannelRequest = z.infer<typeof analyticsChannelRequestSchema>;
export const ANALYTICS_CHANNEL_LIMITS = {
  bodyBytes: 16_384,
  timeoutMs: 60_000,
  requests: 60,
  windowSeconds: 60,
} as const;

export type AnalyticsChannelValue =
  | { turn_id: string; context_run_id: string; expires_at: string }
  | { answer: AnalyticsAnswer; context_metadata: AnalyticsContextMetadata; m3: z.infer<typeof savedViewM3CorrelatedArtifactEnvelopeSchema> | null }
  | {
      run_id: string;
      context_run_id: string;
      turns: { question: string; answer: AnalyticsAnswer }[];
      context_metadata: AnalyticsContextMetadata;
    };

import {
  analyticsContextMetadataSchema,
  analyticsMetricReferenceSchema,
  analyticsResponseBlockSchema,
  analyticsEvidenceReferenceSchema,
  materializeAnalyticsAnswer,
  validateAnalyticsContextMetadata,
} from "./analytics-contract";
import {
  analyticsResultSchema,
  analyticsErrorCodeSchema,
  analyticsTimestampSchema,
} from "@/lib/agrelli/journey/analytics/contract";
const metricValue = { value: z.number().finite().nullable() };
export const analyticsChannelAnswerSchema = z
  .strictObject({
    run_id: context,
    context_run_id: context,
    turn_id: context,
    status: z.enum(["answered", "clarification", "unavailable"]),
    blocks: z
      .array(
        z.union([
          analyticsResponseBlockSchema.options[0],
          analyticsResponseBlockSchema.options[2],
          analyticsMetricReferenceSchema.options[0].extend(metricValue),
          analyticsMetricReferenceSchema.options[1].extend(metricValue),
        ]),
      )
      .max(ANALYTICS_TURN_LIMITS.blocks),
    text: z.string().max(ANALYTICS_TURN_LIMITS.contextBytes),
    cited_results: z.array(analyticsResultSchema).max(ANALYTICS_TURN_LIMITS.runs),
    evidence_refs: z.array(analyticsEvidenceReferenceSchema).max(ANALYTICS_TURN_LIMITS.evidence),
  })
  .superRefine((answer, ctx) => {
    try {
      if (answer.run_id !== answer.context_run_id) throw new Error();
      const rebuilt = materializeAnalyticsAnswer(
        {
          turn_id: answer.turn_id,
          context_run_id: answer.context_run_id,
          question: "Revalidação estrutural",
          response: {
            status: answer.status,
            blocks: answer.blocks.map((block) => {
              if (block.kind !== "metric") return block;
              return block.path === "entry_segment.counts"
                ? {
                    kind: block.kind,
                    run_id: block.run_id,
                    path: block.path,
                    entry_page: block.entry_page,
                    metric: block.metric,
                  }
                : { kind: block.kind, run_id: block.run_id, path: block.path };
            }),
          },
          run_refs: answer.cited_results.map((r) => ({
            run_id: r.run.run_id,
            result_digest: r.run.result_digest,
          })),
          evidence_refs: answer.evidence_refs,
        },
        new Map(answer.cited_results.map((r) => [r.run.run_id, r])),
      );
      if (JSON.stringify(rebuilt) !== JSON.stringify(answer)) throw new Error();
    } catch {
      ctx.addIssue({ code: "custom", message: "answer_reference_invalid" });
    }
  });
export const analyticsChannelAskValueSchema = z
  .strictObject({
    answer: analyticsChannelAnswerSchema,
    context_metadata: analyticsContextMetadataSchema,
    m3: savedViewM3CorrelatedArtifactEnvelopeSchema.nullable().default(null),
  })
  .superRefine((v, ctx) => {
    try {
      validateAnalyticsContextMetadata(v.context_metadata, v.answer.cited_results);
      if (v.m3 && (v.m3.context_run_id !== v.answer.context_run_id || v.m3.turn_id !== v.answer.turn_id)) throw new Error();
    } catch {
      ctx.addIssue({ code: "custom", message: "metadata_reference_invalid" });
    }
  });
export const analyticsChannelHistoryValueSchema = z
  .strictObject({
    run_id: context,
    context_run_id: context,
    turns: z
      .array(
        z.strictObject({
          question: z.string().min(1).max(ANALYTICS_TURN_LIMITS.question),
          answer: analyticsChannelAnswerSchema,
        }),
      )
      .max(ANALYTICS_TURN_LIMITS.history),
    context_metadata: analyticsContextMetadataSchema,
  })
  .superRefine((v, ctx) => {
    try {
      if (
        v.run_id !== v.context_run_id ||
        v.turns.some((t) => t.answer.context_run_id !== v.context_run_id) ||
        new Set(v.turns.map((t) => t.answer.turn_id)).size !== v.turns.length
      )
        throw new Error();
      const results = new Map(
        v.turns.flatMap((t) => t.answer.cited_results).map((r) => [r.run.run_id, r]),
      );
      validateAnalyticsContextMetadata(v.context_metadata, [...results.values()]);
    } catch {
      ctx.addIssue({ code: "custom", message: "history_reference_invalid" });
    }
  });
export const analyticsChannelIssuanceSchema = z.strictObject({
  turn_id: context,
  context_run_id: context,
  expires_at: analyticsTimestampSchema,
});
export const analyticsChannelErrorCodeSchema = z.union([
  analyticsErrorCodeSchema,
  z.enum([
    "invalid_model_output",
    "provider_failure",
    "content_rejected",
    "conversation_conflict",
    "rate_limited",
  ]),
]);
const resultSchema = z.union([
  z.strictObject({
    ok: z.literal(true),
    value: z.union([
      analyticsChannelAskValueSchema,
      analyticsChannelHistoryValueSchema,
      analyticsChannelIssuanceSchema,
    ]),
  }),
  z.strictObject({ ok: z.literal(false), code: analyticsChannelErrorCodeSchema }),
]);

/** Browser-safe byte budget across the entire envelope, not per turn. */
export const analyticsChannelResultSchema = resultSchema.superRefine((value, ctx) => {
  if (
    new TextEncoder().encode(JSON.stringify(value)).byteLength > ANALYTICS_TURN_LIMITS.contextBytes
  )
    ctx.addIssue({ code: "custom", message: "response_limit_exceeded" });
});
export type AnalyticsChannelResult = z.infer<typeof analyticsChannelResultSchema>;
export type AnalyticsChannelErrorCode = z.infer<typeof analyticsChannelErrorCodeSchema>;
