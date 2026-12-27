// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { crmFingerprint360Report } from "@/lib/mcp/tools/acquisition-360";
import type { McpContext } from "@/lib/mcp/types";
import { extractFingerprint360 } from "./extract";
import {
  fingerprint360Query,
  fingerprint360ReportSchema,
  parseFingerprint360Params,
  readFingerprint360Report,
} from "./report";

const org = "11111111-1111-4111-8111-111111111111";
const query = { from: "2026-10-01T00:00:00Z", to: "2026-10-02T00:00:00Z" };
const emptyCoverage = { observed_paths: 0, mapped_paths: 0, restricted_paths: 0, pending_paths: 0 };
const report = {
  contract_version: "fingerprint.explorer.360.v1",
  grain: "fingerprint_event",
  as_of: query.to,
  window: { ...query, time_basis: "received", end_exclusive: true },
  metrics: { total: 250, technical_identifiers: 100, without_identity: 10, unknown_time: 1 },
  coverage: emptyCoverage,
  items: [],
  items_truncated: true,
  next_offset: 25,
  limitations: [
    "technical_identity_not_person",
    "provider_event_not_visit",
    "geolocation_approximate",
  ],
};
describe("leitura 360 tenant-scoped", () => {
  it("igualdade valida a política do campo e referências antes do MCP consultar o banco", async () => {
    const rpc = vi.fn();
    const supabase = { rpc } as unknown as SupabaseClient<Database>;
    for (const filter of [
      { dimension: "network", field: "v4.address", operator: "eq", value: "192.0.2.1" },
      { dimension: "network", field: "v4.address", operator: "exists", value: "192.0.2.1" },
      { dimension: "signal", field: "vpn", operator: "eq", value: "false" },
      { dimension: "signal", field: "suspect_score", operator: "eq", value: "0" },
      { dimension: "geo", field: "v4.country_code", operator: "eq", value: "Brazil" },
      { dimension: "signal", field: "vpn", operator: "eq", value: null },
    ]) {
      const input = { ...query, filters: [filter] };
      expect(fingerprint360Query.safeParse(input).success).toBe(false);
      await expect(crmFingerprint360Report.handler(input as never, { organizationId: org, supabase } as McpContext)).rejects.toThrow();
    }
    expect(rpc).not.toHaveBeenCalled();
    for (const filter of [
      { dimension: "network", field: "v4.address", operator: "eq", value: "a".repeat(64) },
      { dimension: "signal", field: "vpn", operator: "eq", value: false },
      { dimension: "signal", field: "suspect_score", operator: "eq", value: 0 },
      { dimension: "geo", field: "v4.country_code", operator: "eq", value: "BR" },
    ]) expect(fingerprint360Query.safeParse({ ...query, filters: [filter] }).success).toBe(true);
  });
  it("não aceita tenant/modelo SQL no input, janelas inválidas, limites e filtros numéricos incompatíveis", () => {
    for (const input of [
      { ...query, organization_id: org },
      { ...query, sql: "select raw" },
      { ...query, to: query.from },
      { ...query, to: "2027-01-01T00:00:00Z" },
      { ...query, limit: 101 },
      { ...query, offset: 10001 },
      { ...query, filters: [{ dimension: "signal", field: "vpn", operator: "gte", value: false }] },
    ])
      expect(fingerprint360Query.safeParse(input).success).toBe(false);
  });
  it("REST não interpreta false como truthy nem aceita parâmetros duplicados", () => {
    const params = new URLSearchParams({
      ...query,
      filters: JSON.stringify([
        { dimension: "signal", field: "vpn", operator: "eq", value: false },
      ]),
    });
    const parsed = parseFingerprint360Params(params);
    expect(parsed.success && parsed.data.filters[0]?.value).toBe(false);
    params.append("from", query.from);
    expect(parseFingerprint360Params(params).success).toBe(false);
    expect(parseFingerprint360Params(new URLSearchParams({ ...query, filters: "{" })).success).toBe(
      false,
    );
  });
  it("MCP usa organização confiável e preserva totais completos e paginação", async () => {
    const rpc = vi
      .fn()
      .mockResolvedValue({
        data: { ...report, raw: "raw-sentinel", ciphertext: "cipher-sentinel" },
        error: null,
      });
    const supabase = { rpc } as unknown as SupabaseClient<Database>;
    const output = await crmFingerprint360Report.handler(
      query as never,
      { organizationId: org, supabase } as McpContext,
    );
    expect(rpc).toHaveBeenCalledWith("agrelli_fingerprint_explorer_360_v1", {
      p_org: org,
      p_query: {
        ...query,
        grain: "fingerprint_event",
        time_basis: "occurred",
        limit: 25,
        offset: 0,
        filters: [],
      },
    });
    expect(output).toMatchObject({
      metrics: { total: 250 },
      items: [],
      items_truncated: true,
      next_offset: 25,
    });
    expect(JSON.stringify(output)).not.toMatch(/raw-sentinel|cipher-sentinel/);
    expect(crmFingerprint360Report.requiresRole).toBe("agent");
    expect(crmFingerprint360Report.requiresScope).toBe("mcp:read");
  });
  it("erro do banco e DTO inválido falham fechados e sem detalhes internos", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { message: "private-sentinel" } });
    const client = { rpc } as unknown as SupabaseClient<Database>;
    await expect(readFingerprint360Report(client, org, query)).rejects.toThrow(
      "fingerprint_360_report_unavailable",
    );
    rpc.mockResolvedValue({
      data: { ...report, coverage: { ...emptyCoverage, observed_paths: 3 } },
      error: null,
    } as never);
    await expect(readFingerprint360Report(client, org, query)).rejects.toThrow(
      "fingerprint_360_report_invalid",
    );
  });
  it("extrator v3/v4→DTO preserva clocks, ASN, timezone, false/zero e metadados; remove caminhos/raw", () => {
    const extracted = extractFingerprint360(
      {
        event_id: "synthetic-event",
        timestamp: 1790812800000,
        identification: {
          visitor_id: "synthetic-visitor",
          first_seen_at: 1790812800000,
          confidence: { score: 0 },
        },
        vpn: false,
        suspect_score: 0,
        browser_details: { browser_name: "Chrome", os: "Linux" },
        ip_info: {
          v4: {
            asn: { asn: "12345", type: "isp" },
            geolocation: { country_code: "BR", timezone: "America/Bahia" },
          },
        },
        velocity: { events: { "5_minutes": 0 } },
        tags: { external: "private-sentinel" },
      },
      { reference: () => "a".repeat(64) },
    );
    const aliases: Record<string, string> = {
      signals: "signal",
      providerSeen: "provider_seen",
      contextClaims: "context_claim",
      identifierClaims: "identifier_claim",
    };
    const dimensions: Record<string, unknown[]> = {};
    for (const group of [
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
    ] as const)
      dimensions[aliases[group] || group] = Object.values(extracted[group])
        .flat()
        .map((o) => ({ ...o, window_seconds: o.windowSeconds, raw: "raw-sentinel" }));
    const item = {
      id: org,
      event_id: org,
      snapshot_id: org,
      connection_id: org,
      visitor_reference: "a".repeat(64),
      occurred_at: null,
      received_at: query.to,
      page_path: null,
      dimensions,
      coverage: emptyCoverage,
      ciphertext: "cipher-sentinel",
    };
    const parsed = fingerprint360ReportSchema.parse({ ...report, items: [item] });
    const json = JSON.stringify(parsed);
    expect(json).not.toMatch(/raw-sentinel|cipher-sentinel|private-sentinel|sourcePath|rawPointer/);
    expect(parsed.items[0]?.dimensions.signal.find((o) => o.field === "vpn")).toMatchObject({
      value: false,
      applicability: "unknown",
      trust: "provider_observed",
    });
    expect(
      parsed.items[0]?.dimensions.velocity.find((o) => o.field === "events.5_minutes"),
    ).toMatchObject({ value: 0, unit: "count", scope: "visitor", window_seconds: 300 });
  });
  it("valor restrito texto livre é rejeitado mesmo num campo catalogado", () => {
    const dimensions = {
      event: [],
      identity: [],
      device: [{ field: "user_agent", availability: "available", value: "private-sentinel" }],
      network: [],
      geo: [],
      signal: [],
      velocity: [],
      provider_seen: [],
      context_claim: [],
      identifier_claim: [],
    };
    expect(
      fingerprint360ReportSchema.safeParse({
        ...report,
        items: [
          {
            id: org,
            event_id: org,
            snapshot_id: org,
            connection_id: org,
            visitor_reference: null,
            occurred_at: null,
            received_at: query.to,
            page_path: null,
            dimensions,
            coverage: emptyCoverage,
          },
        ],
      }).success,
    ).toBe(false);
  });
  it("DTO aceita dimensões ausentes da SQL e conserva geração e escopo diário sem segmentos", () => {
    const generation = {
      id: org,
      published_at: query.to,
      source_watermark: null,
      raw: "raw-sentinel",
    };
    const parsed = fingerprint360ReportSchema.parse({
      ...report,
      projection_mode: "live",
      identity_resolution_mode: "current_knowledge",
      limitations: ["identity_current_knowledge"],
      snapshot_selection_rule: "latest_accepted_revision_v1",
      projection_generation: generation,
      daily_summary: {
        state: "published",
        timezone: "UTC",
        time_basis: "received",
        filter_scope: "all_events_no_segment_filters",
        generation,
        events: [],
        arrivals: [],
      },
      items: [
        {
          id: org,
          event_id: org,
          snapshot_id: org,
          connection_id: org,
          visitor_reference: null,
          occurred_at: null,
          received_at: query.to,
          page_path: null,
          dimensions: { signal: [{ field: "vpn", availability: "null" }] },
          coverage: emptyCoverage,
        },
      ],
    });
    expect(parsed.projection_generation).toEqual({
      id: org,
      published_at: query.to,
      source_watermark: null,
    });
    expect(parsed.identity_resolution_mode).toBe("current_knowledge");
    expect(parsed.limitations).toContain("identity_current_knowledge");
    expect(parsed.daily_summary).toMatchObject({
      state: "published",
      filter_scope: "all_events_no_segment_filters",
    });
    expect(parsed.items[0]?.dimensions.geo).toEqual([]);
    expect(parsed.items[0]?.dimensions.signal[0]).toEqual({ field: "vpn", availability: "null" });
    expect(JSON.stringify(parsed)).not.toContain("raw-sentinel");
  });
  it("filtro state distingue ausente/erro/null de false disponível", () => {
    for (const value of ["absent", "null", "provider_error", "available"])
      expect(
        fingerprint360Query.safeParse({
          ...query,
          filters: [{ dimension: "signal", field: "vpn", operator: "state", value }],
        }).success,
      ).toBe(true);
    expect(
      fingerprint360Query.safeParse({
        ...query,
        filters: [{ dimension: "signal", field: "vpn", operator: "state", value: false }],
      }).success,
    ).toBe(false);
    expect(fingerprint360Query.safeParse({ ...query, filters: [{ dimension: "signal", field: "vpn", operator: "state", value: null }] }).success).toBe(false);
  });
  it("campo desconhecido e comparação numérica de navegador falham antes da RPC", async () => {
    const rpc = vi.fn();
    const client = { rpc } as unknown as SupabaseClient<Database>;
    for (const filter of [
      { dimension: "device", field: "browser_name", operator: "gte", value: 1 },
      { dimension: "device", field: "unknown_field", operator: "exists" },
    ]) {
      const input = { ...query, filters: [filter] };
      expect(fingerprint360Query.safeParse(input).success).toBe(false);
      await expect(readFingerprint360Report(client, org, input)).rejects.toThrow();
    }
    expect(rpc).not.toHaveBeenCalled();
  });
});
