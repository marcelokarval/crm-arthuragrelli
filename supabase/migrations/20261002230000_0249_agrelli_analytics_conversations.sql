-- T09-B: private actor-bound analytical history. No channel/provider/provisioning.
create table if not exists agrelli_journey.analytics_conversations (
 organization_id uuid not null, actor_id uuid not null, context_run_id uuid not null,
 revision bigint not null default 0 check(revision between 0 and 50),
 created_at timestamptz not null, expires_at timestamptz not null, context_expires_at timestamptz not null,
 state text not null default 'active' check(state in ('active','expired')),
 primary key(organization_id,actor_id,context_run_id),
 foreign key(organization_id,context_run_id) references agrelli_journey.analytics_runs(organization_id,id) on delete restrict,
 check(expires_at<=context_expires_at)
);
create table if not exists agrelli_journey.analytics_conversation_turns (
 organization_id uuid not null, actor_id uuid not null, context_run_id uuid not null, turn_id uuid not null default gen_random_uuid(),
 issued_at timestamptz not null, expires_at timestamptz not null,
 committed_revision bigint null check(committed_revision between 1 and 50), content jsonb null, content_digest text null,
 primary key(organization_id,actor_id,context_run_id,turn_id), unique(turn_id),
 unique(organization_id,actor_id,context_run_id,committed_revision),
 foreign key(organization_id,actor_id,context_run_id) references agrelli_journey.analytics_conversations on delete cascade,
 check(content_digest is null or content_digest ~ '^[a-f0-9]{64}$'),
 check(content is null or (jsonb_typeof(content)='object' and committed_revision is not null and content_digest is not null))
);
create table if not exists agrelli_journey.analytics_conversation_run_refs (
 organization_id uuid not null, actor_id uuid not null, context_run_id uuid not null, run_id uuid not null, result_digest text not null check(result_digest ~ '^[a-f0-9]{64}$'),
 primary key(organization_id,actor_id,context_run_id,run_id),
 foreign key(organization_id,actor_id,context_run_id) references agrelli_journey.analytics_conversations on delete cascade,
 foreign key(organization_id,run_id) references agrelli_journey.analytics_runs(organization_id,id) on delete restrict
);
create index if not exists analytics_conversation_expiry on agrelli_journey.analytics_conversations(expires_at);
create index if not exists analytics_conversation_dependency on agrelli_journey.analytics_conversation_run_refs(organization_id,run_id);
do $$ declare t text; begin
 foreach t in array array['analytics_conversations','analytics_conversation_turns','analytics_conversation_run_refs'] loop
 execute format('alter table agrelli_journey.%I owner to agrelli_fingerprint_owner',t);
 execute format('alter table agrelli_journey.%I enable row level security',t);
 execute format('alter table agrelli_journey.%I force row level security',t);
 execute format('revoke all on agrelli_journey.%I from public,anon,authenticated,service_role,agrelli_worker',t);
 execute format('drop policy if exists conversation_owner on agrelli_journey.%I',t);
 execute format('create policy conversation_owner on agrelli_journey.%I for all to agrelli_fingerprint_owner using(true) with check(true)',t);
 end loop;
end $$;

-- Lock the entire dependency set in global factset -> run order before any conversation lock.
-- No locks on a conversation/turn may precede this helper.
create or replace function agrelli_journey.lock_conversation_runs_v1(p_org uuid,p_actor uuid,p_context uuid,p_extra uuid[]) returns timestamptz
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare ids uuid[]; f record; r record; answer jsonb; expiry timestamptz:=null; found_count integer:=0;
begin
 if p_org is null or p_actor is null or p_context is null then raise exception 'invalid_query'; end if;
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 select array_agg(distinct id order by id) into ids from (
 select p_context id union all select unnest(coalesce(p_extra,'{}'::uuid[])) union all
 select run_id from agrelli_journey.analytics_conversation_run_refs where organization_id=p_org and actor_id=p_actor and context_run_id=p_context) x;
 if array_length(ids,1)>16 then raise exception 'limit_exceeded'; end if;
 for f in select fs.id from agrelli_journey.analytics_fact_sets fs where fs.organization_id=p_org and fs.id in
 (select fact_set_id from agrelli_journey.analytics_runs where organization_id=p_org and id=any(ids)) order by fs.id for share loop null; end loop;
 for r in select id from agrelli_journey.analytics_runs where organization_id=p_org and id=any(ids) order by id for share loop
 found_count:=found_count+1;
 answer:=agrelli_journey.read_run_v1(p_org,r.id);
 expiry:=least(expiry,(answer->'run'->>'expires_at')::timestamptz);
 if exists(select 1 from agrelli_journey.analytics_conversation_run_refs cr where cr.organization_id=p_org and cr.actor_id=p_actor and cr.context_run_id=p_context and cr.run_id=r.id and cr.result_digest is distinct from answer->'run'->>'result_digest') then raise exception 'unavailable'; end if;
 end loop;
 if found_count<>array_length(ids,1) then raise exception 'run_expired'; end if;
 if expiry is null or expiry<=clock_timestamp() then raise exception 'run_expired'; end if;
 return expiry;
