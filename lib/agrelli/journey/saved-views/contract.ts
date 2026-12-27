import { z } from "zod";
import { analyticsQuerySchema } from "../analytics/contract";

export const SAVED_VIEW_CONTRACT_VERSION = "journey.saved-view.v1" as const;
// Mesmo teto técnico de labels do catálogo T05; não é regra de negócio.
export const SAVED_VIEW_NAME_LIMIT = 160;
const id = z.uuid().toLowerCase();
const revision = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const version = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/);
const digest = z.string().regex(/^[a-f0-9]{64}$/);

/** Única classe ativa neste contrato. Templates futuros exigem outro contrato. */
export const savedViewDefinitionSchema = z.strictObject({
  contract_version: z.literal(SAVED_VIEW_CONTRACT_VERSION),
  kind: z.literal("saved_view"),
  name: z.string().trim().min(1).max(SAVED_VIEW_NAME_LIMIT),
  query: analyticsQuerySchema,
});
/** Criação humana: nenhum ID, proprietário ou grant pode ser fornecido. */
export const createSavedViewSchema = z.strictObject({ definition: savedViewDefinitionSchema });
/** DTO de leitura do servidor, não input de criação e não certificado de ownership. */
export const savedViewSchema = z.strictObject({
  id,
  organization_id: id,
  owner_user_id: id,
  revision,
  definition: savedViewDefinitionSchema,
});
/** Referências não prendem fatos/runs nem estendem sua retenção. */
export const savedViewPreviewReferenceSchema = z.strictObject({
  run_id: id,
  result_digest: digest,
  query_digest: digest,
  configuration_version: version,
  context_run_id: id,
  turn_id: id,
});
const candidate = {
  object_id: id,
  base_revision: revision,
  definition: savedViewDefinitionSchema,
  preview: savedViewPreviewReferenceSchema,
};
export const savedViewCandidateSchema = z.discriminatedUnion("operation", [
  z.strictObject({ ...candidate, operation: z.literal("update") }),
  z.strictObject({ ...candidate, operation: z.literal("revert"), restore_revision: revision }),
]);
export type SavedViewDefinition = z.infer<typeof savedViewDefinitionSchema>;
export type SavedView = z.infer<typeof savedViewSchema>;
export type SavedViewCandidate = z.infer<typeof savedViewCandidateSchema>;
