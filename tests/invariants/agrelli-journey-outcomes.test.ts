import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import { readJourneyEpisodes, type JourneyEpisodeFunnel } from "../../lib/agrelli/journey/analytics/episodes";
import { readJourneyOutcomes, OUTCOME_RULE_VERSION } from "../../lib/agrelli/journey/analytics/outcomes";
import { JOURNEY_OUTCOMES_SQL } from "../../lib/agrelli/journey/analytics/outcomes-query";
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
  async function publish(rows: { at: string; page?: string; occurrence?: string; clock?: string }[], event = randomUUID(), adapter = "fixture.v1", visitor = "visitor", publicationBinding = binding) {
    const payload = { contract_version: "fingerprint.ingest.360.v1", identifier_key_version: "v1", delivery_reference: ref(event + adapter),
      artifact: { ciphertext: Buffer.from("synthetic").toString("base64"), iv: Buffer.alloc(12).toString("base64"), auth_tag: Buffer.alloc(16).toString("base64"), key_version: "fixture", body_sha256: ref(event), byte_length: 9, body_fidelity: "semantic_json", api_format: "v4" },
      event: { event_reference: ref(event), visitor_reference: ref(visitor), occurred_at: at(0) },
      extraction: { adapter_version: adapter, schema_version: "v4", coverage: [], projection: { identity: [{ field: "visitor_id", source_path: "/identification/visitor_id", schema_path: "identification.visitor_id", availability: "available", reference: ref(visitor) }] } },
      arrivals: rows.map((r, i) => ({ occurrence_reference: ref(r.occurrence ?? `${event}-${i}`), occurred_at: r.at, clock_quality: r.clock ?? "browser_observation", basis: "explicit_occurrence", page_path: r.page === "B" ? "/aplicacao-vsl-v3" : "/aplicacao-vsl-v2" })),
    };
    const sources = rows.map((r, i) => ({ occurrence_reference: payload.arrivals[i]!.occurrence_reference, binding_id: publicationBinding, route_reference: ref(r.page ?? "A"), identifier_key_version: "v1" }));
    const run = () => worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4) result", [org, connection, payload, JSON.stringify(sources)]);
    await run();
    return { run, payload, sources };
  }
  return { org, connection, config, query, read, publish, binding, pages };
}

const deps = (f: Awaited<ReturnType<typeof fixture>>, sufficient = false) => ({
 resolveFunnel: async () => f.config,
 ...(sufficient ? {loadVerifiedCoverage: async () => [{
  organization_id:f.org,connection_id:f.connection,funnel_version_id:f.config.funnel_version_id,
  configuration_version:f.config.configuration_version,rule_version:OUTCOME_RULE_VERSION,
  target_page:f.pages[2],clock_domain:"fixture.clock",from:at(-24),through:at(120),
  known_at:f.query.as_of,evidence_ref:f.binding,evidence_digest:ref("synthetic-coverage-only"),
 }]} : {}),
});
const outcomes = (f: Awaited<ReturnType<typeof fixture>>, sufficient=false, query=f.query) =>
 readJourneyOutcomes({query:worker},f.org,query,deps(f,sufficient));
