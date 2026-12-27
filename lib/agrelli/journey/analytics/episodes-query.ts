/** CTEs internas compostas por T04/T05 antes de transportar resultados.
 * $1 tenant, $2 conexão, $3 conhecimento, $4 origem confiável, $5/$6 coorte,
 * $7 janela ms, $8 páginas entrada, $9 base temporal, $10 versão do funil.
 * A única leitura privilegiada é EXECUTE da fonte T02; nenhum SELECT privado.
 */
export const JOURNEY_SOURCE_CANONICALIZATION_VERSION = "journey.source-set.canonical.v2" as const;
export const JOURNEY_EPISODES_QUERY_VERSION = "journey.episodes.sql.v1" as const;
export const JOURNEY_EPISODES_LIVE_SOURCE_CTE = `
with recursive source as materialized (
 select agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz) doc
)`;

/** Corpo fixo compartilhado por fonte live ou retida. O chamador servidor
 * fornece a CTE source(doc); não recebe SQL/código do cliente.
 */
export const JOURNEY_EPISODES_BODY_CTES = `, events as materialized (
 select e,(e->>'snapshot_id')::uuid snapshot_id,(e->>'event_id')::uuid event_id
 from source,jsonb_array_elements(doc->'events') e
), raw as materialized (
 select a, a->>'arrival_id' arrival_id, a->>'event_id' event_id,
  (a->>'snapshot_id')::uuid snapshot_id,
  (a->>'revision')::bigint revision,
  (a->>'occurred_at')::timestamptz occurred_at
 from source,jsonb_array_elements(doc->'arrivals') a
), canonical_facts as (
 select 'event'::text grain,e fact from events
 union all select 'arrival',a from raw
), canonical_rows as (
 -- Normaliza o instante, não o timezone da sessão. NULL continua NULL;
 -- seis casas UTC preservam exatamente a precisão factual PostgreSQL.
 select grain,(select jsonb_object_agg(key,case
  when key in ('occurred_at','source_received_at','first_received_at',
   'revision_recorded_at','context_recorded_at','page_source_recorded_at')
   and value<>'null'::jsonb then to_jsonb(to_char(
    (value#>>'{}')::timestamptz at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
  else value end) from jsonb_each(fact)) fact
 from canonical_facts
), canonical_source as (
 select jsonb_build_array('${JOURNEY_SOURCE_CANONICALIZATION_VERSION}',
  (doc-'events'-'arrivals'-'known_at')||jsonb_build_object(
   'known_at',to_char((doc->>'known_at')::timestamptz at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
   'events',coalesce((select jsonb_agg(fact order by fact->>'snapshot_id',fact::text collate "C")
    from canonical_rows where grain='event'),'[]'::jsonb),
   'arrivals',coalesce((select jsonb_agg(fact order by fact->>'arrival_id',fact->>'snapshot_id',
    fact->>'context_revision_id',fact->>'page_source_id',fact::text collate "C")
    from canonical_rows where grain='arrival'),'[]'::jsonb)
  )) doc from source
), integrity as (
 select not exists(select 1 from source where doc->>'organization_id'<>$1::text
  or doc->>'connection_id'<>$2::text or (doc->>'known_at')::timestamptz<>$3::timestamptz)
 and not exists(select 1 from events where e->>'organization_id'<>$1::text
  or e->>'connection_id'<>$2::text or (e->>'revision_recorded_at')::timestamptz>$3::timestamptz
  or e->>'source_record_id' is null or e->>'extraction_run_id' is null
  or e->>'snapshot_id' is null or e->>'adapter_version' is null
  or e->>'schema_version' is null or e->>'output_digest' is null)
 and not exists(select 1 from events group by e->>'snapshot_id' having count(*)>1)
 and not exists(select 1 from raw r left join events ev on ev.snapshot_id=r.snapshot_id
 where a->>'connection_id'<>$2::text
  or (a->>'first_received_at')::timestamptz>$3::timestamptz
  or (a->>'context_recorded_at')::timestamptz>$3::timestamptz
  or (a->>'page_source_recorded_at')::timestamptz>$3::timestamptz
  or (a->>'context_revision_id' is not null and (a->>'snapshot_id' is null or a->>'context_digest' is null))
  or (r.snapshot_id is not null and (ev.snapshot_id is null
    or ev.event_id::text is distinct from r.event_id or e->>'revision' is distinct from a->>'revision'
    or e->>'source_record_id' is distinct from a->>'source_record_id'
    or e->>'extraction_run_id' is distinct from a->>'extraction_run_id'
    or e->'visitor_reference' is distinct from a->'visitor_reference'
    or e->'identity_state' is distinct from a->'identity_state'
    or e->'adapter_version' is distinct from a->'adapter_version'
    or e->'schema_version' is distinct from a->'schema_version' or e->'output_digest' is distinct from a->'output_digest'
  )))
 and not exists(select 1 from raw group by arrival_id having
  count(distinct coalesce(occurred_at::text,'null'))>1
  or count(distinct a->>'clock_quality')>1
  or count(distinct a->>'first_received_at')>1) ok
), ranked as (
 select *,dense_rank() over(partition by arrival_id,event_id order by revision desc nulls last) priority
 from raw
), current_rows as materialized (select * from ranked where priority=1),
context_conflicts as (
 select distinct arrival_id from current_rows group by arrival_id,event_id
 having count(distinct a->>'context_digest')>1
), normalized as (
 select arrival_id,min(occurred_at) occurred_at,
  min(a->>'visitor_reference') visitor_reference,min(a->>'identifier_key_version') key_version,
  case when count(distinct a->>'clock_domain')=1 then min(a->>'clock_domain') end clock_domain,min(a->>'clock_quality') clock_quality,
  case when count(distinct jsonb_build_array(a->>'site_id',a->>'page_id',a->>'page_version_id'))=1
   then jsonb_build_object('site_id',min(a->>'site_id'),'page_id',min(a->>'page_id'),
    'page_version_id',min(a->>'page_version_id'))
   else jsonb_build_object('site_id',null,'page_id',null,'page_version_id',null) end page,
  bool_or(exists(select 1 from jsonb_array_elements($8::jsonb) p
   where p->>'site_id'=a->>'site_id' and p->>'page_id'=a->>'page_id'
    and p->>'page_version_id'=a->>'page_version_id')) is_entry,
  array_remove(array[
   case when bool_or(a->>'identity_state'='ambiguous_identity')
    or count(distinct a->>'visitor_reference')>1 or count(distinct a->>'identifier_key_version')>1 then 'ambiguous_identity' end,
   case when bool_or(a->>'identity_state'='missing_identity' or a->>'visitor_reference' is null
    or a->>'identifier_key_version' is null) then 'missing_identity' end,
   case when bool_or(a->>'page_status'='ambiguous_page') or count(distinct jsonb_build_array(
    a->>'site_id',a->>'page_id',a->>'page_version_id'))>1 then 'ambiguous_page' end,
   case when bool_or(a->>'page_status'<>'resolved' or a->>'site_id' is null
    or a->>'page_id' is null or a->>'page_version_id' is null) then 'unresolved_page' end,
   case when bool_or(a->>'context_revision_id' is null) then 'missing_context' end,
   case when bool_or(arrival_id in(select arrival_id from context_conflicts)) then 'incomplete_observation' end,
   case when min(occurred_at) is null then 'missing_clock' end,
   case when bool_or(a->>'clock_domain' is null or a->>'clock_quality'<>
    case when $9::text='provider_occurred_at' then 'provider_event' else 'browser_observation' end)
    or count(distinct a->>'clock_domain')>1 or min(occurred_at)>$3::timestamptz then 'incompatible_clock' end
  ],null)::text[] reasons,
  jsonb_agg(distinct jsonb_build_object('event_id',a->>'event_id','snapshot_id',a->>'snapshot_id',
   'context_revision_id',a->>'context_revision_id','context_digest',a->>'context_digest',
   'source_record_id',a->>'source_record_id','page_source_id',a->>'page_source_id') order by jsonb_build_object('event_id',a->>'event_id','snapshot_id',a->>'snapshot_id',
   'context_revision_id',a->>'context_revision_id','context_digest',a->>'context_digest',
   'source_record_id',a->>'source_record_id','page_source_id',a->>'page_source_id')) lineage,
  array_agg(distinct a->>'snapshot_id' order by a->>'snapshot_id') filter(where a->>'snapshot_id' is not null) snapshot_ids,
  array_agg(distinct a->>'context_revision_id' order by a->>'context_revision_id') filter(where a->>'context_revision_id' is not null) context_revision_ids,
  array_agg(distinct a->>'source_record_id' order by a->>'source_record_id') filter(where a->>'source_record_id' is not null) source_record_ids,
  array_agg(distinct a->>'event_id' order by a->>'event_id') filter(where a->>'event_id' is not null) event_ids,
  array_agg(distinct a->>'page_source_id' order by a->>'page_source_id') filter(where a->>'page_source_id' is not null) page_source_ids
 from current_rows group by arrival_id
), scoped as (
 select *,case when visitor_reference is not null and key_version is not null
  and not (reasons && array['ambiguous_identity','missing_identity']) then
  jsonb_build_array($1::text,$2::text,'agrelli.fingerprint.360.reference.v1',key_version,visitor_reference,$10::text)::text end partition_key
 from normalized where occurred_at is null or occurred_at >= $4::timestamptz
), incompatible_partitions as (
 select partition_key from scoped where partition_key is not null and occurred_at<=$3::timestamptz
 group by partition_key having count(distinct clock_domain)>1
), facts as materialized (
 select *,cardinality(reasons)=0 and partition_key not in(select partition_key from incompatible_partitions) eligible,
  case when partition_key in(select partition_key from incompatible_partitions)
   then array(select distinct reason from unnest(reasons||array['incompatible_clock']) reason order by reason) else reasons end quality_reasons
 from scoped where (select ok from integrity)
), entry_groups as (
 select partition_key,occurred_at,count(*) cardinality,
  case when count(*)=1 then min(arrival_id) end anchor_arrival_id
 from facts where eligible and is_entry and occurred_at<=$3::timestamptz
 group by partition_key,occurred_at
), ordered as (
 select *,row_number() over(partition by partition_key order by occurred_at) ordinal from entry_groups
), walk as (
 select partition_key,ordinal,occurred_at started_at,
  occurred_at+($7::text||' milliseconds')::interval deadline_at,anchor_arrival_id,cardinality
 from ordered where ordinal=1
 union all
 select n.partition_key,n.ordinal,n.occurred_at,
  n.occurred_at+($7::text||' milliseconds')::interval,n.anchor_arrival_id,n.cardinality
 from walk w join lateral (
  select * from ordered o where o.partition_key=w.partition_key and o.ordinal>w.ordinal
   and o.occurred_at>=w.deadline_at order by o.ordinal limit 1
 ) n on true
), selected as materialized (
 select * from walk where started_at >= $5::timestamptz and started_at < $6::timestamptz
), memberships as (
 select s.partition_key,s.anchor_arrival_id,s.started_at window_started_at,
  f.arrival_id,f.occurred_at,f.page,f.clock_domain,f.clock_quality,(f.eligible and s.anchor_arrival_id is not null) eligible,
  f.snapshot_ids,f.context_revision_ids,f.source_record_ids,f.event_ids,f.page_source_ids,f.lineage,
  case when s.anchor_arrival_id is null then array(select distinct reason from unnest(f.quality_reasons||array['clock_tie']) reason order by reason)
   else f.quality_reasons end reasons
 from selected s join facts f on f.partition_key=s.partition_key
  and f.occurred_at>=s.started_at and f.occurred_at<s.deadline_at and f.occurred_at<=$3::timestamptz
), quality as (
 select f.arrival_id,case when exists(select 1 from walk w where w.anchor_arrival_id is null
  and w.partition_key=f.partition_key and f.occurred_at>=w.started_at and f.occurred_at<w.deadline_at)
  then array(select distinct reason from unnest(f.quality_reasons||array['clock_tie']) reason order by reason) else f.quality_reasons end reasons
 from facts f
)
`;

