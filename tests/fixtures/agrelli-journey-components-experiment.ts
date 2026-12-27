/** C1 test-only: nenhuma conexão, ambiente ou instalação neste módulo. */
import { createHash } from "node:crypto";

export const COMPONENTS_ALGORITHM = "journey.retained-components.c1";
export const COMPONENTS_PROJECTION = "journey.retained-projection.c1";
export const COMPONENTS_BLOCK_SIZE = 512;
export const COMPONENTS_SOURCE_PATH = "supabase/migrations/20261002200000_0246_agrelli_journey_source_facts.sql";
export const COMPONENTS_SOURCE_SHA256 = "e35ff79c9fa61a2b7b8ce15ff89473e7cb331c863037d87c5eace6653317d6f8";
export const COMPONENTS_CAPTURE_PATH = "supabase/migrations/20261003010000_0251_agrelli_journey_capture_observations.sql";
export const COMPONENTS_CAPTURE_SHA256 = "44b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9";
export const COMPONENT_KINDS = ["source_header", "configuration", "coverage", "event", "arrival", "observation", "attribution", "lineage", "extraction_manifest", "page_catalog", "field_catalog"] as const;
export type ComponentKind = typeof COMPONENT_KINDS[number];
const sha = (bytes: string | Uint8Array) => createHash("sha256").update(bytes).digest("hex");
/** Recebe TEXTO canônico PG, não serializa objetos JS como se fossem JSONB. */
export function componentFrame(value: string): Buffer {
  if (typeof value !== "string") throw new Error("c1_invalid_frame");
  const body = Buffer.from(value, "utf8");
  if (body.length > 0x7fffffff) throw new Error("c1_frame_too_large");
  const size = Buffer.alloc(4); size.writeUInt32BE(body.length);
  return Buffer.concat([size, body]);
}
const hashFields = (...fields: string[]) => sha(Buffer.concat(fields.map(componentFrame)));
export function componentDigest(organizationId: string, kind: ComponentKind, pgCanonicalText: string) {
  if (!COMPONENT_KINDS.includes(kind)) throw new Error("c1_invalid_kind");
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(organizationId))
    throw new Error("c1_canonical_uuid_required");
  return hashFields("C1/component", COMPONENTS_PROJECTION, organizationId, kind, pgCanonicalText);
}
export interface ComponentMember { kind: ComponentKind; ordinal: number; digest: string }
/** Ordem total já canônica; rejeita saltos, duplicações e reorder de kinds. */
export function componentsRoot(members: readonly ComponentMember[]): string {
  let previous = ""; let expected = 0;
  const leaves = members.map((m) => {
    if (!COMPONENT_KINDS.includes(m.kind) || !/^[a-f0-9]{64}$/.test(m.digest)
      || !Number.isSafeInteger(m.ordinal) || Buffer.compare(Buffer.from(previous), Buffer.from(m.kind)) > 0)
      throw new Error("c1_invalid_members");
    expected = m.kind === previous ? expected + 1 : 1;
    if (m.ordinal !== expected) throw new Error("c1_invalid_members");
    previous = m.kind;
    return hashFields("C1/member", m.kind, String(m.ordinal), m.digest);
  });
  let root = hashFields("C1/root", COMPONENTS_ALGORITHM, String(COMPONENTS_BLOCK_SIZE), String(members.length));
  for (let start = 0; start < leaves.length; start += COMPONENTS_BLOCK_SIZE) {
    const block = leaves.slice(start, start + COMPONENTS_BLOCK_SIZE), index = String(start / COMPONENTS_BLOCK_SIZE);
    const digest = hashFields("C1/block", index, String(block.length), ...block);
    root = hashFields("C1/root-step", root, index, digest);
  }
  return root;
}
function between(source: string, start: string, end: string) {
  if (source.split(start).length !== 2) throw new Error("c1_source_marker");
  const rest = source.split(start)[1]!;
  if (!rest.includes(end)) throw new Error("c1_source_marker");
  return rest.slice(0, rest.indexOf(end));
}

