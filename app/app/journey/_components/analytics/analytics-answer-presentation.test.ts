import { expect, it } from "vitest";
import type {
  AnalyticsAnswer,
  AnalyticsAnswerBlock,
} from "@/lib/agent-engine/agent/analytics-contract";
import {
  ANALYTICS_METRIC_PATHS,
  resolveAnalyticsMetric,
} from "@/lib/agent-engine/agent/analytics-contract";
import { analyticsPageKey, analyticsRelationId } from "@/lib/agrelli/journey/analytics/contract";
import { presentAnalyticsAnswer } from "./analytics-answer-presentation";
import { syntheticResult, testId } from "./test-fixture";

const t = (s: string) => s;
const result = syntheticResult();
it("rótulos por run isolam páginas iguais, ausência de B fecha e mapa ausente mantém compatibilidade", () => {
  const other = syntheticResult(testId(50));
  const page = result.entry_segments[0]!.entry_page;
  const pageKey = analyticsPageKey(page);
  const targetKey = analyticsPageKey(result.run.query.target_pages[0]);
  const value = answer(
    [result, other].map((r) => ({
      kind: "metric",
      run_id: r.run.run_id,
      path: "entry_segment.counts",
      entry_page: page,
      metric: "matured_rate",
      value: r.totals.matured_rate,
    })),
    [result, other],
  );
  const flat = { [pageKey]: "Nome do contexto A", [targetKey]: "Alvo do contexto A" };
  const perRun = {
    [result.run.run_id]: { [pageKey]: "Página de A", [targetKey]: "Alvo de A" },
    [other.run.run_id]: { [pageKey]: "Página de B", [targetKey]: "Alvo de B" },
  };
  const view = presentAnalyticsAnswer(value, flat, "pt-BR", t, perRun);
  if (!view.available) throw new Error("expected_available");
  expect(
    view.blocks.map(
      (b) => b.kind === "metric" && b.details.find((d) => d.label === "Página de entrada")?.value,
    ),
  ).toEqual(["Página de A", "Página de B"]);
  expect(
    view.blocks.map(
      (b) => b.kind === "metric" && b.details.find((d) => d.label === "Página alvo")?.value,
    ),
  ).toEqual(["Alvo de A", "Alvo de B"]);
  expect(
    presentAnalyticsAnswer(value, flat, "pt-BR", t, {
      [result.run.run_id]: perRun[result.run.run_id]!,
    }),
  ).toEqual({ available: false });
  expect(presentAnalyticsAnswer(value, flat, "pt-BR", t, {})).toEqual({ available: false });
  const legacy = presentAnalyticsAnswer(value, flat, "pt-BR", t);
  if (!legacy.available) throw new Error("expected_legacy_available");
  expect(
    legacy.blocks.map(
      (b) => b.kind === "metric" && b.details.find((d) => d.label === "Página de entrada")?.value,
    ),
  ).toEqual(["Nome do contexto A", "Nome do contexto A"]);
});
it("denominador de entrada é do segmento, mesmo quando difere do total", () => {
  const split = syntheticResult();
  const first = {
    ...split.totals,
    episodes_total: 4,
    matured_total: 3,
    matured_reached: 1,
    matured_without_observed_reach: 1,
    matured_indeterminate: 1,
    open_total: 1,
    open_reached: 1,
    open_without_observed_reach: 0,
    matured_evaluable: 2,
    matured_rate: 0.5,
  };
  const second = {
    ...split.totals,
    episodes_total: 6,
    matured_total: 5,
    matured_reached: 1,
    matured_without_observed_reach: 4,
    matured_indeterminate: 0,
    open_total: 1,
    open_reached: 0,
    open_without_observed_reach: 1,
    matured_evaluable: 5,
    matured_rate: 0.2,
  };
  const page = split.entry_segments[0]!.entry_page;
  const otherPage = { ...page, page_id: testId(80), page_version_id: testId(81) };
  split.run.query.entry_pages.push(otherPage);
  split.entry_segments = [
    { entry_page: page, counts: first },
    { entry_page: otherPage, counts: second },
  ];
  const target = split.run.query.target_pages[0];
  split.relations = [
    { ...split.relations[0]!, matured_reached: 1 },
    {
      ...split.relations[0]!,
      source_page: otherPage,
      relation_id: analyticsRelationId(otherPage, target),
      matured_reached: 1,
      open_reached: 0,
    },
  ];
  const view = presentAnalyticsAnswer(
    answer(
      [
        {
          kind: "metric",
          run_id: split.run.run_id,
          path: "entry_segment.counts",
          entry_page: page,
          metric: "matured_rate",
          value: 0.5,
        },
      ],
      [split],
    ),
    {},
    "pt-BR",
    t,
  );
  if (!view.available || view.blocks[0]!.kind !== "metric") throw new Error("expected_metric");
  expect(view.blocks[0]!.value).toBe("50%");
  expect(view.blocks[0]!.details).toContainEqual({
    label: "Alcançaram o alvo / episódios maturados avaliáveis",
    value: "1 / 2",
  });
});
function answer(blocks: AnalyticsAnswerBlock[], cited = [result]): AnalyticsAnswer {
  return {
    run_id: result.run.run_id,
    context_run_id: result.run.run_id,
    turn_id: testId(30),
    status: "answered",
    blocks,
    text: "totals.matured_rate technical fallback",
    cited_results: cited,
    evidence_refs: [],
  };
}
function metric(path: (typeof ANALYTICS_METRIC_PATHS)[number]): AnalyticsAnswerBlock {
  const ref = { kind: "metric" as const, run_id: result.run.run_id, path };
  return { ...ref, value: resolveAnalyticsMetric(ref, result) };
}
it.each(["pt-BR", "es"])("formata percentual e mantém denominador real em %s", (locale) => {
  const view = presentAnalyticsAnswer(answer([metric("totals.matured_rate")]), {}, locale, t);
  expect(view.available).toBe(true);
  if (!view.available || view.blocks[0]!.kind !== "metric") throw new Error("expected_metric");
  expect(view.blocks[0]!.value).toBe(
    new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(2 / 7),
  );
  expect(view.blocks[0]!.details).toContainEqual({
    label: "Alcançaram o alvo / episódios maturados avaliáveis",
    value: "2 / 7",
  });
});
it("todos os caminhos fechados têm rótulo humano e preservam valores DTO", () => {
  for (const path of ANALYTICS_METRIC_PATHS) {
    const view = presentAnalyticsAnswer(answer([metric(path)]), {}, "pt-BR", t);
    expect(view.available).toBe(true);
    if (view.available) expect(view.blocks[0]!.label).not.toContain(path);
  }
});
it("tempo tem unidade ms e população de relógio compatível da execução citada", () => {
  const view = presentAnalyticsAnswer(answer([metric("elapsed.p50_ms")]), {}, "pt-BR", t);
  if (!view.available || view.blocks[0]!.kind !== "metric") throw new Error("expected_metric");
  expect(view.blocks[0]!.value).toBe("10.000");
  expect(view.blocks[0]!.details).toContainEqual({ label: "Unidade", value: "Milissegundos (ms)" });
  expect(view.blocks[0]!.details).toContainEqual({
    label: "Episódios maturados alcançados com relógio compatível",
    value: "2",
  });
});
it("métrica de página usa o segmento e run citados, nunca o contexto original", () => {
  const other = syntheticResult(testId(50));
  const counts = {
    ...other.totals,
    matured_reached: 4,
    matured_without_observed_reach: 3,
    matured_rate: 4 / 7,
  };
  other.totals = counts;
  other.entry_segments[0]!.counts = counts;
  other.relations[0]!.matured_reached = 4;
  const page = other.entry_segments[0]!.entry_page;
  const view = presentAnalyticsAnswer(
    answer(
      [
        {
          kind: "metric",
          run_id: other.run.run_id,
          path: "entry_segment.counts",
          entry_page: page,
          metric: "matured_rate",
          value: 4 / 7,
        },
      ],
      [result, other],
    ),
    { [analyticsPageKey(page)]: "Página A" },
    "pt-BR",
    t,
  );
  if (!view.available || view.blocks[0]!.kind !== "metric") throw new Error("expected_metric");
  expect(view.blocks[0]!.value).toBe("57,1%");
  expect(view.blocks[0]!.details).toContainEqual({
    label: "Alcançaram o alvo / episódios maturados avaliáveis",
    value: "4 / 7",
  });
  expect(view.blocks[0]!.details).toContainEqual({
    label: "Execução citada",
    value: other.run.run_id,
  });
  expect(view.blocks[0]!.details).toContainEqual({ label: "Página de entrada", value: "Página A" });
});
it("null fica indisponível, contagem zero continua zero", () => {
  const empty = syntheticResult();
  const counts = Object.fromEntries(
    Object.keys(empty.totals).map((key) => [key, key === "matured_rate" ? null : 0]),
  ) as typeof empty.totals;
  empty.totals = counts;
  empty.entry_segments[0]!.counts = counts;
  empty.relations[0]!.matured_reached = 0;
  empty.relations[0]!.open_reached = 0;
  empty.elapsed = {
    grain: "matured_reached_episode",
    clock_compatible_n: 0,
    p50_ms: null,
    p90_ms: null,
  };
  const view = presentAnalyticsAnswer(
    answer(
      [
        { kind: "metric", run_id: empty.run.run_id, path: "totals.matured_rate", value: null },
        { kind: "metric", run_id: empty.run.run_id, path: "totals.episodes_total", value: 0 },
        { kind: "metric", run_id: empty.run.run_id, path: "elapsed.p90_ms", value: null },
      ],
      [empty],
    ),
    {},
    "pt-BR",
    t,
  );
  expect(view.available && view.blocks.map((b) => (b.kind === "metric" ? b.value : ""))).toEqual([
    "Indisponível",
    "0",
    "Indisponível",
  ]);
});
it("qualidade mantém grão, população, corte e boolean verdadeiro", () => {
  const view = presentAnalyticsAnswer(
    answer([metric("quality.excluded_distinct")]),
    {},
    "es",
    (s) => (s === "Sim" ? "Sí" : s),
  );
  if (!view.available || view.blocks[0]!.kind !== "metric") throw new Error("expected_metric");
  expect(view.blocks[0]!.details).toContainEqual({
    label: "Inclui chegadas sem data",
    value: "Sí",
  });
  expect(view.blocks[0]!.details).toContainEqual({
    label: "Chegadas examinadas · prefixo analítico e sem data",
    value: "15",
  });
});
it.each([
  "missing",
  "different_run",
  "different_value",
  "different_page",
  "duplicate",
  "different_tenant",
  "different_context",
])("falha fechada para %s, inclusive narrativa", (scenario) => {
  const value = answer([
    metric("totals.matured_rate"),
    { kind: "interpretation", text: "Pode haver diferença de contexto." },
  ]);
  if (scenario === "missing") value.cited_results = [];
  if (scenario === "different_run")
    value.blocks[0] = {
      ...metric("totals.matured_rate"),
      run_id: testId(99),
    } as AnalyticsAnswerBlock;
  if (scenario === "different_value")
    value.blocks[0] = { ...metric("totals.matured_rate"), value: 0.99 } as AnalyticsAnswerBlock;
  if (scenario === "different_page")
    value.blocks[0] = {
      kind: "metric",
      run_id: result.run.run_id,
      path: "entry_segment.counts",
      entry_page: result.run.query.target_pages[0],
      metric: "matured_rate",
      value: 2 / 7,
    };
  if (scenario === "duplicate") value.cited_results = [result, result];
  if (scenario === "different_context") value.context_run_id = testId(99);
  if (scenario === "different_tenant") {
    const other = syntheticResult(testId(99));
    other.run.organization_id = testId(98);
    value.cited_results.push(other);
  }
  expect(presentAnalyticsAnswer(value, {}, "pt-BR", t)).toEqual({ available: false });
});
it.each(["missing_ref", "invalid_page", "invalid_relation", "missing_run"])(
  "evidência falha fechada para %s",
  (scenario) => {
    const reference = { run_id: result.run.run_id, selection: { kind: "all" as const } };
    const value = answer([{ ...reference, kind: "evidence" }]);
    if (scenario !== "missing_ref") value.evidence_refs = [reference];
    if (scenario === "invalid_page")
      value.blocks[0] = {
        kind: "evidence",
        run_id: reference.run_id,
        selection: { kind: "entry_page", page: result.run.query.target_pages[0] },
      };
    if (scenario === "invalid_relation")
      value.blocks[0] = {
        kind: "evidence",
        run_id: reference.run_id,
        selection: { kind: "relation", relation_id: "invalid" },
      };
    if (scenario === "missing_run") value.evidence_refs = [{ ...reference, run_id: testId(99) }];
    expect(presentAnalyticsAnswer(value, {}, "pt-BR", t)).toEqual({ available: false });
  },
);
