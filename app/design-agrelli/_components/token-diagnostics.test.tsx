import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TokenDiagnostics } from "./token-diagnostics";

vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (text: string) => text }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("lê somente chips do diagnóstico e atualiza o readback ao trocar tema", async () => {
  const computed = vi.spyOn(window, "getComputedStyle").mockImplementation(() =>
    ({ backgroundColor: "rgb(21, 94, 239)" }) as CSSStyleDeclaration);
  const view = render(<div>
    <div data-testid="tenant">Marca externa não inspecionada</div>
    <div data-testid="local"><TokenDiagnostics theme="light" /></div>
  </div>);
  const local = screen.getByTestId("local");
  await waitFor(() => expect(local.textContent).toContain("rgb(21, 94, 239)"));
  expect(computed.mock.calls.every(([element]) => local.contains(element))).toBe(true);
  const firstCount = computed.mock.calls.length;
  computed.mockImplementation(() => ({ backgroundColor: "rgb(145, 184, 255)" }) as CSSStyleDeclaration);
  view.rerender(<div>
    <div data-testid="tenant">Marca externa não inspecionada</div>
    <div data-testid="local"><TokenDiagnostics theme="dark" /></div>
  </div>);
  await waitFor(() => expect(local.textContent).toContain("rgb(145, 184, 255)"));
  expect(computed.mock.calls.length).toBeGreaterThan(firstCount);
  expect(computed.mock.calls.every(([element]) => local.contains(element))).toBe(true);
  expect(local.textContent).toContain("Não consulta nem mede a marca de um tenant.");
});
