-- Fase 1: lineage de origem, identidade FP, fatos de jornada e projeção Contact-pessoa v2.
-- A fronteira v2 é aditiva e usa evento/lease próprios; M4/M5 v1 seguem ativos e inalterados.

create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from pg_roles where rolname='agrelli_source_owner') then create role agrelli_source_owner nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname='agrelli_identity_owner') then create role agrelli_identity_owner nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname='agrelli_journey_owner') then create role agrelli_journey_owner nologin noinherit; end if;
  alter role agrelli_source_owner nologin noinherit nobypassrls;
  alter role agrelli_identity_owner nologin noinherit nobypassrls;
  alter role agrelli_journey_owner nologin noinherit nobypassrls;
end $$;

create schema if not exists agrelli_source authorization agrelli_source_owner;
create schema if not exists agrelli_identity authorization agrelli_identity_owner;
create schema if not exists agrelli_journey authorization agrelli_journey_owner;
alter schema agrelli_source owner to agrelli_source_owner;
alter schema agrelli_identity owner to agrelli_identity_owner;
alter schema agrelli_journey owner to agrelli_journey_owner;
revoke all on schema agrelli_source, agrelli_identity, agrelli_journey from public,anon,authenticated,service_role,agrelli_operator;
grant usage on schema agrelli_source,agrelli_identity to agrelli_worker;

grant usage on schema agrelli_source to agrelli_identity_owner,agrelli_journey_owner,agrelli_application_owner,agrelli_integration_owner;
grant usage on schema agrelli_identity to agrelli_journey_owner,agrelli_application_owner,agrelli_integration_owner;
grant usage on schema extensions to agrelli_source_owner,agrelli_identity_owner,agrelli_journey_owner;

create table if not exists agrelli_source.source_records(
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
 namespace text not null, object_type text not null, external_id_hmac text not null, source_revision bigint not null check(source_revision>0),
 content_sha256 text not null, occurred_at timestamptz, received_at timestamptz not null, imported_at timestamptz,
 clock_quality text not null check(clock_quality in('provider_first_seen','provider_event','source_fallback','indeterminate')),
 payload_class text not null check(payload_class in('aggregate','minimized','restricted')), import_mode boolean not null default false,
 created_at timestamptz not null default now(), unique(organization_id,id), unique(organization_id,namespace,object_type,external_id_hmac,source_revision),
 check((clock_quality='indeterminate')=(occurred_at is null)), check((not import_mode) or imported_at is not null)
);

create table if not exists agrelli_identity.visitor_identities(
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
 provider_environment text not null, visitor_id_hmac text not null, first_seen_at timestamptz,last_seen_at timestamptz,
 first_seen_quality text not null check(first_seen_quality in('provider_first_seen','provider_event','source_fallback','indeterminate')),
 version bigint not null default 1 check(version>0),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(organization_id,id),unique(organization_id,provider_environment,visitor_id_hmac),check(first_seen_at is null or last_seen_at is null or first_seen_at<=last_seen_at)
);

create table if not exists agrelli_identity.fingerprint_observations(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 visitor_identity_id uuid,
 source_record_id uuid not null,provider_environment text not null,
 request_id_hmac text,cached_request_id_hmac text,occurrence_id_hmac text,observed_at timestamptz,
 observation_kind text not null check(observation_kind in('provider_event','cache_observation','historical_revision')),
 validation_state text not null check(validation_state in('verified','history_only','request_not_found','legacy_unverified','pending')),
 visitor_found boolean,replayed boolean,confidence numeric(5,4) check(confidence between 0 and 1),created_at timestamptz not null default now(),
 unique(organization_id,id),
 unique nulls not distinct(organization_id,provider_environment,request_id_hmac,source_record_id),
 foreign key(organization_id,visitor_identity_id) references agrelli_identity.visitor_identities(organization_id,id) on delete restrict,
 foreign key(organization_id,source_record_id) references agrelli_source.source_records(organization_id,id) on delete restrict,
 check(observation_kind<>'provider_event' or request_id_hmac is not null),
 check(observation_kind<>'cache_observation' or (request_id_hmac is null and cached_request_id_hmac is not null))
);

