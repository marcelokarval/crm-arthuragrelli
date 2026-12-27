import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { FINGERPRINT_360_CATALOG } from "./catalog";

const timestamp = z.string().datetime({ offset: true });
const count = z.number().int().nonnegative();
const reference = z.string().regex(/^[a-f0-9]{64}$/);
const dimension = z.enum([
  "event",
  "identity",
  "device",
  "network",
  "geo",
  "signal",
  "velocity",
  "provider_seen",
  "context_claim",
  "identifier_claim",
]);
const scalar = z.union([z.boolean(), z.number().finite(), z.string().max(128), z.null()]);
const filter = z
  .object({
    dimension,
    field: z
      .string()
      .regex(/^[a-z0-9_.\[\]]+$/)
      .max(100),
    operator: z.enum(["eq", "gte", "lte", "exists", "state"]),
    value: scalar.optional(),
  })
  .strict()
  .superRefine((f, ctx) => {
    const policy = policies.get(`${f.dimension}:${f.field}`);
    if (policy === undefined)
      ctx.addIssue({ code: "custom", message: "unknown_filter_field" });
    if ((f.operator === "gte" || f.operator === "lte") &&
      !["number", "nonnegative", "nonnegative_integer", "probability"].includes(policy ?? ""))
      ctx.addIssue({ code: "custom", message: "numeric_field_required" });
    if (f.operator !== "exists" && f.value === undefined)
      ctx.addIssue({ code: "custom", message: "filter_value_required" });
    if (f.operator === "exists" && f.value !== undefined)
      ctx.addIssue({ code: "custom", message: "existence_filter_has_no_value" });
    if (f.operator === "eq") {
      // A mesma política vale no formulário, REST e MCP. Referências não aceitam
      // o literal original; null é consultado por disponibilidade, não por igualdade.
      const valid = policy === "reference" || policy === "restricted"
        ? reference.safeParse(f.value).success
        : f.value !== undefined && f.value !== null && observationFor(f.dimension).safeParse({
            field: f.field, availability: "available", value: f.value,
          }).success;
      if (!valid) ctx.addIssue({ code: "custom", message: "filter_value_policy_invalid" });
    }
    if ((f.operator === "gte" || f.operator === "lte") && typeof f.value !== "number")
      ctx.addIssue({ code: "custom", message: "numeric_filter_required" });
    if (
      f.operator === "state" &&
      (typeof f.value !== "string" || ![
        "absent",
        "null",
        "available",
        "empty_object",
        "empty_array",
        "provider_error",
        "invalid",
      ].includes(f.value))
    )
      ctx.addIssue({ code: "custom", message: "availability_filter_invalid" });
  });
export const fingerprint360QueryShape = {
  grain: z.enum(["fingerprint_event", "arrival"]).default("fingerprint_event"),
  from: timestamp,
  to: timestamp,
  time_basis: z.enum(["occurred", "received"]).default("occurred"),
  limit: z.number().int().min(1).max(100).default(25),
  offset: z.number().int().min(0).max(10000).default(0),
  filters: z.array(filter).max(10).default([]),
};
export const fingerprint360Query = z
  .object(fingerprint360QueryShape)
  .strict()
  .refine(
    (q) =>
      Date.parse(q.to) > Date.parse(q.from) &&
      Date.parse(q.to) - Date.parse(q.from) <= 31 * 86400000,
    "fingerprint_window_invalid",
  );
export type Fingerprint360Query = z.infer<typeof fingerprint360Query>;

/** REST e formulário usam a mesma validação; parâmetros repetidos falham fechados. */
export function parseFingerprint360Params(params: URLSearchParams) {
  const input: Record<string, unknown> = {};
  for (const [key, value] of params) {
    if (Object.hasOwn(input, key)) return fingerprint360Query.safeParse(null);
    if (key === "limit" || key === "offset") input[key] = Number(value);
    else if (key === "filters") {
      try {
        input[key] = JSON.parse(value);
      } catch {
        return fingerprint360Query.safeParse(null);
      }
    } else input[key] = value;
  }
  return fingerprint360Query.safeParse(input);
}

