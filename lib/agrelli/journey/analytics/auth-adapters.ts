import type { NextResponse } from "next/server";
import { fail } from "@/lib/api/wrappers";
import { requireRole } from "@/lib/auth/require-role";
import { getRequestPool } from "@/lib/agent-engine/db/request-pool";
import {
  ensureRole,
  ensureScope,
  McpAuthError,
  validateBearerToken,
  type McpAuthResult,
} from "@/lib/mcp/auth";
import type { JourneyStorageDependencies } from "./run-store";

export type AnalyticsAuthorize = JourneyStorageDependencies["authorize"];
/** Existing PG pool only. Storage owns the connection lifecycle. */
export function analyticsDependencies(
  authorize: AnalyticsAuthorize,
  signal?: AbortSignal,
): JourneyStorageDependencies {
  return { authorize, signal, connect: () => getRequestPool().connect() };
}
/** Request-scoped; call the canonical session guard again for each operation. */
export function sessionAnalyticsDependencies(requestId: string, signal?: AbortSignal) {
  let denied: NextResponse | null = null;
  const dependencies = analyticsDependencies(async () => {
    denied = null;
    const auth = await requireRole("agent", { requestId, resource: "journey_analytics" });
    if (!auth.ok) {
      denied =
        auth.response.status >= 500
          ? fail("unavailable", "Leitura analítica indisponível.", 503, { requestId })
          : auth.response;
      return null;
    }
    return { organization_id: auth.org.orgId };
  }, signal);
  return { dependencies, denial: () => denied };
}
/** Keep the header solely within the request closure, never in storage or tool input.
 * Both token identity and tenant must stay attached to the originating request. */
export function bearerAnalyticsAuthorizer(
  header: () => string | null,
  origin: McpAuthResult,
): AnalyticsAuthorize {
  return async () => {
    try {
      const current = await validateBearerToken(header());
      ensureScope(current.scopes, "mcp:read");
      ensureRole(current.role, "agent");
      if (
        current.apiTokenId !== origin.apiTokenId ||
        current.organizationId !== origin.organizationId
      )
        return null;
      return { organization_id: current.organizationId };
    } catch (error) {
      if (error instanceof McpAuthError && error.httpStatus < 500) return null;
      throw new Error("unavailable");
    }
  };
}
