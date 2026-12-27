import { STANDARD_QUESTIONS_VERSION } from "@/lib/agrelli/journey/analytics/standard-questions-contract";
import { expect, it, vi } from "vitest";
import { createAnalyticsClient } from "./analytics-client";
import { syntheticEvidence, syntheticResult, testId } from "./test-fixture";
import {
  journeyConfigurationSchema,
  JOURNEY_RETAINED_VERSIONS,
} from "@/lib/agrelli/journey/analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "@/lib/agrelli/journey/analytics/investigator-contract";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
const result = syntheticResult();
const config = journeyConfigurationSchema.parse({
  organization_id: result.run.organization_id,
  connection_id: result.run.query.connection_id,
  funnel_version_id: result.run.query.funnel_version_id,
  configuration_version: "synthetic.v1",
  analytic_origin: result.run.inputs.anchor_replay.partition_origin,
  policy: result.run.query.policy,
  entry_pages: result.run.query.entry_pages,
  target_pages: result.run.query.target_pages,
  known_history_gaps: [],
  retention: { version: "synthetic.v1", run_ttl_ms: 10000, cursor_ttl_ms: 1000 },
  versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "synthetic.v1" },
  labels: [...result.run.query.entry_pages, ...result.run.query.target_pages].map(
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
const response = (data: unknown) => new Response(JSON.stringify({ data }), { status: 200 });
it("POST real same-origin envia apenas operação e argumentos tipados, sem autoridade do tenant", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(response({ items: [item], next_after: null }))
    .mockResolvedValueOnce(response(config))
    .mockResolvedValueOnce(response(result));
  const client = createAnalyticsClient(fetcher);
  expect((await client.listConfigurations({ limit: 25, after: null })).ok).toBe(true);
  expect((await client.readConfiguration(item, config.organization_id)).ok).toBe(true);
  expect((await client.execute(result.run.query, config.organization_id)).ok).toBe(true);
  for (const [url, init] of fetcher.mock.calls) {
    expect(url).toBe("/api/v1/acquisition/journey/analytics");
    expect(init).toMatchObject({ method: "POST", credentials: "same-origin", cache: "no-store" });
    expect(String(init!.body)).not.toContain('"organization_id"');
    expect(String(init!.body)).not.toContain('"role"');
  }
  expect(JSON.parse(String(fetcher.mock.calls[0]![1]!.body))).toEqual({
    operation: "list_configurations",
    request: { limit: 25, after: null },
  });
});
it.each(["organization", "configuration", "connection"] as const)(
  "recusa configuração de %s divergente",
  async (scope) => {
    const raw = {
      ...config,
      organization_id: scope === "organization" ? testId(88) : config.organization_id,
      funnel_version_id: scope === "configuration" ? testId(88) : config.funnel_version_id,
      connection_id: scope === "connection" ? testId(88) : config.connection_id,
    };
    expect(
      await createAnalyticsClient(
        vi.fn<typeof fetch>().mockResolvedValue(response(raw)),
      ).readConfiguration(item, config.organization_id),
    ).toEqual({ ok: false, code: "unavailable" });
  },
);
it("recusa retorno de outro tenant/query e input adulterado antes de fetch", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      response({ ...result, run: { ...result.run, organization_id: testId(90) } }),
    );
  const client = createAnalyticsClient(fetcher);
  expect((await client.execute(result.run.query, config.organization_id)).ok).toBe(false);
  fetcher.mockResolvedValue(
    response({
      ...result,
      run: { ...result.run, query: { ...result.run.query, knowledge_mode: "corrected" } },
    }),
  );
  expect((await client.execute(result.run.query, config.organization_id)).ok).toBe(false);
  fetcher.mockClear();
  expect(
    await client.execute(
      { ...result.run.query, organization_id: config.organization_id } as typeof result.run.query,
      config.organization_id,
    ),
  ).toEqual({ ok: false, code: "invalid_query" });
  expect(fetcher).not.toHaveBeenCalled();
});
it("valida paginação do catálogo e rejeita envelope/payload extra", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(response({ items: [item, item], next_after: null }))
    .mockResolvedValueOnce(response({ items: [item], next_after: item.funnel_version_id }))
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { items: [item], next_after: null }, raw: "private" })),
    )
    .mockResolvedValueOnce(response({ items: [{ ...item, private: true }], next_after: null }));
  const client = createAnalyticsClient(fetcher);
  for (let index = 0; index < 4; index++)
    expect(await client.listConfigurations({ limit: 25, after: null })).toEqual({
      ok: false,
      code: "unavailable",
    });
});
it.each(["unauthenticated", "forbidden_role", "forbidden_tenant"])(
  "erro %s é negado e a mensagem do servidor não vira copy",
  async (code) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ error: { code, message: "private server message" } }), {
        status: 403,
      }),
    );
    expect(
      await createAnalyticsClient(fetcher).listConfigurations({ limit: 25, after: null }),
    ).toEqual({ ok: false, code: "forbidden" });
  },
);
it("abort descarta até fetcher que entrega resposta atrasada", async () => {
  let resolve!: (response: Response) => void;
  const controller = new AbortController();
  const fetcher = vi.fn<typeof fetch>(
    () =>
      new Promise<Response>((r) => {
        resolve = r;
      }),
  );
  const pending = createAnalyticsClient(fetcher).execute(
    result.run.query,
    config.organization_id,
    controller.signal,
  );
  controller.abort();
  resolve(response(result));
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect(fetcher.mock.calls[0]![1]!.signal).toBe(controller.signal);
});
it("evidência exige mesmo run, seleção e limite; fatos exigem episódio e digests", async () => {
  const selection = { kind: "all" as const };
  const page = syntheticEvidence(result, selection);
  const facts = {
    contract_version: "agrelli.journey.episode-facts.v1",
    run_id: result.run.run_id,
    episode_id: testId(20),
    fact_set_id: result.run.inputs.fact_set_id,
    fact_digest: result.run.inputs.digest,
    result_digest: result.run.result_digest,
    catalog_version: ANALYTICS_INVESTIGATOR_CATALOG.version,
    items: [],
    matched_total: 0,
    next_cursor: null,
    cursor_expires_at: null,
  };
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(response(page))
    .mockResolvedValueOnce(
      response({
        ...page,
        selection: { kind: "outcome", state: { maturity: "matured", reach: "reached" } },
      }),
    )
    .mockResolvedValueOnce(response(facts))
    .mockResolvedValueOnce(response({ ...facts, fact_digest: "c".repeat(64) }));
  const client = createAnalyticsClient(fetcher);
  expect(
    (
      await client.evidence(
        { run_id: result.run.run_id, selection, limit: 25, cursor: null },
        result.run,
      )
    ).ok,
  ).toBe(true);
  expect(
    (
      await client.evidence(
        { run_id: result.run.run_id, selection, limit: 25, cursor: null },
        result.run,
      )
    ).ok,
  ).toBe(false);
  expect(
    (
      await client.episodeFacts(
        { run_id: result.run.run_id, episode_id: testId(20), limit: 25, cursor: null },
        result.run,
      )
    ).ok,
  ).toBe(true);
  expect(
    (
      await client.episodeFacts(
        { run_id: result.run.run_id, episode_id: testId(20), limit: 25, cursor: null },
        result.run,
      )
    ).ok,
  ).toBe(false);
});
it("instantes equivalentes com precisão diferente continuam vinculados à query", async () => {
  const value = syntheticResult();
  value.run.query.as_of = "2026-10-03T00:00:00.000000Z";
  value.quality.bounds.known_at = value.run.query.as_of;
  value.run.query.cohort.from = "2026-10-01T00:00:00.000000Z";
  value.run.query.cohort.to = "2026-10-02T00:00:00.000000Z";
  expect(
    (
      await createAnalyticsClient(vi.fn<typeof fetch>().mockResolvedValue(response(value))).execute(
        result.run.query,
        config.organization_id,
      )
    ).ok,
  ).toBe(true);
});

