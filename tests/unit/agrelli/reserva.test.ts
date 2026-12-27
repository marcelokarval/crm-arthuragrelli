// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createIntegrationInterface, type CapabilityTarget, type ReconciliationRequest,
  type ReconciliationResult } from "@/lib/integrations/core/contracts";
import type { DataPort, RequestContext } from "@/lib/persistence/contracts/database";
import { databaseExtensions } from "@/lib/persistence/extensions";
import { leaseOperations, loadLeaseMigration } from "@/lib/persistence/leases";
import { migratePglite } from "@/lib/persistence/migrate";
import { acquireVolume } from "@/lib/persistence/owner";
import { startDataService } from "@/workers/data-service";

const target: CapabilityTarget = {
  organizationId: "org-a", connectionId: "fixture", provider: "sintetico", providerVersion: "1",
  accountId: "conta-a", resource: "entrega", channel: "local", direction: "outbound", version: "1",
};
const targetWithExtraMetadata = { ...target, extra: "fora-do-contrato" };
const send = vi.fn(async () => ({ status: "accepted" as const, receiptId: "original" }));
const remote = vi.fn<(input: ReconciliationRequest) => Promise<ReconciliationResult>>();
const integration = createIntegrationInterface({
  execute: [{ target, handle: send }],
  reconcile: [{ target, handle: remote }],
});
const identity = { databaseId: "reserva-fixture", marker: "marcador-reserva" };
const capabilities = ["vector", "pgmq", "pgcrypto", "pg_trgm", "uuid"];
let parent: string;
let directory: string;
let port: DataPort;
let request = 0;
let revokedActor: string | undefined;
let controller: AbortController | undefined;
let inspect: (obligation: string) => Promise<unknown>;
let fixtureSql: (sql: string, params?: unknown[]) => Promise<unknown>;

function context(organizationId = "org-a", actorId = "mesmo-worker", key?: string): RequestContext {
  const requestId = `tentativa-${++request}`;
  return { version: 1, requestId, organizationId, actorId, purpose: "trabalho", deadlineMs: Date.now() + 30_000,
    idempotencyKey: key ?? requestId };
}

function call(op: string, input: Record<string, unknown>, ctx = context()) {
  return port.execute(`lease.${op}`, input, ctx);
}

async function state(obligation: string) { return inspect(obligation); }

async function prepare(path: string, version: "install" | "update", enable: boolean) {
  if (version === "install") {
    const empty = await PGlite.create(path);
    await empty.close();
  }
  const owner = acquireVolume(path);
  const engine = await PGlite.create(path, { extensions: databaseExtensions });
  try {
    const successors = enable ? [await loadLeaseMigration()] : [];
    await migratePglite(engine, { ...identity, mode: version }, successors);
  } finally {
    await engine.close();
    owner.release();
  }
}

async function open(path: string, schemaVersion: number) {
  return startDataService({ engine: "pglite", dataDir: path }, { ...identity, schemaVersion, capabilities }, leaseOperations, (db) => {
    fixtureSql = (sql, params) => db.query(sql, params);
    inspect = async (obligation) => {
      const lease = (await db.query(`SELECT l.generation::text, l.holder, (l.closed_at IS NOT NULL) AS closed,
        l.expires_at::text, l.message_id::text, q.vt = l.expires_at AS visibility_matches
        FROM agrelli_persistence.work_leases l LEFT JOIN pgmq.q_agrelli_work q ON q.msg_id = l.message_id
        WHERE l.organization_id='org-a' AND l.obligation_id=$1`, [obligation])).rows[0];
      const { rows } = await db.query(`SELECT 'queue' AS entry, vt::text, message FROM pgmq.q_agrelli_work WHERE message->>'obligation'=$1
        UNION ALL SELECT 'archive', vt::text, message FROM pgmq.a_agrelli_work WHERE message->>'obligation'=$1`, [obligation]);
      return { lease, queue: rows };
    };
    return db.workLeases({
      authorize: (ctx) => ctx.actorId !== revokedActor && ctx.purpose === "trabalho",
      effectTarget: (ctx) => ctx.organizationId === target.organizationId ? targetWithExtraMetadata : undefined,
      reconcile: integration.reconcile,
      signal: () => controller?.signal,
    });
  });
}

beforeAll(async () => {
  parent = await mkdtemp(join(tmpdir(), "agrelli-reserva-"));
  directory = join(parent, "volume");
  await prepare(directory, "install", true);
  port = await open(directory, 2);
}, 60_000);

