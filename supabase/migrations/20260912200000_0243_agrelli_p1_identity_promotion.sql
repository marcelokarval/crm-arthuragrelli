-- 0243: P1.1 identity promotion and equal-clock quality forward-fix.
-- A resolved identity is a separate projection cause from Application source revision.

create or replace function agrelli_identity.upsert_visitor_v1(p_organization_id uuid,p_provider_environment text,p_visitor_id_hmac text,p_seen_at timestamptz,p_clock_quality text)
returns uuid language plpgsql security definer set search_path=pg_catalog,agrelli_identity as $$
declare v agrelli_identity.visitor_identities%rowtype; v_rank integer; old_rank integer;
begin
 if p_organization_id is null or nullif(btrim(p_provider_environment),'') is null or nullif(btrim(p_visitor_id_hmac),'') is null
 or p_clock_quality not in('provider_first_seen','provider_event','source_fallback','indeterminate')
 or (p_clock_quality='indeterminate')<>(p_seen_at is null) then raise exception 'invalid_visitor_observation' using errcode='22023'; end if;
 v_rank:=case p_clock_quality when 'provider_first_seen' then 4 when 'provider_event' then 3 when 'source_fallback' then 2 else 0 end;
 insert into agrelli_identity.visitor_identities(organization_id,provider_environment,visitor_id_hmac,first_seen_at,last_seen_at,first_seen_quality)
 values(p_organization_id,p_provider_environment,p_visitor_id_hmac,p_seen_at,p_seen_at,p_clock_quality)
 on conflict(organization_id,provider_environment,visitor_id_hmac) do update set
  first_seen_quality=case when excluded.first_seen_at is null then visitor_identities.first_seen_quality
    when visitor_identities.first_seen_at is null or excluded.first_seen_at<visitor_identities.first_seen_at then excluded.first_seen_quality
    when excluded.first_seen_at=visitor_identities.first_seen_at and
      (case excluded.first_seen_quality when 'provider_first_seen' then 4 when 'provider_event' then 3 when 'source_fallback' then 2 else 0 end) >
      (case visitor_identities.first_seen_quality when 'provider_first_seen' then 4 when 'provider_event' then 3 when 'source_fallback' then 2 else 0 end)
    then excluded.first_seen_quality else visitor_identities.first_seen_quality end,
  first_seen_at=case when excluded.first_seen_at is null then visitor_identities.first_seen_at when visitor_identities.first_seen_at is null then excluded.first_seen_at else least(visitor_identities.first_seen_at,excluded.first_seen_at) end,
  last_seen_at=case when excluded.last_seen_at is null then visitor_identities.last_seen_at when visitor_identities.last_seen_at is null then excluded.last_seen_at else greatest(visitor_identities.last_seen_at,excluded.last_seen_at) end,
  version=visitor_identities.version+case when excluded.first_seen_at is not null and (
    visitor_identities.first_seen_at is null or excluded.first_seen_at<visitor_identities.first_seen_at or
    (excluded.first_seen_at=visitor_identities.first_seen_at and
      (case excluded.first_seen_quality when 'provider_first_seen' then 4 when 'provider_event' then 3 when 'source_fallback' then 2 else 0 end) >
      (case visitor_identities.first_seen_quality when 'provider_first_seen' then 4 when 'provider_event' then 3 when 'source_fallback' then 2 else 0 end)) or
    excluded.last_seen_at>visitor_identities.last_seen_at) then 1 else 0 end,
  updated_at=case when excluded.first_seen_at is not null and (visitor_identities.first_seen_at is null or excluded.first_seen_at<visitor_identities.first_seen_at or excluded.last_seen_at>visitor_identities.last_seen_at) then now() else visitor_identities.updated_at end
 returning * into v; return v.id;
end $$;
alter function agrelli_identity.upsert_visitor_v1(uuid,text,text,timestamptz,text) owner to agrelli_identity_owner;
revoke all on function agrelli_identity.upsert_visitor_v1(uuid,text,text,timestamptz,text) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function agrelli_identity.upsert_visitor_v1(uuid,text,text,timestamptz,text) to agrelli_worker;

grant select on agrelli_identity.identity_decisions to agrelli_integration_owner;

drop policy if exists identity_decision_integration_read on agrelli_identity.identity_decisions;
create policy identity_decision_integration_read on agrelli_identity.identity_decisions for select to agrelli_integration_owner using (true);

