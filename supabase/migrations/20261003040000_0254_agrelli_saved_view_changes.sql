-- T11-B: contrato M3 e aplicação privada. Fonte de manifesto nasce vazia.
-- Ordem: facts -> runs -> conversation -> capacity -> coord/grants/view/op.
-- Nenhum wiring de runtime, seed de manifesto ou concessão humana.
alter table agrelli_journey.analytics_turn_attempts add column if not exists m3_binding jsonb;
alter table agrelli_journey.analytics_tool_calls add column if not exists m3_binding jsonb;
alter table agrelli_journey.saved_view_ai_operations add column if not exists applied_transaction xid8;
alter table agrelli_journey.saved_view_ai_operations add column if not exists consumed_after bigint;

-- JSON.stringify para strings representáveis em UTF-8/PG. NUL e surrogate
-- isolado são recusados pelo ingresso TS antes do parâmetro PostgreSQL.
create or replace function agrelli_journey.m3_json_string_v1(p_text text) returns text
language sql immutable strict set search_path=pg_catalog as $$
 select to_json(p_text)::text
$$;
create or replace function agrelli_journey.m3_claim_binding_v1(p_question text,p_selection jsonb) returns jsonb
language plpgsql immutable set search_path=pg_catalog,agrelli_journey,extensions as $$
declare selection_text text; material text; n numeric; normalized jsonb;
begin
 if p_question is null or length(p_question) not between 1 and 2000
 or p_question<>btrim(p_question,E' \t\n\r\f'||chr(11)||chr(160)||chr(5760)||chr(8192)||chr(8193)||chr(8194)||chr(8195)||chr(8196)||chr(8197)||chr(8198)||chr(8199)||chr(8200)||chr(8201)||chr(8202)||chr(8232)||chr(8233)||chr(8239)||chr(8287)||chr(12288)||chr(65279))
 then raise exception 'invalid_query'; end if;
 -- JS limite conta unidades UTF-16, não apenas codepoints PostgreSQL.
 if (select sum(case when ascii(ch)>65535 then 2 else 1 end) from regexp_split_to_table(p_question,'') ch)>2000 then raise exception 'invalid_query'; end if;
 if p_selection='null'::jsonb then normalized:='null'::jsonb; selection_text:='null';
 else
 if jsonb_typeof(p_selection) is distinct from 'object' or not(p_selection ?& array['object_id','base_revision'])
 or (p_selection-array['object_id','base_revision'])<>'{}'::jsonb
 or jsonb_typeof(p_selection->'object_id') is distinct from 'string'
 or ((p_selection->>'object_id') !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' and lower(p_selection->>'object_id') not in ('00000000-0000-0000-0000-000000000000','ffffffff-ffff-ffff-ffff-ffffffffffff'))
 or jsonb_typeof(p_selection->'base_revision') is distinct from 'number' then raise exception 'invalid_query'; end if;
 n:=(p_selection->>'base_revision')::numeric;
 if n not between 1 and 9007199254740991 or n<>trunc(n) then raise exception 'invalid_query'; end if;
 normalized:=jsonb_build_object('object_id',(p_selection->>'object_id')::uuid,'base_revision',n::bigint);
 selection_text:='{"object_id":'||agrelli_journey.m3_json_string_v1(normalized->>'object_id')||',"base_revision":'||n::bigint::text||'}';
 end if;
 material:='{"contract_version":"journey.saved-view.m3.v1","protected_question":'||agrelli_journey.m3_json_string_v1(p_question)||',"selection":'||selection_text||'}';
 return jsonb_build_object('contract_version','journey.saved-view.m3.v1','selection',normalized,'intent_digest',encode(extensions.digest(convert_to(material,'UTF8'),'sha256'),'hex'));
end $$;

alter table agrelli_journey.analytics_tool_calls add column if not exists call_continuation_hash text;
alter table agrelli_journey.analytics_tool_calls drop constraint if exists analytics_tool_calls_tool_check;
alter table agrelli_journey.analytics_tool_calls add constraint analytics_tool_calls_tool_check check(tool in ('analytics_execute','analytics_read_run','analytics_evidence','saved_view_proposal','saved_view_change'));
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
 if a.m3_binding is not null then raise exception 'operation_conflict'; end if;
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
create or replace function agrelli_journey.analytics_claim_turn_attempt_v2(p_org uuid,p_actor uuid,p_session uuid,p_context uuid,p_turn uuid,p_question text,p_selection jsonb) returns table(receipt jsonb,continuation text)
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype; a agrelli_journey.analytics_turn_attempts%rowtype; qdigest text; secret text:=null; outcome text:='replay'; mb jsonb; head bigint;
begin
 if p_session is null or p_turn is null or p_question is null or length(p_question) not between 1 and 2000 or p_question<>btrim(p_question,E' \t\n\r') then raise exception 'invalid_query'; end if;
 mb:=agrelli_journey.m3_claim_binding_v1(p_question,p_selection);
 qdigest:=encode(extensions.digest(convert_to(p_question,'UTF8'),'sha256'),'hex');
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for update;
 if c.context_run_id is null then raise exception 'not_found'; end if;
 -- Descoberta imutável: conflito de binding precede qualquer interpretação de
 -- uma seleção alternativa. Ownership do alvo original ainda é relido abaixo.
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn;
 if a.id is not null and (a.m3_binding is distinct from mb or a.question_digest is distinct from qdigest) then raise exception 'operation_conflict'; end if;
 if mb->'selection'<>'null'::jsonb then
 perform agrelli_journey.saved_view_lock_v1(p_org,p_actor,(mb->'selection'->>'object_id')::uuid);
 select revision into head from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=(mb->'selection'->>'object_id')::uuid;
 if head is null then raise exception 'not_found'; end if;
 end if;
 select * into t from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for update;
 if t.turn_id is null then raise exception 'not_found'; end if;
 expiry:=least(expiry,c.expires_at,t.expires_at);
 if c.state<>'active' or expiry<=clock_timestamp() then raise exception 'run_expired'; end if;
 update agrelli_journey.analytics_conversation_turns set tool_coordination_revision=tool_coordination_revision+1 where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn;
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn;
 if a.id is not null then
 if a.m3_binding is distinct from mb or a.question_digest is distinct from qdigest then raise exception 'operation_conflict'; end if;
 else
 -- Somente uma emissão realmente nova depende da revisão atual selecionada.
 if mb->'selection'<>'null'::jsonb and head<>(mb->'selection'->>'base_revision')::bigint then raise exception 'version_conflict'; end if;
 if t.committed_revision is not null then raise exception 'operation_conflict'; end if;
 secret:=encode(extensions.gen_random_bytes(32),'hex');
 insert into agrelli_journey.analytics_turn_attempts(organization_id,actor_id,context_run_id,turn_id,question_digest,continuation_hash,issued_session_id,issued_at,expires_at,m3_binding)
 values(p_org,p_actor,p_context,p_turn,qdigest,encode(extensions.digest(convert_to(secret,'UTF8'),'sha256'),'hex'),p_session,clock_timestamp(),expiry,mb) returning * into a;
 outcome:='fresh';
 end if;
 if least(a.expires_at,expiry)<=clock_timestamp() then raise exception 'run_expired'; end if;
 receipt:=jsonb_build_object('source','analytics_claim_turn_attempt_v2','outcome',outcome,'continuation',case outcome when 'fresh' then 'internal_only' else 'recovery_only' end,
 'm3_binding',a.m3_binding,'question_digest',a.question_digest,'issued_at',agrelli_journey.retained_time_v1(a.issued_at),'expires_at',agrelli_journey.retained_time_v1(a.expires_at),'turn_expires_at',agrelli_journey.retained_time_v1(t.expires_at),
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
 if a.m3_binding is not null then raise exception 'operation_conflict'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('binding',jsonb_build_object('organization_id',r.organization_id,'owner_user_id',r.actor_id,'issued_session_id',r.issued_session_id,'context_run_id',r.context_run_id,'turn_id',r.turn_id,'server_call_id',r.id,'tool_slot',r.tool_slot,'executor','journey_assistant','executor_version','journey.assistant.v1'),'tool',r.tool,'input_digest',r.input_digest,'issued_at',agrelli_journey.retained_time_v1(r.issued_at)) order by r.tool_slot),'[]'::jsonb) into calls
 from agrelli_journey.analytics_tool_calls r where r.organization_id=p_org and r.actor_id=p_actor and r.context_run_id=p_context and r.turn_id=p_turn;
 return jsonb_build_object('state','recovery_only','question_digest',a.question_digest,'binding',jsonb_build_object('attempt_id',a.id,'organization_id',a.organization_id,'owner_user_id',a.actor_id,'issued_session_id',a.issued_session_id,'context_run_id',a.context_run_id,'turn_id',a.turn_id,'executor','journey_assistant','executor_version','journey.assistant.v1'),'calls',calls);
