import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { materializeAnalyticsAnswer } from "@/lib/agent-engine/agent/analytics-contract";
import type { AnalyticsConversationClient } from "./analytics-conversation-client";
import { JourneyAnalytics } from "./JourneyAnalytics";
import { syntheticEvidence, syntheticResult, testId } from "./test-fixture";
import { analyticsResultSchema } from "@/lib/agrelli/journey/analytics/contract";
import { createGoldenFixture } from "@/lib/agrelli/journey/analytics/golden-fixture";
import type {
  AnalyticsEvidencePage,
  AnalyticsEvidenceRequest,
} from "@/lib/agrelli/journey/analytics/contract";
import type { AnalyticsActions, AnalyticsReadResponse } from "./types";
vi.mock("./AnalyticsCanvasLoader", () => ({
  AnalyticsCanvasLoader: () => <div data-testid="canvas-stub" />,
}));
afterEach(cleanup);
const t = (text: string) => text;
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
// Fixtures dos cenários originais projetadas no contrato atual: o componente nunca recebe text-only.
type AnalyticsAnswer = { run_id: string; text: string };
type LegacyActions = Omit<AnalyticsActions, "conversation"> & {
  ask?: (input: {
    run_id: string;
    question: string;
  }) => Promise<AnalyticsReadResponse<AnalyticsAnswer>>;
  loadConversation?: (input: { run_id: string }) => Promise<
    AnalyticsReadResponse<{
      run_id: string;
      turns: { question: string; answer: AnalyticsAnswer }[];
    }>
  >;
};
const adapters = new WeakMap<object, AnalyticsConversationClient>();
function props(result = syntheticResult(), actions: LegacyActions = {}) {
  const converted: AnalyticsActions = { ...actions };
  if (actions.ask || actions.loadConversation) {
    let client = adapters.get(actions);
    if (!client) {
      const stored = new Map<string, { question: string; answer: AnalyticsAnswer }[]>();
      const project = (
        scope: { run: typeof result.run },
        turn: { question: string; answer: AnalyticsAnswer },
        index: number,
      ) => {
        const current = { ...syntheticResult(scope.run.run_id), run: scope.run };
        return {
          question: turn.question,
          answer: materializeAnalyticsAnswer(
            {
              turn_id: testId(300 + index),
              context_run_id: scope.run.run_id,
              question: turn.question,
              response: {
                status: "answered",
                blocks: [{ kind: "interpretation", text: turn.answer.text }],
              },
              run_refs: [{ run_id: scope.run.run_id, result_digest: scope.run.result_digest }],
              evidence_refs: [],
            },
            new Map([[scope.run.run_id, current]]),
          ),
        };
      };
      client = {
        history: async (scope) => {
          const response = actions.loadConversation
            ? await actions.loadConversation({ run_id: scope.run.run_id })
            : {
                ok: true as const,
                value: { run_id: scope.run.run_id, turns: stored.get(scope.run.run_id) ?? [] },
              };
          if (!response.ok) return response;
          return {
            ok: true as const,
            value: {
              run_id: response.value.run_id,
              context_run_id: response.value.run_id,
              turns: response.value.turns.map((turn, index) => project(scope, turn, index)),
              context_metadata: {
                runs: response.value.turns.length
                  ? [
                      {
                        run_id: scope.run.run_id,
                        funnel_version_id: scope.run.query.funnel_version_id,
                        configuration_version: "synthetic.v1",
                        pages: [
                          ...scope.run.query.entry_pages,
                          ...scope.run.query.target_pages,
                        ].map((page) => ({
                          page,
                          label: "Página sintética",
                          label_status: "catalog" as const,
                        })),
                      },
                    ]
                  : [],
              },
            },
          };
        },
        issue: async (scope) => ({
          ok: true,
          value: {
            turn_id: testId(300),
            context_run_id: scope.run.run_id,
            expires_at: scope.run.expires_at,
          },
        }),
        ask: async (scope, _turn, question) => {
          const response = await actions.ask!({ run_id: scope.run.run_id, question });
          if (!response.ok) return response;
          const turns = [
            ...(stored.get(scope.run.run_id) ?? []),
            { question, answer: response.value },
          ];
          stored.set(scope.run.run_id, turns);
          return {
            ok: true,
            value: {
              answer: project(scope, turns[turns.length - 1]!, turns.length - 1).answer,
              context_metadata: { runs: [] },
              m3: null,
            },
          };
        },
      };
      adapters.set(actions, client);
    }
    converted.conversation = {
      context: { run: result.run, configurationVersion: "synthetic.v1" },
      client,
    };
  }
  return {
    state: { status: "ready" as const, result },
    pageLabels: {},
    actions: converted,
    t,
    locale: "pt-BR",
    synthetic: true,
  };
}
function selectPage() {
  fireEvent.click(screen.getByRole("button", { name: /^Investigar página:/ }));
}

