import { createHash } from "node:crypto";
import { channel } from "node:diagnostics_channel";
import { readFile } from "node:fs/promises";
import type { PGliteInterface, Transaction } from "@electric-sql/pglite";
import { z } from "zod";
import { identitySchema } from "./config";
import { DataServiceError } from "./contracts/errors";
import { installExtensions } from "./extensions";
import { attestVolumeCapabilities, readVolumeMarker } from "./volume-attestation";

// Código da versão distribuída; nunca montar este catálogo de um pedido ou de PGDATA.
export type PgliteMigration = Readonly<{
  version: number;
  digest: string;
  sql: string;
  precondition: string;
  postcondition: string;
}>;

const targetSchema = identitySchema.pick({ databaseId: true }).extend({
  marker: identitySchema.shape.databaseId,
  mode: z.enum(["install", "update"]),
});
type Target = z.input<typeof targetSchema>;
type MigrationDatabase = Pick<PGliteInterface, "transaction">;

const initialDefinition = {
  version: 1,
  digest: "4b57339d21b4546167e35a4542c2d0bd67df13b2caa4268f91bfa44acb544449",
  precondition: "SELECT pg_catalog.to_regnamespace('agrelli_persistence') IS NULL AS ok",
  postcondition: "SELECT pg_catalog.to_regclass('agrelli_persistence.schema_migrations') IS NOT NULL AND pg_catalog.to_regclass('agrelli_persistence.volume_state') IS NOT NULL AS ok",
} as const;

const emptyVolume = `SELECT
  NOT EXISTS (SELECT FROM pg_catalog.pg_namespace WHERE nspname NOT IN ('pg_catalog', 'pg_toast', 'information_schema', 'public'))
  AND NOT EXISTS (SELECT FROM pg_catalog.pg_extension WHERE extname <> 'plpgsql')
  AND NOT EXISTS (SELECT FROM pg_catalog.pg_depend
    WHERE refclassid = 'pg_catalog.pg_namespace'::pg_catalog.regclass
      AND refobjid = pg_catalog.to_regnamespace('public') AND deptype = 'n') AS ok`;

const bodyDelimiter = "$agrelli_migration_body$";
const sqlDelimiter = "$agrelli_migration_sql$";
const volumeCapabilities = ["vector", "pgcrypto", "pg_trgm", "pgmq", "uuid"] as const;
const admission = channel("agrelli.pglite.dev-admission");

function validateCatalog(catalog: readonly PgliteMigration[]) {
  for (const [index, migration] of catalog.entries()) {
    const { version, digest, sql, precondition, postcondition } = migration;
    if (version !== index + 1) throw new Error(`Ordem de migração inválida: esperada versão ${index + 1}`);
    const actual = createHash("sha256").update(JSON.stringify([sql, precondition, postcondition])).digest("hex");
    if (digest !== actual) throw new Error(`Digest incompatível na versão ${version}`);
    if (!sql.trim() || !precondition.trim() || !postcondition.trim() || sql.includes(bodyDelimiter) || sql.includes(sqlDelimiter)) {
      throw new Error(`Definição inválida da versão ${version}`);
    }
  }
}

async function requireCondition(tx: Transaction, sql: string, error: string) {
  // A condição deve produzir uma relação dentro de um SELECT. Enviá-la como
  // comando isolado permitiria que um COMMIT encerrasse a transação do migrador.
  const { rows } = await tx.query<{ ok: boolean }>(`SELECT ok FROM (\n${sql}\n) AS checked_condition LIMIT 2`);
  if (rows.length !== 1 || rows[0]?.ok !== true) throw new Error(error);
}

