// @vitest-environment node
import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadChannelMigration } from "@/lib/persistence/channel-migration";
import type { DataPort, RequestContext } from "@/lib/persistence/contracts/database";
import { databaseExtensions } from "@/lib/persistence/extensions";
import { bindWorkLeases, leaseOperations, loadLeaseMigration } from "@/lib/persistence/leases";
import { migratePglite } from "@/lib/persistence/migrate";
import { acquireVolume } from "@/lib/persistence/owner";
import { captureFixtureCut, restoreFixtureCut } from "@/lib/persistence/restore";
import { startDataService } from "@/workers/data-service";

const body = Buffer.from("anexo sintético\n");
const attachment = { organizationId: "org-a", obligationId: "ativa", id: "documento",
  sha256: createHash("sha256").update(body).digest("hex"), size: body.length, readers: ["ator-a"] };
const sourceObject = { ...attachment, bytes: body };
const objects = [sourceObject];
const capabilities = ["vector", "pgmq", "pgcrypto", "pg_trgm", "uuid"];
const identity = { databaseId: "restauro-sintetico", marker: "preparado", capabilities };
const receiptId = "00000000-0000-4000-8000-000000000018";
const oldTime = "2000-01-02T03:04:05.123456Z";
const target = { organizationId: "org-a", connectionId: "conexao-a", provider: "fixture", providerVersion: "1",
  accountId: "conta-a", resource: "entrega", channel: "local", direction: "outbound", version: "1" };
const expected = (schemaVersion: 2 | 3 = 2) => ({ cutId: "corte-sintetico-1", volume: { ...identity, schemaVersion },
  objects: [attachment] });
const context = (org = "org-a", actor = "ator-a", key = "chave") : RequestContext => ({
  version: 1, organizationId: org, actorId: actor, requestId: `r-${key}`, purpose: "ensaio",
  deadlineMs: Date.now() + 20_000, idempotencyKey: key,
});

let root: string;
const origin = (version: 2 | 3) => join(root, `origem-${version}`);
const destination = (name: string) => join(root, `destino-${name}`);

async function withVolume<T>(path: string, work: (db: PGlite) => Promise<T>) {
  const owner = acquireVolume(path);
  try {
    const db = await PGlite.create(path, { extensions: databaseExtensions });
    try { return await work(db); }
    finally { await db.close(); }
  } finally { owner.release(); }
}

async function seed(version: 2 | 3, path = origin(version)) {
  await mkdir(path, { mode: 0o700 });
  await withVolume(path, async (db) => {
      const catalog = [await loadLeaseMigration()];
      if (version === 3) catalog.push(await loadChannelMigration());
      await migratePglite(db, { databaseId: identity.databaseId, marker: identity.marker, mode: "install" }, catalog);
      await db.exec(`SELECT setval('pgmq.q_agrelli_work_msg_id_seq', 9007199254740993, false);
        INSERT INTO pgmq.q_agrelli_work (vt, enqueued_at, message) VALUES
          ('${oldTime}', '${oldTime}', '{"organization":"org-a","obligation":"arquivada"}'),
          ('${oldTime}', '${oldTime}', '{"organization":"org-a","obligation":"ativa"}'),
          ('${oldTime}', '${oldTime}', '{"organization":"org-b","obligation":"ativa"}'),
          ('${oldTime}', '${oldTime}', '{"organization":"org-b","obligation":"lacuna"}');
        DELETE FROM pgmq.q_agrelli_work WHERE msg_id = 9007199254740996;
        UPDATE pgmq.meta SET created_at = '${oldTime}' WHERE queue_name = 'agrelli_work';
        SELECT pgmq.archive('agrelli_work', 9007199254740993);
        UPDATE pgmq.a_agrelli_work SET archived_at = '${oldTime}' WHERE msg_id = 9007199254740993;
        INSERT INTO agrelli_persistence.work_leases
          (organization_id, obligation_id, message_id, generation, holder, expires_at, closed_at) VALUES
          ('org-a', 'arquivada', 9007199254740993, 1, NULL, NULL, '${oldTime}'),
          ('org-a', 'ativa', 9007199254740994, 3, 'ator-a', '${oldTime}', NULL),
          ('org-b', 'ativa', 9007199254740995, 0, NULL, NULL, NULL);
        INSERT INTO agrelli_persistence.work_lease_receipts
          (organization_id, obligation_id, actor_id, command_key, operation, arguments, generation, result, receipt_id)
        VALUES ('org-a','ativa','ator-a','chave','lease.beginEffect',
          '{"obligation":"ativa","generation":"2","intentId":"intencao","receiptId":"recibo-remoto"}',
          2,'{"kind":"pending","generation":"2","receiptId":"recibo-remoto"}','${receiptId}');`);
      await db.query(`INSERT INTO agrelli_persistence.work_effects
        (organization_id, obligation_id, generation, target, intent_id, receipt_id) VALUES
        ('org-a','ativa',2,$1::jsonb,'intencao','recibo-remoto')`, [JSON.stringify(target)]);
      if (version === 3) {
        await db.exec(`INSERT INTO agrelli_persistence.channel_observations VALUES
          ('org-a','app-a','conta-a','conversa','instagram'),
          ('org-b','app-a','conta-a','conversa','unknown');`);
      }
  });
}

