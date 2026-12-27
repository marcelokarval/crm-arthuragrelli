import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { PGlite, type PGliteInterface } from "@electric-sql/pglite";
import { z } from "zod";
import { startDataService } from "../../workers/data-service";
import { expectedVolumeSchema } from "./adapters/pglite";
import { InspectionFilesystem, MAX_INSPECTION_BYTES } from "./adapters/pglite-inspection";
import { loadChannelMigration } from "./channel-migration";
import type { DataPort, RequestContext } from "./contracts/database";
import { databaseExtensions } from "./extensions";
import { leaseOperations, loadLeaseMigration } from "./leases";
import { migratePglite } from "./migrate";
import { acquireVolume } from "./owner";
import { attestVolumeCapabilities, readVolumeMarker } from "./volume-attestation";

const capabilityNames = ["pgcrypto", "pgmq", "pg_trgm", "uuid", "vector"].sort();
const identifier = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/);
const objectEvidence = z.strictObject({
  organizationId: identifier,
  obligationId: identifier,
  id: identifier,
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  size: z.number().int().min(0).max(1_048_576),
  readers: z.array(identifier).max(16),
});
const expectedCut = z.strictObject({
  cutId: identifier,
  volume: expectedVolumeSchema.extend({ schemaVersion: z.union([z.literal(2), z.literal(3)]) }),
  objects: z.array(objectEvidence).max(16),
});
type Expectation = z.infer<typeof expectedCut>;
type Evidence = z.infer<typeof objectEvidence>;
type FixtureObject = Evidence & { bytes: Uint8Array };
type Query = Pick<PGliteInterface, "query">;
type Sequence = { last_value: string; is_called: boolean };

const relations = {
  "pgmq.meta": "queue_name",
  "pgmq.q_agrelli_work": "msg_id",
  "pgmq.a_agrelli_work": "msg_id",
  "agrelli_persistence.work_leases": "organization_id, obligation_id",
  "agrelli_persistence.work_lease_receipts": "organization_id, actor_id, command_key",
  "agrelli_persistence.work_effects": "organization_id, obligation_id",
  "agrelli_persistence.channel_observations": "organization_id, intermediary, account_id, external_conversation_id",
} as const;
const channelRelation = "agrelli_persistence.channel_observations";
const sequence = "pgmq.q_agrelli_work_msg_id_seq";
const history = "agrelli_persistence.schema_migrations";
type Relation = keyof typeof relations;

const inventorySql = `SELECT msg_id, 'queue'::text AS position, vt, message FROM pgmq.q_agrelli_work
  UNION ALL SELECT msg_id, 'archive', vt, message FROM pgmq.a_agrelli_work`;
const fixtureNames = Object.keys(relations) as Relation[];
const tableNames = (version: 2 | 3) => fixtureNames.filter((table) => version === 3 || table !== channelRelation);
const sequenceSql = `SELECT last_value::text, is_called FROM ${sequence}`;
const signatureSql = `SELECT COALESCE(jsonb_agg(to_jsonb(definition) ORDER BY name COLLATE "C"), '[]')::text AS value
  FROM (
    SELECT n.nspname || '.' || c.relname AS name, c.relkind, c.relpersistence, c.relrowsecurity, c.relforcerowsecurity,
      (SELECT jsonb_agg(jsonb_build_array(a.attname, format_type(a.atttypid, a.atttypmod),
        a.attnotnull, a.attidentity, pg_get_expr(d.adbin, d.adrelid)) ORDER BY a.attnum)
        FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
        WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped) AS attributes,
      (SELECT jsonb_agg(jsonb_build_array(k.conname, k.convalidated, pg_get_constraintdef(k.oid)) ORDER BY k.conname COLLATE "C")
        FROM pg_constraint k WHERE k.conrelid = c.oid) AS constraints,
      (SELECT jsonb_agg(pg_get_indexdef(i.indexrelid) ORDER BY pg_get_indexdef(i.indexrelid) COLLATE "C")
        FROM pg_index i WHERE i.indrelid = c.oid AND i.indisvalid AND i.indisready) AS indexes,
      (SELECT jsonb_agg(policy ORDER BY policy) FROM (
        SELECT jsonb_build_array(p.polname, p.polcmd, p.polpermissive, pg_get_expr(p.polqual, p.polrelid),
          pg_get_expr(p.polwithcheck, p.polrelid), ARRAY(
            SELECT role_name FROM (
              SELECT CASE WHEN role_oid = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(role_oid)::text END AS role_name
              FROM unnest(p.polroles) AS roles(role_oid)
            ) names ORDER BY role_name COLLATE "C")) AS policy
        FROM pg_policy p WHERE p.polrelid = c.oid
      ) policies) AS policies,
      (SELECT jsonb_agg(trigger_definition ORDER BY trigger_definition) FROM (
        SELECT CASE WHEN t.tgisinternal THEN
          jsonb_build_array('internal', k.conname, t.tgtype, t.tgenabled, t.tgfoid::regprocedure::text)
        ELSE jsonb_build_array('user', pg_get_triggerdef(t.oid), t.tgenabled, pg_get_functiondef(t.tgfoid)) END AS trigger_definition
        FROM pg_trigger t LEFT JOIN pg_constraint k ON k.oid = t.tgconstraint WHERE t.tgrelid = c.oid
      ) triggers) AS triggers,
      (SELECT jsonb_build_array(s.seqstart, s.seqincrement, s.seqmin, s.seqmax, s.seqcache, s.seqcycle)
        FROM pg_sequence s WHERE s.seqrelid = c.oid) AS sequence
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname || '.' || c.relname = ANY($1::text[])
       OR (n.nspname = 'agrelli_persistence' AND c.relkind IN ('r', 'p', 'v', 'm', 'S'))
  ) definition`;

