-- T11-A: durable tool-call issuance and owned historical recovery only.
-- No worker AI operation insert/apply RPC, effective manifest, seed or promotion.
alter table agrelli_journey.analytics_conversation_turns add column if not exists tool_coordination_revision bigint not null default 0;
create table if not exists agrelli_journey.analytics_turn_attempts (
 organization_id uuid not null, actor_id uuid not null, context_run_id uuid not null, turn_id uuid not null,
 id uuid not null default gen_random_uuid(), question_digest text not null check(question_digest ~ '^[a-f0-9]{64}$'),
 continuation_hash text not null check(continuation_hash ~ '^[a-f0-9]{64}$'), issued_session_id uuid not null,
 issued_at timestamptz not null, expires_at timestamptz not null check(expires_at>issued_at),
 primary key(organization_id,actor_id,context_run_id,turn_id), unique(id),
 foreign key(organization_id,actor_id,context_run_id,turn_id) references agrelli_journey.analytics_conversation_turns on delete cascade
);
create table if not exists agrelli_journey.analytics_tool_calls (
 organization_id uuid not null, actor_id uuid not null, context_run_id uuid not null, turn_id uuid not null,
 id uuid not null default gen_random_uuid(), tool_slot integer not null check(tool_slot between 0 and 23),
 tool text not null check(tool in ('analytics_execute','analytics_read_run','analytics_evidence','saved_view_proposal')),
 input jsonb not null check(jsonb_typeof(input)='object'), input_digest text not null check(input_digest ~ '^[a-f0-9]{64}$'),
 issued_session_id uuid not null, issued_at timestamptz not null default clock_timestamp(),
 primary key(organization_id,actor_id,context_run_id,turn_id,tool_slot), unique(id),
 foreign key(organization_id,actor_id,context_run_id,turn_id) references agrelli_journey.analytics_conversation_turns on delete cascade
);
create table if not exists agrelli_journey.saved_view_ai_operations (
 organization_id uuid not null, owner_user_id uuid not null, object_id uuid not null,
 id uuid not null default gen_random_uuid(), server_call_id uuid not null,
 operation jsonb not null check(jsonb_typeof(operation)='object'), content_digest text not null check(content_digest ~ '^[a-f0-9]{64}$'),
 primary key(organization_id,owner_user_id,id), unique(id), unique(organization_id,owner_user_id,server_call_id),
 foreign key(organization_id,owner_user_id,object_id) references agrelli_journey.saved_views on delete cascade,
 check((operation->>'channel'='saved_view_ai' and operation->>'operation_id'=id::text) is true),
 check((operation->'binding'->>'organization_id'=organization_id::text and operation->'binding'->>'owner_user_id'=owner_user_id::text and operation->'binding'->>'server_call_id'=server_call_id::text) is true),
 check((operation->'content'->>'object_id'=object_id::text) is true),
 check((operation->>'state' in ('pending','committed')) is true)
);
do $$ declare t text; begin
 foreach t in array array['analytics_turn_attempts','analytics_tool_calls','saved_view_ai_operations'] loop
 execute format('alter table agrelli_journey.%I owner to agrelli_fingerprint_owner',t);
 execute format('alter table agrelli_journey.%I enable row level security',t);
 execute format('alter table agrelli_journey.%I force row level security',t);
 execute format('revoke all on agrelli_journey.%I from public,anon,authenticated,service_role,agrelli_worker',t);
 execute format('drop policy if exists call_history_owner on agrelli_journey.%I',t);
 execute format('create policy call_history_owner on agrelli_journey.%I for all to agrelli_fingerprint_owner using(true) with check(true)',t);
 execute format('drop trigger if exists call_history_immutable on agrelli_journey.%I',t);
 execute format('create trigger call_history_immutable before update on agrelli_journey.%I for each row execute function agrelli_journey.reject_source_rewrite_v1()',t);
 end loop;
end $$;

