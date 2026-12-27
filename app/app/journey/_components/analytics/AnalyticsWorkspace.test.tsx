import { createAnalyticsSavedViewsClient } from "./analytics-saved-views-client";
import {
  standardQuestionIdSchema,
  STANDARD_QUESTIONS_VERSION,
} from "@/lib/agrelli/journey/analytics/standard-questions-contract";
import { standardQuestionUnavailableReasonSchema } from "@/lib/agrelli/journey/analytics/standard-questions-transport-contract";
import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AnalyticsWorkspace } from "./AnalyticsWorkspace";
import { createAnalyticsClient } from "./analytics-client";
import { syntheticEvidence, syntheticResult, testId } from "./test-fixture";
import {
  journeyConfigurationSchema,
  JOURNEY_RETAINED_VERSIONS,
} from "@/lib/agrelli/journey/analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "@/lib/agrelli/journey/analytics/investigator-contract";
import { analyticsPageKey, type AnalyticsQuery } from "@/lib/agrelli/journey/analytics/contract";
vi.mock("./AnalyticsCanvasLoader", () => ({
  AnalyticsCanvasLoader: () => <div data-testid="canvas-stub" />,
}));
afterEach(cleanup);
const t = (text: string) => text;
const initial = syntheticResult();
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
      label: index ? "Alvo sintético" : "Entrada sintética",
    }),
  ),
  investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
});
const item = {
  funnel_version_id: config.funnel_version_id,
  connection_id: config.connection_id,
  configuration_version: config.configuration_version,
  entry_labels: ["Entrada sintética"],
  target_labels: ["Alvo sintético"],
};
const questionCatalog = standardQuestionIdSchema.options.map((id, index) => ({
  id,
  version: 1,
  state: "candidate",
  catalog_version: STANDARD_QUESTIONS_VERSION,
  execution: index === 0 ? "deterministic_preview" : "unavailable",
  unavailable_reason:
    index === 0 ? null : standardQuestionUnavailableReasonSchema.options[index - 1],
}));
const response = (data: unknown) => new Response(JSON.stringify({ data }), { status: 200 });
const failed = (code: string) =>
  new Response(JSON.stringify({ error: { code, message: "Não renderizar mensagem do backend" } }), {
    status: code === "run_expired" ? 410 : 403,
  });
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function harness(
  override?: (
    body: Record<string, unknown>,
    init: RequestInit,
  ) => Response | Promise<Response> | undefined,
) {
  let current = initial,
    runNumber = 100;
  const fetcher = vi.fn<typeof fetch>(async (_url, init) => {
    const body = JSON.parse(String(init!.body)) as Record<string, unknown>;
    const special = override?.(body, init!);
    if (special) return special;
    if (body.operation === "standard_questions") return response(questionCatalog);
    if (body.operation === "list_configurations")
      return response({ items: [item], next_after: null });
    if (body.operation === "read_configuration") return response(config);
    if (body.operation === "execute" || body.operation === "preview_standard_question") {
      current = syntheticResult(testId(runNumber++));
      current.run.query = (
        body.operation === "execute"
          ? body.query
          : (body.request as { query: AnalyticsQuery }).query
      ) as AnalyticsQuery;
      current.quality.bounds.known_at = current.run.query.as_of;
      if (body.operation === "execute") return response(current);
      const order = current.entry_segments.map((segment) => analyticsPageKey(segment.entry_page));
      return response({
        state: "candidate",
        execution: "deterministic_preview",
        result: current,
        presentation: {
          volume: { metric: "matured_reached", page_order: order },
          rate: {
            metric: "matured_rate",
            denominator: "matured_evaluable",
            nulls: "last",
            page_order: order,
          },
          tie_breaker: "page_key_ascending",
        },
      });
    }
    if (body.operation === "evidence")
      return response(
        syntheticEvidence(
          current,
          (body.request as { selection: Parameters<typeof syntheticEvidence>[1] }).selection,
        ),
      );
    if (body.operation === "episode_facts")
      return response({
        contract_version: "agrelli.journey.episode-facts.v1",
        run_id: current.run.run_id,
        episode_id: testId(20),
        fact_set_id: current.run.inputs.fact_set_id,
        fact_digest: current.run.inputs.digest,
        result_digest: current.run.result_digest,
        catalog_version: ANALYTICS_INVESTIGATOR_CATALOG.version,
        items: [],
        matched_total: 0,
        next_cursor: null,
        cursor_expires_at: null,
      });
    throw new Error("unexpected_test_operation");
  });
  return {
    fetcher,
    client: createAnalyticsClient(fetcher),
    current: () => current,
    operations: () => fetcher.mock.calls.map(([, init]) => JSON.parse(String(init!.body))),
  };
}
async function configure() {
  const select = await screen.findByRole("combobox", { name: "Funil analítico" });
  fireEvent.change(select, { target: { value: config.funnel_version_id } });
  await screen.findByRole("button", { name: "Executar análise" });
}
function period() {
  for (const [label, value] of [
    ["Início da coorte em UTC", "2026-10-01T00:00"],
    ["Fim exclusivo da coorte em UTC", "2026-10-02T00:00"],
    ["Data de conhecimento em UTC", "2026-10-03T00:00"],
  ])
    fireEvent.change(screen.getByLabelText(label!), { target: { value } });
  fireEvent.change(screen.getByRole("combobox", { name: "Fuso da coorte" }), {
    target: { value: "America/Bahia" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Modo de conhecimento" }), {
    target: { value: "as_known" },
  });
}
async function execute() {
  await configure();
  period();
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await screen.findByTestId("canvas-stub");
}
function props(client: ReturnType<typeof createAnalyticsClient>) {
  return {
    organizationId: config.organization_id,
    actorId: testId(12),
    client,
    t,
    locale: "pt-BR",
    savedViewsClient: createAnalyticsSavedViewsClient(
      { organizationId: config.organization_id, ownerId: testId(12) },
      async () =>
        new Response(JSON.stringify({ error: { code: "unavailable", message: "synthetic" } }), {
          status: 503,
        }),
    ),
  };
}
it("descobre por labels, exige escolha/período explícitos e lê configuração novamente antes de executar", async () => {
  const h = harness();
  render(<AnalyticsWorkspace {...props(h.client)} />);
  const select = await screen.findByRole("combobox", { name: "Funil analítico" });
  expect(select).toHaveValue("");
  expect(
    screen.getByRole("option", { name: "Entrada sintética → Alvo sintético · synthetic.v1" }),
  ).toHaveValue(config.funnel_version_id);
  expect(screen.queryByRole("textbox", { name: /UUID/ })).toBeNull();
  await configure();
  expect(screen.getByRole("button", { name: "Executar análise" })).toBeDisabled();
  expect(screen.getByRole("combobox", { name: "Fuso da coorte" })).toHaveValue("");
  expect(screen.getByRole("combobox", { name: "Modo de conhecimento" })).toHaveValue("");
  period();
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await screen.findByTestId("canvas-stub");
  expect(
    h
      .operations()
      .filter((body) => body.operation !== "standard_questions")
      .map((body) => body.operation),
  ).toEqual(["list_configurations", "read_configuration", "read_configuration", "execute"]);
  expect(screen.getByText(/Taxa maturada: 28,6%/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Enviar pergunta" })).toBeDisabled();
});
it("callback de filtros executa AST real e limpeza solicita novo run sem filtros", async () => {
  const h = harness();
  render(<AnalyticsWorkspace {...props(h.client)} />);
  await execute();
  fireEvent.click(screen.getByText("Editor de filtros", { selector: "summary" }));
  fireEvent.click(screen.getByRole("button", { name: "Adicionar grupo AND" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 1.1" }), {
    target: { value: "signal.vpn" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Valor 1.1" }), {
    target: { value: "false" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  await waitFor(() =>
    expect(h.operations().filter((body) => body.operation === "execute")).toHaveLength(2),
  );
  await waitFor(() => expect(screen.getByRole("button", { name: "Limpar filtros" })).toBeEnabled());
  expect(h.current().run.query.filters[0]!.predicates[0]!.value).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
  await waitFor(() =>
    expect(h.operations().filter((body) => body.operation === "execute")).toHaveLength(3),
  );
  await screen.findByTestId("canvas-stub");
  expect(h.current().run.query.filters).toEqual([]);
});
it("Investigator e fatos usam API do run e edição do rascunho não troca callbacks", async () => {
  const pending = deferred<Response>();
  const h = harness((body) => (body.operation === "evidence" ? pending.promise : undefined));
  render(<AnalyticsWorkspace {...props(h.client)} />);
  await execute();
  fireEvent.click(screen.getByRole("button", { name: /^Investigar página:/ }));
  fireEvent.change(screen.getByLabelText("Fim exclusivo da coorte em UTC"), {
    target: { value: "2026-10-02T01:00" },
  });
  const evidenceSignal = h.fetcher.mock.calls.find(([, init]) =>
    JSON.parse(String(init!.body)).operation === "evidence",
  )![1]!.signal;
  expect(evidenceSignal?.aborted).toBe(false);
  expect(h.current().run.query.cohort.to).toBe("2026-10-02T00:00:00Z");
  const request = h.operations().find((body) => body.operation === "evidence")!.request;
  await act(async () =>
    pending.resolve(response(syntheticEvidence(h.current(), request.selection))),
  );
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(testId(20)) }));
  fireEvent.click(screen.getByRole("button", { name: "Abrir fatos retidos do episódio" }));
  await screen.findByText("Nenhum fato nesta página.");
  expect(h.operations().find((body) => body.operation === "episode_facts")!.request.run_id).toBe(
    h.current().run.run_id,
  );
});
it.each(["forbidden", "run_expired"])(
  "bloqueio %s remove números; refresh só reabre após leitura e execução autorizadas",
  async (code) => {
    let block = true,
      hold = false;
    const authorized = deferred<Response>();
    const h = harness((body) =>
      body.operation === "evidence" && block
        ? failed(code)
        : body.operation === "read_configuration" && hold
          ? authorized.promise
          : undefined,
    );
    render(<AnalyticsWorkspace {...props(h.client)} />);
    await execute();
    fireEvent.click(screen.getByRole("button", { name: /^Investigar página:/ }));
    await waitFor(() => expect(screen.queryByTestId("canvas-stub")).toBeNull());
    expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
    if (code === "forbidden") {
      fireEvent.click(screen.getByRole("button", { name: "Verificar acesso às configurações" }));
      await screen.findByRole("combobox", { name: "Funil analítico" });
      expect(screen.queryByTestId("canvas-stub")).toBeNull();
    } else {
      block = false;
      hold = true;
      fireEvent.click(screen.getByRole("button", { name: "Nova consulta" }));
      expect(screen.queryByTestId("canvas-stub")).toBeNull();
      await act(async () => authorized.resolve(response(config)));
      await screen.findByTestId("canvas-stub");
      expect(h.operations().filter((body) => body.operation === "execute")).toHaveLength(2);
    }
  },
);
it.each(["empty", "denied", "unavailable"])(
  "catálogo %s é distinto e não fabrica configuração",
  async (state) => {
    const h = harness((body) =>
      body.operation === "list_configurations"
        ? state === "empty"
          ? response({ items: [], next_after: null })
          : state === "denied"
            ? failed("forbidden")
            : new Response("invalid", { status: 503 })
        : undefined,
    );
    render(<AnalyticsWorkspace {...props(h.client)} />);
    await waitFor(() =>
      expect(screen.queryByText("Carregando configurações analíticas")).toBeNull(),
    );
    expect(screen.queryByRole("combobox", { name: "Funil analítico" })).toBeNull();
    expect(screen.queryByTestId("canvas-stub")).toBeNull();
    if (state === "empty")
      expect(
        screen.getByText("Nenhuma configuração analítica disponível nesta página do catálogo."),
      ).toBeTruthy();
    else if (state === "denied")
      expect(
        screen.getByRole("button", { name: "Verificar acesso às configurações" }),
      ).toBeTruthy();
    else expect(screen.getByRole("button", { name: "Recarregar configurações" })).toBeTruthy();
  },
);
it.each(["empty", "unselected"])(
  "mantém a composição da Jornada com catálogo %s sem inventar run ou métricas",
  async (state) => {
    const h = harness((body) =>
      state === "empty" && body.operation === "list_configurations"
        ? response({ items: [], next_after: null })
        : undefined,
    );
    render(<AnalyticsWorkspace {...props(h.client)} />);
    await waitFor(() =>
      expect(screen.queryByText("Carregando configurações analíticas")).toBeNull(),
    );
    const canvas = screen.getByRole("region", { name: "Canvas" });
    expect(canvas).toBeVisible();
    expect(within(canvas).getByText("Selecione um funil para começar a análise.")).toBeVisible();
    expect(screen.getByRole("complementary", { name: "Contexto da análise" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Cockpit" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Investigar trajetória" })).toBeVisible();
    expect(screen.queryByTestId("canvas-stub")).toBeNull();
    expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
    expect(h.operations().some((body) => body.operation === "execute")).toBe(false);
  },
);
it("troca de configuração aborta leitura antiga e não aplica seu retorno ou erro", async () => {
  const old = deferred<Response>();
  const otherId = testId(15),
    otherItem = { ...item, funnel_version_id: otherId, entry_labels: ["Entrada B sintética"] },
    otherConfig = {
      ...config,
      funnel_version_id: otherId,
      policy: { ...config.policy, window_ms: 20000 },
    };
  const h = harness((body) =>
    body.operation === "list_configurations"
      ? response({ items: [item, otherItem], next_after: null })
      : body.operation === "read_configuration"
        ? body.funnel_version_id === otherId
          ? response(otherConfig)
          : old.promise
        : undefined,
  );
  render(<AnalyticsWorkspace {...props(h.client)} />);
  const select = await screen.findByRole("combobox", { name: "Funil analítico" });
  fireEvent.change(select, { target: { value: config.funnel_version_id } });
  fireEvent.change(select, { target: { value: otherId } });
  await screen.findByRole("button", { name: "Executar análise" });
  await act(async () => old.resolve(response(config)));
  expect(screen.getByText(/Janela de alcance \(ms\): 20000/)).toBeTruthy();
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  expect(
    h.fetcher.mock.calls.find(
      ([, init]) => JSON.parse(String(init!.body)).funnel_version_id === config.funnel_version_id,
    )![1]!.signal!.aborted,
  ).toBe(true);
});
it("troca de organização descarta execução atrasada sem mostrar o envelope anterior", async () => {
  const old = deferred<Response>();
  const h = harness((body) => (body.operation === "execute" ? old.promise : undefined));
  const view = render(<AnalyticsWorkspace {...props(h.client)} />);
  await configure();
  period();
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await waitFor(() =>
    expect(h.operations().some((body) => body.operation === "execute")).toBe(true),
  );
  view.rerender(<AnalyticsWorkspace {...props(h.client)} organizationId={testId(97)} />);
  await act(async () => old.resolve(response(initial)));
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
});
it.each(["success", "error", "denied"] as const)(
  "nova consulta descarta evidência antiga %s sem bloquear o novo run",
  async (late) => {
    const old = deferred<Response>();
    const h = harness((body) => (body.operation === "evidence" ? old.promise : undefined));
    render(<AnalyticsWorkspace {...props(h.client)} />);
    await execute();
    fireEvent.click(screen.getByRole("button", { name: /^Investigar página:/ }));
    const first = h.current();
    fireEvent.click(screen.getByRole("button", { name: "Atualizar análise" }));
    await waitFor(() =>
      expect(h.operations().filter((body) => body.operation === "execute")).toHaveLength(2),
    );
    await screen.findByTestId("canvas-stub");
    await act(async () => {
      if (late === "error") old.reject(new Error("old failure"));
      else
        old.resolve(
          late === "denied"
            ? failed("forbidden")
            : response(syntheticEvidence(first, { kind: "all" })),
        );
    });
    expect(screen.getByTestId("canvas-stub")).toBeTruthy();
    expect(screen.queryByRole("button", { name: new RegExp(testId(20)) })).toBeNull();
    expect(h.current().run.run_id).not.toBe(first.run.run_id);
  },
);
it("expiração com reautorização indisponível não recupera números do run expirado", async () => {
  let unavailable = false;
  const h = harness((body) =>
    body.operation === "evidence"
      ? failed("run_expired")
      : body.operation === "read_configuration" && unavailable
        ? new Response(JSON.stringify({ error: { code: "unavailable", message: "private" } }), {
            status: 503,
          })
        : undefined,
  );
  render(<AnalyticsWorkspace {...props(h.client)} />);
  await execute();
  fireEvent.click(screen.getByRole("button", { name: /^Investigar página:/ }));
  await screen.findByRole("button", { name: "Nova consulta" });
  unavailable = true;
  fireEvent.click(screen.getByRole("button", { name: "Nova consulta" }));
  await screen.findByText("Não foi possível carregar a análise.");
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
  expect(h.operations().filter((body) => body.operation === "execute")).toHaveLength(1);
});
it("paginação do catálogo envia after separado e não seleciona configuração automaticamente", async () => {
  const items = Array.from({ length: 25 }, (_, index) => ({
    ...item,
    funnel_version_id: testId(index + 5),
  }));
  const h = harness((body) =>
    body.operation === "list_configurations"
      ? response(
          (body.request as { after: string | null }).after === null
            ? { items, next_after: items.at(-1)!.funnel_version_id }
            : { items: [], next_after: null },
        )
      : undefined,
  );
  render(<AnalyticsWorkspace {...props(h.client)} />);
  fireEvent.click(await screen.findByRole("button", { name: "Próxima página de configurações" }));
  await screen.findByText("Nenhuma configuração analítica disponível nesta página do catálogo.");
  expect(h.operations().at(-1)!.request.after).toBe(items.at(-1)!.funnel_version_id);
  expect(h.operations().filter((body) => body.operation === "read_configuration")).toHaveLength(0);
});

it("exibe referências explícitas para configurações de labels idênticos e mantém seleção vazia", async () => {
  const other = { ...item, funnel_version_id: testId(300), connection_id: testId(301) };
  const items = [item, other].sort((a, b) =>
    a.funnel_version_id.localeCompare(b.funnel_version_id),
  );
  const h = harness((body) =>
    body.operation === "list_configurations" ? response({ items, next_after: null }) : undefined,
  );
  render(<AnalyticsWorkspace {...props(h.client)} />);
  const select = await screen.findByRole("combobox", { name: "Funil analítico" });
  expect(select).toHaveValue("");
  const options = screen
    .getAllByRole("option")
    .filter((option) => option.textContent?.startsWith("Entrada sintética"));
  expect(options).toHaveLength(2);
  expect(options[0]!.textContent).not.toBe(options[1]!.textContent);
  for (const option of options) {
    expect(option.textContent).toContain("Conexão:");
    expect(option.textContent).toContain("Configuração:");
  }
  expect(
    h
      .operations()
      .filter((body) => body.operation !== "standard_questions")
      .map((body) => body.operation),
  ).toEqual(["list_configurations"]);
});

it("recupera configuração única indisponível por retry explícito sem selecionar outro valor", async () => {
  let reads = 0;
  const h = harness((body) =>
    body.operation === "read_configuration" && ++reads === 1
      ? new Response(JSON.stringify({ error: { code: "unavailable", message: "private" } }), {
          status: 503,
        })
      : undefined,
  );
  render(<AnalyticsWorkspace {...props(h.client)} />);
  fireEvent.change(await screen.findByRole("combobox", { name: "Funil analítico" }), {
    target: { value: config.funnel_version_id },
  });
  await screen.findByText("Não foi possível carregar a análise.");
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Validar configuração novamente" }));
  await screen.findByRole("button", { name: "Executar análise" });
  expect(reads).toBe(2);
  expect(screen.getByRole("button", { name: "Executar análise" })).toBeDisabled();
  expect(h.operations().filter((body) => body.operation === "execute")).toHaveLength(0);
});
it("nova execução não cancela o catálogo independente deixando loading permanente", async () => {
  const pending = deferred<Response>();
  let lists = 0;
  let signal: AbortSignal | undefined;
  const h = harness((body, init) => {
    if (body.operation === "list_configurations" && ++lists === 2) {
      signal = init.signal as AbortSignal;
      return pending.promise;
    }
  });
  render(<AnalyticsWorkspace {...props(h.client)} />);
  await execute();
  fireEvent.click(screen.getByRole("button", { name: "Primeira página de configurações" }));
  await screen.findByText("Carregando configurações analíticas");
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await waitFor(() =>
    expect(h.operations().filter((body) => body.operation === "execute")).toHaveLength(2),
  );
  await screen.findByTestId("canvas-stub");
  await act(async () => pending.resolve(response({ items: [item], next_after: null })));
  expect(screen.queryByText("Carregando configurações analíticas")).toBeNull();
  expect(screen.getByRole("combobox", { name: "Funil analítico" })).toHaveValue(
    config.funnel_version_id,
  );
  expect(signal?.aborted).toBe(false);
});

it.each(["success", "denied", "error"] as const)(
  "catálogo atrasado de outra organização %s não substitui catálogo atual",
  async (late) => {
    const pending = deferred<Response>();
    let lists = 0;
    let signal: AbortSignal | undefined;
    const h = harness((body, init) => {
      if (body.operation !== "list_configurations") return undefined;
      if (++lists === 1) {
        signal = init.signal as AbortSignal;
        return pending.promise;
      }
      return response({
        items: [{ ...item, entry_labels: ["Entrada do novo namespace"] }],
        next_after: null,
      });
    });
    const view = render(<AnalyticsWorkspace {...props(h.client)} />);
    await waitFor(() => expect(lists).toBe(1));
    view.rerender(<AnalyticsWorkspace {...props(h.client)} organizationId={testId(98)} />);
    await screen.findByRole("option", { name: /Entrada do novo namespace/ });
    await act(async () => {
      if (late === "error") pending.reject(new Error("old catalog failure"));
      else
        pending.resolve(
          late === "denied" ? failed("forbidden") : response({ items: [item], next_after: null }),
        );
    });
    expect(signal?.aborted).toBe(true);
    expect(screen.getByRole("option", { name: /Entrada do novo namespace/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Verificar acesso às configurações" })).toBeNull();
    expect(screen.queryByRole("option", { name: /^Entrada sintética/ })).toBeNull();
  },
);

it("preview compara query explícita e troca o run comum com callbacks de evidência vinculados", async () => {
  const h = harness();
  render(<AnalyticsWorkspace {...props(h.client)} />);
  expect(
    await screen.findByRole("button", { name: "Comparar alcance das páginas de entrada" }),
  ).toBeDisabled();
  await execute();
  const before = h.current().run.run_id;
  fireEvent.click(screen.getByText("Editor de filtros", { selector: "summary" }));
  fireEvent.click(screen.getByRole("button", { name: "Adicionar grupo AND" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Campo 1.1" }), {
    target: { value: "signal.vpn" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Valor 1.1" }), {
    target: { value: "false" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  await waitFor(() =>
    expect(h.operations().filter((body) => body.operation === "execute")).toHaveLength(2),
  );
  await screen.findByTestId("canvas-stub");
  fireEvent.change(screen.getByLabelText("Início da coorte em UTC"), {
    target: { value: "2026-10-01T12:00" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Comparar alcance das páginas de entrada" }));
  await screen.findByText("Ordem por volume maduro");
  const preview = h.operations().find((body) => body.operation === "preview_standard_question")!;
  expect(preview.request.query.cohort.from).toBe("2026-10-01T12:00:00Z");
  expect(preview.request.query.filters).toHaveLength(1);
  expect(preview.request.query.filters[0].predicates[0].value).toBe(false);
  expect(h.current().run.run_id).not.toBe(before);
  expect(screen.getByTestId("canvas-stub")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Enviar pergunta" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: /^Investigar página:/ }));
  await waitFor(() =>
    expect(h.operations().some((body) => body.operation === "evidence")).toBe(true),
  );
  expect(h.operations().find((body) => body.operation === "evidence")!.request.run_id).toBe(
    h.current().run.run_id,
  );
  expect(h.operations().filter((body) => body.operation === "read_configuration")).toHaveLength(4);
});
it.each(["forbidden", "run_expired", "unavailable"] as const)(
  "preview %s oculta comparação/run anterior",
  async (code) => {
    const h = harness((body) =>
      body.operation === "preview_standard_question" ? failed(code) : undefined,
    );
    render(<AnalyticsWorkspace {...props(h.client)} />);
    await execute();
    fireEvent.click(
      screen.getByRole("button", { name: "Comparar alcance das páginas de entrada" }),
    );
    await waitFor(() => expect(screen.queryByTestId("canvas-stub")).toBeNull());
    await screen.findByText(
      code === "forbidden"
        ? "Sem acesso a esta análise."
        : code === "run_expired"
          ? "Esta análise expirou. Execute uma nova consulta."
          : "Não foi possível carregar a análise.",
    );
    expect(screen.queryByText("Ordem por volume maduro")).toBeNull();
    expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
  },
);
it("troca de configuração descarta preview antigo negado sem bloquear o novo run", async () => {
  const pending = deferred<Response>();
  let signal: AbortSignal | undefined;
  const other = { ...item, funnel_version_id: testId(99) };
  const h = harness((body, init) => {
    if (body.operation === "list_configurations")
      return response({ items: [item, other], next_after: null });
    if (
      body.operation === "read_configuration" &&
      body.funnel_version_id === other.funnel_version_id
    )
      return response({ ...config, funnel_version_id: other.funnel_version_id });
    if (body.operation === "preview_standard_question") {
      signal = init.signal as AbortSignal;
      return pending.promise;
    }
    return undefined;
  });
  render(<AnalyticsWorkspace {...props(h.client)} />);
  await execute();
  fireEvent.click(screen.getByRole("button", { name: "Comparar alcance das páginas de entrada" }));
  await waitFor(() => expect(signal).toBeDefined());
  fireEvent.change(screen.getByRole("combobox", { name: "Funil analítico" }), {
    target: { value: other.funnel_version_id },
  });
  await screen.findByRole("button", { name: "Executar análise" });
  period();
  fireEvent.click(screen.getByRole("button", { name: "Executar análise" }));
  await screen.findByTestId("canvas-stub");
  await act(async () => pending.resolve(failed("forbidden")));
  expect(signal?.aborted).toBe(true);
  expect(screen.getByTestId("canvas-stub")).toBeTruthy();
  expect(screen.queryByText("Ordem por volume maduro")).toBeNull();
});
it("consulta não cancela catálogo de perguntas independente", async () => {
  const pending = deferred<Response>();
  let signal: AbortSignal | undefined;
  const h = harness((body, init) => {
    if (body.operation === "standard_questions") {
      signal = init.signal as AbortSignal;
      return pending.promise;
    }
  });
  render(<AnalyticsWorkspace {...props(h.client)} />);
  await execute();
  expect(screen.getByText("Carregando perguntas padrão")).toBeTruthy();
  expect(signal?.aborted).toBe(false);
  await act(async () => pending.resolve(response(questionCatalog)));
  expect(
    screen.getByRole("button", { name: "Comparar alcance das páginas de entrada" }),
  ).toBeEnabled();
});

it.each(["success", "denied", "error"] as const)(
  "catálogo de perguntas atrasado de outro namespace %s não altera o atual",
  async (late) => {
    const pending = deferred<Response>();
    let calls = 0;
    let signal: AbortSignal | undefined;
    const h = harness((body, init) => {
      if (body.operation !== "standard_questions") return undefined;
      if (++calls === 1) {
        signal = init.signal as AbortSignal;
        return pending.promise;
      }
      return response(questionCatalog);
    });
    const view = render(<AnalyticsWorkspace {...props(h.client)} />);
    await waitFor(() => expect(calls).toBe(1));
    view.rerender(<AnalyticsWorkspace {...props(h.client)} organizationId={testId(98)} />);
    await screen.findByRole("button", { name: "Comparar alcance das páginas de entrada" });
    await act(async () => {
      if (late === "error") pending.reject(new Error("old question catalog"));
      else pending.resolve(late === "denied" ? failed("forbidden") : response(questionCatalog));
    });
    expect(signal?.aborted).toBe(true);
    expect(
      screen.getByRole("button", { name: "Comparar alcance das páginas de entrada" }),
    ).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Verificar acesso às configurações" })).toBeNull();
    expect(screen.queryByText("Carregando perguntas padrão")).toBeNull();
  },
);
