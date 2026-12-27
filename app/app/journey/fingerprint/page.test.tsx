// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import Page from "./page";
import { readFingerprintReport } from "@/lib/agrelli/fingerprint/report";
vi.mock("@/lib/auth/server", () => ({ requireAuth: vi.fn(async () => ({idioma:"pt-BR"})), resolveActiveOrg: vi.fn(async () => ({orgId:"11111111-1111-4111-8111-111111111111"})) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/agrelli/fingerprint/report", async original => ({ ...await original<object>(), readFingerprintReport: vi.fn() }));
const timestamp = "2026-09-01T00:00:00Z";
const report = {contract_version:"fingerprint.report.v1", unit:"fingerprint_event", as_of:timestamp, window:{from:timestamp,to:"2026-09-02T00:00:00Z",end_exclusive:true},ordering:"latest_received_snapshot", limitations:[], signals:[], metrics:{events:0,technical_identifiers:0},items_truncated:false,metrics_complete:true,items:[]};
beforeEach(() => vi.clearAllMocks());
it("falha não vira zero eventos", async () => {
  vi.mocked(readFingerprintReport).mockRejectedValue(new Error("sentinel"));
  const html = renderToStaticMarkup(await Page());
  expect(html).toContain('role="alert"'); expect(html).toContain("Leitura de aquisição indisponível");
  expect(html).not.toContain("Nenhum evento Fingerprint"); expect(html).not.toContain("sentinel");
});
it("período vazio tem estado próprio", async () => {
  vi.mocked(readFingerprintReport).mockResolvedValue(report as never);
  expect(renderToStaticMarkup(await Page())).toContain("Nenhum evento Fingerprint persistido neste período");
});
it("lista truncada conserva total e distingue false de sinal ausente", async () => {
  vi.mocked(readFingerprintReport).mockResolvedValue({...report,metrics:{events:200,technical_identifiers:100}, items_truncated:true,items:[{event_id:"11111111-1111-4111-8111-111111111111",snapshot_id:"22222222-2222-4222-8222-222222222222",occurred_at:timestamp,received_at:timestamp,signals:[{code:"vpn",state:"available",value:false},{code:"proxy",state:"not_returned",value:null}],velocity:[]}]} as never);
  const html = renderToStaticMarkup(await Page());
  expect(html).toContain(">200<"); expect(html).toContain("Os totais cobrem todo o período");
  expect(html).toContain("Não detectado"); expect(html).toContain("Não retornado");
});
