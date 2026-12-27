import { z } from "zod";
import { FINGERPRINT_360_CATALOG } from "./catalog";
import type {
  CatalogField,
  CoverageEntry,
  ExtractedFingerprint360,
  ExtractFingerprint360Options,
  FieldObservation,
  FingerprintApiFormat,
  ObservationGroup,
  ObservationFields,
} from "./types";
export type * from "./types";

const groups: ObservationGroup[] = [
  "event",
  "identity",
  "device",
  "network",
  "geo",
  "signals",
  "velocity",
  "providerSeen",
  "contextClaims",
  "identifierClaims",
];
const vocabularies = {
  device: ["iphone", "ipad", "android", "desktop"],
  os: ["ios", "android", "windows", "mac os x", "macos", "linux", "chrome os"],
  browser: [
    "facebook",
    "instagram",
    "chrome",
    "safari",
    "mobile safari",
    "firefox",
    "edge",
    "samsung internet",
    "tiktok",
    "opera",
  ],
  sdk_platform: ["js", "web", "ios", "android"],
  source: ["device", "edge"],
  asn_type: ["hosting", "isp", "residential", "business", "education", "government"],
  bot: ["notdetected", "not_detected", "good", "bad"],
  confidence: ["low", "medium", "high"],
  proxy_type: ["residential", "data_center", "datacenter", "public", "private"],
  percentile_bucket: ["<1", "1-5", "5-10", "10-50", "50-90", "90-95", "95-99", ">99"],
} as const;

