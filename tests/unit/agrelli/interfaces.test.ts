import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  createIntegrationInterface,
  type CapabilityTarget,
  type ExecutionRequest,
  type PreparedDescriptor,
} from "@/lib/integrations/core/contracts";

const agenda: CapabilityTarget = {
  organizationId: "org-a",
  connectionId: "agenda-a",
  provider: "calendar-fixture",
  providerVersion: "v3",
  accountId: "calendar-a",
  resource: "appointments",
  channel: "calendar",
  direction: "outbound",
  version: "1",
};
const campaigns: CapabilityTarget = {
  ...agenda,
  connectionId: "ads-a",
  provider: "ads-fixture",
  providerVersion: "v22.0",
  accountId: "ads-account-a",
  resource: "campaigns",
  channel: "ads",
};
const prepareTarget = { ...agenda, version: "2" };
const executeTarget = { ...agenda, version: "3" };
const reconcileTarget = { ...agenda, version: "4" };
const intent = {
  intentId: "fixture-intent",
  revision: "r7",
  audience: "private",
  intent: { start: "2030-01-01T12:00:00Z" },
};
const unavailable = { status: "capability_unavailable" };

type Item = { id: string };
type Content = { starts_at: string };

function appointmentsFixture() {
  const transport = vi.fn(async (request: { method: "GET" | "POST"; path: string }) => {
    if (request.method === "GET") return { id: "synthetic-appointment" };
    return { id: "synthetic-receipt" };
  });
  const prepare = vi.fn(async (input: typeof intent) => {
    const content = { starts_at: input.intent.start };
    return { content, digest: createHash("sha256").update(JSON.stringify(content)).digest("hex") };
  });
  const execute = vi.fn(async (_input: ExecutionRequest<Content>) => ({
    status: "accepted" as const,
    receiptId: (await transport({ method: "POST", path: "/appointments" })).id,
  }));
  const reconcile = vi.fn(async () => {
    await transport({ method: "GET", path: "/receipts/synthetic-receipt" });
    return { status: "inconclusive" as const, nextStep: "rever recibo" };
  });
  const port = createIntegrationInterface<string, Item, typeof intent.intent, Content>({
    readPage: [{ target: agenda, handle: async ({ filter, cursor }) => ({
      items: [await transport({ method: "GET", path: `/appointments/${filter}/${cursor}` })],
      nextCursor: "cursor-after",
      complete: false,
    }) }],
    prepare: [{ target: prepareTarget, handle: prepare }],
    execute: [{ target: executeTarget, handle: execute }],
    reconcile: [{ target: reconcileTarget, handle: reconcile }],
  });
  return { port, transport, prepare, execute, reconcile };
}

function requestFor(target: CapabilityTarget): ExecutionRequest<Content> {
  const { version, ...scope } = target;
  const descriptor: PreparedDescriptor<Content> = {
    target: scope,
    preparationVersion: version,
    intentId: "fixture-intent",
    revision: "r7",
    audience: "private",
    content: { starts_at: "2030-01-01T12:00:00Z" },
    digest: "fixture-digest",
  };
  return { descriptor, grant: "fixture-grant", idempotencyKey: "fixture-key", reservation: "fixture-reservation" };
}