create table if not exists agrelli_identity.provider_identifier_claims(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 fingerprint_observation_id uuid not null,
 identifier_kind text not null check(identifier_kind in('linked_id','occurrence_id')),identifier_hmac text not null,observed_at timestamptz,
 source text not null,validation_state text not null check(validation_state in('verified','history_only','legacy_unverified','pending','rejected')),
 created_at timestamptz not null default now(),
 foreign key(organization_id,fingerprint_observation_id) references agrelli_identity.fingerprint_observations(organization_id,id) on delete restrict,
 unique(fingerprint_observation_id,identifier_kind,identifier_hmac)
);

create table if not exists agrelli_journey.events(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 source_record_id uuid not null,
 visitor_identity_id uuid,source_namespace text not null,
 occurrence_id_hmac text not null,event_type text not null check(event_type in('page_requested','page_visible','fingerprint_identified','fingerprint_cache_observed','vsl_started','vsl_progressed','vsl_hook_reached','cta_clicked','form_opened','form_intent')),
 event_revision bigint not null default 1 check(event_revision>0),occurred_at timestamptz not null,received_at timestamptz not null,page_path text,
 trust text not null check(trust in('server','provider_verified','browser_observation','historical')),
 consent_state text not null check(consent_state in('granted','denied','unknown','not_required')),attributes jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),unique(organization_id,id),
 foreign key(organization_id,source_record_id) references agrelli_source.source_records(organization_id,id) on delete restrict,
 foreign key(organization_id,visitor_identity_id) references agrelli_identity.visitor_identities(organization_id,id) on delete restrict,
 unique(organization_id,source_namespace,occurrence_id_hmac,event_type,event_revision),check(jsonb_typeof(attributes)='object')
);

create table if not exists agrelli_journey.enrichment_revisions(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 journey_event_id uuid not null,source_record_id uuid not null,
 revision bigint not null check(revision>0),attributes_patch jsonb not null,observed_at timestamptz,created_at timestamptz not null default now(),
 foreign key(organization_id,journey_event_id) references agrelli_journey.events(organization_id,id) on delete restrict,
 foreign key(organization_id,source_record_id) references agrelli_source.source_records(organization_id,id) on delete restrict,
 unique(journey_event_id,revision),check(jsonb_typeof(attributes_patch)='object')
);

alter table application.applications add column if not exists source_record_id uuid;
create unique index if not exists applications_org_id_unique_idx on application.applications(organization_id,id);
alter table application.applications drop constraint if exists applications_source_record_id_fkey;
alter table application.applications drop constraint if exists applications_org_source_record_fkey;
alter table application.applications add constraint applications_org_source_record_fkey foreign key(organization_id,source_record_id) references agrelli_source.source_records(organization_id,id) on delete restrict;
comment on column application.applications.source_record_id is 'Seam P1 opcional para lineage; projection v2 ainda não implementada.';
grant usage on schema application to agrelli_integration_owner;
grant select on application.applications to agrelli_integration_owner,agrelli_application_owner,agrelli_worker;
grant select on application.form_bindings to agrelli_integration_owner,agrelli_application_owner,agrelli_worker;

alter table agrelli_source.source_records owner to agrelli_source_owner;
alter table agrelli_identity.visitor_identities owner to agrelli_identity_owner;
alter table agrelli_identity.fingerprint_observations owner to agrelli_identity_owner;
alter table agrelli_identity.provider_identifier_claims owner to agrelli_identity_owner;
alter table agrelli_journey.events owner to agrelli_journey_owner;
alter table agrelli_journey.enrichment_revisions owner to agrelli_journey_owner;
revoke all on all tables in schema agrelli_source,agrelli_identity,agrelli_journey from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
revoke all on all sequences in schema agrelli_source,agrelli_identity,agrelli_journey from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant select on agrelli_source.source_records to agrelli_identity_owner,agrelli_journey_owner,agrelli_application_owner,agrelli_integration_owner;
grant select on agrelli_identity.visitor_identities to agrelli_journey_owner;

