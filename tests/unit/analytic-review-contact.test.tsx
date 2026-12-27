import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContactDetailClient } from "@/app/app/contacts/[id]/_client";
import type { Contact, TimelineItemView } from "@/lib/types/contacts";

const state = vi.hoisted(() => ({ anonymized: false, denied: [] as string[] }));
const forbid = vi.hoisted(() => (operation: string) => {
  state.denied.push(operation);
  throw new Error("Operação proibida na prova do dossiê");
});
vi.mock("@/hooks/auth/AuthProvider", () => ({
  useAuth: () => ({
    user: { is_platform_admin: false, support: { access_mode: "support_readonly" } },
    activeOrg: { orgId: "synthetic-org", role: "viewer" },
  }),
}));
vi.mock("@/hooks/pipelines/useDefaultPipeline", () => ({
  useDefaultPipeline: () => ({ data: undefined }),
}));
vi.mock("@/lib/api/client", () => ({
  apiClient: {
    get: async (path: string) => {
      if (path === "/api/v1/contacts/synthetic-contact") return {
        data: {
          ...contact,
          is_anonymized: state.anonymized,
          anonymized_at: state.anonymized ? "2026-10-01T00:00:00Z" : null,
        },
      };
      if (path === "/api/v1/contacts/synthetic-contact/timeline?limit=30") {
        return { data: [activity], meta: { has_more: false } };
      }
      return forbid("GET inesperado");
    },
    post: () => forbid("POST"), patch: () => forbid("PATCH"),
    put: () => forbid("PUT"), delete: () => forbid("DELETE"),
  },
}));
const contact: Contact = {
  id: "synthetic-contact", organization_id: "synthetic-org",
  name: "Contato sintético com nome extenso para conferir a composição do dossiê",
  display_name: null,
  email: "endereco.sintetico.extenso.para.validacao.de.quebra@example.invalid",
  email_normalized: "endereco.sintetico.extenso.para.validacao.de.quebra@example.invalid",
  phone_number: null, cpf_hash: null, birthdate: null,
  is_blocked: true, blocked_reason: "Fixture de apresentação",
  is_anonymized: false, anonymized_at: null, is_merged_into: null, merged_at: null,
  consent: {}, tags: ["Etiqueta sintética extensa para validação", "Outra etiqueta"],
  source: "manual", source_metadata: {}, custom_fields: {},
  created_at: "2026-10-01T00:00:00Z", updated_at: "2026-10-01T00:00:00Z",
  last_activity_at: null,
  conversa: { id: "synthetic-conversation", preview: "Prévia sintética sem pessoa real.",
    last_message_at: "2026-10-01T00:00:00Z", unread: 2 },
};
const activity: TimelineItemView = {
  id: "synthetic-activity", organization_id: "synthetic-org",
  lead_id: "synthetic-lead", contact_id: contact.id, source_module: "crm",
  source_id: null, type: "note", payload: { body: "Nota sintética do histórico" },
  metadata: {}, performed_at: "2026-10-01T12:00:00Z", performed_by_user_id: null,
  actor_kind: "system", actor_agent_id: null, reason: "Registro sintético sem efeitos.",
  evidence: null, actor_agent_name: null, actor_user_name: null,
};
const clients: QueryClient[] = [];
function dossier() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  return render(
    <QueryClientProvider client={client}><ContactDetailClient contactId={contact.id} /></QueryClientProvider>,
  );
}
function artifact(container: HTMLElement, state: string) {
  const base = process.env.ANALYTIC_CONTACT_FIXTURE_PATH;
  if (!base) return;
  if (!isAbsolute(base)) throw new Error("Artefato requer caminho absoluto");
  writeFileSync(`${base}.${state}.html`, container.innerHTML);
}
beforeEach(() => {
  state.anonymized = false;
  state.denied.length = 0;
  vi.stubGlobal("fetch", () => forbid("fetch"));
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach(client => client.clear());
  vi.unstubAllGlobals();
  expect(state.denied).toEqual([]);
});
describe("dossiê comercial real com dados sintéticos", () => {
  it("mostra cabeçalho longo, etiquetas, porta da conversa e timeline sem edição em suporte readonly", async () => {
    const user = userEvent.setup();
    const tree = dossier();
    expect(await screen.findByRole("heading", { level: 1, name: contact.name! })).toBeInTheDocument();
    expect(screen.getByText("Bloqueado")).toBeInTheDocument();
    expect(screen.getAllByText(contact.email!)).toHaveLength(2);
    expect(screen.getByRole("link", { name: /Abrir conversa no Inbox/ }))
      .toHaveAttribute("href", "/app/inbox?id=synthetic-conversation");
    expect(screen.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "LGPD" })).not.toBeInTheDocument();
    artifact(tree.container, "overview");
    await user.click(screen.getByRole("tab", { name: "Timeline" }));
    expect(await screen.findByText("Registro sintético sem efeitos.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
    artifact(tree.container, "timeline");
  });
  it("anonimizado conserva alerta e bloqueia edição sem operar anonimização", async () => {
    state.anonymized = true;
    const tree = dossier();
    expect(await screen.findByRole("alert")).toHaveTextContent("Contato anonimizado (LGPD)");
    expect(screen.getByText("Anonimizado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();
    artifact(tree.container, "anonymized");
  });
});
