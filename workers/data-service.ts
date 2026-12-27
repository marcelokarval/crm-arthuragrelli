import { randomUUID } from "node:crypto";
import { constants, realpathSync } from "node:fs";
import { lstat, mkdir, open } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { openPgliteVolume, expectedVolumeSchema, maintainPgliteVolume, type BindDataOperations, type ExpectedVolume,
  type ObserveWritable, type VolumeCatalog } from "../lib/persistence/adapters/pglite";
import { loadChannelMigration } from "../lib/persistence/channel-migration";
import { frameBytesSchema, positiveLimit, requirePrivateSocketDirectory } from "../lib/persistence/client/transport";
import { DataServiceError } from "../lib/persistence/contracts/errors";
import { leaseOperations, loadLeaseMigration } from "../lib/persistence/leases";
import { loadMigrationCatalog } from "../lib/persistence/migrate";
import { selectDataPort } from "../lib/persistence/select";
import { createDataAuthority, listenDataPort, type AuthorizeDataResource, type DataTransportOptions } from "../lib/persistence/service/dispatcher";

// Composição local do serviço. Catálogo de operações e expectativas pertencem
// à infraestrutura confiável. Nenhum listener ou transporte é iniciado aqui.
export function startDataService(config: unknown, expected: ExpectedVolume,
  operations: Parameters<typeof selectDataPort>[3], bind: BindDataOperations, inspectionByteLimit?: number, catalog?: VolumeCatalog) {
  const parsed = expectedVolumeSchema.safeParse(expected);
  if (!parsed.success) return Promise.reject(new DataServiceError("invalid_config"));
  const { marker: committedMarker, ...identity } = parsed.data;
  return selectDataPort(config, identity, {
    pglite: (dataDir) => openPgliteVolume(dataDir, { ...identity, marker: committedMarker }, bind, inspectionByteLimit, catalog),
  }, operations);
}

// A composição IPC é explícita. Falha no listener não deixa um dono órfão.
export async function listenDataService(config: unknown, expected: ExpectedVolume,
  operations: Parameters<typeof selectDataPort>[3],
  bind: (db: Parameters<BindDataOperations>[0], authorize: AuthorizeDataResource) => ReturnType<BindDataOperations>,
  transport: DataTransportOptions, catalog?: VolumeCatalog) {
  const authority = createDataAuthority(transport.authorizeResource);
  const port = await startDataService(config, expected, operations, (db) => bind({
    ...db,
    workLeases(options) {
      return db.workLeases({ ...options, authorize: (context, operation, obligation) =>
        authority.authorize(context, operation, obligation, () => options.authorize(context, operation, obligation)) });
    },
  }, authority.authorize), undefined, catalog);
  try {
    const listener = await listenDataPort(port, operations, transport, authority);
    return {
      async close() {
        try { await listener.close(); }
        finally { await port.close(); }
      },
    };
  } catch {
    await port.close();
    throw new DataServiceError("unavailable");
  }
}

const modeSchema = z.enum(["install", "update", "serve"]);
const installationSchema = expectedVolumeSchema.pick({ databaseId: true, marker: true });
const capabilities = ["vector", "pgcrypto", "pg_trgm", "pgmq", "uuid"];
const limitsSchema = z.strictObject({ frameBytes: frameBytesSchema, inFlight: positiveLimit,
  connections: positiveLimit, requestMs: positiveLimit });

type DevOptions = {
  root?: string;
  authority?: Omit<DataTransportOptions, "socketPath">;
  observeWritable?: ObserveWritable;
  observeDatabase?: (db: Pick<Parameters<BindDataOperations>[0], "query">) => void;
};

async function requirePrivateDirectory(path: string) {
  const info = await lstat(path);
  if (!info.isDirectory() || info.uid !== process.getuid?.() || (info.mode & 0o7777) !== 0o700) {
    throw new DataServiceError("unavailable");
  }
}

