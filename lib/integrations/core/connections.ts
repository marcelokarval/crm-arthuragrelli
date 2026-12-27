import { createHash } from "node:crypto";
import type { createCapabilityRegistry } from "./capabilities";
import type { CapabilityTarget } from "./contracts";

type ReadCurrent = Parameters<typeof createCapabilityRegistry>[1];
type Operation = Parameters<ReadCurrent>[0];
type Connection = Pick<CapabilityTarget, "organizationId" | "connectionId" | "provider" | "providerVersion" | "accountId">;

interface CredentialRevision {
  readonly reference: string;
  readonly revision: number;
}

interface RotationRequest {
  readonly target: CapabilityTarget;
  readonly operation: Operation;
  readonly credential: CredentialRevision;
}

interface ConnectionAuthority {
  readonly connection: Connection;
  readonly credential: CredentialRevision;
  // Fonte confiável: autoriza o principal para a operação, o alvo e a referência exatos.
  readonly authorizeRotation: (request: RotationRequest) => Promise<boolean>;
  readonly resolveSecret: (target: CapabilityTarget, credential: CredentialRevision) => Promise<string | undefined>;
  readonly identifyAccount: (target: CapabilityTarget, secret: string) => Promise<string | undefined>;
  readonly readCapability: (
    operation: Operation, target: CapabilityTarget, credential: CredentialRevision,
  ) => ReturnType<ReadCurrent>;
}

type RotationResult =
  | { status: "rotated"; revision: number }
  | { status: "suspended"; revision: number; reason: "account_mismatch" }
  | { status: "refused"; reason: "rotation_denied" | "identity_unverified" };

function connectionKey({ organizationId, connectionId, provider, providerVersion, accountId }: Connection) {
  return JSON.stringify([organizationId, connectionId, provider, providerVersion, accountId]);
}

function snapshotTarget(target: CapabilityTarget): CapabilityTarget {
  const { organizationId, connectionId, provider, providerVersion, accountId, resource, channel, direction, version } = target;
  return Object.freeze({ organizationId, connectionId, provider, providerVersion, accountId, resource, channel, direction, version });
}

/** Fornece estado vigente ao registry F3.03. O vínculo não é editável pela rotação. */
export function createConnectionAuthority({
  connection, credential, authorizeRotation, resolveSecret, identifyAccount, readCapability,
}: ConnectionAuthority) {
  const key = connectionKey(connection);
  const accountId = connection.accountId;
  let current: { credential: CredentialRevision; suspended: boolean } = {
    credential: Object.freeze({ reference: credential.reference, revision: credential.revision }),
    suspended: false,
  };

  async function canRotate(request: RotationRequest): Promise<boolean> {
    try {
      return await authorizeRotation(request) === true;
    } catch {
      return false;
    }
  }

  const readCurrent: ReadCurrent = async (operation, requestedTarget) => {
    const target = snapshotTarget(requestedTarget);
    const before = current;
    if (before.suspended || connectionKey(target) !== key) return undefined;

    const state = await readCapability(operation, target, before.credential);
    const grant = state?.grant;
    if (current !== before || !grant || typeof grant.reference !== "string" || grant.reference.trim() === "") {
      return undefined;
    }

    // A referência da concessão é distinta por alvo, operação e revisão da
    // credencial, mesmo se a fonte devolver a mesma referência de política.
    const { resource, channel, direction, version } = target;
    const reference = createHash("sha256").update(JSON.stringify([
      key, resource, channel, direction, version, operation, before.credential.revision, grant.reference,
    ])).digest("hex");
    return { grant: { operation: grant.operation, target: grant.target, reference }, health: state.health };
  };

  return {
    readCurrent,
    async rotate(request: RotationRequest): Promise<RotationResult> {
      const before = current;
      const target = snapshotTarget(request.target);
      const { reference, revision } = request.credential;
      const candidate = Object.freeze({ reference, revision });
      const attempt = Object.freeze({ target, operation: request.operation, credential: candidate });
      const denied = { status: "refused", reason: "rotation_denied" } as const;
      if (before.suspended || connectionKey(target) !== key || typeof reference !== "string" ||
          !reference.trim() || !Number.isSafeInteger(revision) || revision <= before.credential.revision) {
        return denied;
      }
      if (!(await canRotate(attempt)) || current !== before) return denied;

      let observed: string | undefined;
      try {
        const secret = await resolveSecret(target, candidate);
        if (current !== before) return denied;
        if (typeof secret === "string" && secret.trim()) observed = await identifyAccount(target, secret);
      } catch {
        // Não propagar erros do resolvedor nem do receptor de identidade.
        return { status: "refused", reason: "identity_unverified" };
      }
      if (typeof observed !== "string" || !observed.trim()) return { status: "refused", reason: "identity_unverified" };
      if (current !== before || !(await canRotate(attempt)) || current !== before) return denied;

      if (observed !== accountId) {
        current = { credential: before.credential, suspended: true };
        return { status: "suspended", revision: before.credential.revision, reason: "account_mismatch" };
      }
      current = { credential: candidate, suspended: false };
      return { status: "rotated", revision };
    },
  };
}
