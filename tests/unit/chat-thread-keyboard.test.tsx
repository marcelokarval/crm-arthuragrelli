import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ChatThread } from "@/components/inbox/ChatThread";
import type { Note } from "@/lib/types/messaging";

const note: Note = {
  id: "synthetic-note", conversation_id: "synthetic-conversation",
  body: "Histórico sintético sem controle focável.", created_by_user_id: null,
  created_by_name: null, created_at: "2026-10-02T10:00:00Z",
};
vi.mock("@/hooks/inbox/useMessagesRealtime", () => ({
  useMessagesRealtime: () => ({ data: { pages: [] }, isLoading: false, isError: false, hasNextPage: false, realtimeStatus: "synthetic" }),
}));
vi.mock("@/hooks/inbox/useConversationNotes", () => ({ useConversationNotes: () => [note] }));
vi.mock("@/hooks/inbox/useDeleteNote", () => ({ useDeleteNote: () => ({ mutate: () => { throw Error("Escrita proibida"); } }) }));
vi.mock("@/hooks/ai/useDebugToggle", () => ({ useDebugToggle: () => ({ enabled: false }) }));
vi.mock("@/hooks/auth/AuthProvider", () => ({ useActiveOrg: () => null, useUser: () => ({ id: "synthetic-user" }) }));

describe("histórico do Inbox", () => {
  it("oferece entrada de teclado nomeada mesmo sem ações nas mensagens", () => {
    const html = renderToStaticMarkup(<ChatThread conversationId="synthetic-conversation" />);
    const doc = new DOMParser().parseFromString(html, "text/html");
    const scroller = doc.querySelector('[data-ui="inbox-thread-scroller"]');
    expect(scroller?.getAttribute("tabindex")).toBe("0");
    expect(scroller?.getAttribute("role")).toBe("region");
    expect(scroller?.getAttribute("aria-label")).toBe("Histórico");
    expect(scroller?.textContent).toContain(note.body);
  });
});
