export interface IntegrationScope {
  readonly organizationId: string;
  readonly connectionId: string;
  readonly provider: string;
  readonly providerVersion: string;
  readonly accountId: string;
  readonly resource: string;
  readonly channel: string;
  readonly direction: "inbound" | "outbound";
}

export interface CapabilityTarget extends IntegrationScope {
  /** Versão do contrato desta operação, independente da versão da API. */
  readonly version: string;
}

export type CapabilityResult<T> =
  | { status: "ok"; value: T }
  | { status: "capability_unavailable" };

export interface ReadPageRequest<Filter> {
  filter: Filter;
  cursor: string | null;
}

export interface ReadPageResult<Item> {
  items: readonly Item[];
  nextCursor: string | null;
  complete: boolean;
}

interface IntentReference {
  readonly intentId: string;
  readonly revision: string;
  readonly audience: string;
}

export interface PreparationRequest<Intent> extends IntentReference {
  readonly intent: Intent;
}

interface Preview<Content> {
  readonly content: Content;
  readonly digest: string;
}

export interface PreparedDescriptor<Content> extends IntentReference, Preview<Content> {
  readonly target: IntegrationScope;
  readonly preparationVersion: string;
}

export interface ExecutionRequest<Content> {
  readonly descriptor: PreparedDescriptor<Content>;
  readonly grant: string;
  readonly idempotencyKey: string;
  readonly reservation: string;
}

export type ExecutionResult =
  | { status: "accepted"; receiptId: string }
  | { status: "refused"; reason: string }
  | { status: "uncertain"; receiptId: string };

export interface ReconciliationRequest {
  readonly intentId: string;
  readonly receiptId?: string;
  readonly externalId?: string;
}

export type ReconciliationResult =
  | { status: "confirmed"; receiptId: string }
  | { status: "not_performed"; evidenceRef: string }
  | { status: "inconclusive"; nextStep: string };

interface CapabilityBinding<Input, Output> {
  readonly target: CapabilityTarget;
  readonly handle: (input: Input) => Promise<Output>;
}

export interface IntegrationBindings<Filter, Item, Intent, Content> {
  readonly readPage?: readonly CapabilityBinding<ReadPageRequest<Filter>, ReadPageResult<Item>>[];
  readonly prepare?: readonly CapabilityBinding<PreparationRequest<Intent>, Preview<Content>>[];
  readonly execute?: readonly CapabilityBinding<ExecutionRequest<Content>, ExecutionResult>[];
  readonly reconcile?: readonly CapabilityBinding<ReconciliationRequest, ReconciliationResult>[];
}

function sameScope(left: IntegrationScope, right: IntegrationScope): boolean {
  return (
    left.organizationId === right.organizationId &&
    left.connectionId === right.connectionId &&
    left.provider === right.provider &&
    left.providerVersion === right.providerVersion &&
    left.accountId === right.accountId &&
    left.resource === right.resource &&
    left.channel === right.channel &&
    left.direction === right.direction
  );
}

function select<Input, Output>(
  bindings: readonly CapabilityBinding<Input, Output>[] | undefined,
  requested: CapabilityTarget,
) {
  const matches = bindings?.filter(({ target }) =>
    target.version === requested.version && sameScope(target, requested),
  );
  return matches?.length === 1 ? matches[0] : undefined;
}

/**
 * Porta interna composta por handlers confiáveis. O serviço resolve o vínculo
 * e a autoridade pelo contexto autenticado; o executor revalida a concessão,
 * a revisão, o digest e a reserva antes de qualquer efeito.
 */
export function createIntegrationInterface<Filter, Item, Intent, Content>(
  bindings: IntegrationBindings<Filter, Item, Intent, Content>,
) {
  return {
    async readPage(
      target: CapabilityTarget,
      input: ReadPageRequest<Filter>,
    ): Promise<CapabilityResult<ReadPageResult<Item>>> {
      const binding = select(bindings.readPage, target);
      if (!binding) return { status: "capability_unavailable" };
      return { status: "ok", value: await binding.handle(input) };
    },

    async prepare(
      target: CapabilityTarget,
      input: PreparationRequest<Intent>,
    ): Promise<CapabilityResult<PreparedDescriptor<Content>>> {
      const binding = select(bindings.prepare, target);
      if (!binding) return { status: "capability_unavailable" };
      const {
        organizationId, connectionId, provider, providerVersion, accountId,
        resource, channel, direction, version,
      } = binding.target;
      const { intentId, revision, audience } = input;
      const { digest, content } = await binding.handle(input);

      return {
        status: "ok",
        value: {
          target: { organizationId, connectionId, provider, providerVersion, accountId, resource, channel, direction },
          preparationVersion: version,
          intentId,
          revision,
          audience,
          digest,
          content,
        },
      };
    },

    async execute(
      target: CapabilityTarget,
      input: ExecutionRequest<Content>,
    ): Promise<CapabilityResult<ExecutionResult>> {
      const binding = select(bindings.execute, target);
      if (!binding) return { status: "capability_unavailable" };
      if (!sameScope(binding.target, input.descriptor.target)) {
        return { status: "ok", value: { status: "refused", reason: "descriptor_target_mismatch" } };
      }
      return { status: "ok", value: await binding.handle(input) };
    },

    async reconcile(
      target: CapabilityTarget,
      input: ReconciliationRequest,
    ): Promise<CapabilityResult<ReconciliationResult>> {
      const binding = select(bindings.reconcile, target);
      if (!binding) return { status: "capability_unavailable" };
      return { status: "ok", value: await binding.handle(input) };
    },
  };
}
