import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { InboxFiltersView } from "@/components/inbox/InboxFiltersView";
import { EmptyState } from "@/components/empty/EmptyState";
import { LeadFieldsForm } from "@/components/kanban/LeadFieldsForm";
import { ChatCircle } from "@/lib/ui/icons";
import type { Lead } from "@/lib/types/leads";

const edit = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/kanban/useUpdateLead", () => ({ useEditLead: () => ({ mutateAsync: edit, isPending: false }) }));
afterEach(() => { cleanup(); vi.useRealTimers(); edit.mockClear(); });

describe("compostos reais sem serviços", () => {
  it("filtro conserva debounce, snapshot completo, unread e troca de aba", async () => {
    vi.useFakeTimers();
    const change = vi.fn();
    const value = { tab: "unassigned" as const, search: "", onlyUnread: false, tag: "Teste" };
    render(<InboxFiltersView value={value} onChange={change}
      activeOrg={{ role: "agent", visibility_mode: "own" }} />);
    const search = screen.getByRole("textbox", { name: "Buscar conversas" });
    fireEvent.change(search, { target: { value: "exemplo" } });
    await vi.advanceTimersByTimeAsync(249);
    expect(change).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(change).toHaveBeenCalledWith({ ...value, search: "exemplo" });
    fireEvent.click(screen.getByRole("button", { name: "Não lidos" }));
    expect(change).toHaveBeenCalledWith({ ...value, onlyUnread: true });
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Minhas" }), { button: 0, ctrlKey: false });
    expect(change).toHaveBeenCalledWith({ ...value, tab: "mine" });
    expect(screen.queryByRole("tab", { name: "Todas" })).toBeNull();
  });

  it("estado vazio preserva heading, ações de link e callback sem ícone acessível duplicado", () => {
    const click = vi.fn();
    render(<EmptyState icon={ChatCircle} headline="Nenhuma conversa por aqui"
      subcopy="As novas conversas aparecerão quando chegarem."
      primary={{ label: "Tentar novamente", onClick: click }}
      secondary={{ label: "Ver referências", href: "#referencias" }} />);
    expect(screen.getByRole("heading", { name: "Nenhuma conversa por aqui" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver referências" })).toHaveAttribute("href", "#referencias");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(click).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("valor monetário inválido anuncia o erro associado e impede a mutação", async () => {
    render(<LeadFieldsForm lead={{ id: "sintetico", title: "Exemplo", tags: [] } as unknown as Lead} pipelineId="sintetico" />);
    const value = screen.getByLabelText("Valor (R$)");
    expect(value).toHaveAttribute("aria-invalid", "false");
    expect(value).not.toHaveAttribute("aria-describedby");
    fireEvent.change(value, { target: { value: "inválido" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(value).toHaveAttribute("aria-invalid", "true"));
    const error = screen.getByRole("alert");
    expect(error).toHaveTextContent("Valor inválido");
    expect(value).toHaveAttribute("aria-describedby", error.id);
    expect(edit).not.toHaveBeenCalled();
  });
});