/** Fonte direta: preserva CTEs0246; só substitui agregação final por UNION ALL. */
export function componentsSourceSql(source: string, capture: string) {
  if (sha(source) !== COMPONENTS_SOURCE_SHA256 || sha(capture) !== COMPONENTS_CAPTURE_SHA256)
    throw new Error("c1_source_drift");
  const body = between(source, "create or replace function agrelli_journey.source_facts_v1", "alter function agrelli_journey.source_facts_v1");
  const guards = between(body, "begin\n", " with events as materialized (");
  const ctes = between(body, " with events as materialized (", " select jsonb_build_object('contract_version'");
  return `create function c1_components_harness.source_rows(p_org uuid,p_connection uuid,p_known_at timestamptz)
returns table(kind text,payload jsonb) language plpgsql security invoker set search_path=pg_catalog set timezone='UTC' as $$
begin
${guards}
 return query with events as materialized (${ctes}
 select 'event'::text,to_jsonb(e) from events e
 union all select 'arrival'::text,to_jsonb(f) from facts f;
end $$;`;
}

const projectionSql = `create function c1_components_harness.project_rows(p_org uuid,p_configuration uuid,p_query jsonb)
returns table(kind text,payload jsonb) language plpgsql security invoker set search_path=pg_catalog set timezone='UTC' as $$
declare cfg jsonb; known timestamptz:=(p_query->>'as_of')::timestamptz; created timestamptz:=clock_timestamp();
begin
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 cfg:=agrelli_journey.read_configuration_v1(p_org,p_configuration);
 if known is null or known>created or p_query->>'connection_id' is distinct from cfg->>'connection_id'
 or p_query->>'funnel_version_id' is distinct from p_configuration::text or p_query->'policy' is distinct from cfg->'policy'
 or (select jsonb_agg(page order by page) from jsonb_array_elements(p_query->'entry_pages') page) is distinct from (select jsonb_agg(page order by page) from jsonb_array_elements(cfg->'entry_pages') page)
 or (select jsonb_agg(page order by page) from jsonb_array_elements(p_query->'target_pages') page) is distinct from (select jsonb_agg(page order by page) from jsonb_array_elements(cfg->'target_pages') page)
 or (cfg->>'analytic_origin')::timestamptz>(p_query->'cohort'->>'from')::timestamptz then raise exception 'invalid_query'; end if;
 if exists(select 1 from jsonb_array_elements(cfg->'known_history_gaps') g where (g->>'from')::timestamptz<=known and (g->>'to' is null or (g->>'to')::timestamptz>(cfg->>'analytic_origin')::timestamptz)) then raise exception 'unavailable'; end if;
 return query
 with source_rows as materialized (select * from c1_components_harness.source_rows(p_org,(cfg->>'connection_id')::uuid,known)),
 events as materialized (select s.payload e from source_rows s where s.kind='event'),
 arrivals as materialized (select s.payload a from source_rows s where s.kind='arrival'),
 event_metadata as materialized (
 select (e->>'snapshot_id')::uuid snapshot_id,x.coverage,artifact.api_format
 from events
 join lateral (select coverage from agrelli_source.extraction_runs x0 where x0.organization_id=p_org and x0.id=(e->>'extraction_run_id')::uuid offset 0) x on true
 join lateral (select payload_artifact_id from agrelli_source.source_records sr0 where sr0.organization_id=p_org and sr0.id=(e->>'source_record_id')::uuid offset 0) sr on true
 join lateral (select api_format from agrelli_source.payload_artifacts a0 where a0.organization_id=p_org and a0.id=sr.payload_artifact_id offset 0) artifact on true
 ), observations as (
 select v.organization_id,v.snapshot_id,cfg->'versions'->>'catalog' catalog_version,v.dimension,v.field,v.availability,v.value,
 null::text reference,null::text reference_namespace,null::text identifier_key_version,
 v.ordinal,v.schema_path,v.unit,v.scope,v.window_seconds,v.trust,v.applicability,m.api_format source_format,
 case when v.availability='available' and v.value is null then 'withheld' else 'projected' end projection,
 case when v.availability='available' and v.value is null then 'restricted_value' else null end projection_reason,
 coalesce((select jsonb_agg(jsonb_build_object('schema_path',v.schema_path,'disposition',c->>'disposition','reason',c->>'reason') order by c::text collate "C") from jsonb_array_elements(m.coverage) c where c->>'path'=v.source_path),'[]'::jsonb) coverage
 from event_metadata m join agrelli_analytics.observations_360 v on v.organization_id=p_org and v.snapshot_id=m.snapshot_id
 where (v.dimension,v.field) in (('device','device'),('device','os'),('signal','bot'),('signal','vpn'),('identity','confidence.score'))
 ), links as (
 select distinct p_org organization_id,(a->>'arrival_id')::uuid arrival_id,(a->>'event_id')::uuid event_id,(a->>'snapshot_id')::uuid snapshot_id,
 (a->>'context_revision_id')::uuid context_revision_id,a->>'context_digest' context_digest,(a->>'source_record_id')::uuid source_record_id,
 (a->>'extraction_run_id')::uuid extraction_run_id,(a->>'page_source_id')::uuid page_source_id from arrivals
 ), attrs as (
 select a.organization_id,a.context_revision_id,'available'::text availability,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then a.campaign_reference end campaign_reference,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then 'arrival_campaign' end reference_namespace,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then min(l->>'identifier_key_version') end identifier_key_version,
 a.resolution_status trust,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then 'projected' else 'withheld' end projection,
 case when count(distinct l->>'identifier_key_version')=1 and bool_and(l->>'identifier_key_version' is not null) then null else 'reference_version_unavailable' end projection_reason
 from agrelli_journey.attribution_observations a join (select a l from arrivals) ar on (l->>'context_revision_id')::uuid=a.context_revision_id
 where a.organization_id=p_org and a.campaign_reference is not null group by a.organization_id,a.context_revision_id,a.campaign_reference,a.resolution_status
 ), extraction as (
 select e->>'snapshot_id' snapshot_id,e->>'adapter_version' adapter_version,e->>'schema_version' schema_version,e->>'output_digest' output_digest,artifact.api_format source_format
 from events join agrelli_source.source_records sr on sr.organization_id=p_org and sr.id=(e->>'source_record_id')::uuid
 join agrelli_source.payload_artifacts artifact on artifact.organization_id=p_org and artifact.id=sr.payload_artifact_id
 )
 select 'source_header'::text,jsonb_build_object('contract_version','agrelli.journey.sources.v1','organization_id',p_org,'connection_id',cfg->>'connection_id','known_at',known)
 union all select 'configuration',cfg
 union all select 'coverage','[]'::jsonb
 union all select s.kind,s.payload from source_rows s
 union all select 'observation',to_jsonb(o) from observations o
 union all select 'attribution',to_jsonb(t) from attrs t
 union all select 'lineage',to_jsonb(l) from links l
 union all select 'extraction_manifest',to_jsonb(x) from extraction x
 union all select 'page_catalog',to_jsonb(p) from agrelli_journey.page_versions p where p.organization_id=p_org and exists(select 1 from arrivals where a->>'page_version_id'=p.id::text)
 union all select 'field_catalog',to_jsonb(c) from agrelli_source.field_catalog c where (dimension,field) in (('device','device'),('device','os'),('signal','bot'),('signal','vpn'),('identity','confidence.score'));
end $$;`;