create index if not exists source_records_org_received_idx on agrelli_source.source_records(organization_id,received_at desc);
create index if not exists visitor_identities_org_seen_idx on agrelli_identity.visitor_identities(organization_id,last_seen_at desc);
create index if not exists fingerprint_observations_visitor_idx on agrelli_identity.fingerprint_observations(visitor_identity_id,observed_at desc);
create index if not exists provider_identifier_claims_lookup_idx on agrelli_identity.provider_identifier_claims(organization_id,identifier_kind,identifier_hmac);
create index if not exists journey_events_org_occurred_idx on agrelli_journey.events(organization_id,occurred_at,id);
create index if not exists journey_events_visitor_idx on agrelli_journey.events(visitor_identity_id,occurred_at,id) where visitor_identity_id is not null;

alter table agrelli_source.source_records enable row level security;
alter table agrelli_identity.visitor_identities enable row level security;
alter table agrelli_identity.fingerprint_observations enable row level security;
alter table agrelli_identity.provider_identifier_claims enable row level security;
alter table agrelli_journey.events enable row level security;
alter table agrelli_journey.enrichment_revisions enable row level security;
alter table agrelli_source.source_records force row level security;
alter table agrelli_identity.visitor_identities force row level security;
alter table agrelli_identity.fingerprint_observations force row level security;
alter table agrelli_identity.provider_identifier_claims force row level security;
alter table agrelli_journey.events force row level security;
alter table agrelli_journey.enrichment_revisions force row level security;
do $$ declare t text; begin
 foreach t in array array['agrelli_source.source_records','agrelli_identity.visitor_identities','agrelli_identity.fingerprint_observations','agrelli_identity.provider_identifier_claims','agrelli_journey.events','agrelli_journey.enrichment_revisions'] loop
  execute format('drop policy if exists tenant_member_select on %s',t);
  execute format('create policy tenant_member_select on %s for select using (organization_id in (select public.fn_user_org_ids()))',t);
 end loop;
end $$;

drop policy if exists identity_owner_write on agrelli_identity.visitor_identities;
create policy identity_owner_write on agrelli_identity.visitor_identities for all to agrelli_identity_owner using (true) with check (true);
drop policy if exists source_integration_read on agrelli_source.source_records;
create policy source_integration_read on agrelli_source.source_records for select to agrelli_integration_owner using (true);

create or replace function agrelli_identity.upsert_visitor_v1(p_organization_id uuid,p_provider_environment text,p_visitor_id_hmac text,p_seen_at timestamptz,p_clock_quality text)
returns uuid language plpgsql security definer set search_path=pg_catalog,agrelli_identity as $$
declare v agrelli_identity.visitor_identities%rowtype;
begin
 if p_organization_id is null or nullif(btrim(p_provider_environment),'') is null or nullif(btrim(p_visitor_id_hmac),'') is null
 or p_clock_quality not in('provider_first_seen','provider_event','source_fallback','indeterminate')
 or (p_clock_quality='indeterminate')<>(p_seen_at is null) then raise exception 'invalid_visitor_observation' using errcode='22023'; end if;
 insert into agrelli_identity.visitor_identities(organization_id,provider_environment,visitor_id_hmac,first_seen_at,last_seen_at,first_seen_quality)
 values(p_organization_id,p_provider_environment,p_visitor_id_hmac,p_seen_at,p_seen_at,p_clock_quality)
 on conflict(organization_id,provider_environment,visitor_id_hmac) do update set
  first_seen_quality=case when excluded.first_seen_at is not null and (visitor_identities.first_seen_at is null or excluded.first_seen_at<visitor_identities.first_seen_at) then excluded.first_seen_quality else visitor_identities.first_seen_quality end,
  first_seen_at=case when excluded.first_seen_at is null then visitor_identities.first_seen_at when visitor_identities.first_seen_at is null then excluded.first_seen_at else least(visitor_identities.first_seen_at,excluded.first_seen_at) end,
  last_seen_at=case when excluded.last_seen_at is null then visitor_identities.last_seen_at when visitor_identities.last_seen_at is null then excluded.last_seen_at else greatest(visitor_identities.last_seen_at,excluded.last_seen_at) end,
  version=visitor_identities.version + case when
    visitor_identities.first_seen_at is distinct from (case when excluded.first_seen_at is null then visitor_identities.first_seen_at when visitor_identities.first_seen_at is null then excluded.first_seen_at else least(visitor_identities.first_seen_at,excluded.first_seen_at) end)
    or visitor_identities.last_seen_at is distinct from (case when excluded.last_seen_at is null then visitor_identities.last_seen_at when visitor_identities.last_seen_at is null then excluded.last_seen_at else greatest(visitor_identities.last_seen_at,excluded.last_seen_at) end)
    or visitor_identities.first_seen_quality is distinct from (case when excluded.first_seen_at is not null and (visitor_identities.first_seen_at is null or excluded.first_seen_at<visitor_identities.first_seen_at) then excluded.first_seen_quality else visitor_identities.first_seen_quality end)
    then 1 else 0 end,
   updated_at=case when excluded.first_seen_at is distinct from visitor_identities.first_seen_at or excluded.last_seen_at is distinct from visitor_identities.last_seen_at then now() else visitor_identities.updated_at end
 returning * into v; return v.id;
