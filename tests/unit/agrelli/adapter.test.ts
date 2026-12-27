import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createSourceAdapter, type SourceTranslation } from "@/lib/integrations/core/adapter";
import type { CapabilityTarget, IntegrationBindings } from "@/lib/integrations/core/contracts";
import { createIntegrationRegistry } from "@/lib/integrations/core/registry";

const target = {
  organizationId: "org-fixture",
  connectionId: "connection-fixture",
  provider: "fixture-provider",
  providerVersion: "v3",
  accountId: "account-fixture",
  resource: "events-fixture",
  channel: "calendar",
  direction: "inbound",
  version: "1",
} satisfies CapabilityTarget;

const event = {
  event_id: "event-fixture",
  revision: 2,
  occurred_at: "2026-12-15T12:00:00Z",
};

const sourceShape = {
  event_id: z.string().min(1),
  revision: z.int().positive(),
  occurred_at: z.iso.datetime(),
};

const provenance = { ...target, sourceVersion: "event.v1", translationVersion: "fixture-event.v2" };
const expectedFact = {
  externalId: "event-fixture",
  revision: 2,
  occurredAt: "2026-12-15T12:00:00Z",
};

function fixture(dto: unknown) {
  const receiver = vi.fn(async () => dto);
  const map = vi.fn((source: typeof event) => ({
    externalId: source.event_id,
    revision: source.revision,
    occurredAt: source.occurred_at,
  }));
  type Item = SourceTranslation<ReturnType<typeof map>>;
  const translate = createSourceAdapter(target, {
    sourceVersion: "event.v1",
    translationVersion: "fixture-event.v2",
    shape: sourceShape,
    map,
  });
  const bindings: IntegrationBindings<null, Item, never, never> = {
    readPage: [{
      target,
      async handle() {
        const item = translate(await receiver());
        return { items: [item], nextCursor: null, complete: item.status === "fact" };
      },
    }],
  };
  const registry = createIntegrationRegistry([{ connection: target, bindings }]);
  const consumed: { facts: Item[]; position: number } = { facts: [], position: 0 };

  async function read(requested: CapabilityTarget = target) {
    const result = await registry.readPage(requested, { filter: null, cursor: null });
    if (result.status === "ok") {
      for (const item of result.value.items) {
        if (item.status !== "fact") continue;
        consumed.facts.push(item);
        consumed.position += 1;
      }
    }
    return result;
  }

  return { read, receiver, map, consumed };
}

describe("BR-ADAPTER pela porta real do registry", () => {
  it("AC-ADAPTER-1 preserva fato e versões e remove campos novos antes do mapper", async () => {
    const control = fixture(event);
    const withExtra = fixture({
      ...event,
      future_field: "valor-sintético-não-projetado",
      organizationId: "org-do-corpo",
      translationVersion: "versão-do-corpo",
    });

    const controlResult = await control.read();
    expect(await withExtra.read()).toStrictEqual(controlResult);
    expect(withExtra.consumed.facts).toStrictEqual([{ status: "fact", provenance, fact: expectedFact }]);
    expect(withExtra.map.mock.calls).toStrictEqual([[event]]);
  });

  it.each([
    ["ausente", { revision: 2, occurred_at: event.occurred_at }],
    ["inválido", { ...event, event_id: { diagnostic: "valor-sintético-restrito" } }],
  ])("AC-ADAPTER-2 quarentena campo obrigatório %s sem tradução nem fato", async (_case, dto) => {
    const { read, receiver, map, consumed } = fixture({ ...dto, private_field: "detalhe-sintético" });

    expect(await read()).toStrictEqual({
      status: "ok",
      value: {
        items: [{ status: "quarantined", provenance, reason: "invalid_source_dto" }],
        nextCursor: null,
        complete: false,
      },
    });
    expect(receiver).toHaveBeenCalledTimes(1);
    expect(map).not.toHaveBeenCalled();
    expect(consumed).toStrictEqual({ facts: [], position: 0 });
  });

  it("AC-ADAPTER-2 controle válido traduz e entrega o fato ao consumidor", async () => {
    const { read, receiver, map, consumed } = fixture(event);
    const fact = { status: "fact", provenance, fact: expectedFact };

    expect(await read()).toStrictEqual({
      status: "ok",
      value: { items: [fact], nextCursor: null, complete: true },
    });
    expect(receiver).toHaveBeenCalledTimes(1);
    expect(map.mock.calls).toStrictEqual([[event]]);
    expect(consumed).toStrictEqual({ facts: [fact], position: 1 });
  });

  it.each([
    ["do fornecedor", { ...target, providerVersion: "v4" }],
    ["da capacidade", { ...target, version: "2" }],
  ])("recusa versão divergente %s antes de receber, sem fallback", async (_case, requested) => {
    const { read, receiver, map, consumed } = fixture(event);

    expect(await read(requested)).toStrictEqual({ status: "capability_unavailable" });
    expect(receiver).not.toHaveBeenCalled();
    expect(map).not.toHaveBeenCalled();
    expect(consumed).toStrictEqual({ facts: [], position: 0 });
  });
});
