// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fingerprintQuery, readFingerprintReport } from "./report";
import { crmFingerprintReport } from "@/lib/mcp/tools/acquisition";
import type { McpContext } from "@/lib/mcp/types";
const org = "11111111-1111-4111-8111-111111111111";
const query = { from: "2026-09-01T00:00:00Z", to: "2026-09-02T00:00:00Z", limit: 10 };
describe("leitura Fingerprint para CRM e IA", () => {
  it("recusa tenant no input e janela ilimitada", () => {
    expect(fingerprintQuery.safeParse({ ...query, organizationId: org }).success).toBe(false);
    expect(fingerprintQuery.safeParse({ ...query, to: "2027-01-01T00:00:00Z" }).success).toBe(false);
    expect(fingerprintQuery.safeParse({ ...query, to: query.from }).success).toBe(false);
  });
  it("tool usa organização do contexto e a mesma RPC da leitura", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { contract_version: "fingerprint.report.v1", unit: "fingerprint_event", as_of: query.to, window: {from: query.from, to: query.to, end_exclusive: true}, ordering: "latest_received_snapshot", limitations: [], signals: [], metrics: {events: 0, technical_identifiers: 0}, items_truncated: false, metrics_complete: true, items: [] }, error: null });
    const supabase = { rpc } as unknown as SupabaseClient;
    await crmFingerprintReport.handler(query, { organizationId: org, supabase } as McpContext);
    expect(rpc).toHaveBeenCalledWith("agrelli_fingerprint_report_v1", { p_org: org, p_from: query.from, p_to: query.to, p_limit: 10 });
    expect(crmFingerprintReport.requiresScope).toBe("mcp:read");
  });
  it("erro não expõe detalhes do banco", async () => {
    const client = { rpc: vi.fn().mockResolvedValue({ data: null, error: { message: "private-db-sentinel" } }) } as unknown as SupabaseClient;
    await expect(readFingerprintReport(client, org, query)).rejects.toThrow("fingerprint_report_unavailable");
  });
});