end $$;
alter function agrelli_identity.upsert_visitor_v1(uuid,text,text,timestamptz,text) owner to agrelli_identity_owner;
revoke all on function agrelli_identity.upsert_visitor_v1(uuid,text,text,timestamptz,text) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function agrelli_identity.upsert_visitor_v1(uuid,text,text,timestamptz,text) to agrelli_worker;

create or replace function integration.reject_import_outbox_v1() returns trigger language plpgsql security definer set search_path=pg_catalog,integration,agrelli_source,application as $$
declare v_source uuid;
begin
 begin v_source:=nullif(new.payload->>'source_record_id','')::uuid; exception when invalid_text_representation then raise exception 'invalid_source_record_id' using errcode='22023'; end;
 if v_source is null and new.event_type like 'application.%' then select source_record_id into v_source from application.applications where id=new.aggregate_id; end if;
 if v_source is not null and exists(select 1 from agrelli_source.source_records where id=v_source and organization_id=new.organization_id and import_mode) then
  raise exception 'import_mode_forbids_outbox' using errcode='23514';
 end if; return new;
end $$;
alter function integration.reject_import_outbox_v1() owner to agrelli_integration_owner;
revoke all on function integration.reject_import_outbox_v1() from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
drop trigger if exists trg_reject_import_outbox_v1 on integration.outbox;
create trigger trg_reject_import_outbox_v1 before insert or update of organization_id,event_type,aggregate_id,payload on integration.outbox for each row execute function integration.reject_import_outbox_v1();

