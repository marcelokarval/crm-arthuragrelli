// @vitest-environment node
import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { createConnection, createServer, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import type { DataResult } from "@/lib/persistence/contracts/database";
import type { createDataClient } from "@/lib/persistence/client/data-client";

type Client = ReturnType<typeof createDataClient>;
type Notice = { event?: string; label?: string; pid?: number; id?: number; result?: unknown; error?: string };
const operations = { "fixture.page": "read", "lease.enqueue": "mutation", "lease.acquire": "mutation",
  "fixture.unknown": "mutation" } as const;
const limits = { frameBytes: 4096, inFlight: 8 };
const clients = new Set<Client>();
let directory: string;
let endpoint: string;
let child: ChildProcess;
let childPid: number | undefined;
let nextControl = 0;
let childErrors = "";

function listenFor(match: (message: Notice) => boolean, timeout = 3_000) {
  return new Promise<Notice>((accept, reject) => {
    function cleanup() {
      clearTimeout(timer);
      child.off("message", onMessage);
      child.off("exit", onExit);
    }
    function onMessage(message: Notice) {
      if (!match(message)) return;
      cleanup();
      if (message.error) reject(new Error(message.error));
      else accept(message);
    }
    function onExit() {
      cleanup();
      reject(new Error(`O servidor de ensaio saiu antes da resposta: ${childErrors}`));
    }
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("Servidor de ensaio não enviou a observação esperada"));
    }, timeout);
    child.on("message", onMessage).once("exit", onExit);
  });
}

async function control(action: string, value = "") {
  const id = ++nextControl;
  const response = listenFor((message) => message.id === id);
  child.send({ id, action, value });
  return (await response).result;
}

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "agrelli-ipc-"));
  endpoint = join(directory, "service.sock");
  child = fork(resolve("tests/unit/agrelli/persistence/fixtures/data-service-ipc-child.ts"), [directory], {
    execArgv: ["--v8-pool-size=1", "--import", "tsx"], stdio: ["ignore", "ignore", "pipe", "ipc"],
    env: { NODE_ENV: "test", PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR,
      XDG_CACHE_HOME: process.env.XDG_CACHE_HOME, UV_THREADPOOL_SIZE: "2", TEST_LOAD_LOCAL_ENV: "false" },
  });
  child.stderr?.setEncoding("utf8").on("data", (data: string) => { childErrors += data; });
  childPid = (await listenFor((message) => message.event === "ready", 45_000)).pid;
}, 60_000);

afterEach(() => {
  for (const client of clients) client.close();
  clients.clear();
});

