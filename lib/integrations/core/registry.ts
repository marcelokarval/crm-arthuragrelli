import { googleTransport, type GoogleFetch } from "@/lib/agenda/google/transport";
import {
  createIntegrationInterface,
  type CapabilityTarget,
  type IntegrationBindings,
  type IntegrationScope,
  type ReadPageRequest,
} from "./contracts";

type Connection = Pick<IntegrationScope,
  "organizationId" | "connectionId" | "provider" | "providerVersion" | "accountId"
>;

interface ConnectionRegistration<Filter, Item, Intent, Content> {
  readonly connection: Connection;
  readonly bindings: IntegrationBindings<Filter, Item, Intent, Content>;
}

/** Catálogo interno composto pelo serviço que já resolveu a conexão confiável. */
export function createIntegrationRegistry<Filter, Item, Intent, Content>(
  registrations: readonly ConnectionRegistration<Filter, Item, Intent, Content>[],
) {
  const connections = new Map<string, ConnectionRegistration<Filter, Item, Intent, Content> | null>();
  for (const registration of registrations) {
    const { organizationId, connectionId } = registration.connection;
    const key = JSON.stringify([organizationId, connectionId]);
    // Dois vínculos para a mesma conexão deixam sua identidade ambígua.
    connections.set(key, connections.has(key) ? null : registration);
  }

  function collect<Input, Output>(
    select: (bindings: IntegrationBindings<Filter, Item, Intent, Content>) => readonly {
      readonly target: CapabilityTarget;
      readonly handle: (input: Input) => Promise<Output>;
    }[] | undefined,
  ) {
    const collected = [];
    for (const registration of connections.values()) {
      if (!registration) continue;
      const { connection, bindings } = registration;
      for (const { target, handle } of select(bindings) ?? []) {
        if (target.organizationId === connection.organizationId &&
            target.connectionId === connection.connectionId &&
            target.provider === connection.provider &&
            target.providerVersion === connection.providerVersion &&
            target.accountId === connection.accountId) {
          collected.push({ target: { ...target }, handle });
        }
      }
    }
    return collected;
  }

  return createIntegrationInterface<Filter, Item, Intent, Content>({
    readPage: collect((bindings) => bindings.readPage),
    prepare: collect((bindings) => bindings.prepare),
    execute: collect((bindings) => bindings.execute),
    reconcile: collect((bindings) => bindings.reconcile),
  });
}

/** Consulta pontual: a chave do evento não é um cursor de sincronização. */
export function declareGoogleCalendarV3Read(
  { organizationId, connectionId, accountId, resource }: Pick<IntegrationScope,
    "organizationId" | "connectionId" | "accountId" | "resource"
  >,
  accessToken: string,
  transport: GoogleFetch,
) {
  if (typeof transport !== "function") throw new TypeError("O transporte Google deve ser injetado.");
  const connection = { organizationId, connectionId, provider: "google-calendar", providerVersion: "v3", accountId };
  const target = { ...connection, resource, channel: "calendar", direction: "inbound", version: "1" } satisfies CapabilityTarget;
  const calendar = googleTransport(accessToken, transport);

  return {
    connection,
    bindings: {
      readPage: [{
        target,
        async handle({ filter, cursor }: ReadPageRequest<{ eventId: string }>) {
          if (cursor !== null) throw new TypeError("A consulta pontual não aceita cursor de sincronização.");
          const eventId = filter?.eventId;
          if (!isPathSegment(eventId) || !isPathSegment(resource)) {
            throw new TypeError("A consulta exige chaves válidas de calendário e evento.");
          }
          const event = await calendar.get(resource, eventId);
          // O transporte valida a identidade. A porta retorna só a referência.
          return { items: event === null ? [] : [{ id: eventId }], nextCursor: null, complete: true };
        },
      }],
    },
  };
}

function isPathSegment(value: unknown): value is string {
  // encodeURIComponent, usado no transporte, não escapa pontos isolados.
  return typeof value === "string" && value.trim() !== "" && value !== "." && value !== "..";
}
