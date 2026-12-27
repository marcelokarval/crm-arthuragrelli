import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { AnalyticsFilterEditor } from "./AnalyticsFilterEditor";
import { syntheticResult } from "./test-fixture";
afterEach(cleanup);
const t = (value: string) => value;
const result = syntheticResult();
it("editor aplica AST real com false, zero e null sem alterar política ou período", () => {
  const apply = vi.fn();
  render(
    <AnalyticsFilterEditor
      query={result.run.query}
      organizationId={result.run.organization_id}
      t={t}
      apply={apply}
      busy={false}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Adicionar grupo AND" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 1.1" }), {
    target: { value: "signal.vpn" },
  });
  expect(screen.getByRole("option", { name: "Sinal de VPN" })).toHaveValue("signal.vpn");
  expect(screen.getByRole("option", { name: "Não" })).toHaveValue("false");
  fireEvent.change(screen.getByRole("combobox", { name: "Valor 1.1" }), {
    target: { value: "false" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Adicionar predicado 1" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 1.2" }), {
    target: { value: "identity.confidence.score" },
  });
  fireEvent.change(screen.getByRole("spinbutton", { name: "Valor 1.2" }), {
    target: { value: "0" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Adicionar grupo AND" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Escopo 2" }), {
    target: { value: "target" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Operador 2.1" }), {
    target: { value: "state" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Valor 2.1" }), {
    target: { value: "null" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  expect(apply.mock.calls[0]![0].filters).toEqual([
    {
      scope: "entry",
      correlation: "same_arrival_snapshot",
      predicates: [
        { field: "signal.vpn", operator: "eq", value: false },
        { field: "identity.confidence.score", operator: "eq", value: 0 },
      ],
    },
    {
      scope: "target",
      correlation: "same_arrival_snapshot",
      predicates: [{ field: "device.device", operator: "state", value: "null" }],
    },
  ]);
  expect(apply.mock.calls[0]![0].policy).toEqual(result.run.query.policy);
});
it("campanha não oferece entrada livre nem habilita filtro sem opções", () => {
  render(
    <AnalyticsFilterEditor
      query={result.run.query}
      organizationId={result.run.organization_id}
      t={t}
      apply={vi.fn()}
      busy={false}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Adicionar grupo AND" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 1.1" }), {
    target: { value: "campaign.reference" },
  });
  expect(screen.getByRole("combobox", { name: "Valor 1.1" })).toBeDisabled();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.getByRole("button", { name: "Aplicar filtros" })).toBeDisabled();
  expect(screen.getByText(/Opções de campanha indisponíveis/)).toBeTruthy();
});