async function directoryHash(path: string): Promise<string> {
  const hash = createHash("sha256");
  for (const name of (await readdir(path)).sort()) {
    const entry = join(path, name);
    const stat = await lstat(entry);
    hash.update(JSON.stringify([name, stat.mode, stat.size, stat.mtimeMs, stat.ctimeMs]));
    hash.update(stat.isDirectory() ? await directoryHash(entry) : await readFile(entry));
  }
  return hash.digest("hex");
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "agrelli-restauro-"));
  await seed(2);
  await seed(3);
}, 60_000);
afterAll(async () => { if (root) await rm(root, { recursive: true, force: true }); });

async function restore(name: string, version: 2 | 3 = 2, change?: (input: RestoreInput) => RestoreInput, source = origin(version)) {
  const path = destination(name);
  const revoked = new Set<string>();
  let calls = 0;
  const cut = await captureFixtureCut({ root, source, expected: expected(version), objects });
  const input: RestoreInput = { root, destination: path, expected: expected(version), cut,
    authorize: (scope) => !revoked.has(scope.actorId) &&
      ((scope.organizationId === "org-a" && ["ator-a", "ator-a-sem-acl"].includes(scope.actorId)) ||
      (scope.organizationId === "org-b" && scope.actorId === "ator-b")), onReconcile: () => { calls++; } };
  const port = await restoreFixtureCut(change ? change(input) : input);
  return { port, revoked, calls: () => calls };
}

type RestoreInput = Parameters<typeof restoreFixtureCut>[0];

it.each([2, 3] as const)("AC-RESTAURO-1: restaura v%s e reabre o destino com a mesma obrigação, sequência e autorização", async (version) => {
  const before = await directoryHash(origin(version));
  const completed = restore(`integro-${version}`, version);
  await expect(completed).resolves.toMatchObject({ port: expect.any(Object) });
  const { port, revoked, calls } = await completed;
  try {
    const result = await port.execute("restore.inspect", {}, context());
    expect(result).toMatchObject({ status: "ok", data: {
      messages: [
        { id: "9007199254740993", position: "archive", org: "org-a", obligation: "arquivada", generation: "1", holder: null },
        { id: "9007199254740994", position: "queue", org: "org-a", obligation: "ativa", generation: "3",
          holder: "ator-a", expiry: oldTime, visibility_matches: true },
      ],
      channels: version === 3 ? ["instagram"] : [],
    } });
    await expect(port.execute("restore.inspect", {}, context("org-b", "ator-b"))).resolves.toMatchObject({ status: "ok", data: {
      messages: [{ id: "9007199254740995", position: "queue", org: "org-b", obligation: "ativa" }],
      channels: version === 3 ? ["unknown"] : [],
    } });
    const read = (ctx: RequestContext) => port.execute("restore.object", { id: "documento" }, ctx);
    await expect(read(context())).resolves.toMatchObject({ status: "ok", data: { sha256: attachment.sha256, size: body.length } });
    await expect(read(context("org-b", "ator-b"))).resolves.toMatchObject({ status: "refused", code: "denied" });
    await expect(read(context("org-a", "ator-a-sem-acl"))).resolves.toMatchObject({ status: "refused", code: "denied" });
    await expect(port.lookupReceipt("chave", context())).resolves.toMatchObject({ status: "ok", receipt: receiptId,
      revision: "2", data: { kind: "pending", receiptId: "recibo-remoto" } });
    await expect(port.lookupReceipt("chave", context("org-b", "ator-b"))).resolves.toMatchObject({ status: "pending" });
    const acquire = await port.execute("lease.acquire", { obligation: "ativa", durationMs: 60_000 }, context("org-a", "ator-a", "nova"));
    expect(acquire).toMatchObject({ status: "ok", revision: "4" });
    await expect(port.execute("lease.complete", { obligation: "ativa", generation: "4" }, context("org-a", "ator-a", "baixa")))
      .resolves.toMatchObject({ status: "refused", code: "conflict" });
    revoked.add("ator-a");
    await expect(read(context())).resolves.toMatchObject({ status: "refused", code: "denied" });
    await expect(port.lookupReceipt("chave", context())).resolves.toMatchObject({ status: "pending" });
    await expect(port.execute("lease.enqueue", { obligation: "controle-descartavel" }, context("org-b", "ator-b", "novo-id")))
      .resolves.toMatchObject({ status: "ok" });
    await expect(port.execute("restore.inspect", {}, context("org-b", "ator-b"))).resolves.toMatchObject({ status: "ok", data: {
      messages: [
        { id: "9007199254740995", position: "queue", org: "org-b", obligation: "ativa" },
        { id: "9007199254740997", position: "queue", org: "org-b", obligation: "controle-descartavel" },
      ],
    } });
    expect(calls()).toBe(0);
  } finally { await port.close(); }
  // Segunda leitura independente dos serializadores da restauração: o vínculo
  // original continua pendente mesmo depois de readquirir a obrigação.
  const path = join(destination(`integro-${version}`), "pgdata");
  const owner = acquireVolume(path);
  try {
    const db = await PGlite.create(path, { extensions: databaseExtensions });
    try {
      expect((await db.query(`SELECT generation::text, state, intent_id, receipt_id, target
        FROM agrelli_persistence.work_effects`)).rows).toEqual([{ generation: "2", state: "pending",
        intent_id: "intencao", receipt_id: "recibo-remoto", target }]);
      expect((await db.query(`SELECT queue_name, is_partitioned, is_unlogged,
        to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at FROM pgmq.meta`)).rows)
        .toEqual([{ queue_name: "agrelli_work", is_partitioned: false, is_unlogged: false, created_at: oldTime }]);
    } finally { await db.close(); }
  } finally { owner.release(); }
  expect(await directoryHash(origin(version))).toBe(before);
}, 60_000);

