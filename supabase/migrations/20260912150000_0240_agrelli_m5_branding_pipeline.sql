-- M5 sintético/local: marca, funil de Application e projeção M4 verificável.
-- A execução é opt-in. Toda leitura/escrita Deskcomm em public fica atrás de
-- helpers postgres-owned estreitos; o owner application mantém só o recibo e orquestra M4.

grant usage on schema application to agrelli_operator;
grant usage on schema public to agrelli_application_owner;

create table if not exists application.local_product_configurations (
  mission_key text primary key,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  previous_platform_branding jsonb,
  previous_organization_branding jsonb,
  pipeline_id uuid not null,
  entry_stage_id uuid not null,
  binding_id uuid not null,
  application_id uuid not null,
  event_id uuid not null,
  contact_id uuid not null,
  lead_id uuid not null,
  configured_at timestamptz not null default now(),
  constraint local_product_configurations_mission_key check (mission_key ~ '^m5-local-[a-z0-9_-]{1,48}$')
);
alter table application.local_product_configurations owner to agrelli_application_owner;
revoke all on application.local_product_configurations from public, anon, authenticated, service_role, agrelli_worker, agrelli_operator;

create or replace function public.agrelli_configure_local_product_v1(p_mission_key text)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  v_organization_id uuid;
  v_pipeline uuid;
  v_entry uuid;
  v_previous_platform jsonb;
  v_previous_org_branding jsonb;
  v_slug text;
begin
  if p_mission_key !~ '^m5-local-[a-z0-9_-]{1,48}$' then
    raise exception 'invalid_local_configuration' using errcode='22023';
  end if;
  v_slug := 'application-' || substr(md5(p_mission_key),1,8);

  select id into v_organization_id from public.organizations
   where slug::text like 'agrelli-mission-probe%'
   order by slug::text,id limit 1 for update;
  if not found then raise exception 'local_mission_tenant_not_found' using errcode='P0002'; end if;

  select to_jsonb(pb) into v_previous_platform from public.platform_branding pb where id=1 for update;
  select settings->'branding' into v_previous_org_branding
    from public.organizations where id=v_organization_id for update;

  insert into public.platform_branding(id,app_name,accent_hex,show_powered_by,seeded_from_env)
  values(1,'Agrelli Local','#246b45',false,false)
  on conflict(id) do update set app_name=excluded.app_name,accent_hex=excluded.accent_hex,
    show_powered_by=excluded.show_powered_by,seeded_from_env=false;

  update public.organizations
     set settings=jsonb_set(coalesce(settings,'{}'::jsonb),'{branding}',
       jsonb_build_object('app_name','Agrelli Local','accent_hex','#246b45',
         'source','agrelli_m5','mission_key',p_mission_key),true)
   where id=v_organization_id and slug::text like 'agrelli-mission-probe%';

  insert into public.crm_pipelines(organization_id,name,slug,description,position,vocabulary,settings)
  values(v_organization_id,'Applications',v_slug,'Synthetic local Application pipeline · source=agrelli_m5',900,
    jsonb_build_object('lead','Application','lead_plural','Applications','deal','Application','deal_plural','Applications',
      'won','Enrolled','lost','Not selected','stage','Status','stage_plural','Statuses','source','agrelli_m5'),
    jsonb_build_object('fields','[]'::jsonb,'canonical_tags','[]'::jsonb,'lost_reasons','[]'::jsonb,
      'identity_resolution',jsonb_build_object('fields_in_priority_order',jsonb_build_array('phone_e164','email')),
      'source','agrelli_m5','mission_key',p_mission_key))
  returning id into v_pipeline;

  insert into public.crm_stages(organization_id,pipeline_id,name,slug,description,position,color)
  values(v_organization_id,v_pipeline,'Application received','application-received','source=agrelli_m5;mission_key='||p_mission_key,1000,'#246b45') returning id into v_entry;
  insert into public.crm_stages(organization_id,pipeline_id,name,slug,description,position,color)
  values(v_organization_id,v_pipeline,'Under review','under-review','source=agrelli_m5;mission_key='||p_mission_key,2000,'#3b82f6');
  insert into public.crm_stages(organization_id,pipeline_id,name,slug,description,position,color,is_won)
  values(v_organization_id,v_pipeline,'Enrolled','enrolled','source=agrelli_m5;mission_key='||p_mission_key,3000,'#16a34a',true);
  insert into public.crm_stages(organization_id,pipeline_id,name,slug,description,position,color,is_lost)
  values(v_organization_id,v_pipeline,'Not selected','not-selected','source=agrelli_m5;mission_key='||p_mission_key,4000,'#64748b',true);

  return jsonb_build_object('mission_key',p_mission_key,'organization_id',v_organization_id,
    'pipeline_id',v_pipeline,'stage_id',v_entry,'previous_platform_branding',v_previous_platform,
    'previous_organization_branding',v_previous_org_branding);
