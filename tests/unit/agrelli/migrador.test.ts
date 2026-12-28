// @vitest-environment node
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { afterEach, expect, it } from "vitest";
import { z } from "zod";
import { databaseExtensions } from "@/lib/persistence/extensions";
import { migratePglite, type PgliteMigration } from "@/lib/persistence/migrate";
import { acquireVolume } from "@/lib/persistence/owner";
import { startDataService } from "@/workers/data-service";

const identity = { databaseId: "volume-sintetico", marker: "marca-sintetica" };
const install = { ...identity, mode: "install" } as const;
const update = { ...identity, mode: "update" } as const;
const scratch: string[] = [];

afterEach(async () => {
  for (const path of scratch.splice(0)) await rm(path, { recursive: true, force: true });
});

async function directory() {
  const root = await mkdtemp(join(tmpdir(), "agrelli-migrador-"));
  scratch.push(root);
  const path = join(root, "volume");
  await mkdir(path, { mode: 0o700 });
  return path;
}

async function withVolume<T>(path: string, action: (db: PGlite) => Promise<T>) {
  const owner = acquireVolume(path);
  const db = await PGlite.create(path, { extensions: databaseExtensions });
  try {
    owner.assertCurrent();
    return await action(db);
  } finally {
    await db.close();
    owner.release();
  }
}

function migration(version: number, sql: string, precondition = "SELECT true AS ok",
  postcondition = "SELECT true AS ok"): PgliteMigration {
  const digest = createHash("sha256").update(JSON.stringify([sql, precondition, postcondition])).digest("hex");
  return { version, digest, sql, precondition, postcondition };
}

const fixtureV2 = migration(2, `
  ALTER TABLE public.fixture_positions ADD COLUMN upgraded boolean NOT NULL DEFAULT false;
  UPDATE public.fixture_positions SET amount = amount + 0.10, upgraded = true;
  CREATE INDEX fixture_positions_amount_idx ON public.fixture_positions (amount);
`, `SELECT EXISTS (SELECT FROM public.fixture_positions WHERE ref = 'evento-A') AS ok`, `
  SELECT to_regclass('public.fixture_positions_amount_idx') IS NOT NULL
    AND EXISTS (SELECT FROM public.fixture_positions WHERE ref = 'evento-A' AND upgraded) AS ok
`);

async function populate(db: PGlite) {
  await migratePglite(db, install);
  await db.exec(`CREATE TABLE public.fixture_positions (
    position bigint GENERATED ALWAYS AS IDENTITY (START WITH 9007199254740993) PRIMARY KEY,
    ref text NOT NULL UNIQUE, amount numeric(10,2) NOT NULL, note text
  );
  INSERT INTO public.fixture_positions (ref, amount, note) VALUES
    ('evento-A', 19.90, NULL), ('evento-B', 0.00, ''), ('removido', 3.00, '');
  DELETE FROM public.fixture_positions WHERE ref = 'removido';
  CREATE TABLE public.fixture_cursor (position bigint NOT NULL);
  INSERT INTO public.fixture_cursor VALUES (9007199254740993);`);
}

const rowsSql = `SELECT position::text, ref, amount::text, note FROM public.fixture_positions ORDER BY position`;
const historySql = `SELECT version, digest FROM agrelli_persistence.schema_migrations ORDER BY version`;
const oldRows = [
  { position: "9007199254740993", ref: "evento-A", amount: "19.90", note: null },
  { position: "9007199254740994", ref: "evento-B", amount: "0.00", note: "" },
];
const updatedRows = [{ ...oldRows[0], amount: "20.00" }, { ...oldRows[1], amount: "0.10" }];

it("AC-MIGRADOR-1: aplicar e reaplicar a mesma versão não repete o efeito nem o registro", async () => {
  const path = await directory();
  await withVolume(path, async (db) => {
    await populate(db);
    // Outra tentativa concorrente na sessão deve observar o commit ou esperar por ele.
    await Promise.all([migratePglite(db, update, [fixtureV2]), migratePglite(db, update, [fixtureV2])]);
    expect((await db.query(rowsSql)).rows).toEqual(updatedRows);
    const first = (await db.query(historySql)).rows;
    expect(first).toEqual([{ version: 1, digest: expect.stringMatching(/^[a-f0-9]{64}$/) },
      { version: 2, digest: fixtureV2.digest }]);
    await migratePglite(db, update, [fixtureV2]);
    expect((await db.query(historySql)).rows).toEqual(first);
    expect((await db.query(rowsSql)).rows).toEqual(updatedRows);
  });
}, 35_000);

