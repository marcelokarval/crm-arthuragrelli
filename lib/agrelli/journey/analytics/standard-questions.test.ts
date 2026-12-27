import { expect, it, vi } from "vitest";
import { createGoldenFixture, GOLDEN_PAGES } from "./golden-fixture";
import { analyticsPageKey } from "./contract";
import { summarizeEpisodes } from "./policy";
import { JOURNEY_RETAINED_VERSIONS } from "./configuration-contract";
import { STANDARD_QUESTIONS_VERSION } from "./standard-questions-contract";
import { previewStandardQuestion, standardQuestionsCatalog } from "./standard-questions";
import type { AnalyticsOperation } from "./transport";
import type { JourneyStorageDependencies } from "./run-store";
function setup() {
  const result = createGoldenFixture().result;
  Object.assign(result.run.versions, JOURNEY_RETAINED_VERSIONS);
  const input = {
    catalog_version: STANDARD_QUESTIONS_VERSION,
    question_id: "pages_to_form",
    question_version: 1,
    query: result.run.query,
  };
  const deps = {
    authorize: vi.fn(async () => ({ organization_id: result.run.organization_id })),
    connect: vi.fn(),
    dispatch: vi.fn(async (_input: AnalyticsOperation, bound: JourneyStorageDependencies) =>
      (await bound.authorize())
        ? { ok: true as const, value: result }
        : { ok: false as const, code: "forbidden" as const },
    ),
  };
  return { result, input, deps };
}
it("preserva query/run e DTO sem LLM, com volume e taxa separados", async () => {
  const { input, deps, result } = setup();
  const first = await previewStandardQuestion(input, deps);
  const second = await previewStandardQuestion(input, deps);
  expect(first).toEqual(second);
  expect(first.ok).toBe(true);
  if (!first.ok) return;
  expect(first.result).toBe(result);
  expect(first.state).toBe("candidate");
  expect(first.presentation.volume.metric).toBe("matured_reached");
  expect(first.presentation.rate.denominator).toBe("matured_evaluable");
  expect(deps.dispatch.mock.calls[0]?.[0]).toEqual({ operation: "execute", query: input.query });
  expect(deps.connect).not.toHaveBeenCalled();
});
it("mantém as cinco intenções futuras indisponíveis sem dispatch", async () => {
  const { input, deps } = setup();
  for (const entry of standardQuestionsCatalog().filter((q) => q.id !== "pages_to_form")) {
    expect(await previewStandardQuestion({ ...input, question_id: entry.id }, deps)).toEqual({
      ok: false,
      code: entry.unavailable_reason,
    });
  }
  expect(deps.dispatch).not.toHaveBeenCalled();
});
it("rejeita autopromoção, autoridade, código e versões forjadas", async () => {
  const { input, deps } = setup();
  for (const value of [
    { ...input, state: "deterministic" },
    { ...input, organization_id: "other" },
    { ...input, sql: "select 1" },
    { ...input, question_version: 2 },
    { ...input, catalog_version: "future" },
    { ...input, query: { ...input.query, contract_version: "future" } },
  ])
    expect(await previewStandardQuestion(value, deps)).toEqual({
      ok: false,
      code: "invalid_query",
    });
  expect(deps.dispatch).not.toHaveBeenCalled();
});
it("bloqueia tenant divergente no retorno e troca de tenant entre autorizações", async () => {
  const { input, deps } = setup();
  deps.authorize.mockResolvedValueOnce({ organization_id: "10000000-0000-4000-8000-000000000099" });
  expect(await previewStandardQuestion(input, deps)).toEqual({ ok: false, code: "forbidden" });
  const another = setup();
  another.deps.authorize.mockResolvedValue({
    organization_id: "10000000-0000-4000-8000-000000000099",
  });
  expect(await previewStandardQuestion(another.input, another.deps)).toEqual({
    ok: false,
    code: "forbidden",
  });
});
it("invalida engine e catálogo incompatíveis e impede trocar a query", async () => {
  for (const field of ["engine", "catalog", "page_resolver"] as const) {
    const { input, deps, result } = setup();
    result.run.versions[field] = "future";
    expect(await previewStandardQuestion(input, deps)).toEqual({
      ok: false,
      code: "incompatible_versions",
    });
  }
  const { input, deps } = setup();
  expect(
    await previewStandardQuestion(
      { ...input, query: { ...input.query, knowledge_mode: "corrected" } },
      deps,
    ),
  ).toEqual({ ok: false, code: "query_mismatch" });
});
it("não deixa mutação do catálogo retornado promover uma pergunta", () => {
  const catalog = standardQuestionsCatalog();
  Object.assign(catalog[0]!, { state: "deterministic" });
  expect(standardQuestionsCatalog()[0]?.state).toBe("candidate");
});

