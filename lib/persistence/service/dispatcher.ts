import { AsyncLocalStorage } from "node:async_hooks";
import { createServer, type Socket } from "node:net";
import { z } from "zod";
import type { DataPort, ReceiptResult, RequestContext } from "../contracts/database";
import { DataServiceError } from "../contracts/errors";
import { authenticationFrame, frameBytesSchema, identifier, positiveLimit, receiveFrames,
  requestFrame, requirePrivateSocketDirectory, sendFrame } from "../client/transport";

type Session = Readonly<Pick<RequestContext, "actorId" | "organizationId" | "purpose"> & { sessionId: string }>;
const limitsSchema = z.strictObject({ frameBytes: frameBytesSchema, inFlight: positiveLimit,
  connections: positiveLimit, requestMs: positiveLimit });

export type DataTransportOptions = Readonly<{
  socketPath: string;
  limits: z.input<typeof limitsSchema>;
  resolveSession: (credential: string) => Session | undefined;
  authorizeResource: (session: Session, operation: string, resource: string) => boolean;
}>;

type Catalog = Readonly<Record<string, { kind: "read" | "mutation" }>>;
export type AuthorizeDataResource = (context: RequestContext, operation: string, resource: string,
  rule?: () => boolean) => boolean;

type Invocation = {
  context: RequestContext;
  currentSession: () => Session | undefined;
  checks: Array<(session: Session) => boolean>;
};

export function createDataAuthority(policy: DataTransportOptions["authorizeResource"]) {
  if (typeof policy !== "function") throw new DataServiceError("invalid_config");
  // O contexto validado pela porta é copiado. A associação com a sessão segue
  // a execução assíncrona, não o contexto copiável nem o ID enviado no frame.
  const calls = new AsyncLocalStorage<Invocation>();
  const authorize: AuthorizeDataResource = (context, operation, resource, rule) => {
    const call = calls.getStore();
    if (!call) return false;
    const expected = call.context;
    if (context.requestId !== expected.requestId || context.actorId !== expected.actorId ||
        context.organizationId !== expected.organizationId || context.purpose !== expected.purpose) return false;

    const check = (session: Session) => {
      try { return policy(session, operation, resource) === true && (!rule || rule() === true); }
      catch { return false; }
    };
    const session = call.currentSession();
    if (!session || !check(session)) return false;
    call.checks.push(check);
    return true;
  };
  return { authorize, run: <T>(call: Invocation, work: () => T) => calls.run(call, work) };
}

