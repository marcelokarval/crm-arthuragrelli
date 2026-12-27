-- T02: private source relations. No catalog seeds, cohorts, browser RPC or v1 changes.
grant usage on schema agrelli_journey to agrelli_worker;
create table if not exists agrelli_journey.sites (
 organization_id uuid not null references public.organizations(id) on delete restrict,
 id uuid not null default gen_random_uuid(), owner_key text not null check(owner_key ~ '^[a-z0-9_-]{1,80}$'),
 recorded_at timestamptz not null default clock_timestamp(), primary key(organization_id,id)
);
create table if not exists agrelli_journey.site_connection_bindings (
 organization_id uuid not null,id uuid not null default gen_random_uuid(),connection_id uuid not null,site_id uuid not null,
 version text not null check(version ~ '^[a-zA-Z0-9_.-]{1,80}$'),
 -- Only a trusted catalog can certify a shared clock. NULL is deliberately unsupported.
 clock_domain text check(clock_domain ~ '^[a-zA-Z0-9_.:-]{1,128}$'),
 recorded_at timestamptz not null default clock_timestamp(), primary key(organization_id,id),
 unique(organization_id,id,connection_id,site_id),
 foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict,
 foreign key(organization_id,site_id) references agrelli_journey.sites(organization_id,id) on delete restrict
);
create table if not exists agrelli_journey.page_definitions (
 organization_id uuid not null,site_id uuid not null,id uuid not null default gen_random_uuid(),
 primary key(organization_id,site_id,id),
 foreign key(organization_id,site_id) references agrelli_journey.sites(organization_id,id) on delete restrict
);
create table if not exists agrelli_journey.page_versions (
 organization_id uuid not null,id uuid not null default gen_random_uuid(),site_id uuid not null,page_id uuid not null,
 binding_id uuid not null,connection_id uuid not null,
 route_reference text not null check(route_reference ~ '^[a-f0-9]{64}$'),
 identifier_key_version text not null check(identifier_key_version ~ '^[a-zA-Z0-9_.-]{1,128}$'),
 supersedes_version_id uuid,revoked boolean not null default false,
 catalog_version text not null check(catalog_version ~ '^[a-zA-Z0-9_.-]{1,80}$'),
 valid_from timestamptz not null,valid_to timestamptz,recorded_at timestamptz not null default clock_timestamp(),
 primary key(organization_id,id),check(valid_to is null or valid_to>valid_from),
 check(supersedes_version_id is distinct from id),check(not revoked or supersedes_version_id is not null),
 unique(organization_id,id,binding_id,route_reference,identifier_key_version),
 foreign key(organization_id,supersedes_version_id,binding_id,route_reference,identifier_key_version)
 references agrelli_journey.page_versions(organization_id,id,binding_id,route_reference,identifier_key_version) on delete restrict,
 foreign key(organization_id,site_id,page_id) references agrelli_journey.page_definitions(organization_id,site_id,id) on delete restrict,
 foreign key(organization_id,binding_id,connection_id,site_id) references agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id) on delete restrict
);
-- A correction replaces an entire definition, not merely its overlapping interval.
-- Explicit edges determine lineage; timestamps only determine when an edge was known.
create unique index if not exists journey_page_single_successor on agrelli_journey.page_versions(organization_id,supersedes_version_id) where supersedes_version_id is not null;
create or replace function agrelli_journey.record_page_version_v1() returns trigger
language plpgsql set search_path=pg_catalog as $$
declare predecessor_recorded_at timestamptz;
begin
 if new.recorded_at<statement_timestamp() or new.recorded_at>clock_timestamp() then
 raise exception 'journey_page_knowledge_timestamp_forbidden' using errcode='23514'; end if;
 new.recorded_at:=clock_timestamp();
 if new.supersedes_version_id is not null then
 select recorded_at into predecessor_recorded_at from agrelli_journey.page_versions
 where organization_id=new.organization_id and id=new.supersedes_version_id
 and binding_id=new.binding_id and route_reference=new.route_reference and identifier_key_version=new.identifier_key_version;
 if not found then raise exception 'journey_page_predecessor_forbidden' using errcode='23503'; end if;
 if new.recorded_at<=predecessor_recorded_at then raise exception 'journey_page_knowledge_clock_invalid' using errcode='23514'; end if;
 end if;
 return new;