it("AC-MIGRADOR-2: recusa outra definição de versão aplicada antes de executar a seguinte", async () => {
  const path = await directory();
  const changed = migration(2, "UPDATE public.fixture_positions SET amount = 0");
  const later = migration(3, "UPDATE public.fixture_positions SET note = 'não deve executar'");
  await withVolume(path, async (db) => {
    await populate(db);
    await migratePglite(db, update, [fixtureV2]);
    await expect(migratePglite(db, update, [changed, later])).rejects.toThrow(/histórico.*2/i);
  });
  await withVolume(path, async (db) => {
    expect((await db.query(rowsSql)).rows).toEqual(updatedRows);
    expect((await db.query(historySql)).rows).toEqual([
      { version: 1, digest: expect.stringMatching(/^[a-f0-9]{64}$/) }, { version: 2, digest: fixtureV2.digest },
    ]);
    expect((await db.query("SELECT schema_version FROM agrelli_persistence.volume_state")).rows).toEqual([{ schema_version: 2 }]);
  });
}, 35_000);

it("AC-MIGRADOR-2: valida digest fixado, ordem, duplicata e o prefixo anterior a qualquer SQL pendente", async () => {
  const path = await directory();
  const third = migration(3, "UPDATE public.fixture_positions SET note = 'não deve executar'");
  await withVolume(path, async (db) => {
    await populate(db);
    await expect(migratePglite(db, update, [fixtureV2, { ...third, sql: `${third.sql}; SELECT 1` }]))
      .rejects.toThrow(/digest.*3/i);
    for (const catalog of [[third, fixtureV2], [third], [fixtureV2, fixtureV2]]) {
      await expect(migratePglite(db, update, catalog)).rejects.toThrow(/ordem/i);
    }
    expect((await db.query(rowsSql)).rows).toEqual(oldRows);
    await db.query("INSERT INTO agrelli_persistence.schema_migrations (version, digest) VALUES ($1, $2)", [3, third.digest]);
    await expect(migratePglite(db, update, [fixtureV2, third])).rejects.toThrow(/histórico.*2/i);
    expect((await db.query(rowsSql)).rows).toEqual(oldRows);
  });
}, 35_000);

async function inspectThroughPort(path: string, schemaVersion: number) {
  const port = await startDataService({ engine: "pglite", dataDir: path }, {
    ...identity, schemaVersion, capabilities: ["vector", "pgcrypto", "pg_trgm", "pgmq", "uuid"],
  }, { inspect: { kind: "read", input: z.strictObject({}) } }, (db) => ({
    async execute(_operation, _input, ctx) {
      const facts = await db.query(rowsSql);
      const positions = await db.query("SELECT position::text FROM public.fixture_cursor");
      const history = await db.query(historySql);
      const state = await db.query("SELECT database_id, schema_version, marker FROM agrelli_persistence.volume_state");
      const indexes = await db.query(`SELECT indexname, indexdef FROM pg_catalog.pg_indexes
        WHERE schemaname = 'public' AND tablename = 'fixture_positions' ORDER BY indexname`);
      return { status: "ok", requestId: ctx.requestId, revision: String(schemaVersion),
        data: { facts: facts.rows, positions: positions.rows, history: history.rows, indexes: indexes.rows, state: state.rows } };
    },
    async lookupReceipt(_key, ctx) { return { status: "pending", requestId: ctx.requestId }; },
  }));
  try {
    return await port.execute("inspect", {}, {
      version: 1, requestId: "renovacao", actorId: "sintetico", organizationId: "org-fixture",
      purpose: "ensaio", deadlineMs: Date.now() + 10_000,
    });
  } finally { await port.close(); }
}

async function nextPosition(db: PGlite) {
  return (await db.query(`INSERT INTO public.fixture_positions (ref, amount) VALUES ('evento-C', 0)
    RETURNING position::text`)).rows;
}

const originalIndexes = [
  { indexname: "fixture_positions_pkey", indexdef: expect.stringContaining("USING btree (\"position\")") },
  { indexname: "fixture_positions_ref_key", indexdef: expect.stringContaining("USING btree (ref)") },
];

