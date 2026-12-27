import { lstatSync, realpathSync } from "node:fs";
import type { Socket } from "node:net";
import { dirname, isAbsolute, normalize } from "node:path";
import { z } from "zod";

export const identifier = z.string().min(1).max(256).refine((value) => value.trim() === value);
export const credentialSchema = z.string().min(1).max(2048);
export const frameBytesSchema = z.number().int().min(256).max(1024 * 1024);
export const positiveLimit = z.number().int().positive().max(2_147_483_647);
const version = z.literal(1);

export const authenticationFrame = z.strictObject({ version, type: z.literal("authenticate"), credential: credentialSchema });
export const authenticationReply = z.strictObject({ version, type: z.literal("authenticated"), allowed: z.boolean() });

const request = { version, requestId: identifier, deadlineMs: z.number().int().positive() };
export const requestFrame = z.discriminatedUnion("type", [
  z.strictObject({ ...request, type: z.literal("execute"), operation: identifier, input: z.json(),
    idempotencyKey: identifier.optional(), expectedRevision: identifier.optional() }),
  z.strictObject({ ...request, type: z.literal("lookupReceipt"), key: identifier }),
]);

export const resultFrame = z.strictObject({ version, type: z.literal("result"), result: z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("ok"), requestId: identifier, data: z.json(), revision: z.string(), receipt: z.string().optional() }),
  z.strictObject({ status: z.literal("refused"), requestId: identifier, code: z.enum(["denied", "invalid", "conflict", "unavailable"]) }),
  z.strictObject({ status: z.literal("uncertain"), requestId: identifier }),
  z.strictObject({ status: z.literal("pending"), requestId: identifier }),
]) });

// O diretório é provisionado pelo chamador confiável, nunca pelo protocolo.
export function requirePrivateSocketDirectory(path: string) {
  const parent = dirname(path);
  if (!isAbsolute(path) || path !== normalize(path) || path.includes("\0") || realpathSync(parent) !== parent) {
    throw new Error("Endereço IPC inválido");
  }
  const info = lstatSync(parent);
  if (!info.isDirectory() || (info.mode & 0o777) !== 0o700 || info.uid !== process.getuid?.()) {
    throw new Error("Diretório IPC indisponível");
  }
}

// Delimitar antes de decodificar. O buffer parcial nunca cresce além do limite;
// um frame grande ou UTF-8 inválido encerra somente a conexão que o recebeu.
export function receiveFrames(socket: Socket, limit: number, receive: (value: unknown) => void) {
  const utf8 = new TextDecoder("utf-8", { fatal: true });
  let partial = Buffer.alloc(0);
  socket.on("error", () => socket.destroy());
  socket.on("data", (chunk: Buffer) => {
    try {
      let start = 0;
      while (start < chunk.length && !socket.destroyed) {
        const newline = chunk.indexOf(0x0a, start);
        const end = newline < 0 ? chunk.length : newline;
        if (partial.length + end - start >= limit) { socket.destroy(); return; }
        const bytes = chunk.subarray(start, end);
        if (newline < 0) {
          partial = Buffer.concat([partial, bytes]);
          return;
        }
        const value: unknown = JSON.parse(utf8.decode(partial.length ? Buffer.concat([partial, bytes]) : bytes));
        partial = Buffer.alloc(0);
        start = newline + 1;
        receive(value);
      }
    } catch {
      socket.destroy();
    }
  });
}

export function sendFrame(socket: Socket, limit: number, frame: unknown): boolean {
  if (socket.destroyed || !socket.writable) return false;
  try {
    const message = `${JSON.stringify(frame)}\n`;
    if (Buffer.byteLength(message) + socket.writableLength <= limit) {
      socket.write(message);
      return true;
    }
  } catch { /* Não propagar dados do frame nem erros do socket. */ }
  return false;
}
