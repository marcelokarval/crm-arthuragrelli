// @vitest-environment node
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFile, lstat, mkdtemp, readFile, readdir, rm, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { PGlite } from "@electric-sql/pglite";
import { NodeFS } from "@electric-sql/pglite/nodefs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { z } from "zod";
import type { DataPort } from "@/lib/persistence/contracts/database";
import { databaseExtensions, installExtensions } from "@/lib/persistence/extensions";
import { startDataService } from "@/workers/data-service";

const expected = {
  databaseId: "fixture-volume",
  schemaVersion: 3,
  marker: "fixture-committed",
  capabilities: ["vector", "pgmq", "pgcrypto", "pg_trgm", "uuid"],
};
const context = () => ({
  version: 1 as const, requestId: "r1", actorId: "sintetico", organizationId: "org-fixture",
  purpose: "ensaio", deadlineMs: Date.now() + 10_000, idempotencyKey: "k1",
});
const operations = { read: { kind: "read" as const, input: z.strictObject({}) },
  write: { kind: "mutation" as const, input: z.strictObject({}) } };
const bind = (db: Pick<PGlite, "query">): Pick<DataPort, "execute" | "lookupReceipt"> => ({
  async execute(operation, _input, ctx) {
    if (operation === "write") await db.query("INSERT INTO fixture_writes DEFAULT VALUES");
    const { rows: [data] } = await db.query(`SELECT marker,
      (SELECT count(*)::int FROM fixture_writes) AS writes FROM agrelli_persistence.volume_state`);
    return { status: "ok", requestId: ctx.requestId, data, revision: "fixture" };
  },
  async lookupReceipt(_key, ctx) { return { status: "pending", requestId: ctx.requestId }; },
});

function start(directory: string, wanted = expected, inspectionByteLimit?: number) {
  return startDataService({ engine: "pglite", dataDir: directory }, wanted, operations, bind, inspectionByteLimit);
}

let scratch: string;
let directory: string;
let missingCapability: string;
let missingState: string;
async function fixture(path: string, state: "complete" | "partial-catalog" | "empty-singleton" = "complete") {
  const db = await PGlite.create(path, { extensions: databaseExtensions });
  try {
    await installExtensions(db);
    await db.transaction(async (tx) => {
      await tx.exec(`CREATE SCHEMA agrelli_persistence;
        CREATE TABLE agrelli_persistence.volume_state (
          singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
          database_id text NOT NULL, schema_version integer NOT NULL CHECK (schema_version > 0), marker text NOT NULL
        );
        INSERT INTO agrelli_persistence.volume_state VALUES (true, 'fixture-volume', 3, 'fixture-committed');
        CREATE TABLE fixture_writes (id integer GENERATED ALWAYS AS IDENTITY);`);
      if (state === "partial-catalog") await tx.exec(`DROP EXTENSION pgcrypto;
        ALTER OPERATOR CLASS public.gin_trgm_ops USING gin RENAME TO classe_incorreta`);
      if (state === "empty-singleton") await tx.exec("DELETE FROM agrelli_persistence.volume_state");
    });
  } finally { await db.close(); }
}

async function snapshot(path: string): Promise<string> {
  const hash = createHash("sha256");
  const files = await readdir(path, { withFileTypes: true });
  for (const file of files.sort((a, b) => a.name.localeCompare(b.name))) {
    const name = join(path, file.name);
    const stat = await lstat(name);
    const content = file.isDirectory()
      ? await snapshot(name)
      : createHash("sha256").update(await readFile(name)).digest("hex");
    hash.update(JSON.stringify([file.name, stat.mode, stat.mtimeMs, stat.ctimeMs, content]));
  }
  return hash.digest("hex");
}

async function refused(attempt: Promise<DataPort>) {
  // Se a política falhar, não deixar uma sessão indevida aberta no ensaio.
  const result = await attempt.then(async (port) => { await port.close(); return "admitted"; },
    (error: unknown) => (error as { code?: string }).code);
  expect(result).toBe("unavailable");
}