-- Projection v2 é uma fronteira nova: Contact representa pessoa e Application vive na relação temporal.
create unique index if not exists contacts_org_id_unique_idx on public.contacts(organization_id,id);
create unique index if not exists applications_org_id_unique_idx on application.applications(organization_id,id);
create table if not exists agrelli_identity.external_identities(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 revision bigint not null default 1 check(revision>0),state text not null default 'pending' check(state in('pending','resolved')),
 crm_contact_id uuid,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(organization_id,id),check((state='resolved')=(crm_contact_id is not null)),
 foreign key(organization_id,crm_contact_id) references public.contacts(organization_id,id) on delete restrict
);
create table if not exists agrelli_identity.identity_decisions(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 external_identity_id uuid not null,decision_revision bigint not null check(decision_revision>0),status text not null check(status in('pending','approved','rejected')),
 crm_contact_id uuid,decided_at timestamptz,created_at timestamptz not null default now(),
 unique(organization_id,id),unique(external_identity_id,decision_revision),
 foreign key(organization_id,external_identity_id) references agrelli_identity.external_identities(organization_id,id) on delete restrict,
 foreign key(organization_id,crm_contact_id) references public.contacts(organization_id,id) on delete restrict,
 check((status='approved')=(crm_contact_id is not null and decided_at is not null))
);
create table if not exists application.application_contacts(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete restrict,
 application_id uuid not null,
 external_identity_id uuid,crm_contact_id uuid not null,
 valid_from timestamptz not null default now(),valid_to timestamptz,revision bigint not null default 1 check(revision>0),decision_id uuid,
 identity_state text not null check(identity_state in('provisional','resolved')),created_at timestamptz not null default now(),
 unique(organization_id,id),check(valid_to is null or valid_to>valid_from),check((identity_state='resolved')=(external_identity_id is not null and decision_id is not null)),
 foreign key(organization_id,application_id) references application.applications(organization_id,id) on delete restrict,
 foreign key(organization_id,crm_contact_id) references public.contacts(organization_id,id) on delete restrict,
 foreign key(organization_id,external_identity_id) references agrelli_identity.external_identities(organization_id,id) on delete restrict,
 foreign key(organization_id,decision_id) references agrelli_identity.identity_decisions(organization_id,id) on delete restrict
);
alter table agrelli_identity.external_identities owner to agrelli_identity_owner;
alter table agrelli_identity.identity_decisions owner to agrelli_identity_owner;
alter table application.application_contacts owner to agrelli_application_owner;
revoke all on agrelli_identity.external_identities,agrelli_identity.identity_decisions,application.application_contacts from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant select on agrelli_identity.external_identities,agrelli_identity.identity_decisions to agrelli_application_owner;
grant select on application.application_contacts to agrelli_integration_owner;
create unique index if not exists application_contacts_one_current_idx on application.application_contacts(application_id) where valid_to is null;
create index if not exists application_contacts_contact_current_idx on application.application_contacts(organization_id,crm_contact_id,application_id) where valid_to is null;
create index if not exists identity_decisions_current_idx on agrelli_identity.identity_decisions(organization_id,external_identity_id,decision_revision desc) where status='approved';
alter table agrelli_identity.external_identities enable row level security;
alter table agrelli_identity.identity_decisions enable row level security;
alter table application.application_contacts enable row level security;
alter table agrelli_identity.external_identities force row level security;
alter table agrelli_identity.identity_decisions force row level security;
alter table application.application_contacts force row level security;
do $$ declare t text; begin
 foreach t in array array['agrelli_identity.external_identities','agrelli_identity.identity_decisions','application.application_contacts'] loop
  execute format('drop policy if exists tenant_member_select on %s',t);
  execute format('create policy tenant_member_select on %s for select using (organization_id in (select public.fn_user_org_ids()))',t);
 end loop;
end $$;
drop policy if exists identity_projection_read on agrelli_identity.external_identities;
create policy identity_projection_read on agrelli_identity.external_identities for select to postgres using (true);
drop policy if exists identity_decision_projection_read on agrelli_identity.identity_decisions;
create policy identity_decision_projection_read on agrelli_identity.identity_decisions for select to postgres using (true);
comment on column application.applications.source_record_id is 'Lineage P1 opcional; projection v2 usa application.application_contacts sem alterar v1.';
comment on table application.application_contacts is 'Vínculo temporal Application→Contact-pessoa; exatamente um vínculo vigente por Application e N Applications por Contact.';

