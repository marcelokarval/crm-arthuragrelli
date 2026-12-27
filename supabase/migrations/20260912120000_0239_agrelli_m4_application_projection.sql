-- M4 sintético: Application canônica, recibos/outbox e projeção replay-safe no CRM.
-- A fronteira é aditiva: nenhuma tabela, linha ou policy preexistente de public é removida.

create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'agrelli_application_owner') then
    create role agrelli_application_owner nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'agrelli_integration_owner') then
    create role agrelli_integration_owner nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'agrelli_worker') then
    create role agrelli_worker nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'agrelli_operator') then
    create role agrelli_operator nologin noinherit;
  end if;
  alter role agrelli_application_owner nologin noinherit nobypassrls;
  alter role agrelli_integration_owner nologin noinherit nobypassrls;
  alter role agrelli_worker nologin noinherit nobypassrls;
  alter role agrelli_operator nologin noinherit nobypassrls;
end $$;

create schema if not exists application authorization agrelli_application_owner;
create schema if not exists integration authorization agrelli_integration_owner;
alter schema application owner to agrelli_application_owner;
alter schema integration owner to agrelli_integration_owner;
revoke all on schema application, integration from public, anon, authenticated, service_role;
grant usage on schema application, integration to agrelli_worker;
grant usage on schema integration to agrelli_application_owner, agrelli_operator;
-- Owners permanecem sem BYPASSRLS; validação cross-owner usa RPC do owner Deskcomm.
grant usage on schema extensions to agrelli_application_owner, agrelli_integration_owner;

create table if not exists application.form_bindings (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  form_id text not null,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  pipeline_id uuid not null references public.crm_pipelines(id) on delete restrict,
  stage_id uuid not null references public.crm_stages(id) on delete restrict,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (provider, form_id)
);

create table if not exists application.applications (
  id uuid primary key,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  binding_id uuid not null references application.form_bindings(id) on delete restrict,
  provider text not null,
  external_event_id text not null,
  form_id text not null,
  submitted_at timestamptz not null,
  normalized_payload jsonb not null,
  source_version bigint not null default 1 check (source_version > 0),
  request_id uuid not null,
  created_at timestamptz not null default now(),
  unique (provider, external_event_id)
);

create table if not exists integration.receipts (
  id uuid primary key default gen_random_uuid(),
  boundary text not null,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  idempotency_key text not null,
  request_hash text not null,
  state text not null default 'received' check (state in ('received','committed','projected','reconciled','failed_terminal')),
  resource_id uuid,
  event_id uuid,
  crm_contact_id uuid,
  crm_lead_id uuid,
  applied_version bigint,
  readback jsonb,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (boundary, organization_id, idempotency_key)
);

create table if not exists integration.outbox (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  event_type text not null,
  aggregate_id uuid not null,
  source_version bigint not null check (source_version > 0),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','claimed','delivered','failed')),
  lease_token uuid,
  lease_expires_at timestamptz,
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  last_failure_reason text,
  last_failure_request_id uuid,
  last_failure_at timestamptz,
  unique (event_type, aggregate_id, source_version)
);

