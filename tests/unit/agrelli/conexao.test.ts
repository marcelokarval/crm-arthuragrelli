import { describe, expect, it, vi } from "vitest";
import { createCapabilityRegistry } from "@/lib/integrations/core/capabilities";
import { createConnectionAuthority } from "@/lib/integrations/core/connections";
import type { CapabilityTarget, ExecutionResult } from "@/lib/integrations/core/contracts";

const accountA: CapabilityTarget = {
  organizationId: "org-a",
  connectionId: "connection-1",
  provider: "synthetic",
  providerVersion: "v1",
  accountId: "account-a",
  resource: "messages",
  channel: "test-channel",
  direction: "outbound",
  version: "1",
};
const accountB: CapabilityTarget = { ...accountA, organizationId: "org-b", accountId: "account-b" };
const previous = { reference: "internal-1", revision: 1 };
const next = { reference: "internal-2", revision: 2 };
const rotation = { target: accountA, operation: "execute", credential: next } as const;
type Operation = Parameters<Parameters<typeof createCapabilityRegistry>[1]>[0];
type Rotation = Parameters<ReturnType<typeof createConnectionAuthority>["rotate"]>[0];

function setup() {
  const authorizeRotation = vi.fn(async ({ target, operation, credential }: Rotation) =>
    target.resource === accountA.resource && operation === "execute" &&
    credential.reference === next.reference && credential.revision === 2,
  );
  const resolveSecret = vi.fn(async () => "synthetic-secret");
  const identifyAccount = vi.fn(async () => "account-a");
  const readCapability = vi.fn(async (operation: Operation, target: CapabilityTarget, credential: typeof previous) => ({
    grant: { operation, target, reference: `policy-${operation}` },
    health: { operation, target, available: operation !== "readPage" || credential.revision === 1 },
  }));

  const authority = createConnectionAuthority({
    connection: accountA,
    credential: previous,
    authorizeRotation,
    resolveSecret,
    identifyAccount,
    readCapability,
  });
  const other = createConnectionAuthority({
    connection: accountB,
    credential: previous,
    authorizeRotation,
    resolveSecret,
    identifyAccount,
    readCapability,
  });

  const effect = vi.fn(async (): Promise<ExecutionResult> => ({ status: "accepted", receiptId: "a" }));
  const otherEffect = vi.fn(async (): Promise<ExecutionResult> => ({ status: "accepted", receiptId: "b" }));
  const portal = createCapabilityRegistry<null, never, null, null>([
    {
      connection: accountA,
      bindings: {
        readPage: [{ target: accountA, handle: async () => ({ items: [], nextCursor: null, complete: true }) }],
        execute: [{ target: accountA, handle: effect }],
      },
    },
    { connection: accountB, bindings: { execute: [{ target: accountB, handle: otherEffect }] } },
  ], (operation, target) => (target.organizationId === "org-a" ? authority : other).readCurrent(operation, target));

  async function grant(target = accountA) {
    const current = target === accountA ? authority : other;
    const state = await current.readCurrent("execute", target);
    if (!state?.grant) throw new Error("A fixture deve ter concessão vigente");
    return state.grant.reference;
  }

  function execute(reference: string, target = accountA) {
    return portal.registry.execute(target, {
      descriptor: { target, preparationVersion: "1", intentId: "intent-1", revision: "draft-1", audience: "test", digest: "digest", content: null },
      grant: reference,
      idempotencyKey: "intent-1",
      reservation: "synthetic-reservation",
    });
  }

  return { authority, portal, effect, otherEffect, grant, execute, authorizeRotation, resolveSecret, identifyAccount, readCapability };
}

const denied = { status: "ok", value: { status: "refused", reason: "capability_denied" } };

