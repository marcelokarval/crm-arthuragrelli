import { z } from "zod";
import { ANALYTICS_TURN_LIMITS } from "@/lib/agent-engine/agent/analytics-contract";
import { savedViewApplicationBindingSchema } from "./application-contract";
import { savedViewM3ArtifactEnvelopeSchema } from "./m3-artifact-contract";
import {
  SAVED_VIEW_M3_VERSION,
  savedViewM3SelectionSchema,
  type SavedViewM3Selection,
} from "./m3-selection-contract";

const binding = savedViewApplicationBindingSchema.shape;
const selection = savedViewM3SelectionSchema.nullable();
const sameSelection = (a: SavedViewM3Selection | null, b: SavedViewM3Selection | null) =>
  a === null || b === null
    ? a === b
    : a.object_id === b.object_id && a.base_revision === b.base_revision;

/** Projeção pública da correlação emitida pelo servidor; não contém autoridade. */
export const savedViewM3CorrelatedArtifactSchema = z.strictObject({
  context_run_id: binding.context_run_id,
  turn_id: binding.turn_id,
  server_call_id: binding.server_call_id,
  tool_slot: binding.tool_slot,
  selection,
  artifact: savedViewM3ArtifactEnvelopeSchema.shape.artifacts.element,
}).superRefine((value, ctx) => {
  const artifactSelection = value.artifact.kind === "changed"
    ? { object_id: value.artifact.receipt.object_id, base_revision: value.artifact.receipt.base_revision }
    : value.artifact.selection;
  if (!sameSelection(value.selection, artifactSelection))
    ctx.addIssue({ code: "custom", path: ["selection"], message: "artifact_selection_mismatch" });
});

/** Envelope externo M3, separado de turnsV1. O parsing prova somente estrutura
 * e correlação, não autenticação, emissão ou capacidade de aplicar mudanças.
 * Antes de construir/publicar este DTO, o caller do servidor DEVE validar owner
 * e binding persistido de contexto/turno/chamada/slot/seleção do claim. Um JSON
 * válido ou clonado não substitui essa leitura nem uma continuação privada.
 */
export const savedViewM3CorrelatedArtifactEnvelopeSchema = z.strictObject({
  contract_version: z.literal(SAVED_VIEW_M3_VERSION),
  context_run_id: binding.context_run_id,
  turn_id: binding.turn_id,
  selection,
  artifacts: z.array(savedViewM3CorrelatedArtifactSchema).max(ANALYTICS_TURN_LIMITS.tools),
}).superRefine((value, ctx) => {
  const calls = new Set<string>();
  let previousSlot = -1;
  for (const [index, item] of value.artifacts.entries()) {
    if (item.context_run_id !== value.context_run_id || item.turn_id !== value.turn_id ||
      !sameSelection(item.selection, value.selection) || calls.has(item.server_call_id) ||
      item.tool_slot <= previousSlot)
      ctx.addIssue({ code: "custom", path: ["artifacts", index], message: "artifact_correlation_mismatch" });
    calls.add(item.server_call_id);
    // Lacunas são válidas: ferramentas analíticas também ocupam slots no turno.
    previousSlot = item.tool_slot;
  }
  if (new TextEncoder().encode(JSON.stringify(value)).byteLength > ANALYTICS_TURN_LIMITS.contextBytes)
    ctx.addIssue({ code: "custom", message: "limit_exceeded" });
});

export type SavedViewM3CorrelatedArtifact = z.infer<typeof savedViewM3CorrelatedArtifactSchema>;
export type SavedViewM3CorrelatedArtifactEnvelope = z.infer<typeof savedViewM3CorrelatedArtifactEnvelopeSchema>;