create table if not exists integration.reconciliation_attempts (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references integration.receipts(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  observed_at timestamptz not null,
  readback jsonb not null,
  state text not null check (state in ('matched','mismatch','pending')),
  next_action text not null,
  request_id uuid not null,
  created_at timestamptz not null default now()
);

alter table application.form_bindings owner to agrelli_application_owner;
alter table application.applications owner to agrelli_application_owner;
alter table integration.receipts owner to agrelli_integration_owner;
alter table integration.outbox owner to agrelli_integration_owner;
alter table integration.reconciliation_attempts owner to agrelli_integration_owner;
revoke all on all tables in schema application, integration from public, anon, authenticated, service_role, agrelli_worker, agrelli_operator;
revoke all on all sequences in schema application, integration from public, anon, authenticated, service_role, agrelli_worker, agrelli_operator;

create index if not exists applications_org_created_idx on application.applications (organization_id, created_at desc);
create index if not exists integration_outbox_pending_idx on integration.outbox (available_at, created_at) where status in ('pending','failed');
create index if not exists integration_receipts_org_created_idx on integration.receipts (organization_id, created_at desc);

create or replace function integration.enqueue_projection_v1(
  p_organization_id uuid, p_idempotency_key text, p_request_hash text,
  p_application_id uuid, p_source_version bigint, p_request_id uuid
) returns jsonb
language plpgsql security definer
set search_path = pg_catalog, integration
as $$
declare v_receipt integration.receipts%rowtype; v_event_id uuid; v_duplicate boolean := false;
begin
  if p_organization_id is null or nullif(btrim(p_idempotency_key), '') is null
     or nullif(p_request_hash, '') is null or p_application_id is null
     or p_source_version is null or p_source_version < 1 or p_request_id is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select * into v_receipt from integration.receipts
   where boundary = 'application.confirm_application_v1'
     and organization_id = p_organization_id and idempotency_key = p_idempotency_key
   for update;
  if found then
    if v_receipt.request_hash <> p_request_hash then
      raise exception 'idempotency_conflict' using errcode = '23505';
    end if;
    return jsonb_build_object('receipt_id',v_receipt.id,'event_id',v_receipt.event_id,
      'resource_id',v_receipt.resource_id,'duplicate',true);
  end if;
  v_event_id := gen_random_uuid();
  insert into integration.receipts(id,boundary,organization_id,idempotency_key,request_hash,state,resource_id,event_id,request_id)
  values (gen_random_uuid(),'application.confirm_application_v1',p_organization_id,p_idempotency_key,p_request_hash,
          'committed',p_application_id,v_event_id,p_request_id)
  returning * into v_receipt;
  insert into integration.outbox(id,organization_id,event_type,aggregate_id,source_version,payload)
  values (v_event_id,p_organization_id,'application.confirmed_v1',p_application_id,p_source_version,
          jsonb_build_object('application_id',p_application_id));
  return jsonb_build_object('receipt_id',v_receipt.id,'event_id',v_event_id,
    'resource_id',p_application_id,'duplicate',v_duplicate);
exception when unique_violation then
  select * into v_receipt from integration.receipts
   where boundary = 'application.confirm_application_v1'
     and organization_id = p_organization_id and idempotency_key = p_idempotency_key;
  if not found or v_receipt.request_hash <> p_request_hash then
    raise exception 'idempotency_conflict' using errcode = '23505';
  end if;
  return jsonb_build_object('receipt_id',v_receipt.id,'event_id',v_receipt.event_id,
    'resource_id',v_receipt.resource_id,'duplicate',true);
end $$;
alter function integration.enqueue_projection_v1(uuid,text,text,uuid,bigint,uuid) owner to agrelli_integration_owner;
revoke all on function integration.enqueue_projection_v1(uuid,text,text,uuid,bigint,uuid) from public, anon, authenticated, service_role, agrelli_worker, agrelli_operator;
grant execute on function integration.enqueue_projection_v1(uuid,text,text,uuid,bigint,uuid) to agrelli_application_owner;


create or replace function public.agrelli_validate_projection_target_v1(p_organization_id uuid,p_pipeline_id uuid,p_stage_id uuid) returns boolean
language sql stable security definer set search_path=pg_catalog,public as $validate$
  select exists(select 1 from public.crm_pipelines p join public.crm_stages s on s.pipeline_id=p.id and s.organization_id=p.organization_id where p.id=p_pipeline_id and p.organization_id=p_organization_id and s.id=p_stage_id)
$validate$;
alter function public.agrelli_validate_projection_target_v1(uuid,uuid,uuid) owner to postgres;
revoke all on function public.agrelli_validate_projection_target_v1(uuid,uuid,uuid) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function public.agrelli_validate_projection_target_v1(uuid,uuid,uuid) to agrelli_application_owner;

create or replace function integration.get_confirmation_replay_v1(p_organization_id uuid,p_application_id uuid,p_request_hash text) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,integration as $$
declare v integration.receipts%rowtype;
begin
  select * into v from integration.receipts where boundary='application.confirm_application_v1'
    and organization_id=p_organization_id and resource_id=p_application_id;
  if not found or v.request_hash<>p_request_hash then raise exception 'external_event_conflict' using errcode='23505'; end if;
  return jsonb_build_object('receipt_id',v.id,'event_id',v.event_id,'request_id',v.request_id,'readback',v.readback);
end $$;
alter function integration.get_confirmation_replay_v1(uuid,uuid,text) owner to agrelli_integration_owner;
revoke all on function integration.get_confirmation_replay_v1(uuid,uuid,text) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function integration.get_confirmation_replay_v1(uuid,uuid,text) to agrelli_application_owner;

create or replace function application.confirm_application_v1(
  p_idempotency_key text, p_provider text, p_external_event_id text, p_form_id text,
  p_submitted_at timestamptz, p_normalized_payload jsonb, p_request_id uuid
) returns jsonb
language plpgsql security definer
set search_path = pg_catalog, application, integration
as $$
declare v_binding application.form_bindings%rowtype; v_application application.applications%rowtype;
        v_application_id uuid := gen_random_uuid(); v_hash text; v_enqueued jsonb; v_duplicate boolean; v_replay jsonb;
begin
  if nullif(btrim(p_idempotency_key),'') is null or nullif(btrim(p_provider),'') is null
     or nullif(btrim(p_external_event_id),'') is null or nullif(btrim(p_form_id),'') is null
     or p_submitted_at is null or p_normalized_payload is null or jsonb_typeof(p_normalized_payload) <> 'object'
     or p_request_id is null then raise exception 'invalid_payload' using errcode = '22023'; end if;
  select * into v_binding from application.form_bindings
   where provider = p_provider and form_id = p_form_id and enabled for share;
  if not found then raise exception 'binding_not_found' using errcode = 'P0002'; end if;
  if not public.agrelli_validate_projection_target_v1(v_binding.organization_id,v_binding.pipeline_id,v_binding.stage_id)
  then raise exception 'binding_not_found' using errcode = 'P0002'; end if;
  v_hash := encode(extensions.digest(convert_to(jsonb_build_object('function','application.confirm_application_v1',
    'organization_id',v_binding.organization_id,'provider',p_provider,'form_id',p_form_id,
    'external_event_id',p_external_event_id,'submitted_at',p_submitted_at,'payload',p_normalized_payload)::text,'UTF8'),'sha256'),'hex');
  select * into v_application from application.applications
   where provider=p_provider and external_event_id=p_external_event_id for update;
  if found then
    v_replay:=integration.get_confirmation_replay_v1(v_application.organization_id,v_application.id,v_hash);
    return jsonb_build_object('data',jsonb_build_object('receipt_id',(v_replay->>'receipt_id')::uuid,'status','duplicate',
      'resource_id',v_application.id,'application_id',v_application.id,'event_id',(v_replay->>'event_id')::uuid,
      'contact_projection_pending',true,'readback',v_replay->'readback'),
      'meta',jsonb_build_object('request_id',(v_replay->>'request_id')::uuid,'contract_version','v1','duplicate',true));
  end if;
  v_enqueued := integration.enqueue_projection_v1(v_binding.organization_id,p_idempotency_key,v_hash,v_application_id,1,p_request_id);
  v_duplicate := coalesce((v_enqueued->>'duplicate')::boolean,false);
  if not v_duplicate then
    insert into application.applications(id,organization_id,binding_id,provider,external_event_id,form_id,submitted_at,normalized_payload,request_id)
    values (v_application_id,v_binding.organization_id,v_binding.id,p_provider,p_external_event_id,p_form_id,p_submitted_at,p_normalized_payload,p_request_id);
  else v_application_id := (v_enqueued->>'resource_id')::uuid; end if;
  return jsonb_build_object('data',jsonb_build_object('receipt_id',(v_enqueued->>'receipt_id')::uuid,
    'status',case when v_duplicate then 'duplicate' else 'accepted' end,'resource_id',v_application_id,
    'application_id',v_application_id,'event_id',(v_enqueued->>'event_id')::uuid,
    'contact_projection_pending',true,'readback',null),
    'meta',jsonb_build_object('request_id',p_request_id,'contract_version','v1','duplicate',v_duplicate));
end $$;
alter function application.confirm_application_v1(text,text,text,text,timestamptz,jsonb,uuid) owner to agrelli_application_owner;
revoke all on function application.confirm_application_v1(text,text,text,text,timestamptz,jsonb,uuid) from public, anon, authenticated, service_role, agrelli_operator;
grant execute on function application.confirm_application_v1(text,text,text,text,timestamptz,jsonb,uuid) to agrelli_worker;

create or replace function integration.claim_projection_v1(p_event_id uuid, p_lease_seconds integer default 60)
returns uuid language plpgsql security definer set search_path = pg_catalog, integration as $$
declare v_token uuid := gen_random_uuid();
begin
  if p_event_id is null or p_lease_seconds is null or p_lease_seconds < 1 or p_lease_seconds > 900 then raise exception 'invalid_input' using errcode='22023'; end if;
  update integration.outbox set status='claimed',lease_token=v_token,
    lease_expires_at=clock_timestamp()+make_interval(secs=>p_lease_seconds),attempts=attempts+1
  where id=p_event_id and event_type='application.confirmed_v1'
    and (status in ('pending','failed') or (status='claimed' and lease_expires_at < clock_timestamp()));
  if not found then raise exception 'claim_invalid' using errcode='42501'; end if;
  return v_token;
end $$;
alter function integration.claim_projection_v1(uuid,integer) owner to agrelli_integration_owner;
revoke all on function integration.claim_projection_v1(uuid,integer) from public, anon, authenticated, service_role, agrelli_operator;
grant execute on function integration.claim_projection_v1(uuid,integer) to agrelli_worker;

create or replace function public.agrelli_upsert_contact_projection_v1(
  p_organization_id uuid, p_application_id uuid, p_projection jsonb, p_source_version bigint
) returns jsonb
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare v_pipeline uuid; v_stage uuid; v_contact uuid; v_lead uuid; v_name text; v_email text; v_phone text;
begin
  if p_organization_id is null or p_application_id is null or p_source_version < 1
     or jsonb_typeof(p_projection) <> 'object' then raise exception 'projection_invalid' using errcode='22023'; end if;
  v_pipeline := nullif(p_projection->>'pipeline_id','')::uuid;
  v_stage := nullif(p_projection->>'stage_id','')::uuid;
  v_name := nullif(btrim(p_projection->>'name'),''); v_email := nullif(btrim(p_projection->>'email'),'');
  v_phone := nullif(btrim(p_projection->>'phone_number'),'');
  if v_name is null or not exists(select 1 from public.crm_pipelines where id=v_pipeline and organization_id=p_organization_id)
     or not exists(select 1 from public.crm_stages where id=v_stage and pipeline_id=v_pipeline and organization_id=p_organization_id)
  then raise exception 'projection_invalid' using errcode='22023'; end if;
  select id into v_contact from public.contacts where organization_id=p_organization_id
    and source_metadata->>'agrelli_application_id'=p_application_id::text for update;
  if found then
    if coalesce((select (source_metadata->>'agrelli_source_version')::bigint from public.contacts where id=v_contact),0) > p_source_version
      then raise exception 'stale_version' using errcode='22000'; end if;
    update public.contacts set name=v_name,display_name=v_name,email=v_email,phone_number=v_phone,
      source='agrelli_application',source_metadata=source_metadata||jsonb_build_object('agrelli_application_id',p_application_id,'agrelli_source_version',p_source_version),updated_at=now()
      where id=v_contact;
  else
    insert into public.contacts(organization_id,name,display_name,email,phone_number,source,source_metadata)
    values(p_organization_id,v_name,v_name,v_email,v_phone,'agrelli_application',jsonb_build_object('agrelli_application_id',p_application_id,'agrelli_source_version',p_source_version)) returning id into v_contact;
  end if;
  select id into v_lead from public.crm_leads where organization_id=p_organization_id
    and external_id='agrelli-application:'||p_application_id::text for update;
  if found then
    update public.crm_leads set contact_id=v_contact,pipeline_id=v_pipeline,stage_id=v_stage,title=coalesce(nullif(p_projection->>'lead_title',''),v_name),
      source='agrelli_application',source_metadata=source_metadata||jsonb_build_object('agrelli_application_id',p_application_id,'agrelli_source_version',p_source_version),updated_at=now()
      where id=v_lead;
  else
    insert into public.crm_leads(organization_id,pipeline_id,stage_id,contact_id,title,source,source_metadata,external_id)
    values(p_organization_id,v_pipeline,v_stage,v_contact,coalesce(nullif(p_projection->>'lead_title',''),v_name),'agrelli_application',
      jsonb_build_object('agrelli_application_id',p_application_id,'agrelli_source_version',p_source_version),'agrelli-application:'||p_application_id::text) returning id into v_lead;
  end if;
  return jsonb_build_object('crm_contact_id',v_contact,'crm_lead_id',v_lead,'applied_version',p_source_version);
end $$;
alter function public.agrelli_upsert_contact_projection_v1(uuid,uuid,jsonb,bigint) owner to postgres;
revoke all on function public.agrelli_upsert_contact_projection_v1(uuid,uuid,jsonb,bigint) from public, anon, authenticated, service_role, agrelli_worker, agrelli_operator;
grant execute on function public.agrelli_upsert_contact_projection_v1(uuid,uuid,jsonb,bigint) to agrelli_integration_owner;

create unique index if not exists contacts_agrelli_application_idx on public.contacts
  (organization_id, ((source_metadata->>'agrelli_application_id'))) where source_metadata ? 'agrelli_application_id';
create unique index if not exists crm_leads_agrelli_application_idx on public.crm_leads
  (organization_id, external_id) where external_id like 'agrelli-application:%';

create or replace function integration.project_contact_to_crm_v1(
  p_event_id uuid, p_lease_token uuid, p_contact_projection jsonb, p_source_version bigint
) returns jsonb
language plpgsql security definer set search_path = pg_catalog, integration, public as $$
declare v_event integration.outbox%rowtype; v_prior integration.receipts%rowtype; v_hash text; v_result jsonb; v_receipt uuid; v_request uuid := gen_random_uuid();
begin
  if p_event_id is null or p_lease_token is null or p_contact_projection is null or p_source_version is null then
    raise exception 'invalid_input' using errcode='22023';
  end if;
  select * into v_event from integration.outbox where id=p_event_id for update;
  if not found then raise exception 'claim_invalid' using errcode='42501'; end if;
  if p_source_version <> v_event.source_version then raise exception 'stale_version' using errcode='22000'; end if;
  v_hash := encode(extensions.digest(convert_to(jsonb_build_object('function','integration.project_contact_to_crm_v1',
    'organization_id',v_event.organization_id,'event_id',p_event_id,'source_version',p_source_version,'projection',p_contact_projection)::text,'UTF8'),'sha256'),'hex');
  select * into v_prior from integration.receipts where boundary='integration.project_contact_to_crm_v1'
    and organization_id=v_event.organization_id and idempotency_key=p_event_id::text for update;
  if found then
    if v_prior.request_hash <> v_hash then raise exception 'idempotency_conflict' using errcode='23505'; end if;
    return jsonb_build_object('data',jsonb_build_object('receipt_id',v_prior.id,'status','duplicate','resource_id',v_prior.crm_contact_id,
      'event_id',v_prior.event_id,'crm_contact_id',v_prior.crm_contact_id,'crm_lead_id',v_prior.crm_lead_id,'applied_version',v_prior.applied_version,'readback',v_prior.readback),
      'meta',jsonb_build_object('request_id',v_prior.request_id,'contract_version','v1','duplicate',true));
  end if;
  if v_event.status <> 'claimed' or v_event.lease_token is distinct from p_lease_token
     or v_event.lease_expires_at is null or v_event.lease_expires_at < clock_timestamp() then
    raise exception 'claim_invalid' using errcode='42501';
  end if;
  v_result := public.agrelli_upsert_contact_projection_v1(v_event.organization_id,v_event.aggregate_id,p_contact_projection,p_source_version);
  v_receipt := gen_random_uuid();
  insert into integration.outbox(organization_id,event_type,aggregate_id,source_version,payload,status,delivered_at)
    values(v_event.organization_id,'projection.applied_v1',v_event.aggregate_id,p_source_version,v_result,'delivered',now());
  insert into integration.receipts(id,boundary,organization_id,idempotency_key,request_hash,state,resource_id,event_id,crm_contact_id,crm_lead_id,applied_version,readback,request_id)
    values(v_receipt,'integration.project_contact_to_crm_v1',v_event.organization_id,p_event_id::text,v_hash,'projected',(v_result->>'crm_contact_id')::uuid,p_event_id,
      (v_result->>'crm_contact_id')::uuid,(v_result->>'crm_lead_id')::uuid,p_source_version,v_result,v_request);
  update integration.outbox set status='delivered',delivered_at=now(),lease_token=null,lease_expires_at=null where id=p_event_id;
  return jsonb_build_object('data',jsonb_build_object('receipt_id',v_receipt,'status','projected','resource_id',(v_result->>'crm_contact_id')::uuid,
    'event_id',p_event_id,'crm_contact_id',(v_result->>'crm_contact_id')::uuid,'crm_lead_id',(v_result->>'crm_lead_id')::uuid,'applied_version',p_source_version,'readback',v_result),
    'meta',jsonb_build_object('request_id',v_request,'contract_version','v1','duplicate',false));
end $$;
alter function integration.project_contact_to_crm_v1(uuid,uuid,jsonb,bigint) owner to agrelli_integration_owner;
revoke all on function integration.project_contact_to_crm_v1(uuid,uuid,jsonb,bigint) from public, anon, authenticated, service_role, agrelli_operator;
grant execute on function integration.project_contact_to_crm_v1(uuid,uuid,jsonb,bigint) to agrelli_worker;

create or replace function public.agrelli_read_projection_v1(p_organization_id uuid,p_application_id uuid) returns jsonb
language sql stable security definer set search_path=pg_catalog,public as $readback$
  select jsonb_build_object('crm_contact_id',c.id,'crm_lead_id',l.id,
    'applied_version',least((c.source_metadata->>'agrelli_source_version')::bigint,(l.source_metadata->>'agrelli_source_version')::bigint))
  from public.contacts c join public.crm_leads l on l.contact_id=c.id and l.organization_id=c.organization_id
  where c.organization_id=p_organization_id and c.source_metadata->>'agrelli_application_id'=p_application_id::text
    and l.external_id='agrelli-application:'||p_application_id::text
$readback$;
alter function public.agrelli_read_projection_v1(uuid,uuid) owner to postgres;
revoke all on function public.agrelli_read_projection_v1(uuid,uuid) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function public.agrelli_read_projection_v1(uuid,uuid) to agrelli_integration_owner;

create or replace function integration.record_projection_failure_v1(p_event_id uuid,p_lease_token uuid,p_reason text,p_request_id uuid,p_retry_at timestamptz)
returns jsonb language plpgsql security definer set search_path=pg_catalog,integration as $$
declare v integration.outbox%rowtype;
begin
  if p_event_id is null or p_lease_token is null or nullif(btrim(p_reason),'') is null or p_request_id is null or p_retry_at is null
    then raise exception 'invalid_input' using errcode='22023'; end if;
  update integration.outbox set status='failed',lease_token=null,lease_expires_at=null,available_at=p_retry_at,
    last_failure_reason=p_reason,last_failure_request_id=p_request_id,last_failure_at=clock_timestamp()
  where id=p_event_id and event_type='application.confirmed_v1' and status='claimed'
    and lease_token=p_lease_token and lease_expires_at is not null and lease_expires_at>=clock_timestamp()
  returning * into v;
  if not found then raise exception 'claim_invalid' using errcode='42501'; end if;
  return jsonb_build_object('data',jsonb_build_object('event_id',v.id,'status','failed','reason',v.last_failure_reason,
    'attempt',v.attempts,'retry_at',v.available_at,'readback',null),
    'meta',jsonb_build_object('request_id',p_request_id,'contract_version','v1','duplicate',false));
end $$;
alter function integration.record_projection_failure_v1(uuid,uuid,text,uuid,timestamptz) owner to agrelli_integration_owner;
revoke all on function integration.record_projection_failure_v1(uuid,uuid,text,uuid,timestamptz) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function integration.record_projection_failure_v1(uuid,uuid,text,uuid,timestamptz) to agrelli_worker;

create or replace function integration.get_projection_status_v1(p_event_id uuid,p_request_id uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,integration as $$
declare v integration.outbox%rowtype; r integration.receipts%rowtype;
begin
  if p_event_id is null or p_request_id is null then raise exception 'invalid_input' using errcode='22023'; end if;
  select * into v from integration.outbox where id=p_event_id and event_type='application.confirmed_v1';
  if not found then raise exception 'event_not_found' using errcode='P0002'; end if;
  select * into r from integration.receipts where boundary='integration.project_contact_to_crm_v1'
    and organization_id=v.organization_id and idempotency_key=v.id::text;
  return jsonb_build_object('data',jsonb_build_object('event_id',v.id,'status',v.status,'reason',v.last_failure_reason,
    'attempt',v.attempts,'retry_at',v.available_at,'receipt_id',r.id,'readback',r.readback),
    'meta',jsonb_build_object('request_id',p_request_id,'contract_version','v1','duplicate',false));
end $$;
alter function integration.get_projection_status_v1(uuid,uuid) owner to agrelli_integration_owner;
revoke all on function integration.get_projection_status_v1(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function integration.get_projection_status_v1(uuid,uuid) to agrelli_worker,agrelli_operator;

create or replace function integration.reconcile_delivery_v1(p_receipt_id uuid,p_readback jsonb,p_observed_at timestamptz,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,integration as $$
declare v integration.receipts%rowtype; v_state text; v_next text; v_canonical jsonb;
begin
  if p_receipt_id is null or p_readback is null or jsonb_typeof(p_readback)<>'object' or p_observed_at is null or p_request_id is null
    then raise exception 'invalid_readback' using errcode='22023'; end if;
  select * into v from integration.receipts where id=p_receipt_id for update;
  if not found then raise exception 'receipt_not_found' using errcode='P0002'; end if;
  if v.state not in ('projected','reconciled') then v_state:='pending'; v_next:='retry_readback';
  else
    v_canonical:=public.agrelli_read_projection_v1(v.organization_id,(select aggregate_id from integration.outbox where id=v.event_id));
    if v_canonical is not null and v_canonical->>'crm_contact_id'=v.crm_contact_id::text
       and v_canonical->>'crm_lead_id'=v.crm_lead_id::text
       and coalesce((v_canonical->>'applied_version')::bigint,-1)=v.applied_version
      then v_state:='matched'; v_next:='none'; else v_state:='mismatch'; v_next:='reproject'; end if;
  end if;
  insert into integration.reconciliation_attempts(receipt_id,organization_id,observed_at,readback,state,next_action,request_id)
    values(v.id,v.organization_id,p_observed_at,coalesce(v_canonical,'{}'::jsonb),v_state,v_next,p_request_id);
  update integration.receipts set state=case when v_state='matched' then 'reconciled' when v_state='mismatch' then 'projected' else state end,
    readback=coalesce(v_canonical,'{}'::jsonb),updated_at=now() where id=v.id;
  return jsonb_build_object('data',jsonb_build_object('receipt_id',v.id,'status',v_state,'resource_id',v.resource_id,'event_id',v.event_id,
    'readback',coalesce(v_canonical,'{}'::jsonb),'state',v_state,'next_action',v_next),'meta',jsonb_build_object('request_id',p_request_id,'contract_version','v1','duplicate',false));
end $$;
alter function integration.reconcile_delivery_v1(uuid,jsonb,timestamptz,uuid) owner to agrelli_integration_owner;
revoke all on function integration.reconcile_delivery_v1(uuid,jsonb,timestamptz,uuid) from public, anon, authenticated, service_role;
grant execute on function integration.reconcile_delivery_v1(uuid,jsonb,timestamptz,uuid) to agrelli_worker, agrelli_operator;

alter default privileges for role agrelli_application_owner in schema application revoke all on tables from public, anon, authenticated, service_role;
alter default privileges for role agrelli_application_owner in schema application revoke execute on functions from public, anon, authenticated, service_role;
alter default privileges for role agrelli_integration_owner in schema integration revoke all on tables from public, anon, authenticated, service_role;
alter default privileges for role agrelli_integration_owner in schema integration revoke execute on functions from public, anon, authenticated, service_role;
