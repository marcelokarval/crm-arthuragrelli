// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

import { databaseExtensions, installExtensions } from "@/lib/persistence/extensions";

async function isolated(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "agrelli-ext-"));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function opened(dir: string, run: (db: PGlite) => Promise<void>) {
  const db = await PGlite.create(dir, { extensions: databaseExtensions });
  try {
    await run(db);
  } finally {
    await db.close();
  }
}

it("AC-EXTENSOES-1: o runtime disponibiliza os módulos antes de instalar qualquer objeto", async () => {
  await isolated((dir) => opened(dir, async (db) => {
    const result = await db.query(`SELECT name, installed_version FROM pg_available_extensions
      WHERE name IN ('pgcrypto','pg_trgm','vector','pgmq') ORDER BY name`);
    expect(result.rows).toEqual(["pg_trgm", "pgcrypto", "pgmq", "vector"].map((name) => ({
      name, installed_version: null,
    })));
  }));
}, 60_000);

it("AC-EXTENSOES-1: instalação explícita valida versões, cosseno em 1536 dimensões, GIN, UUID e criptografia", async () => {
  await isolated(async (dir) => {
    await opened(dir, async (db) => {
      await installExtensions(db);
      const { rows } = await db.query(`SELECT extname, extversion, extnamespace::regnamespace::text AS ns
        FROM pg_extension WHERE extname IN ('pgcrypto','pg_trgm','vector','pgmq') ORDER BY extname`);
      expect(rows).toEqual([
        { extname: "pg_trgm", extversion: "1.6", ns: "public" },
        { extname: "pgcrypto", extversion: "1.4", ns: "public" },
        { extname: "pgmq", extversion: "1.13.0", ns: "pgmq" },
        { extname: "vector", extversion: "0.8.7", ns: "public" },
      ]);
      await db.exec(`CREATE TABLE cases (id integer PRIMARY KEY, embedding public.vector(1536), label text);
        INSERT INTO cases VALUES (1, array_fill(1::real, ARRAY[1536])::vector, 'Agrelli'),
          (2, array_fill(-1::real, ARRAY[1536])::vector, 'Outro'),
          (3, (array_fill(1::real, ARRAY[768]) || array_fill(-1::real, ARRAY[768]))::vector, 'Terceiro');
        CREATE INDEX by_cosine ON cases USING ivfflat (embedding public.vector_cosine_ops) WITH (lists=1);
        CREATE INDEX by_label ON cases USING gin (label public.gin_trgm_ops);`);
    });
    await opened(dir, async (db) => {
      await installExtensions(db);
      const { rows } = await db.query(`SELECT id, vector_dims(embedding) AS dims,
          embedding <=> array_fill(1::real, ARRAY[1536])::vector AS distance
        FROM cases ORDER BY distance LIMIT 3`);
      expect(rows).toEqual([{ id: 1, dims: 1536, distance: 0 }, { id: 3, dims: 1536, distance: 1 }, { id: 2, dims: 1536, distance: 2 }]);
      expect((await db.query(`SELECT id FROM cases WHERE label % 'agrelli'`)).rows).toEqual([{ id: 1 }]);
      expect((await db.query(`SELECT uuid_extract_version(gen_random_uuid())::int AS version,
        length(gen_random_bytes(24)) AS bytes,
        pgp_sym_decrypt(pgp_sym_encrypt('controle', 'sintetico', 'cipher-algo=aes256'), 'sintetico') AS value`)).rows)
        .toEqual([{ version: 4, bytes: 24, value: "controle" }]);
    });
  });
}, 60_000);

it("AC-EXTENSOES-2: ausência da classe IVFFlat bloqueia o preparo e reverte o restante", async () => {
  await isolated((dir) => opened(dir, async (db) => {
    await db.exec(`CREATE EXTENSION vector;
      ALTER OPERATOR CLASS public.vector_cosine_ops USING ivfflat RENAME TO nao_disponivel;`);
    await expect(installExtensions(db)).rejects.toThrow("vector:ivfflat:vector_cosine_ops");
    expect((await db.query(`SELECT extname FROM pg_extension WHERE extname IN ('vector','pgcrypto','pg_trgm','pgmq')`)).rows)
      .toEqual([{ extname: "vector" }]);
    await db.exec("ALTER OPERATOR CLASS public.nao_disponivel USING ivfflat RENAME TO vector_cosine_ops");
    await installExtensions(db);
  }));
}, 60_000);

it("AC-EXTENSOES-3: PGMQ persiste só o commit e arquiva a reentrega após expiração", async () => {
  await isolated(async (dir) => {
    let id = "";
    const read = async (db: PGlite) => (await db.query(`SELECT msg_id::text AS id, read_ct, message
      FROM pgmq.read('agrelli_qualificacao', 120, 4)`)).rows;
    await opened(dir, async (db) => {
      await installExtensions(db);
      await db.exec("SELECT pgmq.create('agrelli_qualificacao')");
      await db.exec(`BEGIN; SELECT pgmq.send('agrelli_qualificacao', '{"job":"cancelado"}'::jsonb); ROLLBACK;`);
      const { rows } = await db.transaction((tx) => tx.query<{ id: string }>(
        "SELECT pgmq.send('agrelli_qualificacao', $1::jsonb)::text AS id", [JSON.stringify({ job: "confirmado" })],
      ));
      id = rows[0]?.id ?? "";
      expect(id).toMatch(/^[1-9][0-9]*$/);
    });
    await opened(dir, async (db) => {
      const message = { job: "confirmado" };
      expect(await read(db)).toEqual([{ id, read_ct: 1, message }]);
      expect(await read(db)).toEqual([]);
      // Vencer a janela pelo relógio do banco, sem espera artificial.
      await db.query(`SELECT * FROM pgmq.set_vt('agrelli_qualificacao', $1::bigint,
        clock_timestamp() - interval '1 second')`, [id]);
      expect(await read(db)).toEqual([{ id, read_ct: 2, message }]);
      const result = await db.query("SELECT pgmq.archive('agrelli_qualificacao', $1::bigint) AS ok", [id]);
      expect(result.rows).toEqual([{ ok: true }]);
    });
    await opened(dir, async (db) => {
      expect(await read(db)).toEqual([]);
      expect((await db.query("SELECT msg_id::text AS id FROM pgmq.a_agrelli_qualificacao")).rows).toEqual([{ id }]);
      expect((await db.query("SELECT count(*)::int AS n FROM pgmq.q_agrelli_qualificacao")).rows).toEqual([{ n: 0 }]);
    });
  });
}, 60_000);

