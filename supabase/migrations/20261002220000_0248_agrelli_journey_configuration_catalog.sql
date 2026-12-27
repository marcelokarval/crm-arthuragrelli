-- T06-C: tenant-bounded discovery only. No seeds or configuration writes.
create or replace function agrelli_journey.list_configurations_v1(p_org uuid,p_limit integer,p_after uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog,agrelli_journey as $$
declare r record; cfg jsonb; items jsonb:='[]'; entries jsonb; targets jsonb;
 page jsonb; label text; labels jsonb; kind text; next_id uuid:=null; last_id uuid:=null;
begin
 if p_org is null or p_limit is null or p_limit not between 1 and 50 then raise exception 'invalid_query'; end if;
 for r in select id,connection_id from agrelli_journey.analytics_configurations
 where organization_id=p_org and (p_after is null or id>p_after) order by id limit p_limit+1 loop
 if jsonb_array_length(items)=p_limit then next_id:=last_id; exit; end if;
 cfg:=agrelli_journey.read_configuration_v1(p_org,r.id);
 if cfg->>'connection_id' is distinct from r.connection_id::text
 or jsonb_typeof(cfg->'configuration_version') is distinct from 'string' or length(cfg->>'configuration_version')=0
 or jsonb_typeof(cfg->'labels') is distinct from 'array' then raise exception 'unavailable'; end if;
 if jsonb_array_length(cfg->'labels')>64 or exists(select 1 from jsonb_array_elements(cfg->'labels') l
 where jsonb_typeof(l) is distinct from 'object' or (l-array['page','label'])<>'{}'::jsonb
 or jsonb_typeof(l->'page') is distinct from 'string' or jsonb_typeof(l->'label') is distinct from 'string'
 or length(l->>'page')=0 or length(l->>'label') not between 1 and 160)
 or exists(select 1 from jsonb_array_elements(cfg->'labels') l group by l->>'page' having count(*)>1)
 then raise exception 'unavailable'; end if;
 foreach kind in array array['entry_pages','target_pages'] loop
 if jsonb_typeof(cfg->kind) is distinct from 'array' then raise exception 'unavailable'; end if;
 if jsonb_array_length(cfg->kind) not between 1 and 64 then raise exception 'unavailable'; end if;
 labels:='[]';
 for page in select value from jsonb_array_elements(cfg->kind) loop
 if jsonb_typeof(page) is distinct from 'object' or not(page ?& array['site_id','page_id','page_version_id'])
 or (page-array['site_id','page_id','page_version_id'])<>'{}'::jsonb
 or jsonb_typeof(page->'site_id') is distinct from 'string' or jsonb_typeof(page->'page_id') is distinct from 'string'
 or jsonb_typeof(page->'page_version_id') is distinct from 'string' then raise exception 'unavailable'; end if;
 select l->>'label' into label from jsonb_array_elements(cfg->'labels') l
 where l->>'page'=(page->>'site_id')||'/'||(page->>'page_id')||'/'||(page->>'page_version_id');
 if label is null then raise exception 'unavailable'; end if;
 labels:=labels||jsonb_build_array(label);
 end loop;
 if exists(select 1 from jsonb_array_elements(cfg->kind) p group by p having count(*)>1) then raise exception 'unavailable'; end if;
 if kind='entry_pages' then entries:=labels; else targets:=labels; end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(cfg->'labels') l where not exists(
 select 1 from jsonb_array_elements((cfg->'entry_pages')||(cfg->'target_pages')) p
 where l->>'page'=(p->>'site_id')||'/'||(p->>'page_id')||'/'||(p->>'page_version_id'))) then raise exception 'unavailable'; end if;
 items:=items||jsonb_build_array(jsonb_build_object('funnel_version_id',r.id,'connection_id',r.connection_id,
 'configuration_version',cfg->>'configuration_version','entry_labels',entries,'target_labels',targets));
 last_id:=r.id;
 end loop;
 return jsonb_build_object('items',items,'next_after',next_id);
end $$;
alter function agrelli_journey.list_configurations_v1(uuid,integer,uuid) owner to agrelli_fingerprint_owner;
revoke all on function agrelli_journey.list_configurations_v1(uuid,integer,uuid) from public,anon,authenticated,service_role,agrelli_worker;
grant execute on function agrelli_journey.list_configurations_v1(uuid,integer,uuid) to agrelli_worker;
