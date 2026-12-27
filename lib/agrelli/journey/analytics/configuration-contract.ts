import { z } from "zod";
import {
  analyticsPageSchema,
  analyticsPolicySchema,
  analyticsTimestampSchema,
  analyticsRetentionPolicySchema,
  analyticsVersionsSchema,
  analyticsPageKey,
} from "./contract";
import { parseUtcMicroseconds } from "./time";
import {
  ANALYTICS_INVESTIGATOR_CATALOG,
  ANALYTICS_INVESTIGATOR_CATALOG_VERSION,
} from "./investigator-contract";
const uuid = z.uuid().toLowerCase();
const version = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/);
const timestamp = analyticsTimestampSchema;

/** Somente configuração resolvida no servidor. Não faz parte da query do cliente.
 * Gaps conhecidos impedem prefixo completo. Ausência de ledger universal não é
 * afirmação de que nunca houve intervenção privilegiada ou navegação perdida.
 */
export const journeyEpisodeFunnelSchema = z.strictObject({
  organization_id: uuid,
  connection_id: uuid,
  funnel_version_id: uuid,
  configuration_version: version,
  analytic_origin: timestamp,
  policy: analyticsPolicySchema,
  entry_pages: z.array(analyticsPageSchema).min(1),
  target_pages: z.tuple([analyticsPageSchema]),
  known_history_gaps: z
    .array(
      z.strictObject({
        from: timestamp,
        to: timestamp.nullable(),
        reason: z.enum(["retention", "suppression", "integrity"]),
      }),
    )
    .superRefine((gaps, ctx) => {
      if (
        gaps.some(
          (g) => g.to !== null && parseUtcMicroseconds(g.to) <= parseUtcMicroseconds(g.from),
        )
      ) {
        ctx.addIssue({ code: "custom", message: "history_gap_invalid" });
      }
    }),
});
export type JourneyEpisodeFunnel = z.infer<typeof journeyEpisodeFunnelSchema>;
const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
      : value,
  );
export const JOURNEY_STORAGE_ENGINE_VERSION = "journey.analytics.retained.v1" as const;
export const JOURNEY_RETAINED_VERSIONS = {
  engine: JOURNEY_STORAGE_ENGINE_VERSION,
  catalog: ANALYTICS_INVESTIGATOR_CATALOG_VERSION,
  page_catalog: "journey.retained-page-catalog.v1",
  page_resolver: "journey.page.resolver.v1",
  identity: "agrelli.fingerprint.360.reference.v1",
  extractor: "journey.retained-extraction-manifest.v1",
  attribution: "journey.retained-attribution.v1",
} as const;
/** Trusted, immutable server configuration. No provisioning endpoint or default policy. */
export const journeyConfigurationSchema = journeyEpisodeFunnelSchema
  .extend({
    retention: analyticsRetentionPolicySchema,
    versions: analyticsVersionsSchema,
    labels: z
      .array(z.strictObject({ page: z.string().min(1), label: z.string().min(1).max(160) }))
      .max(64),
    investigator_catalog: z.custom<typeof ANALYTICS_INVESTIGATOR_CATALOG>(
      (v) => stable(v) === stable(ANALYTICS_INVESTIGATOR_CATALOG),
    ),
  })
  .superRefine((c, ctx) => {
    if (
      Object.entries(JOURNEY_RETAINED_VERSIONS).some(
        ([key, value]) => c.versions[key as keyof typeof JOURNEY_RETAINED_VERSIONS] !== value,
      ) ||
      c.versions.retention !== c.retention.version
    )
      ctx.addIssue({ code: "custom", message: "configuration_version_unsupported" });
    const pages = [...c.entry_pages, ...c.target_pages].map(analyticsPageKey);
    if (
      new Set(c.labels.map((l) => l.page)).size !== c.labels.length ||
      pages.some((p) => !c.labels.some((l) => l.page === p)) ||
      c.labels.some((l) => !pages.includes(l.page))
    )
      ctx.addIssue({ code: "custom", message: "configuration_labels_missing" });
  });
export type JourneyConfiguration = z.infer<typeof journeyConfigurationSchema>;
