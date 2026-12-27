import { describe, expect, it, vi } from "vitest";
import { createCapabilityRegistry } from "@/lib/integrations/core/capabilities";
import { type CapabilityTarget, type ExecutionRequest } from "@/lib/integrations/core/contracts";

const target: CapabilityTarget = {
  organizationId: "fixture-org-a",
  connectionId: "fixture-connection",
  provider: "fixture-provider",
  providerVersion: "v3",
  accountId: "fixture-account",
  resource: "fixture-resource",
  channel: "fixture-channel",
  direction: "outbound",
  version: "1",
};
const intent = { intentId: "fixture-intent", revision: "r1", audience: "fixture-audience", intent: null };
const execution: ExecutionRequest<null> = {
  descriptor: { ...intent, target, preparationVersion: "1", digest: "fixture-digest", content: null },
  grant: "fixture-send-grant",
  idempotencyKey: "fixture-send",
  reservation: "fixture-reservation",
};
const lookup = { filter: null, cursor: null };
const page = { items: [{ id: "fixture-item" }], nextCursor: null, complete: true };
const refused = { status: "ok", value: { status: "refused", reason: "capability_denied" } };
const unavailable = { status: "capability_unavailable" };

const compose = createCapabilityRegistry<null, { id: string }, null, null>;
type ReadCurrent = Parameters<typeof compose>[1];

function fixture() {
  const read = vi.fn(async () => page);
  const effects = { published: [] as string[], position: "before" };
  const send = vi.fn(async (request: ExecutionRequest<null>) => {
    effects.published.push(request.idempotencyKey);
    effects.position = "after";
    return { status: "accepted" as const, receiptId: "fixture-receipt" };
  });
  const prepare = vi.fn(async () => ({ digest: "fixture-digest", content: null }));
  const reconcile = vi.fn(async () => ({ status: "confirmed" as const, receiptId: "fixture-receipt" }));

  function allowed<Operation extends "readPage" | "prepare" | "execute" | "reconcile">(
    operation: Operation, reference: string,
  ) {
    return { grant: { operation, target, reference }, health: { operation, target, available: true } };
  }
  const states = {
    readPage: allowed("readPage", "fixture-read-grant"),
    prepare: allowed("prepare", "fixture-prepare-grant"),
    execute: allowed("execute", execution.grant),
    reconcile: allowed("reconcile", "fixture-reconcile-grant"),
  };
  const registration = {
    connection: target,
    bindings: {
      readPage: [{ target, handle: read }],
      prepare: [{ target, handle: prepare }],
      execute: [{ target, handle: send }],
      reconcile: [{ target, handle: reconcile }],
    },
  };
  const { registry, offer } = compose([registration], async (operation) => states[operation]);
  return { registry, offer, states, read, prepare, send, reconcile, effects, registration };
}

