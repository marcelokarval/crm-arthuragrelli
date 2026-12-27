import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnalyticsErrorCode } from "@/lib/agrelli/journey/analytics/contract";
import type { Translate } from "./types";

const messages: Record<AnalyticsErrorCode, string> = {
  invalid_query: "A consulta precisa ser revisada.",
  forbidden: "Sem acesso a esta análise.",
  not_found: "A análise não está disponível.",
  run_expired: "Esta análise expirou. Execute uma nova consulta.",
  cursor_expired: "A página de evidência expirou. Abra a seleção novamente.",
  invalid_cursor: "A página de evidência não está disponível.",
  limit_exceeded: "A consulta excedeu o limite permitido.",
  unavailable: "Não foi possível carregar a análise.",
};
export function AnalyticsError({ code, t }: { code: AnalyticsErrorCode; t: Translate }) {
  return (
    <p role="alert" className="text-sm text-text-muted">
      {t(messages[code])}
    </p>
  );
}
export function AnalyticsStates({
  status,
  code,
  t,
  retry,
  busy = false,
}: {
  status: "loading" | "empty" | "denied" | "run_expired" | "error";
  code?: AnalyticsErrorCode;
  t: Translate;
  retry?: () => void;
  busy?: boolean;
}) {
  if (status === "loading")
    return (
      <section aria-busy="true" aria-label={t("Carregando análise")} className="space-y-4">
        <p role="status">{t("Carregando análise")}</p>
        <Skeleton className="h-96 w-full" />
      </section>
    );
  return (
    <section className="rounded-lg border border-border bg-surface p-6">
      {status === "empty" ? (
        <p role="status">{t("Nenhum episódio neste recorte.")}</p>
      ) : (
        <AnalyticsError
          code={
            status === "denied"
              ? "forbidden"
              : status === "run_expired"
                ? "run_expired"
                : (code ?? "unavailable")
          }
          t={t}
        />
      )}
      {retry && status !== "denied" && (
        <Button
          type="button"
          variant="secondary"
          className="mt-4"
          disabled={busy}
          aria-busy={busy}
          onClick={retry}
        >
          {t(status === "run_expired" ? "Nova consulta" : "Tentar novamente")}
        </Button>
      )}
    </section>
  );
}