type Cut = {
  source: string;
  cutId: string;
  version: 2 | 3;
  identity: Readonly<Pick<Expectation["volume"], "databaseId" | "marker">>;
  catalog: string;
  history: string;
  sequence: Sequence;
  tables: Readonly<Partial<Record<Relation, string>>>;
  objects: readonly FixtureObject[];
};

type RefusalCode = "identity" | "expectation" | "destination" | "catalog" | "objects" | "data" | "unavailable";

class RestoreRefused extends Error {
  constructor(readonly code: RefusalCode, readonly cleanup?: "close" | "remove") {
    super(`Restauração sintética recusada: ${code}${cleanup ? `; limpeza: ${cleanup}` : ""}`);
  }
}

const restoreError = (error: unknown) => error instanceof RestoreRefused ? error : new RestoreRefused("unavailable");
const hash = (bytes: Uint8Array | string) => createHash("sha256").update(bytes).digest("hex");
const objectKey = ({ organizationId, id }: Evidence) => `${organizationId}/${id}`;

function checkExpectation(input: Expectation) {
  const parsed = expectedCut.safeParse(input);
  if (!parsed.success || JSON.stringify([...parsed.data.volume.capabilities].sort()) !== JSON.stringify(capabilityNames) ||
      new Set(parsed.data.objects.map(objectKey)).size !== parsed.data.objects.length) throw new RestoreRefused("expectation");
  return parsed.data;
}

async function checkPrivateChild(root: string, path: string) {
  if (dirname(path) !== root || resolve(path) !== path || await realpath(root) !== root) throw new RestoreRefused("destination");
  const stat = await lstat(root);
  if (!stat.isDirectory() || stat.uid !== process.getuid?.() || (stat.mode & 0o077) !== 0) throw new RestoreRefused("destination");
}

function checkObjects(expected: readonly Evidence[], objects: readonly FixtureObject[]) {
  const byKey = new Map(objects.map((object) => [objectKey(object), object]));
  if (objects.length !== expected.length || byKey.size !== expected.length) throw new RestoreRefused("objects");
  return expected.map((evidence) => {
    const object = byKey.get(objectKey(evidence));
    if (!object || object.obligationId !== evidence.obligationId || object.size !== evidence.size ||
        object.sha256 !== evidence.sha256 || object.bytes.length !== evidence.size || hash(object.bytes) !== evidence.sha256 ||
        JSON.stringify([...object.readers].sort()) !== JSON.stringify([...evidence.readers].sort())) {
      throw new RestoreRefused("objects");
    }
    return { ...evidence, bytes: Buffer.from(object.bytes) };
  });
}

async function readCatalog(db: Query, version: 2 | 3) {
  const { rows: [row] } = await db.query<{ value: string }>(signatureSql, [[...tableNames(version), sequence]]);
  if (!row) throw new RestoreRefused("catalog");
  return row.value;
}

