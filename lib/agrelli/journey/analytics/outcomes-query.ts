import { JOURNEY_EPISODES_CTES } from "./episodes-query";

export const JOURNEY_OUTCOMES_QUERY_VERSION = "journey.outcomes.sql.v1" as const;
/** $1..$10 are T03 parameters, $11 target page, $12 server-verified coverage.
 * T05 seam: compose target_candidates -> filtered_target_candidates before
 * first_target. This module accepts no SQL fragments or client filter claims.
 */
export const JOURNEY_OUTCOMES_BEFORE_FILTER_CTES = `,
outcome_episodes as (
 select s.*,a.page anchor_page,a.clock_domain,a.lineage anchor_lineage
 from selected s join facts a on a.arrival_id=s.anchor_arrival_id
 where s.anchor_arrival_id is not null
), target_candidates as (
 select m.* from memberships m join outcome_episodes e
 on m.partition_key=e.partition_key and m.window_started_at=e.started_at
 where m.eligible and m.page=$11::jsonb and m.occurred_at>e.started_at
 and m.occurred_at<e.deadline_at and m.clock_domain=e.clock_domain
), `;
export const JOURNEY_OUTCOMES_UNFILTERED_TARGET_CTE = `filtered_target_candidates as (
 -- Fixed unfiltered seam. T05 must implement typed predicate compilation here.
 select * from target_candidates
)`;
export const JOURNEY_OUTCOMES_AFTER_FILTER_CTES = `, first_target as (
 select partition_key,window_started_at,min(occurred_at) first_at
 from filtered_target_candidates group by partition_key,window_started_at
), target_witnesses as (
 select t.partition_key,t.window_started_at,f.first_at,
 min(t.arrival_id) filter(where t.occurred_at=f.first_at) representative_id,
 count(*)::int target_count,
 count(*) filter(where t.occurred_at=f.first_at)::int first_tie_count,
 jsonb_agg(jsonb_build_object('arrival_id',t.arrival_id,
 'occurred_at',to_char(t.occurred_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
 'lineage',t.lineage) order by t.occurred_at,t.arrival_id) witnesses
 from filtered_target_candidates t join first_target f using(partition_key,window_started_at)
 group by t.partition_key,t.window_started_at,f.first_at
), coverage_records as (
 select c from jsonb_array_elements($12::jsonb) c
), evaluated as (
 select e.*,t.first_at,t.representative_id,t.target_count,t.first_tie_count,t.witnesses,
 $3::timestamptz>=e.deadline_at matured,
 exists(select 1 from coverage_records where c->>'clock_domain'=e.clock_domain
  and c->'target_page'=$11::jsonb
  and (c->>'from')::timestamptz<=e.started_at
  and (c->>'through')::timestamptz>=least(e.deadline_at,$3::timestamptz)) covered,
 array(select distinct reason from (
   select unnest(f.quality_reasons) reason from facts f
   where (f.partition_key=e.partition_key or f.partition_key is null)
    and (f.quality_reasons && array['missing_clock','incompatible_clock']
     or f.occurred_at is null or (f.occurred_at>=e.started_at
      and f.occurred_at<e.deadline_at and f.occurred_at<=$3::timestamptz))
   -- T03 scopes the replay by usable occurrence time. A declared timestamp
   -- with unusable clock cannot prove the anomaly preceded analytic_origin.
   union all select unnest(n.reasons) from normalized n
    join facts a on a.arrival_id=e.anchor_arrival_id
    where n.reasons && array['missing_clock','incompatible_clock']
     and (n.reasons && array['ambiguous_identity','missing_identity'] or n.visitor_reference is null or n.key_version is null
      or (n.visitor_reference=a.visitor_reference and n.key_version=a.key_version))
   union all select 'clock_tie' from memberships m
    where m.partition_key=e.partition_key and m.window_started_at=e.started_at
     and m.page=$11::jsonb and m.occurred_at=e.started_at
   union all select 'clock_tie' where t.first_tie_count>1
 ) r order by reason) reasons
 from outcome_episodes e left join target_witnesses t
 on t.partition_key=e.partition_key and t.window_started_at=e.started_at
), outcomes as (
 select *,case when first_at is not null then 'reached'
  when covered and cardinality(reasons)=0 then 'not_observed' else 'indeterminate' end reach,
 case when first_at is null and not covered then
  array(select distinct reason from unnest(reasons||array['incomplete_observation']) reason order by reason)
  else reasons end outcome_reasons,
 extract(epoch from(first_at-started_at))*1000 elapsed_ms
 from evaluated
), adjacency_groups as (
 select partition_key,window_started_at,occurred_at,count(*) n,
 min(arrival_id) arrival_id,bool_and(eligible) eligible,min(clock_domain) clock_domain
 from memberships group by partition_key,window_started_at,occurred_at
), adjacency_neighbors as (
 select *,lead(n) over w next_n,lead(arrival_id) over w next_id,
 lead(eligible) over w next_eligible,lead(clock_domain) over w next_domain
 from adjacency_groups window w as(partition by partition_key,window_started_at order by occurred_at)
), observed_adjacency as (
 select g.partition_key,g.window_started_at,a.arrival_id source_arrival_id,b.arrival_id target_arrival_id,
 a.page source_page,b.page target_page
 from adjacency_neighbors g join memberships a on a.arrival_id=g.arrival_id
 join memberships b on b.arrival_id=g.next_id
 join evaluated e on e.partition_key=g.partition_key and e.started_at=g.window_started_at
 -- An arrival without assignable identity is absent from memberships, but
 -- may belong between these neighbors. Suppress pairs for the affected window;
 -- do not invent a partition for it or retract an independently proved reach.
 where not (e.reasons && array['missing_clock','incompatible_clock','missing_identity','ambiguous_identity']) and g.n=1 and g.next_n=1 and g.eligible and g.next_eligible and g.clock_domain=g.next_domain
), duration_population as (
 select elapsed_ms from outcomes where matured and reach='reached'
), duration_stats as (
 select count(*)::int clock_compatible_n,
 percentile_cont(0.5) within group(order by elapsed_ms::double precision) p50_ms,
 percentile_cont(0.9) within group(order by elapsed_ms::double precision) p90_ms
 from duration_population
)
`;
export const JOURNEY_OUTCOMES_CTES = JOURNEY_EPISODES_CTES + JOURNEY_OUTCOMES_BEFORE_FILTER_CTES
 + JOURNEY_OUTCOMES_UNFILTERED_TARGET_CTE + JOURNEY_OUTCOMES_AFTER_FILTER_CTES;
