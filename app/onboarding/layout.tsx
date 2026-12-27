import { redirect } from "next/navigation";

import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { loadOnboardingState } from "@/app/actions/onboarding/_shared";
import { Stepper } from "./_components/Stepper";
import { OutrasOrganizacoes } from "./_components/OutrasOrganizacoes";
import { SkipToEnd } from "./_components/SkipToEnd";
import { LogotipoAnalitico } from "@/components/branding/MarcaAnalitica";
import { apresentarMarcaAnalitica } from "@/lib/branding/analitica";
import { marcaDaInstalacao } from "@/lib/branding/instalacao";
import { resolverMarcaDaOrganizacao } from "@/lib/branding/organizacao";
import { createClient } from "@/lib/supabase/server";
import { cssDaMarcaAnalitica } from "@/lib/branding/css";
import { logger } from "@/lib/logger";
import { passosVisiveis } from "@/lib/onboarding/passos";
import { env } from "@/lib/env";
import { IdiomaProvider } from "@/lib/i18n/IdiomaProvider";
import "./analytic-onboarding.css";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  // Acompanhamento observa a organização incompleta no shell com saída explícita.
  if (user.support) redirect("/app/inbox");
  // Sem organização o onboarding não tem o que mostrar — mas mandar para
  // `/login` fechava o círculo: quem entrasse de novo voltaria para cá. A saída
  // é a tela que CRIA a organização que falta.
  if (!activeOrg) redirect("/get-started");

  const { state, onboardedAt } = await loadOnboardingState(activeOrg.orgId);
  if (onboardedAt) redirect("/app/inbox");

  // Os passos que ESTA instalação oferece, com o que já foi resolvido. O
  // indicador não decide mais nada sozinho — ele desenha o que recebe.
  const passos = passosVisiveis({ lojaLigada: env.NUVEMSHOP_ENABLED }).map((p) => ({
    segmento: p.segmento,
    rotulo: p.rotulo,
    cumprido: p.cumprido(state),
  }));

  const isDev = process.env.NODE_ENV !== "production";
  // Consulta apenas a apresentação da organização resolvida pela sessão.
  let settings: unknown = null;
  try {
    const { data: org, error } = await (await createClient()).from("organizations")
      .select("settings").eq("id", activeOrg.orgId).maybeSingle();
    if (error) logger.warn("onboarding: marca da organização indisponível; vale a instalação", { codigo: error.code });
    else settings = org?.settings ?? null;
  } catch {
    logger.warn("onboarding: leitura da marca indisponível; vale a instalação");
  }
  const resolvida = resolverMarcaDaOrganizacao(settings, await marcaDaInstalacao(), env);
  const marca = apresentarMarcaAnalitica(resolvida);
  const css = cssDaMarcaAnalitica(resolvida.cor, "publica").css;

  return (
    <IdiomaProvider locale={user.locale}>
      <div data-visual-mode="analytic" data-marca-analitica="" data-ui="analytic-onboarding" className="flex min-h-dvh flex-col bg-background">
        {css && <style data-ui="analytic-onboarding-brand">{css}</style>}
        <header className="border-b bg-card">
          <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
              {marca.logoUrl ? (
                // Logos personalizados continuam vindo do resolvedor, sem allowlist de build.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={marca.logoUrl} alt={marca.name} className="h-8 w-auto max-w-44 object-contain" />
              ) : marca.usarMarcaPadrao ? (
                <LogotipoAnalitico nome={marca.name} className="h-7 w-auto max-w-full" />
              ) : <span className="text-sm font-semibold break-words">{marca.name}</span>}
              <div className="min-w-0">
                <h1 className="text-lg font-semibold break-words">{activeOrg.name}</h1>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {/*
                A SAÍDA, para quem tem outra organização. Ver o cabeçalho de
                `OutrasOrganizacoes`: sem ela, trocar de organização pelo seletor
                do topo levava a um wizard sem porta de volta — o layout de `/app`
                sai da árvore e leva o `TenantSwitcher` junto.
              */}
              <OutrasOrganizacoes
                outras={user.organizations
                  .filter((o) => o.organization_id !== activeOrg.orgId)
                  .map((o) => ({ id: o.organization_id, nome: o.organization_name }))}
              />
              {isDev ? <SkipToEnd /> : null}
            </div>
          </div>
          <div className="mx-auto w-full max-w-3xl px-4 pb-2 md:px-6">
            <Stepper passos={passos} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 p-4 md:p-6">{children}</main>
      </div>
    </IdiomaProvider>
  );
}
