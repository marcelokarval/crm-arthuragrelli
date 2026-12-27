// @vitest-environment node
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { chmod, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, rmdir, statfs, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite, type PGliteInterface } from "@electric-sql/pglite";
import { afterEach, expect, it } from "vitest";
import { loadChannelMigration } from "../../../lib/persistence/channel-migration";
import { createDataClient } from "../../../lib/persistence/client/data-client";
import { databaseExtensions } from "../../../lib/persistence/extensions";
import { leaseOperations, loadLeaseMigration, bindWorkLeases } from "../../../lib/persistence/leases";
import { migratePglite } from "../../../lib/persistence/migrate";
import { acquireVolume } from "../../../lib/persistence/owner";
import { runDevData } from "../../../workers/data-service";

const digests = [
  "4b57339d21b4546167e35a4542c2d0bd67df13b2caa4268f91bfa44acb544449",
  "6573dc63fde07db996e194ab2f4a2cea614d15f51103d668463868510b3f8e06",
  "c8fe6f3502d3dfb17048ce704cf3a63de8f7c486a5598dc0e2af8d55d4ee2679",
];
const history = digests.map((digest, index) => ({ version: index + 1, digest }));
const identity = { databaseId: "fixture-db", marker: "fixture-marker" };
const scope = { actorId: "fixture-actor", organizationId: "fixture-org", purpose: "base-dev-fixture" };
const obligation = "base-dev-obligation";
const key = "base-dev-enqueue";
const limits = { frameBytes: 4096, inFlight: 2, connections: 8, requestMs: 5_000 };
const deadline = () => ({ deadlineMs: Date.now() + 5_000 });
const authority = {
  limits,
  resolveSession: (credential: string) => credential === "fixture-authorized" ? { ...scope, sessionId: "fixture-session" } : undefined,
  authorizeResource: (session: typeof scope, _operation: string, resource: string) =>
    session.organizationId === scope.organizationId && resource === obligation,
};

const roots: string[] = [];
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "bd-"));
  roots.push(root);
  const state = join(root, ".pglite");
  const data = join(state, "data");
  const ipc = join(state, "ipc");
  return { root, state, data, ipc, record: join(state, "installation.json"), socket: join(ipc, "db.sock") };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;

afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
});

function mode(action: "install" | "update" | "serve", root: string, options?: Omit<NonNullable<Parameters<typeof runDevData>[1]>, "root">) {
  return runDevData(action, { root, ...options });
}

function client(f: Fixture, credential = "fixture-authorized") {
  const operations = Object.fromEntries(Object.entries(leaseOperations).map(([name, op]) => [name, op.kind]));
  return createDataClient({ socketPath: f.socket, credential, limits, operations });
}

async function withFixtureDb<T>(f: Fixture, fn: (db: PGlite) => Promise<T>) {
  const owner = acquireVolume(f.data);
  const db = await PGlite.create(f.data, { extensions: databaseExtensions });
  try { return await fn(db); }
  finally { await db.close(); owner.release(); }
}

async function prepareV2(f: Fixture, alter?: (db: PGlite) => Promise<unknown>) {
  await mkdir(f.state, { mode: 0o700 });
  await mkdir(f.ipc, { mode: 0o700 });
  await mkdir(f.data, { mode: 0o700 });
  await writeFile(f.record, JSON.stringify(identity), { mode: 0o600 });
  return withFixtureDb(f, async (db) => {
    await migratePglite(db, { ...identity, mode: "install" }, [await loadLeaseMigration()]);
    const leases = bindWorkLeases(db, { authorize: () => true, effectTarget: () => undefined,
      reconcile: async () => { throw new Error("Sem integração na fixture"); } });
    const receipt = await leases.execute("lease.enqueue", { obligation }, {
      ...scope, ...deadline(), version: 1, requestId: "fixture-enqueue", idempotencyKey: key,
    });
    expect(receipt).toMatchObject({ status: "ok", receipt: expect.any(String) });
    await alter?.(db);
    return receipt;
  });
}

async function readHistory(db: Pick<PGliteInterface, "query">) {
  return (await db.query("SELECT version, digest FROM agrelli_persistence.schema_migrations ORDER BY version")).rows;
}