async function readData(db: Query, expected: Expectation) {
  const { databaseId, marker, schemaVersion, capabilities } = expected.volume;
  const found = await readVolumeMarker(db);
  if (found?.database_id !== databaseId || found.marker !== marker || found.schema_version !== schemaVersion) {
    throw new RestoreRefused("catalog");
  }
  await attestVolumeCapabilities(db, capabilities);
  const { rows: [state] } = await db.query<Sequence>(sequenceSql);
  const { rows: [journal] } = await db.query<{ value: string }>(`SELECT jsonb_agg(to_jsonb(m) ORDER BY version)::text AS value FROM ${history} m`);
  if (!state || !journal?.value) throw new RestoreRefused("catalog");

  const tables: Partial<Record<Relation, string>> = {};
  // O JSON sai do Postgres como texto e volta ao mesmo motor. Bigint, JSON e
  // timestamps não passam pelos números ou datas do JavaScript.
  for (const table of tableNames(schemaVersion)) {
    const { rows: [row] } = await db.query<{ value: string }>(`SELECT COALESCE(jsonb_agg(to_jsonb(r) ORDER BY
      ${relations[table]}), '[]')::text AS value FROM ${table} r`);
    if (!row) throw new RestoreRefused("data");
    tables[table] = row.value;
  }
  return { identity: Object.freeze({ databaseId: found.database_id, marker: found.marker }),
    sequence: state, history: journal.value, tables };
}

async function checkLinks(db: Query, objects: readonly Evidence[]) {
  // O recibo de beginEffect guarda o resultado histórico de início, inclusive
  // após conciliação ou nova reserva. Seu UUID local não é o recibo remoto.
  // lease.reconcile só grava recibo ao mudar pending para um estado conclusivo.
  // A observação de um efeito já concluído não grava outro recibo.
  const { rows: [row] } = await db.query<{ valid: boolean; objects: boolean }>(`WITH messages AS (${inventorySql}),
    starts AS (SELECT *, count(*) OVER (PARTITION BY organization_id, obligation_id) AS total
      FROM agrelli_persistence.work_lease_receipts WHERE operation = 'lease.beginEffect'),
    reconciliations AS (SELECT *, count(*) OVER (PARTITION BY organization_id, obligation_id) AS total
      FROM agrelli_persistence.work_lease_receipts WHERE operation = 'lease.reconcile')
    SELECT NOT EXISTS (SELECT 1 FROM agrelli_persistence.work_leases l FULL JOIN messages m ON m.msg_id = l.message_id
      WHERE l.message_id IS NULL OR m.msg_id IS NULL
         OR m.message IS DISTINCT FROM jsonb_build_object('organization', l.organization_id, 'obligation', l.obligation_id)
         OR (l.closed_at IS NULL) <> (m.position = 'queue')
         OR (l.holder IS NOT NULL AND m.vt IS DISTINCT FROM l.expires_at))
      AND NOT EXISTS (SELECT 1 FROM agrelli_persistence.work_effects e JOIN agrelli_persistence.work_leases l
        USING (organization_id, obligation_id) WHERE e.generation > l.generation
        OR e.target->>'organizationId' IS DISTINCT FROM e.organization_id OR (e.state = 'pending' AND l.closed_at IS NOT NULL))
      AND NOT EXISTS (SELECT 1 FROM agrelli_persistence.work_lease_receipts r JOIN agrelli_persistence.work_leases l
        USING (organization_id, obligation_id) WHERE r.generation > l.generation)
      AND NOT EXISTS (SELECT 1 FROM agrelli_persistence.work_effects e FULL JOIN starts r USING (organization_id, obligation_id)
        WHERE e.organization_id IS NULL OR r.organization_id IS NULL OR r.total <> 1 OR r.generation <> e.generation
           OR r.arguments IS DISTINCT FROM jsonb_build_object('obligation', e.obligation_id, 'generation', e.generation::text,
             'intentId', e.intent_id, 'receiptId', e.receipt_id)
           OR r.result IS DISTINCT FROM jsonb_build_object('kind', 'pending', 'generation', e.generation::text, 'receiptId', e.receipt_id))
      AND NOT EXISTS (SELECT 1 FROM agrelli_persistence.work_effects e FULL JOIN reconciliations r USING (organization_id, obligation_id)
        WHERE CASE
          WHEN e.organization_id IS NULL THEN true
          WHEN e.state = 'pending' THEN r.organization_id IS NOT NULL
          ELSE r.total IS DISTINCT FROM 1 OR r.generation IS DISTINCT FROM e.generation
            OR r.arguments IS DISTINCT FROM jsonb_build_object('obligation', e.obligation_id)
            OR (e.state = 'not_performed' AND NOT COALESCE(e.evidence_ref COLLATE "C" ~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,255}$', false))
            OR r.result IS DISTINCT FROM (jsonb_build_object('kind', e.state, 'generation', e.generation::text, 'receiptId', e.receipt_id)
              || CASE WHEN e.state = 'not_performed' THEN jsonb_build_object('evidenceRef', e.evidence_ref) ELSE '{}'::jsonb END)
        END)
      AND pg_get_serial_sequence('pgmq.q_agrelli_work', 'msg_id') = 'pgmq.q_agrelli_work_msg_id_seq'
      AND (SELECT count(*) = 1 AND bool_and(queue_name = 'agrelli_work' AND NOT is_unlogged AND NOT is_partitioned)
        FROM pgmq.meta) AS valid,
      NOT EXISTS (SELECT 1 FROM jsonb_to_recordset($1::jsonb) AS r("organizationId" text, "obligationId" text)
        WHERE NOT EXISTS (SELECT 1 FROM agrelli_persistence.work_leases WHERE organization_id = r."organizationId"
          AND obligation_id = r."obligationId")) AS objects`, [JSON.stringify(objects)]);
  if (row?.valid !== true) throw new RestoreRefused("data");
  if (row.objects !== true) throw new RestoreRefused("objects");

  // A DataPort (select.ts) exige texto não vazio e igual ao próprio trim().
  // Ler os componentes como texto e aplicar o mesmo trim do JavaScript, sem
  // normalizar nenhum valor nem usar o conjunto de espaços do trim do SQL.
  const { rows: receiptKeys } = await db.query<{ organization_id: string; actor_id: string; command_key: string }>(
    "SELECT organization_id, actor_id, command_key FROM agrelli_persistence.work_lease_receipts",
  );
  for (const { organization_id, actor_id, command_key } of receiptKeys) {
    const parts = [organization_id, actor_id, command_key];
    if (parts.some((part) => part === "" || part.trim() !== part)) throw new RestoreRefused("data");
  }
}