export const JOURNEY_OUTCOMES_PROJECTION_SQL = `
select jsonb_build_object(
 'integrity_ok',(select ok from integrity),
 'source_digest',(select encode(sha256(convert_to(doc::text,'UTF8')),'hex') from canonical_source),
 'outcomes',coalesce((select jsonb_agg(jsonb_build_object(
  'partition_key',partition_key,'anchor_arrival_id',anchor_arrival_id,'anchor_page',anchor_page,
  'started_at',to_char(started_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'deadline_at',to_char(deadline_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'state',jsonb_build_object('maturity',case when matured then 'matured' else 'open' end,'reach',reach),
  'target_arrival_id',representative_id,'target_page',case when first_at is not null then $11::jsonb end,
  'elapsed_ms',elapsed_ms,'reasons',outcome_reasons,'coverage',case when covered then 'sufficient' else 'unknown' end,
  'anchor_lineage',anchor_lineage,'target_witnesses',coalesce(witnesses,'[]'::jsonb),
  'target_count',coalesce(target_count,0),'first_tie_count',coalesce(first_tie_count,0)
 ) order by partition_key,started_at) from outcomes),'[]'::jsonb),
 'adjacency',coalesce((select jsonb_agg(jsonb_build_object(
  'partition_key',partition_key,'window_started_at',to_char(window_started_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'source_arrival_id',source_arrival_id,'target_arrival_id',target_arrival_id,
  'source_page',source_page,'target_page',target_page
 ) order by partition_key,window_started_at,source_arrival_id,target_arrival_id) from observed_adjacency),'[]'::jsonb),
 'elapsed',(select to_jsonb(d) from duration_stats d),
 'excluded_tied_windows',(select count(*) from selected where anchor_arrival_id is null)
) result
`;

export const JOURNEY_OUTCOMES_SQL = JOURNEY_OUTCOMES_CTES + JOURNEY_OUTCOMES_PROJECTION_SQL;
