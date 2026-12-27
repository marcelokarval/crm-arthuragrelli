import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CaseList } from "@/app/app/ai/cases/_components/CaseList";
import type { CaseDetailData, CaseListItem } from "@/hooks/ai/useCases";

// Única fronteira substituída: os hooks que leem casos e enviam respostas.
// A composição, seleção, Tabs, detalhe e rascunho são componentes reais.
const state = vi.hoisted(() => ({
  loading: false,
  empty: false,
  status: "awaiting_human" as CaseDetailData["status"],
}));
const item: CaseListItem = {
  id: "synthetic-case", title: "Revisar acesso sintético",
  summary: "Resumo sintético do pedido, sem pessoa ou conversa real.",
  blocker: "Bloqueio sintético que exige uma decisão humana.",
  status: "awaiting_human", opened_at: "2026-10-01T00:00:00Z",
  conversation_id: "synthetic-conversation", contact_name: "Contato sintético", contact_phone: null,
};
const detail: CaseDetailData = {
  ...item, source: "agent", closed_at: null,
  events: [{ id: "synthetic-event", kind: "opened", actor_kind: "agent",
    actor_user_id: null, human_action: null, body: null, created_at: "2026-10-01T00:00:00Z" }],
};
vi.mock("@/hooks/ai/useCases", () => ({
  useCases: (tab: string) => ({
    data: { cases: state.empty ? [] : [{ ...item, status: tab === "resolved" ? "resolved" : state.status }],
      open_count: state.empty ? 0 : 1 }, isLoading: state.loading,
  }),
  useCase: () => ({ data: { ...detail, status: state.status }, isLoading: state.loading }),
  useReplyCase: () => ({
    isPending: false,
    mutate: () => { throw new Error("Envio proibido na prova de apresentação"); },
  }),
}));
afterEach(() => {
  cleanup();
  state.loading = false;
  state.empty = false;
  state.status = "awaiting_human";
});
function emit(html: string, suffix: string) {
  const path = process.env.ANALYTIC_CASES_FIXTURE_PATH;
  if (!path) return;
  if (!isAbsolute(path)) throw new Error("Artefato requer caminho absoluto");
  writeFileSync(`${path}.${suffix}.html`, html);
}

describe("composição real de casos com dados sintéticos", () => {
  it("seleciona caso, preserva rascunho ao rerender e não envia resposta", async () => {
    const user = userEvent.setup();
    const tree = render(<CaseList />);
    await user.click(screen.getByTestId("case-item"));
    expect(screen.getByTestId("case-item")).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("heading", { name: "Contato sintético" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    await user.type(screen.getByRole("textbox"), "Rascunho sintético preservado");
    await user.click(screen.getByRole("radio", { name: /Preciso de info do cliente/ }));
    tree.rerender(<CaseList />);
    expect(screen.getByRole("textbox")).toHaveValue("Rascunho sintético preservado");
    expect(screen.getByRole("button", { name: "Enviar" })).toBeEnabled();
    emit(tree.container.innerHTML, "selected");
  });
  it("conserva conclusão somente leitura e as abas existentes", async () => {
    const user = userEvent.setup();
    state.status = "resolved";
    const tree = render(<CaseList />);
    await user.click(screen.getByRole("tab", { name: "Concluídos" }));
    await user.click(screen.getByTestId("case-item"));
    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
    expect(screen.getByText("Este caso já foi concluído.")).toBeInTheDocument();
    emit(tree.container.innerHTML, "resolved");
  });
  it("conserva loading e vazio explícito", () => {
    state.loading = true;
    const tree = render(<CaseList />);
    expect(screen.queryByTestId("case-item")).not.toBeInTheDocument();
    emit(tree.container.innerHTML, "loading");
    state.loading = false;
    state.empty = true;
    tree.rerender(<CaseList />);
    expect(screen.getByText("Nenhum caso aberto")).toBeInTheDocument();
    emit(tree.container.innerHTML, "empty");
  });
});