// Infraestrutura da fixture: o chamador é o único escritor e já fechou a
// origem ao entrar. O bloqueio e a camada volátil impedem uma abertura gravável.
export async function captureFixtureCut({ root, source, expected: raw, objects }: {
  root: string; source: string; expected: Expectation; objects: readonly FixtureObject[];
}): Promise<Cut> {
  const expected = checkExpectation(raw);
  try {
    await checkPrivateChild(root, source);
    const owned = acquireVolume(source);
    try {
      if (!owned.entries.some(({ name }) => name === "PG_VERSION") || owned.entries.some(({ name }) => name === "postmaster.pid")) {
        throw new RestoreRefused("catalog");
      }
      const fs = new InspectionFilesystem(owned.path, owned.entries, MAX_INSPECTION_BYTES);
      try {
        const db = await PGlite.create({ fs, extensions: databaseExtensions });
        try {
          const cut = await db.transaction(async (tx) => {
            await tx.exec("SET TRANSACTION READ ONLY; SET LOCAL search_path TO pg_catalog; SET LOCAL TIME ZONE 'UTC'");
            const checkedObjects = checkObjects(expected.objects, objects);
            await checkLinks(tx, checkedObjects);
            return { source, cutId: expected.cutId, version: expected.volume.schemaVersion,
              catalog: await readCatalog(tx, expected.volume.schemaVersion), ...await readData(tx, expected), objects: checkedObjects };
          });
          owned.assertCurrent();
          return cut;
        } finally {
          await db.close();
          fs.assertUsable();
        }
      } finally { fs.discard(); }
    } finally { owned.release(); }
  } catch (error) { throw restoreError(error); }
}

