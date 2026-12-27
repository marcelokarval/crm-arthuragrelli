import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { useAnalyticsWorkspace } from "./analytics-workspace";
import type { ComponentProps } from "react";
import { AnalyticsWorkspace } from "./AnalyticsWorkspace";
import type { JourneyAnalytics } from "./JourneyAnalytics";
import { createAnalyticsClient } from "./analytics-client";
import type { AnalyticsSavedViewsClient } from "./analytics-saved-views-client";
import { syntheticResult, testId } from "./test-fixture";
import { analyticsPageKey, type AnalyticsQuery } from "@/lib/agrelli/journey/analytics/contract";
import {
  JOURNEY_RETAINED_VERSIONS,
  journeyConfigurationSchema,
} from "@/lib/agrelli/journey/analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "@/lib/agrelli/journey/analytics/investigator-contract";
import type { SavedView } from "@/lib/agrelli/journey/saved-views/contract";
import { SAVED_VIEW_M3_VERSION } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
vi.mock("./JourneyAnalytics", () => ({
  JourneyAnalytics: ({ state, actions }: ComponentProps<typeof JourneyAnalytics>) => (
    <div data-testid="analytics-state">
      {state.status}
      {state.status === "ready" && (
        <button
          onClick={() =>
            void actions?.applyQuery?.({
              ...state.result.run.query,
              filters: [
                {
                  scope: "entry",
                  correlation: "same_arrival_snapshot",
                  predicates: [{ field: "signal.vpn", operator: "eq", value: true }],
                },
              ],
            })
          }
        >
          Filtro sintético
        </button>
      )}
    </div>
  ),
}));
afterEach(cleanup);
const initial = syntheticResult(),
  actorId = testId(12);
const config = journeyConfigurationSchema.parse({
  organization_id: initial.run.organization_id,
  connection_id: initial.run.query.connection_id,
  funnel_version_id: initial.run.query.funnel_version_id,
  configuration_version: "synthetic.v1",
  analytic_origin: initial.run.inputs.anchor_replay.partition_origin,
  policy: initial.run.query.policy,
  entry_pages: initial.run.query.entry_pages,
  target_pages: initial.run.query.target_pages,
  known_history_gaps: [],
  retention: { version: "synthetic.v1", run_ttl_ms: 10000, cursor_ttl_ms: 1000 },
  versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "synthetic.v1" },
  labels: [...initial.run.query.entry_pages, ...initial.run.query.target_pages].map(
    (page, index) => ({
      page: analyticsPageKey(page),
      label: index ? "Alvo salvo" : "Entrada salva",
    }),
  ),
  investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
});
const query: AnalyticsQuery = {
  ...initial.run.query,
  cohort: {
    ...initial.run.query.cohort,
    from: "2026-10-01T00:00:00.000001Z",
    to: "2026-10-02T00:00:00.000002Z",
  },
  as_of: "2026-10-03T00:00:00.000003Z",
  filters: [
    {
      scope: "entry",
      correlation: "same_arrival_snapshot",
      predicates: [
        { field: "device.device", operator: "eq", value: "iphone" },
        { field: "signal.vpn", operator: "eq", value: false },
      ],
    },
  ],
};
const view: SavedView = {
  id: testId(50),
  organization_id: config.organization_id,
  owner_user_id: actorId,
  revision: 1,
  definition: {
    contract_version: "journey.saved-view.v1",
    kind: "saved_view",
    name: "Visão absoluta",
    query,
  },
};
const response = (data: unknown) => new Response(JSON.stringify({ data }), { status: 200 });
const failed = (code: string) =>
  new Response(JSON.stringify({ error: { code, message: "synthetic" } }), {
    status: code === "run_expired" ? 410 : 403,
  });