it.each(["loading", "empty", "error", "run_expired"] as const)(
  "preserva canvas/contexto/cockpit/investigação no estado %s sem números",
  (status) => {
    render(<JourneyAnalytics {...props()} state={status === "error"
      ? { status, code: "unavailable" }
      : { status }} />);
    expect(screen.getByRole("region", { name: "Canvas" })).toBeVisible();
    expect(screen.getByRole("complementary", { name: "Contexto da análise" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Cockpit" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Investigar trajetória" })).toBeVisible();
    expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
    expect(screen.queryByRole("button", { name: /^Investigar página:/ })).toBeNull();
  },
);
it("negação não apresenta áreas de investigação ou contexto", () => {
  render(<JourneyAnalytics {...props()} state={{ status: "denied" }} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Sem acesso a esta análise.");
  expect(screen.queryByRole("region", { name: "Canvas" })).toBeNull();
  expect(screen.queryByRole("complementary", { name: "Contexto da análise" })).toBeNull();
});

it.each([
  ["forbidden", "replaced"],
  ["forbidden", "removed"],
  ["run_expired", "replaced"],
  ["run_expired", "removed"],
] as const)("gate %s persiste quando capability é %s", async (code, change) => {
  const result = syntheticResult();
  const actions: AnalyticsActions = { loadEvidence: async () => ({ ok: false, code }) };
  const view = render(<JourneyAnalytics {...props(result, actions)} />);
  selectPage();
  await waitFor(() => expect(screen.queryByTestId("canvas-stub")).toBeNull());
  const replacement = vi.fn<NonNullable<AnalyticsActions["loadEvidence"]>>(async (request) => ({
    ok: true,
    value: syntheticEvidence(result, request.selection),
  }));
  view.rerender(
    <JourneyAnalytics
      {...props(result, { loadEvidence: change === "replaced" ? replacement : undefined })}
    />,
  );
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
  expect(replacement).not.toHaveBeenCalled();
});

it.each(["removed", "replaced"] as const)(
  "capability de evidência %s oculta página carregada",
  async (change) => {
    const result = syntheticResult();
    const loadEvidence: NonNullable<AnalyticsActions["loadEvidence"]> = async (request) => ({
      ok: true,
      value: syntheticEvidence(result, request.selection),
    });
    const view = render(<JourneyAnalytics {...props(result, { loadEvidence })} />);
    selectPage();
    await screen.findByRole("button", { name: new RegExp(testId(20)) });
    view.rerender(
      <JourneyAnalytics
        {...props(result, {
          loadEvidence:
            change === "removed" ? undefined : async () => ({ ok: false, code: "forbidden" }),
        })}
      />,
    );
    expect(screen.queryByRole("button", { name: new RegExp(testId(20)) })).toBeNull();
  },
);
it.each(["removed", "replaced"] as const)(
  "capability de evidência %s descarta leitura pendente",
  async (change) => {
    const result = syntheticResult();
    const pending = deferred<AnalyticsReadResponse<AnalyticsEvidencePage>>();
    const view = render(
      <JourneyAnalytics {...props(result, { loadEvidence: () => pending.promise })} />,
    );
    selectPage();
    view.rerender(
      <JourneyAnalytics
        {...props(result, {
          loadEvidence:
            change === "removed" ? undefined : async () => ({ ok: false, code: "forbidden" }),
        })}
      />,
    );
    await act(async () =>
      pending.resolve({
        ok: true,
        value: syntheticEvidence(result, {
          kind: "entry_page",
          page: result.run.query.entry_pages[0]!,
        }),
      }),
    );
    expect(screen.queryByRole("button", { name: new RegExp(testId(20)) })).toBeNull();
    expect(screen.getByTestId("canvas-stub")).toBeTruthy();
  },
);
it.each(["organization", "connection"] as const)(
  "envelope %s diferente invalida evidência carregada e reautoriza histórico",
  async (namespace) => {
    const result = syntheticResult();
    const loadEvidence: NonNullable<AnalyticsActions["loadEvidence"]> = async (request) => ({
      ok: true,
      value: syntheticEvidence(result, request.selection),
    });
    const loadConversation = vi
      .fn<NonNullable<LegacyActions["loadConversation"]>>()
      .mockResolvedValueOnce({
        ok: true,
        value: {
          run_id: result.run.run_id,
          turns: [
            { question: "A", answer: { run_id: result.run.run_id, text: "Histórico namespace A" } },
          ],
        },
      })
      .mockResolvedValue({ ok: true, value: { run_id: result.run.run_id, turns: [] } });
    const actions = { loadEvidence, loadConversation, applyQuery: vi.fn(async () => {}) };
    const view = render(<JourneyAnalytics {...props(result, actions)} />);
    selectPage();
    await screen.findByRole("button", { name: new RegExp(testId(20)) });
    await screen.findByText("Histórico namespace A");
    fireEvent.click(screen.getByText("Editor de filtros", { selector: "summary" }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar grupo AND" }));
    expect(screen.getByRole("combobox", { name: "Campo 1.1" })).toBeTruthy();
    const other = {
      ...result,
      run: {
        ...result.run,
        organization_id: namespace === "organization" ? testId(95) : result.run.organization_id,
        query: {
          ...result.run.query,
          connection_id: namespace === "connection" ? testId(96) : result.run.query.connection_id,
        },
      },
    };
    view.rerender(<JourneyAnalytics {...props(other, actions)} />);
    expect(screen.queryByRole("button", { name: new RegExp(testId(20)) })).toBeNull();
    expect(screen.queryByText("Histórico namespace A")).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Campo 1.1" })).toBeNull();
    await waitFor(() => expect(loadConversation).toHaveBeenCalledTimes(2));
  },
);

it.each(["organization", "connection"] as const)(
  "namespace %s descarta evidência pendente com mesmos IDs e digests",
  async (namespace) => {
    const result = syntheticResult();
    const pending = deferred<AnalyticsReadResponse<AnalyticsEvidencePage>>();
    const actions = { loadEvidence: () => pending.promise };
    const view = render(<JourneyAnalytics {...props(result, actions)} />);
    selectPage();
    const other = {
      ...result,
      run: {
        ...result.run,
        organization_id: namespace === "organization" ? testId(95) : result.run.organization_id,
        query: {
          ...result.run.query,
          connection_id: namespace === "connection" ? testId(96) : result.run.query.connection_id,
        },
      },
    };
    view.rerender(<JourneyAnalytics {...props(other, actions)} />);
    await act(async () =>
      pending.resolve({
        ok: true,
        value: syntheticEvidence(result, {
          kind: "entry_page",
          page: result.run.query.entry_pages[0]!,
        }),
      }),
    );
    expect(screen.queryByRole("button", { name: new RegExp(testId(20)) })).toBeNull();
    expect(screen.getByTestId("canvas-stub")).toBeTruthy();
  },
);

it("aplicar AST invalida evidência pendente e envia query tipada sem criar política", async () => {
  const result = syntheticResult();
  const pending = deferred<AnalyticsReadResponse<AnalyticsEvidencePage>>();
  const applyQuery = vi.fn(async () => {});
  render(
    <JourneyAnalytics {...props(result, { loadEvidence: () => pending.promise, applyQuery })} />,
  );
  selectPage();
  fireEvent.click(screen.getByText("Editor de filtros", { selector: "summary" }));
  fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
  await waitFor(() => expect(applyQuery).toHaveBeenCalledWith(result.run.query));
  await act(async () => pending.resolve({ ok: false, code: "forbidden" }));
  expect(screen.getByTestId("canvas-stub")).toBeTruthy();
  expect(screen.queryByText("Fatos do episódio selecionado")).toBeNull();
});

it.each(["forbidden", "run_expired"] as const)(
  "fatos retidos %s bloqueiam toda a análise",
  async (code) => {
    const result = syntheticResult();
    const loadEvidence: NonNullable<AnalyticsActions["loadEvidence"]> = async (request) => ({
      ok: true,
      value: syntheticEvidence(result, request.selection),
    });
    render(
      <JourneyAnalytics
        {...props(result, { loadEvidence, loadEpisodeFacts: async () => ({ ok: false, code }) })}
      />,
    );
    selectPage();
    fireEvent.click(await screen.findByRole("button", { name: new RegExp(testId(20)) }));
    fireEvent.click(screen.getByRole("button", { name: "Abrir fatos retidos do episódio" }));
    await waitFor(() => expect(screen.queryByTestId("canvas-stub")).toBeNull());
    expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
  },
);
it("retorno ao canvas invalida uma leitura de fatos pendente", async () => {
  const result = syntheticResult();
  const pending =
    deferred<Awaited<ReturnType<NonNullable<AnalyticsActions["loadEpisodeFacts"]>>>>();
  const loadEvidence: NonNullable<AnalyticsActions["loadEvidence"]> = async (request) => ({
    ok: true,
    value: syntheticEvidence(result, request.selection),
  });
  render(
    <JourneyAnalytics
      {...props(result, { loadEvidence, loadEpisodeFacts: () => pending.promise })}
    />,
  );
  selectPage();
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(testId(20)) }));
  fireEvent.click(screen.getByRole("button", { name: "Abrir fatos retidos do episódio" }));
  fireEvent.click(screen.getByRole("button", { name: "Voltar ao canvas" }));
  await act(async () => pending.resolve({ ok: false, code: "forbidden" }));
  expect(screen.getByTestId("canvas-stub")).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Fatos retidos do episódio" })).toBeNull();
});