it("strict first target, repeats, ties, 1us and replay preserve the episode",async()=>{
 const f=await fixture();
 const p=await f.publish([{at:at(0)},{at:at(0,1),page:"target"},{at:at(0,1),page:"target"},{at:at(1),page:"target"},{at:at(24),page:"target"}]);
 const r=await outcomes(f), o=r.outcomes[0]!;
 expect(o.state).toEqual({maturity:"matured",reach:"reached"});
 expect(o.elapsed_ms).toBe(.001); expect(o.target_count).toBe(3); expect(o.first_tie_count).toBe(2);
 expect(o.reasons).toContain("clock_tie"); expect(o.evidence.snapshot_ids).toHaveLength(1);
 expect(r.elapsed).toMatchObject({clock_compatible_n:1,p50_ms:.001,p90_ms:.001});
 await p.run(); expect(await outcomes(f)).toEqual(r);
 const q={...f.query,cohort:{...f.query.cohort,to:at(0,1)}};
 expect((await outcomes(f,false,q)).outcomes).toEqual(r.outcomes);
});
it("absence is unknown unless synthetic coverage covers the whole rule interval",async()=>{
 const f=await fixture(); await f.publish([{at:at(0)}]);
 expect((await outcomes(f)).outcomes[0]).toMatchObject({state:{reach:"indeterminate"},reasons:["incomplete_observation"]});
 expect((await outcomes(f,true)).outcomes[0]).toMatchObject({state:{reach:"not_observed"},reasons:[]});
 const d=deps(f,true), records=await d.loadVerifiedCoverage!();
 records[0]!.through=at(23);
 expect((await readJourneyOutcomes({query:worker},f.org,f.query,{...d,loadVerifiedCoverage:async()=>records})).outcomes[0]?.state.reach).toBe("indeterminate");
});
it("anchor tie target is not reach and invalidates a negative even with coverage",async()=>{
 const f=await fixture();await f.publish([{at:at(0)},{at:at(0),page:"target"},{at:at(24),page:"target"}]);
 const o=(await outcomes(f,true)).outcomes[0]!;
 expect(o.state.reach).toBe("indeterminate");expect(o.reasons).toContain("clock_tie");expect(o.target_count).toBe(0);
});
it("unresolved and undated facts prevent a manufactured negative",async()=>{
 const f=await fixture();await f.publish([{at:at(0)},{at:at(1),page:"unknown"}]);
 expect((await outcomes(f,true)).outcomes[0]?.reasons).toContain("unresolved_page");
 expect((await outcomes(f,true)).outcomes[0]?.state.reach).toBe("indeterminate");
});
it("maturation is independent of reach and quantiles exclude open reached episodes",async()=>{
 const f=await fixture();
 // Future knowledge is synthetic; source receipt/catalogue remain known before that cutoff.
 const now=(await pool.query("select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') t")).rows[0].t as string;
 const start=formatUtcMicroseconds(parseUtcMicroseconds(now)+86_400_000_000n);
 const target=formatUtcMicroseconds(parseUtcMicroseconds(start)+1n);
 const cutoff=formatUtcMicroseconds(parseUtcMicroseconds(start)+2n);
 await f.publish([{at:start},{at:target,page:"target"}]);
 const q={...f.query,as_of:cutoff,cohort:{...f.query.cohort,from:start,to:cutoff}};
 const r=await outcomes(f,false,q);expect(r.outcomes[0]?.state).toEqual({maturity:"open",reach:"reached"});
 expect(r.elapsed).toMatchObject({clock_compatible_n:0,p50_ms:null,p90_ms:null});
 const end=formatUtcMicroseconds(parseUtcMicroseconds(start)+86_400_000_000n);
 expect((await outcomes(f,false,{...q,as_of:end})).outcomes[0]?.state.maturity).toBe("matured");
});
it("quantiles interpolate distinct episode durations, never target repetition counts",async()=>{
 const f=await fixture();
 await f.publish([{at:at(0)},{at:at(0,1000),page:"target"},{at:at(0,2000),page:"target"}],randomUUID(),"fixture.v1","one");
 await f.publish([{at:at(0)},{at:at(0,4000),page:"target"}],randomUUID(),"fixture.v1","two");
 const r=await outcomes(f);expect(r.elapsed).toMatchObject({clock_compatible_n:2,p50_ms:2.5,p90_ms:3.7});
});
it("returns preserve membership but eventual reach is not adjacency",async()=>{
 const f=await fixture();await f.publish([{at:at(0)},{at:at(1),page:"B"},{at:at(2)},{at:at(3),page:"target"}]);
 const r=await outcomes(f);expect(r.outcomes).toHaveLength(1);expect(r.outcomes[0]?.elapsed_ms).toBe(10_800_000);
 expect(r.relations[0]?.relation).toBe("eventual_reach");
 expect(r.adjacency.map(a=>[a.source_page.page_id,a.target_page.page_id]).sort()).toEqual([
 [f.pages[0]!.page_id,f.pages[1]!.page_id],[f.pages[1]!.page_id,f.pages[0]!.page_id],
 [f.pages[0]!.page_id,f.pages[2]!.page_id]].sort());
 const formed=await f.read();expect(r.outcomes[0]?.episode_id).toBe(formed.windows[0]?.episode_id);
 expect(r.outcomes[0]?.started_at).toBe(formed.windows[0]?.started_at);
});
it("golden synthetic source: A600=120+480 B400=40+360 and unknown coverage stays indeterminate",async()=>{
 const f=await fixture();await f.publish([{at:at(0)},{at:at(1),page:"target"}]);
 const doc=(await worker("select agrelli_journey.source_facts_v1($1,$2,$3) doc",[f.org,f.connection,f.query.as_of])).rows[0].doc;
 const source={...doc,events:[] as Record<string,unknown>[],arrivals:[] as Record<string,unknown>[]};
 for(let i=0;i<1000;i++){
  const event_id=randomUUID(),snapshot_id=randomUUID(),source_record_id=randomUUID(),extraction_run_id=randomUUID(),visitor_reference=ref(`golden-${i}`);
  const ids={event_id,snapshot_id,source_record_id,extraction_run_id,visitor_reference};
  source.events.push({...doc.events[0],...ids});
  const anchor=doc.arrivals.find((a:Record<string,unknown>)=>a.page_id===f.pages[0]!.page_id);
  const target=doc.arrivals.find((a:Record<string,unknown>)=>a.page_id===f.pages[2]!.page_id);
  source.arrivals.push({...anchor,...ids,arrival_id:randomUUID(),context_revision_id:randomUUID(),...(i<600?f.pages[0]:f.pages[1])});
  if(i<120 || (i>=600 && i<640))source.arrivals.push({...target,...ids,arrival_id:randomUUID(),context_revision_id:randomUUID()});
 }
 const client={query:(sql:string,args:unknown[])=>worker(sql.replace("agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz)","$13::jsonb"),[...args,JSON.stringify(source)])};
 const r=await readJourneyOutcomes(client,f.org,f.query,deps(f,true));
 expect(r.totals).toMatchObject({episodes_total:1000,matured_reached:160,matured_without_observed_reach:840,matured_indeterminate:0});
 const A=r.entry_segments.find(s=>s.page.page_id===f.pages[0]!.page_id)!, B=r.entry_segments.find(s=>s.page.page_id===f.pages[1]!.page_id)!;
 expect(A.counts).toMatchObject({episodes_total:600,matured_reached:120,matured_without_observed_reach:480});
 expect(B.counts).toMatchObject({episodes_total:400,matured_reached:40,matured_without_observed_reach:360});
 expect((await readJourneyOutcomes(client,f.org,f.query,deps(f))).totals).toMatchObject({matured_reached:160,matured_indeterminate:840,matured_without_observed_reach:0});
 source.events.reverse();source.arrivals.reverse();
 expect(await readJourneyOutcomes(client,f.org,f.query,deps(f,true))).toEqual(r);
});
it("retains all target repetitions without expanding public witness arrays",async()=>{
 const f=await fixture();await f.publish([{at:at(0)}]);
 for(let batch=0;batch<4;batch++) await f.publish(Array.from({length:30},(_,i)=>({at:at(0,batch*30+i+1),page:"target"})));
 const r=await outcomes(f);expect(r.outcomes[0]?.target_witnesses).toHaveLength(120);
 expect(r.outcomes[0]?.evidence.snapshot_ids.length).toBeLessThanOrEqual(2);
});
it("fixed relational seam exists before first target and no filter SQL is accepted",()=>{
 expect(JOURNEY_OUTCOMES_SQL.indexOf("filtered_target_candidates as")).toBeLessThan(JOURNEY_OUTCOMES_SQL.indexOf("first_target as"));
});