export async function readMigrationVersion(tx: Transaction, target: Pick<Target, "databaseId" | "marker">,
  catalog: readonly PgliteMigration[]) {
  await requireCondition(tx, `SELECT EXISTS (SELECT FROM pg_catalog.pg_class
    WHERE oid = pg_catalog.to_regclass('agrelli_persistence.schema_migrations') AND relkind = 'r' AND NOT relrowsecurity) AS ok`,
  "Volume sem metadados de migração válidos");
  const state = await readVolumeMarker(tx).catch((error: unknown) => {
    if (error instanceof DataServiceError && error.code === "unavailable") {
      throw new Error("Volume sem metadados de migração válidos");
    }
    throw error;
  });
  if (!state || state.database_id !== target.databaseId || state.marker !== target.marker) {
    throw new Error("Identidade do volume incompatível");
  }

  const { rows: applied } = await tx.query<{ version: number; digest: string }>(`
    SELECT version, digest FROM agrelli_persistence.schema_migrations ORDER BY version LIMIT $1`, [catalog.length + 1]);
  for (const [index, entry] of applied.entries()) {
    const expected = catalog[index];
    if (!expected || entry.version !== expected.version || entry.digest !== expected.digest) {
      admission.publish({ phase: "history-refused" });
      throw new Error(`Histórico incompatível na versão ${index + 1}`);
    }
  }
  if (applied.length === 0 || applied.length !== state.schema_version) {
    throw new Error("Histórico incompatível com a versão do volume");
  }
  return state.schema_version;
}

type TableContract = Readonly<{
  schema?: "pgmq";
  table: string;
  label: string;
  columns: readonly string[];
  constraints: readonly string[];
  defaults?: readonly string[];
  identity?: string;
}>;

const metadataTables: readonly TableContract[] = [
  { table: "schema_migrations", label: "histórico", columns: ["version:integer", "digest:text", "applied_at:timestamp with time zone"],
    constraints: ["PRIMARY KEY (version)", "CHECK ((version > 0))", "CHECK ((digest ~ '^[0-9a-f]{64}$'::text))"] },
  { table: "volume_state", label: "marcador", columns: ["singleton:boolean", "database_id:text", "schema_version:integer", "marker:text"],
    constraints: ["PRIMARY KEY (singleton)", "FOREIGN KEY (schema_version) REFERENCES agrelli_persistence.schema_migrations(version)",
      "CHECK (singleton)", "CHECK ((schema_version > 0))", "CHECK ((btrim(database_id) <> ''::text))", "CHECK ((btrim(marker) <> ''::text))"] },
];

const leaseTables: readonly TableContract[] = [
  { table: "work_leases", label: "reservas",
    columns: ["organization_id:text", "obligation_id:text", "message_id:bigint", "generation:bigint", "holder:text?",
      "expires_at:timestamp with time zone?", "closed_at:timestamp with time zone?"],
    defaults: ["generation:0"],
    constraints: ["PRIMARY KEY (organization_id, obligation_id)", "UNIQUE (message_id)", "CHECK ((generation >= 0))",
      "CHECK (((holder IS NULL) = (expires_at IS NULL)))", "CHECK (((holder IS NULL) OR (generation > 0)))",
      "CHECK (((closed_at IS NULL) OR ((holder IS NULL) AND (generation > 0))))"] },
  { table: "work_lease_receipts", label: "recibos",
    columns: ["organization_id:text", "obligation_id:text", "actor_id:text", "command_key:text", "operation:text",
      "arguments:jsonb", "generation:bigint", "result:jsonb", "receipt_id:uuid"],
    defaults: ["receipt_id:gen_random_uuid()"],
    constraints: ["PRIMARY KEY (organization_id, actor_id, command_key)", "UNIQUE (receipt_id)",
      "FOREIGN KEY (organization_id, obligation_id) REFERENCES agrelli_persistence.work_leases(organization_id, obligation_id)"] },
  { table: "work_effects", label: "efeitos",
    columns: ["organization_id:text", "obligation_id:text", "generation:bigint", "target:jsonb", "intent_id:text",
      "receipt_id:text", "state:text", "evidence_ref:text?"],
    constraints: ["PRIMARY KEY (organization_id, obligation_id)", "UNIQUE (organization_id, target, intent_id)",
      "UNIQUE (organization_id, target, receipt_id)",
      "FOREIGN KEY (organization_id, obligation_id) REFERENCES agrelli_persistence.work_leases(organization_id, obligation_id)",
      "CHECK ((generation > 0))", "CHECK ((state = ANY (ARRAY['pending'::text, 'confirmed'::text, 'not_performed'::text])))",
      "CHECK (((state = 'not_performed'::text) = (evidence_ref IS NOT NULL)))"] },
];

