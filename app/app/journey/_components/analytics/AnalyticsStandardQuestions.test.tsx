import "@testing-library/jest-dom/vitest";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import {
  STANDARD_QUESTIONS_VERSION,
  standardQuestionIdSchema,
} from "@/lib/agrelli/journey/analytics/standard-questions-contract";
import {
  standardQuestionsCatalogSchema,
  standardQuestionUnavailableReasonSchema,
  standardQuestionPreviewResponseSchema,
} from "@/lib/agrelli/journey/analytics/standard-questions-transport-contract";
import { syntheticResult } from "./test-fixture";
import { AnalyticsStandardQuestions } from "./AnalyticsStandardQuestions";
afterEach(cleanup);
const catalog = standardQuestionsCatalogSchema.parse(
  standardQuestionIdSchema.options.map((id, index) => ({
    id,
    version: 1,
    state: "candidate",
    catalog_version: STANDARD_QUESTIONS_VERSION,
    execution: index === 0 ? "deterministic_preview" : "unavailable",
    unavailable_reason:
      index === 0 ? null : standardQuestionUnavailableReasonSchema.options[index - 1],
  })),
);
const result = syntheticResult();
const key = analyticsPageKey(result.entry_segments[0]!.entry_page);
const preview = standardQuestionPreviewResponseSchema.parse({
  state: "candidate",
  execution: "deterministic_preview",
  result,
  presentation: {
    volume: { metric: "matured_reached", page_order: [key] },
    rate: {
      metric: "matured_rate",
      denominator: "matured_evaluable",
      nulls: "last",
      page_order: [key],
    },
    tie_breaker: "page_key_ascending",
  },
});
const props = () => ({
  catalog: { status: "ready", value: catalog } as const,
  preview: null,
  queryAvailable: true,
  busy: false,
  pageLabels: { [key]: "Página sintética" },
  locale: "pt-BR",
  t: (text: string) => text,
  reload: vi.fn(async () => {}),
  compare: vi.fn(async () => {}),
});
it("pergunta disponível requer consulta explícita; demais têm razões humanas e não são executáveis", () => {
  const p = props();
  const view = render(<AnalyticsStandardQuestions {...p} queryAvailable={false} />);
  expect(
    screen.getByRole("button", { name: "Comparar alcance das páginas de entrada" }),
  ).toBeDisabled();
  view.rerender(<AnalyticsStandardQuestions {...p} />);
  fireEvent.click(screen.getByRole("button", { name: "Comparar alcance das páginas de entrada" }));
  expect(p.compare).toHaveBeenCalledWith("pages_to_form");
  fireEvent.click(screen.getByText("Outras perguntas e disponibilidade"));
  expect(screen.getByRole("button", { name: "Comparar alcance por campanha" })).toBeDisabled();
  expect(
    screen.getByText("Catálogo resolvido e agrupamento de campanhas indisponíveis."),
  ).toBeTruthy();
  expect(screen.getByText(/complementam a conversa livre/)).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/candidate|_unavailable/);
});
it("compara volume maduro, avaliáveis, taxa e estados abertos/indeterminados retornados", () => {
  render(<AnalyticsStandardQuestions {...props()} preview={preview} />);
  const tables = screen.getAllByRole("table");
  expect(tables).toHaveLength(2);
  for (const table of tables) {
    const row = within(table).getAllByRole("row")[1]!;
    expect(within(row).getByRole("rowheader")).toHaveTextContent("Página sintética");
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["2", "7", "28,6%", "2", "1", "0"]);
  }
  expect(screen.getByText(/Volume conta episódios maduros/)).toBeTruthy();
  expect(
    screen.getByText(
      "Análise em validação. Confira a cobertura e as evidências do recorte selecionado.",
    ),
  ).toBeTruthy();
  expect(document.body.textContent).not.toContain("regra publicada");
  expect(document.body.textContent).not.toContain("candidate");
});
it("taxa ausente não se torna zero e catálogo erro tem retry real", () => {
  const absent = structuredClone(preview);
  absent.result.entry_segments[0]!.counts.matured_rate = null;
  const p = props();
  const view = render(<AnalyticsStandardQuestions {...p} preview={absent} />);
  expect(screen.getAllByText("Não disponível")).toHaveLength(2);
  view.rerender(
    <AnalyticsStandardQuestions {...p} catalog={{ status: "error", code: "unavailable" }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Recarregar perguntas padrão" }));
  expect(p.reload).toHaveBeenCalledOnce();
});