create or replace function integration.enqueue_identity_promotion_v2(p_application_id uuid,p_identity_decision_id uuid,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,integration,application,agrelli_identity as $$
declare a application.applications%rowtype; d agrelli_identity.identity_decisions%rowtype; e integration.outbox%rowtype; duplicate boolean:=false;
begin
 if p_application_id is null or p_identity_decision_id is null or p_request_id is null then raise exception 'invalid_input' using errcode='22023'; end if;
 select * into a from application.applications where id=p_application_id;
 if not found then raise exception 'application_not_found' using errcode='P0002'; end if;
 select * into d from agrelli_identity.identity_decisions where id=p_identity_decision_id and organization_id=a.organization_id and status='approved';
 if not found then raise exception 'identity_revision_changed' using errcode='22000'; end if;
 insert into integration.outbox(organization_id,event_type,aggregate_id,source_version,payload)
 values(a.organization_id,'application.identity_resolved_v2',a.id,a.source_version,jsonb_build_object('application_id',a.id,'identity_decision_id',d.id,'identity_revision',d.decision_revision,'request_id',p_request_id))
 on conflict(event_type,aggregate_id,source_version) do nothing returning * into e;
 if not found then duplicate:=true;select * into e from integration.outbox where event_type='application.identity_resolved_v2' and aggregate_id=a.id and source_version=a.source_version;end if;
 return jsonb_build_object('event_id',e.id,'application_id',a.id,'identity_decision_id',d.id,'duplicate',duplicate);
end $$;
alter function integration.enqueue_identity_promotion_v2(uuid,uuid,uuid) owner to agrelli_integration_owner;
revoke all on function integration.enqueue_identity_promotion_v2(uuid,uuid,uuid) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function integration.enqueue_identity_promotion_v2(uuid,uuid,uuid) to agrelli_worker;

create or replace function integration.claim_projection_v2(p_event_id uuid,p_lease_seconds integer default 60) returns uuid
language plpgsql security definer set search_path=pg_catalog,integration as $$
declare v_token uuid:=gen_random_uuid();
begin
 if p_event_id is null or p_lease_seconds is null or p_lease_seconds<1 or p_lease_seconds>900 then raise exception 'invalid_input' using errcode='22023'; end if;
 update integration.outbox set status='claimed',lease_token=v_token,lease_expires_at=clock_timestamp()+make_interval(secs=>p_lease_seconds),attempts=attempts+1
 where id=p_event_id and event_type in('application.confirmed_v2','application.identity_resolved_v2') and available_at<=clock_timestamp() and (status in('pending','failed') or (status='claimed' and lease_expires_at<clock_timestamp()));
 if not found then raise exception 'claim_invalid' using errcode='42501'; end if; return v_token;
end $$;
alter function integration.claim_projection_v2(uuid,integer) owner to agrelli_integration_owner;
revoke all on function integration.claim_projection_v2(uuid,integer) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function integration.claim_projection_v2(uuid,integer) to agrelli_worker;

create or replace function public.agrelli_upsert_person_contact_projection_v2(p_organization_id uuid,p_application_id uuid,p_identity_decision_id uuid,p_projection jsonb,p_source_version bigint) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,application,agrelli_identity as $$
declare a application.applications%rowtype; b application.form_bindings%rowtype; l application.application_contacts%rowtype; d agrelli_identity.identity_decisions%rowtype; old_contact uuid; v_contact uuid;v_lead uuid;v_name text;v_email text;v_phone text;v_identity uuid;v_state text:='provisional';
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
 end if;
 select * into l from application.application_contacts where application_id=a.id and valid_to is null for update;
 if found and p_identity_decision_id is not null and (l.identity_state='provisional' or l.decision_id is distinct from p_identity_decision_id) then
  old_contact:=l.crm_contact_id; update application.application_contacts set valid_to=clock_timestamp() where id=l.id;
  v_contact:=d.crm_contact_id;v_identity:=d.external_identity_id;v_state:='resolved';
  insert into application.application_contacts(organization_id,application_id,external_identity_id,crm_contact_id,decision_id,identity_state,revision) values(a.organization_id,a.id,v_identity,v_contact,p_identity_decision_id,v_state,p_source_version) returning * into l;
  if old_contact<>v_contact then update public.contacts set is_merged_into=v_contact,merged_at=clock_timestamp(),source_metadata=source_metadata||jsonb_build_object('agrelli_identity_state','merged_into_resolved','agrelli_merged_by_application',a.id) where id=old_contact and organization_id=a.organization_id and is_merged_into is null; end if;
 elsif found then
  v_contact:=l.crm_contact_id;v_identity:=l.external_identity_id;v_state:=l.identity_state; update application.application_contacts set revision=greatest(revision,p_source_version) where id=l.id returning * into l;
 elsif p_identity_decision_id is not null then
  v_contact:=d.crm_contact_id;v_identity:=d.external_identity_id;v_state:='resolved'; insert into application.application_contacts(organization_id,application_id,external_identity_id,crm_contact_id,decision_id,identity_state,revision) values(a.organization_id,a.id,v_identity,v_contact,p_identity_decision_id,v_state,p_source_version) returning * into l;
 else
  insert into public.contacts(organization_id,name,display_name,email,phone_number,source,source_metadata) values(a.organization_id,v_name,v_name,v_email,v_phone,'agrelli_application',jsonb_build_object('agrelli_identity_state','provisional','agrelli_projection_version',2)) returning id into v_contact;
  insert into application.application_contacts(organization_id,application_id,crm_contact_id,identity_state,revision) values(a.organization_id,a.id,v_contact,'provisional',p_source_version) returning * into l;
 end if;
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
declare e integration.outbox%rowtype;r integration.receipts%rowtype;v_hash text;v_result jsonb;v_receipt uuid:=gen_random_uuid();v_request uuid:=gen_random_uuid(); v_decision uuid;
begin
 if p_event_id is null or p_lease_token is null or p_application_id is null or p_expected_source_version is null or jsonb_typeof(p_contact_projection)<>'object' then raise exception 'invalid_input' using errcode='22023'; end if;
 select * into e from integration.outbox where id=p_event_id for update;
 if not found or e.event_type not in('application.confirmed_v2','application.identity_resolved_v2') or e.aggregate_id<>p_application_id then raise exception 'lease_invalid' using errcode='42501'; end if;
 if e.source_version<>p_expected_source_version then raise exception 'stale_version' using errcode='22000'; end if;
 v_decision:=coalesce(p_identity_decision_id,nullif(e.payload->>'identity_decision_id','')::uuid);
 v_hash:=encode(extensions.digest(convert_to(jsonb_build_object('function','integration.project_application_to_crm_v2','organization_id',e.organization_id,'event_id',e.id,'application_id',p_application_id,'source_version',p_expected_source_version,'identity_decision_id',v_decision,'projection',p_contact_projection)::text,'UTF8'),'sha256'),'hex');
 select * into r from integration.receipts where boundary='integration.project_application_to_crm_v2' and organization_id=e.organization_id and idempotency_key=e.id::text for update;
 if found then if r.request_hash<>v_hash then raise exception 'idempotency_conflict' using errcode='23505'; end if; return jsonb_build_object('data',r.readback||jsonb_build_object('receipt_id',r.id,'duplicate',true),'meta',jsonb_build_object('request_id',r.request_id,'contract_version','v2','duplicate',true)); end if;
 if e.status<>'claimed' or e.lease_token is distinct from p_lease_token or e.lease_expires_at is null or e.lease_expires_at<clock_timestamp() then raise exception 'lease_invalid' using errcode='42501'; end if;
 v_result:=public.agrelli_upsert_person_contact_projection_v2(e.organization_id,p_application_id,v_decision,p_contact_projection,p_expected_source_version)||jsonb_build_object('duplicate',false);
 insert into integration.outbox(organization_id,event_type,aggregate_id,source_version,payload,status,delivered_at) values(e.organization_id,case when e.event_type='application.identity_resolved_v2' then 'projection.identity_promoted_v2' else 'projection.applied_v2' end,p_application_id,p_expected_source_version,v_result,'delivered',now());
 insert into integration.receipts(id,boundary,organization_id,idempotency_key,request_hash,state,resource_id,event_id,crm_contact_id,crm_lead_id,applied_version,readback,request_id) values(v_receipt,'integration.project_application_to_crm_v2',e.organization_id,e.id::text,v_hash,'projected',(v_result->>'crm_contact_id')::uuid,e.id,(v_result->>'crm_contact_id')::uuid,(v_result->>'crm_lead_id')::uuid,p_expected_source_version,v_result,v_request);
 update integration.outbox set status='delivered',delivered_at=now(),lease_token=null,lease_expires_at=null where id=e.id;
 return jsonb_build_object('data',v_result||jsonb_build_object('receipt_id',v_receipt),'meta',jsonb_build_object('request_id',v_request,'contract_version','v2','duplicate',false));
end $$;
alter function integration.project_application_to_crm_v2(uuid,uuid,uuid,bigint,uuid,jsonb) owner to agrelli_integration_owner;
revoke all on function integration.project_application_to_crm_v2(uuid,uuid,uuid,bigint,uuid,jsonb) from public,anon,authenticated,service_role,agrelli_operator;
grant execute on function integration.project_application_to_crm_v2(uuid,uuid,uuid,bigint,uuid,jsonb) to agrelli_worker;
