import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MfaForm } from "@/components/auth/MfaForm";
import { RecoveryForm } from "@/components/auth/RecoveryForm";
import { WelcomeForm } from "@/app/onboarding/welcome/_form";

// Só as fronteiras de autenticação/persistência são substituídas. Completar
// seis dígitos chama a action automaticamente: nunca importar sua versão real.
const scenario = vi.hoisted(() => ({ locked: false, denied: [] as string[] }));
vi.mock("@/app/actions/auth/verifyMfa", () => ({
  verifyMfa: async (code: string, next?: string) => {
    if (code !== "123456" || next !== "/app/journey") {
      scenario.denied.push("MFA fora da fixture");
      throw new Error("Entrada não autorizada");
    }
    return scenario.locked
      ? { error: "mfa_locked", retry_in_seconds: 60 }
      : { error: "mfa_invalid" };
  },
}));
vi.mock("@/app/actions/auth/useRecoveryCode", () => ({
  useRecoveryCode: async (input: { email: string; code: string }, next?: string) => {
    if (input.email !== "fixture@example.invalid" || input.code !== "ABCDEFGH" ||
        next !== "/app/journey") {
      scenario.denied.push("recovery fora da fixture");
      throw new Error("Entrada não autorizada");
    }
    return { error: "service_unavailable" };
  },
}));
vi.mock("@/app/actions/onboarding/acceptWelcome", () => ({
  acceptWelcome: () => {
    scenario.denied.push("gravar onboarding");
    throw new Error("Gravação proibida");
  },
}));
function artifact(container: HTMLElement, state: string) {
  const base = process.env.ANALYTIC_ACCESS_FIXTURE_PATH;
  if (!base) return;
  if (!isAbsolute(base)) throw new Error("Artefato requer caminho absoluto");
  writeFileSync(`${base}.${state}.html`, container.innerHTML);
}
beforeEach(() => {
  scenario.locked = false;
  scenario.denied.length = 0;
  // jsdom não implementa rolagem; a seleção/foco Radix permanecem reais.
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true, value: () => {},
  });
  vi.stubGlobal("fetch", () => {
    scenario.denied.push("rede");
    throw new Error("Rede proibida");
  });
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  vi.unstubAllGlobals();
  expect(scenario.denied).toEqual([]);
});

describe("conteúdo real de acesso e onboarding", () => {
  // Regressões protegidas: perder foco automático/feedback; permitir uso
  // durante bloqueio; apagar campos ao escolher fuso; pular aceite dos termos.
  it("MFA avança foco, recusa código e mantém destino da recuperação", async () => {
    const user = userEvent.setup();
    const tree = render(<MfaForm next="/app/journey" />);
    const group = screen.getByRole("group", { name: "Código de 6 dígitos" });
    const digits = within(group).getAllByRole("textbox");
    expect(digits[0]).toHaveFocus();
    expect(screen.getByRole("button", { name: "Verificar" })).toBeDisabled();
    await user.keyboard("12345");
    expect(digits[5]).toHaveFocus();
    await user.keyboard("6");
    expect(await screen.findByRole("alert")).toHaveTextContent("Código inválido");
    digits.forEach(digit => {
      expect(digit).toHaveValue("");
      expect(digit).toHaveAttribute("aria-invalid", "true");
    });
    expect(screen.getByRole("link", { name: "Perdi acesso ao autenticador" }))
      .toHaveAttribute("href", "/login/recovery?next=%2Fapp%2Fjourney");
    expect(tree.container.querySelector("form")).toHaveAttribute("method", "post");
    artifact(tree.container, "mfa-invalid");
  });
  it("MFA bloqueado mostra espera e desabilita todos os dígitos", async () => {
    scenario.locked = true;
    const user = userEvent.setup();
    const tree = render(<MfaForm next="/app/journey" />);
    await user.keyboard("123456");
    expect(await screen.findByRole("alert")).toHaveTextContent("60s");
    screen.getAllByRole("textbox").forEach(digit => expect(digit).toBeDisabled());
    expect(screen.getByRole("button", { name: "Verificar" })).toBeDisabled();
    artifact(tree.container, "mfa-locked");
  });
  it("recuperação distingue entrada inválida de indisponibilidade sem autenticar", async () => {
    const user = userEvent.setup();
    const tree = render(<RecoveryForm next="/app/journey" />);
    await user.type(screen.getByLabelText("Email"), "fixture@example.invalid");
    const code = screen.getByLabelText("Código de recuperação");
    await user.type(code, "abc");
    await user.click(screen.getByRole("button", { name: "Recuperar acesso" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Código inválido ou já utilizado");
    await user.type(code, "defgh");
    expect(code).toHaveValue("ABCDEFGH");
    await user.click(screen.getByRole("button", { name: "Recuperar acesso" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Serviço de recuperação indisponível");
    expect(screen.getByLabelText("Email")).toHaveValue("fixture@example.invalid");
    expect(tree.container.querySelector("form")).toHaveAttribute("method", "post");
    artifact(tree.container, "recovery-unavailable");
  });
  it("passo Seu negócio conserva campos e exige termos ao trocar o fuso real", async () => {
    const user = userEvent.setup();
    const tree = render(<WelcomeForm defaultOrgName="" />);
    const name = screen.getByLabelText("Como se chama o seu negócio?");
    await user.type(name, "Organização sintética de validação");
    await user.type(screen.getByLabelText("O que vocês fazem?"), "Exemplo sem cadastro");
    expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
    screen.getByRole("combobox", { name: "Onde você atende" }).focus();
    await user.keyboard("{Enter}");
    await user.click(await screen.findByRole("option", { name: "Lisboa" }));
    expect(screen.getByRole("combobox")).toHaveTextContent("Lisboa");
    expect(name).toHaveValue("Organização sintética de validação");
    expect(tree.container.querySelector('input[name="timezone"]')).toHaveValue("Europe/Lisbon");
    await user.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("button", { name: "Continuar" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "Termos de Uso" })).toHaveAttribute("href", "/legal/terms");
    artifact(tree.container, "welcome");
    // Não submeter: o passo envolve persistência e não é smoke de onboarding.
  });
});
