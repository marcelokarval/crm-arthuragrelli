import { createHash } from "node:crypto";
import { z } from "zod";
import {
  analyticsQuerySchema,
  analyticsRunSchema,
  analyticsTimestampSchema,
} from "../analytics/contract";
import { validateJourneyConfiguration } from "../analytics/configuration";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "../analytics/time";
import {
  SAVED_VIEW_CONTRACT_VERSION,
  savedViewCandidateSchema,
  savedViewSchema,
  type SavedViewCandidate,
} from "./contract";

const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );
/** Fingerprint de conteúdo, nunca autenticação ou prova de emissão. */
export function savedViewQueryDigest(raw: unknown): string {
  const query = analyticsQuerySchema.parse(raw);
  const normalized = {
    ...query,
    as_of: formatUtcMicroseconds(parseUtcMicroseconds(query.as_of)),
    cohort: {
      ...query.cohort,
      from: formatUtcMicroseconds(parseUtcMicroseconds(query.cohort.from)),
      to: formatUtcMicroseconds(parseUtcMicroseconds(query.cohort.to)),
    },
  };
  return createHash("sha256").update(stable(normalized)).digest("hex");
}
const id = z.uuid().toLowerCase();
const version = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/);
const scopeSchema = z.strictObject({
  organization_id: id,
  owner_user_id: id,
  context_run_id: id,
  turn_id: id,
});
const manifestSchema = z.strictObject({
  manifest_version: version,
  executor: z.literal("journey_assistant"),
  executor_version: version,
  contract_version: z.literal(SAVED_VIEW_CONTRACT_VERSION),
  configuration_version: version,
  operations: z
    .array(z.enum(["update", "revert"]))
    .min(1)
    .max(2),
});
/** Todas as dependências devem vir do futuro adapter server-owned, nunca do JSON
 * do modelo/cliente. Este módulo NÃO autentica a origem destas dependências. */
export interface SavedViewValidationDependencies {
  scope: unknown;
  current: unknown;
  configuration: unknown;
  previewRun: unknown;
  now: string;
  executorVersion: string;
  compatibilityManifest: unknown | null;
  /** Versão histórica lida pelo servidor; exigida somente para reverter. */
  restoreVersion?: unknown;
}
export type SavedViewValidationResult =
  | {
      ok: true;
      state: "validated_candidate";
      authorization: "not_evaluated";
      candidate: SavedViewCandidate;
    }
  | {
      ok: false;
      code:
        | "invalid_candidate"
        | "unavailable"
        | "scope_mismatch"
        | "version_conflict"
        | "incompatible_manifest"
        | "preview_mismatch"
        | "preview_expired"
        | "invalid_configuration"
        | "restore_mismatch";
    };

/** Pré-condições puras para aplicação FUTURA. Não aplica, concede grant, consome
 * quota, emite IDs ou faz CAS transacional. Sucesso continua sendo candidato. */
export function validateSavedViewCandidate(
  raw: unknown,
  deps: SavedViewValidationDependencies,
): SavedViewValidationResult {
  const parsed = savedViewCandidateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, code: "invalid_candidate" };
  const candidate = parsed.data;
  const scope = scopeSchema.safeParse(deps.scope),
    current = savedViewSchema.safeParse(deps.current);
  const manifest = manifestSchema.safeParse(deps.compatibilityManifest);
  const run = analyticsRunSchema.safeParse(deps.previewRun);
  if (
    !scope.success ||
    !current.success ||
    !run.success ||
    !analyticsTimestampSchema.safeParse(deps.now).success
  )
    return { ok: false, code: "unavailable" };
  if (
    !manifest.success ||
    manifest.data.executor_version !== deps.executorVersion ||
    !manifest.data.operations.includes(candidate.operation)
  )
    return { ok: false, code: "incompatible_manifest" };
  if (
    current.data.id !== candidate.object_id ||
    current.data.organization_id !== scope.data.organization_id ||
    current.data.owner_user_id !== scope.data.owner_user_id ||
    run.data.organization_id !== scope.data.organization_id
  )
    return { ok: false, code: "scope_mismatch" };
  if (current.data.revision !== candidate.base_revision)
    return { ok: false, code: "version_conflict" };
  if (candidate.operation === "revert") {
    const restore = savedViewSchema.safeParse(deps.restoreVersion);
    if (
      !restore.success ||
      restore.data.id !== current.data.id ||
      restore.data.organization_id !== scope.data.organization_id ||
      restore.data.owner_user_id !== scope.data.owner_user_id ||
      restore.data.revision !== candidate.restore_revision ||
      restore.data.revision >= current.data.revision ||
      stable(restore.data.definition) !== stable(candidate.definition)
    )
      return { ok: false, code: "restore_mismatch" };
  }
  const preview = candidate.preview;
  if (
    preview.context_run_id !== scope.data.context_run_id ||
    preview.turn_id !== scope.data.turn_id ||
    preview.run_id !== run.data.run_id.toLowerCase() ||
    preview.result_digest !== run.data.result_digest ||
    preview.query_digest !== savedViewQueryDigest(candidate.definition.query) ||
    preview.query_digest !== savedViewQueryDigest(run.data.query)
  )
    return { ok: false, code: "preview_mismatch" };
  const now = parseUtcMicroseconds(deps.now);
  if (
    now < parseUtcMicroseconds(run.data.created_at) ||
    now >= parseUtcMicroseconds(run.data.expires_at) ||
    now >= parseUtcMicroseconds(run.data.inputs.facts_expires_at)
  )
    return { ok: false, code: "preview_expired" };
  try {
    const config = validateJourneyConfiguration(
      deps.configuration,
      scope.data.organization_id,
      candidate.definition.query,
    );
    if (
      config.configuration_version !== preview.configuration_version ||
      config.configuration_version !== manifest.data.configuration_version ||
      stable(config.versions) !== stable(run.data.versions)
    )
      return { ok: false, code: "incompatible_manifest" };
  } catch {
    return { ok: false, code: "invalid_configuration" };
  }
  return { ok: true, state: "validated_candidate", authorization: "not_evaluated", candidate };
}