/** Fixtures de agregação válidas; não alteram o motor nem o resultado da fonte. */
function orderingSetup(a: [number, number], b: [number, number]) {
  const context = setup();
  const states = ([reached, evaluable]: [number, number]): Array<{
    maturity: "matured";
    reach: "reached" | "not_observed";
  }> => [
    ...Array.from({ length: reached }, () => ({
      maturity: "matured" as const,
      reach: "reached" as const,
    })),
    ...Array.from({ length: evaluable - reached }, () => ({
      maturity: "matured" as const,
      reach: "not_observed" as const,
    })),
  ];
  const aStates = states(a);
  const bStates = states(b);
  context.result.entry_segments = [
    { entry_page: GOLDEN_PAGES.B, counts: summarizeEpisodes(bStates) },
    { entry_page: GOLDEN_PAGES.A, counts: summarizeEpisodes(aStates) },
  ];
  context.result.totals = summarizeEpisodes([...aStates, ...bStates]);
  for (const relation of context.result.relations) {
    relation.matured_reached =
      analyticsPageKey(relation.source_page) === analyticsPageKey(GOLDEN_PAGES.A) ? a[0] : b[0];
    relation.open_reached = 0;
  }
  context.result.elapsed = {
    grain: "matured_reached_episode",
    clock_compatible_n: 0,
    p50_ms: null,
    p90_ms: null,
  };
  return context;
}
const pageA =
  "20000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000011/20000000-0000-4000-8000-000000000021";
const pageB =
  "20000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000012/20000000-0000-4000-8000-000000000022";
it("ordena volume e taxa de forma distinta: 8/100 versus 2/4", async () => {
  const { input, deps, result } = orderingSetup([8, 100], [2, 4]);
  const preview = await previewStandardQuestion(input, deps);
  expect(preview.ok).toBe(true);
  if (!preview.ok) return;
  expect(preview.presentation.volume.page_order).toEqual([pageA, pageB]);
  expect(preview.presentation.rate.page_order).toEqual([pageB, pageA]);
  expect(preview.result).toBe(result);
  expect(
    preview.result.entry_segments.map((segment) => analyticsPageKey(segment.entry_page)),
  ).toEqual([pageB, pageA]);
});
it("taxa nula vem depois de zero, mesmo com chave menor", async () => {
  const { input, deps } = orderingSetup([0, 0], [0, 4]);
  const preview = await previewStandardQuestion(input, deps);
  expect(preview.ok).toBe(true);
  if (!preview.ok) return;
  expect(preview.presentation.rate.page_order).toEqual([pageB, pageA]);
  expect(preview.presentation.volume.page_order).toEqual([pageA, pageB]);
});
it("desempata volume e taxa pela chave crescente, independente da ordem recebida", async () => {
  const { input, deps } = orderingSetup([2, 4], [2, 4]);
  const preview = await previewStandardQuestion(input, deps);
  expect(preview.ok).toBe(true);
  if (!preview.ok) return;
  expect(preview.presentation.volume.page_order).toEqual([pageA, pageB]);
  expect(preview.presentation.rate.page_order).toEqual([pageA, pageB]);
});
it("aceita timestamps UTC equivalentes ao formato canônico T06 sem aceitar instante diferente", async () => {
  const { input, deps, result } = setup();
  const { formatUtcMicroseconds, parseUtcMicroseconds } = await import("./time");
  result.run.query = {
    ...input.query,
    as_of: formatUtcMicroseconds(parseUtcMicroseconds(input.query.as_of)),
    cohort: {
      ...input.query.cohort,
      from: formatUtcMicroseconds(parseUtcMicroseconds(input.query.cohort.from)),
      to: formatUtcMicroseconds(parseUtcMicroseconds(input.query.cohort.to)),
    },
  };
  expect((await previewStandardQuestion(input, deps)).ok).toBe(true);
  expect(
    await previewStandardQuestion(
      { ...input, query: { ...input.query, as_of: "2026-01-04T00:00:00.000001Z" } },
      deps,
    ),
  ).toEqual({ ok: false, code: "query_mismatch" });
});
it("direct preview preserves signal and pre-aborted calls never authorize or dispatch", async () => {
  const f = setup(),
    controller = new AbortController();
  const deps = { ...f.deps, signal: controller.signal };
  expect((await previewStandardQuestion(f.input, deps)).ok).toBe(true);
  expect(f.deps.dispatch.mock.calls[0]?.[1].signal).toBe(controller.signal);
  f.deps.authorize.mockClear();
  f.deps.dispatch.mockClear();
  controller.abort();
  expect(await previewStandardQuestion(f.input, deps)).toEqual({ ok: false, code: "unavailable" });
  expect(f.deps.authorize).not.toHaveBeenCalled();
  expect(f.deps.dispatch).not.toHaveBeenCalled();
  expect(f.deps.connect).not.toHaveBeenCalled();
});
it("abort stops waiting for initial authorization and observes its late rejection", async () => {
  const f = setup(),
    controller = new AbortController();
  let reject!: (error: Error) => void;
  f.deps.authorize.mockImplementation(
    () =>
      new Promise((_, r) => {
        reject = r;
      }),
  );
  const pending = previewStandardQuestion(f.input, { ...f.deps, signal: controller.signal });
  await Promise.resolve();
  controller.abort();
  expect(await pending).toEqual({ ok: false, code: "unavailable" });
  reject(new Error("late private auth failure"));
  await Promise.resolve();
  await Promise.resolve();
  expect(f.deps.dispatch).not.toHaveBeenCalled();
  expect(f.deps.connect).not.toHaveBeenCalled();
});
