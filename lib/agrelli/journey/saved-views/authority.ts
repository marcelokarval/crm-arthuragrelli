import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { analyticsTimestampSchema } from "../analytics/contract";
import { parseUtcMicroseconds } from "../analytics/time";
import { JOURNEY_ASSISTANT_EXECUTOR, JOURNEY_ASSISTANT_EXECUTOR_VERSION } from "./registry";

const id = z.uuid().toLowerCase();
const identitySchema = z.strictObject({ organization_id: id, actor_id: id, session_id: id });
const issuanceSchema = z.strictObject({
  organization_id: id,
  actor_id: id,
  context_run_id: id,
  turn_id: id,
  expires_at: analyticsTimestampSchema,
});
export type SavedViewRequestIdentity = Readonly<z.infer<typeof identitySchema>>;
export type SavedViewTurnIssuance = z.infer<typeof issuanceSchema>;
export type SavedViewInvocation = Readonly<
  SavedViewRequestIdentity &
    SavedViewTurnIssuance & {
      nonce: string;
      executor: typeof JOURNEY_ASSISTANT_EXECUTOR;
      executor_version: typeof JOURNEY_ASSISTANT_EXECUTOR_VERSION;
    }
>;
/** Implementar no wiring com o store T09 real. Nenhum método recebe JSON do
 * modelo. O adapter deve resolver o contexto e ler emissão existente no servidor. */
export interface SavedViewTrustedTurnIssuer {
  readCurrent(identity: SavedViewRequestIdentity): Promise<unknown>;
  readIssued(
    identity: SavedViewRequestIdentity,
    contextRunId: string,
    turnId: string,
  ): Promise<unknown>;
}
/** Wiring deverá passar awaitAnalyticsOperation(signal, operation) de T09 ou a
 * espera do lifecycle transacional existente. Sem timeout global novo aqui. */
export type SavedViewLogicalWait = <T>(
  signal: AbortSignal,
  operation: () => Promise<T>,
) => Promise<T>;
interface SessionClient {
  auth: {
    getUser(): Promise<{ data: { user: { id: string } | null }; error: unknown }>;
    getClaims(): Promise<{ data: { claims: unknown } | null; error: unknown }>;
  };
}
interface RoleSource {
  ok: true;
  user: { id: string; support?: unknown };
  org: { orgId: string };
}
/** Seam exclusivo de composition-root servidor/testes. Não desserializar fontes. */
export interface SavedViewAuthoritySources {
  role(): Promise<RoleSource | { ok: false; response: { status: number } }>;
  client(): Promise<SessionClient>;
  issuer?: SavedViewTrustedTurnIssuer;
  wait: SavedViewLogicalWait;
  signal: AbortSignal;
  now(): string;
}
class AuthorityError extends Error {
  constructor(readonly code: "forbidden" | "unavailable") {
    super(code);
  }
}
function forbidden(): never {
  throw new AuthorityError("forbidden");
}
const sameIdentity = (a: SavedViewRequestIdentity, b: SavedViewRequestIdentity) =>
  a.organization_id === b.organization_id &&
  a.actor_id === b.actor_id &&
  a.session_id === b.session_id;

/** Objeto copiado, hash ou brand não reconstitui emissão. A WeakMap privada
 * comprova somente emissão nesta instância; fontes confiáveis autenticam ator. */