it("AC-RESTAURO-1: a leitura depende da ACL no diretório restaurado", async () => {
  const { port } = await restore("acl-reaberta");
  const objectDir = join(destination("acl-reaberta"), "objects");
  const read = () => port.execute("restore.object", { id: "documento" }, context());
  try {
    await expect(read()).resolves.toMatchObject({ status: "ok" });
    const acl = (await readdir(objectDir)).find((name) => name.endsWith(".json"));
    if (acl) {
      const path = join(objectDir, acl);
      expect(JSON.parse(await readFile(path, "utf8"))).toEqual(attachment);
      await rm(path);
    }
    await expect(read()).resolves.toMatchObject({ status: "refused", code: "unavailable" });
  } finally { await port.close(); }
}, 30_000);

const mismatches: [string, (input: RestoreInput) => RestoreInput, string][] = [
  ["objeto-ausente", (input) => ({ ...input, cut: { ...input.cut, objects: [] } }), "objects"],
  ["hash", (input) => ({ ...input, cut: { ...input.cut, objects: [{ ...sourceObject, bytes: Buffer.alloc(body.length) }] } }), "objects"],
  ["tamanho", (input) => ({ ...input, cut: { ...input.cut, objects: [{ ...sourceObject, bytes: Buffer.alloc(1) }] } }), "objects"],
  ["acl", (input) => ({ ...input, cut: { ...input.cut, objects: [{ ...sourceObject, readers: ["outro"] }] } }), "objects"],
  ["versao", (input) => ({ ...input, expected: expected(3) }), "catalog"],
  ["catalogo", (input) => ({ ...input, cut: { ...input.cut, catalog: "[]" } }), "catalog"],
  ["expectativa", (input) => ({ ...input, expected: { ...input.expected, cutId: "" } }), "expectation"],
  ["origem", (input) => ({ ...input, destination: origin(2) }), "destination"],
];

it.each(mismatches)("AC-RESTAURO-2: recusa %s sem publicar porta ou alterar a origem", async (name, change, code) => {
  const before = await directoryHash(origin(2));
  await expect(restore(name, 2, change)).rejects.toMatchObject({ code });
  await expect(lstat(destination(name))).rejects.toMatchObject({ code: "ENOENT" });
  expect(await directoryHash(origin(2))).toBe(before);
}, 30_000);

it("AC-RESTAURO-2: preserva destino ocupado e mantém a origem intacta", async () => {
  const path = destination("ocupado");
  await mkdir(path, { mode: 0o700 });
  await writeFile(join(path, "sentinela"), "preservar");
  const before = await directoryHash(origin(2));
  await expect(restore("ocupado")).rejects.toMatchObject({ code: "destination" });
  expect(await readdir(path)).toEqual(["sentinela"]);
  expect(await readFile(join(path, "sentinela"), "utf8")).toBe("preservar");
  expect(await directoryHash(origin(2))).toBe(before);
}, 30_000);

// Fecha uma porta indevidamente entregue para que o RED não deixe o destino ocupado.
async function refusal(attempt: Promise<{ port: DataPort }>): Promise<unknown> {
  return attempt.then(async ({ port }) => { await port.close(); return "porta publicada"; }, (error: unknown) => error);
}

it.each(["databaseId", "marker"] as const)("R1 AC-RESTAURO-2: trocar %s do corte é recusado antes de criar o destino", async (field) => {
  const before = await directoryHash(origin(2));
  const error = await refusal(restore(field, 2, (input) => ({ ...input, expected: { ...input.expected,
    volume: { ...input.expected.volume, [field]: "outra-identidade" } } })));
  expect.soft(error).toMatchObject({ code: "identity", message: "Restauração sintética recusada: identity" });
  await expect.soft(lstat(destination(field))).rejects.toMatchObject({ code: "ENOENT" });
  expect(await directoryHash(origin(2))).toBe(before);
}, 30_000);

const catalogDrift = [
  [2, "RLS", "ALTER TABLE agrelli_persistence.work_leases ENABLE ROW LEVEL SECURITY"],
  [3, "gatilho", `CREATE FUNCTION public.fixture_observacao() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END; $$;
    CREATE TRIGGER fixture_observacao BEFORE INSERT ON agrelli_persistence.channel_observations
    FOR EACH ROW EXECUTE FUNCTION public.fixture_observacao()`],
] as const;

it.each(catalogDrift)("R1 AC-RESTAURO-2: desvio real no catálogo v%s (%s) impede a porta", async (version, name, sql) => {
  const source = join(root, `origem-catalogo-${version}`);
  await seed(version, source);
  await withVolume(source, (db) => db.exec(sql));
  const before = await directoryHash(source);
  const error = await refusal(restore(`catalogo-${version}`, version, undefined, source));
  expect.soft(error).toMatchObject({ code: "catalog" });
  await expect.soft(lstat(destination(`catalogo-${version}`))).rejects.toMatchObject({ code: "ENOENT" });
  expect(await directoryHash(source), name).toBe(before);
}, 45_000);

