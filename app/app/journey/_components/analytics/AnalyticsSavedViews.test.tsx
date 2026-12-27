import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AnalyticsSavedViews } from "./AnalyticsSavedViews";
import { syntheticResult, testId } from "./test-fixture";
import type { SavedView } from "@/lib/agrelli/journey/saved-views/contract";
import type { SavedViewsAdapter, SavedViewOperation } from "./analytics-saved-views";
import type { AnalyticsSavedViewsClient } from "./analytics-saved-views-client";
import { SAVED_VIEW_M3_VERSION } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
afterEach(cleanup);
const scope = { organizationId: testId(11), ownerId: testId(12), scopeKey: "pageA" };
const view: SavedView = {
  id: testId(50),
  organization_id: scope.organizationId,
  owner_user_id: scope.ownerId,
  revision: 1,
  definition: {
    contract_version: "journey.saved-view.v1",
    kind: "saved_view",
    name: "Visão pessoal",
    query: { ...syntheticResult().run.query, as_of: "2026-10-03T00:00:00.000001Z" },
  },
};
const operation: SavedViewOperation = {
  operation_id: testId(51),
  allocated_view_id: view.id,
  state: "pending",
  content: { action: "create", definition: view.definition },
  receipt: null,
};
const receipt = {
  operation_id: operation.operation_id,
  object_id: view.id,
  action: "create" as const,
  revision: 1,
  grant_id: null,
};
function client() {
  return {
    listViews: vi.fn<SavedViewsAdapter["listViews"]>(async () => ({
      ok: true,
      value: { items: [view], next_after: null },
    })),
    readView: vi.fn<SavedViewsAdapter["readView"]>(async () => ({ ok: true, value: view })),
    listPending: vi.fn<SavedViewsAdapter["listPending"]>(async () => ({
      ok: true,
      value: { items: [operation], next_after: null },
    })),
    readOperation: vi.fn<SavedViewsAdapter["readOperation"]>(async () => ({
      ok: true,
      value: { ...operation, state: "committed", receipt },
    })),
    issue: vi.fn<SavedViewsAdapter["issue"]>(async () => ({ ok: true, value: operation })),
    commit: vi.fn<SavedViewsAdapter["commit"]>(async () => ({ ok: true, value: receipt })),
    discard: vi.fn<SavedViewsAdapter["discard"]>(async () => ({
      ok: true,
      value: { operation_id: operation.operation_id, state: "discarded" },
    })),
    grants: vi.fn<SavedViewsAdapter["grants"]>(async () => ({
      ok: true,
      value: { items: [], next_after: null },
    })),
    m3History: vi.fn<AnalyticsSavedViewsClient["m3History"]>(async () => ({
      ok: true,
      value: { contract_version: SAVED_VIEW_M3_VERSION, view: "committed", object_id: view.id,
        items: [], next_after_revision: null },
    })),
  };
}
function props() {
  return {
    scope,
    client: client(),
    t: (s: string) => s,
    queryToSave: view.definition.query,
    applicationStatus: "unavailable" as const,
    onOpenDefinition: vi.fn(),
    onForbidden: vi.fn(),
  };
}
async function open() {
  fireEvent.click(screen.getByRole("button", { name: "Consultar visões" }));
  await screen.findByRole("button", { name: "Abrir definição" });
  fireEvent.click(screen.getByRole("button", { name: "Abrir definição" }));
  await screen.findByRole("heading", { name: "Visão pessoal · Versão 1" });
}
it("salva com um clique depois do nome, sem concessão implícita ou segundo diálogo", async () => {
  const p = props();
  render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  expect(screen.getByRole("button", { name: "Salvar visão" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Nome da visão"), { target: { value: "Visão pessoal" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar visão" }));
  await screen.findByText("Operação confirmada por nova consulta.");
  expect(p.client.issue).toHaveBeenCalledTimes(1);
  expect(p.client.issue.mock.calls[0]?.[0]).toEqual(operation.content);
  expect(p.client.commit).toHaveBeenCalledTimes(1);
  expect(p.client.grants).not.toHaveBeenCalled();
  expect(p.onOpenDefinition).not.toHaveBeenCalled();
});
it("abrir entrega a definição absoluta, sem emitir ou executar análise", async () => {
  const p = props();
  render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  await open();
  expect(p.onOpenDefinition).toHaveBeenCalledExactlyOnceWith(view.definition);
  expect(p.client.issue).not.toHaveBeenCalled();
  expect(p.client.commit).not.toHaveBeenCalled();
  expect(screen.getAllByText(view.definition.query.as_of).length).toBeGreaterThan(0);
});
it("abertura com callback de contexto entrega DTO completo sem duplicar callback legado", async () => {
  const p = { ...props(), onOpenView: vi.fn() };
  render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  await open();
  expect(p.onOpenView).toHaveBeenCalledExactlyOnceWith(view);
  expect(p.onOpenDefinition).not.toHaveBeenCalled();
  expect(p.client.issue).not.toHaveBeenCalled();
  expect(p.client.commit).not.toHaveBeenCalled();
});
it("consulta histórico M3 pessoal somente sob ação explícita na visão aberta", async () => {
  const p = props();
  render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  await open();
  expect(p.client.m3History).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Consultar alterações da IA" }));
  await screen.findByText("Nenhuma alteração confirmada pela IA.");
  expect(p.client.m3History).toHaveBeenCalledWith(view.id, null, expect.any(AbortSignal));
});
it("exclusão só envia mutação após confirmar nome e versão; confirma ausência depois", async () => {
  const p = props();
  render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  await open();
  const deletion: SavedViewOperation = {
    ...operation,
    content: { action: "delete", object_id: view.id, base_revision: 1 },
  };
  const deletionReceipt = { ...receipt, action: "delete" as const };
  p.client.issue.mockResolvedValue({ ok: true, value: deletion });
  p.client.commit.mockResolvedValue({ ok: true, value: deletionReceipt });
  p.client.readView.mockResolvedValue({ ok: false, code: "not_found" });
  fireEvent.click(screen.getByRole("button", { name: "Excluir visão" }));
  expect(p.client.issue).not.toHaveBeenCalled();
  const dialog = screen.getByRole("group", { name: "Confirmar exclusão" });
  expect(dialog).toHaveTextContent("Visão pessoal · Versão 1");
  fireEvent.click(within(dialog).getByRole("button", { name: "Confirmar exclusão" }));
  await screen.findByText("Operação confirmada por nova consulta.");
  expect(p.client.issue.mock.calls[0]?.[0]).toEqual(deletion.content);
  expect(
    screen.queryByRole("heading", { name: "Visão pessoal · Versão 1" }),
  ).not.toBeInTheDocument();
});
it("issue incerto só oferece consulta e não cria nova reserva", async () => {
  const p = props();
  p.client.issue.mockRejectedValue(new Error("lost"));
  render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  fireEvent.change(screen.getByLabelText("Nome da visão"), { target: { value: "Visão pessoal" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar visão" }));
  await screen.findByText(
    "Não foi possível confirmar a reserva. Consulte as operações pendentes antes de continuar.",
  );
  expect(screen.getByRole("button", { name: "Salvar visão" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Consultar operações pendentes" }));
  await screen.findByRole("button", { name: "Rever operação" });
  expect(p.client.issue).toHaveBeenCalledTimes(1);
  expect(p.client.commit).not.toHaveBeenCalled();
});
it("trocar ator da mesma organização remove nome e confirmação do ator anterior", async () => {
  const p = props();
  const { rerender } = render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  await open();
  fireEvent.change(screen.getByLabelText("Nome da visão"), { target: { value: "Rascunho" } });
  fireEvent.click(screen.getByRole("button", { name: "Excluir visão" }));
  rerender(<AnalyticsSavedViews {...p} scope={{ ...scope, ownerId: testId(99) }} />);
  await act(async () => {});
  expect(screen.getByLabelText("Nome da visão")).toHaveValue("");
  expect(screen.queryByRole("group", { name: "Confirmar exclusão" })).not.toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Visão pessoal · Versão 1" }),
  ).not.toBeInTheDocument();
  expect(p.client.issue).not.toHaveBeenCalled();
});
it("forbidden permanece bloqueado após trocar callback ou adapter na mesma identidade", async () => {
  const p = props();
  p.client.listViews.mockResolvedValue({ ok: false, code: "forbidden" });
  const { rerender } = render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  fireEvent.click(screen.getByRole("button", { name: "Consultar visões" }));
  await screen.findByText("Você não tem acesso às visões pessoais neste contexto.");
  rerender(<AnalyticsSavedViews {...p} client={client()} onForbidden={vi.fn()} />);
  expect(screen.queryByLabelText("Nome da visão")).not.toBeInTheDocument();
  expect(p.onForbidden).toHaveBeenCalledTimes(1);
});
it("pending recuperado aguarda retomada humana e usa a operação original", async () => {
  const p = props();
  p.client.readOperation.mockResolvedValue({ ok: true, value: operation });
  render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  fireEvent.click(screen.getByRole("button", { name: "Consultar operações pendentes" }));
  fireEvent.click(await screen.findByRole("button", { name: "Rever operação" }));
  await screen.findByRole("button", { name: "Confirmar retomada" });
  expect(p.client.commit).not.toHaveBeenCalled();
  p.client.readOperation
    .mockResolvedValueOnce({ ok: true, value: operation })
    .mockResolvedValue({ ok: true, value: { ...operation, state: "committed", receipt } });
  fireEvent.click(screen.getByRole("button", { name: "Confirmar retomada" }));
  await waitFor(() => expect(p.client.commit).toHaveBeenCalledTimes(1));
  expect(p.client.issue).not.toHaveBeenCalled();
  expect(p.client.commit.mock.calls[0]?.slice(0, 2)).toEqual([
    operation.operation_id,
    operation.content,
  ]);
});

it("troca de adapter não remonta UI nem libera Salvar após issue incerto", async () => {
  const p = props();
  p.client.issue.mockRejectedValue(new Error("lost"));
  const { rerender } = render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  fireEvent.change(screen.getByLabelText("Nome da visão"), { target: { value: "Visão pessoal" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar visão" }));
  await screen.findByText(
    "Não foi possível confirmar a reserva. Consulte as operações pendentes antes de continuar.",
  );
  const next = client();
  rerender(<AnalyticsSavedViews {...p} client={next} />);
  await act(async () => {});
  expect(screen.getByRole("button", { name: "Salvar visão" })).toBeDisabled();
  expect(screen.getByLabelText("Nome da visão")).toHaveValue("Visão pessoal");
  expect(next.issue).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Consultar operações pendentes" }));
  await screen.findByRole("button", { name: "Rever operação" });
  expect(next.listPending).toHaveBeenCalledTimes(1);
  expect(p.client.listPending).not.toHaveBeenCalled();
});
it("reordenar propriedades de scope não remonta UI proibida", async () => {
  const p = props();
  p.client.listViews.mockResolvedValue({ ok: false, code: "forbidden" });
  const { rerender } = render(<AnalyticsSavedViews {...p} />);
  await act(async () => {});
  fireEvent.click(screen.getByRole("button", { name: "Consultar visões" }));
  await screen.findByText("Você não tem acesso às visões pessoais neste contexto.");
  rerender(
    <AnalyticsSavedViews
      {...p}
      scope={{
        scopeKey: scope.scopeKey,
        ownerId: scope.ownerId,
        organizationId: scope.organizationId,
      }}
    />,
  );
  await act(async () => {});
  expect(screen.queryByLabelText("Nome da visão")).not.toBeInTheDocument();
  expect(p.onForbidden).toHaveBeenCalledTimes(1);
});