end $$;

-- Final publication gate follows any asynchronous authorization work in the adapter.
create or replace function agrelli_journey.check_conversation_live_v1(p_org uuid,p_actor uuid,p_context uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype;
begin
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for share;
 if c.context_run_id is not null and (c.state<>'active' or c.expires_at<=clock_timestamp()) then raise exception 'run_expired'; end if;
 if least(expiry,c.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 return true;
end $$;

create or replace function agrelli_journey.load_conversation_v1(p_org uuid,p_actor uuid,p_context uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; turns jsonb; result jsonb;
begin
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for share;
 if c.context_run_id is not null and (c.state<>'active' or c.expires_at<=clock_timestamp()) then raise exception 'run_expired'; end if;
 if exists(select 1 from agrelli_journey.analytics_conversation_turns t where t.organization_id=p_org and t.actor_id=p_actor and t.context_run_id=p_context and t.committed_revision is not null and (t.content is null or t.content_digest is distinct from encode(extensions.digest(convert_to(t.content::text,'UTF8'),'sha256'),'hex'))) then raise exception 'unavailable'; end if;
 select coalesce(jsonb_agg(content order by committed_revision),'[]') into turns from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and committed_revision is not null;
 if jsonb_array_length(turns)<>coalesce(c.revision,0) then raise exception 'unavailable'; end if;
 result:=jsonb_build_object('organization_id',p_org,'actor_id',p_actor,'context_run_id',p_context,'revision',coalesce(c.revision,0),'turns',turns);
 if octet_length(result::text)>250000 then raise exception 'limit_exceeded'; end if;
 if least(expiry,c.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 return result;
end $$;

create or replace function agrelli_journey.issue_conversation_turn_v1(p_org uuid,p_actor uuid,p_context uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype; created timestamptz;
begin
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for update;
 if c.context_run_id is null then
 select expires_at into created from agrelli_journey.analytics_runs where organization_id=p_org and id=p_context;
 insert into agrelli_journey.analytics_conversations(organization_id,actor_id,context_run_id,created_at,expires_at,context_expires_at) values(p_org,p_actor,p_context,clock_timestamp(),expiry,created) returning * into c;
 end if;
 if c.state<>'active' or least(expiry,c.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 if (select count(*) from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context)>=50 then raise exception 'limit_exceeded'; end if;
 -- Update also makes a stale RR issuer fail rather than exceed the reservation budget.
 update agrelli_journey.analytics_conversations set expires_at=least(expires_at,expiry) where organization_id=p_org and actor_id=p_actor and context_run_id=p_context returning * into c;
 insert into agrelli_journey.analytics_conversation_turns(organization_id,actor_id,context_run_id,issued_at,expires_at) values(p_org,p_actor,p_context,clock_timestamp(),c.expires_at) returning * into t;
 if t.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 return jsonb_build_object('turn_id',t.turn_id,'context_run_id',p_context,'expires_at',agrelli_journey.retained_time_v1(t.expires_at));
end $$;

create or replace function agrelli_journey.read_conversation_issuance_v1(p_org uuid,p_actor uuid,p_context uuid,p_turn uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype;
begin
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for share;
 if c.context_run_id is null then raise exception 'not_found'; end if;
 if c.state<>'active' or least(expiry,c.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 select * into t from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for share;
 if t.turn_id is null then raise exception 'not_found'; end if;
 expiry:=least(expiry,c.expires_at,t.expires_at);
 if expiry<=clock_timestamp() then raise exception 'run_expired'; end if;
 return jsonb_build_object('turn_id',t.turn_id,'context_run_id',p_context,'expires_at',agrelli_journey.retained_time_v1(expiry));
end $$;

create or replace function agrelli_journey.append_conversation_turn_v1(p_org uuid,p_actor uuid,p_context uuid,p_turn jsonb,p_revision bigint) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare ids uuid[]; expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype; tid uuid; hash text; ref jsonb; answer jsonb;
begin
 if p_revision is null or p_revision not between 0 and 50 or jsonb_typeof(p_turn) is distinct from 'object'
 or not(p_turn ?& array['turn_id','context_run_id','question','response','run_refs','evidence_refs'])
 or (p_turn-array['turn_id','context_run_id','question','response','run_refs','evidence_refs'])<>'{}'::jsonb
 or p_turn->>'context_run_id' is distinct from p_context::text or jsonb_typeof(p_turn->'question') is distinct from 'string'
 or length(p_turn->>'question') not between 1 and 2000 or jsonb_typeof(p_turn->'response') is distinct from 'object'
 or jsonb_typeof(p_turn->'run_refs') is distinct from 'array' or jsonb_typeof(p_turn->'evidence_refs') is distinct from 'array' then raise exception 'invalid_query'; end if;
 if jsonb_array_length(p_turn->'run_refs') not between 1 and 16 or jsonb_array_length(p_turn->'evidence_refs')>32 or octet_length(p_turn::text)>250000 then raise exception 'limit_exceeded'; end if;
 tid:=(p_turn->>'turn_id')::uuid;
 if tid is null or exists(select 1 from jsonb_array_elements(p_turn->'run_refs') r where jsonb_typeof(r) is distinct from 'object' or not(r ?& array['run_id','result_digest']) or (r-array['run_id','result_digest'])<>'{}'::jsonb or jsonb_typeof(r->'run_id') is distinct from 'string' or jsonb_typeof(r->'result_digest') is distinct from 'string' or not((r->>'result_digest') ~ '^[a-f0-9]{64}$')) then raise exception 'invalid_query'; end if;
 select array_agg((r->>'run_id')::uuid order by r->>'run_id') into ids from jsonb_array_elements(p_turn->'run_refs') r;
 if not(p_context=any(ids)) or (select count(distinct x) from unnest(ids) x)<>array_length(ids,1) then raise exception 'invalid_query'; end if;
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,ids);
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for update;
 if c.context_run_id is null then raise exception 'not_found'; end if;
 if c.state<>'active' or least(expiry,c.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 select * into t from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=tid for update;
 if t.turn_id is null then raise exception 'not_found'; end if;
 if t.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 hash:=encode(extensions.digest(convert_to(p_turn::text,'UTF8'),'sha256'),'hex');
 if t.committed_revision is not null then
 if t.content is distinct from p_turn or t.content_digest is distinct from hash then raise exception 'conversation_conflict'; end if;
 return jsonb_build_object('turn_id',tid,'revision',t.committed_revision);
 end if;
 if c.revision<>p_revision then raise exception 'conversation_conflict'; end if;
 if c.revision>=50 then raise exception 'limit_exceeded'; end if;
 for ref in select value from jsonb_array_elements(p_turn->'run_refs') loop
 select result into answer from agrelli_journey.analytics_runs where organization_id=p_org and id=(ref->>'run_id')::uuid;
 if answer->'run'->>'result_digest' is distinct from ref->>'result_digest' then raise exception 'unavailable'; end if;
 insert into agrelli_journey.analytics_conversation_run_refs(organization_id,actor_id,context_run_id,run_id,result_digest) values(p_org,p_actor,p_context,(ref->>'run_id')::uuid,ref->>'result_digest') on conflict do nothing;
 end loop;
 -- Bound the complete history envelope, not merely a single turn.
 if (select octet_length(jsonb_build_object('organization_id',p_org,'actor_id',p_actor,'context_run_id',p_context,'revision',c.revision+1,'turns',coalesce(jsonb_agg(content order by committed_revision) filter(where committed_revision is not null),'[]')||jsonb_build_array(p_turn))::text) from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context)>250000 then raise exception 'limit_exceeded'; end if;
 expiry:=least(expiry,c.expires_at,t.expires_at);
 if expiry<=clock_timestamp() then raise exception 'run_expired'; end if;
 update agrelli_journey.analytics_conversations set revision=revision+1,expires_at=expiry where organization_id=p_org and actor_id=p_actor and context_run_id=p_context returning * into c;
 update agrelli_journey.analytics_conversation_turns set content=p_turn,content_digest=hash,committed_revision=c.revision,expires_at=least(expires_at,expiry) where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=tid;
 return jsonb_build_object('turn_id',tid,'revision',c.revision);
end $$;

-- Owner-only global expurgo. Lock every candidate factset, then run, then conversation;
-- skip any conversation whose complete dependency lock set is unavailable.
create or replace function agrelli_journey.purge_retained_v1() returns bigint
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare f record; r record; c record; locked_f text[]:='{}'; locked_r text[]:='{}'; n bigint:=0;
begin
 for f in select fs.organization_id,fs.id from agrelli_journey.analytics_fact_sets fs where fs.expires_at<=clock_timestamp() or exists(
 select 1 from agrelli_journey.analytics_runs ar where ar.organization_id=fs.organization_id and ar.fact_set_id=fs.id and exists(
 select 1 from agrelli_journey.analytics_conversations ac where ac.organization_id=ar.organization_id and ac.expires_at<=clock_timestamp() and (ac.context_run_id=ar.id or exists(select 1 from agrelli_journey.analytics_conversation_run_refs cr where cr.organization_id=ac.organization_id and cr.actor_id=ac.actor_id and cr.context_run_id=ac.context_run_id and cr.run_id=ar.id))))
 order by fs.organization_id,fs.id for update skip locked loop locked_f:=array_append(locked_f,f.organization_id::text||'/'||f.id::text); end loop;
 for r in select organization_id,id from agrelli_journey.analytics_runs where organization_id::text||'/'||fact_set_id::text=any(locked_f) order by organization_id,id for update skip locked loop locked_r:=array_append(locked_r,r.organization_id::text||'/'||r.id::text); end loop;
 for c in select * from agrelli_journey.analytics_conversations ac where ac.expires_at<=clock_timestamp()
 and ac.organization_id::text||'/'||ac.context_run_id::text=any(locked_r)
 and not exists(select 1 from agrelli_journey.analytics_conversation_run_refs cr where cr.organization_id=ac.organization_id and cr.actor_id=ac.actor_id and cr.context_run_id=ac.context_run_id and not(cr.organization_id::text||'/'||cr.run_id::text=any(locked_r)))
 order by organization_id,context_run_id,actor_id for update skip locked loop
 update agrelli_journey.analytics_conversation_turns set content=null where organization_id=c.organization_id and actor_id=c.actor_id and context_run_id=c.context_run_id;
 delete from agrelli_journey.analytics_conversation_run_refs where organization_id=c.organization_id and actor_id=c.actor_id and context_run_id=c.context_run_id;
 update agrelli_journey.analytics_conversations set state='expired' where organization_id=c.organization_id and actor_id=c.actor_id and context_run_id=c.context_run_id;
 if c.context_expires_at<=clock_timestamp() then delete from agrelli_journey.analytics_conversations where organization_id=c.organization_id and actor_id=c.actor_id and context_run_id=c.context_run_id; end if;
 end loop;
 for f in select organization_id,id from agrelli_journey.analytics_fact_sets fs where fs.expires_at<=clock_timestamp() and fs.organization_id::text||'/'||fs.id::text=any(locked_f)
 and not exists(select 1 from agrelli_journey.analytics_runs ar where ar.organization_id=fs.organization_id and ar.fact_set_id=fs.id and
 (not(ar.organization_id::text||'/'||ar.id::text=any(locked_r)) or exists(select 1 from agrelli_journey.analytics_conversation_run_refs cr where cr.organization_id=ar.organization_id and cr.run_id=ar.id) or exists(select 1 from agrelli_journey.analytics_conversations ac where ac.organization_id=ar.organization_id and ac.context_run_id=ar.id))) order by organization_id,id loop
 delete from agrelli_journey.analytics_cursors cu using agrelli_journey.analytics_runs ar where ar.organization_id=f.organization_id and ar.fact_set_id=f.id and cu.organization_id=ar.organization_id and cu.run_id=ar.id;
 delete from agrelli_journey.analytics_runs where organization_id=f.organization_id and fact_set_id=f.id;
 delete from agrelli_journey.analytics_fact_sets where organization_id=f.organization_id and id=f.id;
 n:=n+1;
 end loop;
 return n;
end $$;

do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='agrelli_journey' and p.proname in ('check_conversation_live_v1','lock_conversation_runs_v1','load_conversation_v1','issue_conversation_turn_v1','read_conversation_issuance_v1','append_conversation_turn_v1','purge_retained_v1') loop
 execute format('alter function %s owner to agrelli_fingerprint_owner',f);
 execute format('revoke all on function %s from public,anon,authenticated,service_role,agrelli_worker',f);
 if f::text not like '%lock_conversation_runs_v1%' and f::text not like '%purge_retained_v1%' then execute format('grant execute on function %s to agrelli_worker',f); end if;
 end loop;
end $$;