create or replace function agrelli_journey.validate_tool_call_input_v1(p_org uuid,p_tool text,p_input jsonb) returns void
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare s jsonb; k text; n numeric;
begin
 if jsonb_typeof(p_input) is distinct from 'object' or octet_length(p_input::text)>250000 then raise exception 'invalid_query'; end if;
 if p_tool='analytics_execute' then
 if not(p_input ? 'query') or (p_input-'query')<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 perform agrelli_journey.saved_view_validate_v1(p_org,jsonb_build_object('action','create','definition',jsonb_build_object('kind','saved_view','contract_version','journey.saved-view.v1','name','Tool query','query',p_input->'query')));
 elsif p_tool='saved_view_proposal' then
 if jsonb_typeof(p_input->'operation') is distinct from 'string' or p_input->>'operation' not in ('update','revert')
 or not(p_input ?& array['operation','object_id','base_revision']) or jsonb_typeof(p_input->'object_id') is distinct from 'string'
 or (p_input->>'object_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 or jsonb_typeof(p_input->'base_revision') is distinct from 'number' then raise exception 'invalid_query'; end if;
 perform (p_input->>'object_id')::uuid;
 n:=(p_input->>'base_revision')::numeric;
 if n not between 1 and 9007199254740991 or n<>trunc(n) then raise exception 'invalid_query'; end if;
 if p_input->>'operation'='update' then
 if not(p_input ? 'definition') or (p_input-array['operation','object_id','base_revision','definition'])<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 perform agrelli_journey.saved_view_validate_v1(p_org,jsonb_build_object('action','create','definition',p_input->'definition'));
 else
 if not(p_input ? 'restore_revision') or (p_input-array['operation','object_id','base_revision','restore_revision'])<>'{}'::jsonb or jsonb_typeof(p_input->'restore_revision') is distinct from 'number' then raise exception 'invalid_query'; end if;
 n:=(p_input->>'restore_revision')::numeric;
 if n not between 1 and 9007199254740991 or n<>trunc(n) then raise exception 'invalid_query'; end if;
 end if;
 elsif p_tool in ('analytics_read_run','analytics_evidence') then
 if jsonb_typeof(p_input->'run_id') is distinct from 'string' or (p_input->>'run_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'invalid_query'; end if;
 perform (p_input->>'run_id')::uuid;
 if p_tool='analytics_read_run' then
 if (p_input-'run_id')<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 else
 if not(p_input ?& array['run_id','limit','selection','cursor']) or (p_input-array['run_id','limit','selection','cursor'])<>'{}'::jsonb
 or jsonb_typeof(p_input->'limit') is distinct from 'number' then raise exception 'invalid_query'; end if;
 n:=(p_input->>'limit')::numeric;
 if n not between 1 and 100 or n<>trunc(n) then raise exception 'invalid_query'; end if;
 if p_input->'cursor'<>'null'::jsonb and (jsonb_typeof(p_input->'cursor') is distinct from 'string' or p_input->>'cursor' !~ '^[a-zA-Z0-9_-]{1,512}$') then raise exception 'invalid_query'; end if;
 s:=p_input->'selection';
 if jsonb_typeof(s) is distinct from 'object' or jsonb_typeof(s->'kind') is distinct from 'string' then raise exception 'invalid_query'; end if;
 if s->>'kind'='all' then
 if (s-'kind')<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 elsif s->>'kind'='entry_page' then
 if not(s ? 'page') or (s-array['kind','page'])<>'{}'::jsonb or jsonb_typeof(s->'page') is distinct from 'object' or not(s->'page' ?& array['site_id','page_id','page_version_id']) or ((s->'page')-array['site_id','page_id','page_version_id'])<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 foreach k in array array['site_id','page_id','page_version_id'] loop
 if jsonb_typeof(s->'page'->k) is distinct from 'string' or s->'page'->>k !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'invalid_query'; end if;
 perform (s->'page'->>k)::uuid; end loop;
 elsif s->>'kind'='relation' then
 if not(s ? 'relation_id') or (s-array['kind','relation_id'])<>'{}'::jsonb or jsonb_typeof(s->'relation_id') is distinct from 'string' or length(s->>'relation_id')>256 or s->>'relation_id' !~ '^eventual_reach:[a-fA-F0-9/-]+:[a-fA-F0-9/-]+$' then raise exception 'invalid_query'; end if;
 elsif s->>'kind'='outcome' then
 if not(s ? 'state') or (s-array['kind','state'])<>'{}'::jsonb or jsonb_typeof(s->'state') is distinct from 'object' or not(s->'state' ?& array['maturity','reach']) or ((s->'state')-array['maturity','reach'])<>'{}'::jsonb
 or jsonb_typeof(s->'state'->'maturity') is distinct from 'string' or jsonb_typeof(s->'state'->'reach') is distinct from 'string'
 or s->'state'->>'maturity' not in ('open','matured') or s->'state'->>'reach' not in ('reached','not_observed','indeterminate') then raise exception 'invalid_query'; end if;
 else raise exception 'invalid_query'; end if;
 end if;
 else raise exception 'invalid_query'; end if;
end $$;

-- Private two-column transport: continuation is never part of the receipt DTO.
create or replace function agrelli_journey.analytics_claim_turn_attempt_v1(p_org uuid,p_actor uuid,p_session uuid,p_context uuid,p_turn uuid,p_question text) returns table(receipt jsonb,continuation text)
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype; a agrelli_journey.analytics_turn_attempts%rowtype; qdigest text; secret text:=null; outcome text:='replay';
begin
 if p_session is null or p_turn is null or p_question is null or length(p_question) not between 1 and 2000 or p_question<>btrim(p_question,E' \t\n\r') then raise exception 'invalid_query'; end if;
 qdigest:=encode(extensions.digest(convert_to(p_question,'UTF8'),'sha256'),'hex');
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for update;
 if c.context_run_id is null then raise exception 'not_found'; end if;
 select * into t from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for update;
 if t.turn_id is null then raise exception 'not_found'; end if;
 expiry:=least(expiry,c.expires_at,t.expires_at);
 if c.state<>'active' or expiry<=clock_timestamp() then raise exception 'run_expired'; end if;
 update agrelli_journey.analytics_conversation_turns set tool_coordination_revision=tool_coordination_revision+1 where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn;
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn;
 if a.id is not null then
 if a.question_digest is distinct from qdigest then raise exception 'operation_conflict'; end if;
 else
 if t.committed_revision is not null then raise exception 'operation_conflict'; end if;
 secret:=encode(extensions.gen_random_bytes(32),'hex');
 insert into agrelli_journey.analytics_turn_attempts(organization_id,actor_id,context_run_id,turn_id,question_digest,continuation_hash,issued_session_id,issued_at,expires_at)
 values(p_org,p_actor,p_context,p_turn,qdigest,encode(extensions.digest(convert_to(secret,'UTF8'),'sha256'),'hex'),p_session,clock_timestamp(),expiry) returning * into a;
 outcome:='fresh';
 end if;
 if least(a.expires_at,expiry)<=clock_timestamp() then raise exception 'run_expired'; end if;
 receipt:=jsonb_build_object('source','analytics_claim_turn_attempt_v1','outcome',outcome,'continuation',case outcome when 'fresh' then 'internal_only' else 'recovery_only' end,
 'question_digest',a.question_digest,'issued_at',agrelli_journey.retained_time_v1(a.issued_at),'expires_at',agrelli_journey.retained_time_v1(a.expires_at),'turn_expires_at',agrelli_journey.retained_time_v1(t.expires_at),
 'binding',jsonb_build_object('attempt_id',a.id,'organization_id',a.organization_id,'owner_user_id',a.actor_id,'issued_session_id',a.issued_session_id,'context_run_id',a.context_run_id,'turn_id',a.turn_id,'executor','journey_assistant','executor_version','journey.assistant.v1'));
 continuation:=secret;
 return next;
end $$;

create or replace function agrelli_journey.analytics_recover_turn_attempt_v1(p_org uuid,p_actor uuid,p_context uuid,p_turn uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare a agrelli_journey.analytics_turn_attempts%rowtype; calls jsonb;
begin
 if p_org is null or p_actor is null or p_context is null or p_turn is null then raise exception 'invalid_query'; end if;
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 -- Same conversation -> turn -> attempt order as issuer/purge; no live-run requirement.
 perform 1 from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for share;
 perform 1 from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for share;
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for share;
 if a.id is null then return jsonb_build_object('state','not_found','context_run_id',p_context,'turn_id',p_turn,'continuation','unavailable'); end if;
 select coalesce(jsonb_agg(jsonb_build_object('binding',jsonb_build_object('organization_id',r.organization_id,'owner_user_id',r.actor_id,'issued_session_id',r.issued_session_id,'context_run_id',r.context_run_id,'turn_id',r.turn_id,'server_call_id',r.id,'tool_slot',r.tool_slot,'executor','journey_assistant','executor_version','journey.assistant.v1'),'tool',r.tool,'input_digest',r.input_digest,'issued_at',agrelli_journey.retained_time_v1(r.issued_at)) order by r.tool_slot),'[]'::jsonb) into calls
 from agrelli_journey.analytics_tool_calls r where r.organization_id=p_org and r.actor_id=p_actor and r.context_run_id=p_context and r.turn_id=p_turn;
 return jsonb_build_object('state','recovery_only','question_digest',a.question_digest,'binding',jsonb_build_object('attempt_id',a.id,'organization_id',a.organization_id,'owner_user_id',a.actor_id,'issued_session_id',a.issued_session_id,'context_run_id',a.context_run_id,'turn_id',a.turn_id,'executor','journey_assistant','executor_version','journey.assistant.v1'),'calls',calls);
end $$;
create or replace function agrelli_journey.analytics_recover_turn_attempt_final_v1(p_org uuid,p_actor uuid,p_context uuid,p_turn uuid,p_expected jsonb) returns boolean
language sql security definer set search_path=pg_catalog,agrelli_journey as $$
 select agrelli_journey.analytics_recover_turn_attempt_v1(p_org,p_actor,p_context,p_turn) is not distinct from p_expected
$$;

-- Remove the preparatory signature: no bypass without original continuation.
drop function if exists agrelli_journey.analytics_issue_tool_call_v1(uuid,uuid,uuid,uuid,uuid,integer,text,jsonb);
create or replace function agrelli_journey.analytics_issue_tool_call_v1(p_org uuid,p_actor uuid,p_session uuid,p_context uuid,p_turn uuid,p_attempt uuid,p_continuation text,p_slot integer,p_tool text,p_input jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype; r agrelli_journey.analytics_tool_calls%rowtype; a agrelli_journey.analytics_turn_attempts%rowtype; outcome text:='replay'; answer jsonb;
begin
 if p_session is null or p_turn is null or p_slot is null or p_slot not between 0 and 23 then raise exception 'invalid_query'; end if;
 perform agrelli_journey.validate_tool_call_input_v1(p_org,p_tool,p_input);
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for update;
 if c.context_run_id is null then raise exception 'not_found'; end if;
 select * into t from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for update;
 if t.turn_id is null then raise exception 'not_found'; end if;
 if c.state<>'active' or least(expiry,c.expires_at,t.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for share;
 if a.id is null or a.id is distinct from p_attempt or a.issued_session_id is distinct from p_session or p_continuation is null
 or length(p_continuation)<>64 or p_continuation !~ '^[a-f0-9]{64}$'
 or a.continuation_hash is distinct from encode(extensions.digest(convert_to(p_continuation,'UTF8'),'sha256'),'hex') then raise exception 'forbidden'; end if;
 if a.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 -- A dedicated coordination write makes stale RR issuers fail without changing semantic revision/content.
 update agrelli_journey.analytics_conversation_turns set tool_coordination_revision=tool_coordination_revision+1 where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn;
 select * into r from agrelli_journey.analytics_tool_calls where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn and tool_slot=p_slot;
 if r.id is not null then
 if r.tool is distinct from p_tool or r.input is distinct from p_input or r.input_digest is distinct from encode(extensions.digest(convert_to(p_input::text,'UTF8'),'sha256'),'hex') then raise exception 'operation_conflict'; end if;
 else
 if t.committed_revision is not null or p_slot<>(select count(*) from agrelli_journey.analytics_tool_calls where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn) then raise exception 'operation_conflict'; end if;
 insert into agrelli_journey.analytics_tool_calls(organization_id,actor_id,context_run_id,turn_id,tool_slot,tool,input,input_digest,issued_session_id)
 values(p_org,p_actor,p_context,p_turn,p_slot,p_tool,p_input,encode(extensions.digest(convert_to(p_input::text,'UTF8'),'sha256'),'hex'),p_session) returning * into r;
 outcome:='fresh';
 end if;
 answer:=jsonb_build_object('source','analytics_issue_tool_call_v1','outcome',outcome,'continuation',case outcome when 'fresh' then 'same_request_only' else 'lookup_only' end,
 'issued_at',agrelli_journey.retained_time_v1(r.issued_at),'binding',jsonb_build_object('organization_id',r.organization_id,'owner_user_id',r.actor_id,'issued_session_id',r.issued_session_id,'context_run_id',r.context_run_id,'turn_id',r.turn_id,'server_call_id',r.id,'tool_slot',r.tool_slot,'executor','journey_assistant','executor_version','journey.assistant.v1'));
 if least(expiry,c.expires_at,t.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 return answer;
end $$;

create or replace function agrelli_journey.saved_view_version_read_v1(p_org uuid,p_actor uuid,p_object uuid,p_revision bigint) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare v agrelli_journey.saved_view_versions%rowtype;
begin
 if p_org is null or p_actor is null or p_object is null or p_revision is null or p_revision not between 1 and 9007199254740991 then raise exception 'invalid_query'; end if;
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 perform 1 from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=p_object for share;
 if not found then raise exception 'not_found'; end if;
 select * into v from agrelli_journey.saved_view_versions where organization_id=p_org and owner_user_id=p_actor and object_id=p_object and revision=p_revision for share;
 if v.object_id is null then raise exception 'not_found'; end if;
 if v.content_digest is distinct from encode(extensions.digest(convert_to(v.definition::text,'UTF8'),'sha256'),'hex') then raise exception 'unavailable'; end if;
 return jsonb_build_object('id',p_object,'organization_id',p_org,'owner_user_id',p_actor,'revision',p_revision,'definition',v.definition);
end $$;
create or replace function agrelli_journey.saved_view_version_final_v1(p_org uuid,p_actor uuid,p_object uuid,p_revision bigint,p_expected jsonb) returns boolean
language sql security definer set search_path=pg_catalog,agrelli_journey as $$
 select agrelli_journey.saved_view_version_read_v1(p_org,p_actor,p_object,p_revision) is not distinct from p_expected
$$;

create or replace function agrelli_journey.saved_view_ai_lookup_by_call_v1(p_org uuid,p_actor uuid,p_call uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare r agrelli_journey.saved_view_ai_operations%rowtype; o jsonb; receipt jsonb; version jsonb;
begin
 if p_org is null or p_actor is null or p_call is null then raise exception 'invalid_query'; end if;
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 -- No analytical locks: recovery does not require live run/turn/grant.
 select * into r from agrelli_journey.saved_view_ai_operations where organization_id=p_org and owner_user_id=p_actor and server_call_id=p_call;
 if r.id is null then return jsonb_build_object('state','not_found','server_call_id',p_call,'application','unavailable'); end if;
 perform 1 from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=r.object_id for share;
 if not found then return jsonb_build_object('state','not_found','server_call_id',p_call,'application','unavailable'); end if;
 select * into r from agrelli_journey.saved_view_ai_operations where organization_id=p_org and owner_user_id=p_actor and server_call_id=p_call for share;
 o:=r.operation; receipt:=o->'receipt';
 if r.content_digest is distinct from encode(extensions.digest(convert_to(o::text,'UTF8'),'sha256'),'hex')
 or o->>'operation_id' is distinct from r.id::text or o->'content'->>'object_id' is distinct from r.object_id::text
 or o->'binding'->>'organization_id' is distinct from p_org::text or o->'binding'->>'owner_user_id' is distinct from p_actor::text or o->'binding'->>'server_call_id' is distinct from p_call::text
 or o->>'channel' is distinct from 'saved_view_ai' or octet_length(o::text)>250000 then raise exception 'unavailable'; end if;
 if o->>'state'='pending' then
 if receipt is distinct from 'null'::jsonb then raise exception 'unavailable'; end if;
 return jsonb_build_object('state','pending','server_call_id',p_call,'application','unavailable','operation',o);
 end if;
 if o->>'state' is distinct from 'committed' or jsonb_typeof(receipt) is distinct from 'object'
 or receipt->>'operation_id' is distinct from r.id::text or receipt->>'object_id' is distinct from r.object_id::text
 or receipt->>'action' is distinct from o->'content'->>'operation' or receipt->'base_revision' is distinct from o->'content'->'base_revision'
 or receipt->'grant_id' is distinct from o->'selection'->'grant_id' or receipt->'manifest_id' is distinct from o->'selection'->'manifest_id' or receipt->'manifest_digest' is distinct from o->'selection'->'manifest_digest'
 or jsonb_typeof(receipt->'revision') is distinct from 'number' or (receipt->>'revision')::numeric<>(o->'content'->>'base_revision')::numeric+1 then raise exception 'unavailable'; end if;
 version:=agrelli_journey.saved_view_version_read_v1(p_org,p_actor,r.object_id,(receipt->>'revision')::bigint);
 if version->'definition' is distinct from o->'content'->'definition' then raise exception 'unavailable'; end if;
 return jsonb_build_object('state','committed','server_call_id',p_call,'application','unavailable','readback',jsonb_build_object('operation',o,'version',version));
end $$;
create or replace function agrelli_journey.saved_view_ai_lookup_final_v1(p_org uuid,p_actor uuid,p_call uuid,p_expected jsonb) returns boolean
language sql security definer set search_path=pg_catalog,agrelli_journey as $$
 select agrelli_journey.saved_view_ai_lookup_by_call_v1(p_org,p_actor,p_call) is not distinct from p_expected
$$;
create or replace function agrelli_journey.saved_view_ai_receipt_read_v1(p_org uuid,p_actor uuid,p_op uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare call_id uuid; answer jsonb;
begin
 select server_call_id into call_id from agrelli_journey.saved_view_ai_operations where organization_id=p_org and owner_user_id=p_actor and id=p_op;
 if call_id is null then raise exception 'not_found'; end if;
 answer:=agrelli_journey.saved_view_ai_lookup_by_call_v1(p_org,p_actor,call_id);
 if answer->>'state' is distinct from 'committed' then raise exception 'not_found'; end if;
 return answer->'readback';
end $$;

-- Final clocks after asynchronous canonical authorization; no secret/hash in gate output.
create or replace function agrelli_journey.check_turn_attempt_live_v1(p_org uuid,p_actor uuid,p_context uuid,p_turn uuid,p_attempt uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype; a agrelli_journey.analytics_turn_attempts%rowtype;
begin
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for share;
 select * into t from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for share;
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn and id=p_attempt for share;
 if c.context_run_id is null or t.turn_id is null or a.id is null then raise exception 'not_found'; end if;
 if c.state<>'active' or least(expiry,c.expires_at,t.expires_at,a.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 return true;
end $$;
create or replace function agrelli_journey.check_tool_call_live_v1(p_org uuid,p_actor uuid,p_session uuid,p_context uuid,p_turn uuid,p_attempt uuid,p_call uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare a agrelli_journey.analytics_turn_attempts%rowtype; r agrelli_journey.analytics_tool_calls%rowtype;
begin
 perform agrelli_journey.check_turn_attempt_live_v1(p_org,p_actor,p_context,p_turn,p_attempt);
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn and id=p_attempt;
 select * into r from agrelli_journey.analytics_tool_calls where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn and id=p_call for share;
 if r.id is null then raise exception 'not_found'; end if;
 if a.issued_session_id is distinct from p_session or r.issued_session_id is distinct from p_session then raise exception 'forbidden'; end if;
 if r.input_digest is distinct from encode(extensions.digest(convert_to(r.input::text,'UTF8'),'sha256'),'hex') then raise exception 'unavailable'; end if;
 -- Recheck clocks after the possible call lock wait.
 return agrelli_journey.check_turn_attempt_live_v1(p_org,p_actor,p_context,p_turn,p_attempt);
end $$;

-- On conversation expiry the existing purge clears turn content. Calls follow that
-- lifecycle via a trigger; no FK from operations can block analytical purge.
create or replace function agrelli_journey.purge_tool_calls_on_expiry_v1() returns trigger
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
begin
 if new.state='expired' then
 delete from agrelli_journey.analytics_tool_calls where organization_id=new.organization_id and actor_id=new.actor_id and context_run_id=new.context_run_id;
 delete from agrelli_journey.analytics_turn_attempts where organization_id=new.organization_id and actor_id=new.actor_id and context_run_id=new.context_run_id;
 end if;
 return new;
end $$;
drop trigger if exists purge_tool_calls_on_expiry on agrelli_journey.analytics_conversations;
create trigger purge_tool_calls_on_expiry after update of state on agrelli_journey.analytics_conversations for each row execute function agrelli_journey.purge_tool_calls_on_expiry_v1();

do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='agrelli_journey' and p.proname in ('check_turn_attempt_live_v1','check_tool_call_live_v1','analytics_claim_turn_attempt_v1','analytics_recover_turn_attempt_v1','analytics_recover_turn_attempt_final_v1','validate_tool_call_input_v1','analytics_issue_tool_call_v1','saved_view_version_read_v1','saved_view_version_final_v1','saved_view_ai_lookup_by_call_v1','saved_view_ai_lookup_final_v1','saved_view_ai_receipt_read_v1','purge_tool_calls_on_expiry_v1') loop
 execute format('alter function %s owner to agrelli_fingerprint_owner',f);
 execute format('revoke all on function %s from public,anon,authenticated,service_role,agrelli_worker',f);
 if f::text not like '%validate_tool_call_input_v1%' and f::text not like '%purge_tool_calls_on_expiry_v1%' then execute format('grant execute on function %s to agrelli_worker',f); end if;
 end loop;
end $$;
