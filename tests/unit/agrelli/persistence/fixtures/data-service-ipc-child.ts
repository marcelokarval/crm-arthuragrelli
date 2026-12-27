import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { z } from "zod";
import type { DataPort, RequestContext } from "../../../../../lib/persistence/contracts/database";
import { databaseExtensions } from "../../../../../lib/persistence/extensions";
import { leaseOperations, loadLeaseMigration } from "../../../../../lib/persistence/leases";
import { migratePglite } from "../../../../../lib/persistence/migrate";
import { acquireVolume } from "../../../../../lib/persistence/owner";
import * as worker from "../../../../../workers/data-service";

const argument = process.argv[2];
if (!argument || !process.send) throw new Error("Processo de ensaio exige diretório e IPC próprios");
const directory: string = argument;
const volume = join(directory, "volume");
const identity = { databaseId: "ipc-fixture", marker: "ipc-ready" };
const expected = { ...identity, schemaVersion: 2, capabilities: ["vector", "pgmq", "pgcrypto", "pg_trgm", "uuid"] };
const readInput = z.strictObject({ label: z.string(), offset: z.number().int().min(0).max(2) });
const operations = { ...leaseOperations, "fixture.page": { kind: "read" as const, input: readInput } };

type Control = { id: number; action: "hold" | "release" | "revokeSession" | "revokeResource" | "breakLookup" |
  "restoreResource" | "revokeOperation" | "restoreOperation" | "snapshot" | "stop"; value: string };

const holds = new Map<string, { until: Promise<void>; release: () => void }>();
const revokedSessions = new Set<string>();
const revokedResources = new Set<string>();
const revokedOperations = new Set<string>();
const executionCounts = new Map<string, number>();
let lookupFails = false;
let service: Pick<DataPort, "close"> | undefined;
let snapshot: (obligation: string) => Promise<unknown>;

function allowed(context: Pick<RequestContext, "purpose" | "organizationId">, resource: string) {
  return context.purpose === "ipc-fixture" && !revokedResources.has(`${context.organizationId}/${resource}`);
}

async function waitAt(label: string, result?: { status: string; code?: string }) {
  const gate = holds.get(label);
  if (!gate) return;
  process.send?.({ event: "held", label, result });
  await gate.until;
}

async function prepareVolume() {
  const empty = await PGlite.create(volume);
  await empty.close();
  const owner = acquireVolume(volume);
  const engine = await PGlite.create(volume, { extensions: databaseExtensions });
  try {
    await migratePglite(engine, { ...identity, mode: "install" }, [await loadLeaseMigration()]);
    await engine.exec(`CREATE SCHEMA fx;
      CREATE TABLE fx.pages (org text, key bigint, score integer, amount numeric(5,2), at timestamptz, note text,
        PRIMARY KEY (org, key));
      INSERT INTO fx.pages VALUES
        ('org-a', 9007199254740994, 1, 20.01, '2026-01-02 00:00:01.654321Z', ''),
        ('org-a', 9007199254740993, 1, 19.90, '2026-01-01 21:00:00.123456-03', null),
        ('org-a', 9007199254740995, 2, 21.00, '2026-01-02 00:00:02Z', 'último'),
        ('org-b', 9007199254740996, 1, 10.00, '2026-01-02 00:00:00Z', 'outra organização');`);
  } finally {
    await engine.close();
    owner.release();
  }
}

