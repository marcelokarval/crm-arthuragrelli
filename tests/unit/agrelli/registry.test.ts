import { describe, expect, it, vi } from "vitest";
import { type GoogleFetch } from "@/lib/agenda/google/transport";
import { type CapabilityTarget, type ExecutionRequest } from "@/lib/integrations/core/contracts";
import { createIntegrationRegistry, declareGoogleCalendarV3Read } from "@/lib/integrations/core/registry";

const googleTarget: CapabilityTarget = {
  organizationId: "fixture-org-a",
  connectionId: "fixture-connection",
  provider: "google-calendar",
  providerVersion: "v3",
  accountId: "fixture-account-a",
  resource: "fixture-calendar/a",
  channel: "calendar",
  direction: "inbound",
  version: "1",
};
const alternateTarget: CapabilityTarget = {
  ...googleTarget,
  connectionId: "fixture-alternative",
  provider: "alternate-calendar",
  providerVersion: "v9",
  accountId: "fixture-alternate-account",
  resource: "fixture-alternate-calendar",
};
const lookup = { filter: { eventId: "fixture-event-a" }, cursor: null };
const unavailable = { status: "capability_unavailable" };
const position = "fixture-position-before";

function receiver() {
  const eventId = "fixture-event-a";
  const events = new Map([
    [eventId, {
      id: eventId,
      status: "confirmed",
      etag: "fixture-private-etag",
      summary: "Título sintético restrito",
      description: "Descrição sintética restrita",
      attendees: [{ email: "attendee@example.invalid" }],
    }],
  ]);
  const state = { published: [] as string[], position };
  const transport = vi.fn<GoogleFetch>(async (input, init) => {
    const path = new URL(String(input)).pathname;
    const segments = path.split("/");
    const method = init?.method ?? "GET";
    const key = decodeURIComponent(segments.at(-1) ?? "");
    if (method !== "GET") {
      state.published.push(key);
      state.position = "fixture-position-advanced";
      return Response.json({ id: key });
    }
    if (segments.at(-2) === "events") {
      const event = events.get(key);
      return event ? Response.json(event) : new Response(null, { status: 404 });
    }
    if (segments.at(-2) === "calendars") return Response.json({ id: key });
    return new Response(null, { status: 400 });
  });
  return { events, state, transport };
}

function fixture() {
  const google = receiver();
  const alternateEffects: string[] = [];
  const alternateRead = vi.fn(async () => ({
    items: [{ id: "fixture-alternate-event" }], nextCursor: null, complete: true,
  }));
  const alternateExecute = vi.fn(async (request: ExecutionRequest<null>) => {
    alternateEffects.push(request.idempotencyKey);
    return { status: "accepted" as const, receiptId: "fixture-alternate-receipt" };
  });
  const alternate = {
    connection: alternateTarget,
    bindings: {
      readPage: [{ target: alternateTarget, handle: alternateRead }],
      execute: [{ target: alternateTarget, handle: alternateExecute }],
    },
  };
  const entry = declareGoogleCalendarV3Read(googleTarget, "fixture-google-token-a", google.transport);
  const registry = createIntegrationRegistry([alternate, entry]);
  return { google, alternateEffects, alternateRead, alternateExecute, alternate, entry, registry };
}

