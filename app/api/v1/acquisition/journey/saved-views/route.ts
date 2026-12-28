import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { ok, fail } from "@/lib/api/wrappers";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { env } from "@/lib/env";
import {
  createRequestSavedViewHttp,
  savedViewHttpStatus,
} from "@/lib/agrelli/journey/saved-views/http-transport";
import { awaitAnalyticsOperation } from "@/lib/agrelli/journey/analytics/operation-wait";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const requestId = randomUUID(),
    headers = { "Cache-Control": "no-store" };
  const failure = (code: string, status = savedViewHttpStatus(code)) =>
    fail(code, "Não foi possível concluir a operação de visão salva.", status, {
      requestId,
      headers,
    });
  let origin: string;
  try {
    const canonical = new URL(env.NEXT_PUBLIC_APP_URL);
    if (canonical.protocol !== "http:" && canonical.protocol !== "https:")
      return failure("unavailable");
    origin = canonical.origin;
  } catch {
    return failure("unavailable");
  }
  // Every UI POST requires the installation origin, including typed reads.
  if (request.headers.get("origin") !== origin) return failure("forbidden");
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
  )
    return failure("invalid_query", 415);
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > 65_536))
    return failure("limit_exceeded", 413);
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), 60_000);
  const signal = AbortSignal.any([request.signal, deadline.signal]);
  try {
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
          const chunk = await awaitAnalyticsOperation(signal, () => reader.read());
          if (chunk.done) break;
          bytes += chunk.value.byteLength;
          if (bytes > 65_536) {
            await awaitAnalyticsOperation(signal, () => reader.cancel());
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
    const supportDenied = await awaitAnalyticsOperation(signal, () => requireSupportWrite());
    if (supportDenied) return failure(supportDenied.status === 403 ? "forbidden" : "unavailable");
    const result = await awaitAnalyticsOperation(signal, () =>
      createRequestSavedViewHttp(requestId, signal)(input),
    );
    signal.throwIfAborted();
    return result.ok ? ok(result.value, { requestId, headers }) : failure(result.code);
  } catch {
    return failure("unavailable");
  } finally {
    clearTimeout(timer);
  }
}
