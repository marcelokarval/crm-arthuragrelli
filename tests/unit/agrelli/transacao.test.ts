// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { z } from "zod";
import type { DataPort, DataResult, RequestContext } from "@/lib/persistence/contracts/database";
import type { Mutation } from "@/lib/persistence/transaction";
import { startDataService } from "@/workers/data-service";

const expected = { databaseId: "transacao-fixture", schemaVersion: 1, marker: "prepared", capabilities: ["uuid"] };
const inputSchema = z.strictObject({ id: z.string(), mode: z.enum(["ok", "stop", "deferred"]) });
type Input = z.infer<typeof inputSchema>;
const operations = {
  record: { kind: "mutation" as const, input: inputSchema },
  read: { kind: "read" as const, input: z.strictObject({ id: z.string() }) },
};

const context = (id: string, tenant: "a" | "b" = "a"): RequestContext => ({
  version: 1, requestId: `${tenant}-${id}`, organizationId: `org-${tenant}`, actorId: `actor-${tenant}`,
  purpose: "fixture", deadlineMs: Date.now() + 60_000, idempotencyKey: id,
});
const setting = (name: "actor_id" | "organization_id" | "operation") =>
  `nullif(pg_catalog.current_setting('agrelli.${name}', true), '')`;
const noContext = { actor: null, tenant: null, operation: null };
const empty = { ...noContext, fact: null, position: null, receipt: null };

const statement: Mutation<Input, { id: string; actor: string; tenant: string; operation: string }> = {
  name: "record",
  authorize: {
    sql: `SELECT EXISTS (SELECT FROM fx.allowed WHERE actor = ${setting("actor_id")}
      AND tenant = ${setting("organization_id")} AND operation = ${setting("operation")}) AS allowed`,
    parameters: () => [],
  },
  fact: {
    sql: `INSERT INTO fx.facts(tenant, id, actor, operation)
      VALUES (${setting("organization_id")}, $1, ${setting("actor_id")}, ${setting("operation")})
      RETURNING pg_catalog.jsonb_build_object('id', id, 'actor', actor, 'tenant', tenant, 'operation', operation) AS data`,
    parameters: (input) => [input.id],
  },
  event: {
    sql: `INSERT INTO fx.obligations(tenant, id, requirement) VALUES (${setting("organization_id")}, $1, $2)
      RETURNING position::text AS position`,
    parameters: ({ input }) => {
      if (input.mode === "stop") throw new Error("fixture interrompida depois do fato");
      return [input.id, input.mode === "deferred" ? "absent" : "ready"];
    },
  },
  receipt: {
    sql: `INSERT INTO fx.receipts(tenant, id, position, receipt)
      VALUES (${setting("organization_id")}, $1, $2, $3) RETURNING receipt`,
    parameters: ({ input, position }, ctx) => [input.id, position, ctx.idempotencyKey],
  },
};

let scratch: string;
let directory: string;
let port: DataPort;
let controller: AbortController | undefined;
let beforeEvent: (() => void) | undefined;

function start() {
  return startDataService({ engine: "pglite", dataDir: directory }, expected, operations, (db) => ({
    async execute(operation, input, ctx) {
      if (operation === "record") {
        const mutation: typeof statement = {
          ...statement,
          event: { ...statement.event, parameters: (args, scope) => {
            beforeEvent?.();
            return statement.event.parameters(args, scope);
          } },
        };
        return db.runMutation(mutation, inputSchema.parse(input), ctx, controller?.signal);
      }
      const { id } = input as { id: string };
      const { rows: [data] } = await db.query(`SELECT ${setting("actor_id")} AS actor,
        ${setting("organization_id")} AS tenant, ${setting("operation")} AS operation,
        (SELECT actor FROM fx.facts WHERE tenant = $1 AND id = $2) AS fact,
        (SELECT position::text FROM fx.obligations WHERE tenant = $1 AND id = $2) AS position,
        (SELECT receipt FROM fx.receipts WHERE tenant = $1 AND id = $2) AS receipt,
        (SELECT (CASE WHEN is_called THEN last_value ELSE 0 END)::text FROM fx.receipt_attempt) AS receipt_attempts,
        (SELECT (CASE WHEN is_called THEN last_value ELSE 0 END)::text FROM fx.commit_attempt) AS commit_attempts`,
        [ctx.organizationId, id]);
      return { status: "ok", requestId: ctx.requestId, data, revision: "fixture" };
    },
    async lookupReceipt(key, ctx) {
      const { rows: [receipt] } = await db.query<{ receipt: string; position: string }>(`SELECT r.receipt, r.position::text
        FROM fx.receipts r JOIN fx.facts f USING (tenant, id)
        WHERE r.tenant = $1 AND r.receipt = $2 AND f.actor = $3`, [ctx.organizationId, key, ctx.actorId]);
      return receipt ? { status: "ok", requestId: ctx.requestId, data: null, revision: receipt.position, receipt: receipt.receipt }
        : { status: "pending", requestId: ctx.requestId };
    },
  }));
}

