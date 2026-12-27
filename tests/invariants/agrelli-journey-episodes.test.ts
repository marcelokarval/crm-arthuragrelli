import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import { readJourneyEpisodes, type JourneyEpisodeFunnel } from "../../lib/agrelli/journey/analytics/episodes";
import { JOURNEY_EPISODES_CTES, JOURNEY_EPISODES_SQL } from "../../lib/agrelli/journey/analytics/episodes-query";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "../../lib/agrelli/journey/analytics/time";
import type { AnalyticsQuery } from "../../lib/agrelli/journey/analytics/contract";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({ connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres` });
afterAll(async () => { await pool.end(); });
const ref = (v: string) => createHash("sha256").update(v).digest("hex");
const origin = parseUtcMicroseconds("2026-01-01T00:00:00Z");
const at = (hour: number, microseconds = 0) => formatUtcMicroseconds(origin + BigInt(hour) * 3_600_000_000n + BigInt(microseconds));
async function worker(sql: string, values: unknown[] = []) {
  const c = await pool.connect();
  try { await c.query("begin"); await c.query("set local role agrelli_worker"); const out = await c.query(sql, values); await c.query("commit"); return out; }
  catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}
async function fixture(existingOrganization?: string) {
  const org = existingOrganization ?? randomUUID(), funnel = randomUUID(), site = randomUUID(), binding = randomUUID();
  await pool.query("insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic','Synthetic') on conflict(id) do nothing", [org, `episodes-${org}`]);
  const connection = (await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [org, ref(org), ref(site)])).rows[0].id as string;
  await pool.query("insert into agrelli_journey.sites(organization_id,id,owner_key) values($1,$2,'fixture')", [org, site]);
  await pool.query("insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1,$2,$3,$4,'fixture.v1','fixture.clock')", [org, binding, connection, site]);
  const pages = [];
  for (const name of ["A", "B", "target"]) {
    const page = randomUUID(), version = randomUUID();
    await pool.query("insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1,$2,$3)", [org, site, page]);
    await pool.query("insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','fixture.v1','2025-01-01')", [org, version, site, page, binding, connection, ref(name)]);
    pages.push({ site_id: site, page_id: page, page_version_id: version });
  }
  const policy = { version: "fixture.v1", window_ms: 86_400_000, interval: "half_open", reentry: "first_eligible_anchor", reach: "strictly_after_anchor", time_basis: "client_occurred_at", identity_scope: "organization_connection_technical_identity_funnel" } as const;
  const config: JourneyEpisodeFunnel = { organization_id: org, connection_id: connection, funnel_version_id: funnel, configuration_version: "fixture.v1", analytic_origin: at(-24), policy, entry_pages: [pages[0]!, pages[1]!], target_pages: [pages[2]!], known_history_gaps: [] };
  const query: AnalyticsQuery = { contract_version: "agrelli.journey.analytics.v1", connection_id: connection, funnel_version_id: funnel, cohort: { from: at(-24), to: at(120), timezone: "UTC" }, as_of: "2090-01-01T00:00:00Z", knowledge_mode: "as_known", policy, entry_pages: config.entry_pages, target_pages: config.target_pages, attribution: "entry_client_declared", relation: "eventual_reach", filters: [] };
  const read = (q: AnalyticsQuery = query, cfg = config) => readJourneyEpisodes({ query: worker }, org, q, { resolveFunnel: async () => cfg });
  async function publish(rows: { at: string; page?: string; occurrence?: string }[], event = randomUUID(), adapter = "fixture.v1", visitor = "visitor", publicationBinding = binding) {
    const payload = { contract_version: "fingerprint.ingest.360.v1", identifier_key_version: "v1", delivery_reference: ref(event + adapter),
      artifact: { ciphertext: Buffer.from("synthetic").toString("base64"), iv: Buffer.alloc(12).toString("base64"), auth_tag: Buffer.alloc(16).toString("base64"), key_version: "fixture", body_sha256: ref(event), byte_length: 9, body_fidelity: "semantic_json", api_format: "v4" },
      event: { event_reference: ref(event), visitor_reference: ref(visitor), occurred_at: at(0) },
      extraction: { adapter_version: adapter, schema_version: "v4", coverage: [], projection: { identity: [{ field: "visitor_id", source_path: "/identification/visitor_id", schema_path: "identification.visitor_id", availability: "available", reference: ref(visitor) }] } },
      arrivals: rows.map((r, i) => ({ occurrence_reference: ref(r.occurrence ?? `${event}-${i}`), occurred_at: r.at, clock_quality: "browser_observation", basis: "explicit_occurrence", page_path: r.page === "B" ? "/aplicacao-vsl-v3" : "/aplicacao-vsl-v2" })),
    };
    const sources = rows.map((r, i) => ({ occurrence_reference: payload.arrivals[i]!.occurrence_reference, binding_id: publicationBinding, route_reference: ref(r.page ?? "A"), identifier_key_version: "v1" }));
    const run = () => worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4) result", [org, connection, payload, JSON.stringify(sources)]);
    await run();
    return { run, payload, sources };
  }
  return { org, connection, config, query, read, publish, binding, pages };
}
const anchors = (result: Awaited<ReturnType<typeof readJourneyEpisodes>>) => result.windows.filter(w => w.episode_id !== null).map(w => w.started_at).sort();
it("replays the complete chain, preserves all recuts, and propagates late -12 beyond one window", async () => {
  const f = await fixture();
  for (const h of [0, 18, 36, 54, 72]) await f.publish([{ at: at(h) }]);
  const all = await f.read();
  expect(anchors(all)).toEqual([at(0), at(36), at(72)]);
  for (const [from, to] of [[0, 24], [24, 48], [48, 73], [19, 73]]) {
    const slice = await f.read({ ...f.query, cohort: { ...f.query.cohort, from: at(from!), to: at(to!) } });
    const ids = new Set(all.windows.filter(w => w.started_at >= at(from!) && w.started_at < at(to!)).map(w => w.episode_id));
    expect(slice.windows).toEqual(all.windows.filter(w => ids.has(w.episode_id)));
    expect(slice.memberships).toEqual(all.memberships.filter(m => ids.has(m.episode_id)));
  }
  await f.publish([{ at: at(-12) }]);
  expect(anchors(await f.read())).toEqual([at(-12), at(18), at(54)]);
});
it("does not renew deadlines; includes post-cohort targets but not arrivals at the deadline", async () => {
  const f = await fixture();
  await f.publish([{ at: at(0) }, { at: at(18), page: "B" }, { at: at(23), page: "target" }, { at: at(24), page: "target" }, { at: at(24) }]);
  const r = await f.read({ ...f.query, cohort: { ...f.query.cohort, from: at(0), to: at(1) } });
  expect(r.windows.map(w => w.deadline_at)).toEqual([at(24)]);
  expect(r.memberships.map(m => m.occurred_at)).toEqual([at(0), at(18), at(23)]);
  expect(anchors(await f.read())).toEqual([at(0), at(24)]);
});
it("counts one event and two arrivals, preserves return and lineage, and deduplicates replay", async () => {
  const f = await fixture();
  const p = await f.publish([{ at: at(0) }, { at: at(1), page: "B" }, { at: at(2) }]);
  const before = await f.read(); await p.run(); const after = await f.read();
  expect(after).toEqual(before);
  expect(after.provenance.source_event_count).toBe(1);
  expect(after.provenance.source_arrival_count).toBe(3);
  expect(after.memberships).toHaveLength(3);
  expect(after.memberships.every(m => m.lineage.length === 1 && m.lineage[0]?.snapshot_id === m.snapshot_ids?.[0] && m.lineage[0]?.context_revision_id === m.context_revision_ids?.[0])).toBe(true);
});
it("preserves 1us order, groups entry ties without UUID anchors and resumes after their deadline", async () => {
  const f = await fixture();
  await f.publish([{ at: at(0, 1) }, { at: at(0, 2), page: "target" }]);
  const exact = await f.read();
  expect(exact.windows[0]?.started_at).toBe(at(0, 1));
  expect(exact.memberships.map(m => m.occurred_at)).toEqual([at(0, 1), at(0, 2)]);
  await f.publish([{ at: at(0, 1), page: "B" }, { at: at(24, 1) }]);
  const tied = await f.read();
  expect(tied.windows[0]).toMatchObject({ anchor_arrival_id: null, episode_id: null, entry_tie_count: 2 });
  expect(tied.windows[1]?.started_at).toBe(at(24, 1));
  expect(tied.quality.arrivals.filter(a => a.reasons.includes("clock_tie"))).toHaveLength(3);
  expect(tied.memberships.filter(m => m.window_started_at === at(0, 1)).every(m => m.episode_id === null && !m.eligible)).toBe(true);
});
it("selects authoritative snapshot revisions and never falls back to an old good context", async () => {
  const f = await fixture(), event = randomUUID(), occurrence = randomUUID();
  await f.publish([{ at: at(0), occurrence }], event);
  const known = (await pool.query("select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') t")).rows[0].t as string;
  const original = await f.read({ ...f.query, as_of: known });
  await f.publish([{ at: at(0), page: "B", occurrence }], event, "fixture.v2");
  const corrected = await f.read({ ...f.query, knowledge_mode: "corrected" });
  expect(corrected.windows[0]?.anchor_page).toEqual(f.pages[1]);
  expect(await f.read({ ...f.query, as_of: known })).toEqual(original);
  await f.publish([{ at: at(0), page: "unknown", occurrence }], event, "fixture.v3");
  expect((await f.read()).windows).toHaveLength(0);
  expect((await f.read()).quality.arrivals[0]?.reasons).toContain("unresolved_page");
});
it("same-snapshot different context digests remain ambiguous without UUID fallback", async () => {
  const f = await fixture(), event = randomUUID(), occurrence = randomUUID();
  await f.publish([{ at: at(0), occurrence }], event);
  await f.publish([{ at: at(0), page: "B", occurrence }], event);
  const r = await f.read();
  expect(r.windows).toHaveLength(0);
  expect(r.quality.arrivals[0]?.reasons).toContain("incomplete_observation");
  expect(r.quality.examined).toBe(1);
});
it("keeps undated arrivals as unassignable quality, never reception-time anchors", async () => {
  const f = await fixture();
  await pool.query("insert into agrelli_journey.arrivals(organization_id,connection_id,occurrence_reference,clock_quality,basis) values($1,$2,$3,'indeterminate','explicit_occurrence')", [f.org, f.connection, ref("undated")]);
  const r = await f.read();
  expect(r.windows).toEqual([]);
  expect(r.quality).toMatchObject({ scope: "analytic_prefix_and_undated", examined: 1, eligible: 0, excluded_distinct: 1 });
  expect(r.quality.arrivals[0]?.reasons).toContain("missing_clock");
});
it("keeps tenant/connection isolation and rejects a known retained-history gap", async () => {
  const one = await fixture(), two = await fixture();
  await one.publish([{ at: at(0) }]); await two.publish([{ at: at(0) }]);
  expect((await one.read()).windows[0]?.partition_key).not.toBe((await two.read()).windows[0]?.partition_key);
  await expect(readJourneyEpisodes({ query: worker }, two.org, one.query, { resolveFunnel: async () => ({ ...one.config, organization_id: two.org }) })).rejects.toThrow("journey_episodes_unavailable");
  await expect(one.read(one.query, { ...one.config, known_history_gaps: [{ from: at(0), to: at(1), reason: "retention" }] })).rejects.toThrow("journey_episodes_unavailable");
});
it("entry/target/episode filters do not alter anchors and worker needs no table SELECT", async () => {
  const f = await fixture(); await f.publish([{ at: at(0) }, { at: at(18) }, { at: at(36) }]);
  const before = await f.read();
  const filtered = await f.read({ ...f.query, filters: [{ scope: "target", correlation: "same_arrival_snapshot", predicates: [{ field: "device.device", operator: "eq", value: "iphone" }] }] });
  expect(filtered.windows).toEqual(before.windows);
  expect((await pool.query("select has_table_privilege('agrelli_worker','agrelli_journey.arrivals','SELECT') allowed")).rows[0].allowed).toBe(false);
});
it("exposes relational CTEs for downstream aggregation before transport", async () => {
  const f = await fixture(); await f.publish([{ at: at(0) }, { at: at(18) }, { at: at(36) }]);
  const q = JOURNEY_EPISODES_CTES + " select count(*)::int n from selected where anchor_arrival_id is not null";
  const result = await worker(q, [f.org, f.connection, f.query.as_of, f.config.analytic_origin, f.query.cohort.from, f.query.cohort.to, f.config.policy.window_ms, JSON.stringify(f.config.entry_pages), f.config.policy.time_basis, f.config.funnel_version_id]);
  expect(result.rows[0].n).toBe(2);
});

it("does not combine incompatible clock domains in the same technical partition", async () => {
  const f = await fixture();
  await f.publish([{ at: at(0) }]);
  const binding = randomUUID();
  await pool.query("insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1,$2,$3,$4,'fixture.other','other.clock')", [f.org, binding, f.connection, f.pages[0]!.site_id]);
  await pool.query("insert into agrelli_journey.page_versions(organization_id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,'v1','fixture.other','2025-01-01')", [f.org, f.pages[0]!.site_id, f.pages[0]!.page_id, binding, f.connection, ref("other")]);
  await f.publish([{ at: at(1), page: "other" }], randomUUID(), "fixture.v1", "visitor", binding);
  const r = await f.read();
  expect(r.windows).toEqual([]);
  expect(r.quality.arrivals).toHaveLength(2);
  expect(r.quality.arrivals.every(a => a.reasons.includes("incompatible_clock"))).toBe(true);
});
it("preserves conflicting historical key versions as ambiguous identity", async () => {
  const f = await fixture(); const p = await f.publish([{ at: at(0) }]);
  const context = (await pool.query("select id from agrelli_journey.arrival_context_revisions where organization_id=$1", [f.org])).rows[0].id;
  await pool.query("insert into agrelli_journey.arrival_page_sources(organization_id,context_revision_id,connection_id,binding_id,site_id,route_reference,identifier_key_version) values($1,$2,$3,$4,$5,$6,'v2')", [f.org, context, f.connection, f.binding, f.pages[0]!.site_id, p.sources[0]!.route_reference]);
  const r = await f.read();
  expect(r.windows).toEqual([]);
  expect(r.quality.arrivals[0]?.reasons).toContain("ambiguous_identity");
});
it("a permuted UUID order cannot turn tied entries into an anchor", async () => {
  for (const pageOrder of [["A", "B"], ["B", "A"]]) {
    const f = await fixture();
    for (const page of pageOrder) await f.publish([{ at: at(0), page }]);
    const result = await f.read();
    expect(result.windows.map(w => [w.started_at, w.anchor_arrival_id, w.entry_tie_count])).toEqual([[at(0), null, 2]]);
  }
});
it("the SQL integrity relation detects broken snapshot references before formation", async () => {
  const f = await fixture(); await f.publish([{ at: at(0) }]);
  const original = (await worker("select agrelli_journey.source_facts_v1($1,$2,$3) doc", [f.org, f.connection, f.query.as_of])).rows[0].doc;
  // Sabotagem sintética da entrada T02, sem tocar função instalada ou fatos persistidos.
  const broken = { ...original, arrivals: original.arrivals.map((a: Record<string, unknown>) => ({ ...a, snapshot_id: randomUUID() })) };
  const sql = JOURNEY_EPISODES_SQL.replace("agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz)", "$11::jsonb");
  const r = (await worker(sql, [f.org, f.connection, f.query.as_of, f.config.analytic_origin, f.query.cohort.from, f.query.cohort.to, f.config.policy.window_ms, JSON.stringify(f.config.entry_pages), f.config.policy.time_basis, f.config.funnel_version_id, JSON.stringify(broken)])).rows[0].result;
  expect(r.integrity_ok).toBe(false);
  expect(r.windows).toEqual([]);
});

it("the same reference in two connections of one tenant cannot share episodes", async () => {
  const one = await fixture(), two = await fixture(one.org);
  await one.publish([{ at: at(0) }, { at: at(1) }]);
  await two.publish([{ at: at(0) }]);
  const a = await one.read(), b = await two.read();
  expect(a.provenance.organization_id).toBe(b.provenance.organization_id);
  expect(a.provenance.source_arrival_count).toBe(2);
  expect(b.provenance.source_arrival_count).toBe(1);
  expect(a.windows[0]?.partition_key).not.toBe(b.windows[0]?.partition_key);
});

it("canonicalizes a permuted factual collection without changing anchors or manifest digest", async () => {
  const f = await fixture();
  for (const h of [0, 18, 36]) await f.publish([{ at: at(h) }, { at: at(h + 1), page: "target" }]);
  const doc = (await worker("select agrelli_journey.source_facts_v1($1,$2,$3) doc", [f.org, f.connection, f.query.as_of])).rows[0].doc;
  const sql = JOURNEY_EPISODES_SQL.replace("agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz)", "$11::jsonb");
  const args = [f.org, f.connection, f.query.as_of, f.config.analytic_origin, f.query.cohort.from, f.query.cohort.to, f.config.policy.window_ms, JSON.stringify(f.config.entry_pages), f.config.policy.time_basis, f.config.funnel_version_id];
  const original = (await worker(sql, [...args, JSON.stringify(doc)])).rows[0].result;
  const permuted = { ...doc, events: [...doc.events].reverse(), arrivals: [...doc.arrivals].reverse() };
  expect((await worker(sql, [...args, JSON.stringify(permuted)])).rows[0].result).toEqual(original);
});

async function sessionQuery(sql: string, values: unknown[], timezone: string, hashagg: string) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select set_config('TimeZone',$1,true),set_config('enable_hashagg',$2,true)", [timezone, hashagg]);
    await c.query("set local role agrelli_worker");
    const result = await c.query(sql, values);
    await c.query("commit");
    return result;
  } catch (error) { await c.query("rollback"); throw error; } finally { c.release(); }
}
it("canonicalizes cutoff and every factual timestamp across UTC and America/Bahia sessions", async () => {
  const f = await fixture();
  const read = (timezone: string, query = f.query) => readJourneyEpisodes({ query: (sql, values) => sessionQuery(sql, values, timezone, "on") }, f.org, query, { resolveFunnel: async () => f.config });
  const emptyQuery = { ...f.query, as_of: "2026-10-02T12:00:00.000001Z" };
  expect(await read("America/Bahia", emptyQuery)).toEqual(await read("UTC", emptyQuery));
  await f.publish([{ at: at(0, 1) }, { at: at(1, 2), page: "target" }]);
  expect(await read("America/Bahia")).toEqual(await read("UTC"));
});
it("orders set-derived quality arrays independently of hash aggregation plans", async () => {
  const f = await fixture(), event = randomUUID(), occurrence = randomUUID();
  await f.publish([{ at: at(0) }, { at: at(0), page: "B" }]);
  await f.publish([{ at: at(1), page: "unknown", occurrence }], event);
  await f.publish([{ at: at(1), page: "B", occurrence }], event);
  const read = (hashagg: string) => readJourneyEpisodes({ query: (sql, values) => sessionQuery(sql, values, "UTC", hashagg) }, f.org, f.query, { resolveFunnel: async () => f.config });
  const hashed = await read("on"), sorted = await read("off");
  expect(hashed).toEqual(sorted);
  expect(hashed.memberships.some(m => m.reasons.length >= 3)).toBe(true);
  for (const m of hashed.memberships) expect(m.reasons).toEqual([...m.reasons].sort());
});