end $$;
revoke all on function agrelli_journey.record_page_version_v1() from public,anon,authenticated,service_role,agrelli_worker;
drop trigger if exists record_page_version on agrelli_journey.page_versions;
create trigger record_page_version before insert on agrelli_journey.page_versions for each row execute function agrelli_journey.record_page_version_v1();
-- The only new factual storage: v1 did not retain a site binding or unknown route.
create table if not exists agrelli_journey.arrival_page_sources (
 organization_id uuid not null,id uuid not null default gen_random_uuid(),context_revision_id uuid not null,
 connection_id uuid not null,binding_id uuid,site_id uuid,
 route_reference text not null check(route_reference ~ '^[a-f0-9]{64}$'),
 identifier_key_version text not null check(identifier_key_version ~ '^[a-zA-Z0-9_.-]{1,128}$'),
 recorded_at timestamptz not null default clock_timestamp(),primary key(organization_id,id),
 check((binding_id is null)=(site_id is null)),
 foreign key(organization_id,context_revision_id) references agrelli_journey.arrival_context_revisions(organization_id,id) on delete restrict,
 foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict,
 foreign key(organization_id,binding_id,connection_id,site_id) references agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id) on delete restrict,
 unique nulls not distinct(organization_id,context_revision_id,binding_id,route_reference,identifier_key_version)
);
create index if not exists journey_page_lookup on agrelli_journey.page_versions(organization_id,binding_id,route_reference,identifier_key_version,valid_from);
create index if not exists journey_page_source_context on agrelli_journey.arrival_page_sources(organization_id,context_revision_id,recorded_at);
create or replace function agrelli_journey.reject_source_rewrite_v1() returns trigger
language plpgsql set search_path=pg_catalog as $$ begin raise exception 'journey_source_immutable' using errcode='55000'; end $$;
revoke all on function agrelli_journey.reject_source_rewrite_v1() from public,anon,authenticated,service_role,agrelli_worker;
do $$ declare t text; begin
 foreach t in array array['sites','site_connection_bindings','page_definitions','page_versions','arrival_page_sources'] loop
 execute format('alter table agrelli_journey.%I owner to agrelli_fingerprint_owner',t);
 execute format('alter table agrelli_journey.%I enable row level security',t);
 execute format('alter table agrelli_journey.%I force row level security',t);
 execute format('revoke all on agrelli_journey.%I from public,anon,authenticated,service_role,agrelli_worker',t);
 execute format('drop policy if exists journey_source_owner on agrelli_journey.%I',t);
 execute format('create policy journey_source_owner on agrelli_journey.%I for all to agrelli_fingerprint_owner using(true) with check(true)',t);
 execute format('drop trigger if exists immutable_source on agrelli_journey.%I',t);
 execute format('create trigger immutable_source before update or delete on agrelli_journey.%I for each row execute function agrelli_journey.reject_source_rewrite_v1()',t);
 end loop;
end $$;

