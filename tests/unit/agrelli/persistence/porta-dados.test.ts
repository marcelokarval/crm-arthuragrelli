// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { DataPort, DatabaseIdentity, DatabaseSession } from "@/lib/persistence/contracts/database";

import { selectDataPort } from "@/lib/persistence/select";

const embedded = { engine: "pglite", dataDir: "/data/fixture" } as const;
const installed = { engine: "postgres", connectionRef: "CRM_TEST_DATABASE" } as const;
const expected = { databaseId: "fixture-A", schemaVersion: 3, capabilities: ["events"] } as const;
const context = {
  version: 1, requestId: "request-A", actorId: "actor-A", organizationId: "org-A",
  purpose: "support", deadlineMs: Date.now() + 60_000,
} as const;
const operations = {
  "case.change": { kind: "mutation", input: z.strictObject({ id: z.string(), note: z.string() }) },
  "case.search": {
    kind: "read", input: z.strictObject({ filter: z.record(z.string(), z.string()) }),
    nestedFields: { filter: { state: true } },
  },
  "case.read": { kind: "read", input: z.strictObject({ id: z.string().min(1) }) },
} as const;

// A fábrica representa a conexão de teste; o consumidor só recebe a porta.
function fixture(identity: DatabaseIdentity = expected) {
  const opened: string[] = [];
  const calls: string[] = [];
  const closed: string[] = [];
  const open = async (target: string): Promise<DatabaseSession> => {
    opened.push(target);
    return {
      identity,
      async execute(operation, input, ctx) {
        calls.push(operation);
        return { status: "ok", requestId: ctx.requestId, data: input, revision: "7" };
      },
      async lookupReceipt(key, ctx) {
        calls.push(key);
        return { status: "pending", requestId: ctx.requestId };
      },
      async close() { closed.push(target); },
    };
  };
  const factories = {
    pglite: (dir: string) => open(`local:${dir}`),
  };
  return { opened, calls, closed, factories, open };
}

async function readCase(client: DataPort) {
  return client.execute("case.read", { id: "C1" }, context);
}

describe("AC-PORTA-DADOS-1: o mesmo consumidor", () => {
  it("abre uma única sessão só com a fábrica PGlite", async () => {
    const f = fixture();
    const port = await selectDataPort(embedded, expected, f.factories, operations);
    expect(await readCase(port)).toEqual({
      status: "ok", requestId: "request-A", data: { id: "C1" }, revision: "7",
    });
    expect(f.opened).toEqual(["local:/data/fixture"]);
    expect(f.calls).toEqual(["case.read"]);
    expect(port).not.toHaveProperty("identity");
    await port.close();
    expect(f.closed).toEqual(f.opened);
  });
});

describe("AC-PORTA-DADOS-2: seleção explícita antes de abrir a base", () => {
  it("recusa referência externa válida antes de I/O mesmo com a fábrica legada", async () => {
    const f = fixture();
    const legacy = { ...f.factories, postgres: (ref: string) => f.open(`server:${ref}`) };
    const result = selectDataPort(installed, expected, legacy, operations);
    await result.then((port) => port.close(), () => undefined);
    expect(f.opened).toEqual([]);
    await expect(result).rejects.toMatchObject({ code: "invalid_config" });
    expect(f.calls).toEqual([]);
  });

  it.each([
    undefined, null, {}, { engine: "auto" }, { engine: "postgres" },
    { ...embedded, connectionRef: installed.connectionRef },
    { ...installed, dataDir: embedded.dataDir },
    { ...embedded, dataDir: "" }, { ...embedded, dataDir: "./tmp" },
    { ...embedded, dataDir: "/data/../other" }, { ...embedded, dataDir: "/" },
    { ...installed, connectionRef: " " }, { ...installed, connectionRef: "postgres://invalid" },
  ])("recusa o perfil inválido %# sem fallback", async (config) => {
    const f = fixture();
    await expect(selectDataPort(config, expected, f.factories, operations))
      .rejects.toMatchObject({ code: "invalid_config" });
    expect(f.opened).toEqual([]);
  });
});