afterAll(async () => {
  try {
    if (child?.connected) {
      const exit = once(child, "exit");
      child.send({ action: "stop" });
      const timer = setTimeout(() => child.kill("SIGKILL"), 5_000);
      try { expect(await exit).toEqual([0, null]); }
      finally { clearTimeout(timer); }
    }
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}, 8_000);

function reachable(socketPath: string) {
  return new Promise<boolean>((accept) => {
    const socket = createConnection(socketPath);
    socket.once("connect", () => { socket.destroy(); accept(true); });
    socket.once("error", () => accept(false));
  });
}

async function openClient(credential = "fixture-a", socketPath = endpoint) {
  // Prova comportamental também na pré-imagem: o servidor filho abriu o volume,
  // mas só a composição nova aceita conexões. A falha precede qualquer import novo.
  expect(await reachable(endpoint), "serviço pronto deve aceitar conexões no socket privado").toBe(true);
  const { createDataClient } = await import("@/lib/persistence/client/data-client");
  const client = createDataClient({ socketPath, credential, operations, limits });
  clients.add(client);
  return client;
}

function page(client: Client, label: string, offset = 0, ms = 3_000) {
  return client.execute("fixture.page", { label, offset }, { deadlineMs: Date.now() + ms });
}

function enqueue(client: Client, obligation: string, key = obligation) {
  return client.execute("lease.enqueue", { obligation }, { idempotencyKey: key, deadlineMs: Date.now() + 3_000 });
}

function receipt(client: Client, key: string) {
  return client.lookupReceipt(key, { deadlineMs: Date.now() + 3_000 });
}

function confirmed(result: DataResult) {
  expect(result.status).toBe("ok");
  if (result.status !== "ok") throw new Error("resultado não confirmado");
  return result;
}

async function relay(label: string, onResult: (result: unknown) => boolean, work: (client: Client) => Promise<void>) {
  const proxyPath = join(directory, `${label}.sock`);
  const sockets = new Set<Socket>();
  const proxy = createServer((client) => {
    const upstream = createConnection(endpoint);
    sockets.add(client).add(upstream);
    const close = () => { client.destroy(); upstream.destroy(); };
    client.once("error", close).once("close", close).pipe(upstream);
    upstream.once("error", close).once("close", close);
    let buffer = "";
    upstream.setEncoding("utf8").on("data", (chunk: string) => {
      buffer += chunk;
      let newline: number;
      while ((newline = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        const frame = JSON.parse(line) as { type: string; result?: unknown };
        if (frame.type === "result" && onResult(frame.result)) {
          close();
          return;
        }
        client.write(`${line}\n`);
      }
    });
  });
  proxy.listen(proxyPath);
  await once(proxy, "listening");
  try { await work(await openClient("fixture-a", proxyPath)); }
  finally {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((accept) => proxy.close(() => accept()));
  }
}

function dropResponse(label: string, work: (client: Client, captured: Promise<unknown>) => Promise<void>) {
  const captured = Promise.withResolvers<unknown>();
  let armed = true;
  return relay(label, (result) => {
    if (!armed) return false;
    armed = false;
    captured.resolve(result);
    return true;
  }, (client) => work(client, captured.promise));
}

async function rawSocket(credential: string) {
  const socket = createConnection(endpoint);
  const closed = once(socket, "close");
  try {
    await once(socket, "connect");
    socket.setEncoding("utf8");
    const replies = (async function* () {
      let buffer = "";
      for await (const chunk of socket) {
        buffer += chunk;
        let newline: number;
        while ((newline = buffer.indexOf("\n")) !== -1) {
          const frame: unknown = JSON.parse(buffer.slice(0, newline));
          buffer = buffer.slice(newline + 1);
          yield frame;
        }
      }
    })();
    socket.write('{"version":1,"type":"auth');
    socket.write(`enticate","credential":${JSON.stringify(credential)}}\n`);
    expect((await replies.next()).value).toMatchObject({ type: "authenticated", allowed: true });
    return { socket, closed, async receive() { return (await replies.next()).value; } };
  } catch (error) {
    socket.destroy();
    await closed.catch(() => undefined);
    throw error;
  }
}

function rawEnqueue(socket: Socket, requestId: string, key: string, input: unknown) {
  socket.write(`${JSON.stringify({ version: 1, type: "execute", operation: "lease.enqueue", requestId,
    deadlineMs: Date.now() + 3_000, idempotencyKey: key, input })}\n`);
}

async function checkWireLimits() {
  const { socket, closed, receive } = await rawSocket("fixture-a");
  try {
    rawEnqueue(socket, "raw-scope", "wrong-scope", { obligation: "wrong-scope", organizationId: "org-b", sql: "fora do contrato" });
    expect(await receive()).toMatchObject({ type: "result", result: {
      status: "refused", requestId: "raw-scope", code: "invalid",
    } });
    socket.write(" ".repeat(4096));
    await closed;
    expect(await control("snapshot", "wrong-scope")).toEqual({ obligations: 0, queued: 0, receipts: 0, calls: 0 });
  } finally { socket.destroy(); }
}

async function barrier(label: string, start: () => Promise<DataResult>) {
  await control("hold", label);
  const entered = listenFor((message) => message.event === "held" && message.label === label);
  const result = start();
  await entered;
  return { result, release: () => control("release", label) };
}

it("AC-TRANSPORTE-DADOS-1: associa retornos fora de ordem e não usa resposta tardia em outra chamada", async () => {
  expect(childPid).toBeGreaterThan(0);
  expect(childPid).not.toBe(process.pid);
  expect((await stat(directory)).mode & 0o777).toBe(0o700);
  const a = await openClient();
  const b = await openClient("fixture-b");
  await control("hold", "slow");
  const entered = listenFor((msg) => msg.event === "held" && msg.label === "slow");
  const slow = page(a, "slow");
  await entered;
  const fast = confirmed(await page(a, "fast", 1));
  expect(fast.data).toMatchObject({ label: "fast", attempt: fast.requestId, rows: [{ id: "9007199254740994" }] });
  expect(confirmed(await page(b, "other")).data).toMatchObject({ rows: [{ id: "9007199254740996" }] });
  await control("release", "slow");
  const first = confirmed(await slow);
  expect(first.data).toMatchObject({ label: "slow", attempt: first.requestId, rows: [{ id: "9007199254740993" }] });
  expect(first.requestId).not.toBe(fast.requestId);

  await control("hold", "late");
  const lateEntered = listenFor((msg) => msg.event === "held" && msg.label === "late");
  const late = page(a, "late", 0, 350);
  await lateEntered;
  const expired = await late;
  expect(expired).toMatchObject({ status: "refused", code: "unavailable" });
  await control("release", "late");
  const next = confirmed(await page(a, "after-timeout", 2));
  expect(next.requestId).not.toBe(expired.requestId);
  expect(next.data).toMatchObject({ label: "after-timeout", attempt: next.requestId, rows: [{ id: "9007199254740995" }] });
});

it("AC-TRANSPORTE-DADOS-2: recupera commit sem ACK na mesma autoridade, sem reexecutar", async () => {
  await dropResponse("lost", async (a, captured) => {
    const lost = await enqueue(a, "ack-lost");
    expect(lost).toEqual({ status: "uncertain", requestId: expect.any(String) });
    const committed = confirmed(await captured as DataResult);
    expect(committed.requestId).toBe(lost.requestId);
    // A mesma instância abre nova conexão, autentica e executa só a consulta.
    const found = await receipt(a, "ack-lost");
    expect(found).toEqual({ ...committed, requestId: expect.any(String) });
    expect(found.requestId).not.toBe(lost.requestId);
    expect(await control("snapshot", "ack-lost")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 1 });
  });
});

it("AC-TRANSPORTE-DADOS-3: disputa a mesma intenção e recusa trocar corpo ou recurso após reconectar", async () => {
  const a = await openClient();
  const another = await openClient();
  const [one, two] = await Promise.all([enqueue(a, "same"), enqueue(another, "same")]);
  const original = confirmed(one);
  expect(confirmed(two)).toEqual({ ...original, requestId: expect.any(String) });
  expect(one.requestId).not.toBe(two.requestId);
  expect(await control("snapshot", "same")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 2 });

  function acquire(client: Client, durationMs: number) {
    return client.execute("lease.acquire", { obligation: "same", durationMs },
      { idempotencyKey: "claim-same", deadlineMs: Date.now() + 3_000 });
  }
  const acquired = confirmed(await acquire(a, 60_000));
  a.close();
  const reconnected = await openClient();
  expect(await acquire(reconnected, 70_000)).toMatchObject({ status: "refused", code: "conflict" });
  expect(await enqueue(reconnected, "new-resource", "same")).toMatchObject({ status: "refused", code: "conflict" });
  expect(await receipt(reconnected, "claim-same")).toEqual({ ...acquired, requestId: expect.any(String) });
  expect(await control("snapshot", "new-resource")).toEqual({ obligations: 0, queued: 0, receipts: 0, calls: 1 });
  expect(await control("snapshot", "same")).toEqual({ obligations: 1, queued: 1, receipts: 2, calls: 4 });
});

