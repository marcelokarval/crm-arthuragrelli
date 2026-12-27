import { LogotipoAnalitico } from "@/components/branding/MarcaAnalitica";
import { apresentarMarcaAnalitica } from "@/lib/branding/analitica";
import { marcaDaInstalacao } from "@/lib/branding/instalacao";
import { resolverMarcaDaOrganizacao } from "@/lib/branding/organizacao";
import { cssDaMarcaAnalitica } from "@/lib/branding/css";
import { env } from "@/lib/env";
import "./analytic-access.css";
import { createClient } from "@/lib/supabase/server";
import { IdiomaProvider } from "@/lib/i18n/IdiomaProvider";

/** Casca comum de acesso: marca resolvida da instalação, 08A apenas no padrão.
 * Os tokens e primitives são os mesmos do tenant; nenhum guard muda aqui.
 */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // Sem organização, o resolvedor conserva instalação → ambiente → padrão.
  const resolvida = resolverMarcaDaOrganizacao(null, await marcaDaInstalacao(), env);
  const marca = apresentarMarcaAnalitica(resolvida);
  const css = cssDaMarcaAnalitica(resolvida.cor, "publica").css;
  // A maioria destas telas roda ANTES do login (não há usuário nenhum), mas
  // duas — `/login/mfa` e, em parte, `/login/recovery` — rodam com uma sessão
  // parcial já criada (primeiro fator verificado, segundo pendente). Onde há
  // sessão, o idioma salvo no perfil vale; sem ela, `IdiomaProvider` já cai no
  // padrão pt-BR sozinho (ver o cabeçalho do provider) — nunca lança.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const locale = (user?.user_metadata?.locale as string | undefined) ?? null;

  return (
    <IdiomaProvider locale={locale}>
      <div data-visual-mode="analytic" data-marca-analitica="" data-ui="analytic-access" className="flex min-h-dvh items-center justify-center bg-background p-4 sm:p-6">
        {css && <style data-ui="analytic-access-brand">{css}</style>}
        <div className="w-full max-w-md space-y-6 rounded-lg border bg-card p-6 sm:p-8">
          {marca.logoUrl ? (
            <div className="flex justify-center">
              {/*
                <img> em vez de next/image pelo mesmo motivo da barra lateral: a URL
                é de quem hospeda e o `next/image` exige allowlist de domínios
                fechada em BUILD — a imagem pré-buildada do self-host recusaria o
                domínio do operador. Altura fixa e largura livre para não distorcer
                arte de proporção desconhecida.

                O `alt` é o nome DESTA resolução (`marca.name`), e não o de
                `branding()`: é a legenda da imagem que está ali, e nomeá-la com a
                marca de outra fonte descreveria uma marca que não é a do logo.

                O `data-testid` é lido por `tests/e2e/marca-logo.spec.ts`, que prova
                que o logo da EMPRESA não vaza para cá. Sem ele a spec caía na
                "primeira <img> da página", e uma asserção de negação com seletor
                largo passa sozinha assim que outra imagem entra na tela.
              */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                data-testid="logo-da-fachada"
                src={marca.logoUrl}
                alt={marca.name}
                className="h-10 w-auto max-w-[12rem] object-contain"
              />
            </div>
          ) : marca.usarMarcaPadrao ? (
            <div className="flex justify-center">
              <LogotipoAnalitico nome={marca.name} className="h-12 w-auto max-w-full" />
            </div>
          ) : <p className="text-center text-lg font-semibold break-words">{marca.name}</p>}
          {children}
        </div>
      </div>
    </IdiomaProvider>
  );
}
