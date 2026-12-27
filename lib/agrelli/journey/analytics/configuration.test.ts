import { expect, it } from "vitest";
import { createGoldenFixture } from "./golden-fixture";
import {
  ANALYTICS_INVESTIGATOR_CATALOG,
  ANALYTICS_INVESTIGATOR_CATALOG_VERSION,
} from "./investigator-contract";
import {
  JOURNEY_RETAINED_VERSIONS,
  journeyConfigurationSchema,
  validateJourneyConfiguration,
} from "./configuration";
import { analyticsPageKey } from "./contract";
const run = createGoldenFixture().result.run;
const config = () => ({
  organization_id: run.organization_id,
  connection_id: run.query.connection_id,
  funnel_version_id: run.query.funnel_version_id,
  configuration_version: "fixture.v1",
  analytic_origin: run.inputs.anchor_replay.partition_origin,
  policy: run.query.policy,
  entry_pages: run.query.entry_pages,
  target_pages: run.query.target_pages,
  known_history_gaps: [],
  retention: { version: "fixture.v1", run_ttl_ms: 10000, cursor_ttl_ms: 1000 },
  versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture.v1" },
  labels: [...run.query.entry_pages, ...run.query.target_pages].map((page) => ({
    page: analyticsPageKey(page),
    label: "Synthetic",
  })),
  investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
});
it("requires explicit policy/retention/catalog and preserves authoritative scope", () => {
  expect(
    validateJourneyConfiguration(config(), run.organization_id, run.query).retention.run_ttl_ms,
  ).toBe(10000);
  const bad = { ...config(), retention: undefined };
  expect(journeyConfigurationSchema.safeParse(bad).success).toBe(false);
  expect(() =>
    validateJourneyConfiguration(config(), "10000000-0000-4000-8000-000000000099", run.query),
  ).toThrow("invalid_query");
  expect(() =>
    validateJourneyConfiguration(
      {
        ...config(),
        known_history_gaps: [{ from: run.query.cohort.from, to: null, reason: "retention" }],
      },
      run.organization_id,
      run.query,
    ),
  ).toThrow("unavailable");
});
it("rejects unsupported engine, missing labels and catalog claims", () => {
  expect(
    journeyConfigurationSchema.safeParse({
      ...config(),
      versions: { ...config().versions, engine: "future.v2" },
    }).success,
  ).toBe(false);
  for (const key of Object.keys(JOURNEY_RETAINED_VERSIONS))
    expect(
      journeyConfigurationSchema.safeParse({
        ...config(),
        versions: { ...config().versions, [key]: "fake.v1" },
      }).success,
    ).toBe(false);
  expect(journeyConfigurationSchema.safeParse({ ...config(), labels: [] }).success).toBe(false);
  expect(
    journeyConfigurationSchema.safeParse({
      ...config(),
      investigator_catalog: { version: ANALYTICS_INVESTIGATOR_CATALOG_VERSION },
    }).success,
  ).toBe(false);
});