end $$;
create or replace function agrelli_journey.analytics_recover_turn_attempt_v2(p_org uuid,p_actor uuid,p_context uuid,p_turn uuid) returns jsonb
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
 if a.m3_binding is null then raise exception 'operation_conflict'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('binding',jsonb_build_object('organization_id',r.organization_id,'owner_user_id',r.actor_id,'issued_session_id',r.issued_session_id,'context_run_id',r.context_run_id,'turn_id',r.turn_id,'server_call_id',r.id,'tool_slot',r.tool_slot,'executor','journey_assistant','executor_version','journey.assistant.v1'),'tool',r.tool,'input_digest',r.input_digest,'issued_at',agrelli_journey.retained_time_v1(r.issued_at)) order by r.tool_slot),'[]'::jsonb) into calls
 from agrelli_journey.analytics_tool_calls r where r.organization_id=p_org and r.actor_id=p_actor and r.context_run_id=p_context and r.turn_id=p_turn;
 return jsonb_build_object('state','recovery_only','m3_binding',a.m3_binding,'question_digest',a.question_digest,'binding',jsonb_build_object('attempt_id',a.id,'organization_id',a.organization_id,'owner_user_id',a.actor_id,'issued_session_id',a.issued_session_id,'context_run_id',a.context_run_id,'turn_id',a.turn_id,'executor','journey_assistant','executor_version','journey.assistant.v1'),'calls',calls);