/** Concatenação preserva byte a byte a consulta live já verificada. */
export const JOURNEY_EPISODES_CTES = JOURNEY_EPISODES_LIVE_SOURCE_CTE + JOURNEY_EPISODES_BODY_CTES;

/** Projeção interna T03. Não é endpoint/browser DTO; T04/T05 agregam usando as CTEs. */
export const JOURNEY_EPISODES_SQL = JOURNEY_EPISODES_CTES + `
select jsonb_build_object(
 'integrity_ok',(select ok from integrity),
 'source_digest',(select encode(sha256(convert_to(doc::text,'UTF8')),'hex') from canonical_source),
 'source_event_count',(select count(distinct e->>'event_id') from events),
 'source_arrival_count',(select count(distinct arrival_id) from raw),
 'prefix_arrival_count',(select count(*) from facts),
 'windows',coalesce((select jsonb_agg(jsonb_build_object(
  'partition_key',s.partition_key,'anchor_arrival_id',s.anchor_arrival_id,'anchor_page',f.page,
  'started_at',to_char(s.started_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'deadline_at',to_char(s.deadline_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'entry_tie_count',s.cardinality
 ) order by s.partition_key,s.started_at) from selected s left join facts f on f.arrival_id=s.anchor_arrival_id),'[]'::jsonb),
 'memberships',coalesce((select jsonb_agg((to_jsonb(m)-'occurred_at'-'window_started_at')||jsonb_build_object(
  'occurred_at',to_char(occurred_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'window_started_at',to_char(window_started_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
 ) order by partition_key,window_started_at,occurred_at,arrival_id) from memberships m),'[]'::jsonb),
 'quality',coalesce((select jsonb_agg(to_jsonb(q) order by arrival_id) from quality q where cardinality(reasons)>0),'[]'::jsonb)
) result
`;
