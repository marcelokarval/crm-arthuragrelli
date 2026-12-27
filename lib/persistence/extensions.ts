import type { PGliteInterface } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { pgmq } from "@electric-sql/pglite-pgmq";
import { vector } from "@electric-sql/pglite-pgvector";

// Necessário a cada abertura do PGlite, inclusive para volumes já preparados.
export const databaseExtensions = { vector, pgmq, pgcrypto, pg_trgm } as const;

// Executar somente na preparação explícita, nunca ao atender uma requisição.
export async function installExtensions(db: Pick<PGliteInterface, "transaction">) {
  await db.transaction(async (tx) => {
    await tx.exec(`
      CREATE EXTENSION IF NOT EXISTS vector SCHEMA public VERSION '0.8.7';
      CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA public VERSION '1.4';
      CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA public VERSION '1.6';
      CREATE EXTENSION IF NOT EXISTS pgmq VERSION '1.13.0';
    `);
    // IF NOT EXISTS não confere o namespace nem a versão SQL instalada.
    const mismatch = await tx.query<{ expected: string }>(`
      SELECT name || ':' || ns || '@' || version AS expected
      FROM (VALUES ('vector','public','0.8.7'), ('pgcrypto','public','1.4'),
                   ('pg_trgm','public','1.6'), ('pgmq','pgmq','1.13.0')) AS required(name, ns, version)
      WHERE NOT EXISTS (SELECT FROM pg_catalog.pg_extension e
        JOIN pg_catalog.pg_namespace n ON n.oid = e.extnamespace
        WHERE e.extname = required.name AND e.extversion = required.version AND n.nspname = required.ns)`);
    if (mismatch.rows[0]) throw new Error(`Extensão incompatível: ${mismatch.rows[0].expected}`);

    const { rows } = await tx.query(`
      SELECT 1 FROM pg_catalog.pg_opclass c
      JOIN pg_catalog.pg_am a ON a.oid = c.opcmethod
      WHERE c.opcnamespace = 'public'::regnamespace AND c.opcname = 'vector_cosine_ops'
        AND a.amname = 'ivfflat' AND c.opcintype = 'public.vector'::regtype
        AND EXISTS (SELECT FROM pg_catalog.pg_amop o WHERE o.amopfamily = c.opcfamily
          AND o.amopopr = to_regoperator('public.<=>(public.vector,public.vector)')
          AND o.amoppurpose = 'o')`);
    if (!rows.length) throw new Error("vector:ivfflat:vector_cosine_ops (<=>)");
    const capability = await tx.query<{ fault: string | null }>(`
      SELECT CASE
        WHEN to_regprocedure('public.gen_random_bytes(integer)') IS NULL THEN 'pgcrypto:gen_random_bytes'
        WHEN to_regprocedure('public.digest(text,text)') IS NULL THEN 'pgcrypto:digest(text,text)'
        WHEN to_regprocedure('public.digest(bytea,text)') IS NULL THEN 'pgcrypto:digest(bytea,text)'
        WHEN to_regprocedure('public.pgp_sym_encrypt(text,text,text)') IS NULL THEN 'pgcrypto:pgp_sym_encrypt'
        WHEN to_regprocedure('public.pgp_sym_decrypt(bytea,text)') IS NULL THEN 'pgcrypto:pgp_sym_decrypt'
        WHEN to_regoperator('public.%(text,text)') IS NULL THEN 'pg_trgm:%'
        WHEN NOT EXISTS (SELECT FROM pg_catalog.pg_opclass c
          JOIN pg_catalog.pg_am a ON a.oid = c.opcmethod
          WHERE c.opcnamespace = 'public'::regnamespace AND c.opcname = 'gin_trgm_ops'
            AND a.amname = 'gin' AND c.opcintype = 'text'::regtype) THEN 'pg_trgm:gin_trgm_ops'
        WHEN to_regprocedure('pg_catalog.gen_random_uuid()') IS NULL THEN 'uuid:gen_random_uuid'
      END AS fault`);
    if (capability.rows[0]?.fault) throw new Error(capability.rows[0].fault);

    const missing = await tx.query<{ signature: string }>(`
      SELECT signature FROM unnest(ARRAY[
        'pgmq.create(text)', 'pgmq.send(text,jsonb)',
        'pgmq.send(text,jsonb,jsonb,timestamp with time zone)', 'pgmq.read(text,integer,integer,jsonb)',
        'pgmq.set_vt(text,bigint,timestamp with time zone)', 'pgmq.archive(text,bigint)'
      ]) AS required(signature) WHERE to_regprocedure(signature) IS NULL`);
    if (missing.rows[0]) throw new Error(`PGMQ: ${missing.rows[0].signature}`);
  });
}
