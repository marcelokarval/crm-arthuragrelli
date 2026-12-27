import { analyticsQuerySchema, type AnalyticsFilterGroup } from "./contract";

export const JOURNEY_FILTER_COMPILER_VERSION = "journey.filters.sql.v1" as const;

/** Validation only: SQL is fixed below; no caller-controlled identifier or fragment. */
export function compileAnalyticsFilters(query: unknown): AnalyticsFilterGroup[] {
  return analyticsQuerySchema.parse(query).filters;
}

/** Appended after T03 BODY. Relations are private, retained and tenant-scoped by S.
 * $13 is the validated filter array. Missing rows never synthesize availability.
 */
export const JOURNEY_FILTER_CTES = `,
filter_groups as (
 select g,ordinality group_id from jsonb_array_elements($13::jsonb) with ordinality x(g,ordinality)
), filter_predicates as (
 select group_id,g->>'scope' scope,p,ordinality predicate_id
 from filter_groups,jsonb_array_elements(g->'predicates') with ordinality x(p,ordinality)
), filter_lineage as materialized (
 select distinct f.arrival_id,l.snapshot_id,l.context_revision_id
 from facts f cross join lateral jsonb_array_elements(f.lineage) x(j)
 join retained_lineage l on l.organization_id=$1::uuid and l.arrival_id::text=f.arrival_id
  and l.snapshot_id is not distinct from (j->>'snapshot_id')::uuid
  and l.context_revision_id is not distinct from (j->>'context_revision_id')::uuid
  and l.event_id is not distinct from (j->>'event_id')::uuid
  and l.context_digest is not distinct from j->>'context_digest'
  and l.source_record_id is not distinct from (j->>'source_record_id')::uuid
  and l.page_source_id is not distinct from (j->>'page_source_id')::uuid
), matching_predicates as (
 select l.arrival_id,l.snapshot_id,l.context_revision_id,p.group_id,p.predicate_id
 from filter_lineage l cross join filter_predicates p
 where case when p.p->>'field'='campaign.reference' then exists(
  select 1 from retained_attributions a
  where a.organization_id=$1::uuid and a.context_revision_id=l.context_revision_id
  and case when p.p->>'operator'='state' then a.availability=p.p->>'value'
   else a.availability='available' and a.campaign_reference=p.p->>'value'
    and a.reference_namespace='arrival_campaign'
    and a.identifier_key_version=p.p->>'key_version' and a.trust='client_declared' end
 ) else exists(
  select 1 from retained_observations o
  where o.organization_id=$1::uuid and o.snapshot_id=l.snapshot_id
   and o.dimension=split_part(p.p->>'field','.',1)
   and o.field=substring(p.p->>'field' from position('.' in p.p->>'field')+1)
   and case when p.p->>'operator'='state' then o.availability=p.p->>'value'
    when o.availability<>'available' then false
    when p.p->>'operator'='eq' then o.value=p.p->'value'
    when jsonb_typeof(o.value)='number' then case p.p->>'operator'
     when 'gte' then (o.value#>>'{}')::numeric >= (p.p->>'value')::numeric
     when 'lte' then (o.value#>>'{}')::numeric <= (p.p->>'value')::numeric else false end
    else false end
 ) end
), matching_groups as materialized (
 select l.arrival_id,l.snapshot_id,l.context_revision_id,g.group_id
 from filter_lineage l cross join filter_groups g
 where not exists(select 1 from filter_predicates p where p.group_id=g.group_id
  and not exists(select 1 from matching_predicates m where m.group_id=p.group_id
   and m.predicate_id=p.predicate_id and m.arrival_id=l.arrival_id
   and m.snapshot_id is not distinct from l.snapshot_id
   and m.context_revision_id is not distinct from l.context_revision_id))
), selected_filter_episodes as materialized (
 select s.partition_key,s.started_at from selected s
 where s.anchor_arrival_id is not null and not exists(
  select 1 from filter_groups g where g.g->>'scope' in ('entry','episode_any')
   and not exists(select 1 from memberships m join matching_groups mg on mg.arrival_id=m.arrival_id
    where m.partition_key=s.partition_key and m.window_started_at=s.started_at and mg.group_id=g.group_id
     and (g.g->>'scope'='episode_any' or m.arrival_id=s.anchor_arrival_id))
 )
)
`;

/** Target groups condition eligible candidate arrivals before first_target. */
export const JOURNEY_FILTERED_TARGET_CTE = `filtered_target_candidates as (
 select t.* from target_candidates t where not exists(
  select 1 from filter_groups g where g.g->>'scope'='target'
  and not exists(select 1 from matching_groups m where m.arrival_id=t.arrival_id and m.group_id=g.group_id)
 )
)`;