it.each([false, true])("R1 AC-RESTAURO-2: reabertura com catálogo divergente retém a porta (falha de limpeza=%s)", async (denyCleanup) => {
  const before = await directoryHash(origin(2));
  const name = denyCleanup ? "reaberto-limpeza" : "reaberto";
  const query = PGlite.prototype.query;
  let reads = 0;
  let changed = false;
  // O adaptador inspeciona via exec; a segunda query de configuração pertence
  // à releitura privada do destino já reaberto. O desvio é SQL real nessa sessão.
  const spy = vi.spyOn(PGlite.prototype, "query").mockImplementation(async function (this: PGlite, sql, ...args) {
    if (sql === "SET search_path TO pg_catalog" && ++reads === 2) {
      await this.exec("ALTER TABLE agrelli_persistence.work_leases FORCE ROW LEVEL SECURITY");
      changed = true;
      if (denyCleanup) {
        // O objeto ausente também leva o candidato anterior à limpeza, ainda
        // que ele não enxergue o desvio de catálogo.
        const objectDir = join(destination(name), "objects");
        const acl = (await readdir(objectDir)).find((entry) => entry.endsWith(".json"));
        if (!acl) throw new Error("ACL não preparada antes da releitura");
        await rm(join(objectDir, acl));
        await chmod(root, 0o500);
      }
    }
    return query.call(this, sql, ...args);
  });
  try {
    const error = await refusal(restore(name));
    expect(changed).toBe(true);
    expect.soft(error).toMatchObject(denyCleanup
      ? { code: "catalog", cleanup: "remove", message: "Restauração sintética recusada: catalog; limpeza: remove" }
      : { code: "catalog", message: "Restauração sintética recusada: catalog" });
    if (denyCleanup) {
      expect.soft(error).not.toHaveProperty("path");
      expect.soft(error).not.toHaveProperty("cause");
      await expect(lstat(destination(name))).resolves.toBeDefined();
    } else await expect.soft(lstat(destination(name))).rejects.toMatchObject({ code: "ENOENT" });
    expect(await directoryHash(origin(2))).toBe(before);
  } finally {
    spy.mockRestore();
    await chmod(root, 0o700);
    await rm(destination(name), { recursive: true, force: true });
  }
}, 35_000);

const receiptFaults = ["intenção", "obrigação", "recibo remoto", "geração", "vínculo ausente"] as const;
it.each(receiptFaults)(
  "R1 AC-RESTAURO-1: rejeita incoerência de beginEffect (%s)", async (fault) => {
    const before = await directoryHash(origin(2));
    const table = "agrelli_persistence.work_lease_receipts";
    const name = `recibo-${receiptFaults.indexOf(fault)}`;
    const error = await refusal(restore(name, 2, (input) => {
      const original = input.cut.tables[table]!;
      // Mudar só valores, mantendo a representação canônica do JSONB para
      // que uma divergência de formatação não substitua a guarda relacional.
      let rows = original;
      switch (fault) {
        case "intenção": rows = original.replace('"intentId": "intencao"', '"intentId": "outra"'); break;
        case "obrigação": rows = original.replace('"obligation": "ativa"', '"obligation": "arquivada"'); break;
        case "recibo remoto": rows = original.replace('"receiptId": "recibo-remoto"', `"receiptId": "${receiptId}"`); break;
        case "geração": rows = original.replace('"generation": 2', '"generation": 1').replaceAll('"generation": "2"', '"generation": "1"'); break;
        case "vínculo ausente": rows = "[]"; break;
      }
      expect(rows).not.toBe(original);
      return { ...input, cut: { ...input.cut, tables: { ...input.cut.tables, [table]: rows } } };
    }));
    expect.soft(error).toMatchObject({ code: "data" });
    await expect.soft(lstat(destination(name))).rejects.toMatchObject({ code: "ENOENT" });
    expect(await directoryHash(origin(2))).toBe(before);
  }, 30_000,
);

it("R1 AC-RESTAURO-1: diagnóstico do tenant não devolve metadados de manutenção", async () => {
  const { port, revoked } = await restore("diagnostico", 3);
  try {
    const actor = context("org-b", "ator-b");
    const result = await port.execute("restore.inspect", {}, actor);
    expect(result).toMatchObject({ status: "ok", data: { channels: ["unknown"], messages: [{ org: "org-b", obligation: "ativa" }] } });
    expect(result).toHaveProperty("data");
    if (result.status !== "ok") throw new Error("diagnóstico sintético indisponível");
    expect.soft(Object.keys(result.data as object).sort()).toEqual(["channels", "messages"]);
    expect.soft(result.revision).not.toBe("corte-sintetico-1");
    await expect(port.execute("restore.inspect", {}, context("org-b", "ator-a"))).resolves.toMatchObject({ status: "refused", code: "denied" });
    revoked.add("ator-b");
    await expect(port.execute("restore.inspect", {}, actor)).resolves.toMatchObject({ status: "refused", code: "denied" });
  } finally { await port.close(); }
}, 30_000);

