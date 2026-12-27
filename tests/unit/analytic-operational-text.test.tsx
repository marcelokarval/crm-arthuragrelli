import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConversationListItem } from "@/components/inbox/ConversationListItem";
import { SeloDeAutoria } from "@/components/operacao/SeloDeAutoria";
import type { ConversationWithContact } from "@/hooks/inbox/useConversationsRealtime";

const conversation: ConversationWithContact = {
  id: "synthetic-conversation", organization_id: "synthetic-organization",
  contact_id: "synthetic-contact", channel_session_id: "synthetic-channel",
  channel: "whatsapp", status: "open", status_changed_at: "2026-01-01T12:00:00Z",
  assigned_to_user_id: null, assigned_to_user_name: null, assignee_kind: null,
  assigned_at: null, last_inbound_at: null, last_outbound_at: null,
  last_message_at: null, last_message_preview: "Prévia exclusivamente sintética",
  unread_count_for_assignee: 3, is_group: false, group_chat_id: null,
  tags: [], metadata: {}, snooze_until: null, bot_silenced_until: null,
  last_handoff_at: null, created_at: "2026-01-01T12:00:00Z",
  updated_at: "2026-01-01T12:00:00Z",
  contacts: {
    id: "synthetic-contact", display_name: "Conversa sintética", name: null,
    phone_number: null, tags: [], is_blocked: false, is_anonymized: false,
  },
};

describe("texto operacional real, sem serviços", () => {
  it("preserva posição de fila, seleção, leitura pendente e destino da autoria", () => {
    const select = vi.fn();
    const result = render(<section data-visual-mode="analytic">
      <ConversationListItem conversation={conversation} isSelected onSelect={select} queuePosition={2} />
      <SeloDeAutoria kind="ai" em={null} />
    </section>);
    const item = screen.getByRole("button");
    expect(item).toHaveAttribute("aria-current", "true");
    expect(screen.getByLabelText("Posição 2 na fila")).toHaveTextContent("2º");
    expect(screen.getByText("3")).toBeInTheDocument();
    fireEvent.click(item);
    expect(select).toHaveBeenCalledExactlyOnceWith("synthetic-conversation");
    expect(screen.getByRole("link", { name: /alterado pelo assistente/ })).toHaveAttribute("href", "/app/audit");
    const output = process.env.ANALYTIC_OPERATIONAL_TEXT_FIXTURE_PATH;
    if (output) {
      if (!isAbsolute(output)) throw new Error("Artefato requer caminho absoluto");
      writeFileSync(output, result.container.innerHTML, "utf8");
    }
  });

  it("não declara seleção ou autoria automática quando não existem", () => {
    render(<>
      <ConversationListItem conversation={conversation} isSelected={false} onSelect={() => {}} />
      <SeloDeAutoria kind="user" em={null} />
    </>);
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-current");
    expect(screen.queryByLabelText(/Posição/)).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