it("distingue conflitos de página e identidade sem afirmar navegação completa", () => {
  const result = syntheticResult();
  result.quality.reasons = [
    { reason: "ambiguous_identity", count: 1 },
    { reason: "ambiguous_page", count: 2 },
  ];
  render(<JourneyAnalytics {...props(analyticsResultSchema.parse(result))} />);
  expect(screen.getByText("Identidade técnica ambígua: 1")).toBeVisible();
  expect(screen.getByText("Página ambígua: 2")).toBeVisible();
  expect(screen.getByText(/Observação parcial;.*não prova navegação completa/)).toBeVisible();
});

it("mantém taxa maturada, lacunas, qualidade e IA indisponível explícitas", () => {
  render(<JourneyAnalytics {...props()} />);
  expect(screen.getByText(/Taxa maturada: 28,6%/)).toBeTruthy();
  expect(screen.getByText(/7 episódios avaliáveis/)).toBeTruthy();
  expect(screen.getByText(/Observação parcial;/)).toBeTruthy();
  expect(screen.getByText("Conversa indisponível nesta análise.")).toBeTruthy();
  expect(screen.getByText("Dados sintéticos")).toBeTruthy();
  expect(screen.getByRole("region", { name: "Escopo da qualidade" })).toBeTruthy();
  expect(screen.getByText(/Qualidade do prefixo analítico, separada/)).toBeTruthy();
});
it("apresenta a fixture dourada sintética sem misturar chegadas excluídas com denominador", () => {
  const fixture = createGoldenFixture();
  render(<JourneyAnalytics {...props(fixture.result)} />);
  expect(screen.getByText(/Taxa maturada: 16%/)).toBeTruthy();
  expect(screen.getByText(/1.000 episódios avaliáveis/)).toBeTruthy();
  expect(screen.getByText("80 / 1.240")).toBeTruthy();
  expect(screen.getByText("Dados sintéticos")).toBeTruthy();
  expect(screen.queryByText(/Taxa maturada: 14/)).toBeNull();
});
it.each(["loading", "empty", "denied", "run_expired"] as const)(
  "estado %s não conserva números nem capacidades",
  (status) => {
    render(<JourneyAnalytics {...props()} state={{ status }} />);
    expect(screen.queryByTestId("canvas-stub")).toBeNull();
    expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
  },
);
it("evidência paginada mantém totais e expõe seleção/retorno", async () => {
  const result = syntheticResult();
  const loadEvidence = vi.fn(async (request: AnalyticsEvidenceRequest) => ({
    ok: true as const,
    value: syntheticEvidence(result, request.selection, 10),
  }));
  render(<JourneyAnalytics {...props(result, { loadEvidence })} />);
  selectPage();
  await screen.findByText(/Episódios correspondentes à seleção: 10/);
  expect(screen.getByText(/Taxa maturada: 28,6%/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: new RegExp(testId(20)) }));
  expect(screen.getByText("Fatos do episódio selecionado")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Voltar ao canvas" }));
  expect(screen.queryByText("Fatos do episódio selecionado")).toBeNull();
  expect(screen.getByRole("heading", { name: "Canvas" })).toHaveFocus();
});
it("ignora resposta de seleção anterior", async () => {
  const result = syntheticResult();
  const first = deferred<AnalyticsReadResponse<AnalyticsEvidencePage>>();
  const second = deferred<AnalyticsReadResponse<AnalyticsEvidencePage>>();
  const requests: AnalyticsEvidenceRequest[] = [];
  const loadEvidence = vi.fn((request: AnalyticsEvidenceRequest) => {
    requests.push(request);
    return requests.length === 1 ? first.promise : second.promise;
  });
  render(<JourneyAnalytics {...props(result, { loadEvidence })} />);
  selectPage();
  fireEvent.click(screen.getByRole("button", { name: /^Investigar alcance:/ }));
  await act(async () =>
    second.resolve({ ok: true, value: syntheticEvidence(result, requests[1]!.selection, 3) }),
  );
  await screen.findByText(/Episódios correspondentes à seleção: 3/);
  await act(async () =>
    first.resolve({ ok: true, value: syntheticEvidence(result, requests[0]!.selection, 999) }),
  );
  expect(screen.queryByText(/seleção: 999/)).toBeNull();
});
it("rejeita envelope válido de outro run em vez de trocar o run atual", async () => {
  const result = syntheticResult();
  render(
    <JourneyAnalytics
      {...props(result, {
        loadEvidence: async (request) => ({
          ok: true,
          value: { ...syntheticEvidence(result, request.selection), run_id: testId(99) },
        }),
      })}
    />,
  );
  selectPage();
  await screen.findByText("Não foi possível carregar a análise.");
  expect(screen.queryByText(/Episódios correspondentes/)).toBeNull();
  expect(screen.getByText(/Taxa maturada: 28,6%/)).toBeTruthy();
});
it("troca de run impede resposta antiga de ocupar Investigator novo", async () => {
  const first = syntheticResult();
  const second = syntheticResult(testId(99));
  const pending = deferred<AnalyticsReadResponse<AnalyticsEvidencePage>>();
  let request!: AnalyticsEvidenceRequest;
  const loadEvidence = vi.fn((input: AnalyticsEvidenceRequest) => {
    request = input;
    return pending.promise;
  });
  const view = render(<JourneyAnalytics {...props(first, { loadEvidence })} />);
  selectPage();
  view.rerender(<JourneyAnalytics {...props(second, { loadEvidence })} />);
  await act(async () =>
    pending.resolve({ ok: true, value: syntheticEvidence(first, request.selection, 777) }),
  );
  expect(screen.queryByText(/seleção: 777/)).toBeNull();
  expect(
    screen.getByText("Selecione uma página, relação ou resultado para investigar."),
  ).toBeTruthy();
});
it("limpar filtros envia query normalizada vazia e invalida seleção em voo", async () => {
  const result = syntheticResult();
  result.run.query.filters = [
    {
      scope: "entry",
      correlation: "same_arrival_snapshot",
      predicates: [{ field: "signal.vpn", operator: "eq", value: false }],
    },
  ];
  const pending = deferred<AnalyticsReadResponse<AnalyticsEvidencePage>>();
  let request!: AnalyticsEvidenceRequest;
  const clearFilters = vi.fn(async () => {});
  render(
    <JourneyAnalytics
      {...props(result, {
        clearFilters,
        loadEvidence: (input) => {
          request = input;
          return pending.promise;
        },
      })}
    />,
  );
  selectPage();
  fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
  await waitFor(() =>
    expect(clearFilters).toHaveBeenCalledWith({ ...result.run.query, filters: [] }),
  );
  await act(async () =>
    pending.resolve({ ok: true, value: syntheticEvidence(result, request.selection, 333) }),
  );
  expect(screen.queryByText(/seleção: 333/)).toBeNull();
});
it.each(["forbidden", "run_expired"] as const)(
  "callback %s oculta análise e evidência antiga",
  async (code) => {
    render(
      <JourneyAnalytics
        {...props(syntheticResult(), { loadEvidence: async () => ({ ok: false, code }) })}
      />,
    );
    selectPage();
    await waitFor(() => expect(screen.queryByTestId("canvas-stub")).toBeNull());
    expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
  },
);
it("conversa aceita pergunta livre e conserva run da resposta sem alterar métricas", async () => {
  const result = syntheticResult();
  const ask = vi.fn(async () => ({
    ok: true as const,
    value: { run_id: result.run.run_id, text: "Resposta sintética da ferramenta" },
  }));
  render(<JourneyAnalytics {...props(result, { ask })} />);
  await waitFor(() =>
    expect(screen.getByRole("textbox", { name: "Pergunte sobre a análise" })).toBeEnabled(),
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Pergunte sobre a análise" }), {
    target: { value: "Uma pergunta inédita?" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  await screen.findByText("Resposta sintética da ferramenta");
  expect(ask).toHaveBeenCalledWith({
    run_id: result.run.run_id,
    question: "Uma pergunta inédita?",
  });
  expect(screen.getByText(/Taxa maturada: 28,6%/)).toBeTruthy();
});
it("paginação mantém run, seleção e totais integrais", async () => {
  const result = syntheticResult();
  const loadEvidence = vi.fn(async (request: AnalyticsEvidenceRequest) => ({
    ok: true as const,
    value: {
      ...syntheticEvidence(result, request.selection, 10),
      next_cursor: request.cursor ? null : "cursor_synthetic",
      cursor_expires_at: request.cursor ? null : "2026-10-03T02:00:00.000Z",
    },
  }));
  render(<JourneyAnalytics {...props(result, { loadEvidence })} />);
  selectPage();
  fireEvent.click(await screen.findByRole("button", { name: "Próxima página de evidências" }));
  await waitFor(() => expect(loadEvidence).toHaveBeenCalledTimes(2));
  expect(loadEvidence.mock.calls[1]![0]).toEqual({
    ...loadEvidence.mock.calls[0]![0],
    cursor: "cursor_synthetic",
  });
  expect(screen.getByText(/Taxa maturada: 28,6%/)).toBeTruthy();
});
it("resposta IA atrasada fica no run original e não ocupa conversa do novo", async () => {
  const first = syntheticResult();
  const pending = deferred<AnalyticsReadResponse<AnalyticsAnswer>>();
  const ask = vi.fn(() => pending.promise);
  const view = render(<JourneyAnalytics {...props(first, { ask })} />);
  await waitFor(() =>
    expect(screen.getByRole("textbox", { name: "Pergunte sobre a análise" })).toBeEnabled(),
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Pergunte sobre a análise" }), {
    target: { value: "Pergunta original" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  view.rerender(<JourneyAnalytics {...props(syntheticResult(testId(99)), { ask })} />);
  await act(async () =>
    pending.resolve({
      ok: true,
      value: { run_id: first.run.run_id, text: "Resposta do run anterior" },
    }),
  );
  expect(screen.queryByText("Resposta do run anterior")).toBeNull();
  expect(screen.getByRole("textbox", { name: "Pergunte sobre a análise" })).toHaveValue("");
});
it("taxa null não vira zero e as capabilities ausentes bloqueiam investigação", () => {
  const result = syntheticResult();
  result.totals.matured_rate = null;
  result.totals.matured_reached = 0;
  result.totals.matured_without_observed_reach = 0;
  result.totals.matured_indeterminate = 8;
  result.totals.matured_evaluable = 0;
  result.entry_segments[0]!.counts = { ...result.totals };
  result.relations[0]!.matured_reached = 0;
  result.elapsed = {
    grain: "matured_reached_episode",
    clock_compatible_n: 0,
    p50_ms: null,
    p90_ms: null,
  };
  render(<JourneyAnalytics {...props(analyticsResultSchema.parse(result))} />);
  expect(screen.getByText("Taxa maturada: Indisponível")).toBeTruthy();
  expect(screen.getByRole("button", { name: /^Investigar página:/ })).toBeDisabled();
});
it("revalida e recupera conversa A→B→A pelo callback autorizado", async () => {
  const a = syntheticResult();
  const b = syntheticResult(testId(99));
  const turns = [
    {
      question: "Pergunta histórica A",
      answer: { run_id: a.run.run_id, text: "Histórico autorizado A" },
    },
  ];
  const loadConversation = vi.fn(async ({ run_id }: { run_id: string }) => ({
    ok: true as const,
    value: { run_id, turns: run_id === a.run.run_id ? turns : [] },
  }));
  const actions = { loadConversation };
  const view = render(<JourneyAnalytics {...props(a, actions)} />);
  await screen.findByText("Histórico autorizado A");
  view.rerender(<JourneyAnalytics {...props(b, actions)} />);
  await waitFor(() => expect(loadConversation).toHaveBeenCalledTimes(2));
  expect(screen.queryByText("Histórico autorizado A")).toBeNull();
  view.rerender(<JourneyAnalytics {...props(a, actions)} />);
  await screen.findByText("Histórico autorizado A");
  expect(loadConversation.mock.calls.map(([request]) => request.run_id)).toEqual([
    a.run.run_id,
    b.run.run_id,
    a.run.run_id,
  ]);
});
it.each(["forbidden", "run_expired"] as const)(
  "retorno A com histórico %s não reexibe conteúdo antigo",
  async (code) => {
    const a = syntheticResult();
    const b = syntheticResult(testId(99));
    let rejected = false;
    const loadConversation = vi.fn(async ({ run_id }: { run_id: string }) =>
      rejected
        ? { ok: false as const, code }
        : {
            ok: true as const,
            value: {
              run_id,
              turns: [
                { question: "Pergunta A", answer: { run_id, text: "Conteúdo antigo protegido" } },
              ],
            },
          },
    );
    const actions = { loadConversation };
    const view = render(<JourneyAnalytics {...props(a, actions)} />);
    await screen.findByText("Conteúdo antigo protegido");
    view.rerender(<JourneyAnalytics {...props(b, actions)} />);
    rejected = true;
    view.rerender(<JourneyAnalytics {...props(a, actions)} />);
    await screen.findByText(
      code === "forbidden"
        ? "Sem acesso a esta análise."
        : "Esta análise expirou. Execute uma nova consulta.",
    );
    expect(screen.queryByText("Conteúdo antigo protegido")).toBeNull();
  },
);
it("refresh rejeitado depois de run expirado anuncia erro e preserva bloqueio", async () => {
  render(
    <JourneyAnalytics
      {...props(syntheticResult(), {
        loadEvidence: async () => ({ ok: false, code: "run_expired" }),
        refresh: async () => {
          throw new Error("synthetic");
        },
      })}
    />,
  );
  selectPage();
  fireEvent.click(await screen.findByRole("button", { name: "Nova consulta" }));
  await screen.findByText("Não foi possível carregar a análise.");
  expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
});
it("contexto identifica página e outcome selecionados", async () => {
  render(
    <JourneyAnalytics
      {...props(syntheticResult(), {
        loadEvidence: async () => ({ ok: false, code: "unavailable" }),
      })}
    />,
  );
  selectPage();
  expect(screen.getByText("Página âncora selecionada")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Investigar: Indeterminados · maturados" }));
  expect(
    await screen.findByText("Resultado selecionado: Janela maturada · Alcance indeterminado"),
  ).toBeTruthy();
});
it("turno recém-enviado permanece no store autorizado e retorna em A→B→A", async () => {
  const a = syntheticResult();
  const b = syntheticResult(testId(99));
  const turns: { question: string; answer: AnalyticsAnswer }[] = [];
  const actions = {
    loadConversation: async ({ run_id }: { run_id: string }) => ({
      ok: true as const,
      value: { run_id, turns: run_id === a.run.run_id ? [...turns] : [] },
    }),
    ask: async ({ run_id, question }: { run_id: string; question: string }) => {
      const answer = { run_id, text: "Turno preservado pelo adaptador" };
      turns.push({ question, answer });
      return { ok: true as const, value: answer };
    },
  };
  const view = render(<JourneyAnalytics {...props(a, actions)} />);
  await waitFor(() =>
    expect(screen.getByRole("textbox", { name: "Pergunte sobre a análise" })).toBeEnabled(),
  );
  await waitFor(() =>
    expect(screen.getByRole("textbox", { name: "Pergunte sobre a análise" })).toBeEnabled(),
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Pergunte sobre a análise" }), {
    target: { value: "Pergunta persistida" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  await screen.findByText("Turno preservado pelo adaptador");
  view.rerender(<JourneyAnalytics {...props(b, actions)} />);
  expect(screen.queryByText("Turno preservado pelo adaptador")).toBeNull();
  view.rerender(<JourneyAnalytics {...props(a, actions)} />);
  await screen.findByText("Turno preservado pelo adaptador");
});
it("callback de histórico removido esconde conteúdo previamente autorizado", async () => {
  const a = syntheticResult();
  const actions = {
    loadConversation: async ({ run_id }: { run_id: string }) => ({
      ok: true as const,
      value: {
        run_id,
        turns: [{ question: "Antiga", answer: { run_id, text: "Histórico protegido" } }],
      },
    }),
  };
  const view = render(<JourneyAnalytics {...props(a, actions)} />);
  await screen.findByText("Histórico protegido");
  view.rerender(<JourneyAnalytics {...props(a)} />);
  expect(screen.queryByText("Histórico protegido")).toBeNull();
  expect(screen.getByText("Conversa indisponível nesta análise.")).toBeTruthy();
});
it("histórico atrasado A não ocupa B e retorno A exige nova leitura", async () => {
  const a = syntheticResult();
  const b = syntheticResult(testId(99));
  const pending = deferred<
    AnalyticsReadResponse<{
      run_id: string;
      turns: { question: string; answer: AnalyticsAnswer }[];
    }>
  >();
  const loadConversation = vi.fn(({ run_id }: { run_id: string }) =>
    run_id === a.run.run_id
      ? pending.promise
      : Promise.resolve({ ok: true as const, value: { run_id, turns: [] } }),
  );
  const view = render(<JourneyAnalytics {...props(a, { loadConversation })} />);
  await waitFor(() => expect(loadConversation).toHaveBeenCalledTimes(1));
  view.rerender(<JourneyAnalytics {...props(b, { loadConversation })} />);
  await waitFor(() => expect(loadConversation).toHaveBeenCalledTimes(2));
  await act(async () =>
    pending.resolve({
      ok: true,
      value: {
        run_id: a.run.run_id,
        turns: [
          { question: "A", answer: { run_id: a.run.run_id, text: "Resposta histórica atrasada" } },
        ],
      },
    }),
  );
  expect(screen.queryByText("Resposta histórica atrasada")).toBeNull();
  view.rerender(<JourneyAnalytics {...props(a, { loadConversation })} />);
  await screen.findByText("Resposta histórica atrasada");
  expect(loadConversation).toHaveBeenCalledTimes(3);
});
it("troca de adaptador A→B→A não reutiliza gate autorizado antes da revalidação", async () => {
  const result = syntheticResult();
  const pending = deferred<
    AnalyticsReadResponse<{
      run_id: string;
      turns: { question: string; answer: AnalyticsAnswer }[];
    }>
  >();
  let reads = 0;
  const a = {
    loadConversation: ({ run_id }: { run_id: string }) =>
      ++reads === 1
        ? Promise.resolve({
            ok: true as const,
            value: {
              run_id,
              turns: [{ question: "A", answer: { run_id, text: "Conteúdo gate A" } }],
            },
          })
        : pending.promise,
  };
  const b = { loadConversation: () => pending.promise };
  const view = render(<JourneyAnalytics {...props(result, a)} />);
  await screen.findByText("Conteúdo gate A");
  view.rerender(<JourneyAnalytics {...props(result, b)} />);
  view.rerender(<JourneyAnalytics {...props(result, a)} />);
  expect(screen.queryByText("Conteúdo gate A")).toBeNull();
  await act(async () => pending.resolve({ ok: false, code: "forbidden" }));
  expect(screen.queryByText("Conteúdo gate A")).toBeNull();
});

function crossRunFixture() {
  const a = syntheticResult(),
    b = syntheticResult(testId(51));
  const reference = { run_id: b.run.run_id, selection: { kind: "all" as const } };
  const answer = materializeAnalyticsAnswer(
    {
      turn_id: testId(40),
      context_run_id: a.run.run_id,
      question: "Investigar a comparação",
      response: {
        status: "answered",
        blocks: [
          { kind: "evidence", ...reference },
          { kind: "interpretation", text: "Narrativa da conversa original" },
        ],
      },
      run_refs: [a, b].map((r) => ({ run_id: r.run.run_id, result_digest: r.run.result_digest })),
      evidence_refs: [reference],
    },
    new Map([a, b].map((r) => [r.run.run_id, r])),
  );
  const history = {
    run_id: a.run.run_id,
    context_run_id: a.run.run_id,
    turns: [{ question: "Investigar a comparação", answer }],
    context_metadata: {
      runs: [a, b].map((r, i) => ({
        run_id: r.run.run_id,
        funnel_version_id: r.run.query.funnel_version_id,
        configuration_version: "synthetic.v1",
        pages: [...r.run.query.entry_pages, ...r.run.query.target_pages].map((page) => ({
          page,
          label: i ? "Página B" : "Página A",
          label_status: "catalog" as const,
        })),
      })),
    },
  };
  const client = {
    history: vi.fn<AnalyticsConversationClient["history"]>(async () => ({
      ok: true,
      value: history,
    })),
    issue: vi.fn<AnalyticsConversationClient["issue"]>(async () => ({
      ok: false,
      code: "unavailable",
    })),
    ask: vi.fn<AnalyticsConversationClient["ask"]>(async () => ({
      ok: false,
      code: "provider_failure",
    })),
  };
  const referenced = {
    readRun: vi.fn<NonNullable<AnalyticsActions["referenced"]>["readRun"]>(async (id) => ({
      ok: true,
      value: id === a.run.run_id ? a : b,
    })),
    evidence: vi.fn<NonNullable<AnalyticsActions["referenced"]>["evidence"]>(async (request) => ({
      ok: true,
      value: syntheticEvidence(b, request.selection),
    })),
    facts: vi.fn<NonNullable<AnalyticsActions["referenced"]>["facts"]>(async () => ({
      ok: false,
      code: "unavailable",
    })),
  };
  const actions: AnalyticsActions = {
    conversation: { client, context: { run: a.run, configurationVersion: "synthetic.v1" } },
    referenced,
  };
  return { a, b, client, referenced, actions };
}
it("evidência B usa read_run B e retorno exige read_run A e história A sem mudar contexto", async () => {
  const f = crossRunFixture();
  render(<JourneyAnalytics {...props(f.a)} actions={f.actions} />);
  fireEvent.click(await screen.findByRole("button", { name: "Abrir evidências citadas" }));
  await screen.findByRole("region", { name: "Investigator" });
  expect(f.referenced.readRun.mock.calls[0]![0]).toBe(f.b.run.run_id);
  expect(f.referenced.evidence.mock.calls[0]![1]).toEqual(f.b.run);
  fireEvent.click(screen.getByRole("button", { name: "Voltar à análise original" }));
  await screen.findByText("Narrativa da conversa original");
  expect(f.referenced.readRun.mock.calls[1]![0]).toBe(f.a.run.run_id);
  expect(f.client.history.mock.calls.every(([scope]) => scope.run.run_id === f.a.run.run_id)).toBe(
    true,
  );
  expect(screen.getByTestId("canvas-stub")).toBeTruthy();
});
it("expiração B oculta conversa inteira e só leitura fresca A permite reabrir canvas sem história", async () => {
  const f = crossRunFixture();
  f.referenced.readRun.mockImplementation(async (id) =>
    id === f.b.run.run_id ? { ok: false, code: "run_expired" } : { ok: true, value: f.a },
  );
  render(<JourneyAnalytics {...props(f.a)} actions={f.actions} />);
  fireEvent.click(await screen.findByRole("button", { name: "Abrir evidências citadas" }));
  const reopen = await screen.findByRole("button", { name: "Reabrir análise original" });
  expect(screen.queryByText("Narrativa da conversa original")).toBeNull();
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  fireEvent.click(reopen);
  await screen.findByTestId("canvas-stub");
  expect(f.referenced.readRun.mock.calls.map(([id]) => id)).toEqual([
    f.b.run.run_id,
    f.a.run.run_id,
  ]);
  expect(screen.queryByText("Narrativa da conversa original")).toBeNull();
  expect(f.client.history).toHaveBeenCalledTimes(1);
});
it("forbidden B bloqueia globalmente e troca de capabilities não reabre canvas", async () => {
  const f = crossRunFixture();
  f.referenced.readRun.mockResolvedValue({ ok: false, code: "forbidden" });
  const view = render(<JourneyAnalytics {...props(f.a)} actions={f.actions} />);
  fireEvent.click(await screen.findByRole("button", { name: "Abrir evidências citadas" }));
  await screen.findByText("Sem acesso a esta análise.");
  view.rerender(<JourneyAnalytics {...props(f.a)} actions={crossRunFixture().actions} />);
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  expect(screen.queryByRole("button", { name: "Reabrir análise original" })).toBeNull();
  expect(screen.queryByText("Narrativa da conversa original")).toBeNull();
});
it("fatos B not_found ocultam toda superfície e A só reabre após read_run fresco sem conversa", async () => {
  const f = crossRunFixture();
  f.referenced.facts.mockResolvedValue({ ok: false, code: "not_found" });
  const pendingA =
    deferred<Awaited<ReturnType<NonNullable<AnalyticsActions["referenced"]>["readRun"]>>>();
  f.referenced.readRun.mockImplementation(async (id) =>
    id === f.a.run.run_id ? pendingA.promise : { ok: true, value: f.b },
  );
  render(<JourneyAnalytics {...props(f.a)} actions={f.actions} />);
  await screen.findByText("Narrativa da conversa original");
  fireEvent.click(screen.getByRole("button", { name: "Abrir evidências citadas" }));
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(testId(20)) }));
  fireEvent.click(screen.getByRole("button", { name: "Abrir fatos retidos do episódio" }));
  const reopen = await screen.findByRole("button", { name: "Reabrir análise original" });
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
  expect(screen.queryByText("Narrativa da conversa original")).toBeNull();
  expect(screen.queryByText("Proveniência da evidência")).toBeNull();
  expect(screen.queryByRole("region", { name: "Investigator" })).toBeNull();
  expect(screen.queryByRole("region", { name: "Fatos retidos do episódio" })).toBeNull();
  fireEvent.click(reopen);
  await waitFor(() => expect(f.referenced.readRun).toHaveBeenCalledTimes(2));
  expect(f.referenced.readRun.mock.calls.map(([id]) => id)).toEqual([
    f.b.run.run_id,
    f.a.run.run_id,
  ]);
  expect(screen.queryByTestId("canvas-stub")).toBeNull();
  expect(screen.queryByText(/Taxa maturada:/)).toBeNull();
  await act(async () => pendingA.resolve({ ok: true, value: structuredClone(f.a) }));
  await screen.findByTestId("canvas-stub");
  expect(screen.getByText(/Taxa maturada:/)).toBeInTheDocument();
  expect(screen.queryByText("Narrativa da conversa original")).toBeNull();
  expect(screen.queryByText("Proveniência da evidência")).toBeNull();
  expect(f.client.history).toHaveBeenCalledTimes(1);
});