it("AC-MIGRADOR-3: instala no volume vazio, atualiza povoado e admite a mesma base pela porta real", async () => {
  const path = await directory();
  await withVolume(path, populate);
  await withVolume(path, (db) => migratePglite(db, update, [fixtureV2]));
  await expect(inspectThroughPort(path, 2)).resolves.toMatchObject({ status: "ok", data: {
    facts: updatedRows, positions: [{ position: "9007199254740993" }],
    history: [{ version: 1, digest: expect.stringMatching(/^[a-f0-9]{64}$/) }, { version: 2, digest: fixtureV2.digest }],
    state: [{ database_id: identity.databaseId, schema_version: 2, marker: identity.marker }],
    indexes: [
      { indexname: "fixture_positions_amount_idx", indexdef: expect.stringContaining("USING btree (amount)") },
      ...originalIndexes,
    ],
  } });
  await expect(withVolume(path, nextPosition)).resolves.toEqual([{ position: "9007199254740996" }]);
}, 45_000);

it.each([
  ["estrutura do marcador", "ALTER TABLE agrelli_persistence.volume_state ALTER COLUMN database_id DROP NOT NULL;"],
  ["capacidade PGMQ", "ALTER FUNCTION pgmq.format_table_name(text, text) RENAME TO nome_de_fixture;"],
])("AC-MIGRADOR-3: reverte a atualização se %s impedir a admissão", async (_label, incompatibleDdl) => {
  const path = await directory();
  const incompatible = migration(2, `${fixtureV2.sql}\n${incompatibleDdl}`, fixtureV2.precondition, fixtureV2.postcondition);
  await withVolume(path, populate);
  await expect.soft(withVolume(path, (db) => migratePglite(db, update, [incompatible]))).rejects.toThrow();
  await expect.soft(inspectThroughPort(path, 1)).resolves.toMatchObject({ status: "ok", data: {
    facts: oldRows, positions: [{ position: "9007199254740993" }],
    history: [{ version: 1, digest: expect.stringMatching(/^[a-f0-9]{64}$/) }],
    state: [{ database_id: identity.databaseId, schema_version: 1, marker: identity.marker }],
    indexes: originalIndexes,
  } });
  await withVolume(path, async (db) => {
    expect.soft((await db.query(rowsSql)).rows).toEqual(oldRows);
    expect.soft((await db.query(historySql)).rows).toHaveLength(1);
    expect(await nextPosition(db)).toEqual([{ position: "9007199254740996" }]);
  });
}, 45_000);

it("AC-MIGRADOR-3: falhas de pré e pós-condição não publicam avanço no volume", async () => {
  const path = await directory();
  const no = "SELECT false AS ok";
  const writes = "UPDATE public.fixture_positions SET amount = 0";
  await withVolume(path, async (db) => {
    await populate(db);
    await expect(migratePglite(db, update, [migration(2, "SELECT 1/0", no)])).rejects.toThrow(/pré-condição.*2/i);
    // A segunda versão pendente falha após a anterior ter alterado linhas e catálogo.
    await expect(migratePglite(db, update, [fixtureV2, migration(3, writes, undefined, no)]))
      .rejects.toThrow(/pós-condição.*3/i);
  });
  await withVolume(path, async (db) => {
    expect((await db.query(rowsSql)).rows).toEqual(oldRows);
    expect((await db.query(historySql)).rows).toEqual([{ version: 1, digest: expect.stringMatching(/^[a-f0-9]{64}$/) }]);
    expect((await db.query("SELECT to_regclass('public.fixture_positions_amount_idx') AS idx")).rows).toEqual([{ idx: null }]);
  });
}, 35_000);

it("AC-MIGRADOR-3: erro diferido no COMMIT reverte valor, índice, registro e versão do marcador", async () => {
  const path = await directory();
  const deferred = migration(2, `
    ${fixtureV2.sql}
    CREATE TABLE public.fixture_dependency (parent text REFERENCES public.fixture_positions(ref)
      DEFERRABLE INITIALLY DEFERRED);
    INSERT INTO public.fixture_dependency VALUES ('referência-ausente');
  `, fixtureV2.precondition, "SELECT EXISTS (SELECT FROM public.fixture_dependency) AS ok");
  await withVolume(path, async (db) => {
    await populate(db);
    await expect(migratePglite(db, update, [deferred])).rejects.toMatchObject({ code: "23503" });
  });
  await withVolume(path, async (db) => {
    expect((await db.query(rowsSql)).rows).toEqual(oldRows);
    expect((await db.query(historySql)).rows).toEqual([{ version: 1, digest: expect.stringMatching(/^[a-f0-9]{64}$/) }]);
    expect((await db.query("SELECT schema_version FROM agrelli_persistence.volume_state")).rows).toEqual([{ schema_version: 1 }]);
    expect((await db.query("SELECT to_regclass('public.fixture_dependency') AS relation")).rows).toEqual([{ relation: null }]);
    await migratePglite(db, update, [fixtureV2]);
    expect((await db.query(rowsSql)).rows).toEqual(updatedRows);
  });
}, 35_000);