end $$;
alter function public.agrelli_configure_local_product_v1(text) owner to postgres;
revoke all on function public.agrelli_configure_local_product_v1(text) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function public.agrelli_configure_local_product_v1(text) to agrelli_application_owner;

create or replace function public.agrelli_rollback_local_product_v1(
  p_mission_key text,p_organization_id uuid,p_pipeline_id uuid,p_application_id uuid,
  p_event_id uuid,p_contact_id uuid,p_lead_id uuid,p_previous_platform jsonb,p_previous_org_branding jsonb
) returns jsonb language plpgsql security definer set search_path=pg_catalog,public,integration as $$
declare v_pipeline_owned boolean; v_org_local boolean; v_mission_owned boolean;
begin
  if p_mission_key !~ '^m5-local-[a-z0-9_-]{1,48}$' or p_organization_id is null
     or p_pipeline_id is null or p_application_id is null or p_event_id is null
     or p_contact_id is null or p_lead_id is null then
    raise exception 'invalid_local_configuration' using errcode='22023';
  end if;
  select exists(select 1 from public.organizations where id=p_organization_id
    and slug::text like 'agrelli-mission-probe%') into v_org_local;
  select exists(select 1 from public.crm_pipelines where id=p_pipeline_id
    and organization_id=p_organization_id and settings->>'source'='agrelli_m5'
    and settings->>'mission_key'=p_mission_key) into v_pipeline_owned;
  select exists(select 1 from application.local_product_configurations where mission_key=p_mission_key
    and organization_id=p_organization_id and pipeline_id=p_pipeline_id and application_id=p_application_id
    and event_id=p_event_id and contact_id=p_contact_id and lead_id=p_lead_id) into v_mission_owned;
  if not v_org_local then raise exception 'invalid_local_mission_tenant' using errcode='42501'; end if;
  if not v_mission_owned then raise exception 'local_mission_ownership_mismatch' using errcode='42501'; end if;

  delete from integration.reconciliation_attempts where receipt_id in (
    select id from integration.receipts where organization_id=p_organization_id
      and (resource_id in (p_application_id,p_contact_id) or event_id=p_event_id));
  delete from integration.receipts where organization_id=p_organization_id
    and (resource_id in (p_application_id,p_contact_id) or event_id=p_event_id);
  delete from integration.outbox where organization_id=p_organization_id and aggregate_id=p_application_id;
  delete from public.crm_leads where id=p_lead_id and organization_id=p_organization_id
    and source='agrelli_application' and source_metadata->>'agrelli_application_id'=p_application_id::text;
  delete from public.contacts where id=p_contact_id and organization_id=p_organization_id
    and source='agrelli_application' and source_metadata->>'agrelli_application_id'=p_application_id::text;
  if v_pipeline_owned then
    delete from public.crm_stages where pipeline_id=p_pipeline_id and organization_id=p_organization_id
      and description='source=agrelli_m5;mission_key='||p_mission_key;
    delete from public.crm_pipelines where id=p_pipeline_id and organization_id=p_organization_id
      and settings->>'source'='agrelli_m5' and settings->>'mission_key'=p_mission_key;
  end if;

  if (select settings->'branding'->>'source' from public.organizations where id=p_organization_id)='agrelli_m5'
     and (select settings->'branding'->>'mission_key' from public.organizations where id=p_organization_id)=p_mission_key then
    if p_previous_org_branding is null then
      update public.organizations set settings=coalesce(settings,'{}'::jsonb)-'branding' where id=p_organization_id;
    else
      update public.organizations set settings=jsonb_set(coalesce(settings,'{}'::jsonb),'{branding}',p_previous_org_branding,true) where id=p_organization_id;
    end if;
  end if;
  if exists(select 1 from public.platform_branding where id=1 and app_name='Agrelli Local'
      and accent_hex='#246b45' and show_powered_by=false and seeded_from_env=false) then
    if p_previous_platform is null then delete from public.platform_branding where id=1;
    else
      insert into public.platform_branding(id,app_name,logo_url,accent_hex,show_powered_by,seeded_from_env,fallback_at,fallback_reason,updated_at,updated_by,logo_path)
      select id,app_name,logo_url,accent_hex,show_powered_by,seeded_from_env,fallback_at,fallback_reason,updated_at,updated_by,logo_path
        from jsonb_populate_record(null::public.platform_branding,p_previous_platform)
      on conflict(id) do update set app_name=excluded.app_name,logo_url=excluded.logo_url,accent_hex=excluded.accent_hex,
        show_powered_by=excluded.show_powered_by,seeded_from_env=excluded.seeded_from_env,fallback_at=excluded.fallback_at,
        fallback_reason=excluded.fallback_reason,updated_at=excluded.updated_at,updated_by=excluded.updated_by,logo_path=excluded.logo_path;
    end if;
  end if;
  return jsonb_build_object('mission_key',p_mission_key,'organization_id',p_organization_id,
    'pipeline_id',p_pipeline_id,'application_id',p_application_id,'event_id',p_event_id,
    'contact_id',p_contact_id,'lead_id',p_lead_id,'previous_platform_branding',p_previous_platform,
    'previous_organization_branding',p_previous_org_branding,'public_rows_rolled_back',true);
