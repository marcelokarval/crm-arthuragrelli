-- FP360 aditivo: preservação cifrada, extração versionada e chegadas demonstradas.
-- Entrada worker; leitura minimizada por membership. Nunca promove pessoa/Contact.
do $$ begin
 if not exists(select 1 from pg_roles where rolname='agrelli_fingerprint_owner') then
  create role agrelli_fingerprint_owner nologin noinherit nobypassrls;
 end if;
 if exists(select 1 from pg_roles where rolname='agrelli_fingerprint_owner' and (rolcanlogin or rolinherit or rolbypassrls or rolsuper)) then raise exception 'fingerprint_owner_attributes_forbidden'; end if;
 if exists(select 1 from pg_auth_members where roleid=(select oid from pg_roles where rolname='agrelli_fingerprint_owner') or member=(select oid from pg_roles where rolname='agrelli_fingerprint_owner')) then raise exception 'fingerprint_owner_membership_forbidden'; end if;
end $$;
grant usage on schema public,extensions,agrelli_source,agrelli_identity,agrelli_journey,integration to agrelli_fingerprint_owner;
grant execute on function public.fn_user_org_ids() to agrelli_fingerprint_owner;
create schema if not exists agrelli_analytics authorization agrelli_fingerprint_owner;
do $$ begin if exists(select 1 from pg_namespace where nspname='agrelli_analytics' and nspowner<>(select oid from pg_roles where rolname='agrelli_fingerprint_owner')) then raise exception 'fingerprint_analytics_owner_forbidden'; end if; end $$;
revoke all on schema agrelli_analytics from public,anon,authenticated,service_role,agrelli_worker;

create table if not exists integration.provider_connections (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
 provider text not null check(provider='fingerprint'), workspace_reference text not null check(workspace_reference ~ '^[a-f0-9]{64}$'),
 environment_reference text not null check(environment_reference ~ '^[a-f0-9]{64}$'), region text not null check(region in('us','eu','ap')),
 credential_ref text, schema_family text not null default 'fingerprint', enabled boolean not null default true,
 created_at timestamptz not null default now(), unique(organization_id,id),
 unique(organization_id,provider,workspace_reference,environment_reference,region)
);
create table if not exists agrelli_source.payload_artifacts (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 connection_id uuid not null,ciphertext bytea not null check(octet_length(ciphertext)>=0),key_version text not null check(length(key_version) between 1 and 128),
 body_sha256 text not null check(body_sha256 ~ '^[a-f0-9]{64}$'),body_fidelity text not null check(body_fidelity in('wire_bytes','semantic_json')),
 iv bytea not null check(octet_length(iv)=12),auth_tag bytea not null check(octet_length(auth_tag)=16),byte_length integer not null check(byte_length>=0 and byte_length=octet_length(ciphertext) and byte_length<=10485760),api_format text not null check(api_format in('v3','v4','unknown')),
 captured_at timestamptz not null default clock_timestamp(),unique(organization_id,id),
 unique(organization_id,connection_id,body_sha256,body_fidelity,api_format),
 foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict
);
alter table agrelli_source.source_records add column if not exists connection_id uuid;
alter table agrelli_source.source_records add column if not exists payload_artifact_id uuid;
alter table agrelli_source.source_records add column if not exists source_schema_version text;
alter table agrelli_source.source_records add column if not exists body_content_digest text;
alter table agrelli_source.source_records drop constraint if exists source_360_connection_fk;
alter table agrelli_source.source_records add constraint source_360_connection_fk foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict;
alter table agrelli_source.source_records drop constraint if exists source_360_artifact_fk;
alter table agrelli_source.source_records add constraint source_360_artifact_fk foreign key(organization_id,payload_artifact_id) references agrelli_source.payload_artifacts(organization_id,id) on delete restrict;
create table if not exists agrelli_source.ingestion_receipts (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,connection_id uuid not null,payload_artifact_id uuid not null,source_record_id uuid,
 delivery_reference text not null check(delivery_reference ~ '^[a-f0-9]{64}$'),attempt integer not null check(attempt>0),
 duplicate_of_receipt_id uuid,received_at timestamptz not null default clock_timestamp(),unique(organization_id,id),
 unique(organization_id,connection_id,delivery_reference,attempt),
 foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict,
 foreign key(organization_id,payload_artifact_id) references agrelli_source.payload_artifacts(organization_id,id) on delete restrict,
 foreign key(organization_id,source_record_id) references agrelli_source.source_records(organization_id,id) on delete restrict,
 foreign key(organization_id,duplicate_of_receipt_id) references agrelli_source.ingestion_receipts(organization_id,id) on delete restrict
);
create table if not exists agrelli_source.extraction_runs (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,source_record_id uuid not null,
 adapter_version text not null,schema_version text not null,output_digest text not null,status text not null check(status in('fully_mapped','completed_with_gaps')),
 coverage jsonb not null check(jsonb_typeof(coverage)='array'),observed_paths_count integer not null,mapped_paths_count integer not null,
 restricted_paths_count integer not null,pending_paths_count integer not null,finished_at timestamptz not null default clock_timestamp(),unique(organization_id,id),
 unique(organization_id,source_record_id,adapter_version,schema_version,output_digest),
 check(observed_paths_count=mapped_paths_count+restricted_paths_count+pending_paths_count),
 foreign key(organization_id,source_record_id) references agrelli_source.source_records(organization_id,id) on delete restrict
);
create table if not exists agrelli_source.field_catalog (
 catalog_version text not null,dimension text not null,field text not null,value_kind text not null check(value_kind in('boolean','number','code','reference','version','enum','timestamp')),
 filterable boolean not null default true,primary key(catalog_version,dimension,field)
);
alter table agrelli_identity.visitor_identities add column if not exists connection_id uuid;
alter table agrelli_identity.visitor_identities drop constraint if exists visitor_360_connection_fk;
alter table agrelli_identity.visitor_identities add constraint visitor_360_connection_fk foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict;
alter table agrelli_identity.fingerprint_events alter column visitor_reference drop not null;
alter table agrelli_identity.fingerprint_events alter column occurred_at drop not null;
alter table agrelli_identity.fingerprint_events add column if not exists connection_id uuid;
alter table agrelli_identity.fingerprint_events add column if not exists visitor_identity_id uuid;
alter table agrelli_identity.fingerprint_events drop constraint if exists event_360_connection_fk;
alter table agrelli_identity.fingerprint_events add constraint event_360_connection_fk foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict;
alter table agrelli_identity.fingerprint_events drop constraint if exists event_360_visitor_fk;
alter table agrelli_identity.fingerprint_events add constraint event_360_visitor_fk foreign key(organization_id,visitor_identity_id) references agrelli_identity.visitor_identities(organization_id,id) on delete restrict;
create unique index if not exists fingerprint_events_connection_unique on agrelli_identity.fingerprint_events(organization_id,connection_id,event_reference) where connection_id is not null;
alter table agrelli_identity.fingerprint_context_snapshots drop constraint if exists fingerprint_context_snapshots_contract_version_check;
alter table agrelli_identity.fingerprint_context_snapshots add constraint fingerprint_context_snapshots_contract_version_check check(contract_version in('fingerprint.context.v1','fingerprint.context.360.v1'));
alter table agrelli_identity.fingerprint_context_snapshots add column if not exists extraction_run_id uuid;
alter table agrelli_identity.fingerprint_context_snapshots drop constraint if exists snapshot_360_run_fk;
alter table agrelli_identity.fingerprint_context_snapshots add constraint snapshot_360_run_fk foreign key(organization_id,extraction_run_id) references agrelli_source.extraction_runs(organization_id,id) on delete restrict;
create unique index if not exists fingerprint_snapshot_run_unique on agrelli_identity.fingerprint_context_snapshots(organization_id,event_id,extraction_run_id) where extraction_run_id is not null;
create table if not exists agrelli_identity.device_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists device_observations_filter_idx on agrelli_identity.device_observations(organization_id,field,snapshot_id);
create table if not exists agrelli_identity.network_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists network_observations_filter_idx on agrelli_identity.network_observations(organization_id,field,snapshot_id);
create table if not exists agrelli_identity.geo_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists geo_observations_filter_idx on agrelli_identity.geo_observations(organization_id,field,snapshot_id);
create table if not exists agrelli_identity.signal_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists signal_observations_filter_idx on agrelli_identity.signal_observations(organization_id,field,snapshot_id);
create table if not exists agrelli_identity.velocity_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists velocity_observations_filter_idx on agrelli_identity.velocity_observations(organization_id,field,snapshot_id);
create table if not exists agrelli_identity.provider_seen_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists provider_seen_observations_filter_idx on agrelli_identity.provider_seen_observations(organization_id,field,snapshot_id);
create table if not exists agrelli_identity.context_claim_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists context_claim_observations_filter_idx on agrelli_identity.context_claim_observations(organization_id,field,snapshot_id);
create table if not exists agrelli_journey.arrivals (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,connection_id uuid not null,
 occurrence_reference text not null check(occurrence_reference ~ '^[a-f0-9]{64}$'),visitor_identity_id uuid,
 occurred_at timestamptz,clock_quality text not null check(clock_quality in('provider_event','browser_observation','indeterminate')),
 basis text not null check(basis in('explicit_occurrence','browser_occurrence')),received_at timestamptz not null default clock_timestamp(),
 unique(organization_id,id),unique(organization_id,connection_id,occurrence_reference),check((occurred_at is null)=(clock_quality='indeterminate')),
 foreign key(organization_id,connection_id) references integration.provider_connections(organization_id,id) on delete restrict,
 foreign key(organization_id,visitor_identity_id) references agrelli_identity.visitor_identities(organization_id,id) on delete restrict
);
create table if not exists agrelli_journey.arrival_evidence (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,arrival_id uuid not null,event_id uuid not null,source_record_id uuid not null,
 relation_kind text not null default 'explicit_occurrence',unique(organization_id,id),unique(arrival_id,event_id,source_record_id),
 foreign key(organization_id,arrival_id) references agrelli_journey.arrivals(organization_id,id) on delete restrict,
 foreign key(organization_id,event_id) references agrelli_identity.fingerprint_events(organization_id,id) on delete restrict,
 foreign key(organization_id,source_record_id) references agrelli_source.source_records(organization_id,id) on delete restrict
);
create table if not exists agrelli_journey.arrival_context_revisions (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,arrival_id uuid not null,snapshot_id uuid not null,
 page_path text check(page_path in('/','/aplicacao-vsl-v2','/aplicacao-vsl-v3','/aplicacao-form-v2','/inscrever-wh-td-v1','/checkout-wh')),recorded_at timestamptz not null default clock_timestamp(),
 context_digest text not null,unique(organization_id,id),unique(arrival_id,snapshot_id,context_digest),
 foreign key(organization_id,arrival_id) references agrelli_journey.arrivals(organization_id,id) on delete restrict,
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict
);
create table if not exists agrelli_journey.attribution_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,context_revision_id uuid not null,
 source text check(source in('meta','facebook','instagram','google','youtube','direct','organic','referral','unknown')),
 medium text check(medium in('paid','paid_social','cpc','organic','social','email','referral','none','unknown')),
 campaign_reference text check(campaign_reference ~ '^[a-f0-9]{64}$'),resolution_status text not null default 'client_declared' check(resolution_status='client_declared'),
 unique(organization_id,id),unique(context_revision_id),
 foreign key(organization_id,context_revision_id) references agrelli_journey.arrival_context_revisions(organization_id,id) on delete restrict
);
alter table integration.provider_connections owner to agrelli_fingerprint_owner;
alter table integration.provider_connections enable row level security;
alter table integration.provider_connections force row level security;
revoke all on integration.provider_connections from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on integration.provider_connections;
create policy fp360_owner_all on integration.provider_connections for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_source.payload_artifacts owner to agrelli_fingerprint_owner;
alter table agrelli_source.payload_artifacts enable row level security;
alter table agrelli_source.payload_artifacts force row level security;
revoke all on agrelli_source.payload_artifacts from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_source.payload_artifacts;
create policy fp360_owner_all on agrelli_source.payload_artifacts for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_source.ingestion_receipts owner to agrelli_fingerprint_owner;
alter table agrelli_source.ingestion_receipts enable row level security;
alter table agrelli_source.ingestion_receipts force row level security;
revoke all on agrelli_source.ingestion_receipts from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_source.ingestion_receipts;
create policy fp360_owner_all on agrelli_source.ingestion_receipts for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_source.extraction_runs owner to agrelli_fingerprint_owner;
alter table agrelli_source.extraction_runs enable row level security;
alter table agrelli_source.extraction_runs force row level security;
revoke all on agrelli_source.extraction_runs from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_source.extraction_runs;
create policy fp360_owner_all on agrelli_source.extraction_runs for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_source.field_catalog owner to agrelli_fingerprint_owner;
alter table agrelli_source.field_catalog enable row level security;
alter table agrelli_source.field_catalog force row level security;
revoke all on agrelli_source.field_catalog from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_source.field_catalog;
create policy fp360_owner_all on agrelli_source.field_catalog for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_identity.device_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.device_observations enable row level security;
alter table agrelli_identity.device_observations force row level security;
revoke all on agrelli_identity.device_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.device_observations;
create policy fp360_owner_all on agrelli_identity.device_observations for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_identity.network_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.network_observations enable row level security;
alter table agrelli_identity.network_observations force row level security;
revoke all on agrelli_identity.network_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.network_observations;
create policy fp360_owner_all on agrelli_identity.network_observations for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_identity.geo_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.geo_observations enable row level security;
alter table agrelli_identity.geo_observations force row level security;
revoke all on agrelli_identity.geo_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.geo_observations;
create policy fp360_owner_all on agrelli_identity.geo_observations for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_identity.signal_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.signal_observations enable row level security;
alter table agrelli_identity.signal_observations force row level security;
revoke all on agrelli_identity.signal_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.signal_observations;
create policy fp360_owner_all on agrelli_identity.signal_observations for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_identity.velocity_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.velocity_observations enable row level security;
alter table agrelli_identity.velocity_observations force row level security;
revoke all on agrelli_identity.velocity_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.velocity_observations;
create policy fp360_owner_all on agrelli_identity.velocity_observations for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_identity.provider_seen_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.provider_seen_observations enable row level security;
alter table agrelli_identity.provider_seen_observations force row level security;
revoke all on agrelli_identity.provider_seen_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.provider_seen_observations;
create policy fp360_owner_all on agrelli_identity.provider_seen_observations for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_identity.context_claim_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.context_claim_observations enable row level security;
alter table agrelli_identity.context_claim_observations force row level security;
revoke all on agrelli_identity.context_claim_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.context_claim_observations;
create policy fp360_owner_all on agrelli_identity.context_claim_observations for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_journey.arrivals owner to agrelli_fingerprint_owner;
alter table agrelli_journey.arrivals enable row level security;
alter table agrelli_journey.arrivals force row level security;
revoke all on agrelli_journey.arrivals from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_journey.arrivals;
create policy fp360_owner_all on agrelli_journey.arrivals for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_journey.arrival_evidence owner to agrelli_fingerprint_owner;
alter table agrelli_journey.arrival_evidence enable row level security;
alter table agrelli_journey.arrival_evidence force row level security;
revoke all on agrelli_journey.arrival_evidence from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_journey.arrival_evidence;
create policy fp360_owner_all on agrelli_journey.arrival_evidence for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_journey.arrival_context_revisions owner to agrelli_fingerprint_owner;
alter table agrelli_journey.arrival_context_revisions enable row level security;
alter table agrelli_journey.arrival_context_revisions force row level security;
revoke all on agrelli_journey.arrival_context_revisions from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_journey.arrival_context_revisions;
create policy fp360_owner_all on agrelli_journey.arrival_context_revisions for all to agrelli_fingerprint_owner using(true) with check(true);
alter table agrelli_journey.attribution_observations owner to agrelli_fingerprint_owner;
alter table agrelli_journey.attribution_observations enable row level security;
alter table agrelli_journey.attribution_observations force row level security;
revoke all on agrelli_journey.attribution_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_journey.attribution_observations;
create policy fp360_owner_all on agrelli_journey.attribution_observations for all to agrelli_fingerprint_owner using(true) with check(true);
grant select,insert on agrelli_source.source_records to agrelli_fingerprint_owner;
drop policy if exists fp360_owner_write on agrelli_source.source_records;
create policy fp360_owner_write on agrelli_source.source_records for all to agrelli_fingerprint_owner using(true) with check(true);
grant select,insert on agrelli_identity.visitor_identities to agrelli_fingerprint_owner;
drop policy if exists fp360_owner_write on agrelli_identity.visitor_identities;
create policy fp360_owner_write on agrelli_identity.visitor_identities for all to agrelli_fingerprint_owner using(true) with check(true);
grant select,insert on agrelli_identity.fingerprint_events to agrelli_fingerprint_owner;
drop policy if exists fp360_owner_write on agrelli_identity.fingerprint_events;
create policy fp360_owner_write on agrelli_identity.fingerprint_events for all to agrelli_fingerprint_owner using(true) with check(true);
grant select,insert on agrelli_identity.fingerprint_context_snapshots to agrelli_fingerprint_owner;
drop policy if exists fp360_owner_write on agrelli_identity.fingerprint_context_snapshots;
create policy fp360_owner_write on agrelli_identity.fingerprint_context_snapshots for all to agrelli_fingerprint_owner using(true) with check(true);
grant usage,select on sequence agrelli_identity.fingerprint_context_snapshots_revision_seq to agrelli_fingerprint_owner;

