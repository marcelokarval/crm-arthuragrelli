-- 0242: Forward-fix P1 v2 enqueue ACL.
-- SELECT ... FOR SHARE requires UPDATE on application.applications; the integration
-- owner intentionally has no direct mutation privilege. Unique outbox identity makes
-- the enqueue idempotent without this read lock.

create or replace function integration.enqueue_projection_v2(p_application_id uuid,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,integration,application as $$
declare a application.applications%rowtype; e integration.outbox%rowtype;v_duplicate boolean:=false;
begin
 if p_application_id is null or p_request_id is null then raise exception 'invalid_input' using errcode='22023'; end if;
 select * into a from application.applications where id=p_application_id;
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
