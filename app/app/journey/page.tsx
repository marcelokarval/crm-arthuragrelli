import "@/lib/ui/analytic-journey.css";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { traduzir } from "@/lib/i18n/dicionario";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/server";
import { requireRole } from "@/lib/auth/require-role";
import { AnalyticsWorkspaceClient } from "./_components/analytics/AnalyticsWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function JourneyPage() {
  const access = await requireRole("agent", { resource: "journey_analytics" });
  // O guard fornece org/idioma no sucesso; na negação, autenticação preserva o redirect canônico.
  const user = access.ok ? access.user : await requireAuth();
  const t = (text: string) => traduzir(text, user.idioma);
  return (
    <section data-journey="page" data-journey-route="" className="flex min-h-full flex-col gap-6 bg-bg p-4 text-text md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-2xl font-bold">{t("Jornada de aquisição")}</h1>
          <p className="mt-1 text-sm text-text-muted">
            {t(
              "Observações técnicas de navegação. Identidade de navegador não é pessoa, lead ou contato.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" asChild>
          <Link href="/app/journey/fingerprint/explorer">{t("Explorar contexto 360")}</Link>
        </Button>
        <Button variant="link" asChild>
          <Link href="/app/journey/fingerprint">{t("Contexto da aquisição")}</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/app/journey">{t("Atualizar leitura")}</Link>
        </Button>
        </div>
      </header>
      {access.ok ? (
        <AnalyticsWorkspaceClient
          organizationId={access.org.orgId}
          actorId={access.user.id}
          locale={access.user.idioma}
        />
      ) : (
        <Card role="alert" className="journey-panel p-6">
          {access.response.status === 403
            ? t("Sem acesso a esta análise.")
            : t("Não foi possível carregar a análise.")}
        </Card>
      )}
    </section>
  );
}