// A extensão mantém funções e tipos próprios; o envio e o archive operam
// também nas tabelas concretas da fila registrada para as reservas do CRM.
const queueColumns = ["msg_id:bigint", "read_ct:integer", "enqueued_at:timestamp with time zone",
  "last_read_at:timestamp with time zone?"];
const messageColumns = ["vt:timestamp with time zone", "message:jsonb?", "headers:jsonb?"];
const queueTables: readonly TableContract[] = [
  { schema: "pgmq", table: "q_agrelli_work", label: "fila ativa",
    columns: [...queueColumns, ...messageColumns], constraints: ["PRIMARY KEY (msg_id)"],
    defaults: ["read_ct:0", "enqueued_at:now()"], identity: "msg_id:a" },
  { schema: "pgmq", table: "a_agrelli_work", label: "arquivo da fila",
    columns: [...queueColumns, "archived_at:timestamp with time zone", ...messageColumns],
    constraints: ["PRIMARY KEY (msg_id)"], defaults: ["archived_at:now()"] },
];

const channelTable: TableContract = {
  table: "channel_observations", label: "observações de canais",
  columns: ["organization_id:text", "intermediary:text", "account_id:text", "external_conversation_id:text", "channel:text"],
  constraints: ["CHECK ((btrim(organization_id) <> ''::text))", "CHECK ((btrim(intermediary) <> ''::text))",
    "CHECK ((btrim(account_id) <> ''::text))", "CHECK ((btrim(external_conversation_id) <> ''::text))"],
};

async function attestTable(tx: Transaction, contract: TableContract) {
  const relation = `${contract.schema ?? "agrelli_persistence"}.${contract.table}`;
  const { rows: [shape] } = await tx.query<{ columns: string[]; constraints: string[]; defaults: string[]; identities: string[] }>(`
    SELECT ARRAY(SELECT a.attname || ':' || pg_catalog.format_type(a.atttypid, a.atttypmod) ||
      CASE WHEN a.attnotnull THEN '' ELSE '?' END ||
      CASE WHEN a.attgenerated = '' THEN '' ELSE ':generated' END
      FROM pg_catalog.pg_attribute AS a
      WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
      ORDER BY a.attnum) AS columns,
      ARRAY(SELECT pg_catalog.pg_get_constraintdef(k.oid) FROM pg_catalog.pg_constraint AS k
      LEFT JOIN pg_catalog.pg_index AS i ON i.indexrelid = k.conindid
      WHERE k.conrelid = c.oid AND k.convalidated AND NOT k.condeferrable
        AND (k.contype = 'c' OR (i.indisvalid AND i.indisready))) AS constraints,
      ARRAY(SELECT a.attname || ':' || pg_catalog.pg_get_expr(d.adbin, d.adrelid)
        FROM pg_catalog.pg_attribute AS a JOIN pg_catalog.pg_attrdef AS d
          ON d.adrelid = a.attrelid AND d.adnum = a.attnum
        WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated = '') AS defaults,
      ARRAY(SELECT a.attname || ':' || a.attidentity::text FROM pg_catalog.pg_attribute AS a
        WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped AND a.attidentity <> '') AS identities
    FROM pg_catalog.pg_class AS c WHERE c.oid = pg_catalog.to_regclass($1)
      AND c.relkind = 'r' AND c.relpersistence = 'p' AND NOT c.relrowsecurity`, [relation]);
  if (!shape || shape.columns.length !== contract.columns.length ||
      !contract.columns.every((column, index) => shape.columns[index] === column) ||
      !contract.constraints.every((constraint) => shape.constraints.includes(constraint)) ||
      !(contract.defaults ?? []).every((entry) => shape.defaults.includes(entry)) ||
      shape.identities.length !== (contract.identity ? 1 : 0) || shape.identities[0] !== contract.identity) {
    throw new Error(`Schema incompatível: ${contract.label}`);
  }
}