it("AC-EXTENSOES-3: não libera PGMQ quando o arquivamento por ID não está disponível", async () => {
  await isolated((dir) => opened(dir, async (db) => {
    await db.exec(`CREATE EXTENSION pgmq;
      ALTER FUNCTION pgmq.archive(text, bigint) RENAME TO arquivo_indisponivel;`);
    await expect(installExtensions(db)).rejects.toThrow("pgmq.archive(text,bigint)");
  }));
}, 60_000);

it("AC-EXTENSOES-2: IF NOT EXISTS não certifica módulo instalado no schema incorreto", async () => {
  await isolated((dir) => opened(dir, async (db) => {
    await db.exec("CREATE SCHEMA outro; CREATE EXTENSION pg_trgm SCHEMA outro");
    await expect(installExtensions(db)).rejects.toThrow("pg_trgm:public@1.6");
    expect((await db.query("SELECT to_regtype('public.vector') AS vetor")).rows).toEqual([{ vetor: null }]);
  }));
}, 60_000);

it.each([
  ["ALTER FUNCTION public.gen_random_bytes(integer) RENAME TO bytes_ausentes", "pgcrypto:gen_random_bytes"],
  ["ALTER OPERATOR CLASS public.gin_trgm_ops USING gin RENAME TO sem_trigramas", "pg_trgm:gin_trgm_ops"],
])("AC-EXTENSOES-2: recusa capacidade parcial: %s", async (alter, reason) => {
  await isolated((dir) => opened(dir, async (db) => {
    await installExtensions(db);
    await db.exec(alter);
    await expect(installExtensions(db)).rejects.toThrow(reason);
  }));
}, 60_000);

it("AC-EXTENSOES-3: a assinatura curta de send não basta sem a implementação delegada", async () => {
  await isolated((dir) => opened(dir, async (db) => {
    await db.exec("CREATE EXTENSION pgmq; SELECT pgmq.create('agrelli_r1')");
    await db.exec(`ALTER FUNCTION pgmq.send(text,jsonb,jsonb,timestamptz) RENAME TO envio_ausente`);
    expect((await db.query(`SELECT to_regprocedure('pgmq.send(text,jsonb)') IS NOT NULL AS curta`)).rows)
      .toEqual([{ curta: true }]);
    await expect(db.query("SELECT * FROM pgmq.send('agrelli_r1', '{}'::jsonb)"))
      .rejects.toMatchObject({ code: "42883" });
    await expect(installExtensions(db)).rejects.toThrow("pgmq.send(text,jsonb,jsonb,timestamp with time zone)");
    expect((await db.query("SELECT count(*)::int AS n FROM pgmq.q_agrelli_r1")).rows).toEqual([{ n: 0 }]);
  }));
}, 60_000);

it("AC-EXTENSOES-1: traduz as referências de pgcrypto sem recriar o namespace legado", async () => {
  await isolated((dir) => opened(dir, async (db) => {
    await installExtensions(db);
    const expected = "1dfbdde6410ab51a811ae7e551c89cff5e8cb7153b7a28a9e178584430f844d4";
    const { rows } = await db.query(`SELECT
      to_regprocedure('extensions.gen_random_bytes(integer)') AS legacy_bytes,
      to_regprocedure('extensions.digest(text,text)') AS legacy_text,
      to_regprocedure('extensions.digest(bytea,text)') AS legacy_binary,
      length(encode(public.gen_random_bytes(24), 'hex')) AS token_length,
      encode(public.digest($1::text, 'sha256'), 'hex') AS text_hash,
      encode(public.digest(convert_to($1::text, 'UTF8'), 'sha256'), 'hex') AS binary_hash`, ["Ação"]);
    expect(rows).toEqual([{
      legacy_bytes: null, legacy_text: null, legacy_binary: null,
      token_length: 48, text_hash: expected, binary_hash: expected,
    }]);
  }));
}, 60_000);

it.each([
  ["ALTER FUNCTION public.digest(text,text) RENAME TO sem_texto", "pgcrypto:digest(text,text)"],
  ["ALTER FUNCTION public.digest(bytea,text) RENAME TO sem_bytes", "pgcrypto:digest(bytea,text)"],
])("AC-EXTENSOES-2: recusa digest incompleto: %s", async (alter, reason) => {
  await isolated((dir) => opened(dir, async (db) => {
    await installExtensions(db);
    await db.exec(alter);
    await expect(installExtensions(db)).rejects.toThrow(reason);
  }));
}, 60_000);
