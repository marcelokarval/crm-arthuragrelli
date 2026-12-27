import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Composer } from "@/components/inbox/Composer";
import { ThemeProvider, useTheme } from "@/lib/theme";

const mutations = vi.hoisted(() => ({ send: vi.fn(), note: vi.fn() }));
vi.mock("@/hooks/inbox/useSendMessage", () => ({
  useSendMessage: () => ({ mutate: mutations.send, isPending: false }),
}));
vi.mock("@/hooks/inbox/useCreateNote", () => ({
  useCreateNote: () => ({ mutate: mutations.note, isPending: false }),
}));
vi.mock("@/hooks/inbox/useUploadMedia", () => ({
  useUploadMedia: () => ({ mutateAsync: () => { throw Error("Upload fora deste caso"); }, isPending: false }),
}));
vi.mock("@/hooks/inbox/useMessageTemplates", () => ({
  useMessageTemplates: () => ({ data: [], isLoading: false }),
}));
function ThemeSwitch() {
  const { toggle } = useTheme();
  return <button onClick={toggle}>Alternar tema sintético</button>;
}
function composer(props: Partial<React.ComponentProps<typeof Composer>> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider>
        <ThemeSwitch />
        <Composer conversationId="synthetic-conversation" {...props} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
}
beforeEach(() => { mutations.send.mockReset(); mutations.note.mockReset(); });

describe("Composer real no redesign, sem serviços", () => {
  it("anuncia qual modo está selecionado, inclusive após alternar", () => {
    composer();
    const reply = screen.getByRole("button", { name: "Responder" });
    const note = screen.getByRole("button", { name: "Nota interna" });
    expect(reply).toHaveAttribute("aria-pressed", "true");
    expect(note).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(note);
    expect(reply).toHaveAttribute("aria-pressed", "false");
    expect(note).toHaveAttribute("aria-pressed", "true");
  });
  it("conserva rascunho no mesmo campo ao alternar tema", () => {
    composer();
    const input = screen.getByRole("textbox", { name: "Mensagem" });
    fireEvent.change(input, { target: { value: "Rascunho sintético" } });
    fireEvent.click(screen.getByRole("button", { name: "Alternar tema sintético" }));
    expect(screen.getByRole("textbox", { name: "Mensagem" })).toBe(input);
    expect(input).toHaveValue("Rascunho sintético");
    expect(mutations.send).not.toHaveBeenCalled();
  });
  it("janela fechada barra resposta, mas conserva nota interna", () => {
    const result = composer({ janelaFechada: "Janela sintética fechada" });
    expect(screen.getByRole("textbox", { name: "Mensagem" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Nota interna" }));
    const input = screen.getByRole("textbox", { name: "Mensagem" });
    expect(input).toBeEnabled();
    const output = process.env.ANALYTIC_COMPOSER_FIXTURE_PATH;
    if (output) {
      if (!isAbsolute(output)) throw new Error("Artefato requer caminho absoluto");
      writeFileSync(output, result.container.querySelector(".inbox-composer")!.outerHTML, "utf8");
    }
    fireEvent.change(input, { target: { value: "Registro sintético" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(mutations.note).toHaveBeenCalledWith(
      { conversation_id: "synthetic-conversation", body: "Registro sintético" }, expect.anything(),
    );
    expect(mutations.send).not.toHaveBeenCalled();
  });
  it("bloqueio de contato não oferece um campo de envio", () => {
    composer({ blockedReason: "Contato sintético bloqueado" });
    expect(screen.getByText("Contato sintético bloqueado")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Mensagem" })).toBeNull();
    expect(mutations.send).not.toHaveBeenCalled();
  });
  it("somente leitura não pode ser contornado pelo modo nota", () => {
    composer({ disabled: true });
    expect(screen.getByRole("textbox", { name: "Mensagem" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Nota interna" }));
    expect(screen.getByRole("textbox", { name: "Mensagem" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
    expect(mutations.note).not.toHaveBeenCalled();
    expect(mutations.send).not.toHaveBeenCalled();
  });
  it("falha de envio restaura texto e conserva a citação", () => {
    const cancel = vi.fn();
    mutations.send.mockImplementation((_body, options) => options.onError());
    composer({
      respondendo: { id: "synthetic-message", body: "Citação sintética", direction: "inbound" },
      onCancelarResposta: cancel,
    });
    const input = screen.getByRole("textbox", { name: "Mensagem" });
    fireEvent.change(input, { target: { value: "Texto preservado" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(input).toHaveValue("Texto preservado");
    expect(screen.getByText("Citação sintética")).toBeInTheDocument();
    expect(cancel).not.toHaveBeenCalled();
    expect(mutations.send).toHaveBeenCalledWith({
      conversation_id: "synthetic-conversation", body: "Texto preservado", type: "text",
      reply_to_message_id: "synthetic-message",
    }, expect.anything());
  });
  it("Shift+Enter não envia o rascunho", () => {
    composer();
    const input = screen.getByRole("textbox", { name: "Mensagem" });
    fireEvent.change(input, { target: { value: "Linha um\nLinha dois" } });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(input).toHaveValue("Linha um\nLinha dois");
    expect(mutations.send).not.toHaveBeenCalled();
  });
});