afterAll(async () => {
  try { await port?.close(); }
  finally { if (parent) await rm(parent, { recursive: true, force: true }); }
});

async function acquired(obligation: string, ctx = context()) {
  const result = await call("acquire", { obligation, durationMs: 90_000 }, ctx);
  expect(result).toMatchObject({ status: "ok", data: { kind: "acquired" } });
  if (result.status !== "ok") throw new Error("fixture sem reserva");
  return (result.data as { generation: string }).generation;
}

async function expire(obligation: string) {
  await fixtureSql(`UPDATE agrelli_persistence.work_leases SET expires_at=clock_timestamp()-interval '1 second'
    WHERE organization_id='org-a' AND obligation_id=$1`, [obligation]);
  await fixtureSql(`UPDATE pgmq.q_agrelli_work SET vt=clock_timestamp()-interval '1 second'
    WHERE message->>'obligation'=$1`, [obligation]);
}

it("AC-RESERVA-1: disputa pela mesma obrigação devolve uma geração durável e só o vencedor alcança o provedor", async () => {
  const obligation = "disputa";
  await call("enqueue", { obligation });
  let admit!: () => void;
  const barrier = new Promise<void>((resolve) => { admit = resolve; });
  const acquire = async (actor: string) => {
    const ctx = context("org-a", actor, `adquirir-${actor}`);
    await barrier;
    const result = await call("acquire", { obligation, durationMs: 90_000 }, ctx);
    return { actor, ctx, result };
  };
  const attempts = [acquire("worker-a"), acquire("worker-b")];
  admit();
  const claims = await Promise.all(attempts);
  const holders = claims.filter(({ result }) => result.status === "ok" && (result.data as { kind: string }).kind === "acquired");
  expect(holders).toHaveLength(1);
  const [winner] = holders;
  const loser = claims.find((attempt) => attempt !== winner);
  if (!winner || !loser || winner.result.status !== "ok") throw new Error("a disputa não identificou os dois lados");
  expect(winner.result).toMatchObject({ revision: "1", receipt: expect.any(String),
    data: { generation: "1", expiresAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/) } });
  expect(loser.result).toMatchObject({ status: "ok", data: { kind: "empty" } });
  expect(loser.result).not.toHaveProperty("receipt");
  expect(await state(obligation)).toMatchObject({ lease: { generation: "1", holder: winner.actor, closed: false, visibility_matches: true },
    queue: [{ entry: "queue", message: { obligation, organization: "org-a" } }] });

  const effects = () => fixtureSql(`SELECT generation::text, intent_id, receipt_id, target, state
    FROM agrelli_persistence.work_effects WHERE organization_id = $1 AND obligation_id = $2`, [target.organizationId, obligation]);
  const loserEffectKey = `vincular-${loser.actor}`;
  const loserEffectContext = context("org-a", loser.actor, loserEffectKey);
  const generation = winner.result.revision;
  // Testar com a geração vigente antes de existir efeito: a recusa deve vir da titularidade, não da unicidade do vínculo.
  const refused = await call("beginEffect", { obligation, generation, intentId: `intencao-${loser.actor}`,
    receiptId: `recibo-${loser.actor}` }, loserEffectContext);
  expect(refused).toMatchObject({ status: "refused", code: "conflict" });
  expect(refused).not.toHaveProperty("receipt");
  expect(await effects()).toMatchObject({ rows: [] });
  expect(await port.lookupReceipt(`adquirir-${loser.actor}`, loser.ctx)).toMatchObject({ status: "pending" });
  expect(await port.lookupReceipt(loserEffectKey, loserEffectContext)).toMatchObject({ status: "pending" });

  const intentId = `intencao-${winner.actor}`;
  const receiptId = "recibo-disputa-sintetico";
  const winnerEffectKey = `vincular-${winner.actor}`;
  const winnerEffectContext = context("org-a", winner.actor, winnerEffectKey);
  const expectedEffect = { generation, intent_id: intentId, receipt_id: receiptId, target, state: "pending" };
  const providerSend = vi.fn(async () => {
    expect(await effects()).toMatchObject({ rows: [expectedEffect] });
    return { status: "accepted" as const, receiptId };
  });
  const otherSend = vi.fn(async () => ({ status: "accepted" as const, receiptId: "outro-provedor" }));
  const delivery = createIntegrationInterface<never, never, string, string>({
    prepare: [{ target, handle: async ({ intent }) => ({ content: intent, digest: "digest-sintetico" }) }],
    execute: [{ target: { ...target, accountId: "outra-conta" }, handle: otherSend }, { target, handle: providerSend }],
  });
  const prepared = await delivery.prepare(target, { intentId, revision: generation, audience: "fixture", intent: obligation });
  if (prepared.status !== "ok") throw new Error("a integração sintética não preparou o descritor");

  const bound = await call("beginEffect", { obligation, generation, intentId, receiptId }, winnerEffectContext);
  expect(bound).toMatchObject({ status: "ok", receipt: expect.any(String), data: { kind: "pending", generation, receiptId } });
  const committed = await port.lookupReceipt(winnerEffectKey, context("org-a", winner.actor, winnerEffectKey));
  expect(committed).toEqual({ ...bound, requestId: committed.requestId });
  const execution = { descriptor: prepared.value, grant: `concessao-${winner.actor}`, idempotencyKey: receiptId,
    reservation: generation };
  expect(await delivery.execute(target, execution)).toEqual({ status: "ok", value: { status: "accepted", receiptId } });
  expect(providerSend).toHaveBeenCalledTimes(1);
  expect(providerSend).toHaveBeenCalledWith(execution);
  expect(otherSend).not.toHaveBeenCalled();
  expect(await effects()).toMatchObject({ rows: [expectedEffect] });
  expect(await fixtureSql(`SELECT actor_id, operation FROM agrelli_persistence.work_lease_receipts
    WHERE organization_id = $1 AND obligation_id = $2 AND operation IN ('lease.acquire', 'lease.beginEffect') ORDER BY operation`,
  [target.organizationId, obligation])).toMatchObject({ rows: [
    { actor_id: winner.actor, operation: "lease.acquire" }, { actor_id: winner.actor, operation: "lease.beginEffect" },
  ] });
});

