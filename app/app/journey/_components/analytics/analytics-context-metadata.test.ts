import { expect, it } from "vitest";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import { conversationLabels, sameReferencedRun } from "./analytics-context-metadata";
import { syntheticResult, testId } from "./test-fixture";
const a = syntheticResult(),
  b = syntheticResult(testId(50));
const metadata = (results = [a, b]) => ({
  runs: results.map((r, i) => ({
    run_id: r.run.run_id,
    funnel_version_id: r.run.query.funnel_version_id,
    configuration_version: "synthetic.v1",
    pages: [...r.run.query.entry_pages, ...r.run.query.target_pages].map((page) => ({
      page,
      label: `Nome ${i}`,
      label_status: "catalog" as const,
    })),
  })),
});
it("mantém labels por run para a mesma página e rejeita catálogo incompleto", () => {
  const labels = conversationLabels(metadata(), [a, b]);
  const key = analyticsPageKey(a.run.query.entry_pages[0]!);
  expect(labels[a.run.run_id]![key]).toBe("Nome 0");
  expect(labels[b.run.run_id]![key]).toBe("Nome 1");
  expect(() => conversationLabels(metadata([a]), [a, b])).toThrow();
});
it("aceita formatação temporal e ordem de chaves equivalentes sem perder microssegundos", () => {
  const equivalent = JSON.parse(JSON.stringify(a).replaceAll(".000Z", ".000000Z"));
  equivalent.run = Object.fromEntries(Object.entries(equivalent.run).reverse());
  expect(sameReferencedRun(a, equivalent)).toBe(true);
  expect(() => conversationLabels(metadata([a]), [a, equivalent])).not.toThrow();
  equivalent.run.query.as_of = equivalent.run.query.as_of.replace(".000000Z", ".000001Z");
  expect(sameReferencedRun(a, equivalent)).toBe(false);
});
it.each(["digest", "tenant", "connection", "count", "version", "query"])(
  "recusa divergência real %s",
  (kind) => {
    const changed = structuredClone(a);
    if (kind === "digest") changed.run.result_digest = "f".repeat(64);
    if (kind === "tenant") changed.run.organization_id = testId(89);
    if (kind === "connection") changed.run.query.connection_id = testId(89);
    if (kind === "count") changed.totals.episodes_total++;
    if (kind === "version") changed.run.versions.catalog += "other";
    if (kind === "query") changed.run.query.cohort.timezone = "UTC";
    expect(sameReferencedRun(a, changed)).toBe(false);
    expect(() => conversationLabels(metadata([a]), [a, changed])).toThrow();
  },
);
