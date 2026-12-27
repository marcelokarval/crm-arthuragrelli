import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AnalyticsFilters } from "./AnalyticsFilters";
import { syntheticResult } from "./test-fixture";

afterEach(cleanup);
const t = (value: string) => value;
function props() {
  const result = syntheticResult();
  return { query: result.run.query, organizationId: result.run.organization_id,
    t, busy: false, apply: vi.fn(), clear: vi.fn(), refresh: vi.fn() };
}
function details(container: HTMLElement) {
  const element = container.querySelector("details");
  if (!element) throw new Error("Editor recolhível não montado");
  return element;
}
function open(element: HTMLDetailsElement) {
  element.open = true;
  fireEvent(element, new Event("toggle"));
}
it("editor inicia recolhido e preserva rascunho ao fechar/reabrir", () => {
  const initial = props();
  const view = render(<AnalyticsFilters {...initial} />);
  const disclosure = details(view.container);
  expect(disclosure.open).toBe(false);
  expect(screen.getByRole("button", { name: "Atualizar análise" })).toBeVisible();
  open(disclosure);
  fireEvent.click(screen.getByRole("button", { name: "Adicionar grupo AND" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 1.1" }),
    { target: { value: "signal.vpn" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Valor 1.1" }),
    { target: { value: "false" } });
  const field = screen.getByRole("combobox", { name: "Campo 1.1" });
  disclosure.open = false;
  fireEvent(disclosure, new Event("toggle"));
  open(disclosure);
  expect(screen.getByRole("combobox", { name: "Campo 1.1" })).toBe(field);
  expect(screen.getByRole("combobox", { name: "Valor 1.1" })).toHaveValue("false");
  fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  expect(initial.apply).toHaveBeenCalledWith({ ...initial.query, filters: [{
    scope: "entry", correlation: "same_arrival_snapshot",
    predicates: [{ field: "signal.vpn", operator: "eq", value: false }],
  }] });
});

it("limpeza remonta somente editor e mantém handlers e bloqueio busy", () => {
  const initial = props();
  const query = { ...initial.query, filters: [{ scope: "entry" as const,
    correlation: "same_arrival_snapshot" as const,
    predicates: [{ field: "signal.vpn" as const, operator: "eq" as const, value: false }],
  }] };
  const view = render(<AnalyticsFilters {...initial} query={query} />);
  const disclosure = details(view.container);
  open(disclosure);
  expect(screen.getByRole("combobox", { name: "Valor 1.1" })).toHaveValue("false");
  fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
  expect(initial.clear).toHaveBeenCalledOnce();
  expect(details(view.container)).toBe(disclosure);
  expect(disclosure.open).toBe(true);
  expect(screen.queryByRole("combobox", { name: "Campo 1.1" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Atualizar análise" }));
  expect(initial.refresh).toHaveBeenCalledOnce();
  view.rerender(<AnalyticsFilters {...initial} query={query} busy />);
  expect(screen.getByRole("button", { name: "Limpar filtros" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Atualizar análise" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Adicionar grupo AND" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Aplicar filtros" })).toBeDisabled();
});