const groupAliases = {
  signals: "signal",
  providerSeen: "provider_seen",
  contextClaims: "context_claim",
  identifierClaims: "identifier_claim",
} as const;
const normalizedGroup = (group: string) =>
  group in groupAliases ? groupAliases[group as keyof typeof groupAliases] : group;
const policies = new Map(
  FINGERPRINT_360_CATALOG.map((f) => [`${normalizedGroup(f.group)}:${f.field}`, f.policy]),
);
for (const [field, policy] of [...policies])
  if (field.includes(":v4.")) policies.set(field.replace(":v4.", ":v6."), policy);
policies.set("provider_seen:last_seen_at", "clock");
for (const field of [
  "cloned_app",
  "emulator",
  "frida",
  "jailbroken",
  "location_spoofing",
  "mitm_attack",
  "root_apps",
])
  policies.set(`signal:${field}`, "boolean");
const vocabularies: Record<string, readonly string[]> = {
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
};
function observationFor(group: z.infer<typeof dimension>) {
  return z
    .object({
      field: z
        .string()
        .regex(/^[a-z0-9_.\[\]]+$/)
        .max(100),
      availability: z.enum([
        "absent",
        "null",
        "available",
        "empty_object",
        "empty_array",
        "provider_error",
        "invalid",
      ]),
      value: scalar.optional(),
      reference: reference.optional(),
      unit: z.enum(["milliseconds", "iso8601", "seconds", "count", "kilometers"]).optional(),
      scope: z
        .enum(["global", "subscription", "provider", "visitor", "ip", "linked_id"])
        .optional(),
      window_seconds: z.union([z.literal(300), z.literal(3600), z.literal(86400)]).optional(),
      applicability: z.literal("unknown").optional(),
      trust: z.enum(["client_declared", "provider_observed"]).optional(),
    })
    .superRefine((o, ctx) => {
      // Defesa adicional ao DTO: nenhum texto livre conhecido como restrito chega à borda.
      if (o.value === undefined || o.value === null) return;
      const p = policies.get(`${group}:${o.field}`);
      let valid = false;
      if (p && vocabularies[p])
        valid = typeof o.value === "string" && vocabularies[p].includes(o.value);
      else if (p === "boolean") valid = typeof o.value === "boolean";
      else if (["number", "nonnegative", "nonnegative_integer", "probability"].includes(p ?? ""))
        valid = typeof o.value === "number" &&
          (p === "number" || o.value >= 0) &&
          (p !== "probability" || o.value <= 1) &&
          (p !== "nonnegative_integer" || Number.isSafeInteger(o.value));
      else if (p === "asn") valid = typeof o.value === "string" && /^\d{1,10}$/.test(o.value);
      else if (p === "version")
        valid = typeof o.value === "string" && /^v?\d{1,4}(?:\.\d{1,4}){0,3}$/.test(o.value);
      else if (p === "country_code")
        valid = typeof o.value === "string" && /^[A-Z]{2}$/.test(o.value);
      else if (p === "subdivision_code")
        valid = typeof o.value === "string" && /^[A-Z0-9-]{1,8}$/.test(o.value);
      else if (p === "clock")
        valid =
          timestamp.safeParse(o.value).success ||
          (typeof o.value === "number" &&
            Number.isSafeInteger(o.value) &&
            o.value >= 0 &&
            o.value <= 8_640_000_000_000_000);
      else if (p === "timezone" && typeof o.value === "string" && o.value.length <= 80) {
        try {
          valid =
            new Intl.DateTimeFormat("en", { timeZone: o.value }).resolvedOptions().timeZone ===
            o.value;
        } catch {
          /* Zona livre é recusada. */
        }
      }
      if (!valid) ctx.addIssue({ code: "custom", message: "unsafe_observation_value" });
    });
}
const coverage = z
  .object({
    observed_paths: count,
    mapped_paths: count,
    restricted_paths: count,
    pending_paths: count,
  })
  .refine(
    (c) => c.observed_paths === c.mapped_paths + c.restricted_paths + c.pending_paths,
    "coverage_denominator_invalid",
  );
const observations = (group: z.infer<typeof dimension>) =>
  z.array(observationFor(group)).max(1000).default([]);