async function readInstallation(path: string) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = await file.stat();
    if (!info.isFile() || info.uid !== process.getuid?.() || info.nlink !== 1 ||
        (info.mode & 0o7777) !== 0o600 || info.size > 4096) throw new DataServiceError("unavailable");
    const buffer = Buffer.alloc(info.size + 1);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
    if (bytesRead !== info.size) throw new DataServiceError("unavailable");
    const content = new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, bytesRead));
    return installationSchema.parse(JSON.parse(content));
  } finally { await file.close(); }
}

async function requireVacantSocket(socketPath: string) {
  requirePrivateSocketDirectory(socketPath);
  try { await lstat(socketPath); }
  catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return;
    throw error;
  }
  throw new Error("Endereço IPC já ocupado");
}

// A CLI e o ponto de composição interno passam pelos mesmos modos e catálogo.
// Nenhum argumento ou ambiente do consumidor fornece autoridade de sessão.
export async function runDevData(action: unknown, options: DevOptions = {}) {
  const mode = modeSchema.parse(action);
  const { authority, observeWritable, observeDatabase } = options;
  const root = realpathSync(options.root ?? fileURLToPath(new URL("../", import.meta.url)));
  const state = join(root, ".pglite");
  const dataDir = join(state, "data");
  const ipc = join(state, "ipc");
  const socketPath = join(ipc, "db.sock");
  const installation = join(state, "installation.json");
  if (process.platform !== "linux" || Buffer.byteLength(socketPath) > 107) throw new Error("Endereço IPC incompatível");

  if (mode === "serve" && (!authority || typeof authority.resolveSession !== "function" ||
      typeof authority.authorizeResource !== "function" || !limitsSchema.safeParse(authority.limits).success)) {
    throw new Error("Autoridade da DataPort indisponível");
  }
  const successors = [await loadLeaseMigration(), await loadChannelMigration()];
  if (mode === "install") {
    // A existência prévia, inclusive uma instalação parcial, exige conciliação.
    await mkdir(state, { mode: 0o700 });
    await mkdir(dataDir, { mode: 0o700 });
    await mkdir(ipc, { mode: 0o700 });
  }
  await requirePrivateDirectory(state);
  await requirePrivateDirectory(dataDir);
  await requireVacantSocket(socketPath);

  if (mode !== "serve") {
    const identity = mode === "install" ? { databaseId: randomUUID(), marker: randomUUID() } : await readInstallation(installation);
    await maintainPgliteVolume(dataDir, { ...identity, mode }, successors, capabilities, observeWritable);
    if (mode === "install") {
      const file = await open(installation, "wx", 0o600);
      try { await file.writeFile(`${JSON.stringify(identity)}\n`); await file.sync(); }
      finally { await file.close(); }
    }
    return;
  }

  if (!authority) throw new DataServiceError("invalid_config");
  const migrations = await loadMigrationCatalog(successors);
  const identity = await readInstallation(installation);
  return listenDataService({ engine: "pglite", dataDir }, { ...identity, schemaVersion: migrations.length, capabilities },
    leaseOperations, (db) => {
      observeDatabase?.({ query: db.query });
      // listenDataService sempre compõe esta regra com a autoridade do recurso IPC.
      return db.workLeases({ authorize: () => true, effectTarget: () => undefined,
        reconcile: async () => { throw new DataServiceError("unavailable"); } });
    }, { ...authority, socketPath }, { migrations, observeWritable });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  void (async () => {
    if (args.length !== 1) throw new DataServiceError("invalid_config");
    const service = await runDevData(args[0]);
    if (service) {
      const stop = () => { void service.close().catch(() => { process.exitCode = 1; }); };
      process.once("SIGINT", stop);
      process.once("SIGTERM", stop);
      process.stdout.write("DataPort DEV disponível\n");
    } else {
      process.stdout.write("Manutenção da base DEV concluída\n");
    }
  })().catch(() => {
    process.stderr.write("Base DEV indisponível; confira o modo, a instalação e a autoridade da DataPort\n");
    process.exitCode = 1;
  });
}
