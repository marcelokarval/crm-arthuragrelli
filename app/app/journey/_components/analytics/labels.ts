import type {
  AnalyticsEvidenceItem,
  AnalyticsFilterGroup,
  AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";
import type { AnalyticsEpisodeFactsItem } from "@/lib/agrelli/journey/analytics/investigator-contract";
import type { Translate } from "./types";
type Predicate = AnalyticsFilterGroup["predicates"][number];
type Observation = Extract<AnalyticsEpisodeFactsItem, { kind: "observation" }>;
type Association = Extract<AnalyticsEpisodeFactsItem, { kind: "association" }>;
type Scalar<F extends Observation["field_id"]> =
  Extract<
    Extract<Observation, { field_id: F }>["data"],
    { availability: "available"; value: unknown }
  > extends { value: infer V }
    ? V
    : never;

export const REASON_LABELS = {
  missing_identity: "Identidade técnica ausente",
  ambiguous_identity: "Identidade técnica ambígua",
  unresolved_page: "Página não resolvida",
  ambiguous_page: "Página ambígua",
  missing_clock: "Horário de ocorrência ausente",
  incompatible_clock: "Relógios incompatíveis",
  clock_tie: "Horários de ocorrência empatados",
  incomplete_observation: "Observação incompleta",
  missing_context: "Contexto ausente",
} as const satisfies Record<AnalyticsResult["quality"]["reasons"][number]["reason"], string>;
export const SCOPE_LABELS = {
  entry: "Entrada da coorte",
  target: "Alcance do alvo",
  episode_any: "Contexto no episódio",
} as const satisfies Record<AnalyticsFilterGroup["scope"], string>;
export const FIELD_LABELS = {
  "device.device": "Tipo de dispositivo",
  "signal.bot": "Sinal de bot",
  "signal.vpn": "Sinal de VPN",
  "identity.confidence.score": "Índice de confiança da identidade técnica",
  "campaign.reference": "Referência de campanha",
  "device.os": "Sistema operacional",
} as const satisfies Record<Observation["field_id"], string>;
export const OPERATOR_LABELS = {
  eq: "Igual a",
  gte: "Maior ou igual",
  lte: "Menor ou igual",
  state: "Estado de disponibilidade",
} as const satisfies Record<Predicate["operator"], string>;
export const MATURITY_LABELS = {
  open: "Janela aberta",
  matured: "Janela maturada",
} as const satisfies Record<AnalyticsEvidenceItem["state"]["maturity"], string>;
export const REACH_LABELS = {
  reached: "Alvo alcançado",
  not_observed: "Sem alcance observado",
  indeterminate: "Alcance indeterminado",
} as const satisfies Record<AnalyticsEvidenceItem["state"]["reach"], string>;
export const PAGE_STATUS_LABELS = {
  unknown_site: "Site não identificado",
  unknown_page: "Página não identificada",
  ambiguous_page: "Página ambígua",
  resolved: "Página resolvida",
} as const satisfies Record<
  Extract<Association["context"], { state: "present" }>["page_status"],
  string
>;
export const LINEAGE_LABELS = {
  complete: "Linhagem completa",
  partial: "Linhagem parcial",
  unlinked: "Sem vínculo de linhagem",
} as const satisfies Record<Association["lineage"]["state"], string>;
export const AVAILABILITY_LABELS = {
  available: "Disponível na origem",
  absent: "Ausente na origem",
  null: "Valor nulo explícito",
  empty_object: "Objeto vazio",
  empty_array: "Lista vazia",
  provider_error: "Erro do provedor",
  invalid: "Valor inválido",
} as const satisfies Record<Observation["data"]["availability"], string>;
export const APPLICABILITY_LABELS = {
  unknown: "Aplicabilidade desconhecida",
} as const satisfies Record<Observation["applicability"], string>;
export const WITHHELD_LABELS = {
  unknown_label: "Rótulo não reconhecido",
  restricted_value: "Valor restrito",
  reference_version_unavailable: "Versão da referência indisponível",
} as const satisfies Record<
  Extract<Observation["data"], { projection: "withheld" }>["reason"],
  string
>;
export const KNOWLEDGE_LABELS = {
  as_known: "Conforme conhecido no corte",
  corrected: "Conhecimento corrigido",
} as const satisfies Record<AnalyticsResult["run"]["query"]["knowledge_mode"], string>;
export const SOURCE_LABELS = {
  v3: "Resposta do provedor v3",
  v4: "Resposta do provedor v4",
  arrival_context: "Contexto de chegada",
} as const satisfies Record<Observation["source_format"], string>;
export const DEVICE_LABELS = {
  iphone: "iPhone",
  ipad: "iPad",
  android: "Android",
  desktop: "Computador",
} as const satisfies Record<Scalar<"device.device">, string>;
export const BOT_LABELS = {
  notdetected: "Bot não detectado",
  not_detected: "Bot não detectado",
  good: "Bot classificado como bom",
  bad: "Bot classificado como ruim",
} as const satisfies Record<Scalar<"signal.bot">, string>;
export const OS_LABELS = {
  ios: "iOS",
  android: "Android",
  windows: "Windows",
  "mac os x": "Mac OS X",
  macos: "macOS",
  linux: "Linux",
  "chrome os": "Chrome OS",
} as const satisfies Record<Scalar<"device.os">, string>;
export const BOOLEAN_LABELS = { true: "Sim", false: "Não" } as const satisfies Record<
  `${Scalar<"signal.vpn">}`,
  string
>;

/** Somente valores enum recebem copy. Números, referências e rótulos de catálogo são dados. */
export function scalarLabel(
  field: Observation["field_id"],
  value: string | number | boolean,
  t: Translate,
): string {
  if (field === "device.device" && Object.hasOwn(DEVICE_LABELS, String(value)))
    return t(DEVICE_LABELS[value as keyof typeof DEVICE_LABELS]);
  if (field === "signal.bot" && Object.hasOwn(BOT_LABELS, String(value)))
    return t(BOT_LABELS[value as keyof typeof BOT_LABELS]);
  if (field === "device.os" && Object.hasOwn(OS_LABELS, String(value)))
    return t(OS_LABELS[value as keyof typeof OS_LABELS]);
  if (
    field === "signal.vpn" &&
    (value === true || value === false || value === "true" || value === "false")
  )
    return t(BOOLEAN_LABELS[String(value) as keyof typeof BOOLEAN_LABELS]);
  return String(value);
}
