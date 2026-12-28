// @vitest-environment node
// Rodar isolado sem tests/setup/vitest.setup.ts ou .env: comando reproduzível em docs/testing/user-journey-map.md, seção Agrelli.
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createPool } from "@/lib/agent-engine/db/pool";
import { JourneyRadarClient } from "@/app/app/journey/_components/JourneyRadarClient";
vi.mock("@/lib/agent-engine/db/pool", () => ({ createPool: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn() } }));
import { applyEnrichment, buildPersistedJourneyModel, isLoopbackDatabaseUrl, JOURNEY_READ_SQL, JOURNEY_ENRICHMENT_SQL, JOURNEY_ROW_LIMIT, readPersistedJourney, type JourneyEnrichmentRow, type PersistedJourneyRow } from "./persisted-read-model";
const org = "11111111-1111-4111-8111-111111111111";
const at = "2026-09-26T12:00:00.000Z";
function row(id: string, overrides: Partial<PersistedJourneyRow> = {}): PersistedJourneyRow {
  return { id, source_record_id: `synthetic-base-${id}`, visitor_identity_id: "synthetic-visitor", source_namespace: "fp", occurrence_id_hmac: id, event_type: "fingerprint_identified", trust: "provider_verified", event_revision: 1, occurred_at: at, page_path: "/aplicacao-vsl-v2", attributes: {}, ...overrides };
}
function patch(journey_event_id: string, revision: number, attributes_patch: Record<string, unknown>): JourneyEnrichmentRow {
  return { journey_event_id, source_record_id: `synthetic-source-${revision}`, revision, attributes_patch, observed_at: `2026-09-26T12:0${revision}:00.000Z` };
}
describe("jornada persistida pré-Typeform", () => {
  it("grafo client importa apenas tipo e não recebe credencial", () => {
    for (const name of ["ObservedJourneyGraph", "ObservedJourneyGraphLoader", "JourneyRadarClient"]) {
      const text = readFileSync(`app/app/journey/_components/${name}.tsx`, "utf8");
      const source = ts.createSourceFile(name + ".tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const imports = source.statements.filter(ts.isImportDeclaration).filter(node => ts.isStringLiteral(node.moduleSpecifier) && node.moduleSpecifier.text.includes("persisted-read-model"));
      expect(imports).toHaveLength(1);
      expect(imports[0]!.importClause?.isTypeOnly).toBe(true);
      expect(text).not.toMatch(/SUPABASE_DB_URL|readPersistedJourney|createPool/);
    }
  });
  it("página entrega só o escopo autorizado; o grafo legado recebe só páginas e transições", () => {
    const propsOf = (file: string, tag: string) => {
      const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const matches: string[][] = [];
      const visit = (node: ts.Node) => {
        if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(source) === tag) {
          matches.push(node.attributes.properties.map(prop => ts.isJsxAttribute(prop) ? prop.name.getText(source) : "spread"));
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
      return matches;
    };
    expect(propsOf("app/app/journey/page.tsx", "AnalyticsWorkspaceClient")).toEqual([["organizationId", "actorId", "locale"]]);
    expect(propsOf("app/app/journey/page.tsx", "ObservedJourneyGraphLoader")).toEqual([]);
    expect(propsOf("app/app/journey/_components/ObservedJourneyGraphLoader.tsx", "Graph")).toEqual([["pages", "transitions"]]);
    for (const component of ["ObservedJourneyGraphLoader", "ObservedJourneyGraph"]) {
      const source = readFileSync(`app/app/journey/_components/${component}.tsx`, "utf8");
      expect(source).not.toMatch(/\bmodel\s*[.=:]|\bsourceReference\b|\bvisitor_identity_id\b/);
      expect(source).toMatch(/pages: PersistedJourneyModel\["pages"\]; transitions: PersistedJourneyModel\["transitions"\]/);
    }
  });
  it("recusa navegador e banco remoto", async () => {
    vi.stubGlobal("window", {});
    await expect(readPersistedJourney(org)).rejects.toThrow("journey_server_only");
    vi.unstubAllGlobals();
    expect(isLoopbackDatabaseUrl("postgresql://u:p@127.0.0.1:5432/db")).toBe(true);
    for (const url of [undefined, "bad", "https://localhost/db", "postgresql://u:p@remote.invalid/db", "postgresql://u:p@localhost/db?host=remote.invalid"]) expect(isLoopbackDatabaseUrl(url)).toBe(false);
  });
  it("faz duas SELECTs read-only, ambas tenant-scoped, com snapshot e sentinela", () => {
    expect(JOURNEY_READ_SQL).toContain("organization_id = $1::uuid");
    expect(JOURNEY_READ_SQL).toContain("event_revision DESC");
    expect(JOURNEY_READ_SQL).toContain("interval '7 days'");
    expect(JOURNEY_READ_SQL).toContain("LIMIT $2");
    expect(JOURNEY_ENRICHMENT_SQL).toContain("organization_id = $1::uuid");
    expect(JOURNEY_ENRICHMENT_SQL).toContain("journey_event_id = ANY($2::uuid[])");
    expect(JOURNEY_ENRICHMENT_SQL).toContain("revision ASC");
    const source = readFileSync("lib/agrelli/journey/persisted-read-model.ts", "utf8");
    expect(source).toContain("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    expect(source).toContain("selected.length ?");
    expect(source).toContain("JOURNEY_ROW_LIMIT + 1");
    expect(JOURNEY_READ_SQL + JOURNEY_ENRICHMENT_SQL).not.toMatch(/application\.applications|public\.contacts|INSERT|UPDATE|DELETE/);
  });
  it("executa duas leituras na mesma transação e pula patches com zero fatos", async () => {
    const calls: { sql: string; params?: unknown[] }[] = [];
    let factRows: PersistedJourneyRow[] = [row("query")];
    const client = {
      query: vi.fn(async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql === JOURNEY_READ_SQL) return { rows: factRows };
        if (sql === JOURNEY_ENRICHMENT_SQL) return { rows: [patch("query", 1, { page_path: "/aplicacao-form-v2" })] };
        return { rows: [] };
      }),
      release: vi.fn(),
    };
    vi.mocked(createPool).mockReturnValue({ connect: vi.fn(async () => client) } as unknown as ReturnType<typeof createPool>);
    const original = process.env.SUPABASE_DB_URL;
    process.env.SUPABASE_DB_URL = "postgresql://synthetic:synthetic@127.0.0.1:5432/synthetic";
    try {
      const first = await readPersistedJourney(org);
      expect(first.status).toBe("ready");
      expect(calls.map(call => call.sql)).toEqual(["BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY", "SET LOCAL statement_timeout = '5s'", JOURNEY_READ_SQL, JOURNEY_ENRICHMENT_SQL, "COMMIT"]);
      expect(calls[2]!.params?.[0]).toBe(org);
      expect(calls[2]!.params?.[1]).toBe(JOURNEY_ROW_LIMIT + 1);
      expect(calls[3]!.params).toEqual([org, ["query"]]);
      calls.length = 0;
      factRows = [];
      const empty = await readPersistedJourney(org);
      expect(empty.status).toBe("ready");
      expect(calls.map(call => call.sql)).toEqual(["BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY", "SET LOCAL statement_timeout = '5s'", JOURNEY_READ_SQL, "COMMIT"]);
    } finally {
      if (original === undefined) delete process.env.SUPABASE_DB_URL;
      else process.env.SUPABASE_DB_URL = original;
    }
  });
  it("aplica patch profundo em ordem, preenche página ausente uma vez e preserva clock/base", () => {
    const base = row("a", { page_path: null, attributes: { identity_signal: { visitor_found: false, confidence: 1, replayed: false }, security: { vpn: null } } });
    const effective = applyEnrichment([base], [
      patch("a", 2, { page_path: "/aplicacao-form-v2", identity_signal: { visitor_found: true, replayed: true }, security: { vpn: true } }),
      patch("a", 1, { page_path: "/aplicacao-vsl-v2", identity_signal: { confidence: 0.9 } }),
      patch("a", 3, { page_path: "/checkout-wh", security: { vpn: null } }),
    ])[0]!;
    expect(base.page_path).toBeNull();
    expect(base.occurred_at).toBe(at);
    expect(effective.effectivePage).toBe("/aplicacao-vsl-v2");
    expect(effective.pageSource).toBe("patch");
    expect(effective.enrichmentRevision).toBe(3);
    expect(effective.enrichmentSourceRecordId).toBe("synthetic-source-3");
    expect(effective.effectiveAttributes).toMatchObject({ identity_signal: { visitor_found: true, confidence: 0.9, replayed: true }, security: { vpn: true } });
    expect(applyEnrichment([row("b")], [patch("b", 1, { page_path: "/aplicacao-form-v2" })])[0]!.effectivePage).toBe("/aplicacao-vsl-v2");
  });
  it("rejeita página inválida e não confia em labels/UTM antigos nem telefone/PII", () => {
    const dirty = row("a", { page_path: null, attributes: {
      device_label: "Jane Doe", geo_label: "Miami, Jane Doe", utm_content: "Jane Doe", utm_campaign: "campaign-123456789012345678901234",
      device: { model: "Jane Doe", os: "iOS", os_version: "5511999999999", browser: "Facebook", browser_version: "1-Jane.Doe" },
      location: { city: "Jane Doe", country: "US", subdivision: "FL" },
      security: { vpn: false, bot: "Jane Doe" },
    } });
    const model = buildPersistedJourneyModel([dirty], org, [patch("a", 1, { page_path: "/private@example.com", utm_content: "Jane Doe" })], at);
    expect(model.observations[0]!.page).toBeNull();
    expect(model.pages).toHaveLength(0);
    expect(JSON.stringify(model)).not.toMatch(/Jane Doe|Jane\.Doe|5511999999999|private@example\.com|campaign-123456789012345678901234/);
    const withPage = buildPersistedJourneyModel([row("b", { attributes: dirty.attributes })], org, [], at);
    expect(withPage.radar[0]).toMatchObject({ deviceLabel: "iOS · Facebook", geoLabel: "FL (US)", campaignStatus: "não resolvida", creativeStatus: "não resolvido", vpn: false, bot: null });
  });
  it("conta fatos de página, não clique/intenção/saída; preserva origem primeira e última", () => {
    const model = buildPersistedJourneyModel([
      row("vsl", { occurred_at: "2026-09-26T12:00:00Z", attributes: { utm_source: "meta" } }),
      row("visible", { event_type: "page_visible", occurrence_id_hmac: "vsl", occurred_at: "2026-09-26T12:00:00Z" }),
      row("click", { event_type: "cta_clicked", occurred_at: "2026-09-26T12:00:30Z", page_path: "/aplicacao-vsl-v2" }),
      row("form", { occurred_at: "2026-09-26T12:01:00Z", page_path: "/aplicacao-form-v2", attributes: { utm_source: "google" } }),
    ], org, [], at);
    expect(model.funnelStats).toEqual({ vsl2PageObservations: 1, formPageObservations: 1, observedVslToFormPairs: 1, medianObservationIntervalSeconds: 60 });
    expect(model.observations[0]!.sourceReference).toMatch(/^[a-f0-9]{12}$/);
    expect(JSON.stringify(model)).not.toContain("synthetic-base-vsl");
    expect(model.radar[0]).toMatchObject({ firstSource: "Meta", lastSource: "Google", category: "form" });
    expect(model.observations.find(item => item.id === "click")?.previousPage).toBeNull();
    expect(JSON.stringify(model)).not.toMatch(/conversionRate|exitsWithoutAdvance|intentScore|medianDecisionSeconds/);
  });
  it("truncamento 501+ deixa apenas observações pseudonimizadas, sem agregado conclusivo", () => {
    const many = Array.from({ length: JOURNEY_ROW_LIMIT + 1 }, (_, n) => row(`r-${n}`, { occurrence_id_hmac: `occ-${n}`, visitor_identity_id: `visitor-${n}` }));
    const model = buildPersistedJourneyModel(many, org, [patch("r-0", 1, { page_path: "/aplicacao-form-v2" })], at);
    expect(model.truncated).toBe(true);
    expect(model.observations).toHaveLength(JOURNEY_ROW_LIMIT);
    expect(model.pages).toEqual([]);
    expect(model.transitions).toEqual([]);
    expect(model.radar).toEqual([]);
    expect(model.residualRoutes).toEqual([]);
    expect(model.funnelStats).toBeNull();
    expect(model.visitorCount).toBeNull();
    expect(model.identityConflictCount).toBeNull();
    expect(model.pageConflictCount).toBeNull();
    expect(model.observations.every(item => item.pageAmbiguous === null && item.identityAmbiguous === null && item.attributionQuality === "unknown")).toBe(true);
    expect(model.windowDays).toBe(7);
    expect(model.asOf).toBe(at);
  });
  it("corte 500/501 não publica falsa página quando segunda rota do request ficou fora", () => {
    const first = row("selected-request", { occurrence_id_hmac: "boundary", page_path: "/aplicacao-vsl-v2", attributes: { utm_source: "meta", device: { model: "iPhone" } } });
    const filler = Array.from({ length: JOURNEY_ROW_LIMIT - 1 }, (_, n) => row(`filler-${n}`, { occurrence_id_hmac: `other-${n}` }));
    const hidden = row("hidden-request", { occurrence_id_hmac: "boundary", page_path: "/aplicacao-form-v2", attributes: { utm_source: "google", device: { model: "Desktop" } } });
    const model = buildPersistedJourneyModel([first, ...filler, hidden], org, [], at);
    expect(model.truncated).toBe(true);
    expect(model.observations).toHaveLength(500);
    expect(model.observations.some(item => item.id === "hidden-request")).toBe(false);
    expect(model.observations[0]!.visitor).toMatch(/^Técnico #[a-f0-9]{12}$/);
    expect(model.pages).toEqual([]);
    expect(model.radar).toEqual([]);
    expect(model.transitions).toEqual([]);
    expect(model.funnelStats).toBeNull();
    expect(model.pageConflictCount).toBeNull(); // não afirmar ausência de conflito com linha 501 oculta
    expect(model.observations[0]!.attributionQuality).toBe("unknown");
    expect(model.identityConflictCount).toBeNull();
    expect(model.visitorCount).toBeNull();
    expect(model.observations.every(item => item.identityAmbiguous === null && item.pageAmbiguous === null)).toBe(true);
  });
  it("não afirma primeira/última origem quando fatos simultâneos entram em conflito", () => {
    const model = buildPersistedJourneyModel([
      row("a", { attributes: { utm_source: "meta" } }),
      row("b", { page_path: "/aplicacao-form-v2", attributes: { utm_source: "google" } }),
    ], org, [], at);
    expect(model.radar[0]!.firstSource).toBeNull();
    expect(model.radar[0]!.lastSource).toBeNull();
    expect(model.transitions).toHaveLength(0);
  });
  it("vocabulário fechado rejeita propriedades herdadas e o Radar renderiza somente texto", () => {
    for (const attack of ["__proto__", "constructor", "toString", "hasOwnProperty"]) {
      const model = buildPersistedJourneyModel([row("malicious", { attributes: {
        device: { model: attack, os: attack, browser: attack },
        location: { country: "US" },
        utm_source: attack, security: { bot: attack, vpn: false },
      } })], org, [], at);
      expect(model.radar[0]).toMatchObject({ deviceLabel: "Dispositivo não informado", firstSource: null, lastSource: null, bot: null, vpn: false });
      const output = JSON.stringify(model) + renderToStaticMarkup(createElement(JourneyRadarClient, { visitors: model.radar }));
      expect(output).not.toMatch(/\[object Object\]|function\s|function%20|native code/);
      expect(output).not.toContain(attack);
    }
  });
  it.each([false, true])("composição técnica provider por campo independe da ordem (inverso=%s)", inverse => {
    const requested = row("requested", { event_type: "page_requested", trust: "browser_observation", occurrence_id_hmac: "same", occurred_at: inverse ? "2026-09-26T12:00:01Z" : "2026-09-26T12:00:00Z", attributes: {
      device: { model: "Desktop", os: "Windows" }, utm_source: "meta", security: { vpn: null }, identity_signal: { visitor_found: null },
    } });
    const provider = row("provider", { occurrence_id_hmac: "same", occurred_at: inverse ? "2026-09-26T12:00:00Z" : "2026-09-26T12:00:01Z", attributes: {
      device: { model: "iPhone", os: "iOS", browser: "Facebook" }, location: { country: "US", subdivision: "FL" },
      utm_source: "google", security: { vpn: false }, identity_signal: { visitor_found: false, replayed: false },
    } });
    const model = buildPersistedJourneyModel(inverse ? [provider, requested] : [requested, provider], org,
      [patch("provider", 1, { identity_signal: { replayed: true } })], at);
    expect(model.funnelStats!.vsl2PageObservations).toBe(1);
    expect(model.radar).toHaveLength(1);
    expect(model.radar[0]).toMatchObject({ deviceLabel: "iPhone · iOS · Facebook", geoLabel: "FL (US)", vpn: false, visitorFound: false, replayed: true, firstSource: null, lastSource: null, enrichmentRevision: 1 });
  });
  it.each([false, true])("grupo com IDs técnicos distintos falha fechado e preserva observações (inverso=%s)", inverse => {
    const a = row("a", { visitor_identity_id: "visitor-a", event_type: "page_requested", trust: "browser_observation", occurrence_id_hmac: "shared", occurred_at: inverse ? "2026-09-26T12:00:01Z" : "2026-09-26T12:00:00Z", attributes: { device: { model: "Desktop" }, utm_source: "meta", security: { vpn: null } } });
    const b = row("b", { visitor_identity_id: "visitor-b", occurrence_id_hmac: "shared", occurred_at: inverse ? "2026-09-26T12:00:00Z" : "2026-09-26T12:00:01Z", attributes: { device: { model: "iPhone", os: "iOS" }, utm_source: "google", security: { vpn: false }, identity_signal: { visitor_found: false } } });
    const unidentified = row("null", { visitor_identity_id: null, event_type: "page_visible", trust: "browser_observation", occurrence_id_hmac: "shared", attributes: { device: { model: "iPad" }, utm_source: "instagram", security: { vpn: true } } });
    const model = buildPersistedJourneyModel(inverse ? [b, unidentified, a] : [a, unidentified, b], org, [patch("b", 1, { identity_signal: { replayed: true } })], at);
    expect(model.funnelStats!.vsl2PageObservations).toBe(1);
    expect(model.identityConflictCount).toBe(1);
    expect(model.radar).toHaveLength(0);
    expect(model.transitions).toHaveLength(0);
    expect(model.observations).toHaveLength(3);
    expect(model.observations.every(item => item.identityAmbiguous)).toBe(true);
    const aObservation = model.observations.find(item => item.id === "a")!;
    const bObservation = model.observations.find(item => item.id === "b")!;
    expect(aObservation.visitor).toMatch(/^Técnico #[a-f0-9]{12}$/);
    expect(bObservation.visitor).toMatch(/^Técnico #[a-f0-9]{12}$/);
    expect(aObservation.visitor).not.toBe(bObservation.visitor);
    expect(model.observations.find(item => item.id === "null")!.visitor).toBeNull();
    const output = JSON.stringify(model) + renderToStaticMarkup(createElement(JourneyRadarClient, { visitors: model.radar }));
    expect(output).not.toContain("visitor-a");
    expect(output).not.toContain("visitor-b");
    expect(output).not.toContain("iPad");
    expect(model.observations.every(item => item.pageAmbiguous === false)).toBe(true);
  });
  it("linha sem ID só complementa grupo com um único ID e marca fontes mistas", () => {
    const noId = row("no-id", { visitor_identity_id: null, event_type: "page_requested", trust: "browser_observation", occurrence_id_hmac: "one", page_path: null, occurred_at: "2026-09-26T12:00:00Z", attributes: { device: { model: "Desktop" }, utm_source: "meta", security: { vpn: false } } });
    const one = row("one", { visitor_identity_id: "visitor-one", occurrence_id_hmac: "one", occurred_at: "2026-09-26T12:00:01Z", attributes: { device: { model: "iPhone", os: "iOS" }, security: { vpn: null }, identity_signal: { visitor_found: false } } });
    const model = buildPersistedJourneyModel([noId, one], org, [], at);
    expect(model.funnelStats!.vsl2PageObservations).toBe(1);
    expect(model.identityConflictCount).toBe(0);
    expect(model.radar).toHaveLength(1);
    expect(model.radar[0]).toMatchObject({ deviceLabel: "iPhone · iOS", firstSource: "Meta", vpn: false, visitorFound: false, sourceSummary: "fontes mistas" });
    const html = renderToStaticMarkup(createElement(JourneyRadarClient, { visitors: model.radar }));
    expect(html).toContain("Grupo de ocorrência");
    expect(html).toContain("fontes mistas");
    expect(html).not.toContain("synthetic-base-");
  });
  it("cardinalidade zero conta página sem Radar; conflito corta transição antes e depois", () => {
    const noId = buildPersistedJourneyModel([row("zero", { visitor_identity_id: null })], org, [], at);
    expect(noId.pages[0]!.observations).toBe(1);
    expect(noId.radar).toHaveLength(0);
    const model = buildPersistedJourneyModel([
      row("prior", { visitor_identity_id: "a", occurred_at: "2026-09-26T12:00:00Z" }),
      row("amb-a", { visitor_identity_id: "a", occurrence_id_hmac: "shared", page_path: "/aplicacao-form-v2", occurred_at: "2026-09-26T12:00:10Z" }),
      row("amb-b", { visitor_identity_id: "b", occurrence_id_hmac: "shared", page_path: "/aplicacao-form-v2", occurred_at: "2026-09-26T12:00:11Z" }),
      row("after", { visitor_identity_id: "a", page_path: "/checkout-wh", occurred_at: "2026-09-26T12:00:20Z" }),
    ], org, [], at);
    expect(model.funnelStats!.formPageObservations).toBe(1);
    expect(model.funnelStats!.observedVslToFormPairs).toBe(0);
    expect(model.transitions).toHaveLength(0);
    expect(model.radar).toHaveLength(1);
    expect(model.radar[0]!.pages).toEqual(["/aplicacao-vsl-v2", "/checkout-wh"]);
    expect(model.radar[0]!.firstSource).toBeNull();
  });
  it.each([false, true])("mesmo request com páginas distintas falha fechado, mesmo visitor (inverso=%s)", inverse => {
    const vsl = row("vsl-conflict", { visitor_identity_id: "same", occurrence_id_hmac: "shared-pages", page_path: "/aplicacao-vsl-v2", occurred_at: inverse ? "2026-09-26T12:00:01Z" : "2026-09-26T12:00:00Z", attributes: { device: { model: "iPhone" }, utm_source: "meta" } });
    const form = row("form-conflict", { visitor_identity_id: "same", event_type: "page_requested", trust: "browser_observation", occurrence_id_hmac: "shared-pages", page_path: "/aplicacao-form-v2", occurred_at: inverse ? "2026-09-26T12:00:00Z" : "2026-09-26T12:00:01Z", attributes: { device: { model: "Desktop" }, utm_source: "google" } });
    const model = buildPersistedJourneyModel(inverse ? [form, vsl] : [vsl, form], org, [], at);
    expect(model.pageConflictCount).toBe(1);
    expect(model.identityConflictCount).toBe(0);
    expect(model.pages).toHaveLength(0);
    expect(model.funnelStats).toEqual({ vsl2PageObservations: 0, formPageObservations: 0, observedVslToFormPairs: 0, medianObservationIntervalSeconds: null });
    expect(model.transitions).toHaveLength(0);
    expect(model.radar).toHaveLength(0);
    expect(model.observations).toHaveLength(2);
    expect(model.observations.every(item => item.pageAmbiguous && !item.identityAmbiguous)).toBe(true);
    expect(model.observations[0]!.visitor).toMatch(/^Técnico #[a-f0-9]{12}$/);
    expect(model.observations.map(item => item.page).sort()).toEqual(["/aplicacao-form-v2", "/aplicacao-vsl-v2"]);
  });
  it.each([false, true])("conflito de página prevalece sobre IDs distintos e null (inverso=%s)", inverse => {
    const a = row("path-a", { visitor_identity_id: "a", occurrence_id_hmac: "same-request", page_path: "/aplicacao-vsl-v2" });
    const b = row("path-b", { visitor_identity_id: "b", occurrence_id_hmac: "same-request", page_path: "/aplicacao-form-v2" });
    const nullRow = row("path-null", { visitor_identity_id: null, event_type: "page_requested", occurrence_id_hmac: "same-request", page_path: null, attributes: { security: { vpn: false } } });
    const model = buildPersistedJourneyModel(inverse ? [b, nullRow, a] : [a, nullRow, b], org, [], at);
    expect(model.pageConflictCount).toBe(1);
    expect(model.identityConflictCount).toBe(0);
    expect(model.pages).toHaveLength(0);
    expect(model.radar).toHaveLength(0);
    expect(model.transitions).toHaveLength(0);
    expect(model.observations).toHaveLength(3);
    expect(model.observations.every(item => item.pageAmbiguous)).toBe(true);
    expect(new Set(model.observations.map(item => item.visitor)).size).toBe(3);
    expect(JSON.stringify(model)).not.toMatch(/"vpn":false|"firstSource":"Meta"/);
  });
  it("request sem página válida não cria denominador nem contexto", () => {
    const model = buildPersistedJourneyModel([row("no-page", { page_path: null, attributes: { device: { model: "iPhone" } } })], org, [], at);
    expect(model.pageConflictCount).toBe(0);
    expect(model.pages).toHaveLength(0);
    expect(model.radar).toHaveLength(0);
  });
  it("calcula mediana aritmética com quantidade par de intervalos observados", () => {
    const model = buildPersistedJourneyModel([
      row("v1", { occurred_at: "2026-09-26T12:00:00Z" }),
      row("f1", { page_path: "/aplicacao-form-v2", occurred_at: "2026-09-26T12:00:10Z" }),
      row("v2", { occurred_at: "2026-09-26T12:00:20Z" }),
      row("f2", { page_path: "/aplicacao-form-v2", occurred_at: "2026-09-26T12:00:40Z" }),
    ], org, [], at);
    expect(model.funnelStats!.observedVslToFormPairs).toBe(2);
    expect(model.funnelStats!.medianObservationIntervalSeconds).toBe(15);
  });
  it("UI não contém números estáticos nem linguagem de conversão/score", () => {
    const page = readFileSync("app/app/journey/page.tsx", "utf8");
    const radar = readFileSync("app/app/journey/_components/JourneyRadarClient.tsx", "utf8");
    const cockpit = readFileSync("app/app/journey/_components/analytics/AnalyticsCockpit.tsx", "utf8");
    expect(page + radar + cockpit).not.toMatch(/93%|Min 3s|Max 22s|intentScore|Revisitou após 24h|Velocidade da Decisão|Taxa de avanço/i);
    expect(radar).not.toContain("campaign-");
  });
});
