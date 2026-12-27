import { PGlite, type PGliteInterface, type Transaction } from "@electric-sql/pglite";
import { channel } from "node:diagnostics_channel";
import { NodeFS } from "@electric-sql/pglite/nodefs";
import { z } from "zod";
import { identitySchema } from "../config";
import type { DatabaseIdentity, DatabaseSession, RequestContext } from "../contracts/database";
import { DataServiceError } from "../contracts/errors";
import { databaseExtensions } from "../extensions";
import { bindWorkLeases } from "../leases";
import { attestInstalledProductSchema, loadMigrationCatalog, migratePglite, readMigrationVersion, type PgliteMigration } from "../migrate";
import { acquireVolume } from "../owner";
import { runMutation, type Mutation } from "../transaction";
import { attestVolumeCapabilities, readVolumeMarker } from "../volume-attestation";
import { InspectionFilesystem, MAX_INSPECTION_BYTES } from "./pglite-inspection";

const marker = z.string().min(1).refine((value) => value === value.trim());
export const expectedVolumeSchema = identitySchema.extend({ marker });
export type ExpectedVolume = z.input<typeof expectedVolumeSchema>;
type BoundData = Pick<PGliteInterface, "query"> & {
  runMutation: ReturnType<typeof bindMutation>;
  workLeases: (options: Parameters<typeof bindWorkLeases>[1]) => ReturnType<typeof bindWorkLeases>;
};
export type BindDataOperations = (db: BoundData) => Pick<DatabaseSession, "execute" | "lookupReceipt">;
export type ObserveWritable = (stage: "opening" | "mounted") => void;
export type VolumeCatalog = { migrations: readonly PgliteMigration[]; observeWritable?: ObserveWritable };
const admissionTrace = channel("agrelli.pglite.dev-admission");

function bindMutation(db: Pick<PGliteInterface, "transaction">) {
  return <Input, Fact>(operation: Mutation<Input, Fact>, input: Input, context: RequestContext, signal?: AbortSignal) =>
    runMutation(db, operation, input, context, signal);
}

class LockedNodeFilesystem extends NodeFS {
  #mountedWritable = false;