function serviceChild(path: string, script: string) {
  return promisify(execFile)(process.execPath, ["--v8-pool-size=1", "--import", "tsx", "--input-type=module", "-e", `
    const imported = await import("./workers/data-service.ts");
    const { startDataService } = imported.default ?? imported;
    const [dataDir, expectedJson] = process.argv.slice(1);
    const open = (bind) => startDataService({ engine: "pglite", dataDir }, JSON.parse(expectedJson), {}, (db) => {
      bind?.(db);
      return {
        execute: async () => { throw new Error("Operação não prevista"); },
        lookupReceipt: async () => { throw new Error("Operação não prevista"); },
      };
    });
    ${script}
  `, path, JSON.stringify(expected)], {
    timeout: 20_000,
    env: { NODE_ENV: "test", PATH: "/usr/bin:/bin", HOME: tmpdir(), TMPDIR: tmpdir(), TEST_LOAD_LOCAL_ENV: "false", GOMAXPROCS: "2" },
  });
}

beforeAll(async () => {
  scratch = await mkdtemp(join(tmpdir(), "agrelli-owner-"));
  directory = join(scratch, "valid");
  missingCapability = join(scratch, "catalog-mismatch");
  missingState = join(scratch, "empty-singleton");
  await fixture(directory);
  await fixture(missingCapability, "partial-catalog");
  await fixture(missingState, "empty-singleton");
}, 60_000);

afterAll(async () => { if (scratch) await rm(scratch, { recursive: true, force: true }); });

it("AC-PROPRIETARIO-1: somente o volume esperado fornece porta gravável e sobrevive à reabertura", async () => {
  const port = await start(directory);
  try {
    await expect(port.execute("read", {}, context())).resolves.toMatchObject({ status: "ok",
      data: { marker: "fixture-committed", writes: 0 } });
    await expect(port.execute("write", {}, context())).resolves.toMatchObject({ status: "ok", data: { writes: 1 } });
  } finally { await port.close(); }
  const reopened = await start(directory);
  try {
    await expect(reopened.execute("read", {}, context())).resolves.toMatchObject({ status: "ok",
      data: { marker: "fixture-committed", writes: 1 } });
  } finally { await reopened.close(); }
}, 60_000);

it.each([
  ["identidade", { ...expected, databaseId: "outra-base" }],
  ["versão lógica", { ...expected, schemaVersion: 4 }],
  ["marcador", { ...expected, marker: "outro-marcador" }],
] as const)("AC-PROPRIETARIO-2: recusa %s divergente sem alterar o volume", async (_name, wanted) => {
  const before = await snapshot(directory);
  await refused(start(directory, wanted));
  expect(await snapshot(directory)).toEqual(before);
}, 35_000);

it("AC-PROPRIETARIO-2: recusa capacidade incompatível mesmo com a extensão no catálogo", async () => {
  const before = await snapshot(missingCapability);
  await refused(start(missingCapability, { ...expected, capabilities: ["pg_trgm"] }));
  expect(await snapshot(missingCapability)).toEqual(before);
}, 35_000);

it("AC-PROPRIETARIO-2: recusa módulo disponível que não foi instalado no volume", async () => {
  const before = await snapshot(missingCapability);
  await refused(start(missingCapability, { ...expected, capabilities: ["pgcrypto"] }));
  expect(await snapshot(missingCapability)).toEqual(before);
}, 35_000);

it("AC-PROPRIETARIO-2: a inspeção recusada não altera o tempo de acesso da origem", async () => {
  const entry = join(directory, "global/pg_control");
  for (const path of [directory, entry]) await utimes(path, 1, (await lstat(path)).mtime);
  await refused(start(directory, { ...expected, marker: "outro-marcador" }));
  expect((await lstat(directory)).atimeMs).toBe(1000);
  expect((await lstat(entry)).atimeMs).toBe(1000);
}, 35_000);

it("AC-PROPRIETARIO-2: recusa ausência do singleton confirmado", async () => {
  const before = await snapshot(missingState);
  await refused(start(missingState));
  expect(await snapshot(missingState)).toEqual(before);
}, 35_000);

