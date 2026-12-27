import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { z } from "zod";
import { createAdmission, type AdmissionClass as WorkClass, type AdmissionEvent as Event,
  type AdmissionOptions as Options } from "@/lib/persistence/admission";
import type { DataPort, RequestContext } from "@/lib/persistence/contracts/database";
import type { Mutation } from "@/lib/persistence/transaction";
import { startDataService } from "@/workers/data-service";

const MAX_CALLS = 512;
const MAX_CONCURRENT = 8;
const MAX_MEASUREMENT_MS = 60_000;
const SOURCE_ROWS = 32;
const MAX_BATCH = 8;
const ROWS_PER_ANALYSIS = 4;
const BATCHES = 24;
const identity = { databaseId: "carga-fixture", schemaVersion: 1, marker: "carga-ready", capabilities: [] };
const reportInput = z.strictObject({ size: z.number().int().positive() });
const messageInput = z.strictObject({ key: z.string().min(1).max(64) });
const operations = {
  report: { kind: "read", input: reportInput },
  message: { kind: "mutation", input: messageInput },
} as const;
const limits: Options["limits"] = {
  analysis: { running: 2, runningPerOrg: 1, waiting: 2, waitingPerOrg: 1 },
  message: { running: 2, runningPerOrg: 1, waiting: 2, waitingPerOrg: 1 },
};
type Org = "a" | "b";
type Message = z.infer<typeof messageInput>;
type RollbackProbe = {
  attempts: number;
  facts: { key: string; at: number }[];
  rejections: { code: unknown; at: number }[];
};
const mutation: Mutation<Message, string> = {
  name: "message",
  authorize: { sql: "SELECT $1::text = 'actor-' || right($2::text, 1) AS allowed", parameters: (_, c) => [c.actorId, c.organizationId] },
  fact: { sql: "INSERT INTO fx.fact VALUES ($1,$2) RETURNING key AS data", parameters: (input, c) => [c.organizationId, input.key] },
  event: { sql: "INSERT INTO fx.obligation (org,key) VALUES ($1,$2) RETURNING position::text", parameters: ({ fact }, c) => [c.organizationId, fact] },
  receipt: { sql: "INSERT INTO fx.receipt VALUES ($1,$2,$3,$4) RETURNING id AS receipt",
    parameters: ({ fact, position }, c) => [c.organizationId, fact, position, c.idempotencyKey] },
};

function scope(org: Org, requestId: string, idempotencyKey?: string): RequestContext {
  return { version: 1, organizationId: `org-${org}`, actorId: `actor-${org}`, purpose: "carga-fixture",
    requestId, idempotencyKey, deadlineMs: Date.now() + MAX_MEASUREMENT_MS };
}

async function withFixture(test: (run: Awaited<ReturnType<typeof fixture>>) => Promise<void>, policy = limits) {
  const run = await fixture(policy);
  try { await test(run); }
  finally { await run.close(); }
}