const expectedMessages = [
  { message_id: "9007199254740993", position: "archive", message: { organization: "org-a", obligation: "arquivada" }, archived: oldTime },
  { message_id: "9007199254740994", position: "queue", message: { organization: "org-a", obligation: "ativa" }, archived: null },
  { message_id: "9007199254740995", position: "queue", message: { organization: "org-b", obligation: "ativa" }, archived: null },
].map((row) => ({ ...row, enqueued: oldTime, visible: oldTime, last_read: null, read_ct: 0, headers: null }));
const expectedChannels = [
  { organization_id: "org-a", intermediary: "app-a", account_id: "conta-a", external_conversation_id: "conversa", channel: "instagram" },
  { organization_id: "org-b", intermediary: "app-a", account_id: "conta-a", external_conversation_id: "conversa", channel: "unknown" },
];
const utcFormat = `'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'`;

async function readIndependentMessages(db: PGlite) {
  // Relógios em texto preservam microssegundos; as colunas são escolhidas
  // aqui, sem usar as funções ou o JSON que alimentaram o importador.
  return (await db.query(`SELECT msg_id::text AS message_id, position, message, headers, read_ct,
    to_char(enqueued_at AT TIME ZONE 'UTC', ${utcFormat}) AS enqueued,
    to_char(last_read_at AT TIME ZONE 'UTC', ${utcFormat}) AS last_read,
    to_char(vt AT TIME ZONE 'UTC', ${utcFormat}) AS visible,
    to_char(archive_clock AT TIME ZONE 'UTC', ${utcFormat}) AS archived
    FROM (SELECT msg_id, 'queue' AS position, message, headers, read_ct, enqueued_at, last_read_at, vt,
      NULL::timestamptz AS archive_clock FROM pgmq.q_agrelli_work
      UNION ALL
      SELECT msg_id, 'archive', message, headers, read_ct, enqueued_at, last_read_at, vt, archived_at FROM pgmq.a_agrelli_work) m
    ORDER BY msg_id`)).rows;
}

it.each([2, 3] as const)("R1 AC-RESTAURO-1: oráculo privado v%s confere chaves e relógios com contraprova", async (version) => {
  const before = await directoryHash(origin(version));
  const name = `oraculo-${version}`;
  const { port, calls } = await restore(name, version);
  await port.close();
  await withVolume(join(destination(name), "pgdata"), async (db) => {
    expect((await db.query(`SELECT database_id, marker, schema_version FROM agrelli_persistence.volume_state`)).rows)
      .toEqual([{ database_id: "restauro-sintetico", marker: "preparado", schema_version: version }]);
    expect((await db.query("SELECT last_value::text, is_called FROM pgmq.q_agrelli_work_msg_id_seq")).rows)
      .toEqual([{ last_value: "9007199254740996", is_called: true }]);
    expect(await readIndependentMessages(db)).toEqual(expectedMessages);
    expect((await db.query(`SELECT organization_id, obligation_id, message_id::text, generation::text, holder,
      to_char(expires_at AT TIME ZONE 'UTC', ${utcFormat}) AS expires_at,
      to_char(closed_at AT TIME ZONE 'UTC', ${utcFormat}) AS closed_at
      FROM agrelli_persistence.work_leases ORDER BY organization_id, obligation_id`)).rows).toEqual([
      { organization_id: "org-a", obligation_id: "arquivada", message_id: "9007199254740993", generation: "1", holder: null, expires_at: null, closed_at: oldTime },
      { organization_id: "org-a", obligation_id: "ativa", message_id: "9007199254740994", generation: "3", holder: "ator-a", expires_at: oldTime, closed_at: null },
      { organization_id: "org-b", obligation_id: "ativa", message_id: "9007199254740995", generation: "0", holder: null, expires_at: null, closed_at: null },
    ]);
    expect((await db.query(`SELECT organization_id, obligation_id, actor_id, command_key, operation, arguments,
      generation::text, result, receipt_id::text FROM agrelli_persistence.work_lease_receipts`)).rows).toEqual([{
      organization_id: "org-a", obligation_id: "ativa", actor_id: "ator-a", command_key: "chave", operation: "lease.beginEffect",
      arguments: { obligation: "ativa", generation: "2", intentId: "intencao", receiptId: "recibo-remoto" }, generation: "2",
      result: { kind: "pending", generation: "2", receiptId: "recibo-remoto" }, receipt_id: receiptId,
    }]);
    expect((await db.query(`SELECT organization_id, obligation_id, generation::text, target, intent_id, receipt_id, state, evidence_ref
      FROM agrelli_persistence.work_effects`)).rows).toEqual([{
      organization_id: "org-a", obligation_id: "ativa", generation: "2", target,
      intent_id: "intencao", receipt_id: "recibo-remoto", state: "pending", evidence_ref: null,
    }]);
    if (version === 3) {
      const readChannels = async () => (await db.query(`SELECT organization_id, intermediary, account_id, external_conversation_id, channel
        FROM agrelli_persistence.channel_observations ORDER BY organization_id, intermediary, account_id, external_conversation_id`)).rows;
      expect(await readChannels()).toEqual(expectedChannels);
      // Contraprova: mudar só a conta, mantendo o canal e o ID de conversa.
      await db.exec("UPDATE agrelli_persistence.channel_observations SET account_id = 'conta-vizinha' WHERE organization_id = 'org-b'");
      expect(await readChannels()).toEqual([expectedChannels[0], { ...expectedChannels[1], account_id: "conta-vizinha" }]);
    } else {
      expect((await db.query("SELECT to_regclass('agrelli_persistence.channel_observations') AS relation")).rows)
        .toEqual([{ relation: null }]);
    }
    // Contraprova: alterar apenas um microssegundo e manter as chaves intactas.
    await db.exec("UPDATE pgmq.a_agrelli_work SET archived_at = archived_at + interval '1 microsecond' WHERE msg_id = 9007199254740993");
    expect(await readIndependentMessages(db)).toEqual([{ ...expectedMessages[0], archived: "2000-01-02T03:04:05.123457Z" },
      ...expectedMessages.slice(1)]);
  });
  expect(calls()).toBe(0);
  expect(await directoryHash(origin(version))).toBe(before);
}, 45_000);