describe("BR-CAPACIDADES — F3.03", () => {
  it("AC-CAPACIDADES-1: suspende só a oferta de escrita e mantém a consulta na porta", async () => {
    const { states, offer, registry, read, send } = fixture();
    states.execute.health.available = false;

    expect(await offer(target)).toEqual(["readPage", "prepare", "reconcile"]);
    expect(read).not.toHaveBeenCalled();
    await expect(registry.readPage(target, lookup)).resolves.toEqual({ status: "ok", value: page });
    expect(read).toHaveBeenCalledExactlyOnceWith(lookup);
    expect(send).not.toHaveBeenCalled();
  });

  it("R2 oferta: mantém todas as operações no alvo inicial durante a consulta de autoridade", async () => {
    const { registration, states, read, send } = fixture();
    const otherTarget = { ...target, resource: "fixture-other-resource", channel: "fixture-other-channel", version: "2" };
    const otherSend = vi.fn(async () => ({ status: "accepted" as const, receiptId: "fixture-other-receipt" }));
    const otherGrant = "fixture-other-grant";
    const entered = Promise.withResolvers<void>();
    const resume = Promise.withResolvers<void>();
    const { registry, offer } = compose([{
      connection: target,
      bindings: {
        readPage: registration.bindings.readPage,
        execute: [...registration.bindings.execute, { target: otherTarget, handle: otherSend }],
      },
    }], async (operation, bindingTarget) => {
      if (operation === "readPage") {
        entered.resolve();
        await resume.promise;
        return states.readPage;
      }
      if (bindingTarget.resource === otherTarget.resource) {
        return {
          grant: { operation, target: otherTarget, reference: otherGrant },
          health: { operation, target: otherTarget, available: true },
        };
      }
      return { ...states.execute, health: { ...states.execute.health, available: false } };
    });

    const requested = { ...target };
    const pending = offer(requested);
    await entered.promise;
    Object.assign(requested, otherTarget);
    resume.resolve();

    await expect(pending).resolves.toEqual(["readPage"]);
    await expect(offer(otherTarget)).resolves.toEqual(["execute"]);
    expect(read).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
    expect(otherSend).not.toHaveBeenCalled();
    await expect(registry.readPage(target, lookup)).resolves.toEqual({ status: "ok", value: page });
    await expect(registry.execute(target, execution)).resolves.toEqual(refused);
    expect(send).not.toHaveBeenCalled();

    const otherRequest = { ...execution, grant: otherGrant, descriptor: { ...execution.descriptor, target: otherTarget } };
    await expect(registry.execute(otherTarget, otherRequest)).resolves.toEqual({
      status: "ok", value: { status: "accepted", receiptId: "fixture-other-receipt" },
    });
    expect(otherSend).toHaveBeenCalledExactlyOnceWith(otherRequest);
  });

  it("AC-CAPACIDADES-2: veta a chamada direta com oferta antiga após suspender a escrita", async () => {
    const { states, offer, registry, send, effects } = fixture();
    expect(await offer(target)).toContain("execute");
    states.execute.health.available = false;

    await expect(registry.execute(target, execution)).resolves.toEqual(refused);
    expect(send).not.toHaveBeenCalled();
    expect(effects).toEqual({ published: [], position: "before" });
  });

  it("AC-CAPACIDADES-2: a concessão atual substitui a referência da oferta antiga", async () => {
    const { states, offer, registry, send, effects } = fixture();
    expect(await offer(target)).toContain("execute");
    states.execute.grant.reference = "fixture-new-grant";

    await expect(registry.execute(target, execution)).resolves.toEqual(refused);
    expect(send).not.toHaveBeenCalled();
    expect(effects).toEqual({ published: [], position: "before" });

    const current = { ...execution, grant: "fixture-new-grant" };
    await expect(registry.execute(target, current)).resolves.toEqual({
      status: "ok", value: { status: "accepted", receiptId: "fixture-receipt" },
    });
    expect(send).toHaveBeenCalledExactlyOnceWith(current);
    expect(effects).toEqual({ published: ["fixture-send"], position: "after" });
  });

  it.each<[string, Partial<CapabilityTarget>]>([
    ["organização", { organizationId: "fixture-org-b" }],
    ["conexão", { connectionId: "fixture-neighbor" }],
    ["provedor", { provider: "fixture-other-provider" }],
    ["versão da API", { providerVersion: "v4" }],
    ["conta", { accountId: "fixture-other-account" }],
    ["recurso", { resource: "fixture-other-resource" }],
    ["canal", { channel: "fixture-other-channel" }],
    ["direção", { direction: "inbound" }],
    ["versão da capacidade", { version: "2" }],
  ])("distingue indisponibilidade de veto por divergência de %s", async (_field, difference) => {
    const { states, offer, registry, send } = fixture();
    const differentTarget = { ...target, ...difference };

    expect(await offer(differentTarget)).toEqual([]);
    await expect(registry.execute(differentTarget, execution)).resolves.toEqual(unavailable);

    states.execute.grant.target = differentTarget;
    expect(await offer(target)).not.toContain("execute");
    await expect(registry.execute(target, execution)).resolves.toEqual(refused);

    states.execute.grant.target = target;
    states.execute.health.target = differentTarget;
    expect(await offer(target)).not.toContain("execute");
    await expect(registry.execute(target, execution)).resolves.toEqual(refused);
    expect(send).not.toHaveBeenCalled();
  });

  it("não oferece nem usa uma operação com duas declarações idênticas", async () => {
    const { registration, states, send } = fixture();
    const duplicated = { ...registration, bindings: { execute: [...registration.bindings.execute, ...registration.bindings.execute] } };
    const { offer, registry } = compose([duplicated], async () => states.execute);

    expect(await offer(target)).toEqual([]);
    await expect(registry.execute(target, execution)).resolves.toEqual(unavailable);
    expect(send).not.toHaveBeenCalled();
  });

  it.each(["idêntico", "com outro provedor e sem bindings"])(
    "R1 catálogo: registro %s ambiguíza somente a conexão da própria organização",
    async (kind) => {
      const { registration, send, read } = fixture();
      const duplicate = kind === "idêntico" ? registration : {
        connection: { ...target, provider: "fixture-contrasting-provider" }, bindings: {},
      };
      const otherTarget = { ...target, organizationId: "fixture-org-b" };
      const otherSend = vi.fn(async () => ({ status: "accepted" as const, receiptId: "fixture-other-receipt" }));
      const otherRegistration = {
        connection: otherTarget,
        bindings: { execute: [{ target: otherTarget, handle: otherSend }] },
      };
      const readCurrent: ReadCurrent = async (operation, boundTarget) => ({
        grant: { operation, target: boundTarget, reference: execution.grant },
        health: { operation, target: boundTarget, available: true },
      });
      const { registry, offer } = compose([registration, duplicate, otherRegistration], readCurrent);

      await expect(registry.execute(target, execution)).resolves.toEqual(unavailable);
      await expect(registry.readPage(target, lookup)).resolves.toEqual(unavailable);
      expect(send).not.toHaveBeenCalled();
      expect(read).not.toHaveBeenCalled();
      expect(await offer(target)).toEqual([]);

      expect(await offer(otherTarget)).toEqual(["execute"]);
      expect(otherSend).not.toHaveBeenCalled();
      const otherRequest = { ...execution, descriptor: { ...execution.descriptor, target: otherTarget } };
      await expect(registry.execute(otherTarget, otherRequest)).resolves.toEqual({
        status: "ok", value: { status: "accepted", receiptId: "fixture-other-receipt" },
      });
      expect(otherSend).toHaveBeenCalledExactlyOnceWith(otherRequest);
      expect(send).not.toHaveBeenCalled();
    },
  );

  it.each(["alteração interna", "substituição do descritor"])(
    "R1 vínculo: preserva a entrada conferida durante %s na revalidação",
    async (kind) => {
      const { registration, states, send } = fixture();
      const entered = Promise.withResolvers<void>();
      const resume = Promise.withResolvers<void>();
      const { registry } = compose([registration], async (operation) => {
        entered.resolve();
        await resume.promise;
        return states[operation];
      });
      const descriptor = { ...execution.descriptor, target: { ...target } };
      const request = { ...execution, descriptor };
      const pending = registry.execute(target, request);
      await entered.promise;
      expect(send).not.toHaveBeenCalled();
      if (kind === "alteração interna") {
        descriptor.target.resource = "fixture-other-resource";
        descriptor.audience = "fixture-other-audience";
      } else {
        request.descriptor = { ...descriptor, target: { ...target, organizationId: "fixture-org-b" } };
      }
      request.idempotencyKey = "fixture-other-key";
      resume.resolve();

      await expect(pending).resolves.toEqual({ status: "ok", value: { status: "accepted", receiptId: "fixture-receipt" } });
      expect(send).toHaveBeenCalledExactlyOnceWith(execution);
    },
  );

  it("R1 vínculo: a referência de concessão conferida continua sendo a da chamada", async () => {
    const { registration, states, send, effects } = fixture();
    const entered = Promise.withResolvers<void>();
    const resume = Promise.withResolvers<void>();
    const { registry } = compose([registration], async (operation) => {
      entered.resolve();
      await resume.promise;
      return states[operation];
    });
    const request = { ...execution, grant: "fixture-stale-grant" };
    const pending = registry.execute(target, request);
    await entered.promise;
    request.grant = execution.grant;
    resume.resolve();

    await expect(pending).resolves.toEqual(refused);
    expect(send).not.toHaveBeenCalled();
    expect(effects).toEqual({ published: [], position: "before" });
  });

  it("não usa uma prova de leitura como concessão nem como saúde de execução", async () => {
    const { registration, states, send } = fixture();
    let borrowed: "grant" | "health" = "grant";
    const { offer, registry } = compose([registration], async (operation) =>
      operation === "execute" ? { ...states.execute, [borrowed]: states.readPage[borrowed] } : states[operation],
    );

    expect(await offer(target)).not.toContain("execute");
    await expect(registry.execute(target, execution)).resolves.toEqual(refused);

    borrowed = "health";
    expect(await offer(target)).not.toContain("execute");
    await expect(registry.execute(target, execution)).resolves.toEqual(refused);
    expect(send).not.toHaveBeenCalled();
  });

  it("não anuncia binding de outra conexão em uma declaração inconsistente", async () => {
    const { registration, states, send } = fixture();
    const differentConnection = { ...registration, connection: { ...target, accountId: "fixture-account-b" } };
    const { offer, registry } = compose([differentConnection], async (operation) => states[operation]);

    expect(await offer(target)).toEqual([]);
    await expect(registry.execute(target, execution)).resolves.toEqual(unavailable);
    expect(send).not.toHaveBeenCalled();
  });

  it("nega quando não consegue obter o estado atual, sem expor a falha da fonte", async () => {
    const { registration, send } = fixture();
    const { offer, registry } = compose([registration], async () => {
      throw new Error("detalhe interno sintético da fonte");
    });

    expect(await offer(target)).toEqual([]);
    await expect(registry.execute(target, execution)).resolves.toEqual(refused);
    expect(send).not.toHaveBeenCalled();
  });

  it("mantém as operações sem envio independentes e revalida seus próprios bindings", async () => {
    const { states, registry, read, prepare, reconcile, send } = fixture();
    states.readPage.health.available = false;
    states.reconcile.health.available = false;

    await expect(registry.readPage(target, lookup)).rejects.toThrow("capability_denied");
    await expect(registry.reconcile(target, { intentId: intent.intentId })).rejects.toThrow("capability_denied");
    await expect(registry.prepare(target, intent)).resolves.toMatchObject({ status: "ok", value: { digest: "fixture-digest" } });
    expect(prepare).toHaveBeenCalledExactlyOnceWith(intent);
    expect(read).not.toHaveBeenCalled();
    expect(reconcile).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