end $$;
alter function public.agrelli_rollback_local_product_v1(text,uuid,uuid,uuid,uuid,uuid,uuid,jsonb,jsonb) owner to postgres;
revoke all on function public.agrelli_rollback_local_product_v1(text,uuid,uuid,uuid,uuid,uuid,uuid,jsonb,jsonb) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function public.agrelli_rollback_local_product_v1(text,uuid,uuid,uuid,uuid,uuid,uuid,jsonb,jsonb) to agrelli_application_owner;

-- O orquestrador M5 usa somente os RPCs M4, nunca privilégios de tabela integration/public.
grant execute on function integration.claim_projection_v1(uuid,integer) to agrelli_application_owner;
grant execute on function integration.project_contact_to_crm_v1(uuid,uuid,jsonb,bigint) to agrelli_application_owner;

create or replace function application.configure_local_product_v1(p_mission_key text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,application,integration,public as $$
declare
  v_prior application.local_product_configurations%rowtype; v_setup jsonb; v_binding uuid;
  v_confirm jsonb; v_projected jsonb; v_application uuid; v_event uuid; v_contact uuid; v_lead uuid; v_lease uuid;
  v_form text := 'application-'||coalesce(p_mission_key,'');
begin
  if p_mission_key !~ '^m5-local-[a-z0-9_-]{1,48}$' then raise exception 'invalid_local_configuration' using errcode='22023'; end if;
  select * into v_prior from application.local_product_configurations where mission_key=p_mission_key for update;
  if found then return jsonb_build_object('status','duplicate','mission_key',p_mission_key,
    'organization_id',v_prior.organization_id,'pipeline_id',v_prior.pipeline_id,'stage_id',v_prior.entry_stage_id,
    'binding_id',v_prior.binding_id,'application_id',v_prior.application_id,'contact_id',v_prior.contact_id,'lead_id',v_prior.lead_id); end if;

  v_setup:=public.agrelli_configure_local_product_v1(p_mission_key);
  insert into application.form_bindings(provider,form_id,organization_id,pipeline_id,stage_id)
  values('agrelli_m5',v_form,(v_setup->>'organization_id')::uuid,(v_setup->>'pipeline_id')::uuid,(v_setup->>'stage_id')::uuid) returning id into v_binding;
  v_confirm:=application.confirm_application_v1('confirm-'||p_mission_key,'agrelli_m5','synthetic-'||p_mission_key,v_form,clock_timestamp(),
    jsonb_build_object('synthetic',true,'source','agrelli_m5','mission_key',p_mission_key),gen_random_uuid());
  v_application:=(v_confirm#>>'{data,application_id}')::uuid; v_event:=(v_confirm#>>'{data,event_id}')::uuid;
  v_lease:=integration.claim_projection_v1(v_event,60);
  v_projected:=integration.project_contact_to_crm_v1(v_event,v_lease,jsonb_build_object('name','Synthetic Application',
    'lead_title','Synthetic Application','pipeline_id',v_setup->>'pipeline_id','stage_id',v_setup->>'stage_id'),1);
  v_contact:=(v_projected#>>'{data,crm_contact_id}')::uuid; v_lead:=(v_projected#>>'{data,crm_lead_id}')::uuid;
  insert into application.local_product_configurations(mission_key,organization_id,previous_platform_branding,
    previous_organization_branding,pipeline_id,entry_stage_id,binding_id,application_id,event_id,contact_id,lead_id)
  values(p_mission_key,(v_setup->>'organization_id')::uuid,v_setup->'previous_platform_branding',v_setup->'previous_organization_branding',
    (v_setup->>'pipeline_id')::uuid,(v_setup->>'stage_id')::uuid,v_binding,v_application,v_event,v_contact,v_lead);
  return jsonb_build_object('status','configured','mission_key',p_mission_key,'organization_id',v_setup->>'organization_id',
    'pipeline_id',v_setup->>'pipeline_id','stage_id',v_setup->>'stage_id','binding_id',v_binding,
    'application_id',v_application,'contact_id',v_contact,'lead_id',v_lead);
end $$;
alter function application.configure_local_product_v1(text) owner to agrelli_application_owner;
revoke all on function application.configure_local_product_v1(text) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function application.configure_local_product_v1(text) to agrelli_operator;

create or replace function application.rollback_local_product_v1(p_mission_key text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,application,public as $$
declare v application.local_product_configurations%rowtype;
begin
  if p_mission_key !~ '^m5-local-[a-z0-9_-]{1,48}$' then raise exception 'invalid_local_configuration' using errcode='22023'; end if;
  select * into v from application.local_product_configurations where mission_key=p_mission_key for update;
  if not found then return jsonb_build_object('status','absent','mission_key',p_mission_key); end if;
  delete from application.applications where id=v.application_id and binding_id=v.binding_id
    and normalized_payload->>'source'='agrelli_m5' and normalized_payload->>'mission_key'=p_mission_key;
  delete from application.form_bindings where id=v.binding_id and provider='agrelli_m5'
    and form_id='application-'||p_mission_key and organization_id=v.organization_id
    and pipeline_id=v.pipeline_id and stage_id=v.entry_stage_id;
  perform public.agrelli_rollback_local_product_v1(p_mission_key,v.organization_id,v.pipeline_id,v.application_id,
    v.event_id,v.contact_id,v.lead_id,v.previous_platform_branding,v.previous_organization_branding);
  delete from application.local_product_configurations where mission_key=p_mission_key;
  return jsonb_build_object('status','rolled_back','mission_key',p_mission_key);
end $$;
alter function application.rollback_local_product_v1(text) owner to agrelli_application_owner;
revoke all on function application.rollback_local_product_v1(text) from public,anon,authenticated,service_role,agrelli_worker,agrelli_operator;
grant execute on function application.rollback_local_product_v1(text) to agrelli_operator;