function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function harness(
  override?: (body: Record<string, unknown>) => Response | Promise<Response> | undefined,
) {
  const fetcher = vi.fn<typeof fetch>(async (_url, init) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    const special = override?.(body);
    if (special) return special;
    if (body.operation === "list_configurations") return response({ items: [], next_after: null });
    if (body.operation === "standard_questions") return failed("unavailable");
    if (body.operation === "read_configuration") return response(config);
    if (body.operation === "execute") {
      const result = syntheticResult();
      result.run.query = body.query as AnalyticsQuery;
      result.run.created_at = "2026-10-03T00:00:00.001Z";
      result.quality.bounds.known_at = result.run.query.as_of;
      return response(result);
    }
    throw new Error("unexpected synthetic operation");
  });
  return {
    client: createAnalyticsClient(fetcher),
    fetcher,
    operations: () =>
      fetcher.mock.calls.map(
        ([, init]) => JSON.parse(String(init?.body)) as Record<string, unknown>,
      ),
  };
}
function personal() {
  return {
    capabilities: vi.fn<AnalyticsSavedViewsClient["capabilities"]>(async () => ({
      ok: true,
      value: { application: "unavailable" },
    })),
    limits: vi.fn<AnalyticsSavedViewsClient["limits"]>(async () => ({
      ok: false,
      code: "unavailable",
    })),
    listViews: vi.fn<AnalyticsSavedViewsClient["listViews"]>(async () => ({
      ok: true,
      value: { items: [view], next_after: null },
    })),
    readView: vi.fn<AnalyticsSavedViewsClient["readView"]>(async () => ({ ok: true, value: view })),
    listPending: vi.fn<AnalyticsSavedViewsClient["listPending"]>(async () => ({
      ok: true,
      value: { items: [], next_after: null },
    })),
    readOperation: vi.fn<AnalyticsSavedViewsClient["readOperation"]>(async () => ({
      ok: false,
      code: "not_found",
    })),
    issue: vi.fn<AnalyticsSavedViewsClient["issue"]>(async () => ({
      ok: false,
      code: "unavailable",
    })),
    commit: vi.fn<AnalyticsSavedViewsClient["commit"]>(async () => ({
      ok: false,
      code: "unavailable",
    })),
    discard: vi.fn<AnalyticsSavedViewsClient["discard"]>(async () => ({
      ok: false,
      code: "unavailable",
    })),
    grants: vi.fn<AnalyticsSavedViewsClient["grants"]>(async () => ({
      ok: true,
      value: { items: [], next_after: null },
    })),
    m3History: vi.fn<AnalyticsSavedViewsClient["m3History"]>(async () => ({
      ok: true,
      value: { contract_version: SAVED_VIEW_M3_VERSION, view: "committed",
        object_id: view.id, items: [], next_after_revision: null },
    })),
  };
}
function props(h = harness(), p = personal()) {
  return {
    organizationId: config.organization_id,
    actorId,
    t: (s: string) => s,
    locale: "pt-BR",
    client: h.client,
    savedViewsClient: p,
  };
}
async function open() {
  fireEvent.click(await screen.findByRole("button", { name: "Consultar visões" }));
  fireEvent.click(await screen.findByRole("button", { name: "Abrir definição" }));
  await screen.findByRole("button", { name: "Preparar nova consulta" });
}
it("abre fora do catálogo com configuração fresca e só executa query absoluta na ação humana", async () => {
  const h = harness(),
    p = personal();
  render(<AnalyticsWorkspace {...props(h, p)} />);
  await act(async () => {});
  await open();
  expect(h.operations().filter((x) => x.operation === "read_configuration")).toEqual([
    { operation: "read_configuration", funnel_version_id: query.funnel_version_id },
  ]);
  expect(h.operations().some((x) => x.operation === "execute")).toBe(false);
  expect(screen.queryByLabelText("Início da coorte em UTC")).not.toBeInTheDocument();
  expect(screen.getAllByText(query.as_of).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await waitFor(() => expect(screen.getByTestId("analytics-state")).toHaveTextContent("ready"));
  expect(h.operations().filter((x) => x.operation === "read_configuration")).toHaveLength(2);
  expect(h.operations().find((x) => x.operation === "execute")?.query).toEqual(query);
  expect(p.issue).not.toHaveBeenCalled();
});
it("nova consulta sai explicitamente da definição e começa sem datas, modo, fuso ou filtros", async () => {
  const h = harness();
  render(<AnalyticsWorkspace {...props(h)} />);
  await act(async () => {});
  await open();
  fireEvent.click(screen.getByRole("button", { name: "Preparar nova consulta" }));
  expect(screen.getByLabelText("Início da coorte em UTC")).toHaveValue("");
  expect(screen.getByLabelText("Fuso da coorte")).toHaveValue("");
  expect(screen.getByRole("button", { name: "Executar análise" })).toBeDisabled();
  expect(h.operations().some((x) => x.operation === "execute")).toBe(false);
});
it("prévia expirada permanece erro explícito e nova tentativa não renova as_of", async () => {
  const h = harness((body) => (body.operation === "execute" ? failed("run_expired") : undefined));
  render(<AnalyticsWorkspace {...props(h)} />);
  await act(async () => {});
  await open();
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await waitFor(() =>
    expect(screen.getByTestId("analytics-state")).toHaveTextContent("run_expired"),
  );
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await waitFor(() =>
    expect(h.operations().filter((x) => x.operation === "execute")).toHaveLength(2),
  );
  expect(
    h
      .operations()
      .filter((x) => x.operation === "execute")
      .map((x) => x.query),
  ).toEqual([query, query]);
});
it("troca de ator na mesma org descarta configuração atrasada e rascunhos pessoais", async () => {
  const pending = deferred<Response>();
  const h = harness((body) =>
      body.operation === "read_configuration" ? pending.promise : undefined,
    ),
    p = personal();
  const pr = props(h, p);
  const { rerender } = render(<AnalyticsWorkspace {...pr} />);
  await act(async () => {});
  fireEvent.change(screen.getByLabelText("Nome da visão"), {
    target: { value: "Rascunho do ator A" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Consultar visões" }));
  fireEvent.click(await screen.findByRole("button", { name: "Abrir definição" }));
  await waitFor(() =>
    expect(h.operations().some((x) => x.operation === "read_configuration")).toBe(true),
  );
  rerender(<AnalyticsWorkspace {...pr} actorId={testId(99)} />);
  await act(async () => {
    pending.resolve(response(config));
  });
  expect(screen.queryByRole("button", { name: "Preparar nova consulta" })).not.toBeInTheDocument();
  expect(screen.getByLabelText("Nome da visão")).toHaveValue("");
  expect(h.operations().some((x) => x.operation === "execute")).toBe(false);
});
it("forbidden pessoal fecha contexto analítico e não reabre por troca de adapter", async () => {
  const h = harness(),
    p = personal(),
    pr = props(h, p);
  const { rerender } = render(<AnalyticsWorkspace {...pr} />);
  await act(async () => {});
  await open();
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await waitFor(() => expect(screen.getByTestId("analytics-state")).toHaveTextContent("ready"));
  p.listPending.mockResolvedValue({ ok: false, code: "forbidden" });
  fireEvent.click(screen.getByRole("button", { name: "Consultar operações pendentes" }));
  await waitFor(() => expect(screen.queryByTestId("analytics-state")).not.toBeInTheDocument());
  expect(screen.queryByRole("button", { name: "Consultar visões" })).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Verificar acesso às configurações" }),
  ).not.toBeInTheDocument();
  rerender(<AnalyticsWorkspace {...pr} savedViewsClient={personal()} />);
  await act(async () => {});
  expect(screen.queryByRole("button", { name: "Consultar visões" })).not.toBeInTheDocument();
});
it("mudar recorte não remove barreira de issue incerto", async () => {
  const h = harness(),
    p = personal();
  render(<AnalyticsWorkspace {...props(h, p)} />);
  await act(async () => {});
  await open();
  fireEvent.change(screen.getByLabelText("Nome da visão"), { target: { value: "Nova visão" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar visão" }));
  await screen.findByText(
    "Não foi possível confirmar a reserva. Consulte as operações pendentes antes de continuar.",
  );
  fireEvent.click(screen.getByRole("button", { name: "Preparar nova consulta" }));
  fireEvent.change(screen.getByLabelText("Início da coorte em UTC"), {
    target: { value: "2026-10-01T00:00" },
  });
  expect(screen.getByRole("button", { name: "Salvar visão" })).toBeDisabled();
  expect(p.issue).toHaveBeenCalledTimes(1);
});
it("capability atrasada de outro ator não nega novo contexto", async () => {
  const pending = deferred<Awaited<ReturnType<AnalyticsSavedViewsClient["capabilities"]>>>(),
    h = harness(),
    first = personal();
  first.capabilities.mockReturnValue(pending.promise);
  const { rerender } = render(<AnalyticsWorkspace {...props(h, first)} />);
  await act(async () => {});
  const next = personal();
  rerender(<AnalyticsWorkspace {...props(h, next)} actorId={testId(99)} />);
  await act(async () => {
    pending.resolve({ ok: false, code: "forbidden" });
  });
  expect(screen.getByRole("button", { name: "Consultar visões" })).toBeVisible();
  expect(next.capabilities).toHaveBeenCalledTimes(1);
});
it("configuração incompatível não carrega definição nem executa", async () => {
  const h = harness((body) =>
    body.operation === "read_configuration"
      ? response({ ...config, policy: { ...config.policy, time_basis: "client_occurred_at" } })
      : undefined,
  );
  render(<AnalyticsWorkspace {...props(h)} />);
  await act(async () => {});
  fireEvent.click(screen.getByRole("button", { name: "Consultar visões" }));
  fireEvent.click(await screen.findByRole("button", { name: "Abrir definição" }));
  await waitFor(() =>
    expect(h.operations().some((x) => x.operation === "read_configuration")).toBe(true),
  );
  await act(async () => {});
  expect(screen.queryByRole("button", { name: "Preparar nova consulta" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Executar análise" })).not.toBeInTheDocument();
});
it("filtro humano muda resultado usado ao salvar sem mutar definição carregada", async () => {
  const h = harness(),
    p = personal();
  render(<AnalyticsWorkspace {...props(h, p)} />);
  await act(async () => {});
  await open();
  expect(screen.getByText("Revisão: 1")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  fireEvent.click(await screen.findByRole("button", { name: "Filtro sintético" }));
  await waitFor(() =>
    expect(h.operations().filter((x) => x.operation === "execute")).toHaveLength(2),
  );
  expect(screen.queryByText("Revisão: 1")).not.toBeInTheDocument();
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Filtro sintético" })).toBeVisible(),
  );
  fireEvent.change(screen.getByLabelText("Nome da visão"), { target: { value: "Filtrada" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar visão" }));
  await waitFor(() => expect(p.issue).toHaveBeenCalledTimes(1));
  const mutation = p.issue.mock.calls[0]![0];
  expect(mutation.action).toBe("create");
  if (mutation.action === "create")
    expect(mutation.definition.query.filters).toEqual([
      {
        scope: "entry",
        correlation: "same_arrival_snapshot",
        predicates: [{ field: "signal.vpn", operator: "eq", value: true }],
      },
    ]);
  expect(view.definition.query).toEqual(query);
});
it("mantém contexto selecionado após execução literal e limpa ao preparar nova consulta", async () => {
  const h = harness();
  const hook = renderHook(() => useAnalyticsWorkspace(config.organization_id, h.client, undefined, actorId));
  await act(async () => {});
  await act(async () => { await hook.result.current.openSavedView(view); });
  expect(hook.result.current.selectedSavedView?.selection).toEqual({ object_id: view.id, base_revision: 1 });
  expect(h.operations().filter(x => x.operation === "execute")).toHaveLength(0);
  await act(async () => { await hook.result.current.execute(); });
  expect(h.operations().find(x => x.operation === "execute")?.query).toEqual(query);
  expect(hook.result.current.selectedSavedView?.selection.base_revision).toBe(1);
  act(() => hook.result.current.prepareNewQuery());
  expect(hook.result.current.selectedSavedView).toBeNull();
});

it("copia DTO antes de await e não aceita alteração externa de revisão/definição", async () => {
  const pending = deferred<Response>();
  const h = harness(body => body.operation === "read_configuration" ? pending.promise : undefined);
  const hook = renderHook(() => useAnalyticsWorkspace(config.organization_id, h.client, undefined, actorId));
  await act(async () => {});
  const input = structuredClone(view);
  let opening!: Promise<void>;
  act(() => { opening = hook.result.current.openSavedView(input); });
  input.revision = 9;
  input.definition.name = "Mutação externa";
  input.definition.query.as_of = "2026-10-03T00:00:00.000004Z";
  await act(async () => { pending.resolve(response(config)); await opening; });
  expect(hook.result.current.selectedSavedView).toEqual({
    selection: { object_id: view.id, base_revision: 1 }, definition: view.definition,
  });
});

it.each(["organization_id", "owner_user_id"] as const)("recusa DTO de %s diferente sem executar", async field => {
  const h = harness();
  const hook = renderHook(() => useAnalyticsWorkspace(config.organization_id, h.client, undefined, actorId));
  await act(async () => {});
  await act(async () => { await hook.result.current.openSavedView({ ...view, [field]: testId(99) }); });
  expect(hook.result.current.selectedSavedView).toBeNull();
  expect(hook.result.current.surface?.status).toBe("denied");
  expect(h.operations().filter(x => x.operation === "execute" || x.operation === "read_configuration")).toHaveLength(0);
});

it("draft divergente limpa seleção e invalida abertura atrasada preservando run/callbacks", async () => {
  const h = harness();
  const hook = renderHook(() => useAnalyticsWorkspace(config.organization_id, h.client, undefined, actorId));
  await act(async () => {});
  await act(async () => { await hook.result.current.openSavedView(view); await hook.result.current.execute(); });
  // Execute requer o render que publica a definição carregada.
  await act(async () => { await hook.result.current.execute(); });
  const surface = hook.result.current.surface, evidence = hook.result.current.actions.loadEvidence;
  const oldOpen = hook.result.current.openSavedView;
  act(() => hook.result.current.setDraft(d => ({ ...d, timezone: "UTC" })));
  expect(hook.result.current.selectedSavedView).toBeNull();
  expect(hook.result.current.surface).toBe(surface);
  expect(hook.result.current.actions.loadEvidence).toBe(evidence);
  await act(async () => { await oldOpen(view); });
  expect(hook.result.current.selectedSavedView).toBeNull();
});

it("abertura pessoal atrasada não substitui nova consulta escolhida depois", async () => {
  const h = harness(),
    p = personal();
  render(<AnalyticsWorkspace {...props(h, p)} />);
  await act(async () => {});
  await open();
  const pending = deferred<Awaited<ReturnType<AnalyticsSavedViewsClient["readView"]>>>();
  p.readView.mockReturnValue(pending.promise);
  fireEvent.click(screen.getByRole("button", { name: "Abrir definição" }));
  fireEvent.click(screen.getByRole("button", { name: "Preparar nova consulta" }));
  await act(async () => {
    pending.resolve({ ok: true, value: view });
  });
  expect(screen.getByLabelText("Início da coorte em UTC")).toHaveValue("");
  expect(screen.queryByRole("button", { name: "Preparar nova consulta" })).not.toBeInTheDocument();
  expect(h.operations().filter((x) => x.operation === "read_configuration")).toHaveLength(1);
});