export async function listenDataPort(port: DataPort, catalog: Catalog, options: DataTransportOptions,
  authority: ReturnType<typeof createDataAuthority>) {
  const limits = limitsSchema.parse(options.limits);
  requirePrivateSocketDirectory(options.socketPath);
  const operations = new Map(Object.entries(catalog).map(([name, operation]) => [name, operation.kind]));
  const sockets = new Set<Socket>();
  const running = new Set<Promise<void>>();
  let closing: Promise<void> | undefined;

  function resolve(credential: string) {
    const session = options.resolveSession(credential);
    return session ? { ...session } : undefined;
  }

  const server = createServer((socket) => {
    if (closing || sockets.size >= limits.connections) { socket.destroy(); return; }
    sockets.add(socket);
    const authenticationDeadline = setTimeout(() => socket.destroy(), limits.requestMs);
    socket.once("close", () => {
      clearTimeout(authenticationDeadline);
      sockets.delete(socket);
    });
    const outstanding = new Set<string>();
    let binding: { credential: string; session: Session } | undefined;

    function currentSession() {
      if (!binding) return undefined;
      const session = resolve(binding.credential);
      const original = binding.session;
      return session && session.sessionId === original.sessionId && session.actorId === original.actorId &&
        session.organizationId === original.organizationId && session.purpose === original.purpose ? session : undefined;
    }

    function reply(result: ReceiptResult) {
      if (!sendFrame(socket, limits.frameBytes, { version: 1, type: "result", result })) socket.destroy();
    }

    receiveFrames(socket, limits.frameBytes, (value) => {
      if (socket.writableEnded) return;
      if (!binding) {
        const auth = authenticationFrame.safeParse(value);
        if (!auth.success) { socket.destroy(); return; }
        const session = resolve(auth.data.credential);
        if (session) binding = { credential: auth.data.credential, session };
        clearTimeout(authenticationDeadline);
        if (!sendFrame(socket, limits.frameBytes, { version: 1, type: "authenticated", allowed: !!session })) {
          socket.destroy();
        } else if (!session) {
          socket.end();
        }
        return;
      }

      const parsed = requestFrame.safeParse(value);
      if (!parsed.success) {
        const id = identifier.safeParse(value && typeof value === "object" && "requestId" in value ? value.requestId : undefined);
        if (id.success && !outstanding.has(id.data)) reply({ status: "refused", requestId: id.data, code: "invalid" });
        else socket.destroy();
        return;
      }
      const request = parsed.data;
      const { requestId } = request;
      if (outstanding.has(requestId)) { socket.destroy(); return; }
      const scope = currentSession();
      const lookup = request.type === "lookupReceipt";
      const kind = lookup ? undefined : operations.get(request.operation);
      const refused = (code: "denied" | "invalid" | "unavailable"): ReceiptResult => ({ status: "refused", requestId, code });
      if (!scope) { reply(refused("denied")); return; }
      if (!lookup && (!kind || (kind === "mutation" && !request.idempotencyKey))) { reply(refused("invalid")); return; }

      const deadlineMs = Math.min(request.deadlineMs, Date.now() + limits.requestMs);
      if (Date.now() >= deadlineMs || running.size >= limits.inFlight) { reply(refused("unavailable")); return; }

      const context: RequestContext = {
        version: 1, requestId, deadlineMs, actorId: scope.actorId, organizationId: scope.organizationId,
        purpose: scope.purpose, idempotencyKey: lookup ? request.key : request.idempotencyKey,
        expectedRevision: lookup ? undefined : request.expectedRevision,
      };
      const lost = (): ReceiptResult => lookup ? { status: "pending", requestId }
        : kind === "mutation" ? { status: "uncertain", requestId } : refused("unavailable");
      outstanding.add(requestId);
      const work = Promise.resolve().then(async () => {
        if (!currentSession()) { reply(refused("denied")); return; }
        if (socket.destroyed || Date.now() >= deadlineMs) { reply(refused("unavailable")); return; }
        const call: Invocation = { context, currentSession, checks: [] };
        let result: ReceiptResult;
        try {
          result = await authority.run(call, () => lookup ? port.lookupReceipt(request.key, context)
            : port.execute(request.operation, request.input, context));
        } catch (error) {
          result = error instanceof DataServiceError && error.code === "invalid_request" ? refused("invalid") : lost();
        }
        if (result.requestId !== requestId || Date.now() >= deadlineMs) { reply(lost()); return; }

        const session = currentSession();
        const revealsResource = result.status === "ok" || (result.status === "refused" && result.code === "conflict");
        if (!session || (revealsResource && (!call.checks.length || !call.checks.every((check) => check(session))))) {
          // Uma recusa comprovada sem efeito continua recusada. Depois de um
          // possível commit, ocultar o resultado não equivale a negar execução.
          const mayHaveCommitted = kind === "mutation" && result.status !== "refused";
          reply(lookup || mayHaveCommitted ? lost() : refused("denied"));
          return;
        }
        reply(result);
      }).catch(() => { socket.destroy(); }).finally(() => {
        outstanding.delete(requestId);
        running.delete(work);
      });
      running.add(work);
    });
  });

  await new Promise<void>((accept, reject) => {
    server.once("error", reject);
    server.listen(options.socketPath, () => {
      server.off("error", reject);
      accept();
    });
  });

  return {
    close() {
      closing ??= (async () => {
        const stopped = new Promise<void>((accept, reject) => {
          server.close((error) => { if (error) reject(error); else accept(); });
        });
        for (const socket of sockets) socket.destroy();
        try { await stopped; }
        finally { await Promise.allSettled(running); }
      })();
      return closing;
    },
  };
}
