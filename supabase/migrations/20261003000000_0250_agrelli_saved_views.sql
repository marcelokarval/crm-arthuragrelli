-- T11 human-only private persistence. No seeds, AI apply, scheduled work or analytical retention links.
create table if not exists agrelli_journey.saved_view_limits (
 organization_id uuid primary key references public.organizations(id) on delete restrict,
 configuration_version text not null check(configuration_version ~ '^[a-zA-Z0-9_.-]{1,128}$'),
 max_pending_reservations bigint not null check(max_pending_reservations between 1 and 9007199254740991),
 max_pending_operations bigint not null check(max_pending_operations between 1 and 9007199254740991),
 max_views bigint not null check(max_views between 1 and 9007199254740991), capacity_revision bigint not null default 0
);
create table if not exists agrelli_journey.saved_views (
 organization_id uuid not null references public.organizations(id) on delete restrict, owner_user_id uuid not null,
 id uuid not null default gen_random_uuid(), revision bigint not null check(revision between 1 and 9007199254740991),
 created_at timestamptz not null default clock_timestamp(), primary key(organization_id,owner_user_id,id), unique(id)
);
create table if not exists agrelli_journey.saved_view_versions (
 organization_id uuid not null, owner_user_id uuid not null, object_id uuid not null, revision bigint not null check(revision between 1 and 9007199254740991),
 definition jsonb not null check(jsonb_typeof(definition)='object'), content_digest text not null check(content_digest ~ '^[a-f0-9]{64}$'),
 operation_id uuid not null, actor_session_id uuid not null, created_at timestamptz not null default clock_timestamp(),
 primary key(organization_id,owner_user_id,object_id,revision),
 foreign key(organization_id,owner_user_id,object_id) references agrelli_journey.saved_views on delete cascade
);
create table if not exists agrelli_journey.saved_view_grants (
 organization_id uuid not null, owner_user_id uuid not null, object_id uuid not null, id uuid not null default gen_random_uuid(),
 executor text not null check(executor='journey_assistant'), executor_version text not null check(executor_version='journey.assistant.v1'),
 operations text[] not null check(cardinality(operations) between 1 and 2 and operations <@ array['update','revert']::text[]),
 valid_from timestamptz not null, valid_until timestamptz not null check(valid_until>valid_from),
 max_applications bigint not null check(max_applications between 1 and 9007199254740991), consumed bigint not null default 0 check(consumed>=0 and consumed<=max_applications),
 issued_session_id uuid not null, revoked_at timestamptz null, revoked_session_id uuid null,
 primary key(organization_id,owner_user_id,object_id,id), unique(id),
 foreign key(organization_id,owner_user_id,object_id) references agrelli_journey.saved_views on delete cascade
);
create table if not exists agrelli_journey.saved_view_operations (
 organization_id uuid not null references public.organizations(id) on delete restrict, owner_user_id uuid not null,
 id uuid not null default gen_random_uuid(), allocated_view_id uuid not null, object_id uuid null,
 action text not null check(action in ('create','grant','revoke','delete')),
 content jsonb not null check(jsonb_typeof(content)='object'), content_digest text not null check(content_digest ~ '^[a-f0-9]{64}$'),
 state text not null default 'pending' check(state in ('pending','committed')), receipt jsonb null,
 issued_session_id uuid not null, committed_session_id uuid null, issued_at timestamptz not null default clock_timestamp(),
 primary key(organization_id,owner_user_id,id), unique(id),
 foreign key(organization_id,owner_user_id,object_id) references agrelli_journey.saved_views on delete cascade,
 check((state='committed')=(receipt is not null)),
 check((object_id is null)=(action='create' and state='pending')),
 check(object_id is null or object_id=allocated_view_id)
);
create index if not exists saved_view_pending_owner on agrelli_journey.saved_view_operations(organization_id,owner_user_id,state);
do $$ declare t text; begin
 foreach t in array array['saved_view_limits','saved_views','saved_view_versions','saved_view_grants','saved_view_operations'] loop
 execute format('alter table agrelli_journey.%I owner to agrelli_fingerprint_owner',t);
 execute format('alter table agrelli_journey.%I enable row level security',t);
 execute format('alter table agrelli_journey.%I force row level security',t);
 execute format('revoke all on agrelli_journey.%I from public,anon,authenticated,service_role,agrelli_worker',t);
 execute format('drop policy if exists saved_view_owner on agrelli_journey.%I',t);
 execute format('create policy saved_view_owner on agrelli_journey.%I for all to agrelli_fingerprint_owner using(true) with check(true)',t);
 end loop;
