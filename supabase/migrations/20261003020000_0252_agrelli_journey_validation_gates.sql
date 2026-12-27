-- T07 A: eliminate redundant full validations; public reads remain complete.
-- This helper is callable only by the restricted owner, never by worker/public.
create or replace function agrelli_journey.validate_run_record_v1(p_org uuid,p_id uuid,p_fact_id uuid,p_fact_digest text,facts jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare r agrelli_journey.analytics_runs%rowtype;
begin
 select * into r from agrelli_journey.analytics_runs where organization_id=p_org and id=p_id for share;
 if r.id is null or r.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 if r.fact_set_id is distinct from p_fact_id or r.result->'run'->'inputs'->>'digest' is distinct from p_fact_digest
 or r.result->'run'->>'result_digest' is distinct from r.digest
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
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare seed agrelli_journey.analytics_runs%rowtype; facts jsonb; r jsonb;
begin
 select * into seed from agrelli_journey.analytics_runs where organization_id=p_org and id=p_id;
 if seed.id is null then raise exception 'not_found'; end if;
 facts:=agrelli_journey.read_retained_inputs_v1(p_org,seed.fact_set_id,seed.result->'run'->'inputs'->>'digest');
 r:=agrelli_journey.validate_run_record_v1(p_org,p_id,seed.fact_set_id,seed.result->'run'->'inputs'->>'digest',facts);
 return jsonb_build_object('result',r,'configuration',facts->'configuration');
end $$;
create or replace function agrelli_journey.read_run_v1(p_org uuid,p_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
begin
 return agrelli_journey.read_run_context_v1(p_org,p_id)->'result';
end $$;
create or replace function agrelli_journey.create_cursor_v1(p_org uuid,p_hash text,p_binding jsonb,p_last_key jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare r jsonb; cfg jsonb; ctx jsonb; created timestamptz:=clock_timestamp(); expiry timestamptz;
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
 ctx:=agrelli_journey.read_run_context_v1(p_org,(p_binding->>'run_id')::uuid); r:=ctx->'result';
 if p_binding->>'fact_digest' is distinct from r->'run'->'inputs'->>'digest' or p_binding->>'result_digest' is distinct from r->'run'->>'result_digest'
 or p_binding->>'fact_set_id' is distinct from r->'run'->'inputs'->>'fact_set_id' then raise exception 'invalid_cursor'; end if;
 cfg:=ctx->'configuration';

 expiry:=least((r->'run'->>'expires_at')::timestamptz,created+(cfg->'retention'->>'cursor_ttl_ms')::bigint*interval '1 millisecond');
 if expiry<=clock_timestamp() then raise exception 'cursor_expired'; end if;
 insert into agrelli_journey.analytics_cursors values(p_org,p_hash,(p_binding->>'run_id')::uuid,p_binding,p_last_key,created,expiry);
 return jsonb_build_object('expires_at',agrelli_journey.retained_time_v1(expiry));
end $$;


-- Admission gates return no data and accept no caller certificate of validation.
create or replace function agrelli_journey.check_run_live_v1(p_org uuid,p_run uuid,p_fact uuid,p_fact_digest text,p_result_digest text) returns boolean
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare f agrelli_journey.analytics_fact_sets%rowtype; r agrelli_journey.analytics_runs%rowtype;
begin
 -- Select only metadata: do not fetch/detoast the factual content.
 select organization_id,id,digest,expires_at into f.organization_id,f.id,f.digest,f.expires_at
 from agrelli_journey.analytics_fact_sets where organization_id=p_org and id=p_fact for share;
 if f.id is null then raise exception 'run_expired'; end if;
 select * into r from agrelli_journey.analytics_runs where organization_id=p_org and id=p_run for share;
 if r.id is null then raise exception 'not_found'; end if;
 if f.expires_at<=clock_timestamp() or r.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 if f.digest is distinct from p_fact_digest or r.digest is distinct from p_result_digest
 or r.fact_set_id is distinct from f.id
 or r.result->'run'->>'organization_id' is distinct from p_org::text
 or r.result->'run'->>'run_id' is distinct from p_run::text
 or r.result->'run'->'inputs'->>'fact_set_id' is distinct from p_fact::text
 or r.result->'run'->'inputs'->>'digest' is distinct from p_fact_digest
 or r.result->'run'->>'result_digest' is distinct from p_result_digest then raise exception 'unavailable'; end if;
 return true;
end $$;
create or replace function agrelli_journey.check_cursor_live_v1(p_org uuid,p_hash text,p_binding jsonb) returns boolean
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare c agrelli_journey.analytics_cursors%rowtype;
begin
 perform agrelli_journey.check_run_live_v1(p_org,(p_binding->>'run_id')::uuid,(p_binding->>'fact_set_id')::uuid,p_binding->>'fact_digest',p_binding->>'result_digest');
 select * into c from agrelli_journey.analytics_cursors where organization_id=p_org and handle_hash=p_hash for share;
 if c.handle_hash is null or c.binding is distinct from p_binding or c.run_id is distinct from (p_binding->>'run_id')::uuid then raise exception 'invalid_cursor'; end if;
 if c.expires_at<=clock_timestamp() then raise exception 'cursor_expired'; end if;
 -- Recheck dependency clocks after a possible cursor-lock wait, preserving lock order.
 perform agrelli_journey.check_run_live_v1(p_org,(p_binding->>'run_id')::uuid,(p_binding->>'fact_set_id')::uuid,p_binding->>'fact_digest',p_binding->>'result_digest');
 return true;
end $$;
alter function agrelli_journey.validate_run_record_v1(uuid,uuid,uuid,text,jsonb) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.validate_run_record_v1(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated,service_role,agrelli_worker;
alter function agrelli_journey.read_run_context_v1(uuid,uuid) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.read_run_context_v1(uuid,uuid) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function agrelli_journey.read_run_context_v1(uuid,uuid) to agrelli_worker;
alter function agrelli_journey.read_run_v1(uuid,uuid) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.read_run_v1(uuid,uuid) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function agrelli_journey.read_run_v1(uuid,uuid) to agrelli_worker;
alter function agrelli_journey.create_cursor_v1(uuid,text,jsonb,jsonb) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.create_cursor_v1(uuid,text,jsonb,jsonb) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function agrelli_journey.create_cursor_v1(uuid,text,jsonb,jsonb) to agrelli_worker;
alter function agrelli_journey.check_run_live_v1(uuid,uuid,uuid,text,text) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.check_run_live_v1(uuid,uuid,uuid,text,text) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function agrelli_journey.check_run_live_v1(uuid,uuid,uuid,text,text) to agrelli_worker;
alter function agrelli_journey.check_cursor_live_v1(uuid,text,jsonb) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.check_cursor_live_v1(uuid,text,jsonb) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function agrelli_journey.check_cursor_live_v1(uuid,text,jsonb) to agrelli_worker;
