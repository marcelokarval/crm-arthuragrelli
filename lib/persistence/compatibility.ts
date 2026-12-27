import type { PGliteInterface } from "@electric-sql/pglite";

// Recorte de qualificação, não um instalador. Nenhum DDL ou dado de negócio é
// executado aqui. A identidade inclui namespace e assinatura, não só proname.
const inspectSql = `
  WITH ids AS (
    SELECT to_regclass('public.event_log') AS events,
           to_regprocedure('public.fn_touch_updated_at()') AS touch
  )
  SELECT current_setting('server_version') AS version,
    (SELECT string_agg(attname || ':' || format_type(atttypid, atttypmod) ||
       CASE WHEN attnotnull THEN '!' ELSE '' END, ',' ORDER BY attnum)
     FROM pg_attribute WHERE attrelid = events AND attnum > 0 AND NOT attisdropped) AS columns,
    EXISTS (SELECT FROM pg_class WHERE oid = events AND relkind = 'r' AND relrowsecurity) AS secured,
    EXISTS (SELECT FROM pg_index WHERE indrelid = events AND indisvalid AND indisprimary
      AND indexrelid = to_regclass('public.event_log_pkey')
      AND pg_get_indexdef(indexrelid, 1, true) = 'id' AND indnatts = 1) AS pk,
    EXISTS (SELECT FROM pg_index WHERE indrelid = events AND indisvalid AND indisready
      AND indexrelid = to_regclass('public.event_log_org_type_idx')
      AND pg_get_indexdef(indexrelid) =
        'CREATE INDEX event_log_org_type_idx ON public.event_log USING btree (organization_id, event_type, created_at DESC)') AS ordering,
    EXISTS (SELECT FROM pg_proc WHERE oid = touch AND prorettype = 'trigger'::regtype
      AND NOT prosecdef AND proconfig = ARRAY['search_path=public, pg_temp']
      AND regexp_replace(prosrc, '[[:space:]]+', '', 'g') = 'beginnew.updated_at:=now();returnnew;end') AS touch_fn,
    EXISTS (SELECT FROM pg_trigger WHERE tgrelid = events AND tgfoid = touch AND NOT tgisinternal
      AND tgname = 'trg_event_log_touch' AND tgenabled = 'O' AND tgtype = 19
      AND tgqual IS NULL AND cardinality(tgattr::smallint[]) = 0) AS touch_trigger
  FROM ids`;

const eventColumns = [
  "id:uuid!", "organization_id:uuid!", "event_type:text!", "entity_kind:text!", "entity_id:uuid",
  "payload:jsonb!", "metadata:jsonb!", "consumed_by:text[]!", "attempts:smallint!", "last_error:text",
  "next_attempt_at:timestamp with time zone", "status:text!", "created_at:timestamp with time zone!",
  "updated_at:timestamp with time zone!",
].join(",");

// Dependências do recorte de supabase/baseline.sql. Existência no catálogo
// não basta para certificar serviço, contexto autenticado ou efeito de uma RPC.
const missingDependencies = `
  SELECT object, requires FROM (VALUES
    ('public.emit_event(text,text,uuid,jsonb,jsonb,uuid)', 'auth.uid()',
      to_regprocedure('auth.uid()') IS NULL),
    ('public.fn_user_org_ids()', 'auth.uid()', to_regprocedure('auth.uid()') IS NULL),
    ('public.event_log.event_log_select', 'public.fn_user_org_ids()',
      to_regprocedure('public.fn_user_org_ids()') IS NULL),
    ('public.event_log.event_log_select', 'public.fn_is_platform_admin()',
      to_regprocedure('public.fn_is_platform_admin()') IS NULL),
    ('public.event_log.GRANT', 'authenticated', to_regrole('authenticated') IS NULL),
    ('storage.buckets.INSERT', 'storage.buckets', to_regclass('storage.buckets') IS NULL),
    ('public.retrieve_top_k_chunks', 'public.vector', to_regtype('public.vector') IS NULL),
    ('supabase_realtime', 'CREATE PUBLICATION',
      NOT EXISTS (SELECT FROM pg_publication WHERE pubname = 'supabase_realtime'))
  ) AS prerequisites(object, requires, missing) WHERE missing
  UNION ALL
  SELECT 'supabase_realtime', 'public.' || name
  FROM unnest(ARRAY['messages','conversations','crm_leads','ai_agents',
                    'ai_agent_runs','ai_knowledge_sources','crm_lead_activities']) AS tables(name)
  WHERE to_regclass('public.' || name) IS NULL
  ORDER BY 1, 2`;

interface Catalog {
  version: string;
  columns: string | null;
  secured: boolean;
  pk: boolean;
  ordering: boolean;
  touch_fn: boolean;
  touch_trigger: boolean;
}

/** Compara somente os invariantes do recorte testado em schema.test.ts. */
export async function inspectEventSchema(db: Pick<PGliteInterface, "query">) {
  const [catalog] = (await db.query<Catalog>(inspectSql)).rows;
  if (!catalog) throw new Error("Catálogo PostgreSQL indisponível");
  const preserved: string[] = [];
  const blocked: string[] = [];
  const record = (name: string, valid: boolean) => (valid ? preserved : blocked).push(name);
  record("public.event_log", catalog.columns === eventColumns && catalog.secured);
  record("public.event_log_pkey", catalog.pk);
  record("public.event_log_org_type_idx", catalog.ordering);
  record("public.fn_touch_updated_at()", catalog.touch_fn);
  record("public.event_log.trg_event_log_touch", catalog.touch_fn && catalog.touch_trigger);
  const { rows: dependencies } = await db.query<{ object: string; requires: string }>(missingDependencies);
  // O ensaio não cria substitutos. Mesmo sem bloqueio detectado, objetos não
  // exercitados não viram preservados. A matriz não aprova o baseline completo.
  return {
    version: catalog.version,
    preserved,
    transformed: [] as string[],
    blocked: [...new Set([...blocked, ...dependencies.map(({ object }) => object)])],
    dependencies,
  };
}