end $$;

create or replace function agrelli_journey.analytics_recover_turn_attempt_final_v2(p_org uuid,p_actor uuid,p_context uuid,p_turn uuid,p_expected jsonb) returns boolean
language sql security definer set search_path=pg_catalog,agrelli_journey as $$
 select agrelli_journey.analytics_recover_turn_attempt_v2(p_org,p_actor,p_context,p_turn) is not distinct from p_expected
$$;
create or replace function agrelli_journey.validate_tool_call_input_v2(p_org uuid,p_tool text,p_input jsonb,p_binding jsonb) returns void
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
begin
 if p_tool in ('saved_view_proposal','saved_view_change') then
 if p_binding->'selection' is null or p_binding->'selection'='null'::jsonb then raise exception 'selection_required'; end if;
 if jsonb_typeof(p_input) is distinct from 'object' or p_input ?| array['object_id','base_revision'] then raise exception 'invalid_query'; end if;
 perform agrelli_journey.validate_tool_call_input_v1(p_org,'saved_view_proposal',p_input || (p_binding->'selection'));
 else perform agrelli_journey.validate_tool_call_input_v1(p_org,p_tool,p_input);
 end if;
end $$;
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
 if a.m3_binding is not null then raise exception 'operation_conflict'; end if;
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
 if least(expiry,c.expires_at,t.expires_at,a.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 return answer;
end $$;
create or replace function agrelli_journey.analytics_issue_tool_call_v2(p_org uuid,p_actor uuid,p_session uuid,p_context uuid,p_turn uuid,p_attempt uuid,p_continuation text,p_slot integer,p_tool text,p_input jsonb) returns table(receipt jsonb,call_continuation text)
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare expiry timestamptz; c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype; r agrelli_journey.analytics_tool_calls%rowtype; a agrelli_journey.analytics_turn_attempts%rowtype; outcome text:='replay'; answer jsonb; secret text:=null;
begin
 if p_session is null or p_turn is null or p_slot is null or p_slot not between 0 and 23 then raise exception 'invalid_query'; end if;

 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,p_context,'{}');
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=p_context for update;
 if c.context_run_id is null then raise exception 'not_found'; end if;
 select * into t from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for update;
 if t.turn_id is null then raise exception 'not_found'; end if;
 if c.state<>'active' or least(expiry,c.expires_at,t.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and context_run_id=p_context and turn_id=p_turn for share;
 if a.m3_binding is null then raise exception 'operation_conflict'; end if;
 perform agrelli_journey.validate_tool_call_input_v2(p_org,p_tool,p_input,a.m3_binding);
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
 secret:=encode(extensions.gen_random_bytes(32),'hex');
 insert into agrelli_journey.analytics_tool_calls(organization_id,actor_id,context_run_id,turn_id,tool_slot,tool,input,input_digest,issued_session_id,m3_binding,call_continuation_hash)
 values(p_org,p_actor,p_context,p_turn,p_slot,p_tool,p_input,encode(extensions.digest(convert_to(p_input::text,'UTF8'),'sha256'),'hex'),p_session,a.m3_binding,encode(extensions.digest(convert_to(secret,'UTF8'),'sha256'),'hex')) returning * into r;
 outcome:='fresh';
 end if;
 answer:=jsonb_build_object('source','analytics_issue_tool_call_v2','outcome',outcome,'continuation',case outcome when 'fresh' then 'same_request_only' else 'lookup_only' end,
 'issued_at',agrelli_journey.retained_time_v1(r.issued_at),'binding',jsonb_build_object('organization_id',r.organization_id,'owner_user_id',r.actor_id,'issued_session_id',r.issued_session_id,'context_run_id',r.context_run_id,'turn_id',r.turn_id,'server_call_id',r.id,'tool_slot',r.tool_slot,'executor','journey_assistant','executor_version','journey.assistant.v1'));
 if least(expiry,c.expires_at,t.expires_at,a.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 receipt:=answer; call_continuation:=secret; return next;
end $$;

create table if not exists agrelli_journey.saved_view_effective_manifests (
 organization_id uuid not null references public.organizations(id) on delete restrict,
 id uuid not null default gen_random_uuid(), executor text not null check(executor='journey_assistant'),
 executor_version text not null check(executor_version='journey.assistant.v1'),
 configuration_version text not null check(configuration_version ~ '^[a-zA-Z0-9_.-]{1,128}$'),
 manifest_version text not null check(manifest_version ~ '^[a-zA-Z0-9_.-]{1,128}$'),
 contract_version text not null check(contract_version='journey.saved-view.v1'),
 versions jsonb not null check(jsonb_typeof(versions)='object'),
 operations text[] not null check(cardinality(operations) between 1 and 2 and operations <@ array['update','revert']::text[]),
 primary key(organization_id,executor,executor_version,configuration_version),unique(id)
);
alter table agrelli_journey.saved_view_effective_manifests owner to agrelli_fingerprint_owner;
alter table agrelli_journey.saved_view_effective_manifests enable row level security;
alter table agrelli_journey.saved_view_effective_manifests force row level security;
revoke all on agrelli_journey.saved_view_effective_manifests from public,anon,authenticated,service_role,agrelli_worker;
drop policy if exists manifest_owner on agrelli_journey.saved_view_effective_manifests;
create policy manifest_owner on agrelli_journey.saved_view_effective_manifests for all to agrelli_fingerprint_owner using(true) with check(true);
-- Owner-only manutenção também coordena capacity. Nunca concedida ao worker.
create or replace function agrelli_journey.saved_view_manifest_put_v1(p_org uuid,p_configuration text,p_manifest_version text,p_versions jsonb,p_operations text[]) returns uuid
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare answer uuid;
begin
 perform agrelli_journey.saved_view_lock_v1(p_org,p_org,null);
 insert into agrelli_journey.saved_view_effective_manifests(organization_id,executor,executor_version,configuration_version,manifest_version,contract_version,versions,operations)
 values(p_org,'journey_assistant','journey.assistant.v1',p_configuration,p_manifest_version,'journey.saved-view.v1',p_versions,p_operations)
 on conflict(organization_id,executor,executor_version,configuration_version) do update
 set id=gen_random_uuid(),manifest_version=excluded.manifest_version,versions=excluded.versions,operations=excluded.operations returning id into answer;
 return answer;
end $$;
create or replace function agrelli_journey.saved_view_manifest_remove_v1(p_org uuid,p_configuration text) returns void
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
begin
 perform agrelli_journey.saved_view_lock_v1(p_org,p_org,null);
 delete from agrelli_journey.saved_view_effective_manifests where organization_id=p_org and configuration_version=p_configuration;
end $$;

create or replace function agrelli_journey.m3_stable_json_v1(p_value jsonb) returns text
language plpgsql immutable strict set search_path=pg_catalog,agrelli_journey as $$
declare answer text;
begin
 if jsonb_typeof(p_value)='object' then
 select '{'||coalesce(string_agg(to_json(key)::text||':'||agrelli_journey.m3_stable_json_v1(value),',' order by key collate "C"),'')||'}' into answer from jsonb_each(p_value);
 elsif jsonb_typeof(p_value)='array' then
 select '['||coalesce(string_agg(agrelli_journey.m3_stable_json_v1(value),',' order by n),'')||']' into answer from jsonb_array_elements(p_value) with ordinality a(value,n);
 else answer:=p_value::text;
 end if;
 return answer;
end $$;
create or replace function agrelli_journey.m3_query_digest_v1(p_query jsonb) returns text
language plpgsql immutable strict set search_path=pg_catalog,agrelli_journey,extensions as $$
declare q jsonb:=p_query;
begin
 q:=jsonb_set(q,'{as_of}',to_jsonb(agrelli_journey.retained_time_v1((q->>'as_of')::timestamptz)));
 q:=jsonb_set(q,'{cohort,from}',to_jsonb(agrelli_journey.retained_time_v1((q->'cohort'->>'from')::timestamptz)));
 q:=jsonb_set(q,'{cohort,to}',to_jsonb(agrelli_journey.retained_time_v1((q->'cohort'->>'to')::timestamptz)));
 return encode(extensions.digest(convert_to(agrelli_journey.m3_stable_json_v1(q),'UTF8'),'sha256'),'hex');
end $$;

-- Apenas leitura; não autoriza executar novamente o efeito encontrado.
create or replace function agrelli_journey.saved_view_changed_artifact_v2(p_org uuid,p_actor uuid,p_call uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare history jsonb; o jsonb; receipt jsonb; before_v jsonb; after_v jsonb; fields jsonb:='[]';
begin
 history:=agrelli_journey.saved_view_ai_lookup_by_call_v1(p_org,p_actor,p_call);
 if history->>'state' is distinct from 'committed' then raise exception 'not_found'; end if;
 o:=history->'readback'->'operation'; receipt:=o->'receipt';
 before_v:=agrelli_journey.saved_view_version_read_v1(p_org,p_actor,(receipt->>'object_id')::uuid,(receipt->>'base_revision')::bigint);
 after_v:=history->'readback'->'version';
 if before_v->'definition'->'name' is distinct from after_v->'definition'->'name' then fields:=fields||'"name"'::jsonb; end if;
 if before_v->'definition'->'query' is distinct from after_v->'definition'->'query' then fields:=fields||'"query"'::jsonb; end if;
 if fields='[]'::jsonb then raise exception 'unavailable'; end if;
 return jsonb_build_object('contract_version','journey.saved-view.m3.v1','kind','changed',
 'receipt',(receipt-array['grant_id','manifest_id','manifest_digest'])||jsonb_build_object('restore_revision',coalesce(o->'content'->'restore_revision','null'::jsonb)),
 'diff',jsonb_build_object('before',jsonb_build_object('object_id',before_v->'id','revision',before_v->'revision','definition',before_v->'definition'),
 'after',jsonb_build_object('object_id',after_v->'id','revision',after_v->'revision','definition',after_v->'definition'),'changed_fields',fields));
end $$;

-- Helper owner-only: valida o caminho fresh e adquire todos os locks antes de
-- retornar. Segredos são argumentos privados, nunca parte do JSON retornado.
create or replace function agrelli_journey.saved_view_change_context_v2(p_org uuid,p_actor uuid,p_session uuid,p_attempt uuid,p_attempt_continuation text,p_call uuid,p_call_continuation text,p_preview uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare a agrelli_journey.analytics_turn_attempts%rowtype; r agrelli_journey.analytics_tool_calls%rowtype;
 c agrelli_journey.analytics_conversations%rowtype; t agrelli_journey.analytics_conversation_turns%rowtype;
 v agrelli_journey.saved_views%rowtype; d jsonb; expiry timestamptz; old_definition jsonb;
begin
 -- Descoberta sem locks, sempre revalidada após a ordem global.
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and id=p_attempt;
 if a.id is null then raise exception 'not_found'; end if;
 expiry:=agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,a.context_run_id,case when p_preview is null then '{}'::uuid[] else array[p_preview] end);
 select * into c from agrelli_journey.analytics_conversations where organization_id=p_org and actor_id=p_actor and context_run_id=a.context_run_id for update;
 if c.context_run_id is null then raise exception 'not_found'; end if;
 if a.m3_binding is null or a.m3_binding->'selection'='null'::jsonb then raise exception 'selection_required'; end if;
 perform agrelli_journey.saved_view_lock_v1(p_org,p_actor,(a.m3_binding->'selection'->>'object_id')::uuid);
 select * into t from agrelli_journey.analytics_conversation_turns where organization_id=p_org and actor_id=p_actor and context_run_id=a.context_run_id and turn_id=a.turn_id for share;
 select * into a from agrelli_journey.analytics_turn_attempts where organization_id=p_org and actor_id=p_actor and id=p_attempt for share;
 select * into r from agrelli_journey.analytics_tool_calls where organization_id=p_org and actor_id=p_actor and id=p_call for share;
 if a.id is null or t.turn_id is null or r.id is null then raise exception 'not_found'; end if;
 -- Uma chamada sem efeito committed não continua depois do fechamento do turno.
 if t.committed_revision is not null then raise exception 'operation_conflict'; end if;
 if c.state<>'active' or least(expiry,c.expires_at,t.expires_at,a.expires_at)<=clock_timestamp() then raise exception 'run_expired'; end if;
 if p_session is null or a.issued_session_id is distinct from p_session or r.issued_session_id is distinct from p_session
 or r.context_run_id is distinct from a.context_run_id or r.turn_id is distinct from a.turn_id or r.m3_binding is distinct from a.m3_binding
 or r.tool is distinct from 'saved_view_change'
 or p_attempt_continuation is null or p_attempt_continuation !~ '^[a-f0-9]{64}$'
 or p_call_continuation is null or p_call_continuation !~ '^[a-f0-9]{64}$'
 or a.continuation_hash is distinct from encode(extensions.digest(convert_to(p_attempt_continuation,'UTF8'),'sha256'),'hex')
 or r.call_continuation_hash is distinct from encode(extensions.digest(convert_to(p_call_continuation,'UTF8'),'sha256'),'hex') then raise exception 'forbidden'; end if;
 if r.input_digest is distinct from encode(extensions.digest(convert_to(r.input::text,'UTF8'),'sha256'),'hex') then raise exception 'unavailable'; end if;
 perform agrelli_journey.validate_tool_call_input_v2(p_org,r.tool,r.input,a.m3_binding);
 select * into v from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=(a.m3_binding->'selection'->>'object_id')::uuid;
 if v.id is null then raise exception 'not_found'; end if;
 old_definition:=agrelli_journey.saved_view_version_read_v1(p_org,p_actor,v.id,v.revision)->'definition';
 if r.input->>'operation'='update' then d:=r.input->'definition';
 else
 if (r.input->>'restore_revision')::bigint>=(a.m3_binding->'selection'->>'base_revision')::bigint then raise exception 'invalid_query'; end if;
 d:=agrelli_journey.saved_view_version_read_v1(p_org,p_actor,v.id,(r.input->>'restore_revision')::bigint)->'definition';
 end if;
 perform agrelli_journey.saved_view_validate_v1(p_org,jsonb_build_object('action','create','definition',d));
 return jsonb_build_object('selection',a.m3_binding->'selection','current_revision',v.revision,'current_definition',old_definition,'definition',d,'input',r.input,
 'issued_at',agrelli_journey.retained_time_v1(r.issued_at),'binding',jsonb_build_object('organization_id',p_org,'owner_user_id',p_actor,'issued_session_id',r.issued_session_id,'context_run_id',r.context_run_id,'turn_id',r.turn_id,'server_call_id',r.id,'tool_slot',r.tool_slot,'executor','journey_assistant','executor_version','journey.assistant.v1'));
end $$;

create or replace function agrelli_journey.saved_view_change_v2(p_org uuid,p_actor uuid,p_session uuid,p_attempt uuid,p_attempt_continuation text,p_call uuid,p_call_continuation text,p_preview uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare old_op agrelli_journey.saved_view_ai_operations%rowtype; x jsonb; d jsonb; cfg jsonb; ctx jsonb; run jsonb;
 m agrelli_journey.saved_view_effective_manifests%rowtype; g agrelli_journey.saved_view_grants%rowtype;
 target uuid; base bigint; op_id uuid; manifest_digest text; n bigint; receipt jsonb; candidate jsonb; operation jsonb; stamp timestamptz;
begin
 select * into old_op from agrelli_journey.saved_view_ai_operations where organization_id=p_org and owner_user_id=p_actor and server_call_id=p_call;
 if old_op.id is not null then
 if old_op.operation->>'state' is distinct from 'committed' then raise exception 'unavailable'; end if;
 return agrelli_journey.saved_view_changed_artifact_v2(p_org,p_actor,p_call);
 end if;
 x:=agrelli_journey.saved_view_change_context_v2(p_org,p_actor,p_session,p_attempt,p_attempt_continuation,p_call,p_call_continuation,p_preview);
 target:=(x->'selection'->>'object_id')::uuid; base:=(x->'selection'->>'base_revision')::bigint; d:=x->'definition';
 if (x->>'current_revision')::bigint<>base then raise exception 'version_conflict'; end if;
 if d=x->'current_definition' then
 return jsonb_build_object('contract_version','journey.saved-view.m3.v1','kind','no_change','selection',x->'selection','current',jsonb_build_object('object_id',target,'revision',base,'definition',d),'grant','not_evaluated','quota','not_consumed');
 end if;
 if base=9007199254740991 then raise exception 'limit_exceeded'; end if;
 if p_preview is null then raise exception 'unavailable'; end if;
 ctx:=agrelli_journey.read_run_context_v1(p_org,p_preview); run:=ctx->'result'->'run'; cfg:=ctx->'configuration';
 if agrelli_journey.m3_query_digest_v1(run->'query') is distinct from agrelli_journey.m3_query_digest_v1(d->'query') then raise exception 'preview_mismatch'; end if;
 select * into m from agrelli_journey.saved_view_effective_manifests where organization_id=p_org and executor='journey_assistant' and executor_version='journey.assistant.v1' and configuration_version=cfg->>'configuration_version' for share;
 if m.id is null or m.versions is distinct from run->'versions' or not((x->'input'->>'operation')=any(m.operations)) then raise exception 'unavailable'; end if;
 manifest_digest:=encode(extensions.digest(convert_to(to_jsonb(m)::text,'UTF8'),'sha256'),'hex');
 -- Elegibilidade estrutural/temporal não exclui quota esgotada: nenhuma seleção
 -- silenciosa de outro grant mais permissivo quando há ambiguidade.
 select count(*) into n from agrelli_journey.saved_view_grants where organization_id=p_org and owner_user_id=p_actor and object_id=target
 and executor=m.executor and executor_version=m.executor_version and revoked_at is null and valid_from<=clock_timestamp() and valid_until>clock_timestamp() and (x->'input'->>'operation')=any(operations);
 if n>1 then raise exception 'grant_ambiguous'; elsif n=0 then raise exception 'forbidden'; end if;
 select * into g from agrelli_journey.saved_view_grants where organization_id=p_org and owner_user_id=p_actor and object_id=target
 and executor=m.executor and executor_version=m.executor_version and revoked_at is null and valid_from<=clock_timestamp() and valid_until>clock_timestamp() and (x->'input'->>'operation')=any(operations);
 if g.consumed>=g.max_applications then raise exception 'limit_exceeded'; end if;
 op_id:=gen_random_uuid(); stamp:=clock_timestamp();
 candidate:=jsonb_build_object('operation',x->'input'->'operation','object_id',target,'base_revision',base,'definition',d,'preview',jsonb_build_object('run_id',p_preview,'result_digest',run->>'result_digest','query_digest',agrelli_journey.m3_query_digest_v1(d->'query'),'configuration_version',cfg->>'configuration_version','context_run_id',x->'binding'->'context_run_id','turn_id',x->'binding'->'turn_id'));
 if x->'input'->>'operation'='revert' then candidate:=candidate||jsonb_build_object('restore_revision',x->'input'->'restore_revision'); end if;
 receipt:=jsonb_build_object('operation_id',op_id,'object_id',target,'action',x->'input'->'operation','base_revision',base,'revision',base+1,'grant_id',g.id,'manifest_id',m.id,'manifest_digest',manifest_digest,'committed_at',agrelli_journey.retained_time_v1(stamp));
 operation:=jsonb_build_object('channel','saved_view_ai','operation_id',op_id,'binding',x->'binding','content',candidate,'selection',jsonb_build_object('grant_id',g.id,'manifest_id',m.id,'manifest_digest',manifest_digest),'issued_at',x->'issued_at','state','committed','receipt',receipt);
 if octet_length(operation::text)>250000 then raise exception 'limit_exceeded'; end if;
 insert into agrelli_journey.saved_view_versions(organization_id,owner_user_id,object_id,revision,definition,content_digest,operation_id,actor_session_id,created_at)
 values(p_org,p_actor,target,base+1,d,encode(extensions.digest(convert_to(d::text,'UTF8'),'sha256'),'hex'),op_id,p_session,stamp);
 update agrelli_journey.saved_views set revision=base+1 where organization_id=p_org and owner_user_id=p_actor and id=target and revision=base;
 if not found then raise exception 'version_conflict'; end if;
 update agrelli_journey.saved_view_grants set consumed=consumed+1 where organization_id=p_org and owner_user_id=p_actor and object_id=target and id=g.id;
 insert into agrelli_journey.saved_view_ai_operations(organization_id,owner_user_id,object_id,id,server_call_id,operation,content_digest,applied_transaction,consumed_after)
 values(p_org,p_actor,target,op_id,p_call,operation,encode(extensions.digest(convert_to(operation::text,'UTF8'),'sha256'),'hex'),pg_current_xact_id(),g.consumed+1);
 return agrelli_journey.saved_view_changed_artifact_v2(p_org,p_actor,p_call);
end $$;

create or replace function agrelli_journey.saved_view_change_final_v2(p_org uuid,p_actor uuid,p_session uuid,p_attempt uuid,p_attempt_continuation text,p_call uuid,p_call_continuation text,p_preview uuid,p_expected jsonb) returns boolean
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare o agrelli_journey.saved_view_ai_operations%rowtype; x jsonb; answer jsonb; m agrelli_journey.saved_view_effective_manifests%rowtype; g agrelli_journey.saved_view_grants%rowtype; n bigint;
begin
 select * into o from agrelli_journey.saved_view_ai_operations where organization_id=p_org and owner_user_id=p_actor and server_call_id=p_call;
 if o.id is not null and o.applied_transaction is distinct from pg_current_xact_id() then
 -- Replay é apenas leitura pessoal, depois da autoridade humana atual no adapter.
 return agrelli_journey.saved_view_changed_artifact_v2(p_org,p_actor,p_call) is not distinct from p_expected;
 end if;
 x:=agrelli_journey.saved_view_change_context_v2(p_org,p_actor,p_session,p_attempt,p_attempt_continuation,p_call,p_call_continuation,p_preview);
 if o.id is null then
 -- Não confiamos em kind no caller; recalculamos no-op com a mesma chamada.
 if x->'current_revision' is distinct from x->'selection'->'base_revision' then raise exception 'version_conflict'; end if;
 if x->'definition' is distinct from x->'current_definition' then raise exception 'unavailable'; end if;
 answer:=jsonb_build_object('contract_version','journey.saved-view.m3.v1','kind','no_change','selection',x->'selection','current',jsonb_build_object('object_id',x->'selection'->'object_id','revision',x->'current_revision','definition',x->'definition'),'grant','not_evaluated','quota','not_consumed');
 perform agrelli_journey.check_tool_call_live_v1(p_org,p_actor,p_session,(x->'binding'->>'context_run_id')::uuid,(x->'binding'->>'turn_id')::uuid,p_attempt,p_call);
 return answer is not distinct from p_expected;
 end if;
 if o.operation->'content'->'definition' is distinct from x->'definition' or (x->>'current_revision')::bigint<>(o.operation->'receipt'->>'revision')::bigint
 or o.operation->'content'->'preview'->>'run_id' is distinct from p_preview::text then raise exception 'unavailable'; end if;
 select * into m from agrelli_journey.saved_view_effective_manifests where organization_id=p_org and id=(o.operation->'selection'->>'manifest_id')::uuid for share;
 if m.id is null or encode(extensions.digest(convert_to(to_jsonb(m)::text,'UTF8'),'sha256'),'hex') is distinct from o.operation->'selection'->>'manifest_digest' then raise exception 'unavailable'; end if;
 select count(*) into n from agrelli_journey.saved_view_grants where organization_id=p_org and owner_user_id=p_actor and object_id=o.object_id
 and executor=m.executor and executor_version=m.executor_version and revoked_at is null and valid_from<=clock_timestamp() and valid_until>clock_timestamp() and (o.operation->'content'->>'operation')=any(operations);
 if n>1 then raise exception 'grant_ambiguous'; elsif n=0 then raise exception 'forbidden'; end if;
 select * into g from agrelli_journey.saved_view_grants where organization_id=p_org and owner_user_id=p_actor and object_id=o.object_id and id=(o.operation->'selection'->>'grant_id')::uuid;
 if g.id is null or g.revoked_at is not null or g.valid_from>clock_timestamp() or g.valid_until<=clock_timestamp() then raise exception 'forbidden'; end if;
 -- A última unidade é válida: o incremento já aconteceu nesta transação.
 if g.consumed is distinct from o.consumed_after or g.consumed>g.max_applications then raise exception 'limit_exceeded'; end if;
 answer:=agrelli_journey.saved_view_changed_artifact_v2(p_org,p_actor,p_call);
 perform agrelli_journey.check_tool_call_live_v1(p_org,p_actor,p_session,(x->'binding'->>'context_run_id')::uuid,(x->'binding'->>'turn_id')::uuid,p_attempt,p_call);
 perform agrelli_journey.lock_conversation_runs_v1(p_org,p_actor,(x->'binding'->>'context_run_id')::uuid,array[p_preview]);
 return answer is not distinct from p_expected;
end $$;

create or replace function agrelli_journey.saved_view_committed_history_v2(p_org uuid,p_actor uuid,p_object uuid,p_limit integer,p_after bigint) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare r record; items jsonb:='[]'; total integer:=0; last_revision bigint; more boolean:=false; answer jsonb;
begin
 if p_limit is null or p_limit not between 1 and 50 or (p_after is not null and p_after not between 1 and 9007199254740991) then raise exception 'invalid_query'; end if;
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 perform 1 from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=p_object for share;
 if not found then raise exception 'not_found'; end if;
 for r in select server_call_id,(operation->'receipt'->>'revision')::bigint revision from agrelli_journey.saved_view_ai_operations
 where organization_id=p_org and owner_user_id=p_actor and object_id=p_object and operation->>'state'='committed'
 and (p_after is null or (operation->'receipt'->>'revision')::bigint>p_after)
 order by (operation->'receipt'->>'revision')::bigint limit p_limit+1 loop
 if total=p_limit then more:=true; exit; end if;
 items:=items||jsonb_build_array(agrelli_journey.saved_view_changed_artifact_v2(p_org,p_actor,r.server_call_id)); total:=total+1; last_revision:=r.revision;
 end loop;
 answer:=jsonb_build_object('contract_version','journey.saved-view.m3.v1','view','committed','object_id',p_object,'items',items,'next_after_revision',case when more then last_revision else null end);
 if octet_length(answer::text)>250000 then raise exception 'limit_exceeded'; end if;
 return answer;
end $$;
create or replace function agrelli_journey.saved_view_committed_history_final_v2(p_org uuid,p_actor uuid,p_object uuid,p_limit integer,p_after bigint,p_expected jsonb) returns boolean
language sql security definer set search_path=pg_catalog,agrelli_journey as $$
 select agrelli_journey.saved_view_committed_history_v2(p_org,p_actor,p_object,p_limit,p_after) is not distinct from p_expected
$$;

-- ACL explícita. Helpers e manutenção de manifesto nunca são capacidades worker.
do $$ declare f regprocedure; n text; begin
 for f,n in select p.oid::regprocedure,p.proname from pg_proc p join pg_namespace ns on ns.oid=p.pronamespace where ns.nspname='agrelli_journey' and p.proname in (
 'm3_json_string_v1','m3_claim_binding_v1','m3_stable_json_v1','m3_query_digest_v1','validate_tool_call_input_v2',
 'analytics_claim_turn_attempt_v1','analytics_claim_turn_attempt_v2','analytics_recover_turn_attempt_v1','analytics_recover_turn_attempt_v2','analytics_recover_turn_attempt_final_v2','analytics_issue_tool_call_v1','analytics_issue_tool_call_v2',
 'saved_view_manifest_put_v1','saved_view_manifest_remove_v1','saved_view_change_context_v2','saved_view_change_v2','saved_view_change_final_v2','saved_view_changed_artifact_v2','saved_view_committed_history_v2','saved_view_committed_history_final_v2') loop
 execute format('alter function %s owner to agrelli_fingerprint_owner',f);
 execute format('revoke all on function %s from public,anon,authenticated,service_role,agrelli_worker',f);
 if n in ('analytics_claim_turn_attempt_v1','analytics_claim_turn_attempt_v2','analytics_recover_turn_attempt_v1','analytics_recover_turn_attempt_v2','analytics_recover_turn_attempt_final_v2','analytics_issue_tool_call_v1','analytics_issue_tool_call_v2','saved_view_change_v2','saved_view_change_final_v2','saved_view_changed_artifact_v2','saved_view_committed_history_v2','saved_view_committed_history_final_v2') then execute format('grant execute on function %s to agrelli_worker',f); end if;
 end loop;
end $$;