async function fixture(policy: Options["limits"]) {
  const scratch = await mkdtemp(join(tmpdir(), "agrelli-carga-"));
  const directory = join(scratch, "volume");
  const events: Event[] = [];
  const submitted = new Map<string, number>();
  const ended = new Map<string, number>();
  const instructionReturned = new Map<string, number>();
  const denied = new Set<string>();
  const holds = new Map<string, { promise: Promise<void>; resolve: () => void }>();
  const notices = new Map<string, (message: string) => void>();
  const rollbacks = new Map<string, RollbackProbe>();
  const pending = new Set<Promise<unknown>>();
  let calls = 0;
  let advance = 0;
  const authorize = (_operation: string, _input: unknown, c: RequestContext) =>
    c.purpose === "carga-fixture" && /^(org-a|org-b)$/.test(c.organizationId) &&
    c.actorId === `actor-${c.organizationId.at(-1)}` && !denied.has(c.requestId);
  const admission = createAdmission({
    catalog: {
      report: { workClass: "analysis", fits: (input) => reportInput.parse(input).size <= MAX_BATCH },
      message: { workClass: "message", fits: () => true },
    }, limits: policy, authorize, now: () => Date.now() + advance, observe: (event) => events.push(event),
  });

  let port: DataPort;
  let snapshot: (org: Org) => Promise<unknown[]>;
  async function open() {
    port = await startDataService({ engine: "pglite", dataDir: directory }, identity, operations, (db) => {
      snapshot = async (org) => (await db.query(`SELECT f.key, o.position::text, r.id
        FROM fx.fact f LEFT JOIN fx.obligation o USING (org,key) LEFT JOIN fx.receipt r USING (org,key)
        WHERE f.org = $1 ORDER BY f.key`, [`org-${org}`])).rows;
      return {
        execute(operation, input, c) {
          return admission.execute(operation, input, c, async () => {
            const barrier = holds.get(c.requestId);
            if (barrier) await barrier.promise;
            submitted.set(c.requestId, performance.now());
            try {
              if (operation === "message") {
                const message = messageInput.parse(input);
                const rollback = rollbacks.get(c.requestId);
                if (!rollback) return await db.runMutation(mutation, message, c);
                rollback.attempts++;
                try {
                  return await db.runMutation({ ...mutation, event: {
                    sql: `INSERT INTO fx.obligation (org,key,gate) VALUES ($1,$2,'missing') RETURNING position::text`,
                    parameters: ({ fact }, scope) => {
                      rollback.facts.push({ key: fact, at: performance.now() });
                      return [scope.organizationId, fact];
                    },
                  } }, message, c);
                } catch (error) {
                  // A rejeição de transaction() chega depois do ROLLBACK do driver.
                  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
                  rollback.rejections.push({ code, at: performance.now() });
                  throw error;
                }
              }
              const { size } = reportInput.parse(input);
              const notice = notices.get(c.requestId);
              if (notice) {
                await db.query(`DO $$ BEGIN
                  RAISE NOTICE 'carga-inicio'; PERFORM pg_sleep(0.03); RAISE NOTICE 'carga-fim';
                  END $$`, [], {
                  onNotice: (message) => notice(message.message ?? ""),
                });
                instructionReturned.set(c.requestId, performance.now());
              }
              const { rows } = await db.query("SELECT value FROM fx.source WHERE org = $1 ORDER BY value LIMIT $2",
                [c.organizationId, size]);
              return { status: "ok", requestId: c.requestId, revision: "read", data: rows };
            } finally { ended.set(c.requestId, performance.now()); }
          });
        },
        async lookupReceipt(key, c) {
          if (!authorize("lookupReceipt", key, c)) return { status: "refused", code: "denied", requestId: c.requestId };
          const { rows: [row] } = await db.query<{ id: string; position: string }>(
            "SELECT id, position::text FROM fx.receipt WHERE org=$1 AND id=$2", [c.organizationId, key]);
          return row ? { status: "ok", requestId: c.requestId, receipt: row.id, revision: row.position, data: null }
            : { status: "pending", requestId: c.requestId };
        },
      };
    });
  }

  try {
    const db = await PGlite.create(directory);
    try {
      await db.exec(`CREATE SCHEMA agrelli_persistence;
        CREATE TABLE agrelli_persistence.volume_state (singleton boolean PRIMARY KEY, database_id text NOT NULL,
          schema_version integer NOT NULL, marker text NOT NULL);
        INSERT INTO agrelli_persistence.volume_state VALUES (true, 'carga-fixture', 1, 'carga-ready');
        CREATE SCHEMA fx;
        CREATE TABLE fx.source (org text, value integer, PRIMARY KEY (org,value));
        INSERT INTO fx.source SELECT 'org-a', n FROM generate_series(1,${SOURCE_ROWS}) AS n;
        INSERT INTO fx.source SELECT 'org-b', 100+n FROM generate_series(1,${SOURCE_ROWS}) AS n;
        CREATE TABLE fx.fact (org text, key text, PRIMARY KEY (org,key));
        CREATE TABLE fx.event_gate (id text PRIMARY KEY);
        INSERT INTO fx.event_gate VALUES ('ready');
        CREATE TABLE fx.obligation (org text, key text, position bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
          gate text NOT NULL DEFAULT 'ready' REFERENCES fx.event_gate,
          PRIMARY KEY (org,key), FOREIGN KEY (org,key) REFERENCES fx.fact);
        CREATE TABLE fx.receipt (org text, key text, position bigint REFERENCES fx.obligation(position), id text,
          PRIMARY KEY (org,key), UNIQUE (org,id), FOREIGN KEY (org,key) REFERENCES fx.obligation);`);
    } finally { await db.close(); }
    await open();
  } catch (error) {
    await rm(scratch, { recursive: true, force: true });
    throw error;
  }

  function call<T>(work: () => Promise<T>) {
    if (++calls > MAX_CALLS || pending.size >= MAX_CONCURRENT) throw new Error("Limite de chamadas da fixture atingido");
    const result = work().finally(() => pending.delete(result));
    pending.add(result);
    return result;
  }
  return {
    events, submitted, ended, instructionReturned, denied, notices,
    failAfterFact(id: string): RollbackProbe {
      const probe = { attempts: 0, facts: [], rejections: [] };
      rollbacks.set(id, probe);
      return probe;
    },
    hold(id: string) {
      const gate = Promise.withResolvers<void>();
      holds.set(id, gate);
      return () => { gate.resolve(); holds.delete(id); };
    },
    advanceDeadline() { advance = MAX_MEASUREMENT_MS + 1; },
    resetDeadline() { advance = 0; },
    execute: (operation: string, input: unknown, c: RequestContext) => call(() => port.execute(operation, input, c)),
    report: (c: RequestContext, size = ROWS_PER_ANALYSIS) => call(() => port.execute("report", { size }, c)),
    message: (org: Org, key: string) => call(() => port.execute("message", { key }, scope(org, key, key))),
    receipt: (org: Org, key: string) => call(() => port.lookupReceipt(key, scope(org, `lookup-${org}-${key}`))),
    snapshot: (org: Org) => snapshot(org),
    async reopen() {
      if (pending.size) throw new Error("Ainda há chamadas em andamento");
      await port.close();
      await open();
    },
    async close() {
      for (const gate of holds.values()) gate.resolve();
      await Promise.allSettled(pending);
      try { await port.close(); }
      finally { await rm(scratch, { recursive: true, force: true }); }
    },
  };
}

