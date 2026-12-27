import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AnalyticsEpisodeFacts } from "./AnalyticsEpisodeFacts";
import { syntheticEvidence, syntheticResult, testId } from "./test-fixture";
import {
  ANALYTICS_INVESTIGATOR_CATALOG,
  analyticsEpisodeFactsResponseSchema,
} from "@/lib/agrelli/journey/analytics/investigator-contract";
import type { AnalyticsActions } from "./types";
afterEach(cleanup);
const result = syntheticResult();
const episode = syntheticEvidence(result, {
  kind: "entry_page",
  page: result.run.query.entry_pages[0]!,
}).items[0]!;
const t = (s: string) => s;
function page() {
  const path = ANALYTICS_INVESTIGATOR_CATALOG.fields.find((f) => f.field_id === "signal.vpn")!
    .paths[0];
  return analyticsEpisodeFactsResponseSchema.parse({
    contract_version: "agrelli.journey.episode-facts.v1",
    run_id: result.run.run_id,
    episode_id: episode.episode_id,
    fact_set_id: result.run.inputs.fact_set_id,
    fact_digest: result.run.inputs.digest,
    result_digest: result.run.result_digest,
    catalog_version: ANALYTICS_INVESTIGATOR_CATALOG.version,
    matched_total: 3,
    next_cursor: "facts_next",
    cursor_expires_at: result.run.expires_at,
    items: [
      {
        kind: "observation",
        item_id: testId(40),
        association_id: testId(41),
        arrival_id: episode.anchor_arrival_id,
        snapshot_id: testId(23),
        context_revision_id: testId(24),
        source_record_id: testId(42),
        extraction_run_id: testId(43),
        catalog_version: ANALYTICS_INVESTIGATOR_CATALOG.version,
        ...path,
        ordinal: 0,
        applicability: "unknown",
        field_id: "signal.vpn",
        data: { availability: "available", value: false },
      },
    ],
  });
}
function props(load?: AnalyticsActions["loadEpisodeFacts"]) {
  return { run: result.run, episode, labels: {}, t, load };
}
function open() {
  fireEvent.click(screen.getByRole("button", { name: "Abrir fatos retidos do episódio" }));
}
function campaignPage() {
  const value = page();
  const path = ANALYTICS_INVESTIGATOR_CATALOG.fields.find(
    (f) => f.field_id === "campaign.reference",
  )!.paths[0]!;
  value.items[0] = {
    ...value.items[0],
    ...path,
    kind: "observation",
    field_id: "campaign.reference",
    data: {
      availability: "available",
      reference: "e".repeat(64),
      key_version: "synthetic.v1",
      namespace: {
        organization_id: result.run.organization_id,
        connection_id: result.run.query.connection_id,
        domain: "arrival_campaign",
      },
      provenance: "client_declared",
    },
  } as (typeof value.items)[0];
  return value;
}
it("rótulos do fato passam por frases PT e referência de campanha permanece dado", async () => {
  const translate = vi.fn((text: string) => `traduzido:${text}`);
  render(
    <AnalyticsEpisodeFacts
      {...props(async () => ({ ok: true, value: campaignPage() }))}
      t={translate}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "traduzido:Abrir fatos retidos do episódio" }),
  );
  await screen.findByText("traduzido:Referência de campanha");
  expect(screen.getByText(/eeeeeeee/)).toBeTruthy();
  expect(translate.mock.calls.map(([key]) => key)).toContain("Disponível na origem");
  for (const code of [
    "campaign.reference",
    "available",
    "unknown",
    "arrival_context",
    "e".repeat(64),
    "synthetic.v1",
  ])
    expect(translate.mock.calls.map(([key]) => key)).not.toContain(code);
});
it.each(["organization", "connection"] as const)(
  "namespace %s invalida campanha carregada mesmo com IDs e digests iguais",
  async (namespace) => {
    const load = vi
      .fn<NonNullable<AnalyticsActions["loadEpisodeFacts"]>>()
      .mockResolvedValue({ ok: true, value: campaignPage() });
    const view = render(<AnalyticsEpisodeFacts {...props(load)} />);
    open();
    await screen.findByText(/eeeeeeee/);
    const run = {
      ...result.run,
      organization_id: namespace === "organization" ? testId(95) : result.run.organization_id,
      query: {
        ...result.run.query,
        connection_id: namespace === "connection" ? testId(96) : result.run.query.connection_id,
      },
    };
    view.rerender(<AnalyticsEpisodeFacts {...props(load)} run={run} />);
    expect(screen.queryByText(/eeeeeeee/)).toBeNull();
    open();
    await screen.findByRole("alert");
    expect(screen.queryByText(/eeeeeeee/)).toBeNull();
  },
);
it.each(["organization", "connection"] as const)(
  "namespace %s descarta campanha pendente",
  async (namespace) => {
    let resolve!: (value: { ok: true; value: ReturnType<typeof page> }) => void;
    const load = () =>
      new Promise<{ ok: true; value: ReturnType<typeof page> }>((r) => {
        resolve = r;
      });
    const view = render(<AnalyticsEpisodeFacts {...props(load)} />);
    open();
    const run = {
      ...result.run,
      organization_id: namespace === "organization" ? testId(95) : result.run.organization_id,
      query: {
        ...result.run.query,
        connection_id: namespace === "connection" ? testId(96) : result.run.query.connection_id,
      },
    };
    view.rerender(<AnalyticsEpisodeFacts {...props(load)} run={run} />);
    await act(async () => resolve({ ok: true, value: campaignPage() }));
    expect(screen.queryByText(/eeeeeeee/)).toBeNull();
  },
);
it("lê fatos via callback e pagina independente, conservando false e disponibilidade", async () => {
  const load = vi.fn<NonNullable<AnalyticsActions["loadEpisodeFacts"]>>(async () => ({
    ok: true as const,
    value: page(),
  }));
  render(<AnalyticsEpisodeFacts {...props(load)} />);
  open();
  await screen.findByText("Não");
  expect(
    screen.getByText("Disponível na origem / Aplicabilidade desconhecida"),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Próxima página de fatos" }));
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  expect(load.mock.calls[1]).toEqual([
    { run_id: result.run.run_id, episode_id: episode.episode_id, limit: 25, cursor: "facts_next" },
  ]);
});
it.each(["run_id", "episode_id", "fact_set_id", "fact_digest", "result_digest"] as const)(
  "oculta resposta com %s divergente",
  async (field) => {
    const value = { ...page(), [field]: field.includes("digest") ? "c".repeat(64) : testId(90) };
    render(<AnalyticsEpisodeFacts {...props(async () => ({ ok: true, value }))} />);
    open();
    await screen.findByRole("alert");
    expect(screen.queryByText("Não")).toBeNull();
  },
);
it.each(["forbidden", "run_expired"] as const)(
  "revalidação %s remove fatos anteriores e informa bloqueio",
  async (code) => {
    const load = vi
      .fn<NonNullable<AnalyticsActions["loadEpisodeFacts"]>>()
      .mockResolvedValueOnce({ ok: true, value: page() })
      .mockResolvedValueOnce({ ok: false, code });
    const onBlocked = vi.fn();
    render(<AnalyticsEpisodeFacts {...props(load)} onBlocked={onBlocked} />);
    open();
    await screen.findByText("Não");
    open();
    await waitFor(() => expect(onBlocked).toHaveBeenCalledWith(code));
    expect(screen.queryByText("Não")).toBeNull();
  },
);
it("troca de episódio ou capability descarta leitura atrasada e exige nova leitura", async () => {
  let resolve!: (value: { ok: true; value: ReturnType<typeof page> }) => void;
  const load = vi.fn(
    () =>
      new Promise<{ ok: true; value: ReturnType<typeof page> }>((r) => {
        resolve = r;
      }),
  );
  const view = render(<AnalyticsEpisodeFacts {...props(load)} />);
  open();
  view.rerender(
    <AnalyticsEpisodeFacts {...props(load)} episode={{ ...episode, episode_id: testId(80) }} />,
  );
  await act(async () => resolve({ ok: true, value: page() }));
  expect(screen.queryByText("Não")).toBeNull();
  view.rerender(<AnalyticsEpisodeFacts {...props()} />);
  expect(screen.getByRole("button", { name: "Abrir fatos retidos do episódio" })).toBeDisabled();
  view.rerender(<AnalyticsEpisodeFacts {...props(load)} />);
  expect(screen.queryByText("Não")).toBeNull();
});
it.each(["run", "digest"] as const)(
  "troca de %s oculta página factual e descarta leitura anterior",
  async (kind) => {
    let resolve!: (value: { ok: true; value: ReturnType<typeof page> }) => void;
    const load = vi.fn(
      () =>
        new Promise<{ ok: true; value: ReturnType<typeof page> }>((r) => {
          resolve = r;
        }),
    );
    const view = render(<AnalyticsEpisodeFacts {...props(load)} />);
    open();
    view.rerender(
      <AnalyticsEpisodeFacts
        {...props(load)}
        run={
          kind === "run"
            ? syntheticResult(testId(99)).run
            : { ...result.run, result_digest: "d".repeat(64) }
        }
      />,
    );
    await act(async () => resolve({ ok: true, value: page() }));
    expect(screen.queryByText("Não")).toBeNull();
    expect(screen.queryByText("Carregando fatos retidos")).toBeNull();
  },
);
it.each(["null", "absent", "provider_error"] as const)(
  "fato %s conserva seu estado sem transformar em false",
  async (availability) => {
    const value = page();
    const observation = value.items[0]!;
    value.items[0] = {
      ...observation,
      data: availability === "null" ? { availability, value: null } : { availability },
    } as typeof observation;
    render(<AnalyticsEpisodeFacts {...props(async () => ({ ok: true, value }))} />);
    open();
    await screen.findByText(
      `${{ null: "Valor nulo explícito", absent: "Ausente na origem", provider_error: "Erro do provedor" }[availability]} / Aplicabilidade desconhecida`,
    );
    expect(screen.queryByText("Não")).toBeNull();
  },
);
it("availability available com projection withheld não inventa valor ausente", async () => {
  const value = page();
  value.items[0] = {
    ...value.items[0],
    kind: "observation",
    field_id: "signal.vpn",
    data: { availability: "available", projection: "withheld", reason: "restricted_value" },
  } as (typeof value.items)[0];
  render(<AnalyticsEpisodeFacts {...props(async () => ({ ok: true, value }))} />);
  open();
  await screen.findByText(/Disponível na origem · valor não exibido/);
  expect(screen.queryByText("Não")).toBeNull();
});
