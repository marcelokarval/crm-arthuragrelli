export type FingerprintApiFormat = "v3" | "v4" | "unknown";
export type ObservationGroup =
  | "event"
  | "identity"
  | "device"
  | "network"
  | "geo"
  | "signals"
  | "velocity"
  | "providerSeen"
  | "contextClaims"
  | "identifierClaims";
export type ValuePolicy =
  | "boolean"
  | "number"
  | "restricted"
  | "reference"
  | "clock"
  | "sdk_platform"
  | "version"
  | "source"
  | "probability"
  | "device"
  | "os"
  | "browser"
  | "country_code"
  | "subdivision_code"
  | "asn_type"
  | "asn"
  | "timezone"
  | "nonnegative"
  | "nonnegative_integer"
  | "empty_object"
  | "bot"
  | "confidence"
  | "proxy_type"
  | "percentile_bucket";

export interface CatalogField {
  apiFormat: "v3" | "v4";
  schemaPath: string;
  group: ObservationGroup;
  field: string;
  policy: ValuePolicy;
  observedTypes: readonly string[];
}

export type Availability =
  "absent" | "null" | "available" | "empty_object" | "empty_array" | "provider_error" | "invalid";
export type CoverageDisposition = "projected" | "restricted" | "pending";

/** Nenhum texto livre externo é um value. Referências devem ser HMAC SHA-256. */
export interface FieldObservation {
  field: string;
  sourcePath: string;
  schemaPath: string;
  availability: Availability;
  value?: string | number | boolean | null;
  reference?: string;
  rawPointer?: string;
  unit?: "milliseconds" | "iso8601" | "seconds" | "count" | "kilometers";
  scope?: "global" | "subscription" | "provider" | "visitor" | "ip" | "linked_id";
  windowSeconds?: 300 | 3600 | 86400;
  trust?: "client_declared" | "provider_observed";
  // False móvel no envelope web conserva valor e não prova análise móvel.
  applicability: "unknown";
  errorPointer?: string;
}

export type ObservationFields = Record<string, FieldObservation[]>;
export interface CoverageEntry {
  sourcePath: string;
  schemaPath: string;
  rawPointer?: string;
  rawPointerReference?: string;
  observedType: string;
  disposition: CoverageDisposition;
  reason?:
    | "unknown_path"
    | "unsupported_type"
    | "invalid_value"
    | "restricted_value"
    | "unknown_label"
    | "reference_failed";
}
export interface ExtractionCoverage {
  entries: CoverageEntry[];
  observedPaths: number;
  projectedPaths: number;
  restrictedPaths: number;
  pendingPaths: number;
  absentCatalogPaths: string[];
  schemaDrift: boolean;
  // Extração não é captura dos bytes HTTP e não constitui validação de ingresso.
  bodyFidelity: "semantic_json";
}

export type ExtractedFingerprint360 = Record<ObservationGroup, ObservationFields> & {
  contractVersion: "fingerprint.extract.360.v1";
  apiFormat: FingerprintApiFormat;
  coverage: ExtractionCoverage;
  conflicts: { field: string; sourcePaths: string[]; kind: "identifier" | "clock" }[];
  limitations: readonly [
    "technical_identity_not_person",
    "provider_event_not_visit",
    "geolocation_approximate",
    "ingress_authentication_not_verified",
  ];
};

export interface ExtractFingerprint360Options {
  /** Chamador inclui tenant + conexão + domínio no HMAC; retorno obrigatório hex64. */
  reference: (kind: string, value: string) => string;
}