it("known future incompatible clock cannot certify a negative from its own timestamp",async()=>{
 const f=await fixture();await f.publish([{at:at(0)},{at:"2091-01-01T00:00:00.000001Z",page:"target"}]);
 const r=await outcomes(f,true);
 expect(r.outcomes[0]?.state.reach).toBe("indeterminate");
 expect(r.outcomes[0]?.reasons).toContain("incompatible_clock");
});

it("adjacency cannot skip an ambiguous timestamp or ineligible middle arrival",async()=>{
 for(const middle of [[{at:at(1),page:"B"},{at:at(1),page:"B"}],[{at:at(1),page:"unknown"}]]){
 const f=await fixture();await f.publish([{at:at(0)},...middle,{at:at(2),page:"target"}]);
 const r=await outcomes(f);expect(r.outcomes[0]?.state.reach).toBe("reached");expect(r.adjacency).toEqual([]);
 }
});
it("late known target changes corrected results without rewriting earlier as-known cut",async()=>{
 const f=await fixture();await f.publish([{at:at(0)}]);
 const known=(await pool.query("select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') t")).rows[0].t as string;
 const q={...f.query,as_of:known};const before=await outcomes(f,false,q);
 await f.publish([{at:at(1),page:"target"}]);
 expect((await outcomes(f)).totals.matured_reached).toBe(1);
 expect(await outcomes(f,false,q)).toEqual(before);
});

