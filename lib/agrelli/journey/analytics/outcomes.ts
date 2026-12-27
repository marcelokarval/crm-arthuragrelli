import { createHash } from "node:crypto";
import { z } from "zod";
import {
 analyticsEvidenceItemSchema, analyticsEpisodeStateSchema, analyticsPageKey, analyticsPageSchema,
 analyticsQualityReasonSchema, analyticsQuerySchema, analyticsTimestampSchema, analyticsRelationId,
 type AnalyticsQuery,
} from "./contract";
import { journeyEpisodeFunnelSchema, type JourneyEpisodeClient, type JourneyEpisodeDependencies } from "./episodes";
import { JOURNEY_EPISODES_QUERY_VERSION } from "./episodes-query";
import { JOURNEY_OUTCOMES_QUERY_VERSION, JOURNEY_OUTCOMES_SQL } from "./outcomes-query";
import { summarizeEpisodes } from "./policy";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "./time";

export const OUTCOME_RULE_VERSION = "journey.eventual-reach.unfiltered.v1" as const;
const uuid = z.uuid().toLowerCase(), timestamp = analyticsTimestampSchema;
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const canonical = (v: string) => formatUtcMicroseconds(parseUtcMicroseconds(v));
/** A schema checks shape, not coverage truth. Only a trusted server adapter may
 * return these records, after checking the referenced recoverable evidence.
 * No implementation of that operational adapter is delivered in T04.
 */
export const journeyVerifiedCoverageSchema = z.strictObject({
 organization_id: uuid, connection_id: uuid, funnel_version_id: uuid,
 configuration_version: z.string().min(1), rule_version: z.literal(OUTCOME_RULE_VERSION),
 target_page: analyticsPageSchema, clock_domain: z.string().min(1),
 from: timestamp, through: timestamp, known_at: timestamp,
 evidence_ref: uuid, evidence_digest: digest,
}).superRefine((c, ctx) => {
 if (parseUtcMicroseconds(c.from) >= parseUtcMicroseconds(c.through)
 || parseUtcMicroseconds(c.known_at) < parseUtcMicroseconds(c.through))
 ctx.addIssue({ code: "custom", message: "coverage_interval_invalid" });
});
export interface JourneyOutcomeDependencies extends JourneyEpisodeDependencies {
 /** Optional server dependency, NOT client JSON. Verify continuous pipeline
  * capability, rule/clock scope, retained evidence and absence of known gaps.
  * Missing adapter deliberately means unknown, never sufficient.
  */
 loadVerifiedCoverage?(scope: {
  organizationId: string; connectionId: string; funnelVersionId: string;
  configurationVersion: string; ruleVersion: typeof OUTCOME_RULE_VERSION; knownAt: string;
 }): Promise<unknown>;
}
const lineage = z.array(z.strictObject({
 event_id: uuid.nullable(), snapshot_id: uuid.nullable(), context_revision_id: uuid.nullable(),
 context_digest: digest.nullable(), source_record_id: uuid.nullable(), page_source_id: uuid.nullable(),
}));
const outcome = z.strictObject({
 partition_key: z.string(), anchor_arrival_id: uuid, anchor_page: analyticsPageSchema,
 started_at: timestamp, deadline_at: timestamp, state: analyticsEpisodeStateSchema,
 target_arrival_id: uuid.nullable(), target_page: analyticsPageSchema.nullable(),
 elapsed_ms: z.number().positive().nullable(), reasons: z.array(analyticsQualityReasonSchema),
 coverage: z.enum(["sufficient", "unknown"]), anchor_lineage: lineage,
 target_witnesses: z.array(z.strictObject({ arrival_id: uuid, occurred_at: timestamp, lineage })),
 target_count: count, first_tie_count: count,
});
const resultSchema = z.strictObject({
 integrity_ok: z.boolean(), source_digest: digest, outcomes: z.array(outcome),
 adjacency:z.array(z.strictObject({partition_key:z.string(),window_started_at:timestamp,
  source_arrival_id:uuid,target_arrival_id:uuid,source_page:analyticsPageSchema,target_page:analyticsPageSchema})),
 elapsed: z.strictObject({ clock_compatible_n: count, p50_ms: z.number().positive().nullable(), p90_ms: z.number().positive().nullable() }),
 excluded_tied_windows: count,
});
function episodeId(partition: string, anchor: string, version: string) {
 const h = hash([JOURNEY_EPISODES_QUERY_VERSION, version, partition, anchor]);
 return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;
}
/** One SQL statement reuses T03 formation. Only episode outcomes and target
 * witnesses cross the boundary; the full factual prefix stays in PostgreSQL.
 */