create table if not exists agrelli_identity.event_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists event_observations_filter_idx on agrelli_identity.event_observations(organization_id,field,snapshot_id);
alter table agrelli_identity.event_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.event_observations enable row level security;
alter table agrelli_identity.event_observations force row level security;
revoke all on agrelli_identity.event_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.event_observations;
create policy fp360_owner_all on agrelli_identity.event_observations for all to agrelli_fingerprint_owner using(true) with check(true);
create table if not exists agrelli_identity.identity_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists identity_observations_filter_idx on agrelli_identity.identity_observations(organization_id,field,snapshot_id);
alter table agrelli_identity.identity_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.identity_observations enable row level security;
alter table agrelli_identity.identity_observations force row level security;
revoke all on agrelli_identity.identity_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.identity_observations;
create policy fp360_owner_all on agrelli_identity.identity_observations for all to agrelli_fingerprint_owner using(true) with check(true);
create table if not exists agrelli_identity.identifier_claim_observations (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null,snapshot_id uuid not null,
 field text not null,source_path text not null,availability text not null check(availability in('absent','null','available','empty_object','empty_array','provider_error','invalid')),
 value jsonb,reference text check(reference ~ '^[a-f0-9]{64}$'),ordinal integer not null check(ordinal>=0),
 unique(organization_id,id),unique(snapshot_id,ordinal),
 foreign key(organization_id,snapshot_id) references agrelli_identity.fingerprint_context_snapshots(organization_id,id) on delete restrict,
 check(value is null or jsonb_typeof(value) in('string','number','boolean','null'))
);
create index if not exists identifier_claim_observations_filter_idx on agrelli_identity.identifier_claim_observations(organization_id,field,snapshot_id);
alter table agrelli_identity.identifier_claim_observations owner to agrelli_fingerprint_owner;
alter table agrelli_identity.identifier_claim_observations enable row level security;
alter table agrelli_identity.identifier_claim_observations force row level security;
revoke all on agrelli_identity.identifier_claim_observations from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists fp360_owner_all on agrelli_identity.identifier_claim_observations;
create policy fp360_owner_all on agrelli_identity.identifier_claim_observations for all to agrelli_fingerprint_owner using(true) with check(true);

