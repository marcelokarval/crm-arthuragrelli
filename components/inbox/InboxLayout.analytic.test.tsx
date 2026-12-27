import { useEffect, useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Prova de continuidade da composição com dependências sintéticas. Não prova
// transporte, autorização, envio ou medidas de CSS (estas exigem navegador).
const fixture = vi.hoisted(() => ({
  conversation: { id: "synthetic-conversation", status: "open", contact_id: "synthetic-contact", contacts: { name: "Pessoa sintética" } },
  state: "loaded" as "loaded" | "loading" | "missing",
  mounted: vi.fn(),
  unmounted: vi.fn(),
  filtersMounted: vi.fn(),
  filtersUnmounted: vi.fn(),
  listMounted: vi.fn(),
  listUnmounted: vi.fn(),
  threadMounted: vi.fn(),
  threadUnmounted: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/app/inbox", useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/hooks/auth/AuthProvider", () => ({ useAuth: () => ({ user: { id: "synthetic-user" }, activeOrg: { orgId: "synthetic-org" } }) }));
vi.mock("@/hooks/inbox/useConversationsRealtime", () => ({ useConversationsRealtime: () => ({ data: { pages: [] }, realtimeStatus: "synthetic" }) }));
vi.mock("@/hooks/inbox/useConversation", () => ({
  useConversation: () => ({ data: fixture.state === "loaded" ? fixture.conversation : null, isPending: fixture.state === "loading", error: fixture.state === "missing" ? "missing" : null }),
  isNotFound: (error: unknown) => error === "missing",
}));
vi.mock("@/hooks/inbox/useMarkAsRead", () => ({ useMarkAsRead: vi.fn() }));
vi.mock("@/hooks/inbox/useClaimConversation", () => ({ useClaimConversation: () => ({ mutate: vi.fn() }) }));
vi.mock("@/hooks/inbox/useCloseConversation", () => ({ useCloseConversation: () => ({ mutate: vi.fn() }) }));
vi.mock("@/hooks/ai/useAutomaticoAtivo", () => ({ useAutomaticoAtivo: () => ({ data: false }) }));
vi.mock("./ConversationList", () => ({ ConversationList: function ListProbe() {
  useEffect(() => { fixture.listMounted(); return () => { fixture.listUnmounted(); }; }, []);
  return <div>Lista sintética</div>;
} }));
vi.mock("./InboxFilters", () => ({ InboxFilters: function FiltersProbe() {
  const [search, setSearch] = useState("");
  useEffect(() => { fixture.filtersMounted(); return () => { fixture.filtersUnmounted(); }; }, []);
  return <input aria-label="Busca sintética" value={search} onChange={(event) => setSearch(event.target.value)} />;
} }));
vi.mock("./ChatThread", () => ({ ChatThread: function ThreadProbe() {
  useEffect(() => { fixture.threadMounted(); return () => { fixture.threadUnmounted(); }; }, []);
  return <div>Thread sintético</div>;
} }));
vi.mock("./Composer", () => ({ Composer: function StatefulComposerProbe() {
  const [draft, setDraft] = useState("");
  useEffect(() => { fixture.mounted(); return () => { fixture.unmounted(); }; }, []);
  return <textarea aria-label="Rascunho sintético" value={draft} onChange={(event) => setDraft(event.target.value)} />;
} }));
vi.mock("./ConversationHeader", () => ({ ConversationHeader: () => null }));
vi.mock("./RetentionNotice", () => ({ RetentionNotice: () => null }));
vi.mock("./CRMSidePanel", () => ({ CRMSidePanel: () => <div>Ficha sintética</div> }));
vi.mock("./InboxKeyboardShortcuts", () => ({ InboxKeyboardShortcuts: () => null }));
vi.mock("./ShortcutsHelpDialog", () => ({ ShortcutsHelpDialog: () => null }));
vi.mock("@/components/inbox/JanelaFechadaAviso", () => ({ JanelaFechadaAviso: () => null }));
import { InboxLayout } from "./InboxLayout";

beforeEach(() => {
  fixture.state = "loaded";
  fixture.mounted.mockClear(); fixture.unmounted.mockClear();
  fixture.filtersMounted.mockClear(); fixture.filtersUnmounted.mockClear();
  fixture.listMounted.mockClear(); fixture.listUnmounted.mockClear();
  fixture.threadMounted.mockClear(); fixture.threadUnmounted.mockClear();
  vi.stubGlobal("fetch", () => { throw new Error("Rede proibida nesta prova sintética"); });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function frame(theme: string, collapsed: boolean, mode = "analytic") {
  return <div data-visual-mode={mode} data-theme={theme} data-collapsed={collapsed}>
    <InboxLayout initialSelectedId="synthetic-conversation" />
  </div>;
}

describe("Inbox analítico — continuidade estrutural", () => {
  it("preserva a instância e o estado local do composer ao mudar tema e sidebar", () => {
    const view = render(frame("light", false));
    const composer = screen.getByLabelText("Rascunho sintético") as HTMLTextAreaElement;
    fireEvent.change(composer, { target: { value: "rascunho preservado" } });
    view.rerender(frame("dark", true));
    expect(screen.getByLabelText("Rascunho sintético")).toBe(composer);
    expect(composer.value).toBe("rascunho preservado");
    expect(fixture.mounted).toHaveBeenCalledTimes(1);
    expect(fixture.unmounted).not.toHaveBeenCalled();
    expect(screen.getAllByText("Thread sintético")).toHaveLength(1);
    expect(fixture.threadMounted).toHaveBeenCalledTimes(1);
    expect(fixture.threadUnmounted).not.toHaveBeenCalled();
  });
  it("mantém uma única busca e lista ao alternar apresentação e voltar da seleção", () => {
    const view = render(frame("light", false));
    const search = screen.getByLabelText("Busca sintética") as HTMLInputElement;
    const list = screen.getByText("Lista sintética");
    fireEvent.change(search, { target: { value: "recorte preservado" } });
    view.rerender(frame("dark", true, "legacy"));
    expect(screen.getByLabelText("Busca sintética")).toBe(search);
    expect(screen.getByText("Lista sintética")).toBe(list);
    expect(screen.getByLabelText("Rascunho sintético")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Conversas" }));
    view.rerender(frame("dark", false));
    expect(screen.getAllByLabelText("Busca sintética")).toHaveLength(1);
    expect(screen.getByLabelText("Busca sintética")).toBe(search);
    expect(search.value).toBe("recorte preservado");
    expect(screen.getByText("Lista sintética")).toBe(list);
    expect(fixture.filtersMounted).toHaveBeenCalledTimes(1);
    expect(fixture.filtersUnmounted).not.toHaveBeenCalled();
    expect(fixture.listMounted).toHaveBeenCalledTimes(1);
    expect(fixture.listUnmounted).not.toHaveBeenCalled();
  });
  it.each(["loading", "missing"] as const)("mantém o voltar durante %s e limpa a seleção", (state) => {
    fixture.state = state;
    const { container } = render(frame("light", false));
    expect(container.querySelector('[data-ui="inbox-grid"]')?.getAttribute("data-selected")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Conversas" }));
    expect(container.querySelector('[data-ui="inbox-grid"]')?.getAttribute("data-selected")).toBe("false");
    expect(screen.queryByRole("button", { name: "Conversas" })).toBeNull();
  });
  it("mantém uma única porta da ficha e abre o Sheet acessível", () => {
    render(frame("light", false));
    fireEvent.click(screen.getByRole("button", { name: "Ficha" }));
    expect(screen.getByRole("dialog", { name: "Ficha do contato" })).toBeTruthy();
  });
});
