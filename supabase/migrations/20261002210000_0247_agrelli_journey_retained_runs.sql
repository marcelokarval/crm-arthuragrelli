-- T05: private retained analytical inputs. No configuration seeds or operational coverage.
create table if not exists agrelli_journey.analytics_configurations (
 organization_id uuid not null, id uuid not null, connection_id uuid not null,
 configuration jsonb not null check(jsonb_typeof(configuration)='object'),
 primary key(organization_id,id),
 foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict,
 check(configuration->>'organization_id'=organization_id::text and configuration->>'funnel_version_id'=id::text and configuration->>'connection_id'=connection_id::text),
 check(configuration ?& array['analytic_origin','configuration_version','policy','entry_pages','target_pages','known_history_gaps','retention','versions','labels','investigator_catalog']),
 check((configuration->'retention'->>'run_ttl_ms')::bigint between 1 and 31536000000),
 check((configuration->'retention'->>'cursor_ttl_ms')::bigint between 1 and (configuration->'retention'->>'run_ttl_ms')::bigint)
);
create table if not exists agrelli_journey.analytics_fact_sets (
 organization_id uuid not null, id uuid not null default gen_random_uuid(), configuration_id uuid not null,
 content jsonb not null, digest text not null check(digest ~ '^[a-f0-9]{64}$'),
 created_at timestamptz not null, expires_at timestamptz not null check(expires_at>created_at),
 primary key(organization_id,id), foreign key(organization_id,configuration_id) references agrelli_journey.analytics_configurations(organization_id,id) on delete restrict
);
create unique index if not exists analytics_fact_sets_digest on agrelli_journey.analytics_fact_sets(organization_id,digest);
create index if not exists analytics_fact_sets_expiry on agrelli_journey.analytics_fact_sets(expires_at);
create table if not exists agrelli_journey.analytics_runs (
 organization_id uuid not null, id uuid not null, fact_set_id uuid not null,
 result jsonb not null, digest text not null check(digest ~ '^[a-f0-9]{64}$'),
 created_at timestamptz not null, expires_at timestamptz not null check(expires_at>created_at),
 primary key(organization_id,id), foreign key(organization_id,fact_set_id) references agrelli_journey.analytics_fact_sets(organization_id,id) on delete restrict
);
create table if not exists agrelli_journey.analytics_cursors (
 organization_id uuid not null, handle_hash text not null check(handle_hash ~ '^[a-f0-9]{64}$'), run_id uuid not null,
 binding jsonb not null, last_key jsonb not null, created_at timestamptz not null, expires_at timestamptz not null check(expires_at>created_at),
 primary key(organization_id,handle_hash), foreign key(organization_id,run_id) references agrelli_journey.analytics_runs(organization_id,id) on delete restrict
);
do $$ declare t text; begin
 foreach t in array array['analytics_configurations','analytics_fact_sets','analytics_runs','analytics_cursors'] loop
 execute format('alter table agrelli_journey.%I owner to agrelli_fingerprint_owner',t);
 execute format('alter table agrelli_journey.%I enable row level security',t);
 execute format('alter table agrelli_journey.%I force row level security',t);
 execute format('revoke all on agrelli_journey.%I from public,anon,authenticated,service_role,agrelli_worker',t);
 execute format('drop policy if exists retained_owner on agrelli_journey.%I',t);
 execute format('create policy retained_owner on agrelli_journey.%I for all to agrelli_fingerprint_owner using(true) with check(true)',t);
 end loop;
end $$;
drop trigger if exists immutable_configuration on agrelli_journey.analytics_configurations;
create trigger immutable_configuration before update or delete on agrelli_journey.analytics_configurations for each row execute function agrelli_journey.reject_source_rewrite_v1();

