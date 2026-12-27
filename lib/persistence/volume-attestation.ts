import type { PGliteInterface } from "@electric-sql/pglite";
import { DataServiceError } from "./contracts/errors";

type CatalogReader = Pick<PGliteInterface, "query">;

const metadataSql = `
  SELECT count(*) = 4 AS valid
  FROM pg_catalog.pg_attribute a
  JOIN pg_catalog.pg_class c ON c.oid = a.attrelid
  JOIN (VALUES ('singleton', 'pg_catalog.bool'::regtype), ('database_id', 'pg_catalog.text'::regtype),
               ('schema_version', 'pg_catalog.int4'::regtype), ('marker', 'pg_catalog.text'::regtype))
       AS expected(name, type) ON a.attname = expected.name AND a.atttypid = expected.type
  WHERE c.oid = pg_catalog.to_regclass('agrelli_persistence.volume_state')
    AND c.relkind = 'r' AND NOT c.relrowsecurity AND a.attnum > 0 AND NOT a.attisdropped AND a.attnotnull`;

// Contrasta os objetos exigidos em F1.02 sem usar o instalador daquela tarefa.
const capabilitiesSql = `
  WITH installed AS (
    SELECT e.extname FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid = e.extnamespace
    JOIN (VALUES ('vector','public','0.8.7'), ('pgcrypto','public','1.4'),
                 ('pg_trgm','public','1.6'), ('pgmq','pgmq','1.13.0'))
         AS expected(name, schema, version) ON (e.extname, n.nspname, e.extversion) = (expected.name, expected.schema, expected.version)
  ), classes AS (
    SELECT c.opcname, c.opcfamily, c.opcintype, a.amname FROM pg_catalog.pg_opclass c
    JOIN pg_catalog.pg_am a ON a.oid = c.opcmethod
    WHERE c.opcnamespace = pg_catalog.to_regnamespace('public')
  )
  SELECT extname AS capability FROM installed
  WHERE CASE extname
    WHEN 'vector' THEN EXISTS (
      SELECT FROM classes c JOIN pg_catalog.pg_amop o ON o.amopfamily = c.opcfamily
      WHERE c.opcname = 'vector_cosine_ops' AND c.amname = 'ivfflat'
        AND c.opcintype = pg_catalog.to_regtype('public.vector') AND o.amoppurpose = 'o'
        AND o.amopopr = pg_catalog.to_regoperator('public.<=>(public.vector,public.vector)'))
    WHEN 'pg_trgm' THEN pg_catalog.to_regoperator('public.%(text,text)') IS NOT NULL AND EXISTS (
      SELECT FROM classes WHERE opcname = 'gin_trgm_ops' AND amname = 'gin' AND opcintype = 'pg_catalog.text'::regtype)
    WHEN 'pgcrypto' THEN NOT EXISTS (SELECT FROM pg_catalog.unnest(ARRAY[
      'public.gen_random_bytes(integer)', 'public.digest(text,text)', 'public.digest(bytea,text)',
      'public.pgp_sym_encrypt(text,text,text)', 'public.pgp_sym_decrypt(bytea,text)'
    ]) AS signatures(signature) WHERE pg_catalog.to_regprocedure(signature) IS NULL)
    -- Dependências estáticas do ciclo F1.02 no SQL de PGMQ 1.13.0.
    -- As relações q_* e a_* são criadas por fila e não fazem parte da admissão.
    WHEN 'pgmq' THEN NOT EXISTS (
      SELECT FROM (VALUES
        ('pgmq.create(text)', 'pg_catalog.void', false),
        ('pgmq.create_non_partitioned(text)', 'pg_catalog.void', false),
        ('pgmq.validate_queue_name(text)', 'pg_catalog.void', false),
        ('pgmq.acquire_queue_lock(text)', 'pg_catalog.void', false),
        ('pgmq.format_table_name(text,text)', 'pg_catalog.text', false),
        ('pgmq.send(text,jsonb)', 'pg_catalog.int8', true),
        ('pgmq.send(text,jsonb,jsonb,timestamp with time zone)', 'pg_catalog.int8', true),
        ('pgmq.read(text,integer,integer,jsonb)', 'pgmq.message_record', true),
        ('pgmq.set_vt(text,bigint,timestamp with time zone)', 'pgmq.message_record', true),
        ('pgmq.archive(text,bigint)', 'pg_catalog.bool', false)
      ) AS required(signature, return_type, returns_set)
      WHERE NOT EXISTS (SELECT FROM pg_catalog.pg_proc p
        WHERE p.oid = pg_catalog.to_regprocedure(required.signature) AND p.prokind = 'f'
          AND p.prorettype = pg_catalog.to_regtype(required.return_type) AND p.proretset = required.returns_set)
    ) AND EXISTS (
      SELECT FROM pg_catalog.pg_class c
      WHERE c.oid = pg_catalog.to_regclass('pgmq.meta') AND c.relkind = 'r'
        AND NOT EXISTS (
          SELECT FROM (VALUES ('queue_name', 'pg_catalog.varchar', false),
                              ('is_partitioned', 'pg_catalog.bool', false),
                              ('is_unlogged', 'pg_catalog.bool', false),
                              ('created_at', 'pg_catalog.timestamptz', true)) AS required(name, type, needs_default)
          WHERE NOT EXISTS (SELECT FROM pg_catalog.pg_attribute a
            WHERE a.attrelid = c.oid AND a.attname = required.name AND a.attnum > 0 AND NOT a.attisdropped
              AND a.atttypid = pg_catalog.to_regtype(required.type) AND a.attnotnull
              AND (NOT required.needs_default OR a.atthasdef))
        )
    ) AND (
      SELECT pg_catalog.array_agg(a.attname::text || ':' || pg_catalog.format_type(a.atttypid, a.atttypmod) ORDER BY a.attnum)
      FROM pg_catalog.pg_type t
      JOIN pg_catalog.pg_class c ON c.oid = t.typrelid AND c.relkind = 'c'
      JOIN pg_catalog.pg_attribute a ON a.attrelid = c.oid
      WHERE t.oid = pg_catalog.to_regtype('pgmq.message_record') AND a.attnum > 0 AND NOT a.attisdropped
    ) = ARRAY['msg_id:bigint', 'read_ct:integer', 'enqueued_at:timestamp with time zone',
              'last_read_at:timestamp with time zone', 'vt:timestamp with time zone', 'message:jsonb', 'headers:jsonb']
  END
  UNION ALL SELECT 'uuid' WHERE pg_catalog.to_regprocedure('pg_catalog.gen_random_uuid()') IS NOT NULL`;

export async function readVolumeMarker(db: CatalogReader) {
  const { rows: [shape] } = await db.query<{ valid: boolean }>(metadataSql);
  if (!shape?.valid) throw new DataServiceError("unavailable");

  const { rows } = await db.query<{ singleton: boolean; database_id: string; schema_version: number; marker: string }>(
    `SELECT singleton, database_id, schema_version, marker FROM agrelli_persistence.volume_state LIMIT 2`);
  const [state] = rows;
  return rows.length === 1 && state?.singleton === true ? state : undefined;
}

export async function attestVolumeCapabilities(db: CatalogReader, required: readonly string[]) {
  const { rows: capabilities } = await db.query<{ capability: string }>(capabilitiesSql);
  const available = capabilities.map((row) => row.capability);
  if (!required.every((capability) => available.includes(capability))) throw new DataServiceError("unavailable");
  return available;
}