const generation = z.object({
  id: z.string().uuid(),
  published_at: timestamp,
  source_watermark: timestamp.nullable(),
});
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const dailySummary = z.discriminatedUnion("state", [
  z.object({
    state: z.literal("not_refreshed"),
    timezone: z.literal("UTC"),
    time_basis: z.literal("received"),
    items: z.array(z.never()),
  }),
  z.object({
    state: z.literal("published"),
    timezone: z.literal("UTC"),
    time_basis: z.literal("received"),
    filter_scope: z.literal("all_events_no_segment_filters"),
    generation,
    events: z.array(
      z.object({
        day,
        event_rows: count,
        technical_identifiers: count,
        without_identity: count,
        unknown_time: count,
        pending_paths: count,
        source_watermark: timestamp.nullable(),
      }),
    ),
    arrivals: z.array(
      z.object({
        day,
        arrival_rows: count,
        technical_identifiers: count,
        without_identity: count,
        unknown_time: count,
      }),
    ),
  }),
]);
export const fingerprint360ReportSchema = z.object({
  contract_version: z.literal("fingerprint.explorer.360.v1"),
  grain: z.enum(["fingerprint_event", "arrival"]),
  as_of: timestamp,
  window: z.object({
    from: timestamp,
    to: timestamp,
    time_basis: z.enum(["occurred", "received"]),
    end_exclusive: z.literal(true),
  }),
  metrics: z.object({
    total: count,
    technical_identifiers: count,
    without_identity: count,
    unknown_time: count,
  }),
  coverage,
  projection_mode: z.literal("live").optional(),
  identity_resolution_mode: z.literal("current_knowledge").optional(),
  snapshot_selection_rule: z.literal("latest_accepted_revision_v1").optional(),
  projection_generation: generation.nullable().optional(),
  daily_summary: dailySummary.optional(),
  items_truncated: z.boolean(),
  next_offset: count.nullable(),
  limitations: z.array(
    z.enum([
      "technical_identity_not_person",
      "provider_event_not_visit",
      "geolocation_approximate",
        "ingress_authentication_not_verified",
        "identity_current_knowledge",
    ]),
  ),
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        event_id: z.string().uuid(),
        snapshot_id: z.string().uuid(),
        visitor_reference: reference.nullable(),
        occurred_at: timestamp.nullable(),
        received_at: timestamp,
        connection_id: z.string().uuid(),
        page_path: z
          .string()
          .regex(/^\/[a-zA-Z0-9/_-]*$/)
          .max(256)
          .nullable(),
        dimensions: z
          .object({
            event: observations("event"),
            identity: observations("identity"),
            device: observations("device"),
            network: observations("network"),
            geo: observations("geo"),
            signal: observations("signal"),
            velocity: observations("velocity"),
            provider_seen: observations("provider_seen"),
            context_claim: observations("context_claim"),
            identifier_claim: observations("identifier_claim"),
          })
          .prefault({}),
        coverage,
      }),
    )
    .max(100),
});
export type Fingerprint360Report = z.infer<typeof fingerprint360ReportSchema>;

/** Organização vem da sessão/contexto MCP; DTO elimina raw, ciphertext e chaves desconhecidas. */
export async function readFingerprint360Report(
  client: SupabaseClient<Database>,
  organizationId: string,
  input: unknown,
): Promise<Fingerprint360Report> {
  const org = z.string().uuid().parse(organizationId);
  const query = fingerprint360Query.parse(input);
  const { data, error } = await client.rpc("agrelli_fingerprint_explorer_360_v1", {
    p_org: org,
    p_query: query,
  });
  if (error) throw new Error("fingerprint_360_report_unavailable");
  const result = fingerprint360ReportSchema.safeParse(data);
  if (!result.success) throw new Error("fingerprint_360_report_invalid");
  return result.data;
}

/** Nomes exatos do catálogo do extrator, úteis ao formulário sem prometer filtro livre. */
export const fingerprint360FilterFields = FINGERPRINT_360_CATALOG.filter(
  (f) => !["restricted", "reference", "timezone", "empty_object"].includes(f.policy),
).map((f) => ({
  dimension: f.group in groupAliases ? groupAliases[f.group as keyof typeof groupAliases] : f.group,
  field: f.field,
  policy: f.policy,
}));