async function restoreData(db: PGlite, cut: Cut, expected: Expectation) {
  const { databaseId, marker, schemaVersion } = expected.volume;
  const catalog = [await loadLeaseMigration()];
  if (schemaVersion === 3) catalog.push(await loadChannelMigration());
  await migratePglite(db, { databaseId, marker, mode: "install" }, catalog);
  await db.transaction(async (tx) => {
    await tx.exec("SET LOCAL search_path TO pg_catalog; SET LOCAL TIME ZONE 'UTC'");
    if (await readCatalog(tx, schemaVersion) !== cut.catalog) throw new RestoreRefused("catalog");
    const { rows: [journal] } = await tx.query<{ valid: boolean }>(`WITH source AS (
      SELECT version, digest, applied_at FROM jsonb_populate_recordset(NULL::${history}, $1::jsonb))
      SELECT count(*) = $2 AND bool_and(m.version IS NOT NULL AND s.version IS NOT NULL AND
        m.digest = s.digest AND s.applied_at IS NOT NULL) AS valid
      FROM ${history} m FULL JOIN source s USING (version)`, [cut.history, schemaVersion]);
    if (journal?.valid !== true) throw new RestoreRefused("catalog");
    await tx.query(`UPDATE ${history} m SET applied_at = s.applied_at
      FROM jsonb_populate_recordset(NULL::${history}, $1::jsonb) s WHERE m.version = s.version`, [cut.history]);
    await tx.exec("DELETE FROM pgmq.meta WHERE queue_name = 'agrelli_work'");
    for (const table of tableNames(schemaVersion)) {
      const overriding = table === "pgmq.q_agrelli_work" ? "OVERRIDING SYSTEM VALUE" : "";
      await tx.query(`INSERT INTO ${table} ${overriding} SELECT * FROM jsonb_populate_recordset(NULL::${table}, $1::jsonb)`,
        [cut.tables[table]]);
    }
    await checkLinks(tx, expected.objects);
    const { rows: [position] } = await tx.query<{ valid: boolean }>(`SELECT $1::bigint >= 1
      AND $1::bigint < 9223372036854775807
      AND NOT EXISTS (SELECT FROM (${inventorySql}) AS m
        WHERE CASE WHEN $2::boolean THEN m.msg_id > $1::bigint ELSE m.msg_id >= $1::bigint END) AS valid`,
    [cut.sequence.last_value, cut.sequence.is_called]);
    if (position?.valid !== true) throw new RestoreRefused("data");
    // Esta sequência pertence ao destino novo; uma recusa descarta todo o
    // destino. Não colocar setval numa migração ou numa base reaproveitada.
    await tx.query(`SELECT setval('${sequence}', $1::bigint, $2::boolean)`, [cut.sequence.last_value, cut.sequence.is_called]);
  });
}

const objectInput = z.strictObject({ id: identifier });
const operations = { ...leaseOperations, "restore.object": { kind: "read" as const, input: objectInput },
  "restore.inspect": { kind: "read" as const, input: z.strictObject({}) } };
// Revisão das leituras sintéticas, sem expor a identidade privada do corte.
const fixtureReadRevision = "1";