describe("BR-INTERFACES", () => {
  it("AC-INTERFACES-1: consulta paginada e prévia versionada não publicam", async () => {
    const { port, transport, prepare, execute, reconcile } = appointmentsFixture();

    await expect(port.readPage(agenda, { filter: "today", cursor: "cursor-before" })).resolves.toEqual({
      status: "ok", value: { items: [{ id: "synthetic-appointment" }], nextCursor: "cursor-after", complete: false },
    });
    const preview = await port.prepare(prepareTarget, intent);
    expect(preview).toMatchObject({ status: "ok", value: {
      target: { organizationId: "org-a", connectionId: "agenda-a", resource: "appointments" },
      preparationVersion: "2", intentId: "fixture-intent", revision: "r7", audience: "private",
      content: { starts_at: "2030-01-01T12:00:00Z" }, digest: expect.stringMatching(/^[0-9a-f]{64}$/),
    } });
    await expect(port.prepare(prepareTarget, intent)).resolves.toEqual(preview);
    await expect(port.prepare(agenda, intent)).resolves.toEqual(unavailable);
    await expect(port.execute(prepareTarget, requestFor(prepareTarget))).resolves.toEqual(unavailable);

    expect(prepare).toHaveBeenCalledTimes(2);
    expect(transport.mock.calls).toEqual([[{ method: "GET", path: "/appointments/today/cursor-before" }]]);
    expect(execute).not.toHaveBeenCalled();
    expect(reconcile).not.toHaveBeenCalled();
  });

  it("AC-INTERFACES-2: Campanhas não publica em recurso próximo, com controle de execução declarada", async () => {
    const transport = vi.fn(async (method: "GET" | "POST") => method === "GET" ? "campaign-fixture" : "receipt-fixture");
    const registered = { ...campaigns, resource: "synthetic-report" };
    const execute = vi.fn(async (_input: ExecutionRequest<Content>) => ({
      status: "accepted" as const, receiptId: await transport("POST"),
    }));
    const port = createIntegrationInterface<string, Item, typeof intent.intent, Content>({
      readPage: [{ target: campaigns, handle: async () => ({
        items: [{ id: await transport("GET") }], nextCursor: null, complete: true,
      }) }],
      execute: [{ target: registered, handle: execute }],
    });

    await expect(port.readPage(campaigns, { filter: "range", cursor: null })).resolves.toEqual({
      status: "ok", value: { items: [{ id: "campaign-fixture" }], nextCursor: null, complete: true },
    });
    await expect(port.execute(campaigns, requestFor(campaigns))).resolves.toEqual(unavailable);
    expect(execute).not.toHaveBeenCalled();
    expect(transport.mock.calls).toEqual([["GET"]]);

    const request = requestFor(registered);
    await expect(port.execute(registered, request)).resolves.toEqual({
      status: "ok", value: { status: "accepted", receiptId: "receipt-fixture" },
    });
    expect(execute.mock.calls).toEqual([[request]]);
    expect(transport.mock.calls).toEqual([["GET"], ["POST"]]);
  });

  it.each([
    { organizationId: "org-b" }, { connectionId: "agenda-b" }, { provider: "other-provider" },
    { providerVersion: "v4" }, { accountId: "calendar-b" }, { resource: "another-resource" },
    { channel: "other-channel" }, { direction: "inbound" as const }, { version: "9" },
  ])("recusa execução quando somente %j diverge do vínculo", async (difference) => {
    const { port, execute, transport } = appointmentsFixture();
    const target = { ...executeTarget, ...difference };
    await expect(port.execute(target, requestFor(target))).resolves.toEqual(unavailable);
    expect(execute).not.toHaveBeenCalled();
    expect(transport).not.toHaveBeenCalled();
  });

  it("não usa um descritor de outra conexão na execução declarada", async () => {
    const { port, execute, transport } = appointmentsFixture();
    const result = await port.execute(executeTarget, requestFor({ ...executeTarget, connectionId: "agenda-b" }));
    expect(result).toEqual({ status: "ok", value: { status: "refused", reason: "descriptor_target_mismatch" } });
    expect(execute).not.toHaveBeenCalled();
    expect(transport).not.toHaveBeenCalled();
  });

  it("preserva incerteza e encaminha reconciliação do recibo sem reenvio", async () => {
    const execute = vi.fn(async (_input: ExecutionRequest<Content>) => ({ status: "uncertain" as const, receiptId: "attempt-1" }));
    const reconcile = vi.fn(async () => ({ status: "inconclusive" as const, nextStep: "rever tentativa" }));
    const port = createIntegrationInterface<string, Item, typeof intent.intent, Content>({
      execute: [{ target: executeTarget, handle: execute }],
      reconcile: [{ target: reconcileTarget, handle: reconcile }],
    });
    const request = requestFor(executeTarget);

    await expect(port.execute(executeTarget, request)).resolves.toEqual({
      status: "ok", value: { status: "uncertain", receiptId: "attempt-1" },
    });
    const observation = { intentId: "fixture-intent", receiptId: "attempt-1" };
    await expect(port.reconcile(reconcileTarget, observation)).resolves.toEqual({
      status: "ok", value: { status: "inconclusive", nextStep: "rever tentativa" },
    });
    expect(reconcile.mock.calls).toEqual([[observation]]);
    expect(execute.mock.calls).toEqual([[request]]);
  });

  it("oferece reconciliação sem leitura ou execução declaradas", async () => {
    const port = createIntegrationInterface({ reconcile: [{
      target: reconcileTarget,
      handle: async () => ({ status: "confirmed", receiptId: "original-receipt" }),
    }] });

    await expect(port.reconcile(reconcileTarget, { intentId: "original-intent" })).resolves.toEqual({
      status: "ok", value: { status: "confirmed", receiptId: "original-receipt" },
    });
    await expect(port.reconcile(executeTarget, { intentId: "original-intent" })).resolves.toEqual(unavailable);
    await expect(port.execute(reconcileTarget, requestFor(reconcileTarget))).resolves.toEqual(unavailable);
    await expect(port.readPage(reconcileTarget, { filter: null, cursor: null })).resolves.toEqual(unavailable);
  });

  it("recusa declarações duplicadas em vez de escolher um executor", async () => {
    const first = vi.fn(async () => ({ status: "accepted" as const, receiptId: "first" }));
    const second = vi.fn(async () => ({ status: "accepted" as const, receiptId: "second" }));
    const port = createIntegrationInterface({ execute: [
      { target: executeTarget, handle: first },
      { target: executeTarget, handle: second },
    ] });

    await expect(port.execute(executeTarget, requestFor(executeTarget))).resolves.toEqual(unavailable);
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });
});
