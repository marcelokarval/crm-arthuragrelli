import { expect, it } from "vitest";
import { analyticsPageKey, analyticsRelationId, analyticsResultSchema } from "./contract";
import { sameAnalyticsSelection, toAnalyticsCanvas } from "./presentation";
import { syntheticResult } from "@/app/app/journey/_components/analytics/test-fixture";
import { createGoldenFixture } from "./golden-fixture";

it("projeta a composição dourada: 1000 episódios, 160 alcances e 480+360 sem alcance", () => {
  const { result } = createGoldenFixture();
  const mapped = toAnalyticsCanvas(result, {});
  expect(mapped.nodes.map((node) => node.data.role)).toEqual([
    "entry",
    "entry",
    "target",
    "without_reach",
  ]);
  expect(mapped.nodes[3]!.data.counts.matured_without_observed_reach).toBe(840);
  expect(
    mapped.edges
      .filter((edge) => edge.data?.kind === "without_reach")
      .map((edge) => (edge.data?.kind === "without_reach" ? edge.data.maturedWithoutReach : null)),
  ).toEqual([480, 360]);
  expect(
    mapped.edges
      .filter((edge) => edge.data?.kind === "reach")
      .map((edge) => (edge.data?.kind === "reach" ? edge.data.maturedReached : null)),
  ).toEqual([120, 40]);
  expect(mapped.nodes[2]!.data.counts.matured_rate).toBe(0.16);
  expect(result.quality.excluded_distinct).toBe(80);
});

it("preserva grãos e taxa recebida, rótulos de catálogo e versões de página", () => {
  const result = syntheticResult();
  const source = result.entry_segments[0]!.entry_page;
  const mapped = toAnalyticsCanvas(result, { [analyticsPageKey(source)]: "Página sintética" });
  expect(mapped.nodes[0]!.data.label).toBe("Página sintética");
  expect(mapped.nodes[0]!.data.counts.matured_rate).toBe(2 / 7);
  expect(mapped.edges[0]!.data).toMatchObject({ maturedReached: 2, openReached: 1 });
  expect(mapped.nodes[1]!.data.label).toBe(analyticsPageKey(result.run.query.target_pages[0]));
});
it("mantém relação com zero alcance e distingue entrada do alvo mesmo na mesma página", () => {
  const result = syntheticResult();
  result.relations[0]!.matured_reached = 0;
  result.run.query.target_pages[0] = result.entry_segments[0]!.entry_page;
  result.relations[0]!.target_page = result.run.query.target_pages[0];
  result.relations[0]!.relation_id = analyticsRelationId(
    result.relations[0]!.source_page,
    result.relations[0]!.target_page,
  );
  result.totals.matured_reached = 0;
  result.totals.matured_without_observed_reach = 7;
  result.totals.matured_rate = 0;
  result.entry_segments[0]!.counts = { ...result.totals };
  result.elapsed = {
    grain: "matured_reached_episode",
    clock_compatible_n: 0,
    p50_ms: null,
    p90_ms: null,
  };
  const mapped = toAnalyticsCanvas(analyticsResultSchema.parse(result), {});
  expect(mapped.edges).toHaveLength(2);
  expect(mapped.edges[0]!.label).toBe("0");
  expect(mapped.nodes[0]!.id).not.toBe(mapped.nodes[1]!.id);
  expect(mapped.nodes[2]!.data.role).toBe("without_reach");
  expect(mapped.edges[1]!.data?.selection).toBeNull();
  expect(mapped.edges[1]!.selectable).toBe(false);
});
it("seleção compara site e versão e conserva os dois eixos de outcome", () => {
  const page = syntheticResult().entry_segments[0]!.entry_page;
  expect(
    sameAnalyticsSelection(
      { kind: "entry_page", page },
      { kind: "entry_page", page: { ...page, page_version_id: "other" } },
    ),
  ).toBe(false);
  expect(
    sameAnalyticsSelection(
      { kind: "outcome", state: { maturity: "open", reach: "reached" } },
      { kind: "outcome", state: { maturity: "matured", reach: "reached" } },
    ),
  ).toBe(false);
});