it("AC-PROPRIETARIO-2: recusa ao exceder o orçamento físico da inspeção", async () => {
  const before = await snapshot(directory);
  await refused(start(directory, expected, 1));
  expect(await snapshot(directory)).toEqual(before);
}, 35_000);

it("AC-PROPRIETARIO-2: caminho ausente permanece ausente", async () => {
  const absent = join(scratch, "absent");
  await refused(start(absent));
  await expect(lstat(absent)).rejects.toMatchObject({ code: "ENOENT" });
}, 35_000);

it("AC-PROPRIETARIO-2: um processo distinto perde a disputa enquanto o proprietário consegue escrever", async () => {
  const port = await start(directory);
  try {
    const before = await snapshot(directory);
    // Contraprova no kernel, além da resposta do serviço concorrente.
    const contender = await promisify(execFile)("/usr/bin/flock", ["-n", "-E", "77", directory, "/usr/bin/true"],
      { timeout: 5_000 }).then(() => 0, (error) => error.code);
    expect(contender).toBe(77);
    const child = await serviceChild(directory, `
      try {
        const port = await open();
        await port.close();
        process.stdout.write("admitted");
      } catch (error) {
        process.stdout.write(String(error.code ?? error.message));
      }
    `);
    expect(child.stdout).toBe("unavailable");
    expect(await snapshot(directory)).toEqual(before);
    await expect(port.execute("write", {}, context())).resolves.toMatchObject({ status: "ok" });
  } finally { await port.close(); }
}, 35_000);

it("AC-PROPRIETARIO-2, rodada 1: recusa PGMQ instalado sem o helper chamado pelo envio", async () => {
  const path = join(scratch, "pgmq-mismatch");
  await fixture(path);
  const db = await PGlite.create(path, { extensions: databaseExtensions });
  try {
    await db.exec("SELECT pgmq.create('fixture_helper');");
    const send = "SELECT pgmq.send('fixture_helper', '{}'::jsonb)::text AS id";
    await expect(db.query(send)).resolves.toMatchObject({ rows: [{ id: "1" }] });
    await db.exec("ALTER FUNCTION pgmq.format_table_name(text,text) RENAME TO fixture_helper_ausente");
    await expect(db.query(send)).rejects.toMatchObject({ code: "42883" });
  } finally { await db.close(); }

  const before = await snapshot(path);
  await refused(start(path, { ...expected, capabilities: ["pgmq"] }));
  expect(await snapshot(path)).toEqual(before);
}, 45_000);

it("AC-PROPRIETARIO-1, rodada 1: respeita configuração persistida de somente leitura e recusa antes de gravar", async () => {
  const path = join(scratch, "read-only");
  await fixture(path);
  await appendFile(join(path, "postgresql.conf"), "\ndefault_transaction_read_only = on\n");
  const db = await PGlite.create(path, { extensions: databaseExtensions });
  try {
    await expect(db.query("SHOW transaction_read_only")).resolves.toMatchObject({ rows: [{ transaction_read_only: "on" }] });
    await expect(db.query("INSERT INTO fixture_writes DEFAULT VALUES")).rejects.toMatchObject({ code: "25006" });
  } finally { await db.close(); }

  const before = await snapshot(path);
  await refused(start(path));
  expect(await snapshot(path)).toEqual(before);
  expect(await readFile(join(path, "postgresql.conf"), "utf8")).toContain("default_transaction_read_only = on");
}, 45_000);

it("AC-PROPRIETARIO-2, rodada 1: nova tentativa adquire o volume após falha antes de montar NodeFS", async () => {
  const path = join(scratch, "retry-before-mount");
  await fixture(path);
  const before = await snapshot(path);
  const startup = vi.spyOn(NodeFS.prototype, "init").mockRejectedValueOnce(new Error("Falha sintética antes da montagem"));
  try { await refused(start(path)); }
  finally { startup.mockRestore(); }
  expect(await snapshot(path)).toEqual(before);

  const port = await start(path);
  try {
    await expect(port.execute("write", {}, context())).resolves.toMatchObject({ status: "ok", data: { writes: 1 } });
  } finally { await port.close(); }
}, 45_000);