it("AC-RESERVA-2: renovação vencida e baixa tardia do mesmo titular não alteram fila nem outra geração", async () => {
  const obligation = "geracao";
  await call("enqueue", { obligation });
  const first = await acquired(obligation);
  const old = { obligation, generation: first };
  expect(await call("renew", { ...old, durationMs: 100_000 })).toMatchObject({ status: "ok", revision: first });
  expect(await state(obligation)).toMatchObject({ lease: { generation: first, visibility_matches: true } });
  await expire(obligation);
  const expired = await state(obligation);
  expect(await call("renew", { ...old, durationMs: 100_000 })).toMatchObject({ status: "refused", code: "conflict" });
  expect(await call("complete", old)).toMatchObject({ status: "refused", code: "conflict" });
  expect(await state(obligation)).toEqual(expired);
  const second = await acquired(obligation);
  expect([first, second]).toEqual(["1", "2"]);
  const active = await state(obligation);
  expect(await call("complete", old)).toMatchObject({ status: "refused", code: "conflict" });
  expect(await state(obligation)).toEqual(active);
  expect(await call("complete", { obligation, generation: second })).toMatchObject({ status: "ok", revision: "2" });
  const done = await state(obligation);
  expect(done).toMatchObject({ lease: { generation: "2", closed: true }, queue: [{ entry: "archive" }] });
  expect(await call("complete", old)).toMatchObject({ status: "refused", code: "conflict" });
  expect(await state(obligation)).toEqual(done);
});

