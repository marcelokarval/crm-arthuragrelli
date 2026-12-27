import { expect, it } from "vitest";
import { JOURNEY_ANALYTICS_AGGREGATE_PROJECTION, JOURNEY_FILTERED_AGGREGATION_CTES } from "./aggregation-query";
it("the internal projection contains aggregates rather than paginated factual arrays", () => {
  expect(JOURNEY_ANALYTICS_AGGREGATE_PROJECTION).not.toMatch(/jsonb_agg\(.*(?:lineage|witnesses)/);
  expect(JOURNEY_ANALYTICS_AGGREGATE_PROJECTION).not.toContain("limit");
  expect(JOURNEY_FILTERED_AGGREGATION_CTES.indexOf("filtered_target_candidates as")).toBeLessThan(JOURNEY_FILTERED_AGGREGATION_CTES.indexOf("first_target as"));
  expect(JOURNEY_FILTERED_AGGREGATION_CTES).not.toContain("source_facts_v1(");
});
