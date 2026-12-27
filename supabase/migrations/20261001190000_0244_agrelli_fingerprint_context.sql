-- Contexto FP minimizado: evento canônico, snapshots e leitura tenant-scoped.
-- Não armazena payload bruto, não cria Contacts e não dispara outbox comercial.
create table if not exists agrelli_identity.fingerprint_events (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete restrict,
 provider_environment text not null,
 event_reference text not null check(event_reference ~ '^[a-f0-9]{64}$'),
 visitor_reference text not null check(visitor_reference ~ '^[a-f0-9]{64}$'),
 occurred_at timestamptz not null,
 created_at timestamptz not null default now(),
 unique(organization_id,id),
 unique(organization_id,provider_environment,event_reference)
);
create table if not exists agrelli_identity.fingerprint_context_snapshots (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null,
 event_id uuid not null,
 source_record_id uuid not null,
 revision bigint generated always as identity,
 context_digest text not null,
 contract_version text not null check(contract_version='fingerprint.context.v1'),
 received_at timestamptz not null default clock_timestamp(),
 context jsonb not null check(jsonb_typeof(context)='object' and octet_length(context::text)<=65536),
 foreign key(organization_id,event_id) references agrelli_identity.fingerprint_events(organization_id,id) on delete restrict,
 foreign key(organization_id,source_record_id) references agrelli_source.source_records(organization_id,id) on delete restrict,
 unique(event_id,context_digest), unique(organization_id,id)
);
alter table agrelli_identity.fingerprint_events owner to agrelli_identity_owner;
alter table agrelli_identity.fingerprint_context_snapshots owner to agrelli_identity_owner;
alter table agrelli_identity.fingerprint_events enable row level security;
alter table agrelli_identity.fingerprint_events force row level security;
alter table agrelli_identity.fingerprint_context_snapshots enable row level security;
alter table agrelli_identity.fingerprint_context_snapshots force row level security;
revoke all on agrelli_identity.fingerprint_events,agrelli_identity.fingerprint_context_snapshots from public,anon,authenticated,service_role,agrelli_worker;
create index if not exists fingerprint_events_time_idx on agrelli_identity.fingerprint_events(organization_id,occurred_at desc,id);
create index if not exists fingerprint_snapshot_latest_idx on agrelli_identity.fingerprint_context_snapshots(organization_id,event_id,revision desc);

-- Owner postgres para fronteira explícita; nenhum acesso direto de cliente às tabelas.
create or replace function agrelli_identity.store_fingerprint_context_v1(p_org uuid,p_source uuid,p_context jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,agrelli_identity,agrelli_source,extensions as $$
declare e agrelli_identity.fingerprint_events%rowtype; s agrelli_identity.fingerprint_context_snapshots%rowtype;
 h text; latest uuid;
begin
 if p_org is null or p_source is null or p_context is null or jsonb_typeof(p_context)<>'object'
 or p_context->>'contract_version' is distinct from 'fingerprint.context.v1'
 or coalesce(p_context->>'event_reference','') !~ '^[a-f0-9]{64}$'
 or coalesce(p_context->>'visitor_reference','') !~ '^[a-f0-9]{64}$'
 or coalesce(length(p_context->>'provider_environment'),0) not between 1 and 256
 or p_context->>'occurred_at' is null
 or jsonb_typeof(p_context->'signals') is distinct from 'array'
 or jsonb_typeof(p_context->'velocity') is distinct from 'array'
 or octet_length(p_context::text)>65536 then
 raise exception 'fingerprint_context_invalid' using errcode='22023'; end if;
 if jsonb_array_length(p_context->'signals')>14 or jsonb_array_length(p_context->'velocity')>21
 or exists(select 1 from jsonb_array_elements(p_context->'signals') signal
   where jsonb_typeof(signal)<>'object' or coalesce(signal->>'code','') not in ('bot','vpn','proxy','incognito','tampering','privacy_settings','virtual_machine','high_activity','developer_tools','rare_device','suspect_score','tor','email_spam','attack_source')
   or coalesce(signal->>'state','') not in ('available','not_returned','provider_error','invalid'))
 or (select count(distinct signal->>'code') from jsonb_array_elements(p_context->'signals') signal)<>jsonb_array_length(p_context->'signals') then
 raise exception 'fingerprint_signals_invalid' using errcode='22023'; end if;
 if not exists(select 1 from agrelli_source.source_records where id=p_source and organization_id=p_org and object_type='fingerprint_event' and external_id_hmac=p_context->>'event_reference' and occurred_at=(p_context->>'occurred_at')::timestamptz) then
 raise exception 'fingerprint_source_invalid' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_org::text||':'||(p_context->>'provider_environment')||':'||(p_context->>'event_reference'),0));
 insert into agrelli_identity.fingerprint_events(organization_id,provider_environment,event_reference,visitor_reference,occurred_at)
 values(p_org,p_context->>'provider_environment',p_context->>'event_reference',p_context->>'visitor_reference',(p_context->>'occurred_at')::timestamptz)
 on conflict(organization_id,provider_environment,event_reference) do nothing;
 select * into strict e from agrelli_identity.fingerprint_events where organization_id=p_org and provider_environment=p_context->>'provider_environment' and event_reference=p_context->>'event_reference' for update;
 if e.visitor_reference<>p_context->>'visitor_reference' or e.occurred_at<>(p_context->>'occurred_at')::timestamptz then
 raise exception 'fingerprint_event_conflict' using errcode='23505'; end if;
 h:=encode(extensions.digest(convert_to(p_context::text,'UTF8'),'sha256'),'hex');
 select id into latest from agrelli_identity.fingerprint_context_snapshots where event_id=e.id order by revision desc limit 1;
 select * into s from agrelli_identity.fingerprint_context_snapshots where event_id=e.id and context_digest=h;
 if found then
  if latest<>s.id then raise exception 'fingerprint_snapshot_order_ambiguous' using errcode='23505'; end if;
  return jsonb_build_object('event_id',e.id,'snapshot_id',s.id,'duplicate',true);
 end if;
 insert into agrelli_identity.fingerprint_context_snapshots(organization_id,event_id,source_record_id,context_digest,contract_version,context)
 values(p_org,e.id,p_source,h,'fingerprint.context.v1',p_context) returning * into s;
 return jsonb_build_object('event_id',e.id,'snapshot_id',s.id,'duplicate',false);