it("preview padrão envia query tipada e recusa outro namespace/recorte/ordens incompletas", async () => {
  const key = analyticsPageKey(result.entry_segments[0]!.entry_page);
  const preview = {
    state: "candidate",
    execution: "deterministic_preview",
    result: structuredClone(result),
    presentation: {
      volume: { metric: "matured_reached", page_order: [key] },
      rate: {
        metric: "matured_rate",
        denominator: "matured_evaluable",
        nulls: "last",
        page_order: [key],
      },
      tie_breaker: "page_key_ascending",
    },
  };
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response(preview));
  const client = createAnalyticsClient(fetcher);
  const input = {
    catalog_version: STANDARD_QUESTIONS_VERSION,
    question_id: "pages_to_form" as const,
    question_version: 1 as const,
    query: result.run.query,
  };
  expect((await client.previewStandardQuestion(input, result.run.organization_id)).ok).toBe(true);
  expect(JSON.parse(String(fetcher.mock.calls[0]![1]!.body))).toEqual({
    operation: "preview_standard_question",
    request: input,
  });
  preview.result.run.organization_id = testId(90);
  fetcher.mockResolvedValue(response(preview));
  expect((await client.previewStandardQuestion(input, result.run.organization_id)).ok).toBe(false);
  preview.result.run.organization_id = result.run.organization_id;
  preview.result.run.query.knowledge_mode = "corrected";
  fetcher.mockResolvedValue(response(preview));
  expect((await client.previewStandardQuestion(input, result.run.organization_id)).ok).toBe(false);
  preview.result.run.query.knowledge_mode = input.query.knowledge_mode;
  preview.presentation.rate.page_order = [];
  fetcher.mockResolvedValue(response(preview));
  expect((await client.previewStandardQuestion(input, result.run.organization_id)).ok).toBe(false);
});
it("catálogo padrão inválido é indisponível, não catálogo vazio", async () => {
  expect(
    await createAnalyticsClient(
      vi.fn<typeof fetch>().mockResolvedValue(response([])),
    ).standardQuestions(),
  ).toEqual({ ok: false, code: "unavailable" });
});
it("read_run reautoriza pelo endpoint e valida ID/tenant sem enviar autoridade", async () => {
  const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => response(result));
  const client = createAnalyticsClient(fetcher);
  expect((await client.readRun(result.run.run_id, result.run.organization_id)).ok).toBe(true);
  expect(JSON.parse(String(fetcher.mock.calls[0]![1]!.body))).toEqual({
    operation: "read_run",
    run_id: result.run.run_id,
  });
  expect(await client.readRun(testId(99), result.run.organization_id)).toEqual({
    ok: false,
    code: "unavailable",
  });
  expect(await client.readRun(result.run.run_id, testId(99))).toEqual({
    ok: false,
    code: "unavailable",
  });
  expect(await client.readRun("invalid", result.run.organization_id)).toEqual({
    ok: false,
    code: "invalid_query",
  });
  const controller = new AbortController();
  controller.abort();
  await expect(
    client.readRun(result.run.run_id, result.run.organization_id, controller.signal),
  ).rejects.toMatchObject({ name: "AbortError" });
});

it("read_configuration por ID fora do catálogo valida org e ID sem inventar versão nem enviar ator", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response(config));
  const client = createAnalyticsClient(fetcher);
  expect(
    await client.readConfigurationById(config.funnel_version_id, config.organization_id),
  ).toEqual({ ok: true, value: config });
  expect(JSON.parse(String(fetcher.mock.calls[0]![1]!.body))).toEqual({
    operation: "read_configuration",
    funnel_version_id: config.funnel_version_id,
  });
  fetcher.mockResolvedValueOnce(response({ ...config, organization_id: testId(88) }));
  expect(
    await client.readConfigurationById(config.funnel_version_id, config.organization_id),
  ).toEqual({ ok: false, code: "unavailable" });
  fetcher.mockResolvedValueOnce(response({ ...config, funnel_version_id: testId(89) }));
  expect(
    await client.readConfigurationById(config.funnel_version_id, config.organization_id),
  ).toEqual({ ok: false, code: "unavailable" });
  const calls = fetcher.mock.calls.length;
  expect(await client.readConfigurationById("invalid", config.organization_id)).toEqual({
    ok: false,
    code: "invalid_query",
  });
  expect(fetcher).toHaveBeenCalledTimes(calls);
});
