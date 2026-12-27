-- Same retained-input contract and privileges; bound metadata joins per source event.
-- CREATE OR REPLACE preserves the existing owner/ACL established by 0247.
create or replace function agrelli_journey.capture_inputs_v1(p_org uuid,p_configuration uuid,p_query jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions set timezone='UTC' as $$
declare cfg jsonb; src jsonb; obs jsonb; attrs jsonb; links jsonb; content jsonb; hash text;
 f agrelli_journey.analytics_fact_sets%rowtype; created timestamptz:=clock_timestamp(); known timestamptz:=(p_query->>'as_of')::timestamptz;
begin
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 cfg:=agrelli_journey.read_configuration_v1(p_org,p_configuration);
 if known is null or known>created or p_query->>'connection_id' is distinct from cfg->>'connection_id' or p_query->>'funnel_version_id' is distinct from p_configuration::text
 or p_query->'policy' is distinct from cfg->'policy' or (select jsonb_agg(page order by page) from jsonb_array_elements(p_query->'entry_pages') page) is distinct from (select jsonb_agg(page order by page) from jsonb_array_elements(cfg->'entry_pages') page) or (select jsonb_agg(page order by page) from jsonb_array_elements(p_query->'target_pages') page) is distinct from (select jsonb_agg(page order by page) from jsonb_array_elements(cfg->'target_pages') page)
 or (cfg->>'analytic_origin')::timestamptz>(p_query->'cohort'->>'from')::timestamptz then raise exception 'invalid_query'; end if;
 if exists(select 1 from jsonb_array_elements(cfg->'known_history_gaps') g where (g->>'from')::timestamptz<=known and (g->>'to' is null or (g->>'to')::timestamptz>(cfg->>'analytic_origin')::timestamptz)) then raise exception 'unavailable'; end if;

 src:=agrelli_journey.source_facts_v1(p_org,(cfg->>'connection_id')::uuid,known);
 if exists(select 1 from jsonb_array_elements(src->'events') e where e->>'schema_version' is distinct from 'fingerprint.extract.360.v1')
 or exists(select 1 from jsonb_array_elements(src->'events') e where not exists(
 select 1 from agrelli_source.source_records sr join agrelli_source.payload_artifacts artifact on artifact.organization_id=sr.organization_id and artifact.id=sr.payload_artifact_id
 where sr.organization_id=p_org and sr.id=(e->>'source_record_id')::uuid and artifact.api_format in ('v3','v4')))
 or exists(select 1 from jsonb_array_elements(src->'arrivals') a where a->>'resolver_version' is distinct from 'journey.page.resolver.v1') then raise exception 'unavailable'; end if;
 -- Stabilize source order before hashing; timestamps are UTC at full PG precision.
 src:=jsonb_set(jsonb_set(src,'{events}',coalesce((select jsonb_agg(e order by e->>'snapshot_id',e::text collate "C") from jsonb_array_elements(src->'events') e),'[]'::jsonb)),
 '{arrivals}',coalesce((select jsonb_agg(a order by a->>'arrival_id',a->>'snapshot_id',a->>'context_revision_id',a->>'page_source_id',a::text collate "C") from jsonb_array_elements(src->'arrivals') a),'[]'::jsonb));
 with event_metadata as materialized (
 select (e->>'snapshot_id')::uuid snapshot_id,x.coverage,artifact.api_format
 from jsonb_array_elements(src->'events') e
 join lateral (select coverage from agrelli_source.extraction_runs x0
   where x0.organization_id=p_org and x0.id=(e->>'extraction_run_id')::uuid offset 0) x on true
 join lateral (select payload_artifact_id from agrelli_source.source_records sr0
   where sr0.organization_id=p_org and sr0.id=(e->>'source_record_id')::uuid offset 0) sr on true
 join lateral (select api_format from agrelli_source.payload_artifacts a0
   where a0.organization_id=p_org and a0.id=sr.payload_artifact_id offset 0) artifact on true
)
 select coalesce(jsonb_agg(to_jsonb(o) order by snapshot_id,dimension,field,schema_path,ordinal),'[]'::jsonb) into obs from (
 select v.organization_id,v.snapshot_id,cfg->'versions'->>'catalog' catalog_version,v.dimension,v.field,v.availability,v.value,
 null::text reference,null::text reference_namespace,null::text identifier_key_version,
 v.ordinal,v.schema_path,v.unit,v.scope,v.window_seconds,v.trust,v.applicability,m.api_format source_format,
 case when v.availability='available' and v.value is null then 'withheld' else 'projected' end projection,
 case when v.availability='available' and v.value is null then 'restricted_value' else null end projection_reason,
 coalesce((select jsonb_agg(jsonb_build_object('schema_path',v.schema_path,'disposition',c->>'disposition','reason',c->>'reason') order by c::text collate "C") from jsonb_array_elements(m.coverage) c where c->>'path'=v.source_path),'[]'::jsonb) coverage
 from event_metadata m
 join agrelli_analytics.observations_360 v on v.organization_id=p_org and v.snapshot_id=m.snapshot_id
 where (v.dimension,v.field) in (('device','device'),('device','os'),('signal','bot'),('signal','vpn'),('identity','confidence.score'))
 ) o;
 select coalesce(jsonb_agg(to_jsonb(l) order by arrival_id,snapshot_id,context_revision_id,page_source_id),'[]'::jsonb) into links from (
 select distinct p_org organization_id,(a->>'arrival_id')::uuid arrival_id,(a->>'event_id')::uuid event_id,(a->>'snapshot_id')::uuid snapshot_id,
 (a->>'context_revision_id')::uuid context_revision_id,a->>'context_digest' context_digest,(a->>'source_record_id')::uuid source_record_id,
 (a->>'extraction_run_id')::uuid extraction_run_id,(a->>'page_source_id')::uuid page_source_id from jsonb_array_elements(src->'arrivals') a
 ) l;
 -- Campaign provenance/key version belongs to this exact context/page-source, never current connection state.
 select coalesce(jsonb_agg(to_jsonb(t) order by context_revision_id),'[]'::jsonb) into attrs from (
 select a.organization_id,a.context_revision_id,'available'::text availability,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then a.campaign_reference end campaign_reference,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then 'arrival_campaign' end reference_namespace,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then min(l->>'identifier_key_version') end identifier_key_version,
 a.resolution_status trust,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then 'projected' else 'withheld' end projection,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then null else 'reference_version_unavailable' end projection_reason
 from agrelli_journey.attribution_observations a join jsonb_array_elements(src->'arrivals') l on (l->>'context_revision_id')::uuid=a.context_revision_id
 where a.organization_id=p_org and a.campaign_reference is not null
 group by a.organization_id,a.context_revision_id,a.campaign_reference,a.resolution_status
 ) t;
 content:=jsonb_build_object('source_document',src,'observations',obs,'attributions',attrs,'lineage',links,'configuration',cfg,'coverage','[]'::jsonb,'storage_version','journey.retained-inputs.v1',
 'extraction_manifest',coalesce((select jsonb_agg(to_jsonb(m) order by snapshot_id) from (select e->>'snapshot_id' snapshot_id,e->>'adapter_version' adapter_version,e->>'schema_version' schema_version,e->>'output_digest' output_digest,artifact.api_format source_format from jsonb_array_elements(src->'events') e
 join agrelli_source.source_records sr on sr.organization_id=p_org and sr.id=(e->>'source_record_id')::uuid
 join agrelli_source.payload_artifacts artifact on artifact.organization_id=p_org and artifact.id=sr.payload_artifact_id) m),'[]'::jsonb),
 'page_catalog',coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from agrelli_journey.page_versions p where p.organization_id=p_org and exists(select 1 from jsonb_array_elements(src->'arrivals') a where a->>'page_version_id'=p.id::text)),'[]'::jsonb),
 'field_catalog',coalesce((select jsonb_agg(to_jsonb(c) order by catalog_version,dimension,field) from agrelli_source.field_catalog c where (dimension,field) in (('device','device'),('device','os'),('signal','bot'),('signal','vpn'),('identity','confidence.score'))),'[]'::jsonb));
 hash:=encode(extensions.digest(content::text,'sha256'),'hex');
 perform pg_advisory_xact_lock(hashtextextended(p_org::text||hash,0));
 select * into f from agrelli_journey.analytics_fact_sets where organization_id=p_org and digest=hash for share;
 if f.id is not null and f.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 if f.id is null then
 created:=clock_timestamp();
 insert into agrelli_journey.analytics_fact_sets(organization_id,configuration_id,content,digest,created_at,expires_at)
 values(p_org,p_configuration,content,hash,created,created+(cfg->'retention'->>'run_ttl_ms')::bigint*interval '1 millisecond') returning * into f;
 end if;
 if f.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 return jsonb_build_object('fact_set_id',f.id,'digest',f.digest,'created_at',agrelli_journey.retained_time_v1(f.created_at),'expires_at',agrelli_journey.retained_time_v1(f.expires_at),'configuration',cfg);
end $$;