describe("Registro de integrações — F3.01", () => {
  it("AC-REGISTRY-1: lê a chave no Calendar v3 declarado e retorna somente a referência", async () => {
    const { registry, google, alternateRead } = fixture();

    await expect(registry.readPage(googleTarget, lookup)).resolves.toEqual({
      status: "ok", value: { items: [{ id: "fixture-event-a" }], nextCursor: null, complete: true },
    });
    expect(google.transport).toHaveBeenCalledExactlyOnceWith(
      "https://www.googleapis.com/calendar/v3/calendars/fixture-calendar%2Fa/events/fixture-event-a",
      expect.objectContaining({ method: "GET", headers: { authorization: "Bearer fixture-google-token-a" } }),
    );
    expect(google.transport.mock.calls[0]?.[1]).not.toHaveProperty("body");
    expect(alternateRead).not.toHaveBeenCalled();
  });

  it("registro e duas leituras da mesma chave não publicam evento nem alteram a posição", async () => {
    const { registry, google, alternateRead, alternateExecute, alternateEffects } = fixture();
    expect(google.transport).not.toHaveBeenCalled();
    expect(alternateRead).not.toHaveBeenCalled();
    expect(alternateExecute).not.toHaveBeenCalled();
    expect(google.state).toEqual({ published: [], position });

    const expected = { status: "ok", value: { items: [{ id: "fixture-event-a" }], nextCursor: null, complete: true } };
    await expect(registry.readPage(googleTarget, lookup)).resolves.toEqual(expected);
    await expect(registry.readPage(googleTarget, lookup)).resolves.toEqual(expected);
    expect(google.state).toEqual({ published: [], position });
    expect(alternateEffects).toEqual([]);
    expect([...google.events.keys()]).toEqual(["fixture-event-a"]);
    expect(google.transport.mock.calls.map(([, init]) => init?.method)).toEqual(["GET", "GET"]);
    expect(alternateRead).not.toHaveBeenCalled();
  });

  it("AC-REGISTRY-2: recusa provedor desconhecido mesmo com o fornecedor de controle utilizável", async () => {
    const { registry, google, alternateRead, alternateExecute } = fixture();
    await expect(registry.readPage({ ...googleTarget, provider: "fornecedor-ausente" }, lookup))
      .resolves.toEqual(unavailable);
    expect(google.transport).not.toHaveBeenCalled();
    expect(alternateRead).not.toHaveBeenCalled();
    expect(alternateExecute).not.toHaveBeenCalled();

    await expect(registry.readPage(alternateTarget, lookup)).resolves.toEqual({
      status: "ok", value: { items: [{ id: "fixture-alternate-event" }], nextCursor: null, complete: true },
    });
    expect(alternateRead).toHaveBeenCalledOnce();
  });

  it.each<[string, Partial<CapabilityTarget>]>([
    ["organização", { organizationId: "fixture-org-b" }],
    ["conexão", { connectionId: "fixture-unregistered-connection" }],
    ["versão do provedor", { providerVersion: "v4" }],
    ["conta", { accountId: "fixture-account-b" }],
    ["recurso", { resource: "fixture-calendar/b" }],
    ["canal", { channel: "fixture-another-channel" }],
    ["direção", { direction: "outbound" }],
    ["versão da capacidade", { version: "v3" }],
  ])("recusa divergência de %s antes do transporte", async (_label, change) => {
    const { registry, google, alternateRead } = fixture();
    await expect(registry.readPage({ ...googleTarget, ...change }, lookup)).resolves.toEqual(unavailable);
    expect(google.transport).not.toHaveBeenCalled();
    expect(alternateRead).not.toHaveBeenCalled();
  });

  it("separa conexões de organizações diferentes mesmo quando compartilham o identificador", async () => {
    const { entry, google } = fixture();
    const secondTarget = {
      ...googleTarget, organizationId: "fixture-org-b", accountId: "fixture-account-b", resource: "fixture-calendar-b",
    };
    const second = receiver();
    const registry = createIntegrationRegistry([
      entry, declareGoogleCalendarV3Read(secondTarget, "fixture-google-token-b", second.transport),
    ]);

    await expect(registry.readPage(secondTarget, lookup)).resolves.toMatchObject({ status: "ok" });
    expect(second.transport).toHaveBeenCalledExactlyOnceWith(
      "https://www.googleapis.com/calendar/v3/calendars/fixture-calendar-b/events/fixture-event-a",
      expect.objectContaining({ headers: { authorization: "Bearer fixture-google-token-b" } }),
    );
    expect(google.transport).not.toHaveBeenCalled();
  });

  it.each(["conexão duplicada", "provedor divergente na mesma conexão"])("recusa vínculo ambíguo: %s", async (kind) => {
    const { google, alternate, alternateRead, entry } = fixture();
    const competing = kind === "conexão duplicada"
      ? entry
      : { ...alternate, connection: { ...alternate.connection, connectionId: googleTarget.connectionId } };
    const registry = createIntegrationRegistry([competing, entry]);

    await expect(registry.readPage(googleTarget, lookup)).resolves.toEqual(unavailable);
    expect(google.transport).not.toHaveBeenCalled();
    expect(alternateRead).not.toHaveBeenCalled();
  });

  it("não ativa preparação, execução ou reconciliação pelo registro de uma leitura", async () => {
    const { registry, google, alternateExecute, alternateEffects } = fixture();
    const reference = { intentId: "fixture-intent", revision: "r1", audience: "internal" };
    const execution: ExecutionRequest<null> = {
      descriptor: { ...reference, content: null, digest: "fixture-digest", target: googleTarget, preparationVersion: "1" },
      grant: "fixture-grant", idempotencyKey: "fixture-effect", reservation: "fixture-reservation",
    };
    await expect(registry.prepare(googleTarget, { ...reference, intent: null })).resolves.toEqual(unavailable);
    await expect(registry.execute(googleTarget, execution)).resolves.toEqual(unavailable);
    await expect(registry.reconcile(googleTarget, reference)).resolves.toEqual(unavailable);
    expect(google.transport).not.toHaveBeenCalled();
    expect(alternateExecute).not.toHaveBeenCalled();
    expect(google.state).toEqual({ published: [], position });
    expect(alternateEffects).toEqual([]);
  });

  it("não executa handler com alvo de outra conexão incluído numa declaração", async () => {
    const { alternate, alternateRead, google } = fixture();
    const registry = createIntegrationRegistry([{ connection: googleTarget, bindings: alternate.bindings }]);
    await expect(registry.readPage(alternateTarget, lookup)).resolves.toEqual(unavailable);
    expect(alternateRead).not.toHaveBeenCalled();
    expect(google.transport).not.toHaveBeenCalled();
  });

  it("preserva a ausência confirmada pelo GET do próprio calendário, sem trocar de provedor", async () => {
    const { registry, google, alternateRead } = fixture();
    await expect(registry.readPage(googleTarget, { filter: { eventId: "fixture-absent" }, cursor: null }))
      .resolves.toEqual({ status: "ok", value: { items: [], nextCursor: null, complete: true } });
    expect(google.transport.mock.calls.map(([url, init]) => [url, init?.method])).toEqual([
      ["https://www.googleapis.com/calendar/v3/calendars/fixture-calendar%2Fa/events/fixture-absent", "GET"],
      ["https://www.googleapis.com/calendar/v3/calendars/fixture-calendar%2Fa", "GET"],
    ]);
    expect(alternateRead).not.toHaveBeenCalled();
  });

  it("recusa cursor de sincronização e segmento de caminho inválido antes de consultar", async () => {
    const { registry, google, alternateRead } = fixture();
    await expect(registry.readPage(googleTarget, { ...lookup, cursor: "fixture-sync-position" })).rejects.toThrow();
    await expect(registry.readPage(googleTarget, { filter: { eventId: ".." }, cursor: null })).rejects.toThrow();
    expect(google.transport).not.toHaveBeenCalled();
    expect(alternateRead).not.toHaveBeenCalled();
  });

  it("exige injeção explícita do transporte em vez de recorrer ao fetch global", () => {
    expect(() => Reflect.apply(declareGoogleCalendarV3Read, undefined, [googleTarget, "fixture-token"]))
      .toThrow(TypeError);
  });
});
