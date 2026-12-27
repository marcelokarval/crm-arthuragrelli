"use client";
import { LogotipoAnalitico } from "@/components/branding/MarcaAnalitica";
import { useTheme } from "@/lib/theme";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useT } from "@/hooks/i18n/useT";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ReferenceGallery } from "./gallery";
import { ControlSpecimens } from "./control-specimens";
import { OverlaySpecimens } from "./overlay-specimens";
import { InboxSpecimen } from "./inbox-specimen";
import { ShellSpecimen } from "./shell-specimen";
import { DataSpecimens } from "./data-specimens";
import { JourneySpecimen } from "./journey-specimen";
import { TokenDiagnostics } from "./token-diagnostics";
import images from "../gallery.json";

export function ReviewStudio({ fontClass }: { fontClass: string }) {
  const { resolvedTheme } = useTheme();
  const t = useT();
  return (
    <div className={`ag-review review-studio ${fontClass}`} data-theme={resolvedTheme}>
      <a className="review-skip" href="#review-main">
        {t("Ir para o conteúdo")}
      </a>
      <header className="review-header">
        <a href="#review-main" className="review-brand">
          <LogotipoAnalitico nome="AGX Media" className="h-7 w-auto" />
          <span>{t("Laboratório visual")}</span>
        </a>
        <nav aria-label={t("Seções da revisão")}>
          <a href="#referencias">{t("Referências")}</a>
          <a href="#controles">{t("Controles")}</a>
          <a href="#sobreposicoes">{t("Interações")}</a>
          <a href="#dados">{t("Composição")}</a>
          <a href="#inbox-frame">{t("Inbox")}</a>
          <a href="#jornada">{t("Jornada")}</a>
          <a href="#template">{t("Template")}</a>
          <a href="#tokens">{t("Tokens")}</a>
        </nav>
        <ThemeToggle showLabel contentClassName={`ag-review ${fontClass}`} />
      </header>
      <main id="review-main" className="review-main">
        <section className="review-hero">
          <div>
            <p className="review-eyebrow">AGX Media / {t("SISTEMA ANALÍTICO")}</p>
            <h1>
              {t("Uma linguagem.")}
              <br />
              <span>{t("Cada detalhe à vista.")}</span>
            </h1>
            <p>
              {t(
                "Explore as referências aprovadas e experimente os componentes reais. Um espaço para comparar, ajustar e dar precisão à próxima versão do CRM.",
              )}
            </p>
            <div className="review-flex">
              <Button asChild>
                <a href="#controles">{t("Experimentar componentes")}</a>
              </Button>
              <Button asChild variant="secondary">
                <a href="#referencias">{t("Ver todas as imagens")}</a>
              </Button>
            </div>
          </div>
          <div className="review-summary">
            <Badge variant="info">{t("Direção 2 aprovada")}</Badge>
            <dl>
              <div>
                <dt>{images.length}</dt>
                <dd>{t("prints e conceitos")}</dd>
              </div>
              <div>
                <dt>{t("Primitives reais")}</dt>
                <dd>{t("controles compartilhados")}</dd>
              </div>
              <div>
                <dt>02</dt>
                <dd>{t("temas ativos")}</dd>
              </div>
            </dl>
            <p>
              {t(
                "Vitrine de revisão. Componentes de negócio apresentados como composições sintéticas, sem conexão aos dados do CRM.",
              )}
            </p>
          </div>
        </section>
        <ReferenceGallery theme={resolvedTheme} fontClass={fontClass} />
        <ControlSpecimens theme={resolvedTheme} fontClass={fontClass} />
        <OverlaySpecimens theme={resolvedTheme} fontClass={fontClass} />
        <DataSpecimens />
        <ShellSpecimen fontClass={fontClass} />
        <InboxSpecimen fontClass={fontClass} />
        <JourneySpecimen />
        <section id="tokens" className="review-section">
          <div className="review-section-heading">
            <div>
              <p className="review-eyebrow">05 / {t("Fundamentos")}</p>
              <h2>{t("A mesma regra em cada componente")}</h2>
            </div>
            <Badge variant="neutral">
              {resolvedTheme === "dark" ? t("Tema escuro") : t("Tema claro")}
            </Badge>
          </div>
          <TokenDiagnostics theme={resolvedTheme} />
          <div className="review-grid review-notes">
            <article>
              <h3>{t("Tipografia e ritmo")}</h3>
              <p>Inter · 12 / 13 / 14 / 16 / 18 / 24 / 28 px</p>
              <p>
                {t(
                  "Espaçamento em base 4. Controles 36 px, compactos 32 px e alvos de toque 44 px.",
                )}
              </p>
            </article>
            <article>
              <h3>{t("Como avaliar")}</h3>
              <p>
                {t(
                  "Compare os dois temas. Use Tab e Escape nos controles. Teste textos longos, filtros sem resultados e o painel lateral em uma janela estreita.",
                )}
              </p>
            </article>
            <article>
              <h3>{t("Próxima etapa")}</h3>
              <p>
                {t(
                  "Implementação em andamento: fundamentos, componentes e piloto Inbox conforme o DESIGN.md.",
                )}
              </p>
            </article>
          </div>
        </section>
        <footer className="review-footer">
          <span>AGX Media · {t("Identidade Analítica")}</span>
          <span>{t("Referências e exploded aprovados")}</span>
          <a href="#review-main">{t("Voltar ao topo ↑")}</a>
        </footer>
      </main>
    </div>
  );
}
