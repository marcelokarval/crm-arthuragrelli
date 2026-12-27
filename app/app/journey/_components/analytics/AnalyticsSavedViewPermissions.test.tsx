import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { AnalyticsSavedViewPermissions } from "./AnalyticsSavedViewPermissions";
import { syntheticResult, testId } from "./test-fixture";
import type { SavedView } from "@/lib/agrelli/journey/saved-views/contract";
import type { SavedViewGrantsPage } from "./analytics-saved-views";
afterEach(cleanup);
const view: SavedView = {
  id: testId(50),
  organization_id: testId(11),
  owner_user_id: testId(12),
  revision: 1,
  definition: {
    contract_version: "journey.saved-view.v1",
    kind: "saved_view",
    name: "Visão pessoal",
    query: syntheticResult().run.query,
  },
};
const grant: SavedViewGrantsPage["items"][number] = {
  grant_id: testId(60),
  object_id: view.id,
  executor: "journey_assistant",
  executor_version: "journey.assistant.v1",
  operations: ["update"],
  valid_from: "2026-10-03T00:00:00.000001Z",
  valid_until: "2026-10-04T00:00:00.000002Z",
  max_applications: 3,
  consumed: 1,
  state: "active",
  revoked_at: null,
};
function props() {
  return {
    view,
    grants: { status: "ready" as const, value: { items: [grant], next_after: null } },
    applicationStatus: "unavailable" as const,
    disabled: false,
    t: (s: string) => s,
    onLoad: vi.fn(),
    onGrant: vi.fn(),
    onRevoke: vi.fn(),
  };
}
function fill() {
  fireEvent.click(screen.getByRole("checkbox", { name: "Atualizar visão" }));
  fireEvent.change(screen.getByLabelText("Válida a partir de"), {
    target: { value: grant.valid_from },
  });
  fireEvent.change(screen.getByLabelText("Válida até"), { target: { value: grant.valid_until } });
  fireEvent.change(screen.getByLabelText("Máximo de aplicações"), { target: { value: "3" } });
}
it("nenhum nome de operação, validade ou quota é escolhido automaticamente; grant ativo não habilita IA", () => {
  const p = props();
  render(<AnalyticsSavedViewPermissions {...p} />);
  expect(screen.getByRole("checkbox", { name: "Atualizar visão" })).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Reverter visão" })).not.toBeChecked();
  expect(screen.getByLabelText("Válida a partir de")).toHaveValue("");
  expect(screen.getByLabelText("Válida até")).toHaveValue("");
  expect(screen.getByLabelText("Máximo de aplicações")).toHaveValue("");
  expect(
    screen.getByText(
      "Aplicação por IA indisponível. Uma permissão vigente não habilita esse recurso.",
    ),
  ).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Revisar permissão" }));
  expect(p.onGrant).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Preencha operações, validade e limite válidos.",
  );
});
it("concessão exige confirmação do alvo e parâmetros exatos; mantém microssegundos", () => {
  const p = props();
  render(<AnalyticsSavedViewPermissions {...p} />);
  fill();
  fireEvent.click(screen.getByRole("button", { name: "Revisar permissão" }));
  const confirmation = screen.getByRole("group", { name: "Confirmar permissão" });
  expect(confirmation).toHaveTextContent("Visão pessoal · Versão 1");
  expect(confirmation).toHaveTextContent(grant.valid_from);
  expect(confirmation).toHaveTextContent(grant.valid_until);
  expect(p.onGrant).not.toHaveBeenCalled();
  fireEvent.click(within(confirmation).getByRole("button", { name: "Confirmar permissão" }));
  expect(p.onGrant).toHaveBeenCalledExactlyOnceWith({
    operations: ["update"],
    valid_from: grant.valid_from,
    valid_until: grant.valid_until,
    max_applications: 3,
  });
});
it("editar parâmetro ou trocar versão invalida confirmação anterior", () => {
  const p = props();
  const { rerender } = render(<AnalyticsSavedViewPermissions {...p} />);
  fill();
  fireEvent.click(screen.getByRole("button", { name: "Revisar permissão" }));
  fireEvent.change(screen.getByLabelText("Máximo de aplicações"), { target: { value: "4" } });
  expect(screen.queryByRole("group", { name: "Confirmar permissão" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Revisar permissão" }));
  rerender(<AnalyticsSavedViewPermissions {...p} view={{ ...view, revision: 2 }} />);
  expect(screen.queryByRole("group", { name: "Confirmar permissão" })).not.toBeInTheDocument();
  expect(screen.getByLabelText("Máximo de aplicações")).toHaveValue("");
  expect(p.onGrant).not.toHaveBeenCalled();
});
it("revogação é explícita e refere o grant exibido, sem mutar na consulta", () => {
  const p = props();
  render(<AnalyticsSavedViewPermissions {...p} />);
  fireEvent.click(screen.getByRole("button", { name: "Consultar permissões" }));
  expect(p.onLoad).toHaveBeenCalledTimes(1);
  expect(p.onRevoke).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Revogar permissão" }));
  const confirmation = screen.getByRole("group", { name: "Confirmar revogação" });
  expect(confirmation).toHaveTextContent("Visão pessoal");
  expect(confirmation).toHaveTextContent(grant.valid_until);
  expect(p.onRevoke).not.toHaveBeenCalled();
  fireEvent.click(within(confirmation).getByRole("button", { name: "Confirmar revogação" }));
  expect(p.onRevoke).toHaveBeenCalledExactlyOnceWith(grant);
});
it("validades menores que um milissegundo são validadas sem arredondar", () => {
  const p = props();
  render(<AnalyticsSavedViewPermissions {...p} />);
  fill();
  fireEvent.change(screen.getByLabelText("Válida até"), {
    target: { value: "2026-10-03T00:00:00.000002Z" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Revisar permissão" }));
  expect(screen.getByRole("group", { name: "Confirmar permissão" })).toHaveTextContent(
    "2026-10-03T00:00:00.000002Z",
  );
});