  get mountedWritable() { return this.#mountedWritable; }

  constructor(descriptorPath: string, private readonly observe?: ObserveWritable) {
    super(descriptorPath);
    // NODEFS usa lstat na raiz. A barra final resolve o descritor como
    // diretório, em vez de montar a entrada simbólica de /proc como raiz.
    this.rootDir = `${descriptorPath}/`;
  }

  override async init(pg: PGlite, options: Parameters<NodeFS["init"]>[1]) {
    const { emscriptenOpts } = await super.init(pg, options);
    const hooks = emscriptenOpts.preRun ?? [];
    const mount = hooks.at(-1);
    // NodeFS do PGlite 0.6.3 acrescenta exatamente um hook: monta PGDATA.
    // Envolver esse hook, não inferir a ordem em que o Emscripten os executa.
    if (!mount || hooks.length !== (options.preRun?.length ?? 0) + 1) throw new DataServiceError("unavailable");
    return { emscriptenOpts: { ...emscriptenOpts, preRun: [...hooks.slice(0, -1), (mod: Parameters<typeof mount>[0]) => {
      mount(mod);
      this.#mountedWritable = true;
      this.observe?.("mounted");
    }] } };
  }
}

async function attest(db: Pick<PGliteInterface, "query">, expected: ExpectedVolume): Promise<DatabaseIdentity> {
  const state = await readVolumeMarker(db);
  if (!state || state.database_id !== expected.databaseId ||
      state.schema_version !== expected.schemaVersion || state.marker !== expected.marker) {
    throw new DataServiceError("unavailable");
  }

  const available = await attestVolumeCapabilities(db, expected.capabilities);
  return { databaseId: state.database_id, schemaVersion: state.schema_version, capabilities: available };
}

async function inspect<T>(fs: InspectionFilesystem, attest: (tx: Transaction) => Promise<T>) {
  try {
    // Reproduzir a configuração efetiva de abertura. A camada volátil protege
    // a origem e não deve encobrir uma base deliberadamente somente leitura.
    const db = await PGlite.create({ fs, extensions: databaseExtensions });
    let identity: T;
    try {
      await db.exec("SET search_path TO pg_catalog");
      const { rows: [mode] } = await db.query<{ writable: boolean }>(`
        SELECT pg_catalog.current_setting('default_transaction_read_only') = 'off'
           AND pg_catalog.current_setting('transaction_read_only') = 'off' AS writable`);
      if (!mode?.writable) throw new DataServiceError("unavailable");
      identity = await db.transaction(async (tx) => {
        await tx.exec("SET TRANSACTION READ ONLY");
        return attest(tx);
      });
    } finally { await db.close(); }
    // Algumas operações do motor podem tratar um errno como recuperável.
    fs.assertUsable();
    return identity;
  } finally { fs.discard(); }
}

type Admission<T> = { mode: "new" } | { mode: "existing"; attest: (tx: Transaction) => Promise<T> };

async function openLockedVolume<T>(dataDir: string, admission: Admission<T>, observe?: ObserveWritable,
  inspectionByteLimit = MAX_INSPECTION_BYTES) {
  if (!Number.isSafeInteger(inspectionByteLimit) || inspectionByteLimit <= 0 || inspectionByteLimit > MAX_INSPECTION_BYTES) {
    throw new DataServiceError("invalid_config");
  }
  const volume = acquireVolume(dataDir);
  let writableFs: LockedNodeFilesystem | undefined;
  try {
    let evidence: T | undefined;
    if (admission.mode === "new") {
      if (volume.entries.length !== 1) throw new DataServiceError("unavailable");
    } else {
      const version = volume.entries.find(({ name }) => name === "PG_VERSION");
      if (!version || (version.mode & 0o170000) !== 0o100000 || version.size <= 0 ||
          volume.entries.some(({ name }) => name === "postmaster.pid")) {
        throw new DataServiceError("unavailable");
      }
      evidence = await inspect(new InspectionFilesystem(volume.path, volume.entries, inspectionByteLimit), admission.attest);
    }
    volume.assertCurrent();
    writableFs = new LockedNodeFilesystem(volume.path, observe);
    observe?.("opening");
    const db = new PGlite({ fs: writableFs, extensions: databaseExtensions });
    await db.waitReady;
    const close = async () => {
      // Se fechar falhar, manter o descritor até terminar o processo.
      await db.close();
      volume.release();
    };
    return { db, evidence, close };
  } catch (error) {
    // Sem montagem gravável, a falha não deixou um escritor. A partir da
    // montagem, uma falha não comprova encerramento e não autoriza liberar.
    if (!writableFs?.mountedWritable) volume.release();
    throw error;
  }
}

export async function openPgliteVolume(dataDir: string, expected: ExpectedVolume, bind: BindDataOperations,
  inspectionByteLimit: number = MAX_INSPECTION_BYTES, catalog?: VolumeCatalog): Promise<DatabaseSession> {
  const { db, evidence: identity, close } = await openLockedVolume(dataDir, {
    mode: "existing",
    async attest(tx) {
      const identity = await attest(tx, expected);
      if (catalog) {
        const version = await readMigrationVersion(tx, expected, catalog.migrations);
        if (version !== catalog.migrations.length) throw new DataServiceError("unavailable");
        await attestInstalledProductSchema(tx, version, catalog.migrations);
      }
      return identity;
    },
  }, catalog?.observeWritable, inspectionByteLimit);
  try {
    if (!identity) throw new DataServiceError("unavailable");
    return { ...bind({ query: db.query.bind(db), runMutation: bindMutation(db),
      workLeases: (options) => bindWorkLeases(db, options) }), identity, close };
  } catch (error) { await close(); throw error; }
}

export async function maintainPgliteVolume(dataDir: string, target: Parameters<typeof migratePglite>[1],
  successors: readonly PgliteMigration[], capabilities: readonly string[], observe?: ObserveWritable) {
  const catalog = await loadMigrationCatalog(successors);
  const volume = await openLockedVolume(dataDir, target.mode === "install" ? { mode: "new" } : {
    mode: "existing",
    async attest(tx) {
      admissionTrace.publish({ phase: "inspect" });
      const version = await readMigrationVersion(tx, target, catalog);
      await attestVolumeCapabilities(tx, capabilities);
      await attestInstalledProductSchema(tx, version, catalog);
    },
  }, (phase) => {
    admissionTrace.publish({ phase });
    observe?.(phase);
  });
  try { await migratePglite(volume.db, target, successors, undefined, { verifyProductSchema: true }); }
  finally { await volume.close(); }
}