describe("R2 AC-RESTAURO-1: conciliação", () => {
  const receipts = "agrelli_persistence.work_lease_receipts";
  const effects = "agrelli_persistence.work_effects";
  const key = "conciliar";
  const observationKey = "somente-observacao";
  const evidenceRef = "evidencia-sintetica/sem-efeito";
  const scenarios = [["confirmed", 2], ["not_performed", 3]] as const;
  type Terminal = typeof scenarios[number][0];
  const settled = new Map<Terminal, { version: 2 | 3; path: string; localId: string; row: string; begin: string }>();

  beforeAll(async () => {
    for (const [kind, version] of scenarios) {
      const path = join(root, `origem-r2-${version}`);
      await seed(version, path);
      await withVolume(path, async (db) => {
        // Uma obrigação homônima elegível no outro tenant evita que o limite
        // anterior de geração explique a recusa de um vínculo cruzado.
        await db.exec("UPDATE agrelli_persistence.work_leases SET generation = 3 WHERE organization_id = 'org-b'");
        const lease = bindWorkLeases(db, {
          authorize: ({ organizationId, actorId }) => organizationId === "org-a" && actorId === "ator-a",
          effectTarget: () => undefined,
          reconcile: async (destination, request) => {
            expect(destination).toEqual(target);
            expect(request).toEqual({ intentId: "intencao", receiptId: "recibo-remoto" });
            const value = kind === "confirmed"
              ? { status: "confirmed" as const, receiptId: "recibo-remoto" }
              : { status: "not_performed" as const, evidenceRef };
            return { status: "ok", value };
          },
        });
        const result = await lease.execute("lease.reconcile", { obligation: "ativa" }, context("org-a", "ator-a", key));
        expect(result).toMatchObject({ status: "ok", revision: "2", receipt: expect.any(String) });
        if (result.status !== "ok" || !result.receipt) throw new Error("o produtor não gravou a conciliação sintética");
        const { rows } = await db.query<{ operation: string; canonical: string }>(`SELECT operation, to_jsonb(r)::text AS canonical FROM ${receipts} r`);
        const begin = rows.find(({ operation }) => operation === "lease.beginEffect");
        const reconcile = rows.find(({ operation }) => operation === "lease.reconcile");
        if (!begin || !reconcile || rows.length !== 2) throw new Error("recibos sintéticos inesperados");
        settled.set(kind, { version, path, localId: result.receipt, row: reconcile.canonical, begin: begin.canonical });
      });
    }
  }, 60_000);

  it.each(scenarios)("%s do produtor reabre com o mesmo recibo e a observação posterior não grava outro", async (kind, version) => {
    const name = `r2-${kind}`;
    const { path, localId } = settled.get(kind)!;
    const before = await directoryHash(path);
    const { port, calls } = await restore(name, version, undefined, path);
    const data = { kind, generation: "2", receiptId: "recibo-remoto", ...(kind === "not_performed" ? { evidenceRef } : {}) };
    try {
      await expect(port.lookupReceipt(key, context("org-a", "ator-a", key))).resolves.toMatchObject({ status: "ok", revision: "2", receipt: localId, data });
      await expect(port.lookupReceipt("chave", context())).resolves.toMatchObject({ status: "ok", receipt: receiptId,
        data: { kind: "pending", generation: "2", receiptId: "recibo-remoto" } });
      await expect(port.lookupReceipt(key, context("org-b", "ator-b", key))).resolves.toMatchObject({ status: "pending" });
      const observe = context("org-a", "ator-a", observationKey);
      await expect(port.execute("lease.reconcile", { obligation: "ativa" }, observe)).resolves.toEqual({
        status: "ok", requestId: observe.requestId, revision: "2", data,
      });
      await expect(port.lookupReceipt(observationKey, observe)).resolves.toMatchObject({ status: "pending" });
      expect(calls()).toBe(0);
    } finally { await port.close(); }
    await withVolume(join(destination(name), "pgdata"), async (db) => {
      const { rows } = await db.query(`SELECT e.state, e.evidence_ref, e.generation::text AS historical,
        l.generation::text AS current, (SELECT count(*)::int FROM ${receipts} WHERE operation = 'lease.reconcile') AS reconciliations
        FROM ${effects} e JOIN agrelli_persistence.work_leases l USING (organization_id, obligation_id)`);
      expect(rows).toEqual([{ state: kind, evidence_ref: kind === "not_performed" ? evidenceRef : null,
        historical: "2", current: "3", reconciliations: 1 }]);
    });
    expect(await directoryHash(path)).toBe(before);
  }, 30_000);

  it("efeito pendente em geração anterior reabre sem recibo de observação inconclusiva", async () => {
    const before = await directoryHash(origin(2));
    const { port, calls } = await restore("r2-pendente");
    const observe = context("org-a", "ator-a", observationKey);
    try {
      await expect(port.execute("lease.reconcile", { obligation: "ativa" }, observe)).resolves.toEqual({
        status: "ok", requestId: observe.requestId, revision: "2", data: { kind: "pending", generation: "2", receiptId: "recibo-remoto" },
      });
      await expect(port.lookupReceipt(observationKey, observe)).resolves.toMatchObject({ status: "pending" });
      expect(calls()).toBe(1);
    } finally { await port.close(); }
    expect(await directoryHash(origin(2))).toBe(before);
  }, 30_000);

  const receiptFaults: [string, Terminal, (row: string, localId: string) => string][] = [
    ["estado do recibo", "confirmed", (row) => row.replace('"kind": "confirmed"', '"kind": "pending"')],
    ["organização do par", "confirmed", (row) => row.replace('"organization_id": "org-a"', '"organization_id": "org-b"')],
    ["obrigação nos argumentos", "confirmed", (row) => row.replace('"obligation": "ativa"', '"obligation": "arquivada"')],
    ["geração histórica", "confirmed", (row) => row.replace('"generation": 2', '"generation": 3').replace('"generation": "2"', '"generation": "3"')],
    ["referência ao recibo local", "confirmed", (row, localId) => row.replace('"receiptId": "recibo-remoto"', `"receiptId": "${localId}"`)],
    ["evidência ausente", "not_performed", (row) => row.replace(`, "evidenceRef": "${evidenceRef}"`, "")],
    ["evidência divergente", "not_performed", (row) => row.replace(evidenceRef, "outra-evidencia")],
    ["evidência excedente", "confirmed", (row) => row.replace('"generation": "2"}', `"generation": "2", "evidenceRef": "${evidenceRef}"}`)],
    ["recibo excedente", "confirmed", (row, localId) => `${row}, ${row.replace(localId, "00000000-0000-4000-8000-000000000019")
      .replace('"command_key": "conciliar"', '"command_key": "conciliar-novamente"')}`],
  ];

  async function refuseCut(name: string, kind: Terminal, change: (input: RestoreInput) => RestoreInput) {
    const { version, path } = settled.get(kind)!;
    const before = await directoryHash(path);
    const error = await refusal(restore(name, version, change, path));
    expect.soft(error).toMatchObject({ code: "data", message: "Restauração sintética recusada: data" });
    await expect.soft(lstat(destination(name))).rejects.toMatchObject({ code: "ENOENT" });
    expect(await directoryHash(path)).toBe(before);
  }

  it.each(receiptFaults)("recusa %s em recibo conclusivo %s", async (fault, kind, mutate) => {
    const { row, localId } = settled.get(kind)!;
    const changed = mutate(row, localId);
    expect(changed).not.toBe(row);
    const index = receiptFaults.findIndex(([name]) => name === fault);
    await refuseCut(`r2-recibo-${index}`, kind, (input) => {
      const original = input.cut.tables[receipts];
      expect(original).toContain(row);
      const tables = { ...input.cut.tables, [receipts]: original!.replace(row, changed) };
      return { ...input, cut: { ...input.cut, tables } };
    });
  }, 30_000);

  it("recusa o recibo conclusivo real com o efeito ainda pendente", async () => {
    await refuseCut("r2-pendente-recibo", "confirmed", (input) => {
      const original = input.cut.tables[effects];
      expect(original).toContain('"state": "confirmed"');
      const tables = { ...input.cut.tables, [effects]: original!.replace('"state": "confirmed"', '"state": "pending"') };
      return { ...input, cut: { ...input.cut, tables } };
    });
  }, 30_000);

  it("recusa efeito terminal sem recibo de conciliação", async () => {
    const { begin } = settled.get("confirmed")!;
    await refuseCut("r2-sem-recibo", "confirmed", (input) => ({ ...input, cut: { ...input.cut,
      tables: { ...input.cut.tables, [receipts]: `[${begin}]` } } }));
  }, 30_000);

  it("recusa recibo de conciliação sem efeito nem vínculo inicial", async () => {
    const { row } = settled.get("confirmed")!;
    await refuseCut("r2-sem-efeito", "confirmed", (input) => ({ ...input, cut: { ...input.cut,
      tables: { ...input.cut.tables, [receipts]: `[${row}]`, [effects]: "[]" } } }));
  }, 30_000);

  it("recusa referência de evidência inválida mesmo idêntica no recibo e no efeito", async () => {
    await refuseCut("r2-evidencia-invalida", "not_performed", (input) => {
      const tables = { ...input.cut.tables };
      for (const table of [receipts, effects] as const) {
        expect(tables[table]).toContain(evidenceRef);
        tables[table] = tables[table]!.replace(evidenceRef, "evidencia com espaco");
      }
      return { ...input, cut: { ...input.cut, tables } };
    });
  }, 30_000);

  it("R3 recusa recibo real de conciliação com chave de comando vazia", async () => {
    const { path, version, row, begin } = settled.get("confirmed")!;
    const name = "r3-reconcile-sem-chave";
    const before = await directoryHash(path);
    const observed = await restore(name, version, (input) => {
      const original = input.cut.tables[receipts];
      const changed = row.replace('"command_key": "conciliar"', '"command_key": ""');
      expect(original).toBe(`[${begin}, ${row}]`);
      expect(changed).not.toBe(row);
      // A chave vazia muda a ordem pelo command_key, sem mudar o outro recibo.
      return { ...input, cut: { ...input.cut, tables: { ...input.cut.tables, [receipts]: `[${changed}, ${begin}]` } } };
    }, path).then(async ({ port }) => {
      try {
        const original = await port.lookupReceipt(key, context("org-a", "ator-a", key));
        const empty = await port.lookupReceipt("", context("org-a", "ator-a", ""))
          .then((result) => result.status, (error: { code: string }) => error.code);
        return { published: true, originalKey: original.status, emptyKey: empty };
      } finally { await port.close(); }
    }, (error: unknown) => error);
    expect.soft(observed).toMatchObject({ code: "data", message: "Restauração sintética recusada: data" });
    await expect.soft(lstat(destination(name))).rejects.toMatchObject({ code: "ENOENT" });
    expect(await directoryHash(path)).toBe(before);
  }, 30_000);
});