it("unusable clock before analytic origin does not prove it was outside the episode",async()=>{
 const f=await fixture();await f.publish([{at:at(0)},{at:at(-48),page:"target",clock:"provider_event"}]);
 const r=await outcomes(f,true);expect(r.outcomes[0]?.state.reach).toBe("indeterminate");
 expect(r.outcomes[0]?.reasons).toContain("incompatible_clock");
});
it("coverage for a different clock domain cannot certify the episode",async()=>{
 const f=await fixture();await f.publish([{at:at(0)}]);
 const d=deps(f,true),records=await d.loadVerifiedCoverage!();records[0]!.clock_domain="other.clock";
 const r=await readJourneyOutcomes({query:worker},f.org,f.query,{...d,loadVerifiedCoverage:async()=>records});
 expect(r.outcomes[0]?.state.reach).toBe("indeterminate");
});

it.each(["ambiguous_identity","missing_identity"] as const)("adjacency does not jump over %s while reach remains proved",async(identity_state)=>{
 const f=await fixture();await f.publish([{at:at(0)},{at:at(2),page:"target"}]);
 await f.publish([{at:at(1),page:"B"}],randomUUID(),"fixture.v1","uncertain");
 const doc=(await worker("select agrelli_journey.source_facts_v1($1,$2,$3) doc",[f.org,f.connection,f.query.as_of])).rows[0].doc;
 const middle=doc.arrivals.find((a:Record<string,unknown>)=>a.page_id===f.pages[1]!.page_id);
 const corrected={...doc,
  events:doc.events.map((e:Record<string,unknown>)=>e.snapshot_id===middle.snapshot_id?{...e,identity_state,visitor_reference:null}:e),
  arrivals:doc.arrivals.map((a:Record<string,unknown>)=>a.arrival_id===middle.arrival_id?{...a,identity_state,visitor_reference:null}:a),
 };
 const client={query:(sql:string,args:unknown[])=>worker(sql.replace("agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz)","$13::jsonb"),[...args,JSON.stringify(corrected)])};
 const r=await readJourneyOutcomes(client,f.org,f.query,deps(f));
 expect(r.outcomes).toHaveLength(1);expect(r.outcomes[0]?.state.reach).toBe("reached");
 expect(r.outcomes[0]?.reasons).toContain(identity_state);expect(r.adjacency).toEqual([]);
 // With a usable clock outside this episode, uncertainty need not suppress it.
 corrected.arrivals=corrected.arrivals.map((a:Record<string,unknown>)=>a.arrival_id===middle.arrival_id?{...a,occurred_at:at(25)}:a);
 const outside=await readJourneyOutcomes(client,f.org,f.query,deps(f));
 expect(outside.outcomes[0]?.state.reach).toBe("reached");
 expect(outside.outcomes[0]?.reasons).not.toContain(identity_state);
 expect(outside.adjacency).toHaveLength(1);
 expect(outside.adjacency[0]).toMatchObject({source_page:f.pages[0],target_page:f.pages[2]});
});