function write(id: string, mode: Input["mode"] = "ok", ctx = context(id)) {
  return port.execute("record", { id, mode }, ctx);
}

async function read(id: string, tenant: "a" | "b" = "a") {
  const result = await port.execute("read", { id }, context(id, tenant));
  if (result.status !== "ok") throw new Error(`A consulta sintética não retornou estado: ${result.status}`);
  return result.data;
}

beforeAll(async () => {
  scratch = await mkdtemp(join(tmpdir(), "agrelli-transaction-"));
  directory = join(scratch, "volume");
  const db = await PGlite.create(directory);
  try {
    await db.exec(`CREATE SCHEMA agrelli_persistence;
      CREATE TABLE agrelli_persistence.volume_state (singleton boolean PRIMARY KEY, database_id text NOT NULL,
        schema_version integer NOT NULL, marker text NOT NULL);
      INSERT INTO agrelli_persistence.volume_state VALUES (true, 'transacao-fixture', 1, 'prepared');
      CREATE SCHEMA fx;
      CREATE TABLE fx.allowed (tenant text, actor text, operation text, PRIMARY KEY (tenant, actor, operation));
      INSERT INTO fx.allowed VALUES ('org-a','actor-a','record'), ('org-b','actor-b','record');
      CREATE TABLE fx.facts (tenant text, id text, actor text NOT NULL, operation text NOT NULL, PRIMARY KEY (tenant, id));
      CREATE SEQUENCE fx.commit_attempt;
      CREATE FUNCTION fx.observe_commit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
        PERFORM pg_catalog.nextval('fx.commit_attempt'); RETURN NEW;
      END; $$;
      CREATE CONSTRAINT TRIGGER observe_commit AFTER INSERT ON fx.facts DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION fx.observe_commit();
      CREATE TABLE fx.requirements (id text PRIMARY KEY);
      INSERT INTO fx.requirements VALUES ('ready');
      CREATE TABLE fx.obligations (tenant text, id text, position bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
        requirement text NOT NULL REFERENCES fx.requirements(id) DEFERRABLE INITIALLY DEFERRED,
        PRIMARY KEY (tenant, id), FOREIGN KEY (tenant, id) REFERENCES fx.facts);
      CREATE SEQUENCE fx.receipt_attempt;
      CREATE TABLE fx.receipts (tenant text, id text, position bigint NOT NULL REFERENCES fx.obligations(position),
        receipt text NOT NULL CHECK (receipt <> 'rejected'), attempt bigint NOT NULL DEFAULT nextval('fx.receipt_attempt'),
        PRIMARY KEY (tenant, receipt), FOREIGN KEY (tenant, id) REFERENCES fx.facts);`);
  } finally {
    await db.close();
  }
  port = await start();
}, 60_000);

afterAll(async () => {
  await port?.close();
  if (scratch) await rm(scratch, { recursive: true, force: true });
});

it("AC-TRANSACAO-1: reverte o fato se a gravação da obrigação não for alcançada", async () => {
  const result = await write("sem-evento", "stop");
  expect(result.status).not.toBe("ok");
  expect(await read("sem-evento", "b")).toMatchObject(empty);
  expect(await read("sem-evento")).toMatchObject(empty);
});

it("AC-TRANSACAO-1: escrita de recibo recusada reverte fato e obrigação", async () => {
  const result = await write("sem-recibo", "ok", { ...context("sem-recibo"), idempotencyKey: "rejected" });
  expect(result.status).not.toBe("ok");
  expect(await read("sem-recibo")).toMatchObject(empty);
});