describe("R3 AC-RESTAURO-1: chave recuperável pela porta", () => {
  // ZWSP e NEL nas bordas não são removidos por JS trim; o tab interno é válido.
  const org = "\u200borg interna";
  const actor = "ator\tinterno\u200b";
  const key = "\u0085chave com\t espaço\u200b";
  const obligation = "r3-enfileirada";
  const receipts = "agrelli_persistence.work_lease_receipts";
  const scope = () => context(org, actor, key);
  const authorize = (ctx: RequestContext) => ctx.organizationId === org && ctx.actorId === actor;
  const expectation = { ...expected(), objects: [] };
  let source: string;
  let localId: string;

  beforeAll(async () => {
    source = join(root, "origem-r3-enqueue");
    await mkdir(source, { mode: 0o700 });
    await withVolume(source, async (db) => {
      await migratePglite(db, { databaseId: identity.databaseId, marker: identity.marker, mode: "install" }, [await loadLeaseMigration()]);
    });
    const port = await startDataService({ engine: "pglite", dataDir: source }, expectation.volume, leaseOperations,
      (db) => db.workLeases({ authorize, effectTarget: () => undefined, reconcile: async () => ({ status: "capability_unavailable" }) }));
    try {
      const result = await port.execute("lease.enqueue", { obligation }, scope());
      expect(result).toMatchObject({ status: "ok", revision: "0", data: { kind: "enqueued" }, receipt: expect.any(String) });
      if (result.status !== "ok" || !result.receipt) throw new Error("produtor não gravou o recibo sintético");
      localId = result.receipt;
    } finally { await port.close(); }
  }, 30_000);

  async function restoreKey(name: string, change: (cut: RestoreInput["cut"]) => RestoreInput["cut"] = (cut) => cut) {
    const cut = await captureFixtureCut({ root, source, expected: expectation, objects: [] });
    return { port: await restoreFixtureCut({ root, destination: destination(name), expected: expectation,
      cut: change(cut), authorize, onReconcile: () => { throw new Error("conciliação inesperada"); } }) };
  }

  it("recupera UUID e resultado exatos com Unicode nas bordas preservado pelo trim e espaço interno", async () => {
    const before = await directoryHash(source);
    const { port } = await restoreKey("r3-chave-valida");
    try {
      const ctx = scope();
      await expect(port.lookupReceipt(key, ctx)).resolves.toEqual({ status: "ok", requestId: ctx.requestId,
        revision: "0", receipt: localId, data: { kind: "enqueued" } });
    } finally { await port.close(); }
    expect(await directoryHash(source)).toBe(before);
  }, 30_000);

  const faults = [
    ["organização vazia", "organization_id", org, ""],
    ["organização com NBSP na borda", "organization_id", org, `\u00a0${org}`],
    ["ator vazio", "actor_id", actor, ""],
    ["ator com BOM na borda", "actor_id", actor, `${actor}\ufeff`],
    ["chave só com espaços", "command_key", key, " \t "],
    ["chave com tab na borda", "command_key", key, `\t${key}`],
    ["chave com espaço ideográfico na borda", "command_key", key, `${key}\u3000`],
  ] as const;

  it.each(faults)("recusa %s em recibo de lease.enqueue", async (label, field, valid, invalid) => {
    const name = `r3-enqueue-${faults.findIndex(([item]) => item === label)}`;
    const before = await directoryHash(source);
    const error = await refusal(restoreKey(name, (cut) => {
      const tables = { ...cut.tables };
      function replace(table: keyof typeof tables, key: string) {
        const property = `"${key}": ${JSON.stringify(valid)}`;
        expect(tables[table]).toContain(property);
        tables[table] = tables[table]!.replace(property, `"${key}": ${JSON.stringify(invalid)}`);
      }
      replace(receipts, field);
      // Preservar FKs e o vínculo da fila, para isolar a chave de consulta.
      if (field === "organization_id") {
        replace("agrelli_persistence.work_leases", field);
        replace("pgmq.q_agrelli_work", "organization");
      }
      return { ...cut, tables };
    }));
    expect.soft(error).toMatchObject({ code: "data", message: "Restauração sintética recusada: data" });
    await expect.soft(lstat(destination(name))).rejects.toMatchObject({ code: "ENOENT" });
    expect(await directoryHash(source)).toBe(before);
  }, 30_000);
});
