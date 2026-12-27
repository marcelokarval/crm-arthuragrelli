import { randomUUID } from "node:crypto";
import { createConnection, type Socket } from "node:net";
import type { z } from "zod";
import type { DataResult, ReceiptResult, RequestContext } from "../contracts/database";
import { authenticationReply, credentialSchema, frameBytesSchema, positiveLimit, receiveFrames,
  requestFrame, requirePrivateSocketDirectory, resultFrame, sendFrame } from "./transport";

type Options = Readonly<{
  socketPath: string;
  credential: string;
  operations: Readonly<Record<string, "read" | "mutation">>;
  limits: { frameBytes: number; inFlight: number };
}>;
type Deadline = Pick<RequestContext, "deadlineMs">;
type MutationOptions = Deadline & Pick<RequestContext, "idempotencyKey" | "expectedRevision">;
type Request = z.output<typeof requestFrame>;
type Authentication = "accepted" | "denied" | "unavailable";
type Connection = {
  socket: Socket;
  authenticated: Promise<Authentication>;
  pending: Map<string, (result?: ReceiptResult) => void>;
};

const maxTimerMs = 2_147_483_647;

export function createDataClient(options: Options) {
  const bytes = frameBytesSchema.parse(options.limits.frameBytes);
  const capacity = positiveLimit.parse(options.limits.inFlight);
  const credential = credentialSchema.parse(options.credential);
  const kinds = new Map(Object.entries(options.operations));
  const socketPath = options.socketPath;
  let active: Connection | undefined;
  let closed = false;
  let calls = 0;

  function connect(deadlineMs: number): Connection {
    requirePrivateSocketDirectory(socketPath);
    const socket = createConnection(socketPath);
    const auth = Promise.withResolvers<Authentication>();
    const link: Connection = { socket, authenticated: auth.promise, pending: new Map() };
    let accepted = false;
    const timer = setTimeout(() => socket.destroy(), Math.min(maxTimerMs, deadlineMs - Date.now()));

    socket.once("close", () => {
      clearTimeout(timer);
      if (active === link) active = undefined;
      auth.resolve("unavailable");
      for (const finish of link.pending.values()) finish();
    });
    socket.once("connect", () => {
      if (!sendFrame(socket, bytes, { version: 1, type: "authenticate", credential })) socket.destroy();
    });
    receiveFrames(socket, bytes, (value) => {
      if (!accepted) {
        const reply = authenticationReply.safeParse(value);
        if (!reply.success) { socket.destroy(); return; }
        clearTimeout(timer);
        accepted = reply.data.allowed;
        auth.resolve(accepted ? "accepted" : "denied");
        if (!accepted) socket.destroy();
        return;
      }
      const reply = resultFrame.safeParse(value);
      if (!reply.success) { socket.destroy(); return; }
      const result = reply.data.result;
      link.pending.get(result.requestId)?.(result);
    });
    return link;
  }

  async function exchange(request: Request, kind: "read" | "mutation" | "receipt"): Promise<ReceiptResult> {
    const { requestId, deadlineMs } = request;
    const refused = (code: "denied" | "unavailable"): DataResult => ({ status: "refused", code, requestId });
    const unavailable = (): ReceiptResult => kind === "receipt" ? { status: "pending", requestId } : refused("unavailable");
    if (closed || calls >= capacity || Date.now() >= deadlineMs) return unavailable();
    let link: Connection;
    try { link = active ??= connect(deadlineMs); }
    catch { return unavailable(); }

    calls++;
    try {
      const expired = Promise.withResolvers<Authentication>();
      const authenticationTimer = setTimeout(() => expired.resolve("unavailable"), Math.min(maxTimerMs, deadlineMs - Date.now()));
      const authenticated = await Promise.race([link.authenticated, expired.promise]);
      clearTimeout(authenticationTimer);
      if (authenticated === "denied") return refused("denied");
      if (authenticated !== "accepted" || link.socket.destroyed || Date.now() >= deadlineMs) return unavailable();

      return await new Promise<ReceiptResult>((accept) => {
        const timer = setTimeout(() => finish(), Math.min(maxTimerMs, deadlineMs - Date.now()));
        function finish(result?: ReceiptResult) {
          clearTimeout(timer);
          link.pending.delete(requestId);
          if (result && Date.now() < deadlineMs && (kind === "receipt" || result.status !== "pending")) accept(result);
          else accept(kind === "mutation" ? { status: "uncertain", requestId } : unavailable());
        }
        link.pending.set(requestId, finish);
        if (!sendFrame(link.socket, bytes, request)) {
          clearTimeout(timer);
          link.pending.delete(requestId);
          accept(unavailable());
        }
      });
    } finally { calls--; }
  }

  return {
    async execute(operation: string, input: unknown, context: MutationOptions): Promise<DataResult> {
      const requestId = randomUUID();
      const invalid = { status: "refused", requestId, code: "invalid" } as const;
      const kind = kinds.get(operation);
      if (!kind || (kind === "mutation" && !context.idempotencyKey)) return invalid;
      let parsed: ReturnType<typeof requestFrame.safeParse>;
      try {
        parsed = requestFrame.safeParse({ version: 1, type: "execute", requestId, operation, input,
          deadlineMs: context.deadlineMs, idempotencyKey: context.idempotencyKey, expectedRevision: context.expectedRevision });
      } catch { return invalid; }
      if (!parsed.success) return invalid;
      const result = await exchange(parsed.data, kind);
      return result.status === "pending" ? { status: "refused", requestId, code: "unavailable" } : result;
    },
    async lookupReceipt(key: string, context: Deadline): Promise<ReceiptResult> {
      const requestId = randomUUID();
      const parsed = requestFrame.safeParse({ version: 1, type: "lookupReceipt", requestId, key, deadlineMs: context.deadlineMs });
      return parsed.success ? exchange(parsed.data, "receipt") : { status: "refused", requestId, code: "invalid" };
    },
    close() {
      closed = true;
      active?.socket.destroy();
    },
  };
}
