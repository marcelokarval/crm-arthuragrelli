import { describe, expect, it } from "vitest";
import { compileAnalyticsFilters } from "./filters";
import { createGoldenFixture } from "./golden-fixture";

const query = () => createGoldenFixture().result.run.query;
describe("typed filter compilation", () => {
  it("preserves false, zero, availability and historical reference version", () => {
    const filters = [{ scope: "entry", correlation: "same_arrival_snapshot", predicates: [
      { field: "signal.vpn", operator: "eq", value: false },
      { field: "identity.confidence.score", operator: "gte", value: 0 },
      { field: "device.device", operator: "state", value: "null" },
      { field: "campaign.reference", operator: "eq", value: "a".repeat(64), key_version: "historical.v1", provenance: "client_declared" },
    ] }];
    expect(compileAnalyticsFilters({ ...query(), filters })).toEqual(filters);
  });
  it.each([
    { field: "device.os", operator: "eq", value: "linux" },
    { field: "signal.vpn", operator: "eq", value: "false" },
    { field: "identity.confidence.score", operator: "gte", value: 1.1 },
    { field: "signal.bot", operator: "eq", value: null },
    { field: "campaign.reference", operator: "eq", value: "a".repeat(64) },
    { field: "device.device", operator: "sql", value: "select 1" },
  ])("rejects incompatible predicate %j", predicate => {
    expect(() => compileAnalyticsFilters({ ...query(), filters: [{ scope: "entry", correlation: "same_arrival_snapshot", predicates: [predicate] }] })).toThrow();
  });
  it("rejects caller authority, bad scope/correlation and unbounded complexity", () => {
    expect(() => compileAnalyticsFilters({ ...query(), organization_id: "attacker" })).toThrow();
    for (const extra of [{ scope: "current" }, { correlation: "any_snapshot" }, { sql: "1=1" }]) {
      expect(() => compileAnalyticsFilters({ ...query(), filters: [{ scope: "entry", correlation: "same_arrival_snapshot", predicates: [{ field: "signal.vpn", operator: "eq", value: false }], ...extra }] })).toThrow();
    }
    expect(() => compileAnalyticsFilters({ ...query(), filters: Array.from({ length: 13 }, () => ({ scope: "entry", correlation: "same_arrival_snapshot", predicates: [{ field: "signal.vpn", operator: "eq", value: false }] })) })).toThrow();
  });
});