async function inode(path: string) {
  const { dev, ino } = await lstat(path);
  return { dev, ino };
}

async function snapshot(path: string): Promise<unknown> {
  const info = await lstat(path);
  const entry = [info.dev, info.ino, info.mode];
  if (!info.isDirectory()) return [...entry, createHash("sha256").update(await readFile(path)).digest("hex")];
  const children = [];
  for (const name of (await readdir(path)).sort()) children.push([name, await snapshot(join(path, name))]);
  return [...entry, children];
}

it("AC-BASE-DEV-1: instala v3 em volume novo, sem linhas de negócio ou listener", async () => {
  const f = await fixture();
  await mode("install", f.root);
  expect(existsSync(join(f.data, "PG_VERSION"))).toBe(true);
  expect((await lstat(f.record)).mode & 0o777).toBe(0o600);
  for (const path of [f.state, f.data, f.ipc]) expect((await lstat(path)).mode & 0o777).toBe(0o700);
  expect(existsSync(f.socket)).toBe(false);
  await withFixtureDb(f, async (db) => {
    expect(await readHistory(db)).toEqual(history);
    const record = JSON.parse(await readFile(f.record, "utf8"));
    expect((await db.query(`SELECT database_id AS "databaseId", marker, schema_version
      FROM agrelli_persistence.volume_state`)).rows).toEqual([{ ...record, schema_version: 3 }]);
    for (const table of ["work_leases", "work_lease_receipts", "work_effects", "channel_observations"]) {
      expect((await db.query(`SELECT count(*)::int AS count FROM agrelli_persistence.${table}`)).rows).toEqual([{ count: 0 }]);
    }
    expect((await db.query("SELECT count(*)::int AS count FROM pgmq.q_agrelli_work")).rows).toEqual([{ count: 0 }]);
  });
});

it("AC-BASE-DEV-1: atualiza v2, reabre o mesmo inode e autentica releitura do recibo", async () => {
  const f = await fixture();
  const receipt = await prepareV2(f);
  const before = await inode(f.data);
  const record = await snapshot(f.record);
  const events: string[] = [];
  await mode("update", f.root, { observeWritable: (event) => events.push(event) });
  expect(events).toEqual(["opening", "mounted"]);
  expect(existsSync(f.socket)).toBe(false);
  await mode("update", f.root);
  expect(await snapshot(f.record)).toEqual(record);
  expect(await inode(f.data)).toEqual(before);

  let db: Pick<PGliteInterface, "query"> | undefined;
  const service = await mode("serve", f.root, { authority, observeDatabase: (value) => { db = value; } });
  expect(service).toBeDefined();
  const allowed = client(f);
  const denied = client(f, "fixture-denied");
  try {
    expect((await lstat(f.socket)).isSocket()).toBe(true);
    expect(await inode(f.data)).toEqual(before);
    expect(await readHistory(db!)).toEqual(history);
    expect((await db!.query(`SELECT obligation_id FROM agrelli_persistence.work_leases WHERE organization_id=$1`,
      [scope.organizationId])).rows).toEqual([{ obligation_id: obligation }]);
    expect((await db!.query("SELECT count(*)::int AS count FROM pgmq.q_agrelli_work")).rows).toEqual([{ count: 1 }]);
    expect((await db!.query("SELECT count(*)::int AS count FROM agrelli_persistence.work_lease_receipts")).rows).toEqual([{ count: 1 }]);
    expect(await allowed.lookupReceipt(key, deadline())).toMatchObject({ status: "ok", receipt: "receipt" in receipt && receipt.receipt });
    expect(await denied.lookupReceipt(key, deadline())).toMatchObject({ status: "refused", code: "denied" });
    expect(await allowed.execute("sql", { sql: "SELECT 1" }, deadline())).toMatchObject({ status: "refused", code: "invalid" });
    process.stdout.write(`Base DEV fixture: ${JSON.stringify({ path: await realpath(f.data), ...before,
      fs: (await statfs(f.data)).type, pid: process.pid, ipcMode: (await lstat(f.ipc)).mode & 0o777,
      socketBytes: Buffer.byteLength(f.socket), version: 3, digestCount: history.length })}\n`);
  } finally {
    allowed.close();
    denied.close();
    await service?.close();
  }
  expect(existsSync(f.socket)).toBe(false);
}, 60_000);