it("AC-TRANSPORTE-DADOS-4: revalida recurso e sessão no socket aberto e recusa trabalho excedente", async () => {
  const a = await openClient();
  const b = await openClient("fixture-b");
  const unauthorized = await openClient("fixture-inválida");
  await checkWireLimits();
  expect(await enqueue(unauthorized, "bad-auth")).toMatchObject({ status: "refused", code: "denied" });
  expect(await control("snapshot", "bad-auth")).toEqual({ obligations: 0, queued: 0, receipts: 0, calls: 0 });
  const original = confirmed(await enqueue(a, "keep"));
  expect(await receipt(b, "keep")).toEqual({ status: "pending", requestId: expect.any(String) });
  expect(await a.execute("fixture.unknown", { obligation: "not-allowed" },
    { idempotencyKey: "unknown", deadlineMs: Date.now() + 3_000 })).toMatchObject({ status: "refused", code: "invalid" });
  expect(await control("snapshot", "not-allowed")).toEqual({ obligations: 0, queued: 0, receipts: 0, calls: 0 });

  await control("hold", "busy1");
  await control("hold", "busy2");
  const firstHeld = listenFor((msg) => msg.event === "held" && msg.label === "busy1");
  const first = page(a, "busy1");
  await firstHeld;
  const secondHeld = listenFor((msg) => msg.event === "held" && msg.label === "busy2");
  const second = page(b, "busy2");
  await secondHeld;
  expect(await enqueue(a, "excess")).toMatchObject({ status: "refused", code: "unavailable" });
  expect(await control("snapshot", "excess")).toEqual({ obligations: 0, queued: 0, receipts: 0, calls: 0 });
  await control("release", "busy1");
  await control("release", "busy2");
  expect((await Promise.all([first, second])).map((result) => result.status)).toEqual(["ok", "ok"]);
  expect(await receipt(a, "keep")).toEqual({ ...original, requestId: expect.any(String) });

  await control("revokeResource", "org-a/keep");
  expect(await enqueue(a, "keep")).toMatchObject({ status: "refused", code: "denied" });
  expect(await receipt(a, "keep")).toEqual({ status: "pending", requestId: expect.any(String) });
  await control("revokeSession", "fixture-b");
  expect(await page(b, "after-revocation")).toMatchObject({ status: "refused", code: "denied" });
  expect(await receipt(b, "keep")).toMatchObject({ status: "refused", code: "denied" });
  expect(await control("snapshot", "keep")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 2 });
});

