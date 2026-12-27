// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ExplorerFilters } from "./ExplorerFilters";
afterEach(cleanup);
it("usa controles booleanos e não oferece intervalos numéricos em navegador", () => {
  render(
    <ExplorerFilters
      initial={[{ field: "signal:vpn", operator: "eq", value: "false" }]}
      idioma="pt-BR"
    />,
  );
  expect((screen.getByRole("combobox", { name: "Valor 1" }) as HTMLSelectElement).value).toBe(
    "false",
  );
  expect(screen.queryByRole("option", { name: "Número maior ou igual" })).toBeNull();
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 1" }), {
    target: { value: "device:browser_name" },
  });
  expect(screen.queryByRole("option", { name: "Número maior ou igual" })).toBeNull();
  expect(screen.getByRole("option", { name: "chrome" })).toBeTruthy();
});
it("adiciona e remove condições sem perder o primeiro filtro; campos selecionados sobrevivem à busca", () => {
  render(
    <ExplorerFilters
      initial={[{ field: "signal:vpn", operator: "eq", value: "false" }]}
      idioma="pt-BR"
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Adicionar filtro" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 2" }), {
    target: { value: "signal:suspect_score" },
  });
  expect(screen.getByRole("option", { name: "Número maior ou igual" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Buscar campo no catálogo"), {
    target: { value: "nada-encontrado" },
  });
  expect((screen.getByRole("combobox", { name: "Campo 1" }) as HTMLSelectElement).value).toBe(
    "signal:vpn",
  );
  expect((screen.getByRole("combobox", { name: "Campo 2" }) as HTMLSelectElement).value).toBe(
    "signal:suspect_score",
  );
  fireEvent.click(screen.getByRole("button", { name: "Remover filtro 2" }));
  expect(screen.queryByRole("combobox", { name: "Campo 2" })).toBeNull();
  expect((screen.getByRole("combobox", { name: "Valor 1" }) as HTMLSelectElement).value).toBe(
    "false",
  );
});
it("estado usa seleção própria e avisa que filtros de arrays não correlacionam elementos", () => {
  render(
    <ExplorerFilters
      initial={[{ field: "geo:v4.subdivisions[].iso_code", operator: "state", value: "null" }]}
      idioma="pt-BR"
    />,
  );
  expect((screen.getByRole("combobox", { name: "Valor 1" }) as HTMLSelectElement).value).toBe(
    "null",
  );
  expect(screen.getByText(/elementos diferentes de um array/).closest("details")).toBeNull();
  const help = screen.getByText("Como combinar filtros").closest("details");
  expect(help?.open).toBe(false);
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 1" }), {
    target: { value: "signal:vpn" },
  });
  expect(screen.getByText(/elementos diferentes de um array/).closest("details")).toBe(help);
  expect(
    screen.getByRole("option", { name: "IPv4 / Subdivisão aproximada / Código da subdivisão" }),
  ).toBeTruthy();
});

it("sincroniza consulta recebida e limpeza, preservando edição em rerender equivalente", () => {
  const initial = [{ field: "signal:vpn", operator: "state", value: "null" }];
  const { rerender } = render(<ExplorerFilters initial={initial} idioma="pt-BR" />);
  fireEvent.change(screen.getByRole("combobox", { name: "Valor 1" }), {
    target: { value: "absent" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Adicionar filtro" }));
  fireEvent.change(screen.getByLabelText("Buscar campo no catálogo"), {
    target: { value: "vpn" },
  });
  rerender(<ExplorerFilters initial={initial.map((row) => ({ ...row }))} idioma="pt-BR" />);
  expect((screen.getByRole("combobox", { name: "Valor 1" }) as HTMLSelectElement).value).toBe(
    "absent",
  );
  expect(screen.getByRole("combobox", { name: "Campo 2" })).toBeTruthy();
  rerender(<ExplorerFilters initial={[]} idioma="pt-BR" />);
  expect((screen.getByRole("combobox", { name: "Campo 1" }) as HTMLSelectElement).value).toBe("");
  expect((screen.getByRole("combobox", { name: "Comparação 1" }) as HTMLSelectElement).value).toBe(
    "eq",
  );
  expect((screen.getByLabelText("Buscar campo no catálogo") as HTMLInputElement).value).toBe("");
  expect(screen.queryByRole("combobox", { name: "Campo 2" })).toBeNull();
  expect((screen.getByRole("textbox", { name: "Valor 1" }) as HTMLInputElement).value).toBe("");
  rerender(
    <ExplorerFilters
      initial={[{ field: "device:browser_name", operator: "eq", value: "chrome" }]}
      idioma="pt-BR"
    />,
  );
  expect((screen.getByRole("combobox", { name: "Campo 1" }) as HTMLSelectElement).value).toBe(
    "device:browser_name",
  );
  expect((screen.getByRole("combobox", { name: "Valor 1" }) as HTMLSelectElement).value).toBe(
    "chrome",
  );
});