const storageSql = `
create table c1_components_harness.fact_sets(
 organization_id uuid not null,id uuid not null,digest text check(digest ~ '^[a-f0-9]{64}$'),configuration_id uuid not null,
 created_at timestamptz not null,expires_at timestamptz not null,primary key(organization_id,id),unique(organization_id,digest));
create table c1_components_harness.components(
 organization_id uuid not null,kind text not null check(kind in (${COMPONENT_KINDS.map(k => `'${k}'`).join(",")})),
 digest text not null check(digest ~ '^[a-f0-9]{64}$'),payload jsonb not null,primary key(organization_id,kind,digest));
create table c1_components_harness.members(
 organization_id uuid not null,fact_set_id uuid not null,kind text not null,ordinal bigint not null check(ordinal>0),component_digest text not null,
 primary key(organization_id,fact_set_id,kind,ordinal),
 foreign key(organization_id,fact_set_id) references c1_components_harness.fact_sets on delete restrict,
 foreign key(organization_id,kind,component_digest) references c1_components_harness.components on delete restrict);
create index on c1_components_harness.members(organization_id,kind,component_digest);
alter table c1_components_harness.fact_sets enable row level security;
alter table c1_components_harness.fact_sets force row level security;
alter table c1_components_harness.components enable row level security;
alter table c1_components_harness.components force row level security;
alter table c1_components_harness.members enable row level security;
alter table c1_components_harness.members force row level security;
create function c1_components_harness.no_component_change() returns trigger language plpgsql as $$
begin if new is distinct from old then raise exception 'c1_immutable_component'; end if; return new; end $$;
create trigger immutable_component before update on c1_components_harness.components for each row execute function c1_components_harness.no_component_change();
create function c1_components_harness.frame(v text) returns bytea language plpgsql immutable set search_path=pg_catalog as $$
begin if v is null then raise exception 'c1_invalid_frame'; end if; return int4send(octet_length(convert_to(v,'UTF8')))||convert_to(v,'UTF8'); end $$;
create function c1_components_harness.hash(v bytea) returns text language sql immutable strict set search_path=pg_catalog as $$ select encode(sha256(v),'hex') $$;
create function c1_components_harness.component_digest(org uuid,k text,p jsonb) returns text language sql immutable strict set search_path=pg_catalog as $$
 select c1_components_harness.hash(c1_components_harness.frame('C1/component')||c1_components_harness.frame('${COMPONENTS_PROJECTION}')||c1_components_harness.frame(org::text)||c1_components_harness.frame(k)||c1_components_harness.frame(p::text)) $$;
create function c1_components_harness.root_digest(org uuid,fid uuid) returns text language plpgsql set search_path=pg_catalog as $$
declare root text; b record;
begin
 select c1_components_harness.hash(c1_components_harness.frame('C1/root')||c1_components_harness.frame('${COMPONENTS_ALGORITHM}')||c1_components_harness.frame('${COMPONENTS_BLOCK_SIZE}')||c1_components_harness.frame(count(*)::text)) into root
 from c1_components_harness.members where organization_id=org and fact_set_id=fid;
 for b in with leaves as (
 select (row_number() over(order by kind collate "C",ordinal)-1)/${COMPONENTS_BLOCK_SIZE} block_index,
 c1_components_harness.hash(c1_components_harness.frame('C1/member')||c1_components_harness.frame(kind)||c1_components_harness.frame(ordinal::text)||c1_components_harness.frame(component_digest)) leaf,kind,ordinal
 from c1_components_harness.members where organization_id=org and fact_set_id=fid
 ) select block_index,c1_components_harness.hash(c1_components_harness.frame('C1/block')||c1_components_harness.frame(block_index::text)||c1_components_harness.frame(count(*)::text)||string_agg(c1_components_harness.frame(leaf),''::bytea order by kind collate "C",ordinal)) digest
 from leaves group by block_index order by block_index loop
 root:=c1_components_harness.hash(c1_components_harness.frame('C1/root-step')||c1_components_harness.frame(root)||c1_components_harness.frame(b.block_index::text)||c1_components_harness.frame(b.digest));
 end loop; return root;
end $$;
create function c1_components_harness.capture(p_org uuid,p_configuration uuid,p_query jsonb) returns jsonb
language plpgsql security invoker set search_path=pg_catalog set timezone='UTC' as $$
declare fid uuid:=gen_random_uuid(); cfg jsonb; d text; old c1_components_harness.fact_sets%rowtype; f c1_components_harness.fact_sets%rowtype; created timestamptz;
begin
 if current_setting('transaction_isolation') not in ('repeatable read','serializable') then raise exception 'snapshot_required'; end if;
 cfg:=agrelli_journey.read_configuration_v1(p_org,p_configuration);
 created:=clock_timestamp();
 insert into c1_components_harness.fact_sets values(p_org,fid,null,p_configuration,created,created+(cfg->'retention'->>'run_ttl_ms')::bigint*interval '1 millisecond');
 with projected as materialized (
 select kind,payload,c1_components_harness.component_digest(p_org,kind,payload) digest,row_number() over(partition by kind order by payload::text collate "C") ordinal
 from c1_components_harness.project_rows(p_org,p_configuration,p_query)
 ), saved as (
 insert into c1_components_harness.components as existing(organization_id,kind,digest,payload)
 select distinct p_org,kind,digest,payload from projected
 on conflict(organization_id,kind,digest) do update set payload=excluded.payload
 returning kind,digest
 ) insert into c1_components_harness.members
 select p_org,fid,p.kind,p.ordinal,p.digest from projected p join saved s on s.kind=p.kind and s.digest=p.digest;
 -- Checks0251: schema, API format and resolver; frozen extraction rows prove complete metadata.
 if exists(select 1 from c1_components_harness.members m join c1_components_harness.components c on (c.organization_id,c.kind,c.digest)=(m.organization_id,m.kind,m.component_digest)
 where m.organization_id=p_org and m.fact_set_id=fid and ((m.kind='event' and c.payload->>'schema_version' is distinct from 'fingerprint.extract.360.v1')
 or (m.kind='arrival' and c.payload->>'resolver_version' is distinct from 'journey.page.resolver.v1')
 or (m.kind='extraction_manifest' and (c.payload->>'source_format' is null or c.payload->>'source_format' not in ('v3','v4')))))
 or (select count(*) from c1_components_harness.members where organization_id=p_org and fact_set_id=fid and kind='event')<>(select count(*) from c1_components_harness.members where organization_id=p_org and fact_set_id=fid and kind='extraction_manifest') then raise exception 'unavailable'; end if;
 d:=c1_components_harness.root_digest(p_org,fid);
 perform pg_advisory_xact_lock(hashtextextended(p_org::text||d,0));
 select * into old from c1_components_harness.fact_sets where organization_id=p_org and digest=d for share;
 if old.id is not null then
 if old.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 delete from c1_components_harness.members where organization_id=p_org and fact_set_id=fid;
 delete from c1_components_harness.fact_sets where organization_id=p_org and id=fid;
 f:=old;
 else
 created:=clock_timestamp();
 update c1_components_harness.fact_sets set digest=d,created_at=created,expires_at=created+(cfg->'retention'->>'run_ttl_ms')::bigint*interval '1 millisecond' where organization_id=p_org and id=fid returning * into f;
 end if;
 -- Public operation validates all retained components, including an existing reused set.
 perform count(*) from c1_components_harness.read_rows(p_org,f.id,f.digest);
 if f.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 return jsonb_build_object('fact_set_id',f.id,'digest',f.digest,'created_at',agrelli_journey.retained_time_v1(f.created_at),'expires_at',agrelli_journey.retained_time_v1(f.expires_at),'configuration',cfg);
end $$;
create function c1_components_harness.read_rows(p_org uuid,p_id uuid,p_digest text)
returns table(kind text,ordinal bigint,payload jsonb) language plpgsql security invoker set search_path=pg_catalog as $$
declare f c1_components_harness.fact_sets%rowtype;
begin
 select * into f from c1_components_harness.fact_sets where organization_id=p_org and id=p_id for share;
 if f.id is null or f.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 if f.digest is distinct from p_digest or f.digest is null then raise exception 'unavailable'; end if;
 if exists(select 1 from c1_components_harness.members m join c1_components_harness.components c on (c.organization_id,c.kind,c.digest)=(m.organization_id,m.kind,m.component_digest)
 where m.organization_id=p_org and m.fact_set_id=p_id and c.digest is distinct from c1_components_harness.component_digest(p_org,c.kind,c.payload))
 or exists(select 1 from (select m.ordinal,row_number() over(partition by m.kind order by c.payload::text collate "C",m.ordinal) expected
 from c1_components_harness.members m join c1_components_harness.components c on (c.organization_id,c.kind,c.digest)=(m.organization_id,m.kind,m.component_digest)
 where m.organization_id=p_org and m.fact_set_id=p_id) s where s.ordinal<>s.expected)
 or exists(select 1 from unnest(array['source_header','configuration','coverage']) k where (select count(*) from c1_components_harness.members m where m.organization_id=p_org and m.fact_set_id=p_id and m.kind=k)<>1)
 or f.digest is distinct from c1_components_harness.root_digest(p_org,p_id)
 or exists(select 1 from c1_components_harness.members m join c1_components_harness.components c on (c.organization_id,c.kind,c.digest)=(m.organization_id,m.kind,m.component_digest)
 where m.organization_id=p_org and m.fact_set_id=p_id and ((m.kind in ('source_header','configuration') and c.payload->>'organization_id' is distinct from p_org::text)
 or (m.kind='configuration' and c.payload->>'funnel_version_id' is distinct from f.configuration_id::text))) then raise exception 'unavailable'; end if;
 if f.expires_at<=clock_timestamp() then raise exception 'run_expired'; end if;
 return query select m.kind,m.ordinal,c.payload from c1_components_harness.members m
 join c1_components_harness.components c on (c.organization_id,c.kind,c.digest)=(m.organization_id,m.kind,m.component_digest)
 where m.organization_id=p_org and m.fact_set_id=p_id order by m.kind collate "C",m.ordinal;
end $$;`;

