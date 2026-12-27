import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JourneyAnalytics } from "@/app/app/journey/_components/analytics/JourneyAnalytics";
import { syntheticEvidence, syntheticResult, testId } from "@/app/app/journey/_components/analytics/test-fixture";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import type { AnalyticsActions } from "@/app/app/journey/_components/analytics/types";

// A fronteira de lazy loading é síncrona no teste; o canvas e React Flow
// continuam reais, não um quadrado substituto. jsdom não prova seu desenho.
vi.mock("@/app/app/journey/_components/analytics/AnalyticsCanvasLoader", async () => {
  const { AnalyticsCanvas } = await import("@/app/app/journey/_components/analytics/AnalyticsCanvas");
  return { AnalyticsCanvasLoader: AnalyticsCanvas };
});
const denied: string[] = [];
const result = syntheticResult();
const labels = {
  [analyticsPageKey(result.run.query.entry_pages[0]!)]: "Página sintética de entrada",
  [analyticsPageKey(result.run.query.target_pages[0])]: "Página sintética alvo",
};
function artifact(container: HTMLElement, state: string) {
  const base = process.env.ANALYTIC_JOURNEY_FIXTURE_PATH;
  if (!base) return;
  if (!isAbsolute(base)) throw new Error("Artefato requer caminho absoluto");
  writeFileSync(`${base}.${state}.html`, container.innerHTML);
}
function journey() {
  const actions: AnalyticsActions = {
    loadEvidence: async request => {
      if (request.run_id !== result.run.run_id) {
        denied.push("run inesperado"); throw new Error("Fixture fora do recorte");
      }
      return { ok: true, value: syntheticEvidence(result, request.selection) };
    },
  };
  return render(<JourneyAnalytics state={{ status: "ready", result }} pageLabels={labels}
    t={text => text} locale="pt-BR" synthetic actions={actions} />);
}
beforeEach(() => {
  denied.length = 0;
  vi.stubGlobal("fetch", () => {
    denied.push("rede"); throw new Error("Rede proibida na composição");
  });
  // Sem métricas inventadas: os observers não notificam dimensões em jsdom.
  vi.stubGlobal("ResizeObserver", class {
    observe() {} unobserve() {} disconnect() {}
  });
  Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: () => {} });
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  vi.unstubAllGlobals();
  expect(denied).toEqual([]);
});
describe("Jornada preenchida como composição real", () => {
  // Regressões: separar seleção/contexto/evidência, apagar cockpit ao investigar,
  // confundir identidade técnica com pessoa ou back remover a análise inteira.
  it("integra filtros, canvas real, contexto, cockpit e investigação no mesmo run", async () => {
    const user = userEvent.setup();
    const tree = journey();
    expect(screen.getByRole("heading", { level: 1, name: "Jornada de aquisição" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Recorte da análise" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Canvas" })).toContainElement(screen.getByTestId("analytics-canvas"));
    expect(screen.getByRole("group", { name: "Controles do canvas" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Cockpit" })).toHaveTextContent("Episódios técnicos");
    const context = screen.getByRole("complementary", { name: "Contexto e IA" });
    expect(context).toHaveTextContent("Conversa indisponível nesta análise.");
    expect(tree.container.querySelector('[data-journey="page"]')).toHaveAttribute("data-run-id", result.run.run_id);
    await user.click(screen.getByRole("button", { name: /^Investigar página:/ }));
    const investigator = screen.getByRole("region", { name: "Investigator" });
    expect(await within(investigator).findByText(/Episódios correspondentes à seleção: 1/)).toBeInTheDocument();
    expect(context).toHaveTextContent("Página âncora selecionada");
    const episode = within(investigator).getByRole("button", { name: new RegExp(testId(20)) });
    await user.click(episode);
    expect(episode).toHaveAttribute("aria-pressed", "true");
    expect(within(investigator).getByRole("heading", { name: "Fatos do episódio selecionado" })).toBeInTheDocument();
    expect(investigator).toHaveTextContent("Episódio de identidade técnica; não identifica pessoa, contato ou lead.");
    artifact(tree.container, "selected");
    await user.click(screen.getByRole("button", { name: "Voltar ao canvas" }));
    expect(screen.getByRole("heading", { name: "Canvas" })).toHaveFocus();
    expect(screen.getByRole("region", { name: "Cockpit" })).toBeInTheDocument();
    artifact(tree.container, "returned");
  });
  it("refresco mantém resultado aplicado e regiões durante a espera", () => {
    const tree = render(<JourneyAnalytics state={{ status: "ready", result, refreshing: true }}
      pageLabels={labels} t={text => text} locale="pt-BR" synthetic />);
    expect(screen.getByText("Atualizando análise; o resultado exibido mantém seu recorte original.")).toHaveAttribute("role", "status");
    expect(screen.getByRole("region", { name: "Cockpit" })).toHaveTextContent("Episódios técnicos");
    expect(screen.getByRole("button", { name: /^Investigar página:/ })).toBeDisabled();
    // Clica no botão desabilitado apenas para verificar que não abre evidência.
    fireEvent.click(screen.getByRole("button", { name: /^Investigar página:/ }));
    expect(screen.queryByText(/Episódios correspondentes à seleção:/)).not.toBeInTheDocument();
    artifact(tree.container, "refreshing");
  });
});