describe("BR-CONEXAO pelo registry de capacidades", () => {
  it("AC-CONEXAO-1: rotaciona na mesma conta, veta a concessão antiga e revalida por operação", async () => {
    const s = setup();
    const stale = await s.grant();
    expect(await s.portal.offer(accountA)).toEqual(["readPage", "execute"]);
    const result = await s.authority.rotate(rotation);

    expect(await s.execute(stale)).toEqual(denied);
    expect(s.effect).not.toHaveBeenCalled();
    expect(result).toEqual({ status: "rotated", revision: 2 });
    expect(s.resolveSecret).toHaveBeenCalledExactlyOnceWith(accountA, next);
    expect(s.identifyAccount).toHaveBeenCalledExactlyOnceWith(accountA, "synthetic-secret");
    expect(await s.portal.offer(accountA)).toEqual(["execute"]);
    expect(s.readCapability).toHaveBeenCalledWith("readPage", accountA, next);
    expect(await s.execute(await s.grant())).toEqual({ status: "ok", value: { status: "accepted", receiptId: "a" } });
    expect(s.effect).toHaveBeenCalledTimes(1);
    expect(s.otherEffect).not.toHaveBeenCalled();
    expect(await s.authority.rotate(rotation)).toEqual({ status: "refused", reason: "rotation_denied" });
    expect(s.resolveSecret).toHaveBeenCalledTimes(1);
  });

  it("AC-CONEXAO-2: suspende o vínculo original sem reatribuir nem afetar outra organização", async () => {
    const s = setup();
    const stale = await s.grant();
    const unaffected = await s.grant(accountB);
    s.identifyAccount.mockResolvedValueOnce("account-b");
    const result = await s.authority.rotate(rotation);

    expect(await s.execute(stale)).toEqual(denied);
    expect(result).toEqual({ status: "suspended", revision: 1, reason: "account_mismatch" });
    expect(s.identifyAccount).toHaveBeenCalledTimes(1);
    expect(await s.portal.offer(accountA)).toEqual([]);
    expect(await s.execute(stale, { ...accountA, accountId: "account-b" })).toEqual({ status: "capability_unavailable" });
    expect(s.effect).not.toHaveBeenCalled();
    expect(s.otherEffect).not.toHaveBeenCalled();
    expect(await s.execute(unaffected, accountB)).toEqual({ status: "ok", value: { status: "accepted", receiptId: "b" } });
    expect(s.otherEffect).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["outra organização", { ...rotation, target: { ...accountA, organizationId: "org-b" } }],
    ["outra conta", { ...rotation, target: { ...accountA, accountId: "account-b" } }],
    ["outra versão da API", { ...rotation, target: { ...accountA, providerVersion: "v2" } }],
    ["outra operação", { ...rotation, operation: "readPage" }],
    ["referência não concedida", { ...rotation, credential: { ...next, reference: "not-granted" } }],
  ] satisfies ReadonlyArray<readonly [string, Rotation]>)("recusa %s antes de resolver o segredo", async (_label, request) => {
    const s = setup();
    const result = await s.authority.rotate(request);
    expect(s.resolveSecret).not.toHaveBeenCalled();
    expect(s.identifyAccount).not.toHaveBeenCalled();
    expect(result).toEqual({ status: "refused", reason: "rotation_denied" });
    expect(await s.execute(await s.grant())).toEqual({ status: "ok", value: { status: "accepted", receiptId: "a" } });
  });

  it("não projeta segredo ou texto da falha da confirmação e preserva a revisão anterior", async () => {
    const s = setup();
    const original = await s.grant();
    s.identifyAccount.mockRejectedValueOnce(new Error("synthetic-secret in provider error"));
    expect(await s.authority.rotate(rotation)).toEqual({ status: "refused", reason: "identity_unverified" });
    expect(s.effect).not.toHaveBeenCalled();
    expect(await s.execute(original)).toEqual({ status: "ok", value: { status: "accepted", receiptId: "a" } });
  });

  it("não reutiliza concessão de outra organização com o mesmo ID de conexão e revisão", async () => {
    const s = setup();
    expect(await s.execute(await s.grant(accountB))).toEqual(denied);
    expect(s.effect).not.toHaveBeenCalled();
    expect(await s.execute(await s.grant())).toEqual({ status: "ok", value: { status: "accepted", receiptId: "a" } });
  });

  it("não publica a transição se a autoridade é revogada durante a confirmação", async () => {
    const s = setup();
    const original = await s.grant();
    const delayedIdentity = Promise.withResolvers<string>();
    const probeStarted = Promise.withResolvers<void>();
    s.identifyAccount.mockImplementationOnce(() => {
      probeStarted.resolve();
      return delayedIdentity.promise;
    });
    const pending = s.authority.rotate(rotation);
    await probeStarted.promise;
    s.authorizeRotation.mockResolvedValue(false);
    delayedIdentity.resolve("account-b");

    const outcome = await pending;
    expect(s.authorizeRotation).toHaveBeenCalledTimes(2);
    expect(outcome).toEqual({ status: "refused", reason: "rotation_denied" });
    expect(await s.execute(original)).toEqual({ status: "ok", value: { status: "accepted", receiptId: "a" } });
  });

  it("descarta uma prova de autorização da revisão antiga que retorna após a rotação", async () => {
    const s = setup();
    const oldGrant = await s.grant();
    const oldRead = Promise.withResolvers<Awaited<ReturnType<typeof s.readCapability>>>();
    const readStarted = Promise.withResolvers<void>();
    s.readCapability.mockImplementationOnce(() => {
      readStarted.resolve();
      return oldRead.promise;
    });
    const pending = s.execute(oldGrant);
    await readStarted.promise;
    const rotated = await s.authority.rotate(rotation);
    oldRead.resolve({
      grant: { operation: "execute", target: accountA, reference: "policy-execute" },
      health: { operation: "execute", target: accountA, available: true },
    });

    expect(await pending).toEqual(denied);
    expect(rotated).toEqual({ status: "rotated", revision: 2 });
    expect(s.effect).not.toHaveBeenCalled();
  });

  it("descarta uma sonda concorrente atrasada em vez de suspender a revisão que a sucedeu", async () => {
    const s = setup();
    const lateIdentity = Promise.withResolvers<string>();
    const probeStarted = Promise.withResolvers<void>();
    s.identifyAccount.mockImplementationOnce(() => {
      probeStarted.resolve();
      return lateIdentity.promise;
    });
    const lateRotation = s.authority.rotate(rotation);
    await probeStarted.promise;
    const winner = await s.authority.rotate(rotation);
    lateIdentity.resolve("account-b");

    expect(await lateRotation).toEqual({ status: "refused", reason: "rotation_denied" });
    expect(winner).toEqual({ status: "rotated", revision: 2 });
    expect(await s.execute(await s.grant())).toEqual({ status: "ok", value: { status: "accepted", receiptId: "a" } });
  });
});
