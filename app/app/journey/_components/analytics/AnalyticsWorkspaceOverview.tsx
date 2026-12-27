import { ChartBar, FlowArrow, MagnifyingGlass, Sparkle } from "@/lib/ui/icons";
import type { Translate } from "./types";

/** Anatomia inicial, não um resultado: nenhuma métrica ou capacidade é inferida. */
export function AnalyticsWorkspaceOverview({ t, configured, status }: {
  t: Translate;
  configured: boolean;
  status?: "loading" | "empty" | "error" | "run_expired";
}) {
  const message = status === "loading" ? t("Preparando o canvas da análise.")
    : status === "empty" ? t("Nenhum grafo para exibir neste recorte.")
    : status === "error" ? t("Canvas indisponível neste momento.")
    : status === "run_expired" ? t("Atualize a consulta para reconstruir o canvas.")
    : t(configured ? "Defina o período e execute a análise." : "Selecione um funil para começar a análise.");
  return (
    <div data-journey="overview" aria-busy={status === "loading"}>
      <div data-journey="overview-primary">
        <section aria-label={t("Canvas")} data-journey="overview-canvas">
          <header>
            <FlowArrow size={20} aria-hidden="true" />
            <h2>{t("Canvas")}</h2>
            <span>{t("Aguardando análise")}</span>
          </header>
          <div data-journey="overview-placeholder">
            <span data-journey="overview-icon"><FlowArrow size={32} aria-hidden="true" /></span>
            <h3>{message}</h3>
            <p>{t("Páginas e relações aparecerão aqui após uma consulta autorizada. Sem análise, não há grafo ou métricas a apresentar.")}</p>
          </div>
          <footer>{t("Identidade técnica não é pessoa, contato ou lead.")}</footer>
        </section>
        <aside aria-label={t("Contexto da análise")} data-journey="overview-context">
          <header><Sparkle size={20} aria-hidden="true" /><h2>{t("Contexto da análise")}</h2></header>
          <p>{t("Selecione uma página ou relação no canvas para explorar seu contexto.")}</p>
          <div data-journey="overview-note">
            <h3>{t("Exploração com IA")}</h3>
            <p>{t("A conversa depende de uma análise e da disponibilidade autorizada do serviço. Nenhuma resposta foi gerada.")}</p>
          </div>
          <p>{t("A chegada à página do formulário não significa envio.")}</p>
        </aside>
      </div>
      <div data-journey="overview-secondary">
        <section aria-label={t("Cockpit")}>
          <header><ChartBar size={20} aria-hidden="true" /><h2>{t("Cockpit")}</h2></header>
          <h3>{t("Indicadores ainda não calculados")}</h3>
          <p>{t("Volume, alcance, período e denominadores serão exibidos a partir do resultado da consulta. Ausência de análise não é zero.")}</p>
        </section>
        <section aria-label={t("Investigar trajetória")}>
          <header><MagnifyingGlass size={20} aria-hidden="true" /><h2>{t("Investigar trajetória")}</h2></header>
          <h3>{t("A evidência começa na seleção")}</h3>
          <p>{t("Após executar a análise, selecione uma página ou relação para consultar episódios e fatos técnicos permitidos.")}</p>
        </section>
      </div>
    </div>
  );
}