it("AC-BASE-DEV-2: recusa digest v2 divergente antes de iniciar montagem gravável", async () => {
  const f = await fixture();
  await prepareV2(f, (db) => db.query("UPDATE agrelli_persistence.schema_migrations SET digest = $1 WHERE version = 2", ["0".repeat(64)]));
  const before = await snapshot(f.state);
  const events: string[] = [];
  await expect(mode("update", f.root, { observeWritable: (event) => events.push(event) })).rejects.toThrow(/histórico incompatível/i);
  expect(events).toEqual([]);
  expect(await snapshot(f.state)).toEqual(before);
  expect(existsSync(f.socket)).toBe(false);
});

it.each([
  { action: "update", version: 2, fault: "recibos ausentes", ddl: "DROP TABLE agrelli_persistence.work_lease_receipts" },
  { action: "update", version: 3, fault: "recibos sem chave primária", ddl: "ALTER TABLE agrelli_persistence.work_lease_receipts DROP CONSTRAINT work_lease_receipts_pkey" },
  { action: "serve", version: 3, fault: "recibos ausentes", ddl: "DROP TABLE agrelli_persistence.work_lease_receipts" },
  { action: "serve", version: 3, fault: "reservas sem regra de geração", ddl: "ALTER TABLE agrelli_persistence.work_leases DROP CONSTRAINT work_leases_generation_check" },
] as const)("R1 AC-BASE-DEV-2: $action v$version recusa $fault com histórico íntegro", async ({ action, version, ddl }) => {
  const f = await fixture();
  await prepareV2(f);
  if (version === 3) await mode("update", f.root);
  await withFixtureDb(f, async (db) => {
    await db.exec(ddl);
    expect(await readHistory(db)).toEqual(history.slice(0, version));
  });
  const before = await snapshot(f.state);
  const events: string[] = [];
  const opened: { service?: Awaited<ReturnType<typeof runDevData>> } = {};
  try {
    const result = mode(action, f.root, { authority, observeWritable: (event) => events.push(event) });
    await expect(result.then((service) => { opened.service = service; })).rejects.toThrow();
    expect(events).toEqual([]);
    expect(existsSync(f.socket)).toBe(false);
    expect(await snapshot(f.state)).toEqual(before);
  } finally { await opened.service?.close(); }
}, 45_000);

it("R1 AC-BASE-DEV-2: o migrador transacional recusa reaplicação v3 com recibos incompatíveis", async () => {
  const f = await fixture();
  await prepareV2(f);
  await mode("update", f.root);
  await withFixtureDb(f, async (db) => {
    await db.exec("ALTER TABLE agrelli_persistence.work_lease_receipts DROP CONSTRAINT work_lease_receipts_pkey");
    const successors = [await loadLeaseMigration(), await loadChannelMigration()];
    await expect(migratePglite(db, { ...identity, mode: "update" }, successors, undefined,
      { verifyProductSchema: true })).rejects.toThrow(/recibos/i);
    expect(await readHistory(db)).toEqual(history);
    expect((await db.query("SELECT obligation_id FROM agrelli_persistence.work_lease_receipts")).rows)
      .toEqual([{ obligation_id: obligation }]);
  });
}, 45_000);

const reservationFaults = [
  { fault: "geração sem default", label: /reservas/i,
    ddl: "ALTER TABLE agrelli_persistence.work_leases ALTER COLUMN generation DROP DEFAULT" },
  { fault: "fila ativa sem mensagem", label: /fila ativa/i,
    ddl: "ALTER TABLE pgmq.q_agrelli_work DROP COLUMN message" },
  { fault: "arquivo sem cabeçalhos", label: /arquivo da fila/i,
    ddl: "ALTER TABLE pgmq.a_agrelli_work DROP COLUMN headers" },
] as const;

const reservationAdmissions = [
  { action: "update", version: 2 },
  { action: "serve", version: 3 },
  { action: "transação", version: 3 },
] as const;