alter table agrelli_source.field_catalog drop constraint if exists field_catalog_value_kind_check;
alter table agrelli_source.field_catalog add constraint field_catalog_value_kind_check check(value_kind in('boolean','number','code','reference','version','enum','timestamp','asn','timezone'));
alter table agrelli_source.field_catalog add column if not exists source_paths jsonb not null default '[]';
alter table agrelli_source.field_catalog add column if not exists enum_values jsonb not null default '[]';
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','bot','enum','["bot", "products.botd.data.bot.result"]'::jsonb,'["notdetected", "not_detected", "good", "bad"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','bot.ip_address','reference','["products.botd.data.ip"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','identifier_claim','linked_id','reference','["linked_id", "products.botd.data.linkedId", "products.identification.data.linkedId"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','identifier_claim','cp_event_id','reference','["products.botd.data.meta.event_id", "products.identification.data.tag.event_id", "tags.event_id"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','bot.tag.page_path','reference','["products.botd.data.meta.page_path"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','bot.tag.page_url','reference','["products.botd.data.meta.page_url"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','bot.tag.referrer','reference','["products.botd.data.meta.referrer"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','event','bot.id','reference','["products.botd.data.requestId"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','event','bot.time','timestamp','["products.botd.data.time"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','bot.url','reference','["products.botd.data.url"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','device','bot.user_agent','reference','["products.botd.data.userAgent"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','cloned_app','boolean','["products.clonedApp.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','developer_tools','boolean','["developer_tools", "products.developerTools.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','emulator','boolean','["products.emulator.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','factory_reset.time','timestamp','["products.factoryReset.data.time"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','factory_reset.timestamp','timestamp','["products.factoryReset.data.timestamp"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','frida','boolean','["products.frida.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','high_activity_device','boolean','["high_activity_device", "products.highActivity.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','device','browser_full_version','version','["browser_details.browser_full_version", "products.identification.data.browserDetails.browserFullVersion"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','device','browser_major_version','version','["browser_details.browser_major_version", "products.identification.data.browserDetails.browserMajorVersion"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','device','browser_name','enum','["browser_details.browser_name", "products.identification.data.browserDetails.browserName"]'::jsonb,'["facebook", "instagram", "chrome", "safari", "mobile safari", "firefox", "edge", "samsung internet", "tiktok", "opera"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','device','device','enum','["browser_details.device", "device", "products.identification.data.browserDetails.device"]'::jsonb,'["iphone", "ipad", "android", "desktop"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','device','os','enum','["browser_details.os", "os", "products.identification.data.browserDetails.os"]'::jsonb,'["ios", "android", "windows", "mac os x", "macos", "linux", "chrome os"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','device','os_version','version','["browser_details.os_version", "os_version", "products.identification.data.browserDetails.osVersion"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','device','user_agent','reference','["products.identification.data.browserDetails.userAgent", "user_agent"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','identity','confidence.version','version','["identification.confidence.version", "products.identification.data.confidence.revision"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','identity','confidence.score','number','["identification.confidence.score", "products.identification.data.confidence.score"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','identity','environment_id','reference','["environment_id", "products.identification.data.environmentId"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','provider_seen','first_seen_at.global','timestamp','["products.identification.data.firstSeenAt.global"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','provider_seen','first_seen_at.subscription','timestamp','["products.identification.data.firstSeenAt.subscription"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','incognito','boolean','["incognito", "products.identification.data.incognito", "products.incognito.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','ip_address','reference','["ip_address", "products.identification.data.ip"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','provider_seen','last_seen_at.global','timestamp','["products.identification.data.lastSeenAt.global"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','provider_seen','last_seen_at.subscription','timestamp','["products.identification.data.lastSeenAt.subscription"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','identity','replayed','boolean','["products.identification.data.replayed", "replayed"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','event','id','reference','["event_id", "products.identification.data.requestId"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','event','sdk.platform','enum','["products.identification.data.sdk.platform", "sdk.platform"]'::jsonb,'["js", "web", "ios", "android"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','event','sdk.version','version','["products.identification.data.sdk.version", "sdk.version"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','tag.page_path','reference','["products.identification.data.tag.page_path", "tags.page_path"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','tag.page_url','reference','["products.identification.data.tag.page_url", "tags.page_url"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','tag.referrer','reference','["products.identification.data.tag.referrer", "tags.referrer"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','event','time','timestamp','["products.identification.data.time"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','event','timestamp','timestamp','["products.identification.data.timestamp", "timestamp"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','url','reference','["products.identification.data.url", "url"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','identity','visitor_found','boolean','["identification.visitor_found", "products.identification.data.visitorFound"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','identity','visitor_id','reference','["identification.visitor_id", "products.identification.data.visitorId"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','ip_blocklist.attack_source','boolean','["ip_blocklist.attack_source", "products.ipBlocklist.data.details.attackSource"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','ip_blocklist.email_spam','boolean','["ip_blocklist.email_spam", "products.ipBlocklist.data.details.emailSpam"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','ip_blocklist','boolean','["products.ipBlocklist.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v4.address','reference','["ip_info.v4.address", "products.ipInfo.data.v4.address"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v4.asn','asn','["ip_info.v4.asn", "products.ipInfo.data.v4.asn.asn"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v4.asn_name','reference','["ip_info.v4.asn_name", "products.ipInfo.data.v4.asn.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v4.asn_network','reference','["ip_info.v4.asn_network", "products.ipInfo.data.v4.asn.network"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v4.asn_type','enum','["ip_info.v4.asn_type", "products.ipInfo.data.v4.asn.type"]'::jsonb,'["hosting", "isp", "residential", "business", "education", "government"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v4.datacenter_name','reference','["products.ipInfo.data.v4.datacenter.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v4.datacenter_result','boolean','["ip_info.v4.datacenter_result", "products.ipInfo.data.v4.datacenter.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.accuracy_radius','number','["ip_info.v4.geolocation.accuracy_radius", "products.ipInfo.data.v4.geolocation.accuracyRadius"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.city_name','reference','["ip_info.v4.geolocation.city_name", "products.ipInfo.data.v4.geolocation.city.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.continent_code','code','["ip_info.v4.geolocation.continent_code", "products.ipInfo.data.v4.geolocation.continent.code"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.continent_name','reference','["ip_info.v4.geolocation.continent_name", "products.ipInfo.data.v4.geolocation.continent.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.country_code','code','["ip_info.v4.geolocation.country_code", "products.ipInfo.data.v4.geolocation.country.code"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.country_name','reference','["ip_info.v4.geolocation.country_name", "products.ipInfo.data.v4.geolocation.country.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.latitude','reference','["ip_info.v4.geolocation.latitude", "products.ipInfo.data.v4.geolocation.latitude"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.longitude','reference','["ip_info.v4.geolocation.longitude", "products.ipInfo.data.v4.geolocation.longitude"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.postal_code','reference','["ip_info.v4.geolocation.postal_code", "products.ipInfo.data.v4.geolocation.postalCode"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.subdivisions[].iso_code','code','["ip_info.v4.geolocation.subdivisions[].iso_code", "products.ipInfo.data.v4.geolocation.subdivisions[].isoCode"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.subdivisions[].name','reference','["ip_info.v4.geolocation.subdivisions[].name", "products.ipInfo.data.v4.geolocation.subdivisions[].name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v4.timezone','timezone','["ip_info.v4.geolocation.timezone", "products.ipInfo.data.v4.geolocation.timezone"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','jailbroken','boolean','["products.jailbroken.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','location_spoofing','boolean','["products.locationSpoofing.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','mitm_attack','boolean','["products.mitmAttack.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','privacy_settings','boolean','["privacy_settings", "products.privacySettings.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','proximity','reference','["products.proximity"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','proxy.confidence','enum','["products.proxy.data.confidence", "proxy_confidence"]'::jsonb,'["low", "medium", "high"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','proxy.last_seen_at','timestamp','["products.proxy.data.details.lastSeenAt"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','proxy.proxy_type','enum','["products.proxy.data.details.proxyType"]'::jsonb,'["residential", "data_center", "datacenter", "public", "private"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','proxy.ml_score','number','["products.proxy.data.mlScore", "proxy_ml_score"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','proxy','boolean','["products.proxy.data.result", "proxy"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','rare_device.percentile_bucket','enum','["products.rareDevice.data.percentileBucket", "rare_device_percentile_bucket"]'::jsonb,'["<1", "1-5", "5-10", "10-50", "50-90", "90-95", "95-99", ">99"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','rare_device','boolean','["products.rareDevice.data.result", "rare_device"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','root_apps','boolean','["products.rootApps.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','suspect_score','number','["products.suspectScore.data.result", "suspect_score"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','tampering.anomaly_score','number','["products.tampering.data.anomalyScore", "tampering_details.anomaly_score"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','tampering.anti_detect_browser','boolean','["products.tampering.data.antiDetectBrowser", "tampering_details.anti_detect_browser"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','tampering.confidence','enum','["products.tampering.data.confidence", "tampering_confidence"]'::jsonb,'["low", "medium", "high"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','tampering.ml_score','number','["products.tampering.data.mlScore", "tampering_ml_score"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','tampering','boolean','["products.tampering.data.result", "tampering"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','tor','boolean','["ip_blocklist.tor_node", "products.tor.data.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_country.1_hour','number','["products.velocity.data.distinctCountry.intervals.1h", "velocity.distinct_country.1_hour"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_country.24_hours','number','["products.velocity.data.distinctCountry.intervals.24h", "velocity.distinct_country.24_hours"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_country.5_minutes','number','["products.velocity.data.distinctCountry.intervals.5m", "velocity.distinct_country.5_minutes"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_ip.1_hour','number','["products.velocity.data.distinctIp.intervals.1h", "velocity.distinct_ip.1_hour"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_ip.24_hours','number','["products.velocity.data.distinctIp.intervals.24h", "velocity.distinct_ip.24_hours"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_ip.5_minutes','number','["products.velocity.data.distinctIp.intervals.5m", "velocity.distinct_ip.5_minutes"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_ip_by_linked_id.1_hour','number','["products.velocity.data.distinctIpByLinkedId.intervals.1h", "velocity.distinct_ip_by_linked_id.1_hour"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_ip_by_linked_id.24_hours','number','["products.velocity.data.distinctIpByLinkedId.intervals.24h", "velocity.distinct_ip_by_linked_id.24_hours"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_ip_by_linked_id.5_minutes','number','["products.velocity.data.distinctIpByLinkedId.intervals.5m", "velocity.distinct_ip_by_linked_id.5_minutes"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_linked_id.1_hour','number','["products.velocity.data.distinctLinkedId.intervals.1h", "velocity.distinct_linked_id.1_hour"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_linked_id.24_hours','number','["products.velocity.data.distinctLinkedId.intervals.24h", "velocity.distinct_linked_id.24_hours"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_linked_id.5_minutes','number','["products.velocity.data.distinctLinkedId.intervals.5m", "velocity.distinct_linked_id.5_minutes"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_visitor_id_by_linked_id.1_hour','number','["products.velocity.data.distinctVisitorIdByLinkedId.intervals.1h", "velocity.distinct_visitor_id_by_linked_id.1_hour"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_visitor_id_by_linked_id.24_hours','number','["products.velocity.data.distinctVisitorIdByLinkedId.intervals.24h", "velocity.distinct_visitor_id_by_linked_id.24_hours"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','distinct_visitor_id_by_linked_id.5_minutes','number','["products.velocity.data.distinctVisitorIdByLinkedId.intervals.5m", "velocity.distinct_visitor_id_by_linked_id.5_minutes"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','events.1_hour','number','["products.velocity.data.events.intervals.1h", "velocity.events.1_hour"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','events.24_hours','number','["products.velocity.data.events.intervals.24h", "velocity.events.24_hours"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','events.5_minutes','number','["products.velocity.data.events.intervals.5m", "velocity.events.5_minutes"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','ip_events.1_hour','number','["products.velocity.data.ipEvents.intervals.1h", "velocity.ip_events.1_hour"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','ip_events.24_hours','number','["products.velocity.data.ipEvents.intervals.24h", "velocity.ip_events.24_hours"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','velocity','ip_events.5_minutes','number','["products.velocity.data.ipEvents.intervals.5m", "velocity.ip_events.5_minutes"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','virtual_machine.ml_score','number','["products.virtualMachine.data.mlScore", "virtual_machine_ml_score"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','virtual_machine','boolean','["products.virtualMachine.data.result", "virtual_machine"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.confidence','enum','["products.vpn.data.confidence", "vpn_confidence"]'::jsonb,'["low", "medium", "high"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.methods.auxiliary_mobile','boolean','["products.vpn.data.methods.auxiliaryMobile", "vpn_methods.auxiliary_mobile"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.methods.ml_prediction','boolean','["products.vpn.data.methods.mlPrediction", "vpn_methods.ml_prediction"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.methods.os_mismatch','boolean','["products.vpn.data.methods.osMismatch", "vpn_methods.os_mismatch"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.methods.public_vpn','boolean','["products.vpn.data.methods.publicVPN", "vpn_methods.public_vpn"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.methods.relay','boolean','["products.vpn.data.methods.relay", "vpn_methods.relay"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.methods.timezone_mismatch','boolean','["products.vpn.data.methods.timezoneMismatch", "vpn_methods.timezone_mismatch"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.ml_score','number','["products.vpn.data.mlScore", "vpn_ml_score"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.origin_country','code','["products.vpn.data.originCountry", "vpn_origin_country"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn.origin_timezone','timezone','["products.vpn.data.originTimezone", "vpn_origin_timezone"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','signal','vpn','boolean','["products.vpn.data.result", "vpn"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','context_claim','client_referrer','reference','["client_referrer"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','provider_seen','first_seen_at','timestamp','["identification.first_seen_at"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','event','source','enum','["source"]'::jsonb,'["device", "edge"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v6.address','reference','["ip_info.v6.address", "products.ipInfo.data.v6.address"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v6.asn','asn','["ip_info.v6.asn", "products.ipInfo.data.v6.asn.asn"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v6.asn_name','reference','["ip_info.v6.asn_name", "products.ipInfo.data.v6.asn.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v6.asn_network','reference','["ip_info.v6.asn_network", "products.ipInfo.data.v6.asn.network"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v6.asn_type','enum','["ip_info.v6.asn_type", "products.ipInfo.data.v6.asn.type"]'::jsonb,'["hosting", "isp", "residential", "business", "education", "government"]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v6.datacenter_name','reference','["products.ipInfo.data.v6.datacenter.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','network','v6.datacenter_result','boolean','["ip_info.v6.datacenter_result", "products.ipInfo.data.v6.datacenter.result"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.accuracy_radius','number','["ip_info.v6.geolocation.accuracy_radius", "products.ipInfo.data.v6.geolocation.accuracyRadius"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.city_name','reference','["ip_info.v6.geolocation.city_name", "products.ipInfo.data.v6.geolocation.city.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.continent_code','code','["ip_info.v6.geolocation.continent_code", "products.ipInfo.data.v6.geolocation.continent.code"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.continent_name','reference','["ip_info.v6.geolocation.continent_name", "products.ipInfo.data.v6.geolocation.continent.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.country_code','code','["ip_info.v6.geolocation.country_code", "products.ipInfo.data.v6.geolocation.country.code"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.country_name','reference','["ip_info.v6.geolocation.country_name", "products.ipInfo.data.v6.geolocation.country.name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.latitude','reference','["ip_info.v6.geolocation.latitude", "products.ipInfo.data.v6.geolocation.latitude"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.longitude','reference','["ip_info.v6.geolocation.longitude", "products.ipInfo.data.v6.geolocation.longitude"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.postal_code','reference','["ip_info.v6.geolocation.postal_code", "products.ipInfo.data.v6.geolocation.postalCode"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.subdivisions[].iso_code','code','["ip_info.v6.geolocation.subdivisions[].iso_code", "products.ipInfo.data.v6.geolocation.subdivisions[].isoCode"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.subdivisions[].name','reference','["ip_info.v6.geolocation.subdivisions[].name", "products.ipInfo.data.v6.geolocation.subdivisions[].name"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','geo','v6.timezone','timezone','["ip_info.v6.geolocation.timezone", "products.ipInfo.data.v6.geolocation.timezone"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
insert into agrelli_source.field_catalog(catalog_version,dimension,field,value_kind,source_paths,enum_values) values('360.v1','provider_seen','last_seen_at','timestamp','["identification.last_seen_at"]'::jsonb,'[]'::jsonb) on conflict(catalog_version,dimension,field) do update set value_kind=excluded.value_kind,source_paths=excluded.source_paths,enum_values=excluded.enum_values;
alter table agrelli_identity.event_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.event_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.event_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.identity_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.identity_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.identity_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.device_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.device_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.device_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.network_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.network_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.network_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.geo_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.geo_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.geo_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.signal_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.signal_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.signal_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.velocity_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.velocity_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.velocity_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.provider_seen_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.provider_seen_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.provider_seen_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.context_claim_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.context_claim_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.context_claim_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));
alter table agrelli_identity.identifier_claim_observations add column if not exists unit text check(unit in('milliseconds','iso8601','seconds','count','kilometers'));
alter table agrelli_identity.identifier_claim_observations add column if not exists scope text check(scope in('global','subscription','provider','visitor','ip','linked_id'));
alter table agrelli_identity.identifier_claim_observations add column if not exists window_seconds integer check(window_seconds in(300,3600,86400));

alter table agrelli_identity.event_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.event_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.identity_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.identity_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.device_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.device_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.network_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.network_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.geo_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.geo_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.signal_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.signal_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.velocity_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.velocity_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.provider_seen_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.provider_seen_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.context_claim_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.context_claim_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');
alter table agrelli_identity.identifier_claim_observations add column if not exists trust text check(trust in('client_declared','provider_observed'));
alter table agrelli_identity.identifier_claim_observations add column if not exists applicability text not null default 'unknown' check(applicability='unknown');

alter table integration.provider_connections add column if not exists identifier_key_version text not null default 'v1';
alter table agrelli_source.ingestion_receipts add column if not exists status text not null default 'captured' check(status in('captured','extracted','rejected'));
alter table agrelli_source.ingestion_receipts add column if not exists error_code text check(error_code in('parse_failed','extraction_failed','projection_failed','unsupported_format','identifier_conflict','clock_conflict'));
alter table agrelli_identity.event_observations add column if not exists schema_path text;
alter table agrelli_identity.identity_observations add column if not exists schema_path text;
alter table agrelli_identity.device_observations add column if not exists schema_path text;
alter table agrelli_identity.network_observations add column if not exists schema_path text;
alter table agrelli_identity.geo_observations add column if not exists schema_path text;
alter table agrelli_identity.signal_observations add column if not exists schema_path text;
alter table agrelli_identity.velocity_observations add column if not exists schema_path text;
alter table agrelli_identity.provider_seen_observations add column if not exists schema_path text;
alter table agrelli_identity.context_claim_observations add column if not exists schema_path text;
alter table agrelli_identity.identifier_claim_observations add column if not exists schema_path text;

-- Connection pertence à identidade da origem, mesmo dentro do mesmo tenant.
create unique index if not exists payload_artifacts_org_connection_id_uq on agrelli_source.payload_artifacts(organization_id,connection_id,id);
create unique index if not exists source_records_org_connection_id_uq on agrelli_source.source_records(organization_id,connection_id,id);
alter table agrelli_source.source_records drop constraint if exists source_360_artifact_connection_fk;
alter table agrelli_source.source_records add constraint source_360_artifact_connection_fk foreign key(organization_id,connection_id,payload_artifact_id) references agrelli_source.payload_artifacts(organization_id,connection_id,id) on delete restrict;
alter table agrelli_source.ingestion_receipts drop constraint if exists receipt_360_artifact_connection_fk;
alter table agrelli_source.ingestion_receipts add constraint receipt_360_artifact_connection_fk foreign key(organization_id,connection_id,payload_artifact_id) references agrelli_source.payload_artifacts(organization_id,connection_id,id) on delete restrict;
alter table agrelli_source.ingestion_receipts drop constraint if exists receipt_360_source_connection_fk;
alter table agrelli_source.ingestion_receipts add constraint receipt_360_source_connection_fk foreign key(organization_id,connection_id,source_record_id) references agrelli_source.source_records(organization_id,connection_id,id) on delete restrict;

create or replace function public.agrelli_provider_connection_360_v1(p_org uuid,p_workspace_reference text,p_environment_reference text,p_region text,p_identifier_key_version text default 'v1')
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare result uuid;
begin
 if coalesce(length(p_identifier_key_version),0) not between 1 and 128 or p_org is null or coalesce(p_workspace_reference,'') !~ '^[a-f0-9]{64}$' or coalesce(p_environment_reference,'') !~ '^[a-f0-9]{64}$' or p_region not in('us','eu','ap') or p_region is null then
 raise exception 'fingerprint_connection_invalid' using errcode='22023'; end if;
 insert into integration.provider_connections(organization_id,provider,workspace_reference,environment_reference,region,identifier_key_version)
 values(p_org,'fingerprint',p_workspace_reference,p_environment_reference,p_region,p_identifier_key_version)
 on conflict(organization_id,provider,workspace_reference,environment_reference,region) do nothing;
 select id into result from integration.provider_connections where organization_id=p_org and provider='fingerprint' and workspace_reference=p_workspace_reference and environment_reference=p_environment_reference and region=p_region and identifier_key_version=p_identifier_key_version;
 if result is null then raise exception 'fingerprint_identifier_key_version_conflict' using errcode='23505'; end if;
 return result;
end $$;

-- Chamada em transação própria ANTES de parsing: falha de extração não perde origem.
create or replace function public.agrelli_fingerprint_capture_360_v1(p_org uuid,p_connection uuid,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare a uuid; r uuid; previous agrelli_source.ingestion_receipts%rowtype; n integer; x jsonb:=p_payload->'artifact';
begin
 if p_org is null or p_connection is null or jsonb_typeof(p_payload) is distinct from 'object' or jsonb_typeof(x) is distinct from 'object'
 or coalesce(p_payload->>'delivery_reference','') !~ '^[a-f0-9]{64}$' or coalesce(x->>'body_sha256','') !~ '^[a-f0-9]{64}$'
 or coalesce(x->>'body_fidelity','') not in('wire_bytes','semantic_json') or coalesce(x->>'api_format','') not in('v3','v4','unknown')
 or coalesce(length(x->>'key_version'),0) not between 1 and 128 or coalesce(length(x->>'ciphertext'),0) not between 0 and 13981016
 or jsonb_typeof(x->'byte_length') is distinct from 'number' or (x->>'byte_length')::integer<0 then
 raise exception 'fingerprint_artifact_invalid' using errcode='22023'; end if;
 if not exists(select 1 from integration.provider_connections where organization_id=p_org and id=p_connection and enabled and identifier_key_version=p_payload->>'identifier_key_version') then
 raise exception 'fingerprint_connection_forbidden' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_org::text||p_connection::text||'capture',0));
 if exists(select 1 from agrelli_source.payload_artifacts where organization_id=p_org and connection_id=p_connection and body_sha256=x->>'body_sha256' and body_fidelity=x->>'body_fidelity' and api_format=x->>'api_format' and key_version<>x->>'key_version') then raise exception 'fingerprint_encryption_key_rotation_requires_operation' using errcode='23505'; end if;
 select * into previous from agrelli_source.ingestion_receipts where organization_id=p_org and connection_id=p_connection and delivery_reference=p_payload->>'delivery_reference' order by attempt limit 1;
 if found and not exists(select 1 from agrelli_source.payload_artifacts where id=previous.payload_artifact_id and organization_id=p_org and body_sha256=x->>'body_sha256' and body_fidelity=x->>'body_fidelity' and api_format=x->>'api_format') then
 raise exception 'fingerprint_delivery_conflict' using errcode='23505'; end if;
 insert into agrelli_source.payload_artifacts(organization_id,connection_id,ciphertext,iv,auth_tag,key_version,body_sha256,byte_length,body_fidelity,api_format)
 values(p_org,p_connection,decode(x->>'ciphertext','base64'),decode(x->>'iv','base64'),decode(x->>'auth_tag','base64'),x->>'key_version',x->>'body_sha256',(x->>'byte_length')::integer,x->>'body_fidelity',x->>'api_format')
 on conflict(organization_id,connection_id,body_sha256,body_fidelity,api_format) do nothing;
 select id into a from agrelli_source.payload_artifacts where organization_id=p_org and connection_id=p_connection and body_sha256=x->>'body_sha256' and body_fidelity=x->>'body_fidelity' and api_format=x->>'api_format';
 select coalesce(max(attempt),0)+1 into n from agrelli_source.ingestion_receipts where organization_id=p_org and connection_id=p_connection and delivery_reference=p_payload->>'delivery_reference';
 insert into agrelli_source.ingestion_receipts(organization_id,connection_id,payload_artifact_id,delivery_reference,attempt,duplicate_of_receipt_id)
 values(p_org,p_connection,a,p_payload->>'delivery_reference',n,previous.id) returning id into r;
 return jsonb_build_object('receipt_id',r,'artifact_id',a,'duplicate',previous.id is not null);
end $$;

create or replace function public.agrelli_fingerprint_ingest_360_v1(p_org uuid,p_connection uuid,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare e agrelli_identity.fingerprint_events%rowtype; r agrelli_source.ingestion_receipts%rowtype;
 v uuid; sr uuid; run_id uuid; snap uuid; ar uuid; cr uuid; ns text:='fingerprint:connection:'||p_connection::text;
 ex jsonb:=p_payload->'extraction'; ev jsonb:=p_payload->'event'; pr jsonb:=ex->'projection';
 cv jsonb:=ex->'coverage'; digest text; event_digest text; previous_digest text; source_rev bigint;
 dim text; item jsonb; kind text; allowed_paths jsonb; allowed_values jsonb; n integer; mapped integer; restricted integer; pending integer; received timestamptz;
 captured jsonb; duplicate_snapshot boolean:=false; arrival jsonb; current_arrival agrelli_journey.arrivals%rowtype;
begin
 if p_org is null or p_connection is null or p_payload->>'contract_version' is distinct from 'fingerprint.ingest.360.v1'
 or jsonb_typeof(ev) is distinct from 'object' or jsonb_typeof(ex) is distinct from 'object' or jsonb_typeof(pr) is distinct from 'object'
 or coalesce(ev->>'event_reference','') !~ '^[a-f0-9]{64}$'
 or (ev->>'visitor_reference' is not null and ev->>'visitor_reference' !~ '^[a-f0-9]{64}$')
 or jsonb_typeof(cv) is distinct from 'array' or coalesce(length(ex->>'adapter_version'),0) not between 1 and 128 or coalesce(length(ex->>'schema_version'),0) not between 1 and 128
 or octet_length((ex)::text)>262144 or (p_payload ? 'arrivals' and jsonb_typeof(p_payload->'arrivals') is distinct from 'array') then
 raise exception 'fingerprint_ingest_invalid' using errcode='22023'; end if;
 if exists(select 1 from jsonb_array_elements(cv) x where jsonb_typeof(x)<>'object' or coalesce(length(x->>'path'),0) not between 1 and 512 or coalesce(x->>'disposition','') not in('projected','restricted_only','pending'))
 or (select count(distinct x->>'path') from jsonb_array_elements(cv) x)<>jsonb_array_length(cv) then
 raise exception 'fingerprint_coverage_invalid' using errcode='22023'; end if;
 if p_payload->>'receipt_id' is null then
 captured:=public.agrelli_fingerprint_capture_360_v1(p_org,p_connection,p_payload);
 else captured:=jsonb_build_object('receipt_id',p_payload->>'receipt_id'); end if;
 select * into r from agrelli_source.ingestion_receipts where organization_id=p_org and connection_id=p_connection and id=(captured->>'receipt_id')::uuid for update;
 if not exists(select 1 from integration.provider_connections where organization_id=p_org and id=p_connection and enabled and identifier_key_version=p_payload->>'identifier_key_version') then raise exception 'fingerprint_identifier_key_version_conflict' using errcode='42501'; end if;
 if not found or r.delivery_reference is distinct from p_payload->>'delivery_reference' then raise exception 'fingerprint_receipt_forbidden' using errcode='42501'; end if;
 received:=r.received_at;
 perform pg_advisory_xact_lock(hashtextextended(p_org::text||ns||(ev->>'event_reference'),0));
 digest:=encode(extensions.digest(convert_to(ex::text,'UTF8'),'sha256'),'hex');
 event_digest:=encode(extensions.digest(convert_to(jsonb_build_object('artifact',r.payload_artifact_id,'event',ev)::text,'UTF8'),'sha256'),'hex');
 select id into sr from agrelli_source.source_records where organization_id=p_org and namespace=ns and object_type='fingerprint_event' and external_id_hmac=ev->>'event_reference' and content_sha256=event_digest;
 if sr is null then
 select coalesce(max(source_revision),0)+1 into source_rev from agrelli_source.source_records where organization_id=p_org and namespace=ns and object_type='fingerprint_event' and external_id_hmac=ev->>'event_reference';
 insert into agrelli_source.source_records(organization_id,namespace,object_type,external_id_hmac,source_revision,content_sha256,occurred_at,received_at,clock_quality,payload_class,connection_id,payload_artifact_id,source_schema_version,body_content_digest)
 select p_org,ns,'fingerprint_event',ev->>'event_reference',source_rev,event_digest,(ev->>'occurred_at')::timestamptz,received,case when ev->>'occurred_at' is null then 'indeterminate' else 'provider_event' end,'restricted',p_connection,r.payload_artifact_id,ex->>'schema_version',body_sha256 from agrelli_source.payload_artifacts where organization_id=p_org and id=r.payload_artifact_id returning id into sr;
 end if;
 if r.source_record_id is not null and r.source_record_id<>sr then raise exception 'fingerprint_delivery_projection_conflict' using errcode='23505'; end if;
 update agrelli_source.ingestion_receipts set source_record_id=sr,status='extracted' where id=r.id and organization_id=p_org and source_record_id is null;
 if ev->>'visitor_reference' is not null then
 insert into agrelli_identity.visitor_identities(organization_id,provider_environment,visitor_id_hmac,connection_id,first_seen_at,last_seen_at,first_seen_quality)
 values(p_org,ns,ev->>'visitor_reference',p_connection,(ev->>'occurred_at')::timestamptz,(ev->>'occurred_at')::timestamptz,case when ev->>'occurred_at' is null then 'indeterminate' else 'provider_event' end) on conflict(organization_id,provider_environment,visitor_id_hmac) do nothing;
 select id into v from agrelli_identity.visitor_identities where organization_id=p_org and provider_environment=ns and visitor_id_hmac=ev->>'visitor_reference'; end if;
 insert into agrelli_identity.fingerprint_events(organization_id,provider_environment,event_reference,visitor_reference,occurred_at,connection_id,visitor_identity_id)
 values(p_org,ns,ev->>'event_reference',ev->>'visitor_reference',(ev->>'occurred_at')::timestamptz,p_connection,v) on conflict(organization_id,provider_environment,event_reference) do nothing;
 select * into strict e from agrelli_identity.fingerprint_events where organization_id=p_org and connection_id=p_connection and event_reference=ev->>'event_reference';
 if (e.visitor_reference is not null and ev->>'visitor_reference' is not null and e.visitor_reference<>ev->>'visitor_reference') or (e.occurred_at is not null and ev->>'occurred_at' is not null and e.occurred_at<>(ev->>'occurred_at')::timestamptz) then
 raise exception 'fingerprint_event_conflict' using errcode='23505'; end if;
 -- Campos canônicos ausentes podem ser preenchidos; snapshots/origens anteriores continuam imutáveis.
 update agrelli_identity.fingerprint_events set visitor_reference=coalesce(visitor_reference,ev->>'visitor_reference'),visitor_identity_id=coalesce(visitor_identity_id,v),occurred_at=coalesce(occurred_at,(ev->>'occurred_at')::timestamptz) where organization_id=p_org and id=e.id returning * into e;
 select context_digest into previous_digest from agrelli_identity.fingerprint_context_snapshots where organization_id=p_org and event_id=e.id order by revision desc limit 1;
 select id into snap from agrelli_identity.fingerprint_context_snapshots where organization_id=p_org and event_id=e.id and context_digest=digest;
 if snap is not null then
 if previous_digest<>digest then raise exception 'fingerprint_snapshot_order_ambiguous' using errcode='23505'; end if;
 duplicate_snapshot:=true;
 else
 select count(*) filter(where x->>'disposition'='projected'),count(*) filter(where x->>'disposition'='restricted_only'),count(*) filter(where x->>'disposition'='pending') into mapped,restricted,pending from jsonb_array_elements(cv) x;
 insert into agrelli_source.extraction_runs(organization_id,source_record_id,adapter_version,schema_version,output_digest,status,coverage,observed_paths_count,mapped_paths_count,restricted_paths_count,pending_paths_count)
 values(p_org,sr,ex->>'adapter_version',ex->>'schema_version',digest,case when pending>0 then 'completed_with_gaps' else 'fully_mapped' end,cv,jsonb_array_length(cv),mapped,restricted,pending) returning id into run_id;
 insert into agrelli_identity.fingerprint_context_snapshots(organization_id,event_id,source_record_id,context_digest,contract_version,context,extraction_run_id)
 values(p_org,e.id,sr,digest,'fingerprint.context.360.v1',jsonb_build_object('coverage_pending',pending),run_id) returning id into snap;
 foreach dim in array array['event','identity','device','network','geo','signal','velocity','provider_seen','context_claim','identifier_claim'] loop
 if pr ? dim and jsonb_typeof(pr->dim) is distinct from 'array' then raise exception 'fingerprint_dimension_invalid' using errcode='22023'; end if;
 n:=0;
 for item in select * from jsonb_array_elements(coalesce(pr->dim,'[]'::jsonb)) loop
 select value_kind,source_paths,enum_values into kind,allowed_paths,allowed_values from agrelli_source.field_catalog fc where catalog_version='360.v1' and field=item->>'field' and fc.dimension=dim;
if kind is null then raise exception 'fingerprint_field_unknown' using errcode='22023'; end if;
 if not (allowed_paths ? (item->>'schema_path')) or coalesce(length(item->>'source_path'),0) not between 1 and 512 or not (item->>'source_path'=item->>'schema_path' or item->>'source_path' ~ ('^/'||replace(replace(item->>'schema_path','.','/'),'[]','/([0-9]+|[*])')||'$'))
 or (item->>'source_path' like '%/*/%' and item->>'availability' not in('absent','provider_error')) then raise exception 'fingerprint_field_path_invalid' using errcode='22023',detail=dim||':'||(item->>'field'); end if;
 if coalesce(item->>'availability','') not in('absent','null','available','empty_object','empty_array','provider_error','invalid') or (item->>'reference' is not null and item->>'reference' !~ '^[a-f0-9]{64}$') then raise exception 'fingerprint_field_invalid' using errcode='22023'; end if;
 if item ? 'value' and jsonb_typeof(item->'value')<>'null' then
 if kind='reference' or (kind='number' and jsonb_typeof(item->'value')<>'number') or (kind='boolean' and jsonb_typeof(item->'value')<>'boolean')
 or (kind in('code','enum','version','asn','timezone') and jsonb_typeof(item->'value')<>'string')
 or (kind='code' and item->>'value' !~ '^[A-Z0-9-]{2,8}$')
 or (kind='version' and item->>'value' !~ '^v?[0-9]{1,5}(\.[0-9]{1,5}){0,3}$')
 or (kind='timestamp' and not (jsonb_typeof(item->'value')='number' or (jsonb_typeof(item->'value')='string' and item->>'value' ~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9:.]+(Z|[+]00:00)$')))
 or (kind='asn' and item->>'value' !~ '^[0-9]{1,10}$')
 or (kind='timezone' and not exists(select 1 from pg_timezone_names where name=item->>'value'))
 or (kind='enum' and not (allowed_values ? (item->>'value'))) then
 raise exception 'fingerprint_value_restricted_or_invalid' using errcode='22023'; end if; end if;
 execute format('insert into agrelli_identity.%I(organization_id,snapshot_id,field,source_path,availability,value,reference,ordinal,unit,scope,window_seconds,trust,applicability,schema_path) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)',dim||'_observations') using p_org,snap,item->>'field',item->>'source_path',item->>'availability',item->'value',item->>'reference',n,item->>'unit',item->>'scope',(item->>'window_seconds')::integer,item->>'trust',coalesce(item->>'applicability','unknown'),item->>'schema_path';
 n:=n+1;
 end loop;
 end loop;
 end if;
 for arrival in select * from jsonb_array_elements(coalesce(p_payload->'arrivals','[]'::jsonb)) loop
 insert into agrelli_journey.arrivals(organization_id,connection_id,occurrence_reference,visitor_identity_id,occurred_at,clock_quality,basis)
 values(p_org,p_connection,arrival->>'occurrence_reference',v,(arrival->>'occurred_at')::timestamptz,arrival->>'clock_quality',arrival->>'basis') on conflict(organization_id,connection_id,occurrence_reference) do nothing;
 select * into strict current_arrival from agrelli_journey.arrivals where organization_id=p_org and connection_id=p_connection and occurrence_reference=arrival->>'occurrence_reference'; ar:=current_arrival.id;
 if current_arrival.occurred_at is distinct from (arrival->>'occurred_at')::timestamptz or current_arrival.visitor_identity_id is distinct from v or current_arrival.basis is distinct from arrival->>'basis' then raise exception 'fingerprint_arrival_conflict' using errcode='23505'; end if;
 insert into agrelli_journey.arrival_evidence(organization_id,arrival_id,event_id,source_record_id) values(p_org,ar,e.id,sr) on conflict do nothing;
 insert into agrelli_journey.arrival_context_revisions(organization_id,arrival_id,snapshot_id,page_path,context_digest)
 values(p_org,ar,snap,arrival->>'page_path',encode(extensions.digest(convert_to(arrival::text,'UTF8'),'sha256'),'hex')) on conflict(arrival_id,snapshot_id,context_digest) do nothing returning id into cr;
 if cr is null then select id into cr from agrelli_journey.arrival_context_revisions where organization_id=p_org and arrival_id=ar and snapshot_id=snap and context_digest=encode(extensions.digest(convert_to(arrival::text,'UTF8'),'sha256'),'hex'); end if;
 insert into agrelli_journey.attribution_observations(organization_id,context_revision_id,source,medium,campaign_reference)
 values(p_org,cr,arrival->'attribution'->>'source',arrival->'attribution'->>'medium',arrival->'attribution'->>'campaign_reference') on conflict(context_revision_id) do nothing;
 end loop;
 return jsonb_build_object('event_id',e.id,'snapshot_id',snap,'receipt_id',r.id,'source_record_id',sr,'extraction_run_id',run_id,'duplicate',duplicate_snapshot,'pending_paths',coalesce(pending,(select pending_paths_count from agrelli_source.extraction_runs where organization_id=p_org and id=(select extraction_run_id from agrelli_identity.fingerprint_context_snapshots where organization_id=p_org and id=snap))));
end $$;


create or replace function public.agrelli_fingerprint_reject_360_v1(p_org uuid,p_connection uuid,p_receipt uuid,p_error_code text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
begin
 if p_error_code is null or p_error_code not in('parse_failed','extraction_failed','projection_failed','unsupported_format','identifier_conflict','clock_conflict') then raise exception 'fingerprint_error_code_invalid' using errcode='22023'; end if;
 update agrelli_source.ingestion_receipts set status='rejected',error_code=p_error_code where id=p_receipt and organization_id=p_org and connection_id=p_connection and source_record_id is null;
 if not found then raise exception 'fingerprint_receipt_reject_forbidden' using errcode='42501'; end if;
 return jsonb_build_object('receipt_id',p_receipt,'status','rejected');
end $$;

-- Origem cifrada só pode ser recuperada pelo worker autorizado; nunca pela leitura analítica.
create or replace function public.agrelli_fingerprint_artifact_360_v1(p_org uuid,p_connection uuid,p_artifact uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
 select jsonb_build_object('receipt_id',r.id,'artifact_id',a.id,'identifier_key_version',(select identifier_key_version from integration.provider_connections where organization_id=p_org and id=p_connection),'delivery_reference',r.delivery_reference,
 'artifact',jsonb_build_object('ciphertext',replace(encode(a.ciphertext,'base64'),E'\n',''),'iv',replace(encode(a.iv,'base64'),E'\n',''),'auth_tag',replace(encode(a.auth_tag,'base64'),E'\n',''),'key_version',a.key_version,'body_sha256',a.body_sha256,'byte_length',a.byte_length,'body_fidelity',a.body_fidelity,'api_format',a.api_format))
 into result from agrelli_source.ingestion_receipts r join agrelli_source.payload_artifacts a on a.organization_id=r.organization_id and a.id=r.payload_artifact_id
 where r.organization_id=p_org and r.connection_id=p_connection and a.id=p_artifact order by r.attempt,r.received_at limit 1;
 if result is null then raise exception 'fingerprint_artifact_forbidden' using errcode='42501'; end if;
 return result;
end $$;

create or replace function public.agrelli_fingerprint_replay_360_v1(p_org uuid,p_connection uuid,p_artifact uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare preserved jsonb; result jsonb;
begin
 preserved:=public.agrelli_fingerprint_artifact_360_v1(p_org,p_connection,p_artifact);
 result:=public.agrelli_fingerprint_capture_360_v1(p_org,p_connection,preserved);
 return result||jsonb_build_object('delivery_reference',preserved->>'delivery_reference','identifier_key_version',preserved->>'identifier_key_version');
end $$;

-- Relações de leitura privadas: um contexto por evento/chegada, sem fanout.
create or replace view agrelli_analytics.observations_360 as
select organization_id,snapshot_id,'event'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.event_observations
union all
select organization_id,snapshot_id,'identity'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.identity_observations
union all
select organization_id,snapshot_id,'device'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.device_observations
union all
select organization_id,snapshot_id,'network'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.network_observations
union all
select organization_id,snapshot_id,'geo'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.geo_observations
union all
select organization_id,snapshot_id,'signal'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.signal_observations
union all
select organization_id,snapshot_id,'velocity'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.velocity_observations
union all
select organization_id,snapshot_id,'provider_seen'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.provider_seen_observations
union all
select organization_id,snapshot_id,'context_claim'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.context_claim_observations
union all
select organization_id,snapshot_id,'identifier_claim'::text dimension,field,source_path,schema_path,availability,value,reference,unit,scope,window_seconds,trust,applicability,ordinal from agrelli_identity.identifier_claim_observations;
create or replace view agrelli_analytics.events_360 as
 select e.organization_id,e.id,e.id event_id,s.id snapshot_id,e.visitor_reference,e.occurred_at,s.received_at,e.connection_id,null::text page_path,r.observed_paths_count,r.mapped_paths_count,r.restricted_paths_count,r.pending_paths_count
 from agrelli_identity.fingerprint_events e
 join lateral(select * from agrelli_identity.fingerprint_context_snapshots s where s.organization_id=e.organization_id and s.event_id=e.id and s.contract_version='fingerprint.context.360.v1' order by revision desc limit 1) s on true
 join agrelli_source.extraction_runs r on r.organization_id=s.organization_id and r.id=s.extraction_run_id
 where e.connection_id is not null;
create or replace view agrelli_analytics.arrivals_360 as
 select a.organization_id,a.id,s.event_id,c.snapshot_id,v.visitor_id_hmac visitor_reference,a.occurred_at,a.received_at,a.connection_id,c.page_path,r.observed_paths_count,r.mapped_paths_count,r.restricted_paths_count,r.pending_paths_count
 from agrelli_journey.arrivals a
 join lateral(select * from agrelli_journey.arrival_context_revisions c where c.organization_id=a.organization_id and c.arrival_id=a.id order by recorded_at desc,id desc limit 1) c on true
 join agrelli_identity.fingerprint_context_snapshots s on s.organization_id=c.organization_id and s.id=c.snapshot_id
 join agrelli_source.extraction_runs r on r.organization_id=s.organization_id and r.id=s.extraction_run_id
 left join agrelli_identity.visitor_identities v on v.organization_id=a.organization_id and v.id=a.visitor_identity_id;
create materialized view if not exists agrelli_analytics.fingerprint_event_360_mv as select organization_id,(received_at at time zone 'UTC')::date as day,count(*) event_rows,count(distinct visitor_reference) technical_identifiers,count(*) filter(where visitor_reference is null) without_identity,count(*) filter(where occurred_at is null) unknown_time,sum(pending_paths_count) pending_paths,max(received_at) source_watermark from agrelli_analytics.events_360 group by organization_id,(received_at at time zone 'UTC')::date with no data;
create materialized view if not exists agrelli_analytics.arrival_360_mv as select organization_id,(received_at at time zone 'UTC')::date as day,count(*) arrival_rows,count(distinct visitor_reference) technical_identifiers,count(*) filter(where visitor_reference is null) without_identity,count(*) filter(where occurred_at is null) unknown_time from agrelli_analytics.arrivals_360 group by organization_id,(received_at at time zone 'UTC')::date with no data;
create unique index if not exists event360_mv_grain on agrelli_analytics.fingerprint_event_360_mv(organization_id,day);
create unique index if not exists arrival360_mv_grain on agrelli_analytics.arrival_360_mv(organization_id,day);
create table if not exists agrelli_analytics.projection_runs (
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 published_at timestamptz not null default clock_timestamp(),source_watermark timestamptz,event_rows bigint not null,arrival_rows bigint not null,
 unique(organization_id,id)
);
alter table agrelli_analytics.projection_runs owner to agrelli_fingerprint_owner;
alter table agrelli_analytics.projection_runs enable row level security;
alter table agrelli_analytics.projection_runs force row level security;
drop policy if exists fp360_owner_all on agrelli_analytics.projection_runs;
create policy fp360_owner_all on agrelli_analytics.projection_runs for all to agrelli_fingerprint_owner using(true) with check(true);
alter view agrelli_analytics.observations_360 owner to agrelli_fingerprint_owner;
alter view agrelli_analytics.events_360 owner to agrelli_fingerprint_owner;
alter view agrelli_analytics.arrivals_360 owner to agrelli_fingerprint_owner;
alter materialized view agrelli_analytics.fingerprint_event_360_mv owner to agrelli_fingerprint_owner;
alter materialized view agrelli_analytics.arrival_360_mv owner to agrelli_fingerprint_owner;
revoke all on all tables in schema agrelli_analytics from public,anon,authenticated,service_role,agrelli_worker;
create or replace function public.agrelli_fingerprint_refresh_360_v1()
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare stamp timestamptz:=clock_timestamp();
begin
 -- As duas MVs e o watermark precisam observar o mesmo snapshot de origem.
 -- READ COMMITTED permite snapshots diferentes entre comandos da função.
 if current_setting('transaction_isolation') not in('repeatable read','serializable') then
  raise exception 'fingerprint_refresh_requires_snapshot_isolation' using errcode='25001';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('fingerprint360:refresh',0));
 refresh materialized view agrelli_analytics.fingerprint_event_360_mv;
 refresh materialized view agrelli_analytics.arrival_360_mv;
 insert into agrelli_analytics.projection_runs(organization_id,published_at,source_watermark,event_rows,arrival_rows)
 select c.organization_id,stamp,(select max(received_at) from agrelli_source.ingestion_receipts r where r.organization_id=c.organization_id),
 (select coalesce(sum(event_rows),0) from agrelli_analytics.fingerprint_event_360_mv e where e.organization_id=c.organization_id),
 (select coalesce(sum(arrival_rows),0) from agrelli_analytics.arrival_360_mv a where a.organization_id=c.organization_id)
 from integration.provider_connections c group by c.organization_id;
 return jsonb_build_object('published_at',stamp);
end $$;

create or replace function public.agrelli_fingerprint_daily_360_v1(p_org uuid,p_from date,p_to date)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
 if p_org is null or p_from is null or p_to is null or p_to<=p_from or p_to-p_from>32 then raise exception 'fingerprint_query_invalid' using errcode='22023'; end if;
 if current_setting('role',true) is distinct from 'service_role' and not exists(select 1 from public.fn_user_org_ids() org_id where org_id=p_org) then raise exception 'fingerprint_query_forbidden' using errcode='42501'; end if;
 if not exists(select 1 from agrelli_analytics.projection_runs where organization_id=p_org) then return jsonb_build_object('state','not_refreshed','timezone','UTC','time_basis','received','items','[]'::jsonb); end if;
 select jsonb_build_object('state','published','timezone','UTC','time_basis','received','filter_scope','all_events_no_segment_filters',
 'generation',(select jsonb_build_object('id',id,'published_at',published_at,'source_watermark',source_watermark) from agrelli_analytics.projection_runs where organization_id=p_org order by published_at desc,id desc limit 1),
 'events',coalesce((select jsonb_agg(to_jsonb(x)-'organization_id' order by day) from agrelli_analytics.fingerprint_event_360_mv x where organization_id=p_org and day>=p_from and day<p_to),'[]'::jsonb),
 'arrivals',coalesce((select jsonb_agg(to_jsonb(x)-'organization_id' order by day) from agrelli_analytics.arrival_360_mv x where organization_id=p_org and day>=p_from and day<p_to),'[]'::jsonb)) into result; return result;
end $$;

create or replace function public.agrelli_fingerprint_explorer_360_v1(p_org uuid,p_query jsonb)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare answer jsonb; grain text:=p_query->>'grain'; basis text:=coalesce(p_query->>'time_basis','occurred');
 from_at timestamptz:=(p_query->>'from')::timestamptz; to_at timestamptz:=(p_query->>'to')::timestamptz;
 lim integer:=coalesce((p_query->>'limit')::integer,25); off integer:=coalesce((p_query->>'offset')::integer,0);
 filters jsonb:=coalesce(p_query->'filters','[]'); f jsonb; kind text; relation text;
begin
 if p_org is null or jsonb_typeof(p_query) is distinct from 'object' or coalesce(grain,'') not in('fingerprint_event','arrival') or basis not in('occurred','received') or from_at is null or to_at is null or to_at<=from_at or to_at-from_at>interval '31 days' or lim not between 1 and 100 or off not between 0 and 10000 or jsonb_typeof(filters) is distinct from 'array' or jsonb_array_length(filters)>25 then
 raise exception 'fingerprint_query_invalid' using errcode='22023'; end if;
 if current_setting('role',true) is distinct from 'service_role' and not exists(select 1 from public.fn_user_org_ids() org_id where org_id=p_org) then raise exception 'fingerprint_query_forbidden' using errcode='42501'; end if;
 for f in select * from jsonb_array_elements(filters) loop
 select value_kind into kind from agrelli_source.field_catalog where catalog_version='360.v1' and dimension=f->>'dimension' and field=f->>'field' and filterable;
 if (f->>'operator'='state' and coalesce(f->>'value','') not in('absent','null','available','empty_object','empty_array','provider_error','invalid')) or kind is null or coalesce(f->>'operator','') not in('eq','gte','lte','exists','state') or (f->>'operator' in('gte','lte') and (kind<>'number' or jsonb_typeof(f->'value') is distinct from 'number')) then raise exception 'fingerprint_filter_invalid' using errcode='22023'; end if;
 end loop;
 relation:=case grain when 'arrival' then 'arrivals_360' else 'events_360' end;
 execute format($query$
 with facts as materialized (
 select b.* from agrelli_analytics.%I b
 where organization_id=$1 and (case $2 when 'received' then received_at else occurred_at end)>=$3 and (case $2 when 'received' then received_at else occurred_at end)<$4
 and not exists(select 1 from jsonb_array_elements($5) f where not exists(
 select 1 from agrelli_analytics.observations_360 o where o.organization_id=$1 and o.snapshot_id=b.snapshot_id and o.dimension=f->>'dimension' and o.field=f->>'field'
 and case f->>'operator' when 'exists' then o.availability='available'
 when 'state' then o.availability=f->>'value'
 when 'eq' then o.availability='available' and (o.value=f->'value' or (o.reference is not null and o.reference=f->>'value'))
 when 'gte' then case when o.availability='available' and jsonb_typeof(o.value)='number' then (o.value::text)::numeric >= (f->>'value')::numeric else false end
 when 'lte' then case when o.availability='available' and jsonb_typeof(o.value)='number' then (o.value::text)::numeric <= (f->>'value')::numeric else false end end
 ))
 ), limited as(select * from facts order by coalesce(occurred_at,received_at) desc,id desc limit $6 offset $7),
 decorated as(select b.*,jsonb_build_object('observed_paths',observed_paths_count,'mapped_paths',mapped_paths_count,'restricted_paths',restricted_paths_count,'pending_paths',pending_paths_count) coverage,
 (select jsonb_object_agg(dimension,observations) from (select dimension,jsonb_agg(jsonb_strip_nulls(jsonb_build_object('field',field,'source_path',source_path,'schema_path',schema_path,'availability',availability,'value',value,'reference',reference,'unit',unit,'scope',scope,'window_seconds',window_seconds,'trust',trust,'applicability',applicability)) order by ordinal) observations
 from agrelli_analytics.observations_360 o where o.organization_id=$1 and o.snapshot_id=b.snapshot_id group by dimension) g) dimensions from limited b)
 select jsonb_build_object('contract_version','fingerprint.explorer.360.v1','grain',$8,'as_of',statement_timestamp(),
 'window',jsonb_build_object('from',$3,'to',$4,'time_basis',$2,'end_exclusive',true),
 'metrics',jsonb_build_object('total',(select count(*) from facts),'technical_identifiers',(select count(distinct visitor_reference) from facts),'without_identity',(select count(*) from facts where visitor_reference is null),'unknown_time',(select count(*) from facts where occurred_at is null)),
 'coverage',(select jsonb_build_object('observed_paths',coalesce(sum(observed_paths_count),0),'mapped_paths',coalesce(sum(mapped_paths_count),0),'restricted_paths',coalesce(sum(restricted_paths_count),0),'pending_paths',coalesce(sum(pending_paths_count),0)) from facts),
 'items',coalesce((select jsonb_agg(jsonb_build_object('id',id,'event_id',event_id,'snapshot_id',snapshot_id,'visitor_reference',visitor_reference,'occurred_at',occurred_at,'received_at',received_at,'connection_id',connection_id,'page_path',page_path,'dimensions',coalesce(dimensions,'{}'::jsonb),'coverage',coverage) order by coalesce(occurred_at,received_at) desc,id desc) from decorated),'[]'::jsonb),
 'items_truncated',(select count(*)>$6+$7 from facts),'next_offset',case when (select count(*)>$6+$7 from facts) then $6+$7 else null end,
 'daily_summary',public.agrelli_fingerprint_daily_360_v1($1,($3 at time zone 'UTC')::date,(($4-interval '1 microsecond') at time zone 'UTC')::date+1),
 'identity_resolution_mode','current_knowledge','projection_mode','live','snapshot_selection_rule','latest_accepted_revision_v1',
 'projection_generation',(select jsonb_build_object('id',id,'published_at',published_at,'source_watermark',source_watermark) from agrelli_analytics.projection_runs where organization_id=$1 order by published_at desc,id desc limit 1),
 'limitations',jsonb_build_array('technical_identity_not_person','provider_event_not_visit','geolocation_approximate','ingress_authentication_not_verified','identity_current_knowledge'))
 $query$,relation) into answer using p_org,basis,from_at,to_at,filters,lim,off,grain;
 return answer;
end $$;

-- A fronteira antiga permanece sobre seu próprio DTO, sem selecionar snapshots360.
create or replace function public.agrelli_fingerprint_report_v1(p_org uuid,p_from timestamptz,p_to timestamptz,p_limit integer default 25)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,agrelli_identity as $$
declare answer jsonb;
begin
 if p_org is null or p_from is null or p_to is null or p_to<=p_from or p_to-p_from>interval '31 days' or p_limit is null or p_limit not between 1 and 100 then
 raise exception 'fingerprint_query_invalid' using errcode='22023'; end if;
 if current_setting('role',true) is distinct from 'service_role' and not exists(select 1 from public.fn_user_org_ids() as org_id where org_id=p_org) then
 raise exception 'fingerprint_query_forbidden' using errcode='42501'; end if;
 with facts as materialized (
  select e.id,e.visitor_reference,e.occurred_at,s.id as snapshot_id,s.received_at,s.context
  from agrelli_identity.fingerprint_events e
  join lateral (select id,received_at,context from agrelli_identity.fingerprint_context_snapshots where organization_id=p_org and event_id=e.id and contract_version='fingerprint.context.v1' order by revision desc limit 1) s on true
  where e.organization_id=p_org and e.occurred_at>=p_from and e.occurred_at<p_to
 ), limited as (
  select * from facts order by occurred_at desc,id desc limit p_limit
 ), signal_counts as (
  select signal->>'code' as code,signal->>'state' as state,signal->'value' as value,count(*) as total
  from facts cross join lateral jsonb_array_elements(context->'signals') signal group by 1,2,3
 )
 select jsonb_build_object(
  'contract_version','fingerprint.report.v1','unit','fingerprint_event','as_of',statement_timestamp(),
  'window',jsonb_build_object('from',p_from,'to',p_to,'end_exclusive',true),
  'metrics',jsonb_build_object('events',(select count(*) from facts),'technical_identifiers',(select count(distinct visitor_reference) from facts)),
  'signals',coalesce((select jsonb_agg(jsonb_build_object('code',code,'state',state,'value',value,'count',total) order by code,state,value::text) from signal_counts),'[]'::jsonb),
  'items',coalesce((select jsonb_agg(jsonb_build_object('event_id',id,'snapshot_id',snapshot_id,'occurred_at',occurred_at,'received_at',received_at,
    'page',context->'page','device',context->'device','location',context->'location','network',context->'network',
    'signals',context->'signals','velocity',context->'velocity','identity',context->'identity','attribution',context->'attribution') order by occurred_at desc,id desc) from limited),'[]'::jsonb),
  'items_truncated',(select count(*)>p_limit from facts),'metrics_complete',true,
  'ordering','latest_received_snapshot',
  'limitations',jsonb_build_array('technical_identity_not_person','provider_event_not_visit','geolocation_approximate')
 ) into answer;
 return answer;
end $$;
revoke all on function public.agrelli_fingerprint_report_v1(uuid,timestamptz,timestamptz,integer) from public,anon,authenticated,service_role;
grant execute on function public.agrelli_fingerprint_report_v1(uuid,timestamptz,timestamptz,integer) to authenticated,service_role;
alter function public.agrelli_provider_connection_360_v1(uuid,text,text,text,text) owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_provider_connection_360_v1(uuid,text,text,text,text) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_provider_connection_360_v1(uuid,text,text,text,text) to agrelli_worker;
alter function public.agrelli_fingerprint_capture_360_v1(uuid,uuid,jsonb) owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_fingerprint_capture_360_v1(uuid,uuid,jsonb) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_fingerprint_capture_360_v1(uuid,uuid,jsonb) to agrelli_worker;
alter function public.agrelli_fingerprint_ingest_360_v1(uuid,uuid,jsonb) owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_fingerprint_ingest_360_v1(uuid,uuid,jsonb) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_fingerprint_ingest_360_v1(uuid,uuid,jsonb) to agrelli_worker;
alter function public.agrelli_fingerprint_reject_360_v1(uuid,uuid,uuid,text) owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_fingerprint_reject_360_v1(uuid,uuid,uuid,text) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_fingerprint_reject_360_v1(uuid,uuid,uuid,text) to agrelli_worker;
alter function public.agrelli_fingerprint_artifact_360_v1(uuid,uuid,uuid) owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_fingerprint_artifact_360_v1(uuid,uuid,uuid) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_fingerprint_artifact_360_v1(uuid,uuid,uuid) to agrelli_worker;
alter function public.agrelli_fingerprint_replay_360_v1(uuid,uuid,uuid) owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_fingerprint_replay_360_v1(uuid,uuid,uuid) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_fingerprint_replay_360_v1(uuid,uuid,uuid) to agrelli_worker;
alter function public.agrelli_fingerprint_refresh_360_v1() owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_fingerprint_refresh_360_v1() from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_fingerprint_refresh_360_v1() to agrelli_worker;
alter function public.agrelli_fingerprint_explorer_360_v1(uuid,jsonb) owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_fingerprint_explorer_360_v1(uuid,jsonb) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_fingerprint_explorer_360_v1(uuid,jsonb) to authenticated,service_role;
grant references on public.organizations to agrelli_fingerprint_owner;
grant update on agrelli_source.ingestion_receipts to agrelli_fingerprint_owner;

alter function public.agrelli_fingerprint_daily_360_v1(uuid,date,date) owner to agrelli_fingerprint_owner;
revoke all on function public.agrelli_fingerprint_daily_360_v1(uuid,date,date) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function public.agrelli_fingerprint_daily_360_v1(uuid,date,date) to authenticated,service_role;

grant update(visitor_reference,visitor_identity_id,occurred_at) on agrelli_identity.fingerprint_events to agrelli_fingerprint_owner;