async function main() {
  await prepareVolume();
  const config = { engine: "pglite", dataDir: volume };
  const bind: Parameters<typeof worker.listenDataService>[3] = (db, authorizeResource) => {
    const leases = db.workLeases({ authorize: (context, _operation, obligation) => allowed(context, obligation),
      effectTarget: () => undefined, reconcile: async () => { throw new Error("Sem integração neste ensaio"); } });
    snapshot = async (obligation) => {
      const { rows: [state] } = await db.query<{ obligations: number; receipts: number; queued: number }>(`SELECT
        (SELECT count(*)::integer FROM agrelli_persistence.work_leases WHERE obligation_id=$1) AS obligations,
        (SELECT count(*)::integer FROM agrelli_persistence.work_lease_receipts WHERE obligation_id=$1) AS receipts,
        (SELECT count(*)::integer FROM pgmq.q_agrelli_work WHERE message->>'obligation'=$1) AS queued`, [obligation]);
      if (!state) throw new Error("Contagem sintética ausente");
      return { ...state, calls: executionCounts.get(obligation) ?? 0 };
    };
    return {
      async execute(operation, input, context) {
        if (operation !== "fixture.page") {
          const obligation = (input as { obligation: string }).obligation;
          executionCounts.set(obligation, (executionCounts.get(obligation) ?? 0) + 1);
          await waitAt(`before:${obligation}`);
          const result = await leases.execute(operation, input, context);
          await waitAt(`after:${obligation}`, { status: result.status,
            code: result.status === "refused" ? result.code : undefined });
          return result;
        }
        const { label, offset } = readInput.parse(input);
        await waitAt(label);
        if (!authorizeResource(context, operation, label)) return { status: "refused", requestId: context.requestId, code: "denied" };
        const { rows } = await db.query(`SELECT key::text AS id, amount::text AS amount,
          to_char(at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS at, note
          FROM fx.pages WHERE org=$1 ORDER BY score, key LIMIT 1 OFFSET $2`, [context.organizationId, offset]);
        return { status: "ok", requestId: context.requestId, revision: "fixture-read",
          data: { label, attempt: context.requestId, rows } };
      },
      async lookupReceipt(key, context) {
        if (lookupFails) throw new Error("Consulta de recibo indisponível na fixture");
        const result = await leases.lookupReceipt(key, context);
        await waitAt(`receipt:${key}`);
        return result;
      },
    };
  };

  const transport = {
    socketPath: join(directory, "service.sock"),
    limits: { frameBytes: 4096, inFlight: 2, connections: 8, requestMs: 5_000 },
    resolveSession(credential: string) {
      const org = ["fixture-a", "fixture-a-wait", "fixture-a-commit"].includes(credential) ? "org-a"
        : credential === "fixture-b" ? "org-b" : undefined;
      if (!org || revokedSessions.has(credential)) return undefined;
      return { sessionId: credential, organizationId: org, actorId: "synthetic-worker", purpose: "ipc-fixture" };
    },
    authorizeResource: (session: Pick<RequestContext, "purpose" | "organizationId">, operation: string, resource: string) =>
      allowed(session, resource) && !revokedOperations.has(`${session.organizationId}/${operation}`),
  };
  service = await worker.listenDataService(config, expected, operations, bind, transport);
  process.on("message", (message: Control) => {
    void handle(message).catch(() => process.send?.({ id: message.id, error: "controle de ensaio falhou" }));
  });
  process.on("disconnect", () => { void stop(); });
  process.send?.({ event: "ready", pid: process.pid });
}

async function stop() {
  for (const gate of holds.values()) gate.release();
  await service?.close();
  if (process.connected) process.disconnect();
}

async function handle({ id, action, value }: Control) {
  let result: unknown;
  switch (action) {
    case "hold": {
      const { promise, resolve } = Promise.withResolvers<void>();
      holds.set(value, { until: promise, release: resolve });
      break;
    }
    case "release":
      holds.get(value)?.release();
      holds.delete(value);
      break;
    case "revokeSession": revokedSessions.add(value); break;
    case "revokeResource": revokedResources.add(value); break;
    case "restoreResource": revokedResources.delete(value); break;
    case "revokeOperation": revokedOperations.add(value); break;
    case "restoreOperation": revokedOperations.delete(value); break;
    case "breakLookup": lookupFails = value === "true"; break;
    case "snapshot": result = await snapshot(value); break;
    case "stop": await stop(); return;
  }
  process.send?.({ id, result });
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
  if (process.connected) process.disconnect();
});