/** DDL só será executado pelo invariant explicitamente autorizado no harness. */
export function componentsExperimentSql(source: string, capture: string) {
  return `create schema c1_components_harness;
revoke all on schema c1_components_harness from public,anon,authenticated,service_role,agrelli_worker;
${componentsSourceSql(source, capture)}
${projectionSql}
${storageSql}
revoke all on all tables in schema c1_components_harness from public,anon,authenticated,service_role,agrelli_worker;
revoke all on all functions in schema c1_components_harness from public,anon,authenticated,service_role,agrelli_worker;`;
}

/** Oracle exclusivamente: $1 envelope V1; nunca inserir no caminho C medido. */
export const COMPONENTS_V1_ROWS_SQL = `with v1 as (select $1::jsonb doc), rows as (
 select 'source_header'::text kind,(doc->'source_document')-'events'-'arrivals' payload from v1
 union all select 'configuration',doc->'configuration' from v1
 union all select 'coverage',doc->'coverage' from v1
 union all select k.kind,x.payload from v1 cross join lateral (values
 ('event',doc->'source_document'->'events'),('arrival',doc->'source_document'->'arrivals'),
 ('observation',doc->'observations'),('attribution',doc->'attributions'),('lineage',doc->'lineage'),
 ('extraction_manifest',doc->'extraction_manifest'),('page_catalog',doc->'page_catalog'),('field_catalog',doc->'field_catalog')) k(kind,items)
 cross join lateral jsonb_array_elements(k.items) x(payload)
) select kind,row_number() over(partition by kind order by payload::text collate "C") ordinal,payload from rows order by kind collate "C",ordinal`;
/** $1 V1; $2 org; $3 factset; $4 digest. Mantém diferenças e multiplicidade. */
export const COMPONENTS_ORACLE_SQL = `with expected as materialized (${COMPONENTS_V1_ROWS_SQL}),
actual as materialized (select * from c1_components_harness.read_rows($2::uuid,$3::uuid,$4::text)),
missing as (select kind,payload from expected except all select kind,payload from actual),
extra as (select kind,payload from actual except all select kind,payload from expected),
ordered_missing as (select * from expected except all select * from actual),
ordered_extra as (select * from actual except all select * from expected)
select (select count(*) from missing) missing,(select count(*) from extra) extra,
(select count(*) from ordered_missing) ordered_missing,(select count(*) from ordered_extra) ordered_extra,
(select count(*) from expected) expected_count,(select count(*) from actual) actual_count`;
/** Reconstituição só comparativa, não preserva desempates indefinidos de V1. */
export const COMPONENTS_ORACLE_ENVELOPE_SQL = `with rows as materialized (select * from c1_components_harness.read_rows($1::uuid,$2::uuid,$3::text))
select jsonb_build_object('storage_version','journey.retained-inputs.v1',
'source_document',(select payload from rows where kind='source_header')||jsonb_build_object(
'events',coalesce((select jsonb_agg(payload order by payload->>'snapshot_id',payload::text collate "C") from rows where kind='event'),'[]'::jsonb),
'arrivals',coalesce((select jsonb_agg(payload order by payload->>'arrival_id',payload->>'snapshot_id',payload->>'context_revision_id',payload->>'page_source_id',payload::text collate "C") from rows where kind='arrival'),'[]'::jsonb)),
'configuration',(select payload from rows where kind='configuration'),'coverage',(select payload from rows where kind='coverage'),
'observations',coalesce((select jsonb_agg(payload order by payload->>'snapshot_id',payload->>'dimension',payload->>'field',payload->>'schema_path',(payload->>'ordinal')::int,payload::text collate "C") from rows where kind='observation'),'[]'::jsonb),
'attributions',coalesce((select jsonb_agg(payload order by payload->>'context_revision_id',payload::text collate "C") from rows where kind='attribution'),'[]'::jsonb),
'lineage',coalesce((select jsonb_agg(payload order by payload->>'arrival_id',payload->>'snapshot_id',payload->>'context_revision_id',payload->>'page_source_id',payload::text collate "C") from rows where kind='lineage'),'[]'::jsonb),
'extraction_manifest',coalesce((select jsonb_agg(payload order by payload->>'snapshot_id',payload::text collate "C") from rows where kind='extraction_manifest'),'[]'::jsonb),
'page_catalog',coalesce((select jsonb_agg(payload order by payload->>'id',payload::text collate "C") from rows where kind='page_catalog'),'[]'::jsonb),
'field_catalog',coalesce((select jsonb_agg(payload order by payload->>'catalog_version',payload->>'dimension',payload->>'field',payload::text collate "C") from rows where kind='field_catalog'),'[]'::jsonb)) envelope`;