it("AC-CARGA-2 local: orçamento por organização, classe e forma recusa análise antes de SQL; B confirma mensagem", async () => {
  await withFixture(async (run) => {
    const releaseA = run.hold("a-held");
    const releaseB = run.hold("b-held");
    const a = run.report(scope("a", "a-held"));
    const queued = run.report(scope("a", "a-queued"));
    const b = run.report(scope("b", "b-held"));
    try {
      const overOrganization = await run.report(scope("a", "org-excess"));
      expect.soft(overOrganization).toEqual({ status: "refused", code: "unavailable", requestId: "org-excess" });
      const overShape = await run.report(scope("b", "shape-excess"), MAX_BATCH + 1);
      expect.soft(overShape).toEqual({ status: "refused", code: "invalid", requestId: "shape-excess" });
      await expect(run.execute("report", { size: 1, organizationId: "org-b", workClass: "message" },
        scope("a", "forged"))).rejects.toMatchObject({ code: "invalid_request" });
      expect.soft(["a-held", "b-held", "a-queued", "org-excess", "shape-excess", "forged"]
        .filter((id) => run.submitted.has(id))).toEqual([]);
      const saved = await run.message("b", "while-analysis-waits");
      expect(saved).toMatchObject({ status: "ok", receipt: "while-analysis-waits" });
      expect(await run.receipt("a", "while-analysis-waits")).toMatchObject({ status: "pending" });
    } finally { releaseA(); releaseB(); }
    expect((await Promise.all([a, b, queued])).map((result) => result.status)).toEqual(["ok", "ok", "ok"]);
    await run.reopen();
    expect(await run.snapshot("a")).toEqual([]);
    expect(await run.snapshot("b")).toEqual([{ key: "while-analysis-waits", position: "1", id: "while-analysis-waits" }]);
    expect(await run.receipt("b", "while-analysis-waits")).toMatchObject({ status: "ok", revision: "1" });
  });
}, 90_000);

it("AC-CARGA-2 local: limite global da classe recusa antes de SQL mesmo com saldo da organização", async () => {
  await withFixture(async (run) => {
    const releaseA = run.hold("a-held");
    const releaseB = run.hold("b-held");
    const held = [run.report(scope("a", "a-held")), run.report(scope("b", "b-held"))];
    const queued = run.report(scope("a", "a-queued"));
    try {
      expect.soft(await run.report(scope("b", "class-excess")))
        .toEqual({ status: "refused", code: "unavailable", requestId: "class-excess" });
      expect.soft(run.submitted.has("class-excess")).toBe(false);
    } finally { releaseA(); releaseB(); }
    expect((await Promise.all([...held, queued])).map((result) => result.status)).toEqual(["ok", "ok", "ok"]);
  }, { ...limits, analysis: { ...limits.analysis, waiting: 1 } });
}, 90_000);

