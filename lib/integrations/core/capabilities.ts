import type { CapabilityTarget, ExecutionResult, IntegrationBindings, IntegrationScope } from "./contracts";
import { createIntegrationRegistry } from "./registry";

const operations = ["readPage", "prepare", "execute", "reconcile"] as const;
type Operation = (typeof operations)[number];
type Connection = Pick<CapabilityTarget, "organizationId" | "connectionId" | "provider" | "providerVersion" | "accountId">;
type Registration<Filter, Item, Intent, Content> =
  Parameters<typeof createIntegrationRegistry<Filter, Item, Intent, Content>>[0][number];

interface OperationEvidence {
  readonly operation: Operation;
  readonly target: CapabilityTarget;
}

interface CurrentCapabilityState {
  readonly grant?: OperationEvidence & { readonly reference: string };
  readonly health?: OperationEvidence & { readonly available: boolean };
}

type ReadCurrentState = (operation: Operation, target: CapabilityTarget) => Promise<CurrentCapabilityState | undefined>;

interface Binding<Input, Output> {
  readonly target: CapabilityTarget;
  readonly handle: (input: Input) => Promise<Output>;
}

function sameConnection(left: Connection, right: Connection): boolean {
  return left.organizationId === right.organizationId && left.connectionId === right.connectionId &&
    left.provider === right.provider && left.providerVersion === right.providerVersion && left.accountId === right.accountId;
}

function sameScope(left: IntegrationScope, right: IntegrationScope): boolean {
  return sameConnection(left, right) && left.resource === right.resource && left.channel === right.channel &&
    left.direction === right.direction;
}

function sameTarget(left: CapabilityTarget, right: CapabilityTarget): boolean {
  return sameScope(left, right) && left.version === right.version;
}

function createCapabilityBindings<Filter, Item, Intent, Content>(
  registration: Registration<Filter, Item, Intent, Content>,
  readCurrent: ReadCurrentState,
) {
  const connection = Object.freeze({ ...registration.connection });

  async function currentGrant(operation: Operation, target: CapabilityTarget): Promise<string | undefined> {
    let state: CurrentCapabilityState | undefined;
    try {
      state = await readCurrent(operation, target);
    } catch {
      // Sem evidência atual da fonte, a operação não está autorizada.
      return undefined;
    }
    const grant = state?.grant;
    const health = state?.health;
    if (!grant || grant.operation !== operation || !sameTarget(grant.target, target) ||
        typeof grant.reference !== "string" || grant.reference.trim() === "" ||
        health?.available !== true || health.operation !== operation || !sameTarget(health.target, target)) {
      return undefined;
    }
    return grant.reference;
  }

  function bind<Input, Output>(
    declarations: readonly Binding<Input, Output>[] | undefined,
    protect: (declaration: Binding<Input, Output>) => Binding<Input, Output>["handle"],
  ) {
    return declarations?.filter(({ target }) => sameConnection(target, connection)).map(({ target, handle }) => {
      const boundTarget = Object.freeze({ ...target });
      return { target: boundTarget, handle: protect({ target: boundTarget, handle }) };
    });
  }

  function bindObservation<Input, Output>(
    operation: Exclude<Operation, "execute">,
    declarations: readonly Binding<Input, Output>[] | undefined,
  ) {
    return bind(declarations, ({ target, handle }) => async (input) => {
      // A porta não prevê recusa tipada para as operações sem efeito de envio.
      if (await currentGrant(operation, target) === undefined) throw new Error("capability_denied");
      return handle(input);
    });
  }

  const declared = registration.bindings;
  const bindings: IntegrationBindings<Filter, Item, Intent, Content> = {
    readPage: bindObservation("readPage", declared.readPage),
    prepare: bindObservation("prepare", declared.prepare),
    reconcile: bindObservation("reconcile", declared.reconcile),
    execute: bind(declared.execute, ({ target, handle }) => async (input): Promise<ExecutionResult> => {
      // A espera pela fonte de autoridade não deve alterar o vínculo da execução.
      const { descriptor: { target: requestedTarget, ...descriptor }, ...request } = input;
      const requestTarget = { ...requestedTarget };
      if (!sameScope(target, requestTarget)) {
        return { status: "refused", reason: "descriptor_target_mismatch" };
      }
      const grant = await currentGrant("execute", target);
      if (grant === undefined || grant !== request.grant) {
        return { status: "refused", reason: "capability_denied" };
      }
      return handle({ ...request, descriptor: { ...descriptor, target: requestTarget } });
    }),
  };

  return {
    registration: { connection, bindings },
    async offer(target: CapabilityTarget): Promise<readonly Operation[]> {
      const offered: Operation[] = [];
      for (const operation of operations) {
        const matches = bindings[operation]?.filter((binding) => sameTarget(binding.target, target));
        const match = matches?.length === 1 ? matches[0] : undefined;
        if (match && await currentGrant(operation, match.target) !== undefined) offered.push(operation);
      }
      return offered;
    },
  };
}

function connectionKey({ organizationId, connectionId }: Connection): string {
  return JSON.stringify([organizationId, connectionId]);
}

/** Compõe uma única oferta e porta para o catálogo e o principal resolvidos pelo serviço. */
export function createCapabilityRegistry<Filter, Item, Intent, Content>(
  registrations: readonly Registration<Filter, Item, Intent, Content>[],
  readCurrent: ReadCurrentState,
) {
  const protect = (entry: Registration<Filter, Item, Intent, Content>) => createCapabilityBindings(entry, readCurrent);
  const effective = new Map<string, ReturnType<typeof protect> | null>();
  for (const entry of registrations) {
    const key = connectionKey(entry.connection);
    // F3.01 invalida a conexão inteira, mesmo se a outra declaração não tiver bindings.
    effective.set(key, effective.has(key) ? null : protect(entry));
  }

  const admitted = [...effective.values()].filter((entry) => entry !== null);
  const registry = createIntegrationRegistry(admitted.map(({ registration }) => registration));
  return {
    registry,
    async offer(target: CapabilityTarget): Promise<readonly Operation[]> {
      const { organizationId, connectionId, provider, providerVersion, accountId, resource, channel, direction, version } = target;
      const requested = { organizationId, connectionId, provider, providerVersion, accountId, resource, channel, direction, version };
      return effective.get(connectionKey(requested))?.offer(requested) ?? [];
    },
  };
}
