import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api/wrappers";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import {
  parseFingerprint360Params,
  readFingerprint360Report,
} from "@/lib/agrelli/fingerprint/360/report";

export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const requestId = randomUUID();
  const auth = await requireRole("agent", { requestId, resource: "fingerprint_360_report" });
  if (!auth.ok) return auth.response;
  const query = parseFingerprint360Params(request.nextUrl.searchParams);
  if (!query.success)
    return fail("validation_failed", "Filtros ou período inválidos.", 400, { requestId });
  try {
    return ok(await readFingerprint360Report(await createClient(), auth.org.orgId, query.data), {
      requestId,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return fail("service_unavailable", "Leitura 360 indisponível.", 503, { requestId });
  }
}
