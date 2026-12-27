// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { z } from "zod";
import { apresentarCanalDeDestino, classificarCanalDeDestino } from "@/lib/channels/capabilities";
import { loadChannelMigration } from "@/lib/persistence/channel-migration";
import type { RequestContext } from "@/lib/persistence/contracts/database";
import { databaseExtensions } from "@/lib/persistence/extensions";
import { loadLeaseMigration } from "@/lib/persistence/leases";
import { migratePglite, type PgliteMigration } from "@/lib/persistence/migrate";
import { acquireVolume } from "@/lib/persistence/owner";
import { startDataService } from "@/workers/data-service";

const identity = { databaseId: "canais-fixture", marker: "canais-marca" };
const relation = "agrelli_persistence.channel_observations";
const capabilities = ["vector", "pgcrypto", "pg_trgm", "pgmq", "uuid"];
const installMode = { ...identity, mode: "install" } as const;
const updateMode = { ...identity, mode: "update" } as const;
const insert = `INSERT INTO agrelli_persistence.channel_observations
  (organization_id, intermediary, account_id, external_conversation_id, channel) VALUES ($1, $2, $3, $4, $5)`;

const instagram = { canal: "instagram", rotulo: "Instagram", intermediario: "Chatwoot" };
const whatsapp = { canal: "whatsapp", rotulo: "WhatsApp", intermediario: "Chatwoot" };
const unknown = { canal: "unknown", rotulo: "Canal desconhecido", intermediario: "Chatwoot" };

