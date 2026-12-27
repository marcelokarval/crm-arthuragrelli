import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api/wrappers";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { fingerprintQuery, readFingerprintReport } from "@/lib/agrelli/fingerprint/report";

export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const requestId = randomUUID();
  const auth = await requireRole("agent", { requestId, resource: "fingerprint_report" });
  if (!auth.ok) return auth.response;
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const query = fingerprintQuery.safeParse({ ...params, ...(params.limit === undefined ? {} : { limit: Number(params.limit) }) });
  if (!query.success) return fail("validation_error", "Período ou limite inválido.", 400, { requestId });
  try {
    return ok(await readFingerprintReport(await createClient(), auth.org.orgId, query.data), {
      requestId, headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return fail("fingerprint_report_unavailable", "Leitura de aquisição indisponível.", 503, { requestId });
  }
}