it("AC-CARGA-2 local: revalida autoridade e prazo na saída da fila", async () => {
  await withFixture(async (run) => {
    const releaseA = run.hold("a-held");
    const releaseB = run.hold("b-held");
    const held = [run.report(scope("a", "a-held")), run.report(scope("b", "b-held"))];
    const revoked = run.report(scope("a", "revoked"));
    const elapsed = run.report(scope("b", "elapsed"));
    run.denied.add("revoked");
    releaseA();
    expect.soft(await revoked).toEqual({ status: "refused", code: "denied", requestId: "revoked" });
    run.advanceDeadline();
    releaseB();
    expect.soft(await elapsed).toEqual({ status: "refused", code: "unavailable", requestId: "elapsed" });
    run.resetDeadline();
    expect.soft(["revoked", "elapsed"].filter((id) => run.submitted.has(id))).toEqual([]);
    expect((await Promise.all(held)).map((result) => result.status)).toEqual(["ok", "ok"]);
    expect(await run.report(scope("b", "fresh"))).toMatchObject({ status: "ok", data: [{ value: 101 }, { value: 102 }, { value: 103 }, { value: 104 }] });
  });
}, 90_000);

it("AC-CARGA-1 local: timeout do chamador com SQL submetido mantém o slot até o retorno do motor", async () => {
  await withFixture(async (run) => {
    const timeout = Promise.withResolvers<"timeout">();
    const first = "active-sql";
    const synchronous = "inside-notice";
    const later = "while-running";
    const mark: { event: string; at: number }[] = [];
    let competing: ReturnType<typeof run.report> | undefined;
    let inCallback: Event | undefined;
    const refused = (id: string) => run.events.find(({ requestId, state }) => requestId === id && state === "refused");
    // Se a admissão errar, a barreira impede reentrada no motor a partir do callback.
    const releaseSynchronous = run.hold(synchronous);
    const releaseLater = run.hold(later);
    run.notices.set(first, (message) => {
      mark.push({ event: message, at: performance.now() });
      if (message === "carga-inicio") {
        timeout.resolve("timeout");
        competing = run.report(scope("a", synchronous));
        inCallback = refused(synchronous);
        mark.push({ event: "callback-return", at: performance.now() });
      }
    });
    const real = run.report(scope("a", first), 1);
    expect(await Promise.race([real, timeout.promise])).toBe("timeout");
    expect(run.ended.has(first)).toBe(false);
    const postSignal = run.report(scope("a", later));
    try {
      expect(inCallback, "A recusa deve ser decidida no próprio callback do primeiro NOTICE").toBeDefined();
      const order = (stage: string) => mark.find(({ event }) => event === stage)!.at;
      expect(mark.map(({ event }) => event)).toEqual(["carga-inicio", "callback-return", "carga-fim"]);
      expect(run.submitted.get(first)).toBeLessThanOrEqual(order("carga-inicio"));
      expect(inCallback!.at).toBeGreaterThanOrEqual(order("carga-inicio"));
      expect(inCallback!.at).toBeLessThanOrEqual(order("callback-return"));
      expect(order("callback-return")).toBeLessThanOrEqual(order("carga-fim"));
      expect(refused(later), "O chamador que já abandonou a espera também não libera a vaga").toBeDefined();
      expect(await competing).toEqual({ status: "refused", code: "unavailable", requestId: synchronous });
      expect(await postSignal).toEqual({ status: "refused", code: "unavailable", requestId: later });
      expect([synchronous, later].filter((id) => run.submitted.has(id))).toEqual([]);
      expect(await real).toMatchObject({ status: "ok", data: [{ value: 1 }] });
      expect(run.instructionReturned.get(first)).toBeGreaterThanOrEqual(order("carga-fim"));
      expect(run.ended.get(first)).toBeGreaterThanOrEqual(run.instructionReturned.get(first)!);
      expect(await run.report(scope("a", "after-settle"), 1)).toMatchObject({ status: "ok" });
      process.stdout.write(`BR-CARGA NOTICE ${JSON.stringify({ submitted: run.submitted.get(first),
        firstNotice: order("carga-inicio"), refusedInCallback: inCallback!.at, callbackReturn: order("callback-return"),
        lastNotice: order("carga-fim"), refusedAfterSignal: refused(later)!.at,
        instructionReturned: run.instructionReturned.get(first), executorEnded: run.ended.get(first) })}\n`);
    } finally { releaseSynchronous(); releaseLater(); }
  }, { ...limits, analysis: { ...limits.analysis, waiting: 0, waitingPerOrg: 0 } });
}, 90_000);

