import type { ConversationOptions } from "./analytics-conversation";
import type { ReferencedInvestigationActions } from "./AnalyticsReferencedInvestigation";
import type {
  AnalyticsErrorCode,
  AnalyticsEvidencePage,
  AnalyticsEvidenceRequest,
  AnalyticsQuery,
  AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";
import type { AnalyticsPageLabels } from "@/lib/agrelli/journey/analytics/presentation";
import type {
  AnalyticsEpisodeFactsRequest,
  AnalyticsEpisodeFactsResponse,
} from "@/lib/agrelli/journey/analytics/investigator-contract";

export type Translate = (text: string) => string;
export type AnalyticsSurfaceState =
  | { status: "ready"; result: AnalyticsResult; refreshing?: boolean }
  | { status: "loading" | "empty" | "denied" | "run_expired" }
  | { status: "error"; code: AnalyticsErrorCode };
export type AnalyticsReadResponse<T> =
  { ok: true; value: T } | { ok: false; code: AnalyticsErrorCode };
/** Opções resolvidas por catálogo confiável; não aceitar referência digitada. */
export type AnalyticsCampaignOption = {
  label: string;
  reference: string;
  key_version: string;
  namespace: { organization_id: string; connection_id: string; domain: "arrival_campaign" };
  provenance: "client_declared";
};
export type AnalyticsActions = {
  loadEvidence?: (
    request: AnalyticsEvidenceRequest,
  ) => Promise<AnalyticsReadResponse<AnalyticsEvidencePage>>;
  loadEpisodeFacts?: (
    request: AnalyticsEpisodeFactsRequest,
  ) => Promise<AnalyticsReadResponse<AnalyticsEpisodeFactsResponse>>;
  applyQuery?: (query: AnalyticsQuery) => Promise<void>;
  conversation?: ConversationOptions;
  referenced?: ReferencedInvestigationActions;
  clearFilters?: (query: AnalyticsQuery) => Promise<void>;
  refresh?: () => Promise<void>;
};
export type JourneyAnalyticsProps = {
  state: AnalyticsSurfaceState;
  pageLabels: AnalyticsPageLabels;
  actions?: AnalyticsActions;
  t: Translate;
  locale: string;
  synthetic?: boolean;
  campaignOptions?: readonly AnalyticsCampaignOption[];
};
