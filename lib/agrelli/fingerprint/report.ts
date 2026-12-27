import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export const fingerprintQueryShape = {
  from: z.string().datetime({ offset: true }),
  to: z.string().datetime({ offset: true }),
  limit: z.number().int().min(1).max(100).default(25),
};
export const fingerprintQuery = z.object(fingerprintQueryShape).strict().refine(
  value => Date.parse(value.to) > Date.parse(value.from) && Date.parse(value.to) - Date.parse(value.from) <= 31 * 86400000,
  "fingerprint_window_invalid",
);

/** Tenant deve vir da sessão/ctx MCP, nunca dos argumentos do modelo. */
export async function readFingerprintReport(client: SupabaseClient<Database>, organizationId: string, input: unknown) {
  const org = z.string().uuid().parse(organizationId);
  const query = fingerprintQuery.parse(input);
  const { data, error } = await client.rpc("agrelli_fingerprint_report_v1", {
    p_org: org, p_from: query.from, p_to: query.to, p_limit: query.limit,
  });
  if (error) throw new Error("fingerprint_report_unavailable");
  const parsed = fingerprintReportSchema.safeParse(data);
  if (!parsed.success) throw new Error("fingerprint_report_invalid");
  return parsed.data;
}

const state = z.enum(["available", "not_returned", "provider_error", "invalid"]);
const signalCode = z.enum(["bot", "vpn", "proxy", "incognito", "tampering", "privacy_settings", "virtual_machine", "high_activity", "developer_tools", "rare_device", "suspect_score", "tor", "email_spam", "attack_source"]);
const signalValue = z.union([z.boolean(), z.number().int().nonnegative(), z.enum(["not_detected", "good", "bad"]), z.null()]);
const signal = z.object({ code: signalCode, state, value: signalValue, details: z.object({
  confidence: z.enum(["low", "medium", "high"]).nullable().optional(), ml_score: z.number().min(0).max(1).nullable().optional(),
}).optional() });
const origin = z.enum(["conflict", "client_tag_path", "client_tag_url", "provider_event_url", "unknown"]);
const quality = z.enum(["known", "hashed"]);
const timestamp = z.string().datetime({ offset: true });
const seen = z.object({ global: timestamp.nullable().optional(), subscription: timestamp.nullable().optional(), provider: timestamp.nullable().optional() });
const version = z.string().regex(/^v?\d{1,4}(?:\.\d{1,4}){0,3}$/).nullable().optional();
export const fingerprintReportSchema = z.object({
  contract_version: z.literal("fingerprint.report.v1"),
  unit: z.literal("fingerprint_event"),
  as_of: timestamp,
  window: z.object({ from: timestamp, to: timestamp, end_exclusive: z.literal(true) }),
  ordering: z.literal("latest_received_snapshot"),
  limitations: z.array(z.enum(["technical_identity_not_person", "provider_event_not_visit", "geolocation_approximate"])),
  signals: z.array(z.object({ code: signalCode, state, value: signalValue, count: z.number().int().nonnegative() })),
  metrics: z.object({ events: z.number().int().nonnegative(), technical_identifiers: z.number().int().nonnegative() }),
  items_truncated: z.boolean(),
  metrics_complete: z.literal(true),
  items: z.array(z.object({
    event_id: z.string().uuid(), snapshot_id: z.string().uuid(), occurred_at: timestamp, received_at: timestamp,
    signals: z.array(signal).max(14),
    velocity: z.array(z.object({ metric: z.enum(["distinct_ip", "distinct_linked_id", "distinct_country", "events", "ip_events", "distinct_ip_by_linked_id", "distinct_visitor_id_by_linked_id"]), scope: z.enum(["visitor", "ip", "linked_id"]), window_seconds: z.union([z.literal(300),z.literal(3600),z.literal(86400)]), state, value: z.number().int().nonnegative().nullable() })).max(21),
    identity: z.object({ confidence: z.number().min(0).max(1).nullable().optional(), confidence_version: version, visitor_found: z.boolean().nullable().optional(), replayed: z.boolean().nullable().optional(), provider_seen: z.object({ first: seen, last: seen }).optional() }).nullable().optional(),
    network: z.object({ asn_type: z.enum(["hosting","isp","residential","business","education","government"]).nullable().optional(), datacenter: z.boolean().nullable().optional() }).nullable().optional(),
    attribution: z.object({ values: z.object({
      utm_source: z.string().regex(/^(meta|facebook|instagram|google|youtube|direct|organic|referral|source-[a-f0-9]{24})$/).optional(),
      utm_medium: z.string().regex(/^(paid|paid_social|cpc|organic|social|email|referral|none|medium-[a-f0-9]{24})$/).optional(),
      utm_campaign: z.string().regex(/^campaign-[a-f0-9]{24}$/).optional(),
      utm_content: z.string().regex(/^creative-[a-f0-9]{24}$/).optional(),
      utm_term: z.string().regex(/^term-[a-f0-9]{24}$/).optional(),
      utm_id: z.string().regex(/^utm-[a-f0-9]{24}$/).optional(),
      utm_source_quality: quality.optional(), utm_medium_quality: quality.optional(),
      utm_campaign_quality: quality.optional(), utm_content_quality: quality.optional(),
      utm_term_quality: quality.optional(), utm_id_quality: quality.optional(),
    }), source: origin.optional(), trust: z.literal("client_declared") }).nullable().optional(),
    page: z.object({ path: z.string().max(512).nullable().optional(), source: origin.optional(), quality: z.enum(["conflict", "coherent", "unknown"]).optional() }).nullable().optional(),
    device: z.object({ model: z.string().max(80).nullable().optional(), os: z.string().max(80).nullable().optional(), browser: z.string().max(80).nullable().optional(), os_version: version, browser_version: version }).nullable().optional(),
    location: z.object({ country: z.string().max(2).nullable().optional(), subdivision: z.string().max(8).nullable().optional() }).nullable().optional(),
  })).max(100),
});
export type FingerprintReport = z.infer<typeof fingerprintReportSchema>;