it("AC-TRANSPORTE-DADOS-5: perda com consulta indisponível permanece incerta sem fallback", async () => {
  await dropResponse("uncertain", async (a, captured) => {
    const lost = await enqueue(a, "uncertain-result");
    expect(lost).toEqual({ status: "uncertain", requestId: expect.any(String) });
    expect(await captured).toMatchObject({ status: "ok", requestId: lost.requestId });
    await control("breakLookup", "true");
    try { expect(await receipt(a, "uncertain-result")).toEqual({ status: "pending", requestId: expect.any(String) }); }
    finally { await control("breakLookup", "false"); }
    expect(await control("snapshot", "uncertain-result")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 1 });
  });
});

it("AC-TRANSPORTE-DADOS-6: preserva tipos exatos e desempate estável entre páginas", async () => {
  const a = await openClient();
  const first = [{ id: "9007199254740993", amount: "19.90", at: "2026-01-02T00:00:00.123456Z", note: null }];
  const second = [{ id: "9007199254740994", amount: "20.01", at: "2026-01-02T00:00:01.654321Z", note: "" }];
  expect(confirmed(await page(a, "p0")).data).toMatchObject({ rows: first });
  expect(confirmed(await page(a, "p1", 1)).data).toMatchObject({ rows: second });
  expect(confirmed(await page(a, "p0-again")).data).toMatchObject({ rows: first });
});