it("AC-PROPRIETARIO-2, rodada 1: fechamento incerto mantém a posse enquanto a geração ainda escreve", async () => {
  const path = join(scratch, "uncertain-close");
  await fixture(path);
  const child = await serviceChild(path, `
    const { spawnSync } = await import("node:child_process");
    const { createRequire } = await import("node:module");
    const { PGlite } = createRequire(import.meta.url)("@electric-sql/pglite");
    let query;
    const port = await open((db) => { query = db.query; });
    const close = PGlite.prototype.close;
    let owner;
    let closeResult;
    PGlite.prototype.close = function () {
      owner = this;
      return Promise.reject(new Error("Fechamento sintético incerto"));
    };
    try {
      closeResult = await port.close().then(() => "closed", (error) => error.code);
      await query("INSERT INTO fixture_writes DEFAULT VALUES");
      const contender = spawnSync("/usr/bin/flock", ["-n", "-E", "77", dataDir, "/usr/bin/true"], { env: {} });
      process.stdout.write(JSON.stringify({ closeResult, contender: contender.status }));
    } finally {
      PGlite.prototype.close = close;
      if (owner) await close.call(owner);
    }
  `);
  expect(JSON.parse(child.stdout)).toEqual({ closeResult: "unavailable", contender: 77 });

  // O filho encerrou o PGlite e o processo. O próximo titular pode reabrir.
  const port = await start(path);
  try {
    await expect(port.execute("read", {}, context())).resolves.toMatchObject({ status: "ok", data: { writes: 1 } });
  } finally { await port.close(); }
}, 45_000);

const createQueue = "SELECT pgmq.create('fixture_after_change')";

it.each([
  ["create delegado", "ALTER FUNCTION pgmq.create_non_partitioned(text) RENAME TO fixture_create_ausente",
    "pgmq.create(text)", createQueue, "42883"],
  ["validação de nome", "ALTER FUNCTION pgmq.validate_queue_name(text) RENAME TO fixture_validate_ausente",
    "pgmq.create(text)", createQueue, "42883"],
  ["bloqueio de criação", "ALTER FUNCTION pgmq.acquire_queue_lock(text) RENAME TO fixture_lock_ausente",
    "pgmq.create(text)", createQueue, "42883"],
  ["metadados da fila", "ALTER TABLE pgmq.meta RENAME COLUMN is_unlogged TO fixture_coluna_ausente",
    "pgmq.create(text)", createQueue, "42703"],
  ["tipo das mensagens", "ALTER TYPE pgmq.message_record RENAME TO fixture_tipo_ausente",
    "pgmq.set_vt(text,bigint,timestamp with time zone)",
    "SELECT * FROM pgmq.set_vt('fixture_intact', 1::bigint, clock_timestamp())", "42704"],
] as const)("AC-PROPRIETARIO-2, rodada 2: recusa PGMQ com %s incompatível e assinatura pública presente",
  async (_name, alter, signature, call, code) => {
    const path = await mkdtemp(join(scratch, "pgmq-closure-"));
    try {
      await fixture(path);
      const db = await PGlite.create(path, { extensions: databaseExtensions });
      try {
        await db.exec("SELECT pgmq.create('fixture_intact')");
        await db.exec(alter);
        await expect(db.query("SELECT to_regprocedure($1) IS NOT NULL AS present", [signature]))
          .resolves.toMatchObject({ rows: [{ present: true }] });
        await expect(db.query(call)).rejects.toMatchObject({ code });
      } finally { await db.close(); }

      const before = await snapshot(path);
      await refused(start(path, { ...expected, capabilities: ["pgmq"] }));
      expect(await snapshot(path)).toEqual(before);
    } finally { await rm(path, { recursive: true }); }
  }, 45_000);
