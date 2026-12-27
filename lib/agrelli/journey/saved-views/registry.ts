import { z } from "zod";
import { ANALYTICS_CONTRACT_VERSION, analyticsVersionsSchema } from "../analytics/contract";
import { JOURNEY_RETAINED_VERSIONS } from "../analytics/configuration-contract";
import { SAVED_VIEW_CONTRACT_VERSION } from "./contract";

/** Registro estático do servidor. Não é agente comercial nem registro dinâmico. */
export const JOURNEY_ASSISTANT_EXECUTOR = "journey_assistant" as const;
export const JOURNEY_ASSISTANT_EXECUTOR_VERSION = "journey.assistant.v1" as const;
const entry = Object.freeze({
  executor: JOURNEY_ASSISTANT_EXECUTOR,
  executor_version: JOURNEY_ASSISTANT_EXECUTOR_VERSION,
  saved_view_contract: SAVED_VIEW_CONTRACT_VERSION,
  analytics_contract: ANALYTICS_CONTRACT_VERSION,
  versions: Object.freeze({ ...JOURNEY_RETAINED_VERSIONS }),
  compatibility: "validation_only" as const,
  promotion: "unavailable" as const,
  grant: "not_evaluated" as const,
});
export function journeyAssistantRegistry() {
  return entry;
}
const compatibilitySchema = z.strictObject({
  executor: z.literal(JOURNEY_ASSISTANT_EXECUTOR),
  executor_version: z.literal(JOURNEY_ASSISTANT_EXECUTOR_VERSION),
  saved_view_contract: z.literal(SAVED_VIEW_CONTRACT_VERSION),
  analytics_contract: z.literal(ANALYTICS_CONTRACT_VERSION),
  versions: analyticsVersionsSchema,
});
/** Compatibilidade estrutural, não promoção ou concessão. Retenção é validada
 * pelo contrato T05/validador; o registro não estabelece uma retenção global. */
export function validateJourneyAssistantCompatibility(raw: unknown) {
  const parsed = compatibilitySchema.safeParse(raw);
  if (
    !parsed.success ||
    Object.entries(entry.versions).some(
      ([key, value]) =>
        parsed.data.versions[key as keyof typeof JOURNEY_RETAINED_VERSIONS] !== value,
    )
  )
    return { ok: false as const, code: "incompatible_registry" as const };
  return {
    ok: true as const,
    compatibility: "validated" as const,
    promotion: "unavailable" as const,
    grant: "not_evaluated" as const,
  };
}
/** T10/performance ainda pendentes. Sem argumento para promover via JSON.
 * Futuro manifesto efetivo requer alteração revisada do registro servidor. */
export function resolveSavedViewApplicationManifest(): null {
  return null;
}