// Contrato de admissão do catálogo DEV v1–v3. Só reusar pós-condições que
// ainda descrevem objetos vigentes; uma condição histórica pode deixar de valer.
export async function attestInstalledProductSchema(tx: Transaction, version: number, catalog: readonly PgliteMigration[]) {
  if (version < 1 || version > 3) throw new Error("Versão sem contrato de schema DEV");
  for (const table of metadataTables) await attestTable(tx, table);
  if (version >= 2) {
    for (const table of leaseTables) await attestTable(tx, table);
    for (const table of queueTables) await attestTable(tx, table);
    const leases = catalog[1];
    if (!leases) throw new Error("Catálogo DEV sem reservas");
    await requireCondition(tx, leases.postcondition, "Schema incompatível: fila e reservas");
  }
  if (version === 3) {
    const channels = catalog[2];
    if (!channels) throw new Error("Catálogo DEV sem canais");
    await attestTable(tx, channelTable);
    await requireCondition(tx, channels.postcondition, "Schema incompatível: observações de canais");
  }
}

export async function loadMigrationCatalog(successors: readonly PgliteMigration[]) {
  const pendingDefinitions = successors.map((migration) => ({ ...migration }));
  const sql = await readFile(new URL("./migrations/initial.sql", import.meta.url), "utf8");
  const catalog = [{ ...initialDefinition, sql }, ...pendingDefinitions];
  validateCatalog(catalog);
  return catalog;
}

// Entrada de manutenção interna: o chamador já detém a posse exclusiva e abriu
// a sessão com databaseExtensions. A DataPort não fornece sessão nem SQL.
export async function migratePglite(db: MigrationDatabase, target: Target,
  successors: readonly PgliteMigration[] = [], signal?: AbortSignal,
  options?: Readonly<{ verifyProductSchema: true }>): Promise<void> {
  function requireActive() {
    if (signal?.aborted) throw new Error("Migração cancelada antes do commit");
  }

  requireActive();
  const scope = targetSchema.parse(target);
  const catalog = await loadMigrationCatalog(successors);
  requireActive();

  async function applyPending(tx: Transaction, installed: number) {
    for (const migration of catalog.slice(installed)) {
      const { version, digest, sql, precondition, postcondition } = migration;
      requireActive();
      await requireCondition(tx, precondition, `Falha na pré-condição da versão ${version}`);
      requireActive();
      // SPI executa o lote SQL, mas não permite que ele comande a transação externa.
      await tx.exec(`DO ${bodyDelimiter} BEGIN EXECUTE ${sqlDelimiter}${sql}${sqlDelimiter}; END; ${bodyDelimiter}`);
      requireActive();
      await requireCondition(tx, postcondition, `Falha na pós-condição da versão ${version}`);
      await tx.query("INSERT INTO agrelli_persistence.schema_migrations (version, digest) VALUES ($1, $2)", [version, digest]);
      if (version === 1) {
        await tx.query(`INSERT INTO agrelli_persistence.volume_state (database_id, schema_version, marker)
          VALUES ($1, $2, $3)`, [scope.databaseId, version, scope.marker]);
      } else {
        await tx.query("UPDATE agrelli_persistence.volume_state SET schema_version = $1 WHERE singleton", [version]);
      }
    }
    if (installed !== catalog.length || options?.verifyProductSchema) {
      // Atestar o catálogo final sem depender do search_path do SQL versionado.
      await tx.exec("SET LOCAL search_path TO pg_catalog, pg_temp");
      if (await readMigrationVersion(tx, scope, catalog) !== catalog.length) {
        throw new Error("Versão final incompatível com o catálogo de migração");
      }
      await attestVolumeCapabilities(tx, volumeCapabilities);
      if (options?.verifyProductSchema && installed !== catalog.length) {
        await attestInstalledProductSchema(tx, catalog.length, catalog);
      }
    }
    requireActive();
  }

  if (scope.mode === "install") {
    // installExtensions fornece o trabalho da sua transação. Compor esse
    // callback na única transação real mantém extensões e versão juntos.
    await installExtensions({ transaction: (prepareExtensions) => db.transaction(async (tx) => {
      requireActive();
      await requireCondition(tx, emptyVolume, "Instalação exige volume vazio");
      requireActive();
      const result = await prepareExtensions(tx);
      await applyPending(tx, 0);
      return result;
    }) });
  } else {
    await db.transaction(async (tx) => {
      requireActive();
      if (options?.verifyProductSchema) await tx.exec("SET LOCAL search_path TO pg_catalog, pg_temp");
      const installed = await readMigrationVersion(tx, scope, catalog);
      if (options?.verifyProductSchema) await attestInstalledProductSchema(tx, installed, catalog);
      await applyPending(tx, installed);
    });
  }
}