it("AC-TRANSACAO-2: confirma a posição da obrigação com fato e recibo no mesmo volume reaberto", async () => {
  const result = await write("confirmado");
  expect(result).toMatchObject({ status: "ok", requestId: "a-confirmado", receipt: "confirmado",
    data: { id: "confirmado", actor: "actor-a", tenant: "org-a", operation: "record" } });
  if (result.status !== "ok") throw new Error("fixture sem confirmação");
  expect(result.revision).toMatch(/^[1-9][0-9]*$/);
  expect(await read("confirmado")).toMatchObject({ ...noContext, fact: "actor-a", position: result.revision, receipt: "confirmado" });
  await port.close();
  port = await start();
  expect(await read("confirmado")).toMatchObject({ ...noContext, fact: "actor-a", position: result.revision, receipt: "confirmado" });
  await expect(port.lookupReceipt("confirmado", context("confirmado"))).resolves.toMatchObject({
    status: "ok", receipt: "confirmado", revision: result.revision,
  });
  await expect(port.lookupReceipt("confirmado", context("confirmado", "b"))).resolves.toMatchObject({ status: "pending" });
});

it("AC-TRANSACAO-3: cancelamento depois do fato limpa o contexto e deixa outro ator progredir", async () => {
  controller = new AbortController();
  beforeEvent = () => controller?.abort();
  try {
    await expect(write("cancelado")).resolves.toMatchObject({ status: "refused", code: "unavailable" });
  } finally {
    beforeEvent = undefined;
    controller = undefined;
  }
  expect(await read("cancelado")).toMatchObject(empty);
  await expect(write("cancelado", "ok", context("cancelado", "b"))).resolves.toMatchObject({ status: "ok",
    data: { actor: "actor-b", tenant: "org-b", operation: "record" } });
  expect(await read("cancelado")).toMatchObject(empty);
  expect(await read("cancelado", "b")).toMatchObject({ ...noContext, fact: "actor-b", receipt: "cancelado" });
});

it("AC-TRANSACAO-3: a mesma sessão serializa a consulta e a outra organização durante a escrita", async () => {
  let concurrentWrite: Promise<DataResult> | undefined;
  let concurrentRead: Promise<unknown> | undefined;
  beforeEvent = () => {
    beforeEvent = undefined;
    concurrentRead = read("concorrente");
    concurrentWrite = write("concorrente", "ok", context("concorrente", "b"));
  };
  try {
    const first = await write("concorrente");
    const [observed, second] = await Promise.all([concurrentRead, concurrentWrite]);
    expect(first).toMatchObject({ status: "ok", data: { tenant: "org-a", actor: "actor-a" } });
    expect(second).toMatchObject({ status: "ok", data: { tenant: "org-b", actor: "actor-b" } });
    if (first.status !== "ok") throw new Error("fixture sem confirmação");
    expect(observed).toMatchObject({ ...noContext, fact: "actor-a", position: first.revision, receipt: "concorrente" });
  } finally {
    beforeEvent = undefined;
  }
});

it("AC-TRANSACAO-3: cruzar ator/organização ou forjar escopo no corpo não autoriza escrita", async () => {
  const ctx = { ...context("sem-acesso", "b"), actorId: "actor-a" };
  await expect(write("sem-acesso", "ok", ctx)).resolves.toMatchObject({ status: "refused", code: "denied" });
  await expect(port.execute("record", { id: "sem-acesso", mode: "ok", organizationId: "org-a" },
    context("sem-acesso", "b"))).rejects.toMatchObject({ code: "invalid_request" });
  expect(await read("sem-acesso", "b")).toMatchObject(empty);
});

it("AC-TRANSACAO-4: COMMIT diferido falha após escrita do recibo e nada reaparece", async () => {
  const before = (await read("fk-diferida")) as { receipt_attempts: string; commit_attempts: string };
  await expect(write("fk-diferida", "deferred")).resolves.toEqual({ status: "uncertain", requestId: "a-fk-diferida" });
  // O trigger diferido do primeiro INSERT roda no COMMIT antes da FK do
  // segundo. As duas sequências são oráculos da tentativa, sem efeito de negócio.
  expect(await read("fk-diferida")).toMatchObject({ ...empty,
    receipt_attempts: String(BigInt(before.receipt_attempts) + 1n), commit_attempts: String(BigInt(before.commit_attempts) + 1n) });
  await port.close();
  port = await start();
  expect(await read("fk-diferida")).toMatchObject(empty);
  await expect(port.lookupReceipt("fk-diferida", context("fk-diferida"))).resolves.toMatchObject({ status: "pending" });
  await expect(write("fk-diferida", "ok", context("fk-diferida", "b"))).resolves.toMatchObject({ status: "ok",
    data: { actor: "actor-b", tenant: "org-b" } });
});