function object(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
  );
}
function own(value: unknown, key: string): unknown {
  if (!object(value)) return undefined;
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  return descriptor && "value" in descriptor ? descriptor.value : undefined;
}
function has(value: unknown, key: string): boolean {
  return object(value) && Object.hasOwn(value, key);
}
function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (object(value)) return "object";
  return typeof value;
}
function pointer(segments: readonly string[]): string {
  return segments.length
    ? "/" + segments.map((s) => s.replace(/~/g, "~0").replace(/\//g, "~1")).join("/")
    : "";
}
function knownTypes(field: CatalogField, value: unknown): boolean {
  // null é disponibilidade explícita, mesmo quando ausente do corpus medido.
  if (value === null) return true;
  if (field.policy === "probability") return typeof value === "number" && Number.isFinite(value);
  return field.observedTypes.some(
    (type) =>
      (type === "str" && typeof value === "string") ||
      (type === "bool" && typeof value === "boolean") ||
      (["int", "float"].includes(type) &&
        typeof value === "number" &&
        Number.isFinite(value) &&
        (type === "float" || Number.isSafeInteger(value))) ||
      (type === "dict" && object(value)),
  );
}

function descriptors(api: FingerprintApiFormat): CatalogField[] {
  if (api === "unknown") return [];
  const result = FINGERPRINT_360_CATALOG.filter((f) => f.apiFormat === api).map((f) => ({ ...f }));
  // Mesmo contrato de IP Info, mantendo ambas famílias em vez de escolher v4 || v6.
  result.push(
    ...result
      .filter((f) => f.schemaPath.includes(".v4."))
      .map((f) => ({
        ...f,
        schemaPath: f.schemaPath.replace(".v4.", ".v6."),
        field: f.field.replace(/^v4\./, "v6."),
      })),
  );
  if (api === "v4") {
    result.push({
      apiFormat: api,
      schemaPath: "identification.last_seen_at",
      group: "providerSeen",
      field: "last_seen_at",
      policy: "clock",
      observedTypes: ["int"],
    });
    const mobile: Record<string, string> = {
      cloned_app: "cloned_app",
      emulator: "emulator",
      frida: "frida",
      jailbroken: "jailbroken",
      location_spoofing: "location_spoofing",
      mitm_attack: "mitm_attack",
      root_apps: "root_apps",
    };
    for (const [path, field] of Object.entries(mobile))
      result.push({
        apiFormat: api,
        schemaPath: path,
        group: "signals",
        field,
        policy: "boolean",
        observedTypes: ["bool"],
      });
  }
  return result;
}

/**
 * Extração pura. Entrada deve ser JSON decodificado; não autentica webhook, não grava raw,
 * não cria chegada nem promove pessoa. Toda referência recebe o domínio do campo.
 */
export function extractFingerprint360(
  payload: unknown,
  opts: ExtractFingerprint360Options,
): ExtractedFingerprint360 {
  const api: FingerprintApiFormat = has(payload, "event_id")
    ? "v4"
    : has(payload, "products")
      ? "v3"
      : "unknown";
  const fields = descriptors(api);
  const byPath = new Map(fields.map((f) => [f.schemaPath, f]));
  const entries: CoverageEntry[] = [];
  const output = Object.fromEntries(
    groups.map((group) => [group, Object.create(null) as ObservationFields]),
  ) as Record<ObservationGroup, ObservationFields>;
  const visited = new Set<string>();
  const ancestorObjects = new Set<object>();
  const ref = (kind: string, value: string): string => {
    let result: unknown;
    try {
      result = opts.reference(kind, value);
    } catch {
      throw new Error("fingerprint_360_reference_failed");
    }
    if (typeof result !== "string" || !/^[a-f0-9]{64}$/.test(result))
      throw new Error("fingerprint_360_reference_must_be_hmac_sha256");
    return result;
  };
  const add = (group: ObservationGroup, observation: FieldObservation) => {
    (output[group][observation.field] ??= []).push(observation);
  };
  function emit(value: unknown, segments: string[], schemaPath: string) {
    if (entries.length >= 10000) throw new Error("fingerprint_360_payload_too_large");
    const exact = byPath.get(schemaPath);
    const descendants = exact
      ? []
      : fields.filter(
          (f) =>
            f.schemaPath.startsWith(schemaPath + ".") || f.schemaPath.startsWith(schemaPath + "[]"),
        );
    const container =
      !exact && descendants.length > 0 && (value === null || object(value) || Array.isArray(value));
    const descendant = descendants[0];
    const field: CatalogField | undefined =
      exact ??
      (container && descendant
        ? {
            ...descendant,
            schemaPath,
            field: descendant.field.split(".").slice(0, -1).join(".") || "container",
            policy: "empty_object" as const,
          }
        : undefined);
    const rawPath = pointer(segments);
    if (!field) {
      // Chaves desconhecidas também podem conter PII. Só o raw privado conserva o ponteiro.
      const opaquePointer = ref("raw_pointer", rawPath);
      entries.push({
        sourcePath: "/unknown/" + opaquePointer,
        schemaPath: "unknown:" + ref("schema_path", schemaPath),
        rawPointerReference: opaquePointer,
        observedType: typeOf(value),
        disposition: "pending",
        reason: "unknown_path",
      });
      return;
    }
    visited.add(schemaPath);
    const coverage: CoverageEntry = {
      sourcePath: rawPath,
      schemaPath,
      rawPointer: rawPath,
      observedType: typeOf(value),
      disposition: "projected",
    };
    const observation: FieldObservation = {
      field: field.field,
      sourcePath: rawPath,
      schemaPath,
      rawPointer: rawPath,
      availability: "available",
      applicability: "unknown",
      trust: ["contextClaims", "identifierClaims"].includes(field.group)
        ? "client_declared"
        : "provider_observed",
    };
    let projected: string | number | boolean | undefined;
    let valid = true;
    let restricted = false;
    if (value === null) {
      observation.availability = "null";
      observation.value = null;
    } else if (Array.isArray(value) && value.length === 0) {
      observation.availability = "empty_array";
      valid = container;
    } else if (object(value) && Object.keys(value).length === 0) {
      observation.availability = "empty_object";
      valid = container || knownTypes(field, value);
    } else if (!knownTypes(field, value)) valid = false;
    else {
      switch (field.policy) {
        case "boolean":
          valid = typeof value === "boolean";
          if (valid) projected = value as boolean;
          break;
        case "number":
          valid = typeof value === "number" && Number.isFinite(value);
          if (valid) projected = value as number;
          break;
        case "nonnegative":
        case "nonnegative_integer":
        case "probability":
          valid =
            typeof value === "number" &&
            Number.isFinite(value) &&
            value >= 0 &&
            (field.policy !== "probability" || value <= 1) &&
            (field.policy !== "nonnegative_integer" || Number.isSafeInteger(value));
          if (valid) projected = value as number;
          break;
        case "clock":
          if (typeof value === "number") {
            valid = Number.isSafeInteger(value) && value >= 0 && value <= 8_640_000_000_000_000;
            if (valid) {
              projected = value;
              if (field.field !== "factory_reset.timestamp") observation.unit = "milliseconds";
            }
          } else {
            valid = typeof value === "string" && z.iso.datetime().safeParse(value).success;
            if (valid) {
              projected = value as string;
              observation.unit = "iso8601";
            }
          }
          break;
        case "version":
          valid = typeof value === "string" && /^v?\d{1,4}(?:\.\d{1,4}){0,3}$/.test(value);
          if (valid) projected = value as string;
          break;
        case "country_code":
        case "subdivision_code":
          valid =
            typeof value === "string" &&
            (field.policy === "country_code"
              ? /^[A-Z]{2}$/
              : /^[A-Z]{1,3}(?:-[A-Z0-9]{1,3})?$/
            ).test(value.trim().toUpperCase());
          if (valid) projected = (value as string).trim().toUpperCase();
          else if (typeof value === "string") {
            valid = true;
            restricted = true;
            coverage.reason = "unknown_label";
          }
          break;
        case "asn":
          valid = typeof value === "string" && /^\d{1,10}$/.test(value);
          if (valid) projected = value as string;
          break;
        case "timezone":
          valid = typeof value === "string" && value.length <= 80;
          if (valid) {
            try {
              projected = new Intl.DateTimeFormat("en", {
                timeZone: value as string,
              }).resolvedOptions().timeZone;
            } catch {
              restricted = true;
            }
          }
          break;
        case "restricted":
        case "reference":
          restricted = true;
          break;
        case "empty_object":
          valid = false;
          break;
        default: {
          const vocabulary = vocabularies[field.policy];
          const label = typeof value === "string" ? value.trim().toLowerCase() : "";
          if ((vocabulary as readonly string[]).includes(label))
            projected = field.policy === "bot" && label === "notdetected" ? "not_detected" : label;
          else {
            restricted = true;
            coverage.reason = "unknown_label";
          }
        }
      }
    }
    if (!valid) {
      observation.availability = "invalid";
      coverage.disposition = "pending";
      coverage.reason = knownTypes(field, value) ? "invalid_value" : "unsupported_type";
    } else if (restricted) {
      coverage.disposition = "restricted";
      coverage.reason ??= "restricted_value";
      if (["string", "number", "boolean"].includes(typeof value)) {
        const kind =
          field.group === "event" && ["id", "bot.id"].includes(field.field)
            ? "provider_request"
            : field.group === "identity" && field.field === "visitor_id"
              ? "fpjs_visitor"
              : field.group === "identity" && field.field === "environment_id"
                ? "provider_environment"
                : field.group === "identifierClaims"
                  ? field.field
                  : field.group + ":" + field.field;
        // O chamador escopa por conexão/environment confiáveis. Uma claim opcional
        // do payload não pode fragmentar a identidade ao mudar de representação.
        observation.reference = ref(kind, String(value));
      }
    }
    if (projected !== undefined) observation.value = projected;
    if (field.group === "providerSeen")
      observation.scope =
        api === "v4" ? "provider" : field.field.endsWith("global") ? "global" : "subscription";
    if (field.group === "velocity") {
      observation.scope = field.field.startsWith("ip_events.")
        ? "ip"
        : field.field.includes("_by_linked_id.")
          ? "linked_id"
          : "visitor";
      observation.windowSeconds = field.field.endsWith("5_minutes")
        ? 300
        : field.field.endsWith("1_hour")
          ? 3600
          : 86400;
      observation.unit = "count";
    }
    if (field.field.endsWith("accuracy_radius")) observation.unit = "kilometers";
    if (api === "v3" && segments[0] === "products" && segments[1]) {
      const product = own(own(payload, "products"), segments[1]);
      // Presença é explícita: error:false/0/null não é descartado por Boolean(error).
      if (has(product, "error")) {
        observation.availability = "provider_error";
        observation.errorPointer = pointer(segments.slice(0, 2).concat("error"));
      }
    }
    entries.push(coverage);
    add(field.group, observation);
  }
  function walk(value: unknown, segments: string[], schemaPath: string) {
    if (segments.length > 64) throw new Error("fingerprint_360_payload_too_deep");
    if (Array.isArray(value) || object(value)) {
      if (ancestorObjects.has(value)) throw new Error("fingerprint_360_payload_cycle");
      ancestorObjects.add(value);
      if (Array.isArray(value)) {
        if (value.length > 10000) throw new Error("fingerprint_360_payload_too_large");
        if (value.length === 0) emit(value, segments, schemaPath);
        else {
          for (let index = 0; index < value.length; index++) {
            // Não invocar getters de um unknown recebido como objeto JavaScript.
            const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
            const item = descriptor && "value" in descriptor ? descriptor.value : undefined;
            walk(item, segments.concat(String(index)), schemaPath + "[]");
          }
        }
      } else {
        const keys = Object.keys(value);
        if (keys.length === 0) emit(value, segments, schemaPath);
        for (const key of keys) {
          const schemaKey = /[.\[\]]/.test(key) ? "unknown-key:" + ref("schema_key", key) : key;
          walk(
            own(value, key),
            segments.concat(key),
            schemaPath ? schemaPath + "." + schemaKey : schemaKey,
          );
        }
      }
      ancestorObjects.delete(value);
    } else emit(value, segments, schemaPath);
  }
  walk(payload, [], "");
  const absent = fields.filter(
    (f) =>
      FINGERPRINT_360_CATALOG.some((c) => c.apiFormat === api && c.schemaPath === f.schemaPath) &&
      !visited.has(f.schemaPath),
  );
  for (const field of absent) {
    const observation: FieldObservation = {
      field: field.field,
      sourcePath: pointer(field.schemaPath.replace(/\[\]/g, ".*").split(".")),
      schemaPath: field.schemaPath,
      availability: "absent",
      applicability: "unknown",
    };
    if (api === "v3") {
      const productName = /^products\.([^.]+)\./.exec(field.schemaPath)?.[1];
      if (productName && has(own(own(payload, "products"), productName), "error")) {
        observation.availability = "provider_error";
        observation.errorPointer = pointer(["products", productName, "error"]);
      }
    }
    add(field.group, observation);
  }
  const conflicts: ExtractedFingerprint360["conflicts"] = [];
  const identifier =
    output.event.id?.filter((o) => o.reference && o.availability === "available") ?? [];
  const botIdentifier =
    output.event["bot.id"]?.filter((o) => o.reference && o.availability === "available") ?? [];
  const mainIdentifier = identifier[0];
  if (mainIdentifier && botIdentifier.some((o) => o.reference !== mainIdentifier.reference))
    conflicts.push({
      field: "event.id",
      sourcePaths: [...identifier, ...botIdentifier].map((o) => o.sourcePath),
      kind: "identifier",
    });
  const time = firstAvailableScalar(output.event, "time");
  const timestamp = firstAvailableScalar(output.event, "timestamp");
  if (
    typeof time === "string" &&
    typeof timestamp === "number" &&
    Math.floor(Date.parse(time) / 1000) !== Math.floor(timestamp / 1000)
  )
    conflicts.push({
      field: "event.timestamp",
      sourcePaths: [...(output.event.time ?? []), ...(output.event.timestamp ?? [])]
        .filter((o) => o.availability === "available")
        .map((o) => o.sourcePath),
      kind: "clock",
    });
  const botTime = firstAvailableScalar(output.event, "bot.time");
  const primaryClock =
    typeof timestamp === "number"
      ? timestamp
      : typeof time === "string"
        ? Date.parse(time)
        : undefined;
  if (
    typeof botTime === "string" &&
    primaryClock !== undefined &&
    Math.floor(Date.parse(botTime) / 1000) !== Math.floor(primaryClock / 1000)
  ) {
    conflicts.push({
      field: "event.timestamp",
      sourcePaths: [
        ...(output.event["bot.time"] ?? []),
        ...(output.event.time ?? []),
        ...(output.event.timestamp ?? []),
      ]
        .filter((o) => o.availability === "available")
        .map((o) => o.sourcePath),
      kind: "clock",
    });
  }
  return {
    ...output,
    contractVersion: "fingerprint.extract.360.v1",
    apiFormat: api,
    conflicts,
    coverage: {
      entries,
      observedPaths: entries.length,
      projectedPaths: entries.filter((e) => e.disposition === "projected").length,
      restrictedPaths: entries.filter((e) => e.disposition === "restricted").length,
      pendingPaths: entries.filter((e) => e.disposition === "pending").length,
      absentCatalogPaths: absent.map((f) => f.schemaPath),
      schemaDrift: entries.some((e) => e.disposition === "pending"),
      bodyFidelity: "semantic_json",
    },
    limitations: [
      "technical_identity_not_person",
      "provider_event_not_visit",
      "geolocation_approximate",
      "ingress_authentication_not_verified",
    ],
  };
}

/** Não usa truthiness; aliases conflitantes falham fechados sem escolher pela ordem. */
export function firstAvailableScalar(
  fields: ObservationFields,
  field: string,
): string | number | boolean | null | undefined {
  const observations = fields[field] ?? [];
  const values = observations
    .filter((o) => o.availability === "available" && o.value !== undefined)
    .map((o) => o.value);
  const unique = new Set(values);
  return unique.size > 1
    ? undefined
    : values.length
      ? values[0]
      : observations.some((o) => o.availability === "null")
        ? null
        : undefined;
}

export function firstAvailableReference(
  fields: ObservationFields,
  field: string,
): string | undefined {
  const references =
    fields[field]
      ?.filter((o) => o.availability === "available" && o.reference)
      .map((o) => o.reference) ?? [];
  return new Set(references).size > 1 ? undefined : references[0];
}

/** Evento técnico apenas. A resolução não demonstra uma chegada/visita. */
export function resolveFingerprint360Event(extracted: ExtractedFingerprint360): {
  eventReference: string;
  visitorReference: string | null;
  occurredAt: string | null;
} {
  if (extracted.conflicts.length) throw new Error("fingerprint_360_event_conflict");
  const eventReference = firstAvailableReference(extracted.event, "id");
  if (!eventReference) throw new Error("fingerprint_360_event_reference_missing");
  if (
    [...(extracted.event.timestamp ?? []), ...(extracted.event.time ?? [])].some(
      (o) => o.availability === "invalid",
    )
  )
    throw new Error("fingerprint_360_event_clock_invalid");
  const timestamp = firstAvailableScalar(extracted.event, "timestamp");
  const time = firstAvailableScalar(extracted.event, "time");
  const occurredAt =
    typeof timestamp === "number"
      ? new Date(timestamp).toISOString()
      : typeof time === "string"
        ? time
        : null;
  return {
    eventReference,
    visitorReference: firstAvailableReference(extracted.identity, "visitor_id") ?? null,
    occurredAt,
  };
}
