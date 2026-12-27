import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormularioDaMarcaDaOrganizacao } from "@/app/app/settings/marca/_form";

const denied = vi.hoisted(() => [] as string[]);
const forbid = vi.hoisted(() => (operation: string) => {
  denied.push(operation);
  throw new Error("Operação proibida na prova da prévia");
});
vi.mock("@/app/actions/settings/updateMarcaDaOrganizacao", () => ({
  updateMarcaDaOrganizacao: () => forbid("salvar"),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => forbid("refresh") }),
}));
const props = {
  gravada: { app_name: null, accent_hex: null, logo_path: null },
  instalacao: { app_name: "Instalação sintética", accent_hex: "#155eef", logo_url: null },
  ambiente: { APP_NAME: "Ambiente sintético" },
};
function artifact(container: HTMLElement, state: string) {
  const base = process.env.ANALYTIC_BRAND_FIXTURE_PATH;
  if (!base) return;
  if (!isAbsolute(base)) throw new Error("Artefato requer caminho absoluto");
  writeFileSync(`${base}.${state}.html`, container.innerHTML);
}
beforeEach(() => {
  denied.length = 0;
  vi.stubGlobal("fetch", () => forbid("rede/upload"));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  expect(denied).toEqual([]);
});
describe("formulário e prévia reais de Marca tenant", () => {
  // Regressão: tratar campo vazio como apagamento da instalação, ou aceitar
  // cor inválida sem feedback. Não clicar Salvar, upload ou remover logo.
  it("herda por campo e aplica nome explícito nas duas prévias sem salvar", async () => {
    const user = userEvent.setup();
    const tree = render(<FormularioDaMarcaDaOrganizacao {...props} />);
    const name = screen.getByRole("textbox", { name: "Nome da sua empresa" });
    expect(name).toHaveAttribute("placeholder", "Instalação sintética");
    const previews = tree.container.querySelectorAll("[data-previa-do-logo]");
    expect(previews).toHaveLength(2);
    previews.forEach(preview => expect(preview).toHaveTextContent("Instalação sintética"));
    artifact(tree.container, "inherited");
    await user.type(name, "Marca tenant sintética");
    previews.forEach(preview => expect(preview).toHaveTextContent("Marca tenant sintética"));
    expect(screen.getAllByText("você definiu aqui")).toHaveLength(1);
    expect(screen.getAllByText("veio de quem instalou o sistema")).toHaveLength(1);
    artifact(tree.container, "explicit");
    await user.clear(name);
    previews.forEach(preview => expect(preview).toHaveTextContent("Instalação sintética"));
  });
  it("cor inválida apresenta erro; corrigir restaura a escala e o botão", async () => {
    const user = userEvent.setup();
    const tree = render(<FormularioDaMarcaDaOrganizacao {...props} />);
    const color = screen.getByRole("textbox", { name: "Cor da sua marca" });
    await user.type(color, "invalida");
    expect(color).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Use um código de cor como #7a5cd6.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    artifact(tree.container, "invalid");
    await user.clear(color);
    await user.type(color, "#155eef");
    expect(color).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByText("Use um código de cor como #7a5cd6.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(screen.getByText("Aparência clara")).toBeInTheDocument();
    expect(screen.getByText("Aparência escura")).toBeInTheDocument();
    expect(screen.getByText("No modo escuro o sistema usa naturalmente um tom mais claro da escala, para a cor não se perder no fundo escuro.")).toBeInTheDocument();
    artifact(tree.container, "color");
  });
});