create or replace function agrelli_journey.retained_time_v1(t timestamptz) returns text language sql immutable set search_path=pg_catalog as $$
 select to_char(t at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
$$;
create or replace function agrelli_journey.read_configuration_v1(p_org uuid,p_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare cfg jsonb;
begin
 select configuration into cfg from agrelli_journey.analytics_configurations where organization_id=p_org and id=p_id;
 if cfg is null then raise exception 'unavailable'; end if;
 if (cfg->'versions')-'retention' is distinct from '{"engine":"journey.analytics.retained.v1","catalog":"agrelli.journey.investigator-fields.v1","page_catalog":"journey.retained-page-catalog.v1","page_resolver":"journey.page.resolver.v1","identity":"agrelli.fingerprint.360.reference.v1","extractor":"journey.retained-extraction-manifest.v1","attribution":"journey.retained-attribution.v1"}'::jsonb
 or cfg->'versions'->>'retention' is distinct from cfg->'retention'->>'version' then raise exception 'unavailable'; end if;
 if cfg->'investigator_catalog'->>'version' is distinct from 'agrelli.journey.investigator-fields.v1'
 or jsonb_typeof(cfg->'investigator_catalog'->'fields') is distinct from 'array'
 or cfg->>'organization_id' is distinct from p_org::text or cfg->>'funnel_version_id' is distinct from p_id::text
 then raise exception 'unavailable'; end if;
 return cfg;
end $$;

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
 select coalesce(jsonb_agg(to_jsonb(o) order by snapshot_id,dimension,field,schema_path,ordinal),'[]'::jsonb) into obs from (
 select v.organization_id,v.snapshot_id,cfg->'versions'->>'catalog' catalog_version,v.dimension,v.field,v.availability,v.value,
 null::text reference,null::text reference_namespace,null::text identifier_key_version,
 v.ordinal,v.schema_path,v.unit,v.scope,v.window_seconds,v.trust,v.applicability,artifact.api_format source_format,
 case when v.availability='available' and v.value is null then 'withheld' else 'projected' end projection,
 case when v.availability='available' and v.value is null then 'restricted_value' else null end projection_reason,
 coalesce((select jsonb_agg(jsonb_build_object('schema_path',v.schema_path,'disposition',c->>'disposition','reason',c->>'reason') order by c::text collate "C") from jsonb_array_elements(x.coverage) c where c->>'path'=v.source_path),'[]'::jsonb) coverage
 from jsonb_array_elements(src->'events') e
 join agrelli_analytics.observations_360 v on v.organization_id=p_org and v.snapshot_id=(e->>'snapshot_id')::uuid
 join agrelli_source.extraction_runs x on x.organization_id=p_org and x.id=(e->>'extraction_run_id')::uuid
 join agrelli_source.source_records sr on sr.organization_id=p_org and sr.id=(e->>'source_record_id')::uuid
 join agrelli_source.payload_artifacts artifact on artifact.organization_id=p_org and artifact.id=sr.payload_artifact_id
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

create or replace function agrelli_journey.read_retained_inputs_v1(p_org uuid,p_id uuid,p_digest text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare f agrelli_journey.analytics_fact_sets%rowtype;
begin
 select * into f from agrelli_journey.analytics_fact_sets where organization_id=p_org and id=p_id for share;
 if f.id is null then raise exception 'run_expired'; end if;
 if f.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 if f.digest is distinct from p_digest or f.digest<>encode(extensions.digest(f.content::text,'sha256'),'hex') then raise exception 'unavailable'; end if;
 if f.content->>'storage_version' is distinct from 'journey.retained-inputs.v1'
 or (f.content->'configuration'->'versions')-'retention' is distinct from '{"engine":"journey.analytics.retained.v1","catalog":"agrelli.journey.investigator-fields.v1","page_catalog":"journey.retained-page-catalog.v1","page_resolver":"journey.page.resolver.v1","identity":"agrelli.fingerprint.360.reference.v1","extractor":"journey.retained-extraction-manifest.v1","attribution":"journey.retained-attribution.v1"}'::jsonb
 or exists(select 1 from jsonb_array_elements(f.content->'extraction_manifest') e where e->>'schema_version' is distinct from 'fingerprint.extract.360.v1' or e->>'source_format' is null or e->>'source_format' not in ('v3','v4'))
 then raise exception 'unavailable'; end if;
 return f.content;
end $$;

create or replace function agrelli_journey.finalize_run_v1(p_org uuid,p_id uuid,p_digest text,p_input jsonb,p_aggregate jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare content jsonb; cfg jsonb; f agrelli_journey.analytics_fact_sets%rowtype; old agrelli_journey.analytics_runs%rowtype;
 created timestamptz:=clock_timestamp(); expiry timestamptz; metadata jsonb; answer jsonb; digest text; q jsonb:=p_input->'query'; rid uuid:=(p_input->>'run_id')::uuid;
begin
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 if p_input is null or rid is null or q is null or (p_input-array['run_id','query'])<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 content:=agrelli_journey.read_retained_inputs_v1(p_org,p_id,p_digest); cfg:=content->'configuration';
 if q->>'connection_id' is distinct from cfg->>'connection_id' or q->>'funnel_version_id' is distinct from cfg->>'funnel_version_id'
 or (q->>'as_of')::timestamptz is distinct from (content->'source_document'->>'known_at')::timestamptz
 or q->'policy' is distinct from cfg->'policy' or (select jsonb_agg(page order by page) from jsonb_array_elements(q->'entry_pages') page) is distinct from (select jsonb_agg(page order by page) from jsonb_array_elements(cfg->'entry_pages') page) or (select jsonb_agg(page order by page) from jsonb_array_elements(q->'target_pages') page) is distinct from (select jsonb_agg(page order by page) from jsonb_array_elements(cfg->'target_pages') page)
 or p_aggregate is null or jsonb_typeof(p_aggregate)<>'object' then raise exception 'invalid_query'; end if;
 select * into f from agrelli_journey.analytics_fact_sets where organization_id=p_org and id=p_id;
 select * into old from agrelli_journey.analytics_runs where organization_id=p_org and id=rid for share;
 if (p_aggregate->>'integrity_ok')::boolean is distinct from true then raise exception 'unavailable'; end if;
 p_aggregate:=p_aggregate-'integrity_ok';
 digest:=encode(extensions.digest(jsonb_build_array(q,p_aggregate)::text,'sha256'),'hex');
 if old.id is not null then
 if old.fact_set_id<>p_id or old.digest<>digest then raise exception 'unavailable'; end if;
 if old.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 return old.result;
 end if;
 expiry:=least(f.expires_at,created+(cfg->'retention'->>'run_ttl_ms')::bigint*interval '1 millisecond');
 if expiry<=clock_timestamp() then raise exception 'run_expired'; end if;
 metadata:=jsonb_build_object('contract_version','agrelli.journey.analytics.v1','run_id',rid,'organization_id',p_org,'query',q,
 'created_at',agrelli_journey.retained_time_v1(created),'expires_at',agrelli_journey.retained_time_v1(expiry),'data_through',null,'result_digest',digest,'versions',cfg->'versions',
 'inputs',jsonb_build_object('fact_set_id',p_id,'digest',p_digest,'facts_expires_at',agrelli_journey.retained_time_v1(f.expires_at),
 'anchor_replay',jsonb_build_object('kind','complete_prefix','partition_origin',cfg->>'analytic_origin')));
 answer:=(p_aggregate-'integrity_ok')||jsonb_build_object('run',metadata);
 insert into agrelli_journey.analytics_runs values(p_org,rid,p_id,answer,digest,created,expiry);
 return answer;
end $$;

create or replace function agrelli_journey.read_run_v1(p_org uuid,p_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare r agrelli_journey.analytics_runs%rowtype; facts jsonb;
begin
 select * into r from agrelli_journey.analytics_runs where organization_id=p_org and id=p_id;
 if r.id is null then raise exception 'not_found'; end if;
 facts:=agrelli_journey.read_retained_inputs_v1(p_org,r.fact_set_id,r.result->'run'->'inputs'->>'digest');
 select * into r from agrelli_journey.analytics_runs where organization_id=p_org and id=p_id for share;
 if r.id is null or r.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 if r.result->'run'->>'result_digest' is distinct from r.digest
 or r.result->'run'->>'organization_id' is distinct from r.organization_id::text
 or r.result->'run'->>'run_id' is distinct from r.id::text
 or r.result->'run'->'inputs'->>'fact_set_id' is distinct from r.fact_set_id::text
 or r.result->'run'->'inputs'->'anchor_replay' is distinct from jsonb_build_object('kind','complete_prefix','partition_origin',facts->'configuration'->>'analytic_origin')
 or (r.result->'run'->'inputs'->>'facts_expires_at')::timestamptz is distinct from (select expires_at from agrelli_journey.analytics_fact_sets where organization_id=p_org and id=r.fact_set_id)
 or r.result->'run'->'data_through' is distinct from 'null'::jsonb
 or (r.result->'run'->>'expires_at')::timestamptz is distinct from r.expires_at
 or (r.result->'run'->>'created_at')::timestamptz is distinct from r.created_at
 or r.digest<>encode(extensions.digest(jsonb_build_array(r.result->'run'->'query',r.result-'run')::text,'sha256'),'hex')
 or r.result->'run'->'versions' is distinct from facts->'configuration'->'versions' then raise exception 'unavailable'; end if;
 return r.result;
end $$;

create or replace function agrelli_journey.read_run_context_v1(p_org uuid,p_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare r jsonb; content jsonb;
begin
 r:=agrelli_journey.read_run_v1(p_org,p_id);
 content:=agrelli_journey.read_retained_inputs_v1(p_org,(r->'run'->'inputs'->>'fact_set_id')::uuid,r->'run'->'inputs'->>'digest');
 return jsonb_build_object('result',r,'configuration',content->'configuration');
end $$;

create or replace function agrelli_journey.create_cursor_v1(p_org uuid,p_hash text,p_binding jsonb,p_last_key jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare r jsonb; cfg jsonb; created timestamptz:=clock_timestamp(); expiry timestamptz;
begin
 if jsonb_typeof(p_binding) is distinct from 'object'
 or not(coalesce(p_binding ?& array['run_id','fact_set_id','fact_digest','result_digest','view','selection_digest','episode_id','ordering_version','limit'],false))
 or (p_binding-array['run_id','fact_set_id','fact_digest','result_digest','view','selection_digest','episode_id','ordering_version','limit'])<>'{}'::jsonb
 or exists(select 1 from unnest(array['run_id','fact_set_id','fact_digest','result_digest','view','selection_digest','ordering_version']) k where jsonb_typeof(p_binding->k) is distinct from 'string')
 or coalesce(p_binding->>'run_id','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
 or coalesce(p_binding->>'fact_set_id','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
 or coalesce(p_binding->>'view','') not in ('episodes','episode_facts')
 or p_binding->>'ordering_version' is distinct from 'journey.keyset.v1'
 or jsonb_typeof(p_binding->'limit') is distinct from 'number'
 or coalesce(p_binding->>'limit','') !~ '^[0-9]{1,3}$'
 or coalesce(p_binding->>'selection_digest','') !~ '^[a-f0-9]{64}$'
 or coalesce(p_hash,'') !~ '^[a-f0-9]{64}$'
 or (p_binding->>'view'='episodes' and p_binding->'episode_id' is distinct from 'null'::jsonb)
 or (p_binding->>'view'='episode_facts' and coalesce(p_binding->>'episode_id','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$')
 or jsonb_typeof(p_last_key) is distinct from 'array' then raise exception 'invalid_cursor'; end if;
 if (p_binding->>'limit')::integer not between 1 and 100 or jsonb_array_length(p_last_key) not between 1 and 12
 or exists(select 1 from jsonb_array_elements(p_last_key) k where jsonb_typeof(k) not in ('string','number','null') or (jsonb_typeof(k)='string' and length(k#>>'{}')>512)) then raise exception 'invalid_cursor'; end if;
 r:=agrelli_journey.read_run_v1(p_org,(p_binding->>'run_id')::uuid);
 if p_binding->>'fact_digest' is distinct from r->'run'->'inputs'->>'digest' or p_binding->>'result_digest' is distinct from r->'run'->>'result_digest'
 or p_binding->>'fact_set_id' is distinct from r->'run'->'inputs'->>'fact_set_id' then raise exception 'invalid_cursor'; end if;
 cfg:=agrelli_journey.read_retained_inputs_v1(p_org,(r->'run'->'inputs'->>'fact_set_id')::uuid,r->'run'->'inputs'->>'digest')->'configuration';

 expiry:=least((r->'run'->>'expires_at')::timestamptz,created+(cfg->'retention'->>'cursor_ttl_ms')::bigint*interval '1 millisecond');
 if expiry<=clock_timestamp() then raise exception 'cursor_expired'; end if;
 insert into agrelli_journey.analytics_cursors values(p_org,p_hash,(p_binding->>'run_id')::uuid,p_binding,p_last_key,created,expiry);
 return jsonb_build_object('expires_at',agrelli_journey.retained_time_v1(expiry));
end $$;

create or replace function agrelli_journey.read_cursor_v1(p_org uuid,p_hash text,p_binding jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare c agrelli_journey.analytics_cursors%rowtype;
begin
 perform agrelli_journey.read_run_v1(p_org,(p_binding->>'run_id')::uuid);
 select * into c from agrelli_journey.analytics_cursors where organization_id=p_org and handle_hash=p_hash for share;
 if c.handle_hash is null or c.binding is distinct from p_binding then raise exception 'invalid_cursor'; end if;
 if c.expires_at<=clock_timestamp() then raise exception 'cursor_expired'; end if;
 return jsonb_build_object('last_key',c.last_key,'expires_at',agrelli_journey.retained_time_v1(c.expires_at));
end $$;

create or replace function agrelli_journey.purge_retained_v1() returns bigint
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare f record; n bigint:=0;
begin
 -- Same parent-first lock order as readers; no arbitrary tenant/person selector.
 for f in select organization_id,id from agrelli_journey.analytics_fact_sets where expires_at<=clock_timestamp() for update skip locked loop
 delete from agrelli_journey.analytics_cursors c using agrelli_journey.analytics_runs r where r.organization_id=f.organization_id and r.fact_set_id=f.id and c.organization_id=r.organization_id and c.run_id=r.id;
 delete from agrelli_journey.analytics_runs where organization_id=f.organization_id and fact_set_id=f.id;
 delete from agrelli_journey.analytics_fact_sets where organization_id=f.organization_id and id=f.id;
 n:=n+1;
 end loop;
 return n;
end $$;

do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='agrelli_journey'
 and p.proname in ('retained_time_v1','read_configuration_v1','capture_inputs_v1','read_retained_inputs_v1','finalize_run_v1','read_run_v1','read_run_context_v1','create_cursor_v1','read_cursor_v1','purge_retained_v1') loop
 execute format('alter function %s owner to agrelli_fingerprint_owner',f);
 execute format('revoke all on function %s from public,anon,authenticated,service_role,agrelli_worker',f);
 if f::text not like '%retained_time_v1%' and f::text not like '%purge_retained_v1%' then execute format('grant execute on function %s to agrelli_worker',f); end if;
 end loop;
end $$;
-- Expiry purge remains owner-only; scheduling/production execution is not enabled.
