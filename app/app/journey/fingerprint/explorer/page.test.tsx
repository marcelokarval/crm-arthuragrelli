// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import Page from "./page";
import { readFingerprint360Report } from "@/lib/agrelli/fingerprint/360/report";
vi.mock("@/lib/auth/server", () => ({
  requireAuth: vi.fn(async () => ({ idioma: "pt-BR" })),
  resolveActiveOrg: vi.fn(async () => ({ orgId: "11111111-1111-4111-8111-111111111111" })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/agrelli/fingerprint/360/report", async (original) => ({
  ...(await original<object>()),
  readFingerprint360Report: vi.fn(),
}));
const timestamp = "2026-10-01T00:00:00Z";
const uuid = "11111111-1111-4111-8111-111111111111";
const coverage = { observed_paths: 3, mapped_paths: 1, restricted_paths: 1, pending_paths: 1 };
const report = {
  contract_version: "fingerprint.explorer.360.v1",
  grain: "fingerprint_event",
  as_of: timestamp,
  window: {
    from: timestamp,
    to: "2026-10-02T00:00:00Z",
    time_basis: "received",
    end_exclusive: true,
  },
  metrics: { total: 250, technical_identifiers: 200, without_identity: 50, unknown_time: 10 },
  coverage,
  items_truncated: true,
  next_offset: 25,
  limitations: [],
  items: [],
};
beforeEach(() => vi.clearAllMocks());
it("falha explícita não vira vazio ou zero", async () => {
  vi.mocked(readFingerprint360Report).mockRejectedValue(new Error("private-sentinel"));
  const html = renderToStaticMarkup(await Page({}));
  expect(html).toContain('role="alert"');
  expect(html).toContain("Leitura 360 indisponível");
  expect(html).not.toContain("Nenhum evento");
  expect(html).not.toContain("private-sentinel");
});
it("janela e filtro inválidos não consultam banco", async () => {
  const html = renderToStaticMarkup(
    await Page({
      searchParams: Promise.resolve({
        from: timestamp,
        to: timestamp,
        filter_field: "signal:vpn",
        filter_value: "banana",
      }),
    }),
  );
  expect(html).toContain("Filtros ou período inválidos");
  expect(readFingerprint360Report).not.toHaveBeenCalled();
});
it("false é filtrável como boolean, totals e lacunas são completos, próxima página mantém janela", async () => {
  vi.mocked(readFingerprint360Report).mockResolvedValue({
    ...report,
    items: [
      {
        id: uuid,
        event_id: uuid,
        snapshot_id: uuid,
        connection_id: uuid,
        visitor_reference: null,
        occurred_at: null,
        received_at: timestamp,
        page_path: null,
        coverage,
        dimensions: {
          event: [],
          identity: [],
          device: [],
          network: [],
          geo: [],
          signal: [
            { field: "vpn", availability: "available", value: false },
            { field: "proxy", availability: "absent" },
            { field: "suspect_score", availability: "available", value: 0 },
          ],
          velocity: [],
          provider_seen: [],
          context_claim: [],
          identifier_claim: [],
        },
        raw: "raw-sentinel",
      },
    ],
  } as never);
  const html = renderToStaticMarkup(
    await Page({
      searchParams: Promise.resolve({
        from: timestamp,
        to: "2026-10-02T00:00:00Z",
        filter_field: "signal:vpn",
        filter_value: "false",
      }),
    }),
  );
  expect(readFingerprint360Report).toHaveBeenCalledWith(
    undefined,
    uuid,
    expect.objectContaining({
      filters: [{ dimension: "signal", field: "vpn", operator: "eq", value: false }],
      time_basis: "received",
    }),
  );
  expect(html).toContain(">250<");
  expect(html).toContain("Pendentes de interpretação");
  expect(html).toContain("Não detectado (false)");
  expect(html).toContain("Não retornado");
  expect(html).toContain(">0<");
  expect(html).toContain("Identificação técnica desconhecida");
  expect(html).toContain("offset=25");
  expect(html).toContain("from=2026-10-01");
  expect(html).not.toContain("raw-sentinel");
});
it("chegada vazia tem unidade própria e oferece acesso aos eventos", async () => {
  vi.mocked(readFingerprint360Report).mockResolvedValue({
    ...report,
    grain: "arrival",
    metrics: { total: 0, technical_identifiers: 0, without_identity: 0, unknown_time: 0 },
    items_truncated: false,
    next_offset: null,
  } as never);
  const html = renderToStaticMarkup(
    await Page({ searchParams: Promise.resolve({ grain: "arrival" }) }),
  );
  expect(html).toContain("Chegadas demonstradas");
  expect(html).toContain("Nenhuma chegada demonstrada neste recorte");
  expect(html).toContain("Eventos sem evidência de chegada");
  expect(html).not.toContain("Próxima página");
});
it("estado ausente não é interpretado como boolean; resumo diário declara seu escopo distinto", async () => {
  vi.mocked(readFingerprint360Report).mockResolvedValue({
    ...report,
    projection_mode: "live",
    identity_resolution_mode: "current_knowledge",
    limitations: ["identity_current_knowledge"],
    snapshot_selection_rule: "latest_accepted_revision_v1",
    projection_generation: null,
    daily_summary: {
      state: "published",
      timezone: "UTC",
      time_basis: "received",
      filter_scope: "all_events_no_segment_filters",
      generation: { id: uuid, published_at: timestamp, source_watermark: timestamp },
      events: [
        {
          day: "2026-10-01",
          event_rows: 300,
          technical_identifiers: 5,
          without_identity: 0,
          unknown_time: 1,
          pending_paths: 1,
          source_watermark: timestamp,
        },
      ],
      arrivals: [],
    },
  } as never);
  const html = renderToStaticMarkup(
    await Page({
      searchParams: Promise.resolve({
        filter_field: "signal:vpn",
        filter_operator: "state",
        filter_value: "absent",
      }),
    }),
  );
  expect(readFingerprint360Report).toHaveBeenCalledWith(
    undefined,
    uuid,
    expect.objectContaining({
      filters: [{ dimension: "signal", field: "vpn", operator: "state", value: "absent" }],
    }),
  );
  expect(html).toContain("sem filtros de segmento");
  expect(html).toContain("Publicado em");
  expect(html).toContain("conhecimento atual do identificador");
  expect(html).toContain("estado de identificação conhecido na época do evento");
  expect(html).toContain(">300<");
});
it("volta para página anterior e primeira preservando período e condições", async () => {
  vi.mocked(readFingerprint360Report).mockResolvedValue({ ...report, next_offset: 75 } as never);
  const html = renderToStaticMarkup(
    await Page({
      searchParams: Promise.resolve({
        from: timestamp,
        to: "2026-10-02T00:00:00Z",
        offset: "50",
        filter_field: "signal:vpn",
        filter_value: "false",
        filter_field_1: "signal:suspect_score",
        filter_operator_1: "gte",
        filter_value_1: "0",
      }),
    }),
  );
  expect(html).toContain("Página anterior");
  expect(html).toContain("Primeira página");
  expect(html).toContain("offset=25");
  expect(html).toContain("offset=0");
  expect(html).toContain("offset=75");
  expect(html).toContain("filter_field_1=signal%3Asuspect_score");
  expect(readFingerprint360Report).toHaveBeenCalledWith(
    undefined,
    uuid,
    expect.objectContaining({
      offset: 50,
      filters: [
        { dimension: "signal", field: "vpn", operator: "eq", value: false },
        { dimension: "signal", field: "suspect_score", operator: "gte", value: 0 },
      ],
    }),
  );
});
it("página fora da lista não afirma recorte vazio e atualização preserva filtros", async () => {
  vi.mocked(readFingerprint360Report).mockResolvedValue({
    ...report,
    items_truncated: false,
    next_offset: null,
  } as never);
  const input = {
    searchParams: Promise.resolve({
      from: timestamp,
      to: "2026-10-02T00:00:00Z",
      offset: "500",
      filter_field: "signal:vpn",
      filter_value: "false",
    }),
  };
  const html = renderToStaticMarkup(await Page(input));
  expect(html).toContain("Não há registros nesta página");
  expect(html).not.toContain("Nenhum evento Fingerprint neste recorte");
  vi.mocked(readFingerprint360Report).mockRejectedValue(new Error("private-sentinel"));
  const errorHtml = renderToStaticMarkup(await Page(input));
  expect(errorHtml).toContain("offset=500");
  expect(errorHtml).toContain("filter_value=false");
});

it("mostra totais completos uma vez antes dos filtros sem recolher os controles", async () => {
  vi.mocked(readFingerprint360Report).mockResolvedValue(report as never);
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
  const metricLabel = 'aria-label="Totais completos do recorte"';
  expect(html.split(metricLabel)).toHaveLength(2);
  expect(html.indexOf(metricLabel)).toBeLessThan(
    html.indexOf('aria-label="Filtros do contexto técnico"'),
  );
  expect(html).toContain('name="filter_field"');
  expect(html).toContain("Como combinar filtros");
});
