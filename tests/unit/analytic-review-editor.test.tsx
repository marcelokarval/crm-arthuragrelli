import { writeFileSync } from "node:fs";
import { isAbsolute } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentForm } from "@/app/app/ai/agents/[id]/_components/AgentForm";
import { AgentTabs } from "@/app/app/ai/agents/[id]/_components/AgentTabs";
import type { AgentRow } from "@/hooks/ai/useAgent";
import type { AgentVersionRow } from "@/hooks/ai/useAgentVersions";

const denied = vi.hoisted(() => [] as string[]);
const forbid = vi.hoisted(() => (operation: string) => {
  denied.push(operation);
  throw new Error("Operação fora da prova de apresentação");
});
vi.mock("@/app/app/ai/agents/[id]/_actions", () => ({
  saveAgentDraftAction: () => forbid("salvar"),
  publishAgentAction: () => forbid("publicar"),
  createMcpAgentAction: () => forbid("criar"),
  revertToVersionAction: () => forbid("reverter"),
}));
vi.mock("@/hooks/realtime/useRealtimeChannel", () => ({
  useRealtimeChannel: () => forbid("realtime fora do recorte"),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: () => forbid("navegar"), refresh: () => forbid("recarregar"),
  }),
}));
vi.mock("@/lib/api/client", () => ({
  apiClient: {
    get: async (path: string) => {
      if (path === "/api/v1/ai/providers/anthropic/models") return { data: { models: [] } };
      if (path === "/api/v1/mcp/tools") return { data: { tools: [] } };
      if (path === "/api/v1/ai/followup-flows") return { data: [] };
      return forbid("GET inesperado");
    },
    post: () => forbid("POST"), put: () => forbid("PUT"),
    patch: () => forbid("PATCH"), delete: () => forbid("DELETE"),
  },
}));
const clients: QueryClient[] = [];
const agent: AgentRow = {
  id: "synthetic-agent", organization_id: "synthetic-org",
  name: "Agente sintético de atendimento e organização com nome extenso",
  description: "Descrição sintética preservada, sem vínculo com pessoa ou provider.",
  model: "claude-sonnet-4-6", system_prompt: "Prompt sintético de referência",
  is_active: true, is_default: false, config: {}, guardrails: null,
  active_kb_version_id: null, kind: "mcp_agent", priority: 50,
  published_version_id: null, paused_at: null, operation_mode: "assisted",
  operation_revision: 1, versao_publicada: null, archived_at: null,
  created_at: "2026-10-01T00:00:00Z", updated_at: "2026-10-01T00:00:00Z",
};
const draft: AgentVersionRow = {
  id: "synthetic-version", organization_id: "synthetic-org", agent_id: agent.id,
  version_number: 2, system_prompt: "Instrução sintética preenchida e preservada.",
  provider: "anthropic", model: "claude-sonnet-4-6", credential_id: "synthetic-credential",
  tool_ids: [], trigger_config: null, channel_session_id: "synthetic-channel",
  max_steps: 10, token_budget: 8000, cost_budget_cents: 100,
  history_message_window: 20, history_token_window: 4000,
  handoff_keywords: ["humano"], handoff_tool_enabled: true, cases_enabled: true,
  operator_enabled: false, operator_model: null, operator_tool_ids: [],
  pipeline_ids: [], knowledge_source_ids: [], split_messages: true, split_max_chars: 500,
  followup: { enabled: false, flow_pointer_ids: [] }, status: "draft",
  published_at: null, superseded_at: null,
  created_at: "2026-10-01T00:00:00Z", created_by: null,
};
beforeEach(() => {
  denied.length = 0;
  vi.stubGlobal("fetch", () => forbid("fetch"));
});
function editor() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  return render(
    <QueryClientProvider client={client}>
      <AgentForm mode="create" credentials={[]} channelSessions={[]} />
    </QueryClientProvider>,
  );
}
afterEach(() => {
  cleanup();
  clients.splice(0).forEach(client => client.clear());
  vi.unstubAllGlobals();
  expect(denied).toEqual([]);
});

describe("editor de agente como composição distinta", () => {
  it("AgentTabs preenchido mantém versão e somente leitura ao navegar para teste e histórico", async () => {
    const user = userEvent.setup();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    clients.push(client);
    const tree = render(
      <QueryClientProvider client={client}>
        <AgentTabs agent={agent} draft={draft} published={null} base={draft}
          versions={[draft]} credentials={[]} channelSessions={[]} readOnly />
      </QueryClientProvider>,
    );
    await screen.findByText("Nenhum fluxo publicado ainda.", { exact: false });
    expect(screen.getByRole("heading", { level: 1, name: agent.name })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(agent.name);
    expect(screen.getByRole("textbox", { name: "Nome" })).toBeDisabled();
    expect(screen.getByDisplayValue(draft.system_prompt)).toBeDisabled();
    expect(screen.getByRole("button", { name: "Salvar rascunho" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Publicar v2" })).toBeDisabled();
    const path = process.env.ANALYTIC_EDITOR_FIXTURE_PATH;
    if (path) {
      if (!isAbsolute(path)) throw new Error("Artefato requer caminho absoluto");
      writeFileSync(`${path}.filled.html`, tree.container.innerHTML);
    }
    await user.click(screen.getByRole("tab", { name: "Teste" }));
    expect(screen.getByRole("button", { name: "Executar teste" })).toBeDisabled();
    expect(screen.getByLabelText("Mensagem do cliente (sample)")).toBeDisabled();
    await user.click(screen.getByRole("tab", { name: "Histórico" }));
    expect(screen.getByText("v2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reverter" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Configuração" }));
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(agent.name);
    // Os painéis externos desmontam ao trocar abas no contrato atual.
    // Isto prova reidratação da versão, não persistência de edição não salva.
  });
  it("oferece título de página de primeiro nível", async () => {
    editor();
    await screen.findByText("Nenhum fluxo publicado ainda.", { exact: false });
    expect(screen.getByRole("heading", { level: 1, name: "Novo agente" })).toBeInTheDocument();
  });
  it("troca de papel sem apagar rascunho nem criar/publicar agente", async () => {
    const user = userEvent.setup();
    const tree = editor();
    await user.type(screen.getByRole("textbox", { name: "Nome" }), "Agente sintético");
    await user.click(screen.getByRole("tab", { name: "Organiza o sistema" }));
    expect(screen.getByRole("tab", { name: "Organiza o sistema" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: "Conversa com o cliente" }));
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Agente sintético");
    expect(screen.getByRole("button", { name: "Criar agente" })).toBeDisabled();
    const path = process.env.ANALYTIC_EDITOR_FIXTURE_PATH;
    if (path) {
      if (!isAbsolute(path)) throw new Error("Artefato requer caminho absoluto");
      writeFileSync(path, tree.container.innerHTML);
    }
  });
});