create or replace function integration.enqueue_projection_v2(p_application_id uuid,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,integration,application as $$
declare a application.applications%rowtype; e integration.outbox%rowtype;v_duplicate boolean:=false;
begin
 if p_application_id is null or p_request_id is null then raise exception 'invalid_input' using errcode='22023'; end if;
 select * into a from application.applications where id=p_application_id for share;
 if not found then raise exception 'application_not_found' using errcode='P0002'; end if;
 insert into integration.outbox(organization_id,event_type,aggregate_id,source_version,payload)
 values(a.organization_id,'application.confirmed_v2',a.id,a.source_version,jsonb_build_object('application_id',a.id,'request_id',p_request_id))
 on conflict(event_type,aggregate_id,source_version) do nothing returning * into e;
 if not found then v_duplicate:=true;select * into e from integration.outbox where event_type='application.confirmed_v2' and aggregate_id=a.id and source_version=a.source_version;end if;
 return jsonb_build_object('event_id',e.id,'application_id',a.id,'source_version',e.source_version,'duplicate',v_duplicate);
end $$;
alter function integration.enqueue_projection_v2(uuid,uuid) owner to agrelli_integration_owner;
revoke all on function integration.enqueue_projection_v2(uuid,uuid) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function integration.enqueue_projection_v2(uuid,uuid) to agrelli_worker;

create or replace function integration.claim_projection_v2(p_event_id uuid,p_lease_seconds integer default 60) returns uuid
language plpgsql security definer set search_path=pg_catalog,integration as $$
declare v_token uuid:=gen_random_uuid();
begin
 if p_event_id is null or p_lease_seconds is null or p_lease_seconds<1 or p_lease_seconds>900 then raise exception 'invalid_input' using errcode='22023'; end if;
 update integration.outbox set status='claimed',lease_token=v_token,lease_expires_at=clock_timestamp()+make_interval(secs=>p_lease_seconds),attempts=attempts+1
 where id=p_event_id and event_type='application.confirmed_v2' and available_at<=clock_timestamp() and (status in('pending','failed') or (status='claimed' and lease_expires_at<clock_timestamp()));
 if not found then raise exception 'claim_invalid' using errcode='42501'; end if; return v_token;
end $$;
alter function integration.claim_projection_v2(uuid,integer) owner to agrelli_integration_owner;
revoke all on function integration.claim_projection_v2(uuid,integer) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function integration.claim_projection_v2(uuid,integer) to agrelli_worker;

create or replace function public.agrelli_upsert_person_contact_projection_v2(p_organization_id uuid,p_application_id uuid,p_identity_decision_id uuid,p_projection jsonb,p_source_version bigint) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,application,agrelli_identity as $$
declare a application.applications%rowtype; b application.form_bindings%rowtype; l application.application_contacts%rowtype; d agrelli_identity.identity_decisions%rowtype;
 v_contact uuid;v_lead uuid;v_name text;v_email text;v_phone text;v_identity uuid;v_state text:='provisional';
begin
 if p_organization_id is null or p_application_id is null or p_source_version<1 or jsonb_typeof(p_projection)<>'object' then raise exception 'projection_invalid' using errcode='22023'; end if;
 select * into a from application.applications where id=p_application_id and organization_id=p_organization_id for update;
 if not found then raise exception 'cross_tenant_target' using errcode='42501'; end if;
 if a.source_version<>p_source_version then raise exception 'stale_version' using errcode='22000'; end if;
 select * into b from application.form_bindings where id=a.binding_id and organization_id=a.organization_id and enabled;
 if not found or not public.agrelli_validate_projection_target_v1(a.organization_id,b.pipeline_id,b.stage_id) then raise exception 'invalid_binding' using errcode='22023'; end if;
 v_name:=nullif(btrim(p_projection->>'name'),'');v_email:=nullif(btrim(p_projection->>'email'),'');v_phone:=nullif(btrim(p_projection->>'phone_number'),'');
 if v_name is null then raise exception 'projection_invalid' using errcode='22023'; end if;
 if p_identity_decision_id is not null then
  select * into d from agrelli_identity.identity_decisions where id=p_identity_decision_id and organization_id=a.organization_id and status='approved' for share;
  if not found then raise exception 'identity_revision_changed' using errcode='22000'; end if;
  if not exists(select 1 from agrelli_identity.external_identities x where x.id=d.external_identity_id and x.organization_id=a.organization_id and x.state='resolved' and x.crm_contact_id=d.crm_contact_id) then raise exception 'identity_revision_changed' using errcode='22000'; end if;
  if not exists(select 1 from public.contacts c where c.id=d.crm_contact_id and c.organization_id=a.organization_id and not c.is_anonymized and c.is_merged_into is null) then raise exception 'cross_tenant_target' using errcode='42501'; end if;
 end if;
 select * into l from application.application_contacts where application_id=a.id and valid_to is null for update;
 if found and p_identity_decision_id is not null and (l.identity_state='provisional' or l.decision_id is distinct from p_identity_decision_id) then
  update application.application_contacts set valid_to=clock_timestamp() where id=l.id;
  v_contact:=d.crm_contact_id;v_identity:=d.external_identity_id;v_state:='resolved';
  insert into application.application_contacts(organization_id,application_id,external_identity_id,crm_contact_id,decision_id,identity_state,revision)
  values(a.organization_id,a.id,v_identity,v_contact,p_identity_decision_id,v_state,p_source_version) returning * into l;
 elsif found then
  v_contact:=l.crm_contact_id;v_identity:=l.external_identity_id;v_state:=l.identity_state;
  update application.application_contacts set revision=greatest(revision,p_source_version) where id=l.id returning * into l;
 elsif p_identity_decision_id is not null then
  v_contact:=d.crm_contact_id;v_identity:=d.external_identity_id;v_state:='resolved';
  insert into application.application_contacts(organization_id,application_id,external_identity_id,crm_contact_id,decision_id,identity_state,revision)
  values(a.organization_id,a.id,v_identity,v_contact,p_identity_decision_id,v_state,p_source_version) returning * into l;
 else
  insert into public.contacts(organization_id,name,display_name,email,phone_number,source,source_metadata)
  values(a.organization_id,v_name,v_name,v_email,v_phone,'agrelli_application',jsonb_build_object('agrelli_identity_state','provisional','agrelli_projection_version',2)) returning id into v_contact;
  insert into application.application_contacts(organization_id,application_id,crm_contact_id,identity_state,revision)
  values(a.organization_id,a.id,v_contact,'provisional',p_source_version) returning * into l;
 end if;
 if not exists(select 1 from public.contacts c where c.id=v_contact and c.organization_id=a.organization_id) then raise exception 'cross_tenant_target' using errcode='42501'; end if;
 select id into v_lead from public.crm_leads where organization_id=a.organization_id and external_id='agrelli-application:'||a.id::text for update;
 if found then update public.crm_leads set contact_id=v_contact,pipeline_id=b.pipeline_id,stage_id=b.stage_id,title=coalesce(nullif(p_projection->>'lead_title',''),v_name),source='agrelli_application',source_metadata=source_metadata||jsonb_build_object('agrelli_application_id',a.id,'agrelli_source_version',p_source_version,'agrelli_projection_version',2),updated_at=now() where id=v_lead;
 else insert into public.crm_leads(organization_id,pipeline_id,stage_id,contact_id,title,source,source_metadata,external_id) values(a.organization_id,b.pipeline_id,b.stage_id,v_contact,coalesce(nullif(p_projection->>'lead_title',''),v_name),'agrelli_application',jsonb_build_object('agrelli_application_id',a.id,'agrelli_source_version',p_source_version,'agrelli_projection_version',2),'agrelli-application:'||a.id::text) returning id into v_lead; end if;
 return jsonb_build_object('application_id',a.id,'crm_contact_id',v_contact,'crm_lead_id',v_lead,'application_contact_link_id',l.id,'applied_version',p_source_version,'identity_state',v_state);
end $$;
alter function public.agrelli_upsert_person_contact_projection_v2(uuid,uuid,uuid,jsonb,bigint) owner to postgres;
revoke execute on function public.agrelli_upsert_person_contact_projection_v2(uuid,uuid,uuid,jsonb,bigint) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function public.agrelli_upsert_person_contact_projection_v2(uuid,uuid,uuid,jsonb,bigint) to agrelli_integration_owner;

create or replace function integration.project_application_to_crm_v2(p_event_id uuid,p_lease_token uuid,p_application_id uuid,p_expected_source_version bigint,p_identity_decision_id uuid,p_contact_projection jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,integration,public as $$
declare e integration.outbox%rowtype;r integration.receipts%rowtype;v_hash text;v_result jsonb;v_receipt uuid:=gen_random_uuid();v_request uuid:=gen_random_uuid();
begin
 if p_event_id is null or p_lease_token is null or p_application_id is null or p_expected_source_version is null or jsonb_typeof(p_contact_projection)<>'object' then raise exception 'invalid_input' using errcode='22023'; end if;
 select * into e from integration.outbox where id=p_event_id for update;
 if not found or e.event_type<>'application.confirmed_v2' or e.aggregate_id<>p_application_id then raise exception 'lease_invalid' using errcode='42501'; end if;
 if e.source_version<>p_expected_source_version then raise exception 'stale_version' using errcode='22000'; end if;
 v_hash:=encode(extensions.digest(convert_to(jsonb_build_object('function','integration.project_application_to_crm_v2','organization_id',e.organization_id,'event_id',e.id,'application_id',p_application_id,'source_version',p_expected_source_version,'identity_decision_id',p_identity_decision_id,'projection',p_contact_projection)::text,'UTF8'),'sha256'),'hex');
 select * into r from integration.receipts where boundary='integration.project_application_to_crm_v2' and organization_id=e.organization_id and idempotency_key=e.id::text for update;
 if found then if r.request_hash<>v_hash then raise exception 'idempotency_conflict' using errcode='23505'; end if; return jsonb_build_object('data',r.readback||jsonb_build_object('receipt_id',r.id,'duplicate',true),'meta',jsonb_build_object('request_id',r.request_id,'contract_version','v2','duplicate',true)); end if;
 if e.status<>'claimed' or e.lease_token is distinct from p_lease_token or e.lease_expires_at is null or e.lease_expires_at<clock_timestamp() then raise exception 'lease_invalid' using errcode='42501'; end if;
 v_result:=public.agrelli_upsert_person_contact_projection_v2(e.organization_id,p_application_id,p_identity_decision_id,p_contact_projection,p_expected_source_version);
 v_result:=v_result||jsonb_build_object('duplicate',false);
 insert into integration.outbox(organization_id,event_type,aggregate_id,source_version,payload,status,delivered_at) values(e.organization_id,'projection.applied_v2',p_application_id,p_expected_source_version,v_result,'delivered',now());
 insert into integration.receipts(id,boundary,organization_id,idempotency_key,request_hash,state,resource_id,event_id,crm_contact_id,crm_lead_id,applied_version,readback,request_id)
 values(v_receipt,'integration.project_application_to_crm_v2',e.organization_id,e.id::text,v_hash,'projected',(v_result->>'crm_contact_id')::uuid,e.id,(v_result->>'crm_contact_id')::uuid,(v_result->>'crm_lead_id')::uuid,p_expected_source_version,v_result,v_request);
 update integration.outbox set status='delivered',delivered_at=now(),lease_token=null,lease_expires_at=null where id=e.id;
 return jsonb_build_object('data',v_result||jsonb_build_object('receipt_id',v_receipt),'meta',jsonb_build_object('request_id',v_request,'contract_version','v2','duplicate',false));
end $$;
alter function integration.project_application_to_crm_v2(uuid,uuid,uuid,bigint,uuid,jsonb) owner to agrelli_integration_owner;
revoke all on function integration.project_application_to_crm_v2(uuid,uuid,uuid,bigint,uuid,jsonb) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function integration.project_application_to_crm_v2(uuid,uuid,uuid,bigint,uuid,jsonb) to agrelli_worker;

create or replace function public.agrelli_read_projection_v2(p_organization_id uuid,p_application_id uuid) returns jsonb
language sql stable security definer set search_path=pg_catalog,public,application as $$
 select jsonb_build_object('application_id',ac.application_id,'crm_contact_id',ac.crm_contact_id,'crm_lead_id',l.id,'application_contact_link_id',ac.id,'applied_version',least(ac.revision,(l.source_metadata->>'agrelli_source_version')::bigint),'identity_state',ac.identity_state)
 from application.application_contacts ac join public.contacts c on c.id=ac.crm_contact_id and c.organization_id=ac.organization_id join public.crm_leads l on l.contact_id=c.id and l.organization_id=c.organization_id and l.external_id='agrelli-application:'||ac.application_id::text
 where ac.organization_id=p_organization_id and ac.application_id=p_application_id and ac.valid_to is null
$$;
alter function public.agrelli_read_projection_v2(uuid,uuid) owner to postgres;
revoke execute on function public.agrelli_read_projection_v2(uuid,uuid) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function public.agrelli_read_projection_v2(uuid,uuid) to agrelli_integration_owner;

alter default privileges for role agrelli_source_owner in schema agrelli_source revoke all on tables from public,anon,authenticated,service_role;
alter default privileges for role agrelli_source_owner in schema agrelli_source revoke execute on functions from public,anon,authenticated,service_role;
alter default privileges for role agrelli_identity_owner in schema agrelli_identity revoke all on tables from public,anon,authenticated,service_role;
alter default privileges for role agrelli_identity_owner in schema agrelli_identity revoke execute on functions from public,anon,authenticated,service_role;
alter default privileges for role agrelli_journey_owner in schema agrelli_journey revoke all on tables from public,anon,authenticated,service_role;
alter default privileges for role agrelli_journey_owner in schema agrelli_journey revoke execute on functions from public,anon,authenticated,service_role;
