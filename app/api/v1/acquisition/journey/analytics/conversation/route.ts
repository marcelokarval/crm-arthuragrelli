import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { ok, fail } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { awaitAnalyticsOperation } from "@/lib/agrelli/journey/analytics/operation-wait";
import { env } from "@/lib/env";
import { createRequestAnalyticsChannel } from "@/lib/agent-engine/agent/analytics-channel";
import { ANALYTICS_CHANNEL_LIMITS as LIMITS } from "@/lib/agent-engine/agent/analytics-channel-contract";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const requestId = randomUUID(),
    headers = { "Cache-Control": "no-store" };
  const failure = (code: string, status: number) =>
    fail(code, "Não foi possível concluir a conversa analítica.", status, { requestId, headers });
  // Only the installation's configured canonical origin; never request Host or proxy headers.
  let origin: string;
  try {
    origin = new URL(env.NEXT_PUBLIC_APP_URL).origin;
  } catch {
    return failure("unavailable", 503);
  }
  if (request.headers.get("origin") !== origin) return failure("forbidden", 403);
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
  )
    return failure("invalid_query", 415);
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > LIMITS.bodyBytes))
    return failure("limit_exceeded", 413);
  const deadline = AbortSignal.timeout(LIMITS.timeoutMs);
  const signal = AbortSignal.any([request.signal, deadline]);
  let input: unknown;
  try {
    signal.throwIfAborted();
    const reader = request.body?.getReader();
    if (!reader) return failure("invalid_query", 400);
    const cancel = () => {
      void reader.cancel().catch(() => undefined);
    };
    signal.addEventListener("abort", cancel, { once: true });
    try {
      const decoder = new TextDecoder("utf-8", { fatal: true });
      let bytes = 0,
        text = "";
      while (true) {
        signal.throwIfAborted();
        const chunk = await reader.read();
        signal.throwIfAborted();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > LIMITS.bodyBytes) {
          await reader.cancel();
          return failure("limit_exceeded", 413);
        }
        text += decoder.decode(chunk.value, { stream: true });
      }
      input = JSON.parse(text + decoder.decode());
    } finally {
      signal.removeEventListener("abort", cancel);
      reader.releaseLock();
    }
  } catch {
    return failure(signal.aborted ? "unavailable" : "invalid_query", signal.aborted ? 503 : 400);
  }
  try {
    const supportDenied = await awaitAnalyticsOperation(signal, () => requireSupportWrite());
    if (supportDenied)
      return supportDenied.status === 403 ? failure("forbidden", 403) : failure("unavailable", 503);
  } catch {
    return failure("unavailable", 503);
  }
  const result = await createRequestAnalyticsChannel(requestId, signal)(input);
  if (signal.aborted) return failure("unavailable", 503);
  if (result.ok) return ok(result.value, { requestId, headers });
  const status =
    result.code === "forbidden"
      ? 403
      : result.code === "not_found"
        ? 404
        : result.code === "run_expired"
          ? 410
          : result.code === "conversation_conflict"
            ? 409
            : result.code === "rate_limited"
              ? 429
              : ["invalid_query", "content_rejected", "limit_exceeded"].includes(result.code)
                ? 422
                : 503;
  return failure(result.code, status);
}