end $$;
-- Versions may disappear with explicit parent deletion, never be rewritten.
drop trigger if exists saved_view_version_immutable on agrelli_journey.saved_view_versions;
create trigger saved_view_version_immutable before update on agrelli_journey.saved_view_versions for each row execute function agrelli_journey.reject_source_rewrite_v1();

create or replace function agrelli_journey.saved_view_lock_v1(p_org uuid,p_actor uuid,p_object uuid) returns void
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
begin
 if p_org is null or p_actor is null then raise exception 'invalid_query'; end if;
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 -- Every mutator takes capacity FIRST, even a discard/delete: stale RR fails closed.
 perform 1 from agrelli_journey.saved_view_limits where organization_id=p_org for update;
 if not found then raise exception 'unavailable'; end if;
 update agrelli_journey.saved_view_limits set capacity_revision=capacity_revision+1 where organization_id=p_org;
 if p_object is not null then
 perform pg_advisory_xact_lock(hashtextextended('saved-view/'||p_org::text||'/'||p_actor::text||'/'||p_object::text,0));
 perform 1 from agrelli_journey.saved_view_grants where organization_id=p_org and owner_user_id=p_actor and object_id=p_object order by id for update;
 perform 1 from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=p_object for update;
 end if;
end $$;

create or replace function agrelli_journey.saved_view_validate_v1(p_org uuid,p_content jsonb) returns void
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare a text:=p_content->>'action'; d jsonb; q jsonb; cfg jsonb; g jsonb; pred jsonb; k text; valid boolean;
begin
 if jsonb_typeof(p_content) is distinct from 'object' or jsonb_typeof(p_content->'action') is distinct from 'string' or jsonb_path_exists(p_content,'$.** ? (@ == null)') or octet_length(p_content::text)>250000 then raise exception 'invalid_query'; end if;
 if a='create' then
 if not(p_content ?& array['action','definition']) or (p_content-array['action','definition'])<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 d:=p_content->'definition'; q:=d->'query';
 if jsonb_typeof(d) is distinct from 'object' or not(d ?& array['contract_version','kind','name','query']) or (d-array['contract_version','kind','name','query'])<>'{}'::jsonb
 or jsonb_typeof(d->'contract_version') is distinct from 'string' or jsonb_typeof(d->'kind') is distinct from 'string'
 or d->>'contract_version' is distinct from 'journey.saved-view.v1' or d->>'kind' is distinct from 'saved_view'
 or jsonb_typeof(d->'name') is distinct from 'string' or length(btrim(d->>'name')) not between 1 and 160
 or jsonb_typeof(q) is distinct from 'object' or not(q ?& array['contract_version','connection_id','funnel_version_id','cohort','as_of','knowledge_mode','policy','entry_pages','target_pages','attribution','relation','filters'])
 or (q-array['contract_version','connection_id','funnel_version_id','cohort','as_of','knowledge_mode','policy','entry_pages','target_pages','attribution','relation','filters'])<>'{}'::jsonb
 or q->>'contract_version' is distinct from 'agrelli.journey.analytics.v1' or q->>'knowledge_mode' not in ('as_known','corrected')
 or q->>'relation' is distinct from 'eventual_reach' or q->>'attribution' is distinct from 'entry_client_declared'
 or jsonb_typeof(q->'cohort') is distinct from 'object' or not(q->'cohort' ?& array['from','to','timezone']) or ((q->'cohort')-array['from','to','timezone'])<>'{}'::jsonb
 or (q->'cohort'->>'from')::timestamptz >= (q->'cohort'->>'to')::timestamptz
 or (q->'cohort'->>'to')::timestamptz-(q->'cohort'->>'from')::timestamptz>interval '366 days'
 or (q->>'as_of')::timestamptz<(q->'cohort'->>'from')::timestamptz then raise exception 'invalid_query'; end if;
 foreach k in array array['contract_version','connection_id','funnel_version_id','as_of','knowledge_mode','attribution','relation'] loop
 if jsonb_typeof(q->k) is distinct from 'string' then raise exception 'invalid_query'; end if; end loop;
 foreach k in array array['from','to','timezone'] loop
 if jsonb_typeof(q->'cohort'->k) is distinct from 'string' then raise exception 'invalid_query'; end if; end loop;
 if not(q->>'as_of' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?Z$')
 or not(q->'cohort'->>'from' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?Z$')
 or not(q->'cohort'->>'to' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?Z$')
 or not exists(select 1 from pg_timezone_names where lower(name)=lower(q->'cohort'->>'timezone'))
 or jsonb_typeof(q->'entry_pages') is distinct from 'array' or jsonb_array_length(q->'entry_pages') not between 1 and 32
 or jsonb_typeof(q->'target_pages') is distinct from 'array' or jsonb_array_length(q->'target_pages')<>1 then raise exception 'invalid_query'; end if;
 cfg:=agrelli_journey.read_configuration_v1(p_org,(q->>'funnel_version_id')::uuid);
 if q->>'connection_id' is distinct from cfg->>'connection_id' or q->'policy' is distinct from cfg->'policy'
 or (select jsonb_agg(x order by x) from jsonb_array_elements(q->'entry_pages') x) is distinct from (select jsonb_agg(x order by x) from jsonb_array_elements(cfg->'entry_pages') x) or q->'target_pages' is distinct from cfg->'target_pages' then raise exception 'invalid_query'; end if;
 if (cfg->>'analytic_origin')::timestamptz>(q->'cohort'->>'from')::timestamptz then raise exception 'invalid_query'; end if;
 if exists(select 1 from jsonb_array_elements(cfg->'known_history_gaps') gap where (gap->>'from')::timestamptz<=(q->>'as_of')::timestamptz and (gap->>'to' is null or (gap->>'to')::timestamptz>(cfg->>'analytic_origin')::timestamptz)) then raise exception 'unavailable'; end if;
 if jsonb_typeof(q->'filters') is distinct from 'array' or jsonb_array_length(q->'filters')>12 then raise exception 'invalid_query'; end if;
 for g in select value from jsonb_array_elements(q->'filters') loop
 if jsonb_typeof(g) is distinct from 'object' or not(g ?& array['scope','correlation','predicates']) or (g-array['scope','correlation','predicates'])<>'{}'::jsonb
 or jsonb_typeof(g->'correlation') is distinct from 'string' or jsonb_typeof(g->'scope') is distinct from 'string' or g->>'scope' not in ('entry','target','episode_any') or g->>'correlation' is distinct from 'same_arrival_snapshot'
 or jsonb_typeof(g->'predicates') is distinct from 'array' or jsonb_array_length(g->'predicates') not between 1 and 8 then raise exception 'invalid_query'; end if;
 for pred in select value from jsonb_array_elements(g->'predicates') loop
 if jsonb_typeof(pred) is distinct from 'object' or not(pred ?& array['field','operator','value']) then raise exception 'invalid_query'; end if;
 if jsonb_typeof(pred->'field') is distinct from 'string' or jsonb_typeof(pred->'operator') is distinct from 'string' then raise exception 'invalid_query'; end if;
 k:=pred->>'field'; valid:=false;
 if pred->>'operator'='state' then valid:=k in ('device.device','signal.bot','signal.vpn','identity.confidence.score','campaign.reference') and pred->>'value' in ('available','absent','null','empty_object','empty_array','provider_error','invalid');
 elsif k='device.device' then valid:=pred->>'operator'='eq' and pred->>'value' in ('iphone','ipad','android','desktop');
 elsif k='signal.bot' then valid:=pred->>'operator'='eq' and pred->>'value' in ('notdetected','not_detected','good','bad');
 elsif k='signal.vpn' then valid:=pred->>'operator'='eq' and jsonb_typeof(pred->'value')='boolean';
 elsif k='identity.confidence.score' then valid:=pred->>'operator' in ('eq','gte','lte') and jsonb_typeof(pred->'value')='number' and (pred->>'value')::numeric between 0 and 1;
 elsif k='campaign.reference' then valid:=jsonb_typeof(pred->'key_version')='string' and jsonb_typeof(pred->'provenance')='string' and pred->>'operator'='eq' and pred->>'value' ~ '^[a-f0-9]{64}$' and pred->>'key_version' ~ '^[a-zA-Z0-9_.-]{1,80}$' and pred->>'provenance'='client_declared';
 end if;
 if (k not in ('signal.vpn','identity.confidence.score') or pred->>'operator'='state') and jsonb_typeof(pred->'value') is distinct from 'string' then raise exception 'invalid_query'; end if;
 if valid is distinct from true or (pred-(case when k='campaign.reference' and pred->>'operator'='eq' then array['field','operator','value','key_version','provenance'] else array['field','operator','value'] end))<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 end loop; end loop;
 elsif a in ('grant','revoke','delete') then
 if not(p_content ?& array['action','object_id','base_revision']) or jsonb_typeof(p_content->'base_revision') is distinct from 'number' or (p_content->>'base_revision')::numeric not between 1 and 9007199254740991 or (p_content->>'base_revision')::numeric<>trunc((p_content->>'base_revision')::numeric) then raise exception 'invalid_query'; end if;
 if jsonb_typeof(p_content->'object_id') is distinct from 'string' then raise exception 'invalid_query'; end if;
 perform (p_content->>'object_id')::uuid;
 if a='grant' then
 if (p_content-array['action','object_id','base_revision','grant'])<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 g:=p_content->'grant';
 if jsonb_typeof(g) is distinct from 'object' or not(g ?& array['operations','valid_from','valid_until','max_applications']) or (g-array['operations','valid_from','valid_until','max_applications'])<>'{}'::jsonb
 or jsonb_typeof(g->'operations') is distinct from 'array' or jsonb_array_length(g->'operations') not between 1 and 2
 or exists(select 1 from jsonb_array_elements(g->'operations') x where jsonb_typeof(x)<>'string')
 or exists(select 1 from jsonb_array_elements_text(g->'operations') x where x not in ('update','revert'))
 or (select count(distinct x) from jsonb_array_elements_text(g->'operations') x)<>jsonb_array_length(g->'operations')
 or jsonb_typeof(g->'valid_from') is distinct from 'string' or jsonb_typeof(g->'valid_until') is distinct from 'string'
 or not(g->>'valid_from' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?Z$') or not(g->>'valid_until' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?Z$')
 or (g->>'valid_until')::timestamptz<=(g->>'valid_from')::timestamptz
 or jsonb_typeof(g->'max_applications') is distinct from 'number' or (g->>'max_applications')::numeric not between 1 and 9007199254740991 or (g->>'max_applications')::numeric<>trunc((g->>'max_applications')::numeric) then raise exception 'invalid_query'; end if;
 elsif a='revoke' then
 if jsonb_typeof(p_content->'grant_id') is distinct from 'string' or not(p_content ? 'grant_id') or (p_content-array['action','object_id','base_revision','grant_id'])<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 perform (p_content->>'grant_id')::uuid;
 elsif (p_content-array['action','object_id','base_revision'])<>'{}'::jsonb then raise exception 'invalid_query'; end if;
 else raise exception 'invalid_query'; end if;
end $$;

create or replace function agrelli_journey.saved_view_read_v1(p_org uuid,p_actor uuid,p_mode text,p_id uuid,p_limit integer,p_after uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare o agrelli_journey.saved_view_operations%rowtype; v agrelli_journey.saved_views%rowtype; d jsonb; items jsonb:='[]'; r record; last_id uuid; next_id uuid;
begin
 if p_org is null or p_actor is null then raise exception 'invalid_query'; end if;
 if p_mode='limits' then
 select to_jsonb(l)-array['organization_id','capacity_revision'] into d from agrelli_journey.saved_view_limits l where organization_id=p_org;
 if d is null then raise exception 'unavailable'; end if; return d;
 elsif p_mode='operation' then
 select * into o from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and id=p_id for share;
 if o.id is null then raise exception 'not_found'; end if;
 if o.content_digest is distinct from encode(extensions.digest(convert_to(o.content::text,'UTF8'),'sha256'),'hex') then raise exception 'unavailable'; end if;
 return jsonb_build_object('operation_id',o.id,'allocated_view_id',o.allocated_view_id,'state',o.state,'content',o.content,'receipt',o.receipt);
 elsif p_mode in ('view','absent') then
 select * into v from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=p_id for share;
 if p_mode='absent' then return to_jsonb(v.id is null); end if;
 if v.id is null then raise exception 'not_found'; end if;
 select definition into d from agrelli_journey.saved_view_versions where organization_id=p_org and owner_user_id=p_actor and object_id=p_id and revision=v.revision
 and content_digest=encode(extensions.digest(convert_to(definition::text,'UTF8'),'sha256'),'hex');
 if d is null then raise exception 'unavailable'; end if;
 return jsonb_build_object('id',v.id,'organization_id',p_org,'owner_user_id',p_actor,'revision',v.revision,'definition',d);
 elsif p_mode='grant' then
 select jsonb_build_object('grant_id',g.id,'object_id',g.object_id,'executor',g.executor,'executor_version',g.executor_version,'operations',g.operations,
 'valid_from',agrelli_journey.retained_time_v1(g.valid_from),'valid_until',agrelli_journey.retained_time_v1(g.valid_until),'max_applications',g.max_applications,'consumed',g.consumed,
 'state',case when g.revoked_at is not null then 'revoked' when g.valid_until<=clock_timestamp() then 'expired' when g.valid_from>clock_timestamp() then 'upcoming' else 'active' end,
 'revoked_at',case when g.revoked_at is null then null else agrelli_journey.retained_time_v1(g.revoked_at) end) into d
 from agrelli_journey.saved_view_grants g where organization_id=p_org and owner_user_id=p_actor and id=p_id for share;
 if d is null then raise exception 'not_found'; end if; return d;
 elsif p_mode in ('views','pending','grants') then
 if p_mode='grants' and not exists(select 1 from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=p_id) then raise exception 'not_found'; end if;

 if p_limit is null or p_limit not between 1 and 50 then raise exception 'invalid_query'; end if;
 for r in select id from (
 select id from agrelli_journey.saved_views where p_mode='views' and organization_id=p_org and owner_user_id=p_actor
 union all select id from agrelli_journey.saved_view_grants where p_mode='grants' and organization_id=p_org and owner_user_id=p_actor and object_id=p_id
 union all select id from agrelli_journey.saved_view_operations where p_mode='pending' and organization_id=p_org and owner_user_id=p_actor and state='pending'
 ) x where p_after is null or id>p_after order by id limit p_limit+1 loop
 if jsonb_array_length(items)=p_limit then next_id:=last_id; exit; end if;
 items:=items||jsonb_build_array(agrelli_journey.saved_view_read_v1(p_org,p_actor,case p_mode when 'views' then 'view' when 'grants' then 'grant' else 'operation' end,r.id,null,null)); last_id:=r.id;
 end loop; return jsonb_build_object('items',items,'next_after',next_id);
 else raise exception 'invalid_query'; end if;
end $$;

create or replace function agrelli_journey.saved_view_issue_v1(p_org uuid,p_actor uuid,p_session uuid,p_content jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare target uuid; op uuid; limits agrelli_journey.saved_view_limits%rowtype; pending bigint; total bigint;
begin
 if p_session is null then raise exception 'invalid_query'; end if;
 perform agrelli_journey.saved_view_validate_v1(p_org,p_content);
 target:=case when p_content->>'action'='create' then gen_random_uuid() else (p_content->>'object_id')::uuid end;
 perform agrelli_journey.saved_view_lock_v1(p_org,p_actor,target);
 select * into limits from agrelli_journey.saved_view_limits where organization_id=p_org;
 if p_content->>'action'='create' then
 select count(*) into pending from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and action='create' and state='pending';
 select count(*) into total from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor;
 if pending>=limits.max_pending_reservations or total+pending>=limits.max_views then raise exception 'limit_exceeded'; end if;
 else
 if not exists(select 1 from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=target) then raise exception 'not_found'; end if;
 if (select count(*) from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and object_id=target and state='pending')>=limits.max_pending_operations then raise exception 'limit_exceeded'; end if;
 end if;
 insert into agrelli_journey.saved_view_operations(organization_id,owner_user_id,allocated_view_id,object_id,action,content,content_digest,issued_session_id)
 values(p_org,p_actor,target,case when p_content->>'action'='create' then null else target end,p_content->>'action',p_content,encode(extensions.digest(convert_to(p_content::text,'UTF8'),'sha256'),'hex'),p_session) returning id into op;
 return agrelli_journey.saved_view_read_v1(p_org,p_actor,'operation',op,null,null);
end $$;

create or replace function agrelli_journey.saved_view_commit_v1(p_org uuid,p_actor uuid,p_session uuid,p_op uuid,p_content jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey,extensions as $$
declare o agrelli_journey.saved_view_operations%rowtype; v agrelli_journey.saved_views%rowtype; g jsonb; gid uuid; result_receipt jsonb; limits agrelli_journey.saved_view_limits%rowtype;
begin
 if p_session is null then raise exception 'invalid_query'; end if;
 -- Discovery is not a lock: all mutations take capacity then object then operation.
 select * into o from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and id=p_op;
 if o.id is null then raise exception 'not_found'; end if;
 perform agrelli_journey.saved_view_lock_v1(p_org,p_actor,o.allocated_view_id);
 select * into o from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and id=p_op for update;
 if o.id is null then raise exception 'not_found'; end if;
 if o.content is distinct from p_content or o.content_digest is distinct from encode(extensions.digest(convert_to(p_content::text,'UTF8'),'sha256'),'hex') then raise exception 'operation_conflict'; end if;
 if o.state='committed' then return jsonb_build_object('receipt',o.receipt,'operation',agrelli_journey.saved_view_read_v1(p_org,p_actor,'operation',p_op,null,null),'final_mode','operation'); end if;
 perform agrelli_journey.saved_view_validate_v1(p_org,p_content);
 if o.action='create' then
 select * into limits from agrelli_journey.saved_view_limits where organization_id=p_org;
 if (select count(*) from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor)+
 (select count(*) from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and action='create' and state='pending')>limits.max_views then raise exception 'limit_exceeded'; end if;
 insert into agrelli_journey.saved_views(organization_id,owner_user_id,id,revision) values(p_org,p_actor,o.allocated_view_id,1) returning * into v;
 insert into agrelli_journey.saved_view_versions(organization_id,owner_user_id,object_id,revision,definition,content_digest,operation_id,actor_session_id)
 values(p_org,p_actor,v.id,1,p_content->'definition',encode(extensions.digest(convert_to((p_content->'definition')::text,'UTF8'),'sha256'),'hex'),p_op,p_session);
 else
 select * into v from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=o.object_id;
 if v.id is null then raise exception 'not_found'; end if;
 if v.revision<>(p_content->>'base_revision')::bigint then raise exception 'version_conflict'; end if;
 if o.action='grant' then
 g:=p_content->'grant';
 if (g->>'valid_until')::timestamptz<=clock_timestamp() then raise exception 'grant_expired'; end if;
 insert into agrelli_journey.saved_view_grants(organization_id,owner_user_id,object_id,executor,executor_version,operations,valid_from,valid_until,max_applications,issued_session_id)
 values(p_org,p_actor,v.id,'journey_assistant','journey.assistant.v1',array(select jsonb_array_elements_text(g->'operations')),(g->>'valid_from')::timestamptz,(g->>'valid_until')::timestamptz,(g->>'max_applications')::bigint,p_session) returning id into gid;
 elsif o.action='revoke' then
 gid:=(p_content->>'grant_id')::uuid;
 update agrelli_journey.saved_view_grants set revoked_at=coalesce(revoked_at,clock_timestamp()),revoked_session_id=coalesce(revoked_session_id,p_session) where organization_id=p_org and owner_user_id=p_actor and object_id=v.id and id=gid;
 if not found then raise exception 'not_found'; end if;
 end if;
 end if;
 result_receipt:=jsonb_build_object('operation_id',p_op,'object_id',v.id,'action',o.action,'revision',v.revision,'grant_id',gid);
 if o.action='delete' then
 delete from agrelli_journey.saved_views where organization_id=p_org and owner_user_id=p_actor and id=v.id;
 else
 update agrelli_journey.saved_view_operations set object_id=v.id,state='committed',receipt=result_receipt,committed_session_id=p_session where organization_id=p_org and owner_user_id=p_actor and id=p_op;
 end if;
 return jsonb_build_object('receipt',result_receipt,'operation',case when o.action='delete' then null else agrelli_journey.saved_view_read_v1(p_org,p_actor,'operation',p_op,null,null) end,'final_mode',case o.action when 'delete' then 'absent' when 'grant' then 'new_grant' else 'operation' end);
end $$;

create or replace function agrelli_journey.saved_view_discard_v1(p_org uuid,p_actor uuid,p_op uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare o agrelli_journey.saved_view_operations%rowtype;
begin
 select * into o from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and id=p_op;
 if o.id is null then raise exception 'not_found'; end if;
 perform agrelli_journey.saved_view_lock_v1(p_org,p_actor,o.allocated_view_id);
 select * into o from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and id=p_op for update;
 if o.id is null then raise exception 'not_found'; end if;
 if o.state<>'pending' then raise exception 'operation_conflict'; end if;
 delete from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and id=p_op;
 return true;
end $$;

-- Immediate final SQL after external reauthorization; no async auth after this gate.
create or replace function agrelli_journey.saved_view_final_v1(p_org uuid,p_actor uuid,p_mode text,p_id uuid,p_expected jsonb) returns boolean
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare actual jsonb;
begin
 if p_mode='discarded' then
 if exists(select 1 from agrelli_journey.saved_view_operations where organization_id=p_org and owner_user_id=p_actor and id=p_id) then raise exception 'unavailable'; end if; return true;
 end if;
 actual:=agrelli_journey.saved_view_read_v1(p_org,p_actor,case when p_mode='new_grant' then 'operation' else p_mode end,p_id,null,null);
 if actual is distinct from p_expected then raise exception 'unavailable'; end if;
 if p_mode='new_grant' and actual->>'state'='committed' and actual->'content'->>'action'='grant'
 and (actual->'content'->'grant'->>'valid_until')::timestamptz<=clock_timestamp() then raise exception 'grant_expired'; end if;
 return true;
end $$;

do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='agrelli_journey' and p.proname in ('saved_view_lock_v1','saved_view_validate_v1','saved_view_read_v1','saved_view_issue_v1','saved_view_commit_v1','saved_view_discard_v1','saved_view_final_v1') loop
 execute format('alter function %s owner to agrelli_fingerprint_owner',f);
 execute format('revoke all on function %s from public,anon,authenticated,service_role,agrelli_worker',f);
 if f::text not like '%saved_view_lock_v1%' and f::text not like '%saved_view_validate_v1%' then execute format('grant execute on function %s to agrelli_worker',f); end if;
 end loop;
end $$;
