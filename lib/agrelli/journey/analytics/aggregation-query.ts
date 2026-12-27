import { JOURNEY_EPISODES_BODY_CTES } from "./episodes-query";
import { JOURNEY_OUTCOMES_BEFORE_FILTER_CTES, JOURNEY_OUTCOMES_AFTER_FILTER_CTES } from "./outcomes-query";
import { JOURNEY_FILTER_CTES, JOURNEY_FILTERED_TARGET_CTE } from "./filters";

export const JOURNEY_AGGREGATION_VERSION = "journey.aggregation.sql.v1" as const;

/** S supplies WITH RECURSIVE source and retained relations, owns transaction/finalize. */
export const JOURNEY_FILTERED_AGGREGATION_CTES = JOURNEY_EPISODES_BODY_CTES
 + JOURNEY_FILTER_CTES + JOURNEY_OUTCOMES_BEFORE_FILTER_CTES
 + JOURNEY_FILTERED_TARGET_CTE + JOURNEY_OUTCOMES_AFTER_FILTER_CTES + `,
filtered_outcomes as materialized (
 select o.* from outcomes o join selected_filter_episodes s using(partition_key,started_at)
), analytics_count_rows as (
 select anchor_page,grouping(anchor_page) is_total,
 count(*) episodes_total,count(*) filter(where matured) matured_total,
 count(*) filter(where not matured) open_total,
 count(*) filter(where matured and reach='reached') matured_reached,
 count(*) filter(where matured and reach='not_observed') matured_without_observed_reach,
 count(*) filter(where matured and reach='indeterminate') matured_indeterminate,
 count(*) filter(where not matured and reach='reached') open_reached,
 count(*) filter(where not matured and reach='not_observed') open_without_observed_reach,
 count(*) filter(where not matured and reach='indeterminate') open_indeterminate,
 count(*) filter(where matured and reach<>'indeterminate') matured_evaluable
 from filtered_outcomes group by grouping sets((),(anchor_page))
), analytics_counts as (
 select anchor_page,is_total,(to_jsonb(c)-'anchor_page'-'is_total')||jsonb_build_object(
 'matured_rate',matured_reached::numeric/nullif(matured_evaluable,0)) counts
 from analytics_count_rows c
), analytics_elapsed as (
 select count(*) clock_compatible_n,
 percentile_cont(0.5) within group(order by elapsed_ms::double precision) p50_ms,
 percentile_cont(0.9) within group(order by elapsed_ms::double precision) p90_ms
 from filtered_outcomes where matured and reach='reached'
), analytics_quality_reasons as (
 select reason,count(distinct arrival_id) count from quality cross join lateral unnest(reasons) reason
 group by reason
), analytics_quality as (
 select jsonb_build_object('grain','arrival','scope','analytic_prefix_and_undated',
 'bounds',jsonb_build_object(
  'occurred_from',to_char($4::timestamptz at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'occurred_from_inclusive',true,'occurred_to',null,
  'known_at',to_char($3::timestamptz at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'includes_undated',true),
 'examined',count(*),'eligible',count(*) filter(where cardinality(reasons)=0),
 'excluded_distinct',count(*) filter(where cardinality(reasons)>0),
 'reasons',coalesce((select jsonb_agg(to_jsonb(q) order by reason) from analytics_quality_reasons q),'[]'::jsonb)) value
 from quality
)
`;

/** SQL expression, not an execution function. No run metadata or factual arrays transported. */
export const JOURNEY_ANALYTICS_AGGREGATE_PROJECTION = `jsonb_build_object(
 'coverage',jsonb_build_object('aggregation','complete','observations',
  case when not exists(select 1 from filtered_outcomes where covered) then 'unknown'
   when exists(select 1 from filtered_outcomes where not covered or outcome_reasons && array[
    'incomplete_observation','missing_identity','ambiguous_identity','unresolved_page','ambiguous_page',
    'missing_clock','incompatible_clock','missing_context']) then 'partial'
   else 'sufficient' end),
 'totals',(select counts from analytics_counts where is_total=1),
 'entry_segments',coalesce((select jsonb_agg(jsonb_build_object('entry_page',anchor_page,'counts',counts)
  order by anchor_page->>'site_id',anchor_page->>'page_id',anchor_page->>'page_version_id') from analytics_counts where is_total=0),'[]'::jsonb),
 'relations',coalesce((select jsonb_agg(jsonb_build_object(
  'relation_id','eventual_reach:'||(anchor_page->>'site_id')||'/'||(anchor_page->>'page_id')||'/'||(anchor_page->>'page_version_id')
   ||':'||($11::jsonb->>'site_id')||'/'||($11::jsonb->>'page_id')||'/'||($11::jsonb->>'page_version_id'),
  'kind','eventual_reach','source_page',anchor_page,'target_page',$11::jsonb,
  'matured_reached',counts->'matured_reached','open_reached',counts->'open_reached')
  order by anchor_page->>'site_id',anchor_page->>'page_id',anchor_page->>'page_version_id') from analytics_counts where is_total=0),'[]'::jsonb),
 'quality',(select value from analytics_quality),
 'elapsed',(select to_jsonb(e)||jsonb_build_object('grain','matured_reached_episode') from analytics_elapsed e)
)`;
