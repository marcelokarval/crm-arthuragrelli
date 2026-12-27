import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InboxLayout } from "@/components/inbox/InboxLayout";
import type { ConversationWithContact } from "@/hooks/inbox/useConversationsRealtime";
import type { Message } from "@/lib/types/messaging";
import type { ActiveOrg, AuthUser } from "@/lib/auth/types";

const state = vi.hoisted(() => ({ readonly: false, blocked: false, denied: [] as string[] }));
const forbid = vi.hoisted(() => (operation: string) => {
  state.denied.push(operation); throw new Error("Operação fora da prova isolada do Inbox");
});
vi.mock("@/hooks/auth/AuthProvider", () => ({
  useAuth: () => ({ user: currentUser(), activeOrg: org }),
  useUser: () => currentUser(), useActiveOrg: () => org,
  usePermission: () => true,
}));
// Abrir conversa REAL chama esta escrita. No teste ela é uma fronteira
// explicitamente substituída, não uma chamada ao serviço nem prova de unread.
vi.mock("@/hooks/inbox/useMarkAsRead", () => ({ useMarkAsRead: () => {} }));
vi.mock("@/hooks/realtime/useRealtimeChannel", () => ({
  useRealtimeChannel: () => ({ status: "closed", ultimaEntrega: { current: null } }),
}));
vi.mock("@/hooks/pipelines/useDefaultPipeline", () => ({
  useDefaultPipeline: () => ({ data: null, isError: false }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/app/inbox", useSearchParams: () => params,
  useRouter: () => ({ replace: () => forbid("navegação não exercitada") }),
}));
vi.mock("@/lib/api/client", () => ({
  apiClient: {
    get: async (path: string) => {
      if (path.startsWith("/api/v1/conversations?")) return {
        data: [conversation()], meta: { cursor: null, has_more: false },
      };
      if (path === "/api/v1/conversations/synthetic-conversation") return { data: conversation() };
      if (path === "/api/v1/conversations/synthetic-conversation/messages?limit=50") {
        return { data: [message], meta: { cursor: null, has_more: false } };
      }
      if (path === "/api/v1/conversations/synthetic-conversation/notes") return { data: [] };
      if (path === "/api/v1/conversations/synthetic-conversation/retention") return { data: {
        retentions: [{ id: "synthetic-retention", created_at: "2026-10-01T00:00:00Z",
          vetoed_gate: "pacing", vetoed_code: "daily_cap" }],
        context: { window_start_hour: 8, window_end_hour: 18, allow_sunday: false, timezone: "America/Sao_Paulo" },
      } };
      if (path === "/api/v1/contacts/synthetic-contact/crm-summary") return { data: {
        leads: [], orders: [], activities: [], demandas: [],
        fatos: [{ id: "synthetic-fact", headline: "Fato sintético", body: "Somente apresentação." }],
        historico: [],
      } };
      if (path === "/api/v1/conversations/counts") return { data: {
        fila: 1, automatico: 0, unassigned: 1, mine: 0, all: 1,
      } };
      if (path === "/api/v1/ai/automatico-ativo") return { data: { ativo: false } };
      if (path === "/api/v1/conversation-tags" || path === "/api/v1/channel-sessions" ||
          path === "/api/v1/message-templates" || path.startsWith("/api/v1/contacts?")) return { data: [] };
      if (path === "/api/v1/conversations/synthetic-conversation/draft-reply") return { data: { drafts: [] } };
      return forbid("GET inesperado: " + path);
    },
    post: () => forbid("POST"), patch: () => forbid("PATCH"),
    put: () => forbid("PUT"), delete: () => forbid("DELETE"),
  },
}));
const params = new URLSearchParams("filter=all");
const org: ActiveOrg = { orgId: "synthetic-org", name: "Organização sintética",
  role: "agent", visibility_mode: "all" };
function currentUser(): AuthUser {
  return {
    id: "synthetic-user", email: "fixture@example.invalid", full_name: "Usuário sintético",
    avatar_url: null, is_platform_admin: false, idioma: "pt-BR", locale: "pt-BR",
    timezone: "America/Sao_Paulo", organizations: [{
      organization_id: org.orgId, organization_name: org.name, role: "agent", locale: "pt-BR",
    }],
    support: state.readonly ? {
      id: "00000000-0000-4000-8000-000000000001", organization_id: org.orgId,
      actor_user_id: "synthetic-user", auth_session_id: "synthetic-session",
      previous_organization_id: null, expires_at: "2099-01-01T00:00:00Z",
      name: "Suporte sintético", locale: "pt-BR", access_mode: "support_readonly", status: "active",
    } : null,
  };
}
function conversation(): ConversationWithContact {
  return {
    id: "synthetic-conversation", organization_id: org.orgId, contact_id: "synthetic-contact",
    channel_session_id: "synthetic-channel", channel: "whatsapp", status: "open",
    status_changed_at: "2026-10-01T00:00:00Z", service_revision: 1,
    service_closed_at: null, service_started_at: "2026-10-01T00:00:00Z", current_demanda_id: null,
    assigned_to_user_id: null, assigned_to_user_name: null, assignee_kind: null,
    assigned_at: null, last_inbound_at: "2026-10-01T00:00:00Z", last_outbound_at: null,
    last_message_at: "2026-10-01T00:00:00Z", last_message_preview: "Mensagem sintética recebida.",
    unread_count_for_assignee: 0, is_group: false, group_chat_id: null, tags: [],
    metadata: {}, snooze_until: null, bot_silenced_until: null, comando_da_conversa: "aguardando",
    last_handoff_at: null, created_at: "2026-10-01T00:00:00Z", updated_at: "2026-10-01T00:00:00Z",
    contacts: { id: "synthetic-contact", name: "Contato sintético", display_name: null,
      phone_number: null, tags: [], is_blocked: state.blocked, is_anonymized: false,
      avatar_storage_path: null, force_human: false },
    channel_sessions: { phone_number: null, display_name: "Canal sintético", provider: null },
  };
}
const message: Message = {
  id: "synthetic-message", organization_id: "synthetic-org", conversation_id: "synthetic-conversation",
  channel_session_id: "synthetic-channel", contact_id: "synthetic-contact", external_id: null,
  type: "text", direction: "inbound", status: "delivered", ack: null, error_code: null,
  error_message: null, body: "Mensagem sintética recebida.", media_url: null, media_mime: null,
  media_size_bytes: null, media_storage_path: null, sent_via: "external_device",
  sent_by_user_id: null, sent_at: "2026-10-01T00:00:00Z", delivered_at: null,
  read_at: null, metadata: {}, edited_at: null, revoked_at: null, reply_to_message_id: null,
  created_at: "2026-10-01T00:00:00Z",
};
const clients: QueryClient[] = [];
function inbox() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  const element = () => <QueryClientProvider client={client}>
    <InboxLayout initialSelectedId="synthetic-conversation" />
  </QueryClientProvider>;
  const tree = render(element());
  return { ...tree, refreshAuth: () => tree.rerender(element()) };
}
function artifact(container: HTMLElement, state: string) {
  const base = process.env.ANALYTIC_INBOX_COMPOSITION_FIXTURE_PATH;
  if (!base) return;
  if (!isAbsolute(base)) throw new Error("Artefato requer caminho absoluto");
  writeFileSync(`${base}.${state}.html`, container.innerHTML);
}
beforeEach(() => {
  state.readonly = false; state.blocked = false; state.denied.length = 0;
  vi.stubGlobal("fetch", () => forbid("fetch"));
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: () => {} });
  Object.defineProperty(window, "matchMedia", { configurable: true,
    value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach(client => client.clear());
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  vi.unstubAllGlobals();
  expect(state.denied).toEqual([]);
});
describe("InboxLayout real com todos os slots reais", () => {
  it("integra conversa preenchida, aviso, composer e ficha, preservando rascunho após readonly", async () => {
    const user = userEvent.setup();
    const tree = inbox();
    await screen.findByText("Fato sintético");
    const thread = screen.getByRole("region", { name: "Histórico" });
    expect(await within(thread).findByText("Mensagem sintética recebida.")).toBeInTheDocument();
    expect(screen.getByTestId("retention-notice")).toHaveTextContent("Resposta segurada pela proteção do número");
    await user.type(screen.getByRole("textbox", { name: "Mensagem" }), "Rascunho sintético integrado");
    artifact(tree.container, "filled");
    state.readonly = true;
    tree.refreshAuth();
    expect(screen.getByText("Acompanhamento somente leitura")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Mensagem" })).not.toBeInTheDocument();
    state.readonly = false;
    tree.refreshAuth();
    expect(screen.getByRole("textbox", { name: "Mensagem" })).toHaveValue("Rascunho sintético integrado");
    await user.click(screen.getByRole("button", { name: "Ficha" }));
    const sheet = await screen.findByRole("dialog", { name: "Ficha do contato" });
    expect(await within(sheet).findByText("Fato sintético")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Ficha do contato" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Mensagem" })).toHaveValue("Rascunho sintético integrado");
  });
  it("voltar limpa seleção usando a lista real, e selecionar reabre os slots", async () => {
    const user = userEvent.setup();
    const tree = inbox();
    await screen.findByText("Fato sintético");
    await user.click(screen.getByRole("button", { name: "Conversas" }));
    expect(tree.container.querySelector('[data-ui="inbox-grid"]')).toHaveAttribute("data-selected", "false");
    expect(screen.getByText("Selecione uma conversa")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Contato sintético/ }));
    expect(await screen.findByRole("textbox", { name: "Mensagem" })).toBeInTheDocument();
    expect(tree.container.querySelector('[data-ui="inbox-grid"]')).toHaveAttribute("data-selected", "true");
  });
  it("contato bloqueado mantém histórico e ficha mas não oferece envio", async () => {
    state.blocked = true;
    const tree = inbox();
    await screen.findByText("Fato sintético");
    expect(screen.getByText("Contato bloqueado — envio de mensagens desabilitado.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Mensagem" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Histórico" })).toBeInTheDocument();
    artifact(tree.container, "blocked");
  });
});