export async function restoreFixtureCut({ root, destination, expected: raw, cut, authorize, onReconcile }: {
  root: string; destination: string; expected: Expectation; cut: Cut;
  authorize: (scope: RequestContext) => boolean; onReconcile: () => void;
}): Promise<DataPort> {
  const expected = checkExpectation(raw);
  if (cut.cutId !== expected.cutId || cut.version !== expected.volume.schemaVersion) throw new RestoreRefused("catalog");
  if (cut.identity?.databaseId !== expected.volume.databaseId || cut.identity.marker !== expected.volume.marker) {
    throw new RestoreRefused("identity");
  }
  const objects = checkObjects(expected.objects, cut.objects);
  try {
    await checkPrivateChild(root, destination);
    if (destination === cut.source) throw new RestoreRefused("destination");
    await mkdir(destination, { mode: 0o700 });
  } catch { throw new RestoreRefused("destination"); }

  const dataDir = join(destination, "pgdata");
  const objectDir = join(destination, "objects");
  const file = (object: Evidence) => join(objectDir, hash(objectKey(object)));
  const metadata = (object: Evidence) => `${file(object)}.json`;
  let port: DataPort | undefined;
  let canDiscard = true;
  try {
    await mkdir(dataDir, { mode: 0o700 });
    await mkdir(objectDir, { mode: 0o700 });
    const owned = acquireVolume(dataDir);
    canDiscard = false;
    const db = new PGlite({ dataDir, extensions: databaseExtensions });
    let preparationFailure: RestoreRefused | undefined;
    try {
      await db.waitReady;
      owned.assertCurrent();
      await restoreData(db, cut, expected);
      for (const object of objects) {
        const { bytes, ...evidence } = object;
        const options = { flag: "wx", mode: 0o600 } as const;
        await writeFile(file(object), bytes, options);
        await writeFile(metadata(object), JSON.stringify(evidence), options);
      }
      // Todo dado e objeto exigido passa antes da abertura da porta normal.
      await verifyDestination(db);
    } catch (error) {
      preparationFailure = restoreError(error);
    }
    try {
      await db.close();
      owned.release();
      canDiscard = true;
    } catch { throw new RestoreRefused(preparationFailure?.code ?? "unavailable", "close"); }
    if (preparationFailure) throw preparationFailure;

    const reopened: { db?: Query } = {};
    const { volume } = expected;
    // Se a abertura falhar depois de montar o NodeFS, o proprietário pode
    // continuar retido. O limite do sandbox descarta o scratch ao encerrar.
    canDiscard = false;
    port = await startDataService({ engine: "pglite", dataDir }, volume, operations, (bound) => {
      reopened.db = bound;
      const leases = bound.workLeases({ authorize, effectTarget: () => undefined, reconcile: async () => {
        onReconcile();
        return { status: "capability_unavailable" };
      } });
      return {
        async execute(operation, input, ctx) {
          if (operation !== "restore.object" && operation !== "restore.inspect") return leases.execute(operation, input, ctx);
          const base = { requestId: ctx.requestId };
          const denied = { ...base, status: "refused", code: "denied" } as const;
          if (!authorize(ctx)) return denied;
          if (operation === "restore.object") {
            const { id } = objectInput.parse(input);
            const object = objects.find((entry) => entry.organizationId === ctx.organizationId && entry.id === id);
            if (!object || !(await readObjectEvidence(object)).readers.includes(ctx.actorId)) return denied;
            const bytes = await readObjectBytes(object);
            if (!authorize(ctx)) return denied;
            return { ...base, status: "ok", revision: fixtureReadRevision, data: { size: bytes.length, sha256: hash(bytes) } };
          }
          const { rows: messages } = await bound.query(`SELECT m.msg_id::text AS id, m.position, l.organization_id AS org,
            l.obligation_id AS obligation, l.holder, l.generation::text,
            to_char(l.expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS expiry,
            m.vt = l.expires_at AS visibility_matches FROM (${inventorySql}) AS m
            JOIN agrelli_persistence.work_leases l ON l.message_id = m.msg_id
            WHERE l.organization_id = $1 ORDER BY m.msg_id`, [ctx.organizationId]);
          const channels = volume.schemaVersion === 3 ? (await bound.query<{ channel: string }>(`SELECT channel
            FROM ${channelRelation} WHERE organization_id = $1 ORDER BY intermediary, account_id, external_conversation_id`,
          [ctx.organizationId])).rows.map(({ channel }) => channel) : [];
          if (!authorize(ctx)) return denied;
          return { ...base, status: "ok", revision: fixtureReadRevision, data: { messages, channels } };
        },
        lookupReceipt: leases.lookupReceipt,
      };
    });
    if (!reopened.db) throw new RestoreRefused("unavailable");
    await verifyDestination(reopened.db);
    await reopened.db.query("RESET search_path");
    await reopened.db.query("RESET TIME ZONE");
    return port;
  } catch (error) {
    const refusal = restoreError(error);
    if (port) {
      try { await port.close(); canDiscard = true; }
      catch { throw new RestoreRefused(refusal.code, "close"); }
    }
    if (canDiscard) {
      try { await rm(destination, { recursive: true, force: true }); }
      catch { throw new RestoreRefused(refusal.code, "remove"); }
    }
    throw refusal;
  }

  async function verifyDestination(db: Query) {
    await db.query("SET search_path TO pg_catalog");
    await db.query("SET TIME ZONE 'UTC'");
    if (await readCatalog(db, expected.volume.schemaVersion) !== cut.catalog) throw new RestoreRefused("catalog");
    const restored = await readData(db, expected);
    if (restored.history !== cut.history) throw new RestoreRefused("catalog");
    if (JSON.stringify(restored.sequence) !== JSON.stringify(cut.sequence) ||
        tableNames(cut.version).some((table) => restored.tables[table] !== cut.tables[table])) throw new RestoreRefused("data");
    await checkLinks(db, objects);
    for (const object of objects) {
      await readObjectEvidence(object);
      await readObjectBytes(object);
    }
  }

  async function readObjectEvidence({ bytes: _bytes, ...expected }: FixtureObject) {
    const evidence = objectEvidence.safeParse(JSON.parse(await readFile(metadata(expected), "utf8")));
    if (!evidence.success || JSON.stringify(evidence.data) !== JSON.stringify(expected)) throw new RestoreRefused("objects");
    return evidence.data;
  }

  async function readObjectBytes(object: Evidence) {
    const bytes = await readFile(file(object));
    if (bytes.length !== object.size || hash(bytes) !== object.sha256) throw new RestoreRefused("objects");
    return bytes;
  }
}