describe("AC-PORTA-DADOS-3: sem tráfego em base divergente", () => {
  it.each([
    { ...expected, databaseId: "fixture-B" },
    { ...expected, schemaVersion: 4 },
    { ...expected, capabilities: ["read"] },
  ])("fecha a sessão não qualificada %# sem abrir a alternativa", async (identity) => {
    const f = fixture(identity);
    await expect(selectDataPort(embedded, expected, f.factories, operations))
      .rejects.toMatchObject({ code: "unavailable" });
    expect(f.opened).toEqual(["local:/data/fixture"]);
    expect(f.closed).toEqual(f.opened);
    expect(f.calls).toEqual([]);
  });

  it("não aceita identidade esperada vazia mesmo quando coincide com a observada", async () => {
    const invalid = { ...expected, databaseId: " " };
    const f = fixture(invalid);
    await expect(selectDataPort(embedded, invalid, f.factories, operations))
      .rejects.toMatchObject({ code: "invalid_config" });
    expect(f.opened).toEqual([]);
  });

  it("não tenta outro perfil nem propaga credencial quando a abertura falha", async () => {
    const f = fixture();
    const factories = { pglite: async () => { throw new Error("private-fixture"); }, postgres: f.open };
    await expect(selectDataPort(embedded, expected, factories, operations))
      .rejects.toMatchObject({ code: "unavailable", message: "unavailable" });
    expect(f.opened).toEqual([]);
  });
});

describe("AC-PORTA-DADOS-4: somente operações de domínio", () => {
  it.each([
    ["case.read", { id: "C1", engine: "postgres" }, context],
    ["case.read", { id: "C1", connectionRef: "other" }, context],
    ["case.read", { id: "C1", sql: "SELECT 1" }, context],
    ["case.read", { id: "C1", organizationId: "org-B" }, context],
    ["case.search", { filter: { DATABASE_URL: "untrusted" } }, context],
    ["case.search", { filter: { sql: "SELECT 1" } }, context],
    ["case.read", { id: "C1" }, { ...context, role: "admin" }],
    ["case.read", { id: "C1" }, { ...context, version: 2 }],
    ["case.read", { id: "C1" }, { ...context, deadlineMs: 1 }],
    ["constructor", {}, context], ["query", { sql: "SELECT 1" }, context],
    ["case.change", { id: "C1", note: "new" }, context],
  ] as const)("recusa o envelope %# antes de consultar", async (op, input, ctx) => {
    const f = fixture();
    const port = await selectDataPort(embedded, expected, f.factories, operations);
    await expect(port.execute(op, input, ctx as typeof context))
      .rejects.toMatchObject({ code: "invalid_request" });
    expect(f.calls).toEqual([]);
    await port.close();
  });

  it("revalida o contexto do recibo e não aceita chave em branco", async () => {
    const f = fixture();
    const port = await selectDataPort(embedded, expected, f.factories, operations);
    const untrusted = { ...context, engine: "pglite" };
    await expect(port.lookupReceipt("k1", untrusted)).rejects.toMatchObject({ code: "invalid_request" });
    await expect(port.lookupReceipt(" ", context)).rejects.toMatchObject({ code: "invalid_request" });
    expect(f.calls).toEqual([]);
    await port.close();
  });

  it("preserva a entrada de domínio e a consulta pelo mesmo contrato", async () => {
    const f = fixture({ ...expected, capabilities: ["events", "audit"] });
    const port = await selectDataPort(embedded, expected, f.factories, operations);
    const input = { id: "C1", note: "Texto sobre SQL e PostgreSQL" };
    await expect(port.execute("case.change", input, { ...context, idempotencyKey: "k1" }))
      .resolves.toMatchObject({ status: "ok", data: input });
    await expect(port.lookupReceipt("k1", context)).resolves.toEqual({ status: "pending", requestId: "request-A" });
    expect(f.calls).toEqual(["case.change", "k1"]);
    await port.close();
  });
});