it("AC-MIGRADOR-3: um COMMIT incluído por engano no SQL da versão não separa efeito e registro", async () => {
  const path = await directory();
  const prematureCommit = migration(2, "UPDATE public.fixture_positions SET amount = 0; COMMIT;");
  await withVolume(path, async (db) => {
    await populate(db);
    await expect(migratePglite(db, update, [prematureCommit])).rejects.toThrow();
  });
  await withVolume(path, async (db) => {
    expect((await db.query(rowsSql)).rows).toEqual(oldRows);
    expect((await db.query(historySql)).rows).toHaveLength(1);
  });
}, 35_000);

it("AC-MIGRADOR-3: uma pós-condição inválida não pode confirmar o DDL da versão", async () => {
  const path = await directory();
  await withVolume(path, async (db) => {
    await populate(db);
    const invalid = migration(2, fixtureV2.sql, fixtureV2.precondition, "COMMIT");
    await expect(migratePglite(db, update, [invalid])).rejects.toThrow();
  });
  await withVolume(path, async (db) => {
    expect((await db.query(rowsSql)).rows).toEqual(oldRows);
    expect((await db.query(historySql)).rows).toHaveLength(1);
    expect((await db.query("SELECT to_regclass('public.fixture_positions_amount_idx') AS idx")).rows).toEqual([{ idx: null }]);
  });
}, 35_000);

it("AC-MIGRADOR-3: cancelamento após o DDL volta à edição anterior, com a mesma próxima posição", async () => {
  const path = await directory();
  await withVolume(path, async (db) => {
    await populate(db);
    const controller = new AbortController();
    const cancellable = { transaction: <T>(work: (tx: Transaction) => Promise<T>) => db.transaction((tx) =>
      work({ ...tx, async exec(sql, options) {
        const result = await tx.exec(sql, options);
        if (sql.includes(fixtureV2.sql)) controller.abort();
        return result;
      } })) };
    await expect(migratePglite(cancellable, update, [fixtureV2], controller.signal)).rejects.toThrow(/cancelad/i);
  });
  await withVolume(path, async (db) => {
    expect((await db.query(rowsSql)).rows).toEqual(oldRows);
    expect((await db.query(historySql)).rows).toEqual([{ version: 1, digest: expect.stringMatching(/^[a-f0-9]{64}$/) }]);
    const next = await db.query(`INSERT INTO public.fixture_positions (ref, amount) VALUES ('posição-teste', 0)
      RETURNING position::text`);
    expect(next.rows).toEqual([{ position: "9007199254740996" }]);
  });
}, 35_000);

it("AC-MIGRADOR-3: falha na instalação não deixa extensões, histórico nem marcador parciais", async () => {
  const path = await directory();
  const invalid = migration(2, "CREATE TABLE public.fixture_rollback (id integer)", undefined, "SELECT false AS ok");
  await withVolume(path, async (db) => {
    await expect(migratePglite(db, update)).rejects.toThrow(/volume/i);
    await expect(migratePglite(db, install, [invalid])).rejects.toThrow(/pós-condição.*2/i);
  });
  await withVolume(path, async (db) => {
    expect((await db.query("SELECT extname FROM pg_catalog.pg_extension WHERE extname <> 'plpgsql'")).rows).toEqual([]);
    expect((await db.query("SELECT to_regnamespace('agrelli_persistence') AS metadata")).rows).toEqual([{ metadata: null }]);
    await migratePglite(db, install);
    await expect(migratePglite(db, install)).rejects.toThrow(/vazi/i);
    await expect(migratePglite(db, { ...update, marker: "outro" })).rejects.toThrow(/identidade/i);
  });
}, 35_000);
