import { z } from "zod";
import { JOURNEY_RETAINED_SOURCE_CTES } from "./storage-query";
import { JOURNEY_FILTERED_AGGREGATION_CTES } from "./aggregation-query";
import { JOURNEY_EPISODES_QUERY_VERSION } from "./episodes-query";
import { retainedRunParameters } from "./run-store";
import type { JourneyStorageClient } from "./fact-set-store";
import type { JourneyConfiguration } from "./configuration";
import {
  analyticsEvidenceItemSchema,
  analyticsEvidenceSelectionSchema,
  analyticsTimestampSchema,
  analyticsPageKey,
  type AnalyticsResult,
  type AnalyticsEvidenceSelection,
} from "./contract";
import {
  analyticsEpisodeFactsItemSchema,
  ANALYTICS_INVESTIGATOR_CATALOG,
} from "./investigator-contract";

export interface JourneyEvidenceContext {
  organization_id: string;
  run: AnalyticsResult;
  configuration: JourneyConfiguration;
}
export type JourneyEvidenceKey = (string | number | null)[];
const limitSchema = z.number().int().min(1).max(100);
const episodeKey = z.tuple([analyticsTimestampSchema, z.uuid()]);
const factsKey = z.tuple([
  z.literal(0),
  analyticsTimestampSchema,
  z.uuid(),
  z.union([z.literal(0), z.literal(1)]),
  z.uuid(),
]);
const utc = (expression: string) =>
  `to_char(${expression} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
// Fixed expressions only. UUID formatting is the existing T03 formatting, not UUID causal ordering.
const uuidHash = (expression: string) =>
  `substr(${expression},1,8)||'-'||substr(${expression},9,4)||'-5'||substr(${expression},14,3)||'-a'||substr(${expression},18,3)||'-'||substr(${expression},21,12)`;
const common =
  JOURNEY_RETAINED_SOURCE_CTES +
  JOURNEY_FILTERED_AGGREGATION_CTES +
  `,
q_request as (select $16::jsonb r),
q_hashes as (
 select o.*,encode(sha256(convert_to('['||to_json('${JOURNEY_EPISODES_QUERY_VERSION}'::text)::text||','||
 to_json((select config->>'configuration_version' from retained_configuration))::text||','||
 to_json(partition_key)::text||','||to_json(anchor_arrival_id)::text||']','UTF8')),'hex') h
 from filtered_outcomes o
), q_episodes as materialized (
 select *,(${uuidHash("h")})::uuid episode_id from q_hashes
)`;

export const JOURNEY_EVIDENCE_PAGE_SQL =
  common +
  `,
q_selected as materialized (
 select e.* from q_episodes e,q_request where
 r->'selection'->>'kind'='all'
 or (r->'selection'->>'kind'='entry_page' and anchor_page=r->'selection'->'page')
 or (r->'selection'->>'kind'='outcome' and reach=r->'selection'->'state'->>'reach'
  and case when matured then 'matured' else 'open' end=r->'selection'->'state'->>'maturity')
 or (r->'selection'->>'kind'='relation' and reach='reached' and
 'eventual_reach:'||(anchor_page->>'site_id')||'/'||(anchor_page->>'page_id')||'/'||(anchor_page->>'page_version_id')
 ||':'||($11::jsonb->>'site_id')||'/'||($11::jsonb->>'page_id')||'/'||($11::jsonb->>'page_version_id')=r->'selection'->>'relation_id')
), q_page as materialized (
 select e.* from q_selected e,q_request where r->'lastKey'='null'::jsonb
 or (started_at,episode_id)>((r->'lastKey'->>0)::timestamptz,(r->'lastKey'->>1)::uuid)
 order by started_at,episode_id limit (select (r->>'limit')::int+1 from q_request)
), q_items as (
 select e.started_at,e.episode_id,jsonb_build_array(${utc("e.started_at")},episode_id) key,
 jsonb_build_object('references_scope','minimal_witnesses','episode_id',episode_id,
 'anchor_arrival_id',anchor_arrival_id,'target_arrival_id',representative_id,
 'anchor_page',anchor_page,'target_page',case when first_at is not null then $11::jsonb end,
 'started_at',${utc("e.started_at")},'deadline_at',${utc("deadline_at")},
 'state',jsonb_build_object('maturity',case when matured then 'matured' else 'open' end,'reach',reach),
 'elapsed_ms',elapsed_ms,'reasons',outcome_reasons,
 'snapshot_ids',(select jsonb_agg(distinct v order by v) from (values(anchor_lineage->0->>'snapshot_id'),(t.lineage->0->>'snapshot_id')) s(v) where v is not null),
 'context_revision_ids',(select jsonb_agg(distinct v order by v) from (values(anchor_lineage->0->>'context_revision_id'),(t.lineage->0->>'context_revision_id')) s(v) where v is not null)) item
 from q_page e left join facts t on t.arrival_id=e.representative_id
)
select jsonb_build_object('integrity_ok',(select ok from integrity),'exists',true,
 'matched_total',(select count(*) from q_selected),
 'rows',coalesce((select jsonb_agg(jsonb_build_object('item',item,'key',key) order by started_at,episode_id) from q_items),'[]'::jsonb)) result`;

// The catalogue is code-owned and closed. Values never become SQL syntax.
const catalog = JSON.stringify(
  ANALYTICS_INVESTIGATOR_CATALOG.fields.flatMap((f) =>
    f.paths.map((p) => ({ field_id: f.field_id, ...p })),
  ),
);
export const JOURNEY_EPISODE_FACTS_SQL =
  common +
  `,