it("AC-TRANSPORTE-DADOS-1 R1: recebe o quadro vencido enquanto a nova tentativa continua pendente", async () => {
  const frames: unknown[] = [];
  const oldFrame = Promise.withResolvers<void>();
  let expiredId: string | undefined;
  await relay("late-r1", (result) => {
    frames.push(result);
    if ((result as DataResult).requestId === expiredId) oldFrame.resolve();
    return false;
  }, async (client) => {
    const old = await barrier("late-r1-old", () => page(client, "late-r1-old", 0, 500));
    try {
      const expired = await old.result;
      expect(expired).toMatchObject({ status: "refused", code: "unavailable" });
      expiredId = expired.requestId;
      let completed = false;
      const next = await barrier("late-r1-new", () => page(client, "late-r1-new").then((result) => {
        completed = true;
        return result;
      }));
      try {
        await old.release();
        // No mesmo socket, observar a resposta antiga antes da resposta de
        // controle comprova a ordenação em que o cliente consumiu os frames.
        await oldFrame.promise;
        const fenceResult = confirmed(await page(client, "late-r1-after-frame"));
        expect(frames.findIndex((frame) => (frame as DataResult).requestId === expired.requestId)).toBeLessThan(
          frames.findIndex((frame) => (frame as DataResult).requestId === fenceResult.requestId));
        expect(completed).toBe(false);
      } finally { await next.release(); }
      const result = confirmed(await next.result);
      expect(result.data).toMatchObject({ label: "late-r1-new", attempt: result.requestId });
    } finally { await old.release(); }
  });
});

it("AC-TRANSPORTE-DADOS-4 R1: sessão revogada na espera não executa; mesmo ator e tentativa em outro socket continuam válidos", async () => {
  const revoked = await rawSocket("fixture-a-wait");
  const valid = await rawSocket("fixture-a");
  await control("hold", "before:revoked-in-wait");
  await control("hold", "before:valid-in-wait");
  try {
    const enteredRevoked = listenFor((msg) => msg.label === "before:revoked-in-wait");
    rawEnqueue(revoked.socket, "same-r1-attempt", "r1-revoked-key", { obligation: "revoked-in-wait" });
    await enteredRevoked;
    const enteredValid = listenFor((msg) => msg.label === "before:valid-in-wait");
    rawEnqueue(valid.socket, "same-r1-attempt", "r1-valid-key", { obligation: "valid-in-wait" });
    await enteredValid;
    await control("revokeSession", "fixture-a-wait");
    await control("release", "before:revoked-in-wait");
    expect(await revoked.receive()).toEqual({ version: 1, type: "result", result: {
      status: "refused", requestId: "same-r1-attempt", code: "denied",
    } });
    expect(await control("snapshot", "revoked-in-wait")).toEqual({ obligations: 0, queued: 0, receipts: 0, calls: 1 });
    await control("release", "before:valid-in-wait");
    expect(await valid.receive()).toMatchObject({ type: "result", result: { status: "ok", requestId: "same-r1-attempt" } });
    expect(await control("snapshot", "valid-in-wait")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 1 });
  } finally {
    await control("release", "before:revoked-in-wait");
    await control("release", "before:valid-in-wait");
    revoked.socket.destroy();
    valid.socket.destroy();
    await Promise.all([revoked.closed, valid.closed]);
  }
});

it("AC-TRANSPORTE-DADOS-4 R1: revogação do recurso suprime operação e recibo após decisões da porta", async () => {
  const a = await openClient();
  const committed = await barrier("after:r1-resource", () => enqueue(a, "r1-resource", "r1-key-not-resource"));
  try {
    expect(await control("snapshot", "r1-resource")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 1 });
    await control("revokeResource", "org-a/r1-resource");
  } finally { await committed.release(); }
  expect.soft(await committed.result).toEqual({ status: "uncertain", requestId: expect.any(String) });
  expect(await receipt(a, "r1-key-not-resource")).toMatchObject({ status: "pending" });
  await control("restoreResource", "org-a/r1-resource");

  await control("hold", "receipt:r1-key-not-resource");
  const entered = listenFor((msg) => msg.label === "receipt:r1-key-not-resource");
  const read = receipt(a, "r1-key-not-resource");
  try {
    await entered;
    await control("revokeResource", "org-a/r1-resource");
  } finally { await control("release", "receipt:r1-key-not-resource"); }
  expect.soft(await read).toEqual({ status: "pending", requestId: expect.any(String) });
  await control("restoreResource", "org-a/r1-resource");
  expect(await receipt(a, "r1-key-not-resource")).toMatchObject({ status: "ok", receipt: expect.any(String) });
  expect(await control("snapshot", "r1-resource")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 1 });
});

