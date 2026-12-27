import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { AnalyticsAnswer } from "@/lib/agent-engine/agent/analytics-contract";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import { AnalyticsAnswerBlocks } from "./AnalyticsAnswerBlocks";
import { syntheticResult, testId } from "./test-fixture";
afterEach(cleanup);
const result = syntheticResult();
const ref = { run_id: result.run.run_id, selection: { kind: "all" as const } };
function answer(): AnalyticsAnswer {
  return {
    run_id: result.run.run_id,
    context_run_id: result.run.run_id,
    turn_id: testId(30),
    status: "answered",
    text: "totals.matured_rate technical fallback",
    cited_results: [result],
    evidence_refs: [ref],
    blocks: [
      { kind: "metric", run_id: result.run.run_id, path: "totals.matured_rate", value: 2 / 7 },
      { kind: "interpretation", text: "A diferença pode refletir o contexto." },
      { kind: "hypothesis", text: "A origem pode influenciar o percurso." },
      { kind: "clarification", text: "Qual página deseja comparar?" },
      { ...ref, kind: "evidence" },
    ],
  };
}
const props = () => ({ answer: answer(), labels: {}, locale: "pt-BR", t: (s: string) => s });
it("componente encaminha rótulos por run para evidência e fecha quando B falta", () => {
  const other = syntheticResult(testId(50));
  const value = answer();
  const page = result.entry_segments[0]!.entry_page;
  const pageKey = analyticsPageKey(page);
  const targetKey = analyticsPageKey(result.run.query.target_pages[0]);
  value.cited_results.push(other);
  const references = [result, other].map((r) => ({
    run_id: r.run.run_id,
    selection: { kind: "entry_page" as const, page },
  }));
  value.evidence_refs = references;
  value.blocks = references.map((r) => ({ ...r, kind: "evidence" }));
  const labels = { [pageKey]: "Nome legado" };
  const labelsByRun = {
    [result.run.run_id]: { [pageKey]: "Página de A", [targetKey]: "Alvo de A" },
    [other.run.run_id]: { [pageKey]: "Página de B", [targetKey]: "Alvo de B" },
  };
  const callback = vi.fn();
  const view = render(
    <AnalyticsAnswerBlocks
      {...props()}
      answer={value}
      labels={labels}
      labelsByRun={labelsByRun}
      onEvidence={callback}
    />,
  );
  expect(screen.getByText("Página de A")).toBeInTheDocument();
  expect(screen.getByText("Página de B")).toBeInTheDocument();
  expect(screen.queryByText("Nome legado")).toBeNull();
  fireEvent.click(screen.getAllByRole("button", { name: "Abrir evidências citadas" })[1]!);
  expect(callback).toHaveBeenCalledExactlyOnceWith(references[1]);
  view.rerender(
    <AnalyticsAnswerBlocks
      {...props()}
      answer={value}
      labels={labels}
      labelsByRun={{ [result.run.run_id]: labelsByRun[result.run.run_id]! }}
      onEvidence={callback}
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("Resposta analítica indisponível");
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByText("Página de A")).toBeNull();
  view.rerender(
    <AnalyticsAnswerBlocks {...props()} answer={value} labels={labels} onEvidence={callback} />,
  );
  expect(screen.getAllByText("Nome legado")).toHaveLength(2);
});
it("renderiza narrativa distinta, métricas humanas e callback tipado sem fallback técnico", () => {
  const callback = vi.fn();
  render(<AnalyticsAnswerBlocks {...props()} onEvidence={callback} />);
  expect(screen.getByText("Taxa maturada")).toBeInTheDocument();
  expect(screen.getByText("28,6%")).toBeInTheDocument();
  for (const label of ["Interpretação não verificada", "Hipótese não verificada", "Esclarecimento"])
    expect(screen.getByRole("heading", { name: label })).toBeInTheDocument();
  expect(screen.queryByText(/totals.matured_rate/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Abrir evidências citadas" }));
  expect(callback).toHaveBeenCalledExactlyOnceWith(ref);
});
it("não oferece ação executável sem callback", () => {
  render(<AnalyticsAnswerBlocks {...props()} />);
  expect(screen.getByRole("button", { name: "Abrir evidências citadas" })).toBeDisabled();
});
it.each(["entry_page", "relation", "outcome"] as const)(
  "callback preserva seleção validada %s",
  (kind) => {
    const value = answer();
    const selection =
      kind === "entry_page"
        ? { kind, page: result.entry_segments[0]!.entry_page }
        : kind === "relation"
          ? { kind, relation_id: result.relations[0]!.relation_id }
          : { kind, state: { maturity: "open" as const, reach: "not_observed" as const } };
    const reference = { run_id: result.run.run_id, selection };
    value.evidence_refs = [reference];
    value.blocks = [{ ...reference, kind: "evidence" }];
    const callback = vi.fn();
    render(<AnalyticsAnswerBlocks {...props()} answer={value} onEvidence={callback} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir evidências citadas" }));
    expect(callback).toHaveBeenCalledExactlyOnceWith(reference);
  },
);
it("oculta narrativa e callback quando referência não é validada", () => {
  const value = answer();
  value.evidence_refs = [];
  const callback = vi.fn();
  render(<AnalyticsAnswerBlocks {...props()} answer={value} onEvidence={callback} />);
  expect(screen.getByRole("status")).toHaveTextContent("Resposta analítica indisponível");
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByText("A diferença pode refletir o contexto.")).toBeNull();
  expect(callback).not.toHaveBeenCalled();
});
it("HTML e Markdown em narrativa continuam texto sem elemento ou link executável", () => {
  const value = answer();
  const malicious = "<img src=x onerror=alert('x')> [abrir](javascript:alert('x'))";
  value.blocks = [{ kind: "hypothesis", text: malicious }];
  const { container } = render(<AnalyticsAnswerBlocks {...props()} answer={value} />);
  expect(screen.getByText(malicious)).toBeInTheDocument();
  expect(container.querySelector("img,script,a")).toBeNull();
});
it("todo rótulo passa por t e valores/prosa não são chaves de tradução", () => {
  const t = vi.fn((s: string) => `ES:${s}`);
  render(<AnalyticsAnswerBlocks {...props()} locale="es" t={t} />);
  expect(screen.getByText("ES:Taxa maturada")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "ES:Abrir evidências citadas" })).toBeDisabled();
  expect(t.mock.calls.map(([s]) => s)).not.toContain(result.run.run_id);
  expect(t.mock.calls.map(([s]) => s)).not.toContain("A diferença pode refletir o contexto.");
});