/** C2 diagnóstico físico: dedupe somente para contar linhas físicas, nunca fatos. */
export const COMPONENTS_SHARING_SQL = `with a as materialized (
 select kind,component_digest from c1_components_harness.members where organization_id=$1::uuid and fact_set_id=$2::uuid
), b as materialized (
 select kind,component_digest from c1_components_harness.members where organization_id=$1::uuid and fact_set_id=$3::uuid
), shared_members as (select * from a intersect all select * from b),
shared_components as (select * from a intersect select * from b),
component_union as (select * from a union select * from b)
select (select count(*) from a)::int a_members,(select count(*) from b)::int b_members,
(select count(*) from shared_members)::int shared_members,(select count(*) from shared_components)::int shared_components,
(select count(*) from component_union)::int union_components,
(select count(*) from c1_components_harness.components c join component_union u on u.kind=c.kind and u.component_digest=c.digest where c.organization_id=$1::uuid)::int physical_rows,
(select count(*) from c1_components_harness.components where organization_id=$1::uuid)::int all_org_components,
(select count(*) from c1_components_harness.components c where c.organization_id=$1::uuid and not exists(
 select 1 from c1_components_harness.members m where m.organization_id=c.organization_id and m.kind=c.kind and m.component_digest=c.digest))::int unreferenced_components`;