it("AC-RESERVA-2: efeito incerto concilia a tentativa original sem enviar ou baixar a nova geração", async () => {
  const obligation = "conciliar";
  await call("enqueue", { obligation });
  const first = await acquired(obligation);
  const intent = { obligation, generation: first, intentId: "intencao-original", receiptId: "recibo-original" };
  await expect(call("beginEffect", { ...intent, target })).rejects.toMatchObject({ code: "invalid_request" });
  expect(await call("beginEffect", intent)).toMatchObject({ status: "ok", data: { kind: "pending" } });
  const bound = await fixtureSql(`SELECT target FROM agrelli_persistence.work_effects
    WHERE organization_id='org-a' AND obligation_id=$1`, [obligation]) as { rows: unknown[] };
  expect(bound.rows).toEqual([{ target }]);
  await expire(obligation);
  const second = await acquired(obligation);
  const active = await state(obligation);
  const later = { ...intent, generation: second, intentId: "outra", receiptId: "outro" };
  expect(await call("beginEffect", later)).toMatchObject({ status: "refused", code: "conflict" });
  expect(await call("complete", { obligation, generation: second })).toMatchObject({ status: "refused", code: "conflict" });

  remote.mockImplementationOnce(async () => {
    // Esta consulta da mesma sessão ficaria bloqueada com rede dentro da transação.
    expect(await state(obligation)).toEqual(active);
    return { status: "inconclusive", nextStep: "aguardar recibo" };
  });
  expect(await call("reconcile", { obligation })).toMatchObject({ status: "ok", data: { kind: "pending" } });
  expect(await state(obligation)).toEqual(active);
  remote.mockResolvedValueOnce({ status: "confirmed", receiptId: "recibo-de-outra-intencao" });
  expect(await call("reconcile", { obligation })).toMatchObject({ status: "ok", data: { kind: "pending" } });
  remote.mockImplementationOnce(async () => {
    revokedActor = "mesmo-worker";
    return { status: "confirmed", receiptId: intent.receiptId };
  });
  try {
    expect(await call("reconcile", { obligation })).toMatchObject({ status: "refused", code: "denied" });
    expect(await fixtureSql(`SELECT state FROM agrelli_persistence.work_effects
      WHERE organization_id='org-a' AND obligation_id=$1`, [obligation])).toMatchObject({ rows: [{ state: "pending" }] });
  } finally { revokedActor = undefined; }
  remote.mockResolvedValueOnce({ status: "confirmed", receiptId: intent.receiptId });
  expect(await call("reconcile", { obligation })).toMatchObject({ status: "ok",
    data: { kind: "confirmed", generation: first, receiptId: intent.receiptId } });
  expect(remote.mock.calls).toEqual(Array.from({ length: 4 }, () => [{ intentId: intent.intentId, receiptId: intent.receiptId }]));
  expect(send).not.toHaveBeenCalled();
  expect(await state(obligation)).toEqual(active);
  await port.close();
  port = await open(directory, 2);
  expect(await call("reconcile", { obligation })).toMatchObject({ status: "ok", data: { kind: "confirmed", generation: first } });
  expect(remote).toHaveBeenCalledTimes(4);
});

it("AC-RESERVA-1: falha real no PGMQ reverte aquisição e recibo após reabrir", async () => {
  const obligation = "rollback";
  await call("enqueue", { obligation });
  await fixtureSql("CREATE SEQUENCE public.rollback_pgmq_witness");
  await fixtureSql(`CREATE FUNCTION public.recusar_mudanca_pgmq() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF OLD.message->>'obligation'='rollback' THEN
      IF EXISTS (SELECT FROM agrelli_persistence.work_leases WHERE organization_id='org-a' AND obligation_id='rollback'
        AND generation=1 AND holder='mesmo-worker') THEN PERFORM nextval('public.rollback_pgmq_witness'); END IF;
      RAISE EXCEPTION 'falha sintética';
    END IF; RETURN NEW; END; $$`);
  await fixtureSql(`CREATE TRIGGER recusar_mudanca_pgmq BEFORE UPDATE ON pgmq.q_agrelli_work
    FOR EACH ROW EXECUTE FUNCTION public.recusar_mudanca_pgmq()`);
  const queued = await state(obligation);
  expect(queued).toMatchObject({ lease: { generation: "0", holder: null }, queue: [{ entry: "queue" }] });
  const ctx = context("org-a", "mesmo-worker", "comando-rollback");
  expect(await call("acquire", { obligation, durationMs: 90_000 }, ctx)).toMatchObject({ status: "uncertain" });
  await port.close();
  port = await open(directory, 2);
  expect(await state(obligation)).toEqual(queued);
  expect(await fixtureSql("SELECT is_called FROM public.rollback_pgmq_witness")).toMatchObject({ rows: [{ is_called: true }] });
  expect(await port.lookupReceipt("comando-rollback", ctx)).toMatchObject({ status: "pending" });
  await fixtureSql("DROP TRIGGER recusar_mudanca_pgmq ON pgmq.q_agrelli_work");
  expect(await acquired(obligation)).toBe("1");
});