describe("AC-PORTA-DADOS-3: ciclo da autoridade selecionada", () => {
  it("após fechar, nem consulta de recibo nem mutação reabrem a base", async () => {
    const f = fixture();
    const port = await selectDataPort(embedded, expected, f.factories, operations);
    await Promise.all([port.close(), port.close()]);
    await expect(readCase(port)).rejects.toMatchObject({ code: "unavailable" });
    await expect(port.lookupReceipt("k1", context)).rejects.toMatchObject({ code: "unavailable" });
    await expect(port.execute("case.change", { id: "C1", note: "nova" }, { ...context, idempotencyKey: "k1" }))
      .rejects.toMatchObject({ code: "unavailable" });
    expect(f.calls).toEqual([]);
    expect(f.closed).toEqual(["local:/data/fixture"]);
  });

  it("erro do driver não expõe a conexão nem transforma mutação incerta em recusa", async () => {
    const f = fixture();
    const fail = async (): Promise<never> => { throw new Error("private-fixture"); };
    const pglite = async (ref: string) => ({
      ...await f.factories.pglite(ref), execute: fail, lookupReceipt: fail,
    });
    const port = await selectDataPort(embedded, expected, { pglite }, operations);
    await expect(readCase(port)).resolves.toEqual({ status: "refused", code: "unavailable", requestId: "request-A" });
    await expect(port.execute("case.change", { id: "C1", note: "nova" }, { ...context, idempotencyKey: "k1" }))
      .resolves.toEqual({ status: "uncertain", requestId: "request-A" });
    await expect(port.lookupReceipt("k1", context)).resolves.toEqual({ status: "pending", requestId: "request-A" });
    expect(f.opened).toEqual(["local:/data/fixture"]);
    await port.close();
  });
});

describe("AC-PORTA-DADOS-4: campos aninhados são definidos pelo domínio", () => {
  it.each(["PGPASSWORD", "PGHOST", "unlistedField"])("recusa filtro não declarado %s", async (key) => {
    const f = fixture();
    const port = await selectDataPort(embedded, expected, f.factories, operations);
    await expect(port.execute("case.search", { filter: { [key]: "fixture" } }, context))
      .rejects.toMatchObject({ code: "invalid_request" });
    expect(f.calls).toEqual([]);
    await port.close();
  });

  it("rejeita campos de controle produzidos só na normalização", async () => {
    const f = fixture();
    const port = await selectDataPort(embedded, expected, f.factories, {
      "case.normalize": {
        kind: "read",
        input: z.strictObject({ filter: z.string().transform((value) => ({ sql: value })) }),
      },
    });
    await expect(port.execute("case.normalize", { filter: "fixture" }, context))
      .rejects.toMatchObject({ code: "invalid_request" });
    expect(f.calls).toEqual([]);
    await port.close();
  });

  it("aceita o filtro previsto pela operação de busca", async () => {
    const f = fixture();
    const port = await selectDataPort(embedded, expected, f.factories, operations);
    const input = { filter: { state: "open" } };
    await expect(port.execute("case.search", input, context)).resolves.toMatchObject({ data: input });
    expect(f.calls).toEqual(["case.search"]);
    await port.close();
  });
});

it("AC-PORTA-DADOS-4: a consulta de recibo recusa chaves contraditórias antes da sessão", async () => {
  const f = fixture();
  const port = await selectDataPort(embedded, expected, f.factories, operations);
  const bound = { ...context, idempotencyKey: "k2" };
  await expect(port.lookupReceipt("k1", bound)).rejects.toMatchObject({ code: "invalid_request" });
  expect(f.calls).toEqual([]);
  await expect(port.lookupReceipt("k2", bound)).resolves.toMatchObject({ status: "pending" });
  expect(f.calls).toEqual(["k2"]);
  await port.close();
});
