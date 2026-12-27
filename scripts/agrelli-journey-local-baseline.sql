-- Bootstrap LOCAL restrito, extraído da migration 0241; sem projection/outbox.
do $$ begin if not exists(select 1 from pg_roles where rolname='agrelli_source_owner') then create role agrelli_source_owner nologin noinherit nobypassrls; end if; end $$;
create schema if not exists agrelli_source authorization agrelli_source_owner;
revoke all on schema agrelli_source from public,anon,authenticated,service_role;
do $$ begin if not exists(select 1 from pg_roles where rolname='agrelli_identity_owner') then create role agrelli_identity_owner nologin noinherit nobypassrls; end if; end $$;
create schema if not exists agrelli_identity authorization agrelli_identity_owner;
revoke all on schema agrelli_identity from public,anon,authenticated,service_role;
do $$ begin if not exists(select 1 from pg_roles where rolname='agrelli_journey_owner') then create role agrelli_journey_owner nologin noinherit nobypassrls; end if; end $$;
create schema if not exists agrelli_journey authorization agrelli_journey_owner;
revoke all on schema agrelli_journey from public,anon,authenticated,service_role;
create table if not exists agrelli_source.source_records(
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
 namespace text not null, object_type text not null, external_id_hmac text not null, source_revision bigint not null check(source_revision>0),
 content_sha256 text not null, occurred_at timestamptz, received_at timestamptz not null, imported_at timestamptz,
 clock_quality text not null check(clock_quality in('provider_first_seen','provider_event','source_fallback','indeterminate')),
 payload_class text not null check(payload_class in('aggregate','minimized','restricted')), import_mode boolean not null default false,
 created_at timestamptz not null default now(), unique(organization_id,id), unique(organization_id,namespace,object_type,external_id_hmac,source_revision),
 check((clock_quality='indeterminate')=(occurred_at is null)), check((not import_mode) or imported_at is not null)
);

alter table agrelli_source.source_records owner to agrelli_source_owner;
revoke all on agrelli_source.source_records from public,anon,authenticated,service_role;
alter table agrelli_source.source_records enable row level security;
alter table agrelli_source.source_records force row level security;
drop policy if exists tenant_member_select on agrelli_source.source_records;
create policy tenant_member_select on agrelli_source.source_records for select using (organization_id in (select public.fn_user_org_ids()));
create table if not exists agrelli_identity.visitor_identities(
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
 provider_environment text not null, visitor_id_hmac text not null, first_seen_at timestamptz,last_seen_at timestamptz,
 first_seen_quality text not null check(first_seen_quality in('provider_first_seen','provider_event','source_fallback','indeterminate')),
 version bigint not null default 1 check(version>0),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(organization_id,id),unique(organization_id,provider_environment,visitor_id_hmac),check(first_seen_at is null or last_seen_at is null or first_seen_at<=last_seen_at)
);

alter table agrelli_identity.visitor_identities owner to agrelli_identity_owner;
revoke all on agrelli_identity.visitor_identities from public,anon,authenticated,service_role;
alter table agrelli_identity.visitor_identities enable row level security;
alter table agrelli_identity.visitor_identities force row level security;
drop policy if exists tenant_member_select on agrelli_identity.visitor_identities;
create policy tenant_member_select on agrelli_identity.visitor_identities for select using (organization_id in (select public.fn_user_org_ids()));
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

alter table agrelli_identity.fingerprint_observations owner to agrelli_identity_owner;
revoke all on agrelli_identity.fingerprint_observations from public,anon,authenticated,service_role;
alter table agrelli_identity.fingerprint_observations enable row level security;
alter table agrelli_identity.fingerprint_observations force row level security;
drop policy if exists tenant_member_select on agrelli_identity.fingerprint_observations;
create policy tenant_member_select on agrelli_identity.fingerprint_observations for select using (organization_id in (select public.fn_user_org_ids()));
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

alter table agrelli_journey.events owner to agrelli_journey_owner;
revoke all on agrelli_journey.events from public,anon,authenticated,service_role;
alter table agrelli_journey.events enable row level security;
alter table agrelli_journey.events force row level security;
drop policy if exists tenant_member_select on agrelli_journey.events;
create policy tenant_member_select on agrelli_journey.events for select using (organization_id in (select public.fn_user_org_ids()));
-- Writer local postgres já possui BYPASSRLS; grants restritos às quatro tabelas.
grant usage on schema agrelli_source,agrelli_identity,agrelli_journey to postgres;
grant select,insert on agrelli_source.source_records,agrelli_identity.fingerprint_observations,agrelli_journey.events to postgres;
grant select,insert,update on agrelli_identity.visitor_identities to postgres;
create index if not exists journey_events_org_occurred_idx on agrelli_journey.events(organization_id,occurred_at,id);