create or replace function agrelli_journey.publish_source_v1(p_org uuid,p_connection uuid,p_payload jsonb,p_sources jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb; x jsonb; b agrelli_journey.site_connection_bindings%rowtype; c uuid;
begin
 if p_org is null or p_connection is null or jsonb_typeof(p_sources) is distinct from 'array' or jsonb_array_length(p_sources)>100 then
 raise exception 'journey_source_invalid' using errcode='22023'; end if;
 result:=public.agrelli_fingerprint_ingest_360_v1(p_org,p_connection,p_payload);
 for x in select * from jsonb_array_elements(p_sources) loop
 if jsonb_typeof(x) is distinct from 'object' or coalesce(x->>'route_reference','') !~ '^[a-f0-9]{64}$'
 or x->>'identifier_key_version' is distinct from p_payload->>'identifier_key_version'
 or not exists(select 1 from jsonb_array_elements(p_payload->'arrivals') a where a->>'occurrence_reference'=x->>'occurrence_reference') then
 raise exception 'journey_source_invalid' using errcode='22023'; end if;
 b:=null;
 if x->>'binding_id' is not null then
 select * into b from agrelli_journey.site_connection_bindings where organization_id=p_org and connection_id=p_connection and id=(x->>'binding_id')::uuid;
 if not found then raise exception 'journey_binding_forbidden' using errcode='42501'; end if;
 end if;
 -- Exact snapshot AND normalized v1 context digest; never pick an arbitrary revision.
 select r.id into strict c from agrelli_journey.arrival_context_revisions r
 join agrelli_journey.arrivals a on a.organization_id=r.organization_id and a.id=r.arrival_id
 join lateral (select value from jsonb_array_elements(p_payload->'arrivals') where value->>'occurrence_reference'=a.occurrence_reference) incoming on true
 where a.organization_id=p_org and a.connection_id=p_connection and a.occurrence_reference=x->>'occurrence_reference'
 and r.snapshot_id=(result->>'snapshot_id')::uuid
 and r.context_digest=encode(extensions.digest(convert_to(incoming.value::text,'UTF8'),'sha256'),'hex');
 insert into agrelli_journey.arrival_page_sources(organization_id,context_revision_id,connection_id,binding_id,site_id,route_reference,identifier_key_version)
 values(p_org,c,p_connection,b.id,b.site_id,x->>'route_reference',x->>'identifier_key_version') on conflict do nothing;
 end loop;
 return result;
end $$;
alter function agrelli_journey.publish_source_v1(uuid,uuid,jsonb,jsonb) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.publish_source_v1(uuid,uuid,jsonb,jsonb) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function agrelli_journey.publish_source_v1(uuid,uuid,jsonb,jsonb) to agrelli_worker;

-- DIRC: source clock and snapshot observations already preserve historical facts.
-- NEVER use mutable fingerprint_events.visitor_reference/occurred_at for old knowledge.
create or replace view agrelli_analytics.journey_event_revisions_v1 as
 select s.organization_id,s.event_id,s.id snapshot_id,s.revision,s.source_record_id,s.extraction_run_id,
 sr.connection_id,sr.occurred_at,sr.clock_quality,sr.received_at source_received_at,s.received_at revision_recorded_at,
 r.adapter_version,r.schema_version,r.output_digest,
 (select case when count(distinct o.reference)=1 then min(o.reference) end from agrelli_identity.identity_observations o
 where o.organization_id=s.organization_id and o.snapshot_id=s.id and o.field='visitor_id' and o.availability='available') visitor_reference
 from agrelli_identity.fingerprint_context_snapshots s
 join agrelli_source.source_records sr on sr.organization_id=s.organization_id and sr.id=s.source_record_id
 join agrelli_source.extraction_runs r on r.organization_id=s.organization_id and r.id=s.extraction_run_id
 where s.contract_version='fingerprint.context.360.v1';
alter view agrelli_analytics.journey_event_revisions_v1 owner to agrelli_fingerprint_owner;
revoke all on agrelli_analytics.journey_event_revisions_v1 from public,anon,authenticated,service_role,agrelli_worker;

-- One row per retained context/source revision, not one per episode. No latest collapse.
create or replace function agrelli_journey.source_facts_v1(p_org uuid,p_connection uuid,p_known_at timestamptz)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare answer jsonb;
begin
 if p_org is null or p_connection is null or p_known_at is null or not isfinite(p_known_at) then raise exception 'journey_source_query_invalid' using errcode='22023'; end if;
 if not exists(select 1 from integration.provider_connections where organization_id=p_org and id=p_connection and enabled) then raise exception 'journey_source_scope_forbidden' using errcode='42501'; end if;
 with events as materialized (
 select e.*,min(source_received_at) over(partition by organization_id,event_id) first_received_at,
 case (select count(distinct o.reference) from agrelli_identity.identity_observations o
       where o.organization_id=e.organization_id and o.snapshot_id=e.snapshot_id and o.field='visitor_id' and o.availability='available')
 when 0 then 'missing_identity' when 1 then 'resolved' else 'ambiguous_identity' end identity_state
 from agrelli_analytics.journey_event_revisions_v1 e
 where organization_id=p_org and connection_id=p_connection and revision_recorded_at<=p_known_at and source_received_at<=p_known_at
 ), facts as (
 select a.id arrival_id,a.connection_id,a.occurred_at,a.clock_quality,a.received_at first_received_at,
 c.id context_revision_id,c.context_digest,c.recorded_at context_recorded_at,c.page_path original_safe_path,
 e.event_id,e.snapshot_id,e.source_record_id,e.extraction_run_id,e.revision,e.visitor_reference,
 coalesce(e.identity_state,'missing_identity') identity_state,
 e.adapter_version,e.schema_version,e.output_digest,
 ps.id page_source_id,ps.route_reference,ps.identifier_key_version,ps.recorded_at page_source_recorded_at,
 b.site_id,b.version binding_version,b.clock_domain,
 case when c.id is null then 'missing_context' when ps.id is null or b.id is null then 'unknown_site'
 when resolved.n=0 then 'unknown_page' when resolved.n>1 then 'ambiguous_page' else 'resolved' end page_status,
 case when resolved.n=1 then resolved.page_id end page_id,
 case when resolved.n=1 then resolved.page_version_id end page_version_id,
 case when resolved.n=1 then resolved.catalog_version end catalog_version,
 'journey.page.resolver.v1'::text resolver_version
 from agrelli_journey.arrivals a
 left join agrelli_journey.arrival_context_revisions c on c.organization_id=a.organization_id and c.arrival_id=a.id and c.recorded_at<=p_known_at
 left join events e on e.organization_id=c.organization_id and e.snapshot_id=c.snapshot_id
 left join agrelli_journey.arrival_page_sources ps on ps.organization_id=c.organization_id and ps.context_revision_id=c.id and ps.connection_id=a.connection_id and ps.recorded_at<=p_known_at
 left join agrelli_journey.site_connection_bindings b on b.organization_id=ps.organization_id and b.id=ps.binding_id and b.connection_id=a.connection_id and b.recorded_at<=p_known_at
 left join lateral (
 select count(*) n,min(v.page_id::text)::uuid page_id,min(v.id::text)::uuid page_version_id,min(v.catalog_version) catalog_version
 from agrelli_journey.page_versions v
 where v.organization_id=a.organization_id and v.binding_id=b.id and v.connection_id=a.connection_id and v.site_id=b.site_id
 and v.route_reference=ps.route_reference and v.identifier_key_version=ps.identifier_key_version and v.recorded_at<=p_known_at
 and not v.revoked and not exists(select 1 from agrelli_journey.page_versions replacement
   where replacement.organization_id=v.organization_id and replacement.supersedes_version_id=v.id and replacement.recorded_at<=p_known_at)
 and b.clock_domain is not null and a.clock_quality='browser_observation'
 and a.occurred_at>=v.valid_from and (v.valid_to is null or a.occurred_at<v.valid_to)
 ) resolved on true
 where a.organization_id=p_org and a.connection_id=p_connection and a.received_at<=p_known_at
 )
 select jsonb_build_object('contract_version','agrelli.journey.sources.v1','organization_id',p_org,'connection_id',p_connection,'known_at',p_known_at,
 'events',coalesce((select jsonb_agg(to_jsonb(e) order by e.revision) from events e),'[]'::jsonb),
 'arrivals',coalesce((select jsonb_agg(to_jsonb(f) order by f.arrival_id,f.context_recorded_at,f.page_source_recorded_at) from facts f),'[]'::jsonb)) into answer;
 return answer;
end $$;
alter function agrelli_journey.source_facts_v1(uuid,uuid,timestamptz) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.source_facts_v1(uuid,uuid,timestamptz) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function agrelli_journey.source_facts_v1(uuid,uuid,timestamptz) to agrelli_worker;