export async function readJourneyOutcomes(client: JourneyEpisodeClient, organizationId: string,
 input: AnalyticsQuery, dependencies: JourneyOutcomeDependencies) {
 try {
  const organization = uuid.parse(organizationId), query = analyticsQuerySchema.parse(input);
  if (query.filters.length) throw new Error("filters_require_T05");
  const config = journeyEpisodeFunnelSchema.parse(await dependencies.resolveFunnel({
   organizationId: organization, connectionId: query.connection_id, funnelVersionId: query.funnel_version_id,
  }));
  const keys = (pages: typeof config.entry_pages) => pages.map(analyticsPageKey).sort();
  if (config.organization_id !== organization || config.connection_id !== query.connection_id.toLowerCase()
   || config.funnel_version_id !== query.funnel_version_id.toLowerCase()
   || hash(config.policy) !== hash(query.policy) || hash(keys(config.entry_pages)) !== hash(keys(query.entry_pages))
   || hash(keys(config.target_pages)) !== hash(keys(query.target_pages))) throw new Error("scope");
  const origin = parseUtcMicroseconds(config.analytic_origin), known = parseUtcMicroseconds(query.as_of);
  if (origin > parseUtcMicroseconds(query.cohort.from) || config.known_history_gaps.some(g =>
   parseUtcMicroseconds(g.from)<=known && (g.to===null || parseUtcMicroseconds(g.to)>origin))) throw new Error("prefix");
  formatUtcMicroseconds(known+BigInt(config.policy.window_ms)*1000n);
  const coverage = z.array(journeyVerifiedCoverageSchema).parse(await dependencies.loadVerifiedCoverage?.({
   organizationId: organization, connectionId: config.connection_id, funnelVersionId: config.funnel_version_id,
   configurationVersion: config.configuration_version, ruleVersion: OUTCOME_RULE_VERSION, knownAt: canonical(query.as_of),
  }) ?? []).map(c=>({...c,from:canonical(c.from),through:canonical(c.through),known_at:canonical(c.known_at)}))
   .sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if (coverage.some(c => c.organization_id!==organization || c.connection_id!==config.connection_id
   || c.funnel_version_id!==config.funnel_version_id || c.configuration_version!==config.configuration_version
   || analyticsPageKey(c.target_page)!==analyticsPageKey(config.target_pages[0])
   || parseUtcMicroseconds(c.known_at)>known)) throw new Error("coverage_scope");
  const response = await client.query(JOURNEY_OUTCOMES_SQL,[organization,config.connection_id,canonical(query.as_of),
   canonical(config.analytic_origin),canonical(query.cohort.from),canonical(query.cohort.to),config.policy.window_ms,
   JSON.stringify(config.entry_pages),config.policy.time_basis,config.funnel_version_id,
   JSON.stringify(config.target_pages[0]),JSON.stringify(coverage)]);
  if (response.rows.length!==1) throw new Error("rows");
  const data = resultSchema.parse(response.rows[0]?.result);
  if (!data.integrity_ok) throw new Error("integrity");
  const outcomes = data.outcomes.map(o => {
   const start=parseUtcMicroseconds(o.started_at), end=parseUtcMicroseconds(o.deadline_at);
   if (end!==start+BigInt(config.policy.window_ms)*1000n || start<parseUtcMicroseconds(query.cohort.from)
    || start>=parseUtcMicroseconds(query.cohort.to) || start>known
    || o.state.maturity!==(known>=end?"matured":"open")
    || o.target_count!==o.target_witnesses.length
    || new Set(o.target_witnesses.map(t=>t.arrival_id)).size!==o.target_count
    || (o.state.reach==="not_observed" && (o.coverage!=="sufficient" || o.reasons.length))) throw new Error("outcome_integrity");
   const targets=[...o.target_witnesses].sort((a,b)=> {
    const delta=parseUtcMicroseconds(a.occurred_at)-parseUtcMicroseconds(b.occurred_at);
    return delta<0n?-1:delta>0n?1:a.arrival_id.localeCompare(b.arrival_id);
   });
   if (targets.some(t=>parseUtcMicroseconds(t.occurred_at)<=start || parseUtcMicroseconds(t.occurred_at)>=end
    || parseUtcMicroseconds(t.occurred_at)>known)) throw new Error("target_interval");
   const first=targets[0];
   if ((o.state.reach==="reached")!==!!first || (first && (o.target_arrival_id!==first.arrival_id
    || o.elapsed_ms!==Number(parseUtcMicroseconds(first.occurred_at)-start)/1000
    || o.first_tie_count!==targets.filter(t=>parseUtcMicroseconds(t.occurred_at)===parseUtcMicroseconds(first.occurred_at)).length
    || !o.target_page || analyticsPageKey(o.target_page)!==analyticsPageKey(config.target_pages[0])))) throw new Error("first_target");
   // Minimal witnesses support the assertion; all repetitions/lineage remain internal.
   const anchorWitness=o.anchor_lineage.find(l=>l.snapshot_id && l.context_revision_id);
   const targetWitness=first?.lineage.find(l=>l.snapshot_id && l.context_revision_id);
   if (!anchorWitness || (first && !targetWitness)) throw new Error("witness_missing");
   const witnesses=[anchorWitness,...(targetWitness?[targetWitness]:[])];
   const id=episodeId(o.partition_key,o.anchor_arrival_id,config.configuration_version);
   const evidence=analyticsEvidenceItemSchema.parse({ references_scope:"minimal_witnesses", episode_id:id,anchor_arrival_id:o.anchor_arrival_id,
    target_arrival_id:o.target_arrival_id,anchor_page:o.anchor_page,target_page:o.target_page,
    started_at:o.started_at,deadline_at:o.deadline_at,state:o.state,elapsed_ms:o.elapsed_ms,
    reasons:o.reasons,snapshot_ids:[...new Set(witnesses.map(w=>w.snapshot_id))],
    context_revision_ids:[...new Set(witnesses.map(w=>w.context_revision_id))],
   });
   return {...o,episode_id:id,evidence};
  });
  if (new Set(outcomes.map(o=>o.episode_id)).size!==outcomes.length) throw new Error("duplicate_episode");
  const totals=summarizeEpisodes(outcomes.map(o=>o.state));
  if (data.elapsed.clock_compatible_n!==totals.matured_reached
   || (totals.matured_reached===0 ? data.elapsed.p50_ms!==null || data.elapsed.p90_ms!==null
    : data.elapsed.p50_ms===null || data.elapsed.p90_ms===null || data.elapsed.p50_ms>data.elapsed.p90_ms
     || data.elapsed.p90_ms>=config.policy.window_ms)) throw new Error("quantiles");
  const entry_segments=[...new Set(outcomes.map(o=>analyticsPageKey(o.anchor_page)))].sort().map(key=> {
   const group=outcomes.filter(o=>analyticsPageKey(o.anchor_page)===key);
   return {page:group[0]!.anchor_page,counts:summarizeEpisodes(group.map(o=>o.state))};
  });
  const relations=entry_segments.map(s=>({id:analyticsRelationId(s.page,config.target_pages[0]),
   relation:"eventual_reach" as const,source:s.page,target:config.target_pages[0],
   matured_reached:s.counts.matured_reached,open_reached:s.counts.open_reached}));
  return {outcomes,totals,entry_segments,relations,adjacency:data.adjacency,elapsed:{grain:"matured_reached_episode" as const,...data.elapsed},
   excluded_tied_windows:data.excluded_tied_windows,
   provenance:{query_version:JOURNEY_OUTCOMES_QUERY_VERSION,source_digest:data.source_digest,
    configuration_digest:hash(config),coverage_digest:hash(coverage),known_at:canonical(query.as_of),
    observations:coverage.length?"partial" as const:"unknown" as const}};
 } catch { throw new Error("journey_outcomes_unavailable"); }
}