const generatedColumnFaults = [
  { action: "update", version: 2, fault: "reserva com coluna gerada extra", label: /reservas/i,
    ddl: "ALTER TABLE agrelli_persistence.work_leases ADD COLUMN generation_copy bigint GENERATED ALWAYS AS (generation) STORED" },
  { action: "serve", version: 3, fault: "fila ativa com coluna gerada extra", label: /fila ativa/i,
    ddl: "ALTER TABLE pgmq.q_agrelli_work ADD COLUMN message_copy jsonb GENERATED ALWAYS AS (message) STORED" },
  { action: "transação", version: 3, fault: "arquivo com coluna gerada extra", label: /arquivo da fila/i,
    ddl: "ALTER TABLE pgmq.a_agrelli_work ADD COLUMN headers_copy jsonb GENERATED ALWAYS AS (headers) STORED NOT NULL" },
  { action: "transação", version: 3, fault: "arquivo com cabeçalhos gerados no lugar dos ordinários", label: /arquivo da fila/i,
    ddl: `ALTER TABLE pgmq.a_agrelli_work DROP COLUMN headers;
          ALTER TABLE pgmq.a_agrelli_work ADD COLUMN headers jsonb GENERATED ALWAYS AS (message) STORED` },
] as const;

it.each([
  ...reservationFaults.flatMap((fault) => reservationAdmissions.map((admission) => ({ ...fault, ...admission, round: "R2" }))),
  ...generatedColumnFaults.map((fault) => ({ ...fault, round: "R3" })),
])(
  "$round AC-BASE-DEV-2: $action v$version recusa $fault com histórico íntegro",
  async ({ action, version, ddl, label }) => {
    const f = await fixture();
    await prepareV2(f);
    if (version === 3) await mode("update", f.root);
    await withFixtureDb(f, async (db) => {
      await db.exec(ddl);
      expect(await readHistory(db)).toEqual(history.slice(0, version));
    });
    const installation = await snapshot(f.record);
    if (action === "transação") {
      await withFixtureDb(f, async (db) => {
        const successors = [await loadLeaseMigration(), await loadChannelMigration()];
        await expect(migratePglite(db, { ...identity, mode: "update" }, successors, undefined,
          { verifyProductSchema: true })).rejects.toThrow(label);
        expect(await readHistory(db)).toEqual(history);
        expect((await db.query("SELECT obligation_id FROM agrelli_persistence.work_lease_receipts")).rows)
          .toEqual([{ obligation_id: obligation }]);
      });
    } else {
      const before = await snapshot(f.state);
      const events: string[] = [];
      const opened: { service?: Awaited<ReturnType<typeof runDevData>> } = {};
      try {
        const result = mode(action, f.root, { authority, observeWritable: (event) => events.push(event) });
        await expect(result.then((service) => { opened.service = service; })).rejects.toThrow(action === "update" ? label : /unavailable/);
        expect(events).toEqual([]);
        expect(await snapshot(f.state)).toEqual(before);
      } finally { await opened.service?.close(); }
    }
    expect(await snapshot(f.record)).toEqual(installation);
    expect(existsSync(f.socket)).toBe(false);
  }, 45_000,
);

it("AC-BASE-DEV-2: recusa serve ausente e manutenção sem preparação, sem criar caminhos", async () => {
  const f = await fixture();
  await expect(mode("serve", f.root, { authority })).rejects.toThrow();
  await expect(mode("update", f.root)).rejects.toThrow();
  expect(await readdir(f.root)).toEqual([]);
});

