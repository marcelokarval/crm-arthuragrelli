/** Seleção de apresentação; nunca concede acesso ou modifica guards. */
export type VisualMode = "legacy" | "analytic-pilot" | "analytic-tenant";
export type ResolvedVisualMode = "legacy" | "analytic";

/**
 * Recebe o pathname do App Router (sem query/hash), também durante SSR.
 * Rota indisponível conserva o legado. O shell não usa efeito pós-paint nem
 * headers do proxy para escolher o primeiro visual. Rewrites de Inbox exigem
 * prova integrada de concordância antes de ativar o piloto nesse ambiente.
 */
export function resolveVisualMode(
  mode: VisualMode,
  pathname: string | null,
): ResolvedVisualMode {
  if (pathname === null || mode === "legacy") return "legacy";
  if (mode === "analytic-tenant") {
    return pathname === "/app" || pathname.startsWith("/app/") ? "analytic" : "legacy";
  }
  return pathname === "/app/inbox" || pathname.startsWith("/app/inbox/")
    ? "analytic"
    : "legacy";
}