it("AC-CARGA-1 local: rollback após fato libera a vaga uma vez e preserva os recibos confirmados", async () => {
  await withFixture(async (run) => {
    const prior = await run.message("a", "confirmed-prior");
    expect(prior).toMatchObject({ status: "ok", receipt: "confirmed-prior" });
    if (prior.status !== "ok") throw new Error("Controle de recibo inicial sem commit");
    const failed = "rolled-back";
    const next = "after-rollback";
    const rollback = run.failAfterFact(failed);
    const release = run.hold(failed);
    const first = run.message("a", failed);
    const successor = run.message("b", next);
    const events = (id: string, phase: Event["state"]) => run.events.filter(({ requestId, state }) => requestId === id && state === phase);
    try {
      expect(events(next, "queued")).toHaveLength(1);
      expect(run.submitted.has(next)).toBe(false);
    } finally { release(); }
    expect(await first).toEqual({ status: "uncertain", requestId: failed });
    const confirmed = await successor;
    expect(confirmed).toMatchObject({ status: "ok", receipt: next });
    if (confirmed.status !== "ok") throw new Error("Sucessor sem commit");
    expect(rollback.attempts).toBe(1);
    expect(rollback.facts).toEqual([{ key: failed, at: expect.any(Number) }]);
    expect(rollback.rejections).toEqual([{ code: "23503", at: expect.any(Number) }]);
    expect(events(failed, "started")).toHaveLength(1);
    expect(events(failed, "finished")).toHaveLength(1);
    expect(events(next, "started")).toHaveLength(1);
    const queuedAt = events(next, "queued")[0]!.at;
    const factAt = rollback.facts[0]!.at;
    const rollbackAt = rollback.rejections[0]!.at;
    const endedAt = run.ended.get(failed)!;
    const releasedAt = events(failed, "finished")[0]!.at;
    const nextStartedAt = events(next, "started")[0]!.at;
    expect(queuedAt).toBeLessThanOrEqual(factAt);
    expect(factAt).toBeLessThanOrEqual(rollbackAt);
    expect(rollbackAt).toBeLessThanOrEqual(endedAt);
    expect(endedAt).toBeLessThanOrEqual(releasedAt);
    expect(releasedAt).toBeLessThanOrEqual(nextStartedAt);
    expect(run.submitted.get(next)).toBeGreaterThanOrEqual(nextStartedAt);
    expect(run.events.at(-1)?.waiting).toBe(0);
    for (const phase of ["drained", "reopened"]) {
      if (phase === "reopened") await run.reopen();
      expect(await run.receipt("a", failed)).toMatchObject({ status: "pending" });
      expect(await run.receipt("a", "confirmed-prior")).toMatchObject({ status: "ok", receipt: "confirmed-prior", revision: prior.revision });
      expect(await run.receipt("b", next)).toMatchObject({ status: "ok", receipt: next, revision: confirmed.revision });
      expect(await run.snapshot("a")).toEqual([{ key: "confirmed-prior", position: prior.revision, id: "confirmed-prior" }]);
      expect(await run.snapshot("b")).toEqual([{ key: next, position: confirmed.revision, id: next }]);
    }
    process.stdout.write(`BR-CARGA ROLLBACK ${JSON.stringify({ queuedAt, factAt, rollbackAt, endedAt, releasedAt,
      nextStartedAt, nextSubmittedAt: run.submitted.get(next), nextEndedAt: run.ended.get(next), attempts: rollback.attempts })}\n`);
  }, { ...limits, message: { ...limits.message, running: 1 } });
}, 90_000);

function percentiles(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const rank = (fraction: number) => sorted[Math.ceil(sorted.length * fraction) - 1]?.toFixed(3) ?? null;
  return { n: values.length, p95Ms: rank(0.95), p99Ms: rank(0.99) };
}