it("AC-RESERVA-1: obrigação homônima de outro tenant é independente e recibo não cruza escopo", async () => {
  const obligation = "homonimo";
  await call("enqueue", { obligation });
  expect(await call("acquire", { obligation, durationMs: 90_000 }, context("org-b")))
    .toMatchObject({ status: "ok", data: { kind: "empty" } });
  const owner = context("org-a", "actor-a", "a-claim");
  const first = await acquired(obligation, owner);
  expect(await port.lookupReceipt("a-claim", owner)).toMatchObject({ status: "ok", revision: first });
  expect(await port.lookupReceipt("a-claim", context("org-b", "actor-a", "a-claim"))).toMatchObject({ status: "pending" });
  expect(await call("complete", { obligation, generation: first }, context("org-a", "outro-titular")))
    .toMatchObject({ status: "refused", code: "conflict" });
  revokedActor = "actor-a";
  try {
    expect(await port.lookupReceipt("a-claim", owner)).toMatchObject({ status: "pending" });
    expect(await call("complete", { obligation, generation: first }, owner)).toMatchObject({ status: "refused", code: "denied" });
  } finally { revokedActor = undefined; }
  await call("enqueue", { obligation }, context("org-b"));
  expect(await acquired(obligation, context("org-b"))).toBe("1");
  expect(await state(obligation)).toMatchObject({ lease: { generation: "1", holder: "actor-a", closed: false } });
});

it("AC-RESERVA-1: cancelamento e repetição não publicam uma segunda aquisição", async () => {
  const obligation = "repeticao";
  await call("enqueue", { obligation });
  const cmd = context("org-a", "worker-c", "claim-repetivel");
  const queued = await state(obligation);
  controller = new AbortController();
  controller.abort();
  try {
    expect(await call("acquire", { obligation, durationMs: 90_000 }, cmd)).toMatchObject({ status: "refused", code: "unavailable" });
  } finally { controller = undefined; }
  expect(await state(obligation)).toEqual(queued);
  expect(await port.lookupReceipt("claim-repetivel", cmd)).toMatchObject({ status: "pending" });
  const claim = await call("acquire", { obligation, durationMs: 90_000 }, cmd);
  expect(claim).toMatchObject({ status: "ok", revision: "1", receipt: expect.any(String) });
  const replay = await call("acquire", { obligation, durationMs: 90_000 }, context("org-a", "worker-c", "claim-repetivel"));
  expect(replay).toEqual({ ...claim, requestId: replay.requestId });
  expect(await call("acquire", { obligation, durationMs: 91_000 }, cmd)).toMatchObject({ status: "refused", code: "conflict" });
  await expire(obligation);
  expect(await call("acquire", { obligation, durationMs: 90_000 }, cmd)).toMatchObject({ status: "refused", code: "conflict" });
  expect(await port.lookupReceipt("claim-repetivel", cmd)).toMatchObject({ status: "ok", revision: "1" });
  expect(await acquired(obligation)).toBe("2");
  expect(await fixtureSql(`SELECT current_setting('agrelli.actor_id', true) AS actor,
    current_setting('agrelli.organization_id', true) AS org, current_setting('agrelli.operation', true) AS operation`))
    .toMatchObject({ rows: [{ actor: "", org: "", operation: "" }] });
});

it("AC-RESERVA-1: manutenção atualiza v1 povoada, reaplica v2 uma vez e admite o mesmo volume", async () => {
  const path = join(parent, "upgrade");
  await prepare(path, "install", false);
  const owner = acquireVolume(path);
  const engine = await PGlite.create(path, { extensions: databaseExtensions });
  try {
    await engine.exec("CREATE TABLE public.fixture_anterior (id text PRIMARY KEY); INSERT INTO public.fixture_anterior VALUES ('preservado')");
  } finally {
    await engine.close();
    owner.release();
  }
  await prepare(path, "update", true);
  await prepare(path, "update", true);
  const upgrade = await open(path, 2);
  try {
    const history = await fixtureSql(`SELECT version FROM agrelli_persistence.schema_migrations ORDER BY version`);
    expect(history).toMatchObject({ rows: [{ version: 1 }, { version: 2 }] });
    expect(await fixtureSql("SELECT id FROM public.fixture_anterior")).toMatchObject({ rows: [{ id: "preservado" }] });
    expect(await upgrade.execute("lease.enqueue", { obligation: "atualizado" }, context())).toMatchObject({ status: "ok" });
  } finally {
    await upgrade.close();
    await port.close();
    port = await open(directory, 2);
  }
});