it("AC-TRANSPORTE-DADOS-5 R1: revogação após commit preserva incerteza e exige sessão válida para releitura", async () => {
  const a = await openClient("fixture-a-commit");
  const valid = await openClient();
  const committed = await barrier("after:r1-commit", () => enqueue(a, "r1-commit"));
  try {
    expect(await control("snapshot", "r1-commit")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 1 });
    await control("revokeSession", "fixture-a-commit");
  } finally { await committed.release(); }
  const hidden = await committed.result;
  expect(hidden).toEqual({ status: "uncertain", requestId: expect.any(String) });
  expect(await receipt(a, "r1-commit")).toMatchObject({ status: "refused", code: "denied" });
  const found = await receipt(valid, "r1-commit");
  expect(found).toMatchObject({ status: "ok", receipt: expect.any(String) });
  expect(found.requestId).not.toBe(hidden.requestId);
  expect(await control("snapshot", "r1-commit")).toEqual({ obligations: 1, queued: 1, receipts: 1, calls: 1 });
});

it.each([
  { grant: "Resource", phase: "decisão" },
  { grant: "Operation", phase: "decisão" },
  { grant: "Resource", phase: "publicação" },
  { grant: "Operation", phase: "publicação" },
] as const)("AC-TRANSPORTE-DADOS-4 R2: não divulga conflito com $grant original revogado antes da $phase", async ({ grant, phase }) => {
  const original = `r2-original-${grant}-${phase}`.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const requested = `other-${original}`;
  const key = `claim-${original}`;
  const scope = grant === "Resource" ? `org-a/${original}` : "org-a/lease.acquire";
  const initial = await openClient();
  confirmed(await enqueue(initial, original));
  const acquire = confirmed(await initial.execute("lease.acquire", { obligation: original, durationMs: 60_000 },
    { idempotencyKey: key, deadlineMs: Date.now() + 3_000 }));
  initial.close();

  const client = await openClient();
  expect(await enqueue(client, requested, key)).toEqual({ status: "refused", code: "conflict", requestId: expect.any(String) });
  expect(await receipt(client, key)).toEqual({ ...acquire, requestId: expect.any(String) });

  const afterDecision = phase === "publicação";
  const label = `after:${requested}`;
  if (afterDecision) await control("hold", label);
  try {
    let result: Promise<DataResult>;
    if (afterDecision) {
      const decided = listenFor((message) => message.event === "held" && message.label === label);
      result = enqueue(client, requested, key);
      expect((await decided).result).toEqual({ status: "refused", code: "conflict" });
      await control(`revoke${grant}`, scope);
      await control("release", label);
    } else {
      await control(`revoke${grant}`, scope);
      result = enqueue(client, requested, key);
    }
    expect.soft(await result).toEqual({ status: "refused", code: "denied", requestId: expect.any(String) });
    expect(await receipt(client, key)).toEqual({ status: "pending", requestId: expect.any(String) });
  } finally {
    if (afterDecision) await control("release", label);
    await control(`restore${grant}`, scope);
  }

  expect(await enqueue(client, requested, key)).toEqual({ status: "refused", code: "conflict", requestId: expect.any(String) });
  expect(await receipt(client, key)).toEqual({ ...acquire, requestId: expect.any(String) });
  expect(await control("snapshot", requested)).toEqual({ obligations: 0, queued: 0, receipts: 0, calls: 3 });
  expect(await control("snapshot", original)).toEqual({ obligations: 1, queued: 1, receipts: 2, calls: 2 });
});