it("AC-CARGA-1 local: mede carga mista e reconcilia cada recibo após escoamento e reabertura", async () => {
  await withFixture(async (run) => {
    const samples: { org: Org; id: string; workClass: WorkClass; began: number; answered: number }[] = [];
    const saved: { org: Org; key: string; revision: string }[] = [];
    const started = performance.now();
    let stopped = started;
    async function timed(org: Org, id: string, workClass: WorkClass) {
      const began = performance.now();
      if (began - started >= MAX_MEASUREMENT_MS) throw new Error("Janela máxima de medição excedida");
      stopped = began;
      const result = await (workClass === "message" ? run.message(org, id) : run.report(scope(org, id)));
      const answered = performance.now();
      if (answered - started >= MAX_MEASUREMENT_MS) throw new Error("Janela máxima de medição excedida");
      expect(result.status).toBe("ok");
      if (result.status !== "ok") throw new Error("Resposta sintética inesperada");
      if (workClass === "message") {
        expect(result.receipt).toBe(id);
        saved.push({ org, key: id, revision: result.revision });
      } else {
        const first = org === "a" ? 1 : 101;
        expect(result.data).toEqual(Array.from({ length: ROWS_PER_ANALYSIS }, (_, index) => ({ value: first + index })));
      }
      samples.push({ org, id, workClass, began, answered });
    }
    for (let batch = 0; batch < BATCHES; batch++) {
      await Promise.all([
        timed("a", `a-report-${batch}`, "analysis"), timed("b", `b-report-${batch}`, "analysis"),
        timed("a", `a-message-${batch}`, "message"), timed("b", `b-message-${batch}`, "message"),
      ]);
    }
    const drained = performance.now();
    expect(saved).toHaveLength(BATCHES * 2);
    for (const phase of ["drained", "reopened"]) {
      if (phase === "reopened") await run.reopen();
      for (const org of ["a", "b"] as const) {
        const expected = saved.filter((item) => item.org === org).sort((a, b) => a.key.localeCompare(b.key));
        expect(await run.snapshot(org)).toEqual(expected.map(({ key, revision }) => ({ key, position: revision, id: key })));
        for (const { key, revision } of expected) {
          expect(await run.receipt(org, key)).toMatchObject({ status: "ok", receipt: key, revision });
          expect(await run.receipt(org === "a" ? "b" : "a", key)).toMatchObject({ status: "pending" });
        }
      }
    }
    expect(run.events.filter(({ state }) => state === "finished")).toHaveLength(BATCHES * 4);
    expect(run.events.filter(({ state }) => state === "queued")).toHaveLength(BATCHES * 2);
    expect(run.events.at(-1)?.waiting).toBe(0);
    const measured = (["a", "b"] as const).flatMap((org) => (["analysis", "message"] as const).map((workClass) => {
      const cohort = samples.filter((sample) => sample.org === org && sample.workClass === workClass);
      const trace = run.events.filter((event) => event.organizationId === `org-${org}` && event.workClass === workClass);
      const stage = (id: string, state: Event["state"]) => trace.find((event) => event.requestId === id && event.state === state)!.at;
      return { org, workClass, arrivals: cohort.length,
        queued: trace.filter((event) => event.state === "queued").length,
        refused: trace.filter((event) => event.state === "refused").length, timeouts: 0, uncertain: 0,
        queue: percentiles(cohort.map(({ id }) => stage(id, "started") - stage(id, "arrived"))),
        enginePath: percentiles(cohort.map(({ id }) => run.ended.get(id)! - run.submitted.get(id)!)),
        caller: percentiles(cohort.map(({ began, answered }) => answered - began)),
        drainMs: Math.max(...cohort.map(({ id }) => stage(id, "finished"))) - stopped };
    }));
    // O reporter recolhe apenas agregados da fixture, sem dados operacionais.
    process.stdout.write(`BR-CARGA LOCAL ${JSON.stringify({ windowMs: drained - started, drainMs: drained - stopped,
      peakWaiting: Math.max(...run.events.map(({ waiting }) => waiting)),
      oldestWaitingMs: Math.max(...run.events.map(({ oldestWaitingMs }) => oldestWaitingMs)), measured })}\n`);
  }, { ...limits, analysis: { ...limits.analysis, running: 1 }, message: { ...limits.message, running: 1 } });
}, 90_000);