q_episode as materialized (select * from q_episodes where episode_id=(select (r->>'episode_id')::uuid from q_request)),
q_members as materialized (
 select m.* from memberships m join q_episode e on e.partition_key=m.partition_key and e.started_at=m.window_started_at
), q_lineage as materialized (
 select distinct m.occurred_at,l.*,r.a,
 encode(sha256(convert_to(jsonb_build_array('journey.association.v1',$14::text,e.episode_id,m.arrival_id,
 l.event_id,l.snapshot_id,l.context_revision_id,l.context_digest,l.source_record_id,l.extraction_run_id,l.page_source_id)::text,'UTF8')),'hex') h
 from q_members m cross join lateral jsonb_to_recordset(m.lineage) j(event_id uuid,snapshot_id uuid,
 context_revision_id uuid,context_digest text,source_record_id uuid,page_source_id uuid)
 join retained_lineage l on l.organization_id=$1::uuid and l.arrival_id=m.arrival_id::uuid
 and l.event_id is not distinct from j.event_id and l.snapshot_id is not distinct from j.snapshot_id
 and l.context_revision_id is not distinct from j.context_revision_id and l.context_digest is not distinct from j.context_digest
 and l.source_record_id is not distinct from j.source_record_id and l.page_source_id is not distinct from j.page_source_id
 join current_rows r on r.arrival_id=m.arrival_id and (r.a->>'snapshot_id')::uuid is not distinct from l.snapshot_id
 and (r.a->>'event_id')::uuid is not distinct from l.event_id
 and (r.a->>'context_revision_id')::uuid is not distinct from l.context_revision_id
 and r.a->>'context_digest' is not distinct from l.context_digest
 and (r.a->>'source_record_id')::uuid is not distinct from l.source_record_id
 and (r.a->>'extraction_run_id')::uuid is not distinct from l.extraction_run_id
 and (r.a->>'page_source_id')::uuid is not distinct from l.page_source_id
 cross join q_episode e
), q_associations as materialized (
 select *,(${uuidHash("h")})::uuid association_id from q_lineage
), q_catalog as (select * from jsonb_to_recordset('${catalog}'::jsonb) c(field_id text,source_format text,catalog_path text)),
q_observations as (
 select a.*,o.ordinal,o.source_format,o.schema_path catalog_path,c.field_id,
 case when o.availability='null' then jsonb_build_object('availability','null','value',null)
 when o.availability<>'available' then jsonb_build_object('availability',o.availability)
 when o.projection='withheld' or o.value is null or o.value='null'::jsonb then jsonb_build_object('availability','available','projection','withheld','reason',coalesce(o.projection_reason,'restricted_value'))
 when (c.field_id='device.device' and o.value #>> '{}' not in('iphone','ipad','android','desktop'))
 or (c.field_id='device.os' and o.value #>> '{}' not in('ios','android','windows','mac os x','macos','linux','chrome os'))
 or (c.field_id='signal.bot' and o.value #>> '{}' not in('notdetected','not_detected','good','bad'))
 then jsonb_build_object('availability','available','projection','withheld','reason','unknown_label')
 else jsonb_build_object('availability','available','value',o.value) end data,
 encode(sha256(convert_to(jsonb_build_array('journey.observation.v1',association_id,o.dimension,o.ordinal)::text,'UTF8')),'hex') ih
 from q_associations a join retained_observations o on o.organization_id=$1::uuid and o.snapshot_id=a.snapshot_id
 join q_catalog c on c.field_id=o.dimension||'.'||o.field and c.source_format=o.source_format and c.catalog_path=o.schema_path
 where a.source_record_id is not null and a.extraction_run_id is not null
 union all
 select a.*,0,'arrival_context','arrival.attribution.campaign_reference','campaign.reference',
 case when t.availability='null' then jsonb_build_object('availability','null','value',null)
 when t.availability<>'available' then jsonb_build_object('availability',t.availability)
 when t.projection='withheld' or t.campaign_reference is null or t.identifier_key_version is null
 or t.reference_namespace is distinct from 'arrival_campaign' or t.trust is distinct from 'client_declared'
 then jsonb_build_object('availability','available','projection','withheld','reason',coalesce(t.projection_reason,'reference_version_unavailable'))
 else jsonb_build_object('availability','available','reference',t.campaign_reference,'key_version',t.identifier_key_version,
 'namespace',jsonb_build_object('organization_id',$1::uuid,'connection_id',$2::uuid,'domain','arrival_campaign'),'provenance','client_declared') end,
 encode(sha256(convert_to(jsonb_build_array('journey.campaign.v1',association_id,a.context_revision_id)::text,'UTF8')),'hex')
 from q_associations a join retained_attributions t on t.organization_id=$1::uuid and t.context_revision_id=a.context_revision_id
), q_fact_items as materialized (
 select occurred_at,association_id,0 kind_rank,association_id item_id,
 jsonb_build_object('kind','association','item_id',association_id,'arrival_id',arrival_id,'occurred_at',${utc("occurred_at")},
 'context',case when context_revision_id is null then jsonb_build_object('state','missing') else
 jsonb_build_object('state','present','context_revision_id',context_revision_id,'page_status',a->>'page_status','page',
 case when a->>'page_status'='resolved' then jsonb_build_object('site_id',a->>'site_id','page_id',a->>'page_id','page_version_id',a->>'page_version_id') end) end,
 'lineage',case when num_nonnulls(event_id,snapshot_id,source_record_id,extraction_run_id)=0 then jsonb_build_object('state','unlinked') else
 jsonb_build_object('state',case when num_nonnulls(event_id,snapshot_id,source_record_id,extraction_run_id)=4 then 'complete' else 'partial' end,
 'event_id',event_id,'snapshot_id',snapshot_id,'source_record_id',source_record_id,'extraction_run_id',extraction_run_id) end) item from q_associations
 union all
 select occurred_at,association_id,1,(${uuidHash("ih")})::uuid,
 jsonb_build_object('kind','observation','item_id',(${uuidHash("ih")})::uuid,'association_id',association_id,'arrival_id',arrival_id,
 'snapshot_id',snapshot_id,'context_revision_id',context_revision_id,'source_record_id',source_record_id,'extraction_run_id',extraction_run_id,
 'catalog_version','agrelli.journey.investigator-fields.v1','source_format',source_format,'catalog_path',catalog_path,'ordinal',ordinal,
 'applicability','unknown','field_id',field_id,'data',data) from q_observations
), q_fact_page as (
 select f.* from q_fact_items f,q_request where r->'lastKey'='null'::jsonb or
 (occurred_at,association_id,kind_rank,item_id)>((r->'lastKey'->>1)::timestamptz,(r->'lastKey'->>2)::uuid,(r->'lastKey'->>3)::int,(r->'lastKey'->>4)::uuid)
 order by occurred_at,association_id,kind_rank,item_id limit (select (r->>'limit')::int+1 from q_request)
)
select jsonb_build_object('integrity_ok',(select ok from integrity) and (select count(*) from q_associations)=coalesce((select sum(jsonb_array_length(lineage)) from q_members),0),'exists',exists(select 1 from q_episode),
 'matched_total',(select count(*) from q_fact_items),'rows',coalesce((select jsonb_agg(jsonb_build_object('item',item,
 'key',jsonb_build_array(0,${utc("occurred_at")},association_id,kind_rank,item_id)) order by occurred_at,association_id,kind_rank,item_id) from q_fact_page),'[]'::jsonb)) result`;

async function executePage<T>(
  client: JourneyStorageClient,
  context: JourneyEvidenceContext,
  request: Record<string, unknown> & { limit: number },
  sql: string,
  item: z.ZodType<T>,
  key: z.ZodType<JourneyEvidenceKey>,
) {
  const { run, configuration, organization_id: org } = context;
  if (run.run.organization_id !== org || configuration.organization_id !== org)
    throw new Error("not_found");
  const values = retainedRunParameters(
    org,
    run.run.query,
    configuration,
    run.run.inputs.fact_set_id,
    run.run.inputs.digest,
    run.run.run_id,
  );
  values[15] = JSON.stringify(request);
  const result = await client.query(sql, values).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "";
    throw new Error(
      ["not_found", "run_expired", "unavailable"].includes(message) ? message : "unavailable",
    );
  });
  const parsed = z
    .strictObject({
      integrity_ok: z.literal(true),
      exists: z.boolean(),
      matched_total: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
      rows: z.array(z.strictObject({ item, key })).max(request.limit + 1),
    })
    .safeParse(result.rows[0]?.result);
  if (result.rows.length !== 1 || !parsed.success) throw new Error("unavailable");
  if (!parsed.data.exists) throw new Error("not_found");
  const rows = parsed.data.rows,
    page = rows.slice(0, request.limit);
  if (rows.length > parsed.data.matched_total) throw new Error("unavailable");
  return {
    items: page.map((r) => r.item),
    matched_total: parsed.data.matched_total,
    next_key: rows.length > request.limit ? page.at(-1)!.key : null,
  };
}
export async function queryJourneyEvidencePageInTransaction(
  client: JourneyStorageClient,
  context: JourneyEvidenceContext,
  request: {
    selection: AnalyticsEvidenceSelection;
    limit: number;
    lastKey: JourneyEvidenceKey | null;
  },
) {
  const parsed = analyticsEvidenceSelectionSchema.safeParse(request.selection),
    size = limitSchema.safeParse(request.limit);
  if (!parsed.success || !size.success) throw new Error("invalid_query");
  const selection = parsed.data,
    limit = size.data;
  if (
    selection.kind === "entry_page" &&
    !context.run.entry_segments.some(
      (s) => analyticsPageKey(s.entry_page) === analyticsPageKey(selection.page),
    )
  )
    throw new Error("not_found");
  if (
    selection.kind === "relation" &&
    !context.run.relations.some((r) => r.relation_id === selection.relation_id)
  )
    throw new Error("not_found");
  if (request.lastKey !== null && !episodeKey.safeParse(request.lastKey).success)
    throw new Error("invalid_cursor");
  return executePage(
    client,
    context,
    { selection, limit, lastKey: request.lastKey },
    JOURNEY_EVIDENCE_PAGE_SQL,
    analyticsEvidenceItemSchema,
    episodeKey,
  );
}
export async function queryJourneyEpisodeFactsInTransaction(
  client: JourneyStorageClient,
  context: JourneyEvidenceContext,
  request: { episode_id: string; limit: number; lastKey: JourneyEvidenceKey | null },
) {
  const parsed = z.uuid().safeParse(request.episode_id),
    size = limitSchema.safeParse(request.limit);
  if (!parsed.success || !size.success) throw new Error("invalid_query");
  const episode_id = parsed.data,
    limit = size.data;
  if (request.lastKey !== null && !factsKey.safeParse(request.lastKey).success)
    throw new Error("invalid_cursor");
  return executePage(
    client,
    context,
    { episode_id, limit, lastKey: request.lastKey },
    JOURNEY_EPISODE_FACTS_SQL,
    analyticsEpisodeFactsItemSchema,
    factsKey,
  );
}