it.each(["registro ausente", "registro parcial", "identidade errada", "autoridade ausente", "IPC público", "socket existente", "IPC redirecionado", "digest v3"])(
  "AC-BASE-DEV-2: recusa serve com %s sem montar nem alterar o volume",
  async (fault) => {
    const f = await fixture();
    await prepareV2(f);
    await mode("update", f.root);
    switch (fault) {
      case "registro ausente": await rm(f.record); break;
      case "registro parcial": await writeFile(f.record, "{"); break;
      case "identidade errada": await writeFile(f.record, JSON.stringify({ ...identity, marker: "wrong" })); break;
      case "IPC público": await chmod(f.ipc, 0o755); break;
      case "socket existente": await writeFile(f.socket, "preservar"); break;
      case "IPC redirecionado": {
        await rmdir(f.ipc);
        const replacement = join(f.root, "other");
        await mkdir(replacement, { mode: 0o700 });
        await symlink(replacement, f.ipc);
        break;
      }
      case "digest v3": await withFixtureDb(f, (db) => db.query("UPDATE agrelli_persistence.schema_migrations SET digest = $1 WHERE version=3", ["0".repeat(64)]));
    }
    const before = await snapshot(f.data);
    const events: string[] = [];
    await expect(mode("serve", f.root, { authority: fault === "autoridade ausente" ? undefined : authority,
      observeWritable: (event) => events.push(event) })).rejects.toThrow();
    expect(events).toEqual([]);
    expect(await snapshot(f.data)).toEqual(before);
    if (fault === "socket existente") expect(await readFile(f.socket, "utf8")).toBe("preservar");
    else expect(existsSync(f.socket)).toBe(false);
  }, 45_000,
);

it("AC-BASE-DEV-2: recusa caminho de socket acima de 107 bytes, antes de tocar o volume", async () => {
  const f = await fixture();
  await prepareV2(f);
  const root = join(f.root, "é".repeat(45));
  await mkdir(root, { mode: 0o700 });
  expect(Buffer.byteLength(join(root, ".pglite/ipc/db.sock"))).toBeGreaterThan(107);
  await expect(mode("serve", root, { authority })).rejects.toThrow(/ipc|socket/i);
  expect(await readdir(root)).toEqual([]);
});

it("AC-BASE-DEV-2: perde a disputa por flock para outro processo sem montar o motor", async () => {
  const f = await fixture();
  await prepareV2(f);
  const competitor = spawn("/usr/bin/python3", ["-I", "-B", "-c", `import fcntl, os, sys
fd = os.open(sys.argv[1], os.O_RDONLY | os.O_DIRECTORY)
fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
print(os.getpid(), flush=True)
sys.stdin.read()`, f.data], { stdio: ["pipe", "pipe", "inherit"] });
  const exited = once(competitor, "exit");
  try {
    const [ready] = await Promise.race([once(competitor.stdout, "data"), exited]);
    expect(Number(String(ready).trim())).toBe(competitor.pid);
    const before = await snapshot(f.state);
    const events: string[] = [];
    await expect(mode("update", f.root, { observeWritable: (event) => events.push(event) })).rejects.toThrow();
    expect(events).toEqual([]);
    expect(await snapshot(f.state)).toEqual(before);
    process.stdout.write(`Posse da fixture: PID ${competitor.pid}; ${JSON.stringify(await inode(f.data))}\n`);
  } finally { competitor.stdin.end(); await exited; }
});

it("AC-BASE-DEV-2: falha transacional não confirma versão, DDL ou efeitos parciais", async () => {
  const f = await fixture();
  await prepareV2(f, (db) => db.exec(`CREATE FUNCTION agrelli_persistence.fixture_veto() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN RAISE EXCEPTION 'fixture veto'; END $$;
    CREATE TRIGGER fixture_veto BEFORE UPDATE ON agrelli_persistence.volume_state
    FOR EACH ROW EXECUTE FUNCTION agrelli_persistence.fixture_veto()`));
  const record = await snapshot(f.record);
  const events: string[] = [];
  await expect(mode("update", f.root, { observeWritable: (event) => events.push(event) })).rejects.toThrow(/fixture veto/);
  expect(events).toEqual(["opening", "mounted"]);
  expect(await snapshot(f.record)).toEqual(record);
  expect(existsSync(f.socket)).toBe(false);
  await withFixtureDb(f, async (db) => {
    expect(await readHistory(db)).toEqual(history.slice(0, 2));
    expect((await db.query("SELECT schema_version FROM agrelli_persistence.volume_state")).rows).toEqual([{ schema_version: 2 }]);
    expect((await db.query("SELECT to_regclass('agrelli_persistence.channel_observations') AS table")).rows).toEqual([{ table: null }]);
    expect((await db.query("SELECT obligation_id FROM agrelli_persistence.work_leases")).rows).toEqual([{ obligation_id: obligation }]);
  });
});
