import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { ControlSpecimens } from "./control-specimens";

vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (text: string) => text }));
afterEach(cleanup);

it("demonstra checkbox real independente do switch e permite ação ícone", async () => {
  const user = userEvent.setup();
  render(<ControlSpecimens theme="light" fontClass="" />);
  const input = screen.getByRole("checkbox", { name: "Preferência local do exemplo" }) as HTMLInputElement;
  expect(input.checked).toBe(true);
  await user.click(input);
  expect(input.checked).toBe(false);
  expect(screen.getByText("Preferência desmarcada")).toBeDefined();
  expect(screen.getByRole("switch", { name: "Notificações do exemplo" }).getAttribute("aria-checked")).toBe("true");
  await user.click(screen.getByRole("button", { name: "Acionar botão de ícone" }));
  expect(screen.getByText("Botão de ícone acionado.")).toBeDefined();
});

it("bloqueia repetir ação ocupada e conserva label; alternador encerra progresso sem gravação", async () => {
  const user = userEvent.setup();
  render(<ControlSpecimens theme="dark" fontClass="" />);
  const button = screen.getByRole("button", { name: "Simular salvamento" }) as HTMLButtonElement;
  const toggle = screen.getByRole("checkbox", { name: "Simular estado ocupado" }) as HTMLInputElement;
  await user.click(button);
  expect(button.disabled).toBe(true);
  expect(button.getAttribute("aria-busy")).toBe("true");
  expect(button.textContent).toBe("Simular salvamento");
  expect(toggle.checked).toBe(true);
  await user.click(button);
  expect(toggle.checked).toBe(true);
  await user.click(toggle);
  expect(button.disabled).toBe(false);
  expect(button.getAttribute("aria-busy")).toBe("false");
  expect(screen.getByText("Simulação pronta. Nenhum dado é gravado.")).toBeDefined();
});