export function createSavedViewAuthority(sources: SavedViewAuthoritySources) {
  const issued = new WeakMap<object, SavedViewInvocation>();
  let origin: SavedViewRequestIdentity | undefined;
  async function active<T>(operation: () => Promise<T>): Promise<T> {
    sources.signal.throwIfAborted();
    const value = await sources.wait(sources.signal, async () => {
      sources.signal.throwIfAborted();
      return operation();
    });
    sources.signal.throwIfAborted();
    return value;
  }
  async function masked<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      throw error instanceof AuthorityError ? error : new AuthorityError("unavailable");
    }
  }
  async function freshIdentity(): Promise<SavedViewRequestIdentity> {
    const role = await active(() => sources.role());
    if (!role.ok)
      throw new AuthorityError(role.response.status >= 500 ? "unavailable" : "forbidden");
    // Mesmo acompanhamento full não pode emitir autoridade pessoal da Jornada.
    if (role.user.support !== undefined && role.user.support !== null) forbidden();
    const client = await active(() => sources.client());
    const user = await active(() => client.auth.getUser());
    if (user.error || !user.data.user) forbidden();
    const actor = id.safeParse(user.data.user.id),
      roleActor = id.safeParse(role.user.id);
    if (!actor.success || !roleActor.success || actor.data !== roleActor.data) forbidden();
    // Claims só depois do getUser atual; helper authenticatedSessionId não
    // correlaciona sub/ator e portanto não é suficiente para esta fronteira.
    const claims = await active(() => client.auth.getClaims());
    const parsedClaims = z.object({ sub: id, session_id: id }).safeParse(claims.data?.claims);
    if (claims.error || !parsedClaims.success || parsedClaims.data.sub !== actor.data) forbidden();
    const parsed = identitySchema.safeParse({
      organization_id: role.org.orgId,
      actor_id: actor.data,
      session_id: parsedClaims.data.session_id,
    });
    if (!parsed.success) forbidden();
    const current = Object.freeze(parsed.data);
    if (origin && !sameIdentity(origin, current)) forbidden();
    origin ??= current;
    return current;
  }
  function checkIssuance(raw: unknown, identity: SavedViewRequestIdentity) {
    const parsed = issuanceSchema.safeParse(raw);
    if (
      !parsed.success ||
      parsed.data.organization_id !== identity.organization_id ||
      parsed.data.actor_id !== identity.actor_id
    )
      forbidden();
    const now = analyticsTimestampSchema.parse(sources.now());
    if (parseUtcMicroseconds(now) >= parseUtcMicroseconds(parsed.data.expires_at)) forbidden();
    return parsed.data;
  }
  async function issueInvocation(): Promise<SavedViewInvocation> {
    return masked(async () => {
      const identity = await freshIdentity();
      const issuer = sources.issuer;
      if (!issuer) throw new AuthorityError("unavailable");
      const turn = checkIssuance(await active(() => issuer.readCurrent(identity)), identity);
      // Fonte de emissão pode ter esperado IO; revalidar identidade antes de emitir.
      await freshIdentity();
      checkIssuance(turn, identity);
      const invocation = Object.freeze({
        ...identity,
        ...turn,
        nonce: randomUUID(),
        executor: JOURNEY_ASSISTANT_EXECUTOR,
        executor_version: JOURNEY_ASSISTANT_EXECUTOR_VERSION,
      });
      issued.set(invocation, invocation);
      return invocation;
    });
  }
  async function revalidate(invocation: unknown): Promise<SavedViewInvocation> {
    return masked(async () => {
      if (!invocation || typeof invocation !== "object") forbidden();
      const binding = issued.get(invocation);
      if (!binding) forbidden();
      const identity = await freshIdentity();
      if (!sameIdentity(identity, binding)) forbidden();
      const issuer = sources.issuer;
      if (!issuer) throw new AuthorityError("unavailable");
      const turn = checkIssuance(
        await active(() => issuer.readIssued(identity, binding.context_run_id, binding.turn_id)),
        identity,
      );
      if (
        turn.context_run_id !== binding.context_run_id ||
        turn.turn_id !== binding.turn_id ||
        turn.expires_at !== binding.expires_at
      )
        forbidden();
      await freshIdentity();
      checkIssuance(turn, identity);
      return binding;
    });
  }
  return Object.freeze({ issueInvocation, revalidate, freshHuman: () => masked(freshIdentity) });
}
/** Factory canônica, request-only: nenhuma identidade ou fonte de auth no JSON.
 * wait/issuer são dependências obrigatórias do composition-root servidor futuro. */
export function createRequestSavedViewAuthority(options: {
  requestId: string;
  signal: AbortSignal;
  wait: SavedViewLogicalWait;
  issuer?: SavedViewTrustedTurnIssuer;
}) {
  return createSavedViewAuthority({
    role: () =>
      requireRole("agent", {
        requestId: options.requestId,
        resource: "journey_saved_views",
        allowPlatformAdmin: false,
      }),
    client: createClient,
    issuer: options.issuer,
    wait: options.wait,
    signal: options.signal,
    now: () => new Date().toISOString(),
  });
}