end $$;
revoke all on function agrelli_identity.store_fingerprint_context_v1(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant usage on schema agrelli_identity to agrelli_worker;
grant execute on function agrelli_identity.store_fingerprint_context_v1(uuid,uuid,jsonb) to agrelli_worker;

-- Mesmo resultado para API autenticada e tool IA; limite de detalhe não limita totais.
create or replace function public.agrelli_fingerprint_report_v1(p_org uuid,p_from timestamptz,p_to timestamptz,p_limit integer default 25)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,agrelli_identity as $$
declare answer jsonb;
begin
 if p_org is null or p_from is null or p_to is null or p_to<=p_from or p_to-p_from>interval '31 days' or p_limit is null or p_limit not between 1 and 100 then
 raise exception 'fingerprint_query_invalid' using errcode='22023'; end if;
 if current_setting('role',true) is distinct from 'service_role' and not exists(select 1 from public.fn_user_org_ids() as org_id where org_id=p_org) then
 raise exception 'fingerprint_query_forbidden' using errcode='42501'; end if;
 with facts as materialized (
  select e.id,e.visitor_reference,e.occurred_at,s.id as snapshot_id,s.received_at,s.context
  from agrelli_identity.fingerprint_events e
  join lateral (select id,received_at,context from agrelli_identity.fingerprint_context_snapshots where organization_id=p_org and event_id=e.id order by revision desc limit 1) s on true
  where e.organization_id=p_org and e.occurred_at>=p_from and e.occurred_at<p_to
 ), limited as (
  select * from facts order by occurred_at desc,id desc limit p_limit
 ), signal_counts as (
  select signal->>'code' as code,signal->>'state' as state,signal->'value' as value,count(*) as total
  from facts cross join lateral jsonb_array_elements(context->'signals') signal group by 1,2,3
 )
 select jsonb_build_object(
  'contract_version','fingerprint.report.v1','unit','fingerprint_event','as_of',statement_timestamp(),
  'window',jsonb_build_object('from',p_from,'to',p_to,'end_exclusive',true),
  'metrics',jsonb_build_object('events',(select count(*) from facts),'technical_identifiers',(select count(distinct visitor_reference) from facts)),
  'signals',coalesce((select jsonb_agg(jsonb_build_object('code',code,'state',state,'value',value,'count',total) order by code,state,value::text) from signal_counts),'[]'::jsonb),
  'items',coalesce((select jsonb_agg(jsonb_build_object('event_id',id,'snapshot_id',snapshot_id,'occurred_at',occurred_at,'received_at',received_at,
    'page',context->'page','device',context->'device','location',context->'location','network',context->'network',
    'signals',context->'signals','velocity',context->'velocity','identity',context->'identity','attribution',context->'attribution') order by occurred_at desc,id desc) from limited),'[]'::jsonb),
  'items_truncated',(select count(*)>p_limit from facts),'metrics_complete',true,
  'ordering','latest_received_snapshot',
  'limitations',jsonb_build_array('technical_identity_not_person','provider_event_not_visit','geolocation_approximate')
 ) into answer;
 return answer;
end $$;
revoke all on function public.agrelli_fingerprint_report_v1(uuid,timestamptz,timestamptz,integer) from public,anon,authenticated,service_role;
grant execute on function public.agrelli_fingerprint_report_v1(uuid,timestamptz,timestamptz,integer) to authenticated,service_role;