async function withPath(run: (path: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), "agrelli-canais-"));
  try {
    await run(join(root, "volume"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function withVolume<T>(path: string, run: (db: PGlite) => Promise<T>): Promise<T> {
  const owner = acquireVolume(path);
  try {
    const db = await PGlite.create(path, { extensions: databaseExtensions });
    try {
      owner.assertCurrent();
      return await run(db);
    } finally {
      await db.close();
    }
  } finally {
    owner.release();
  }
}

async function install(path: string, successors: readonly PgliteMigration[]) {
  const empty = await PGlite.create(path);
  await empty.close();
  await withVolume(path, (db) => migratePglite(db, installMode, successors));
}

async function productCatalog() {
  return [await loadLeaseMigration(), await loadChannelMigration()] as const;
}

async function marker(db: PGlite) {
  return (await db.query(`SELECT database_id, marker, schema_version, to_regclass($1)::text AS relation
    FROM agrelli_persistence.volume_state`, [relation])).rows;
}

async function snapshotV2(db: PGlite) {
  const history = await db.query("SELECT version, digest FROM agrelli_persistence.schema_migrations ORDER BY version");
  const lease = await db.query("SELECT * FROM agrelli_persistence.work_leases ORDER BY organization_id, obligation_id");
  const receipt = await db.query("SELECT * FROM agrelli_persistence.work_lease_receipts ORDER BY receipt_id");
  const effects = await db.query("SELECT * FROM agrelli_persistence.work_effects ORDER BY organization_id, obligation_id");
  const queue = await db.query("SELECT * FROM pgmq.q_agrelli_work ORDER BY msg_id");
  return { history: history.rows, lease: lease.rows, receipt: receipt.rows, effects: effects.rows, queue: queue.rows };
}

async function populateV2(db: PGlite) {
  await db.exec(`INSERT INTO agrelli_persistence.work_leases (organization_id, obligation_id, message_id, generation)
      SELECT 'org-a', 'v2-fixture', pgmq.send('agrelli_work', '{"organization":"org-a","obligation":"v2-fixture"}'::jsonb), 1;
    INSERT INTO agrelli_persistence.work_lease_receipts
      (organization_id, obligation_id, actor_id, command_key, operation, arguments, generation, result, receipt_id)
      VALUES ('org-a', 'v2-fixture', 'ator-a', 'chave', 'lease.acquire', '{}', 1, '{"fixture":true}',
        '00000000-0000-4000-8000-000000000123');
    INSERT INTO agrelli_persistence.work_effects
      (organization_id, obligation_id, generation, target, intent_id, receipt_id, state)
      VALUES ('org-a', 'v2-fixture', 1, '{"fixture":true}', 'intencao', 'recibo', 'confirmed')`);
}

const readInput = z.strictObject({ accountId: z.string(), conversationId: z.string() });

function reopenForPresentation(path: string) {
  // O binding é apenas do ensaio; o serviço real abre e atesta o volume. A
  // organização vem do contexto, e a conta é conferida no cenário sintético.
  return startDataService({ engine: "pglite", dataDir: path }, { ...identity, schemaVersion: 3, capabilities },
    { "channel.present": { kind: "read", input: readInput } }, ({ query }) => ({
      async execute(_operation, raw, context) {
        const input = readInput.parse(raw);
        const { organizationId, actorId, requestId } = context;
        if (actorId !== `${organizationId}/${input.accountId}`) {
          return { status: "refused", requestId, code: "denied" };
        }
        const { rows } = await query<{ channel: string; intermediary: string }>(
          `SELECT channel, intermediary FROM agrelli_persistence.channel_observations
            WHERE organization_id = $1 AND intermediary = $2 AND account_id = $3 AND external_conversation_id = $4`,
          [organizationId, "chatwoot", input.accountId, input.conversationId],
        );
        return { status: "ok", requestId, revision: "3", data: rows.map(apresentarCanalDeDestino) };
      },
      async lookupReceipt(_key, { requestId }) { return { status: "pending", requestId }; },
    }));
}

function context(organizationId: string, accountId: string): RequestContext {
  return { version: 1, actorId: `${organizationId}/${accountId}`, organizationId, requestId: `releitura-${organizationId}`,
    purpose: "projecao-sintetica", deadlineMs: Date.now() + 20_000 };
}

it("AC-CANAIS-1: instalação deixa observações de canal disponíveis na versão 3 após reabrir", async () => {
  await withPath(async (path) => {
    const catalog = await productCatalog();
    await install(path, catalog);
    await withVolume(path, async (db) => {
      expect(await marker(db)).toEqual([{ database_id: identity.databaseId, marker: identity.marker,
        schema_version: 3, relation }]);
      expect((await snapshotV2(db)).history).toEqual([
        { version: 1, digest: "4b57339d21b4546167e35a4542c2d0bd67df13b2caa4268f91bfa44acb544449" },
        { version: 2, digest: "6573dc63fde07db996e194ab2f4a2cea614d15f51103d668463868510b3f8e06" },
        { version: 3, digest: catalog[1].digest },
      ]);
      await db.query(insert, ["org-a", "chatwoot", "conta-a", "mesmo-id", "instagram"]);
      await db.query(insert, ["org-a", "chatwoot", "conta-b", "mesmo-id", "whatsapp"]);
      await db.query(insert, ["org-b", "chatwoot", "conta-a", "mesmo-id", classificarCanalDeDestino("privado-futuro")]);
      await db.query(insert, ["org-a", "datacrazy", "conta-a", "mesmo-id", "whatsapp"]);
      await db.query(insert, ["org-a", "chatwoot", "conta-a", "ausente", classificarCanalDeDestino(undefined)]);
      await expect(db.query(insert, ["org-a", "chatwoot", "conta-a", "mesmo-id", "whatsapp"]))
        .rejects.toMatchObject({ code: "23505" });
      const stored = await db.query(`SELECT channel FROM agrelli_persistence.channel_observations
        WHERE organization_id = 'org-b' AND account_id = 'conta-a' AND external_conversation_id = 'mesmo-id'`);
      expect(stored.rows).toEqual([{ channel: "unknown" }]);
    });
    const port = await reopenForPresentation(path);
    try {
      const read = (org: string, accountId: string, conversationId = "mesmo-id") =>
        port.execute("channel.present", { accountId, conversationId }, context(org, accountId));
      await expect(read("org-a", "conta-a")).resolves.toMatchObject({ status: "ok", data: [instagram] });
      await expect(read("org-a", "conta-b")).resolves.toMatchObject({ status: "ok", data: [whatsapp] });
      await expect(read("org-b", "conta-a")).resolves.toMatchObject({ status: "ok", data: [unknown] });
      await expect(read("org-a", "conta-a", "ausente")).resolves.toMatchObject({ status: "ok", data: [unknown] });
      await expect(read("org-b", "conta-a", "ausente")).resolves.toMatchObject({ status: "ok", data: [] });
      await expect(port.execute("channel.present", { accountId: "conta-b", conversationId: "mesmo-id" },
        context("org-a", "conta-a"))).resolves.toMatchObject({ status: "refused", code: "denied" });
    } finally { await port.close(); }
  });
}, 45_000);

it("AC-CANAIS-2: a projeção de destino distingue canal ausente de WhatsApp explícito", () => {
  for (const channel of [undefined, null, "", "whatsapp ", "novo-valor-privado", "unknown", "constructor"]) {
    expect(apresentarCanalDeDestino({ channel, intermediary: "chatwoot" })).toEqual(unknown);
  }
  expect(apresentarCanalDeDestino({ channel: "whatsapp", intermediary: "chatwoot" })).toEqual(whatsapp);
  expect(apresentarCanalDeDestino({ channel: "instagram", intermediary: "datacrazy" }))
    .toEqual({ ...instagram, intermediario: "DataCrazy" });
  for (const audience of ["cliente", "equipe", "administracao"]) {
    const dadoBruto = { channel: "instagram", intermediary: "intermediario-privado", phone: "nao-exibir",
      route: "nao-delegar", capability: true, audience };
    expect(apresentarCanalDeDestino(dadoBruto)).toEqual({ ...instagram, intermediario: "Intermediário desconhecido" });
  }
});

it("AC-CANAIS-2: o SQL exige canal explícito e recusa valor bruto sem gravar WhatsApp", async () => {
  await withPath(async (path) => {
    await install(path, await productCatalog());
    await withVolume(path, async (db) => {
      await expect(db.query(`INSERT INTO agrelli_persistence.channel_observations
        (organization_id, intermediary, account_id, external_conversation_id) VALUES ('org-a', 'chatwoot', 'conta-a', 'omitido')`))
        .rejects.toMatchObject({ code: "23502", column: "channel" });
      for (const channel of ["", "novo-valor-privado"]) {
        await expect(db.query(insert, ["org-a", "chatwoot", "conta-a", "invalido", channel]))
          .rejects.toMatchObject({ code: "23514", constraint: "channel_observations_channel_check" });
      }
      expect((await db.query(`SELECT channel FROM agrelli_persistence.channel_observations`)).rows).toEqual([]);
    });
  });
}, 45_000);

it("v2 povoada avança uma vez e conserva fila, estado, efeito e recibo ao reabrir", async () => {
  await withPath(async (path) => {
    const catalog = await productCatalog();
    await install(path, [catalog[0]]);
    const before = await withVolume(path, async (db) => {
      await populateV2(db);
      expect(await marker(db)).toEqual([{ database_id: identity.databaseId, marker: identity.marker,
        schema_version: 2, relation: null }]);
      const oldState = await snapshotV2(db);
      await migratePglite(db, updateMode, catalog);
      await db.query(insert, ["org-a", "chatwoot", "conta-a", "pos-atualizacao", "instagram"]);
      await migratePglite(db, updateMode, catalog);
      return oldState;
    });
    await withVolume(path, async (db) => {
      expect(await marker(db)).toEqual([{ database_id: identity.databaseId, marker: identity.marker,
        schema_version: 3, relation }]);
      expect(await snapshotV2(db)).toEqual({ ...before, history: [...before.history, { version: 3, digest: catalog[1].digest }] });
      expect((await db.query(`SELECT channel, intermediary FROM agrelli_persistence.channel_observations`)).rows)
        .toEqual([{ channel: "instagram", intermediary: "chatwoot" }]);
    });
  });
}, 45_000);

it("recusa histórico v2 incompatível e pré/pós-condições v3 sem avanço nem perda do estado v2", async () => {
  await withPath(async (path) => {
    const [v2, v3] = await productCatalog();
    await install(path, [v2]);
    const before = await withVolume(path, async (db) => {
      await populateV2(db);
      return snapshotV2(db);
    });
    await withVolume(path, async (db) => {
      const sql = `${v2.sql}\nSELECT 1;`;
      const digest = createHash("sha256").update(JSON.stringify([sql, v2.precondition, v2.postcondition])).digest("hex");
      await expect(migratePglite(db, updateMode, [{ ...v2, sql, digest }, v3])).rejects.toThrow(/Histórico incompatível na versão 2/);
      await db.exec(`CREATE TABLE agrelli_persistence.channel_observations (sentinela integer PRIMARY KEY);
        INSERT INTO agrelli_persistence.channel_observations VALUES (7)`);
      await expect(migratePglite(db, updateMode, [v2, v3])).rejects.toThrow(/pré-condição da versão 3/);
      expect((await db.query(`SELECT sentinela FROM agrelli_persistence.channel_observations`)).rows).toEqual([{ sentinela: 7 }]);
      await db.exec(`DROP TABLE agrelli_persistence.channel_observations`);
      const incompleteSql = `${v3.sql}\nALTER TABLE agrelli_persistence.channel_observations DROP CONSTRAINT channel_observations_pkey;`;
      const incompleteDigest = createHash("sha256")
        .update(JSON.stringify([incompleteSql, v3.precondition, v3.postcondition])).digest("hex");
      await expect(migratePglite(db, updateMode, [v2, { ...v3, sql: incompleteSql, digest: incompleteDigest }]))
        .rejects.toThrow(/pós-condição da versão 3/);
    });
    await withVolume(path, async (db) => {
      expect(await marker(db)).toEqual([{ database_id: identity.databaseId, marker: identity.marker,
        schema_version: 2, relation: null }]);
      expect(await snapshotV2(db)).toEqual(before);
    });
  });
}, 45_000);

it.each([
  ["vocabulário ampliado", "channel IN ('instagram', 'whatsapp', 'unknown', 'outro')"],
  ["vocabulário incompleto", "channel IN ('instagram', 'whatsapp')"],
  ["coluna trocada", "intermediary IN ('instagram', 'whatsapp', 'unknown')"],
])("R1: recusa CHECK homônimo validado com %s e conserva a v2 povoada", async (_caso, predicate) => {
  await withPath(async (path) => {
    const [v2, v3] = await productCatalog();
    await install(path, [v2]);
    const before = await withVolume(path, async (db) => {
      await populateV2(db);
      const oldState = await snapshotV2(db);
      // Só o predicado muda: a PK, a coluna obrigatória e o nome do CHECK
      // continuam originais; ADD CHECK sem NOT VALID valida a restrição.
      const sql = `${v3.sql}
        ALTER TABLE agrelli_persistence.channel_observations
          DROP CONSTRAINT channel_observations_channel_check,
          ADD CONSTRAINT channel_observations_channel_check CHECK (${predicate});`;
      const digest = createHash("sha256")
        .update(JSON.stringify([sql, v3.precondition, v3.postcondition])).digest("hex");
      await expect.soft(migratePglite(db, updateMode, [v2, { ...v3, sql, digest }]))
        .rejects.toThrow(/pós-condição da versão 3/);
      return oldState;
    });
    await withVolume(path, async (db) => {
      expect.soft(await marker(db)).toEqual([{ database_id: identity.databaseId, marker: identity.marker,
        schema_version: 2, relation: null }]);
      expect(await snapshotV2(db)).toEqual(before);
    });
  });
}, 45_000);
