import {
  analyticsQuerySchema,
  type AnalyticsFilterGroup,
  type AnalyticsQuery,
} from "@/lib/agrelli/journey/analytics/contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "@/lib/agrelli/journey/analytics/investigator-contract";
import type { AnalyticsCampaignOption } from "./types";

export type FilterField = AnalyticsFilterGroup["predicates"][number]["field"];
export type PredicateDraft = {
  field: FilterField;
  operator: "eq" | "gte" | "lte" | "state";
  value: string;
};
export type FilterGroupDraft = {
  scope: AnalyticsFilterGroup["scope"];
  predicates: PredicateDraft[];
};
export const FILTER_FIELDS = ANALYTICS_INVESTIGATOR_CATALOG.fields.filter(
  (field) => field.disposition === "filterable",
);
export const campaignOptionKey = (option: AnalyticsCampaignOption) =>
  `${option.reference}:${option.key_version}`;
export function permittedCampaignOptions(
  options: readonly AnalyticsCampaignOption[],
  query: AnalyticsQuery,
  organizationId: string,
) {
  return options.filter(
    (option) =>
      option.namespace.organization_id === organizationId &&
      option.namespace.connection_id === query.connection_id &&
      option.namespace.domain === "arrival_campaign" &&
      option.provenance === "client_declared",
  );
}
export function queryFilterDrafts(query: AnalyticsQuery): FilterGroupDraft[] {
  return query.filters.map((group) => ({
    scope: group.scope,
    predicates: group.predicates.map((predicate) => ({
      field: predicate.field,
      operator: predicate.operator,
      value:
        predicate.field === "campaign.reference" && predicate.operator === "eq"
          ? `${predicate.value}:${predicate.key_version}`
          : String(predicate.value),
    })),
  }));
}
export const newPredicateDraft = (): PredicateDraft => ({
  field: "device.device",
  operator: "eq",
  value: "",
});

/** Validação UX por schema canônico; não resolve autoridade/catálogos no servidor. */
export function filterDraftQuery(
  query: AnalyticsQuery,
  groups: FilterGroupDraft[],
  options: readonly AnalyticsCampaignOption[],
  organizationId: string,
): AnalyticsQuery | null {
  const allowed = permittedCampaignOptions(options, query, organizationId);
  const filters = groups.map((group) => ({
    scope: group.scope,
    correlation: "same_arrival_snapshot" as const,
    predicates: group.predicates.map((draft) => {
      if (draft.operator === "state")
        return { field: draft.field, operator: draft.operator, value: draft.value };
      if (draft.field === "campaign.reference") {
        const selected = allowed.find((option) => campaignOptionKey(option) === draft.value);
        return selected
          ? {
              field: draft.field,
              operator: draft.operator,
              value: selected.reference,
              key_version: selected.key_version,
              provenance: selected.provenance,
            }
          : { field: draft.field, operator: draft.operator, value: "" };
      }
      const value =
        draft.field === "signal.vpn"
          ? draft.value === "true"
            ? true
            : draft.value === "false"
              ? false
              : undefined
          : draft.field === "identity.confidence.score"
            ? draft.value.trim() === ""
              ? undefined
              : Number(draft.value)
            : draft.value;
      return { field: draft.field, operator: draft.operator, value };
    }),
  }));
  const parsed = analyticsQuerySchema.safeParse({ ...query, filters });
  return parsed.success ? parsed.data : null;
}
