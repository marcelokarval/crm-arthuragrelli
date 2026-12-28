import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { ok, fail } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { awaitAnalyticsOperation } from "@/lib/agrelli/journey/analytics/operation-wait";
import { analyticsHttpStatus } from "@/lib/agrelli/journey/analytics/transport";
import { sessionAnalyticsDependencies } from "@/lib/agrelli/journey/analytics/auth-adapters";
import { dispatchJourneyRead } from "@/lib/agrelli/journey/analytics/standard-questions-transport";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** POST transports all typed read operations without serializing the query in URLs. */
export async function POST(request: NextRequest) {
  const requestId = randomUUID();
  const headers = { "Cache-Control": "no-store" };
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null && (!/^\d+$/.test(contentLength) || Number(contentLength) > 65_536))
    return fail("limit_exceeded", "Consulta excede o limite.", 422, { requestId, headers });
  let input: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error("invalid_query");
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0,
      text = "";
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > 65_536) {
          await reader.cancel();
          throw new Error("limit_exceeded");
        }
        text += decoder.decode(chunk.value, { stream: true });
      }
      text += decoder.decode();
    } finally {
      reader.releaseLock();
    }
    input = JSON.parse(text);
  } catch (error) {
    const oversized = error instanceof Error && error.message === "limit_exceeded";
    return fail(
      oversized ? "limit_exceeded" : "invalid_query",
      "Consulta inválida.",
      oversized ? 422 : 400,
      { requestId, headers },
    );
  }
  const failure = (code: "forbidden" | "unavailable") =>
    fail(code, "Não foi possível concluir a leitura analítica.", analyticsHttpStatus(code), {
      requestId,
      headers,
    });
  try {
    const supportDenied = await awaitAnalyticsOperation(request.signal, () => requireSupportWrite());
    request.signal.throwIfAborted();
    if (supportDenied) return failure(supportDenied.status === 403 ? "forbidden" : "unavailable");
  } catch {
    return failure("unavailable");
  }
  const session = sessionAnalyticsDependencies(requestId, request.signal);
  const result = await dispatchJourneyRead(input, session.dependencies);
  const denied = session.denial();
  if (denied) {
    denied.headers.set("Cache-Control", "no-store");
    return denied;
  }
  return result.ok
    ? ok(result.value, { requestId, headers })
    : fail(
        result.code,
        "Não foi possível concluir a leitura analítica.",
        analyticsHttpStatus(result.code),
        {
          requestId,
          headers,
          ...("reason" in result ? { details: { reason: result.reason } } : {}),
        },
      );
}
