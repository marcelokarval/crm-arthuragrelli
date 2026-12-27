import { createJourneyTransactionRetention } from "./transaction-retention";
import { beforeEach, expect, it, vi } from "vitest";
import { createGoldenFixture } from "./golden-fixture";
import { dispatchAnalytics, analyticsHttpStatus } from "./transport";
import { createJourneyRun, readJourneyRun, journeyStorageTransaction } from "./run-store";
import { readJourneyEvidence, readJourneyEpisodeFacts } from "./evidence-store";
import { listJourneyConfigurations } from "./configuration-catalog";
vi.mock("./configuration-catalog", () => ({ listJourneyConfigurations: vi.fn() }));
import { loadJourneyConfiguration } from "./configuration";
vi.mock("./run-store", async (original) => ({
  ...(await original<object>()),
  createJourneyRun: vi.fn(),
  readJourneyRun: vi.fn(),
  journeyStorageTransaction: vi.fn(),
}));
vi.mock("./evidence-store", () => ({
  readJourneyEvidence: vi.fn(),
  readJourneyEpisodeFacts: vi.fn(),
}));
vi.mock("./configuration", async (original) => ({
  ...(await original<object>()),
  loadJourneyConfiguration: vi.fn(),
}));
const fixture = createGoldenFixture();
const deps = { authorize: vi.fn(async () => null), connect: vi.fn() };
beforeEach(() => vi.clearAllMocks());
it("rejects caller authority, code, unknown operations and limits before execution", async () => {
  for (const input of [
    {
      operation: "execute",
      query: { ...fixture.result.run.query, organization_id: fixture.result.run.organization_id },
    },
    { operation: "read_run", run_id: fixture.result.run.run_id, role: "admin" },
    { operation: "publish_configuration", sql: "select" },
    {
      operation: "evidence",
      request: {
        run_id: fixture.result.run.run_id,
        selection: { kind: "all" },
        limit: 101,
        cursor: null,
      },
    },
  ])
    expect(await dispatchAnalytics(input, deps)).toEqual({ ok: false, code: "invalid_query" });
  expect(createJourneyRun).not.toHaveBeenCalled();
  expect(readJourneyRun).not.toHaveBeenCalled();
  expect(readJourneyEvidence).not.toHaveBeenCalled();
});
it("keeps the complete result DTO for execute/read and validates output", async () => {
  vi.mocked(createJourneyRun).mockResolvedValueOnce(fixture.result);
  vi.mocked(readJourneyRun).mockResolvedValueOnce(fixture.result);
  for (const input of [
    { operation: "execute", query: fixture.result.run.query },
    { operation: "read_run", run_id: fixture.result.run.run_id },
  ]) {
    expect(await dispatchAnalytics(input, deps)).toEqual({ ok: true, value: fixture.result });
  }
  vi.mocked(readJourneyRun).mockResolvedValueOnce({ raw: "private" } as never);
  expect(
    await dispatchAnalytics({ operation: "read_run", run_id: fixture.result.run.run_id }, deps),
  ).toEqual({ ok: false, code: "unavailable" });
});
it("passes pagination operations to their own services", async () => {
  const request = {
    run_id: fixture.result.run.run_id,
    selection: { kind: "all" },
    limit: 20,
    cursor: null,
  };
  const page = {
    contract_version: "agrelli.journey.analytics.v1",
    run_id: request.run_id,
    selection: request.selection,
    items: [],
    matched_total: 0,
    next_cursor: null,
    cursor_expires_at: null,
  };
  vi.mocked(readJourneyEvidence).mockResolvedValueOnce(page as never);
  expect(await dispatchAnalytics({ operation: "evidence", request }, deps)).toEqual({
    ok: true,
    value: page,
  });
  const factsRequest = {
    run_id: request.run_id,
    episode_id: request.run_id,
    limit: 20,
    cursor: null,
  };
  vi.mocked(readJourneyEpisodeFacts).mockRejectedValueOnce(new Error("not_found"));
  expect(
    await dispatchAnalytics({ operation: "episode_facts", request: factsRequest }, deps),
  ).toEqual({ ok: false, code: "not_found" });
  expect(readJourneyEpisodeFacts).toHaveBeenCalledWith(factsRequest, deps);
});
it("configuration read uses an authorized transaction; no provisioning", async () => {
  vi.mocked(journeyStorageTransaction).mockRejectedValueOnce(new Error("forbidden"));
  expect(
    await dispatchAnalytics(
      {
        operation: "read_configuration",
        funnel_version_id: fixture.result.run.query.funnel_version_id,
      },
      deps,
    ),
  ).toEqual({ ok: false, code: "forbidden" });
  expect(loadJourneyConfiguration).not.toHaveBeenCalled();
});
it("returns only allowlisted error codes, preserving expired versus empty", async () => {
  for (const code of [
    "forbidden",
    "not_found",
    "run_expired",
    "cursor_expired",
    "invalid_cursor",
    "limit_exceeded",
    "private details",
  ]) {
    vi.mocked(readJourneyRun).mockRejectedValueOnce(new Error(code));
    expect(
      await dispatchAnalytics({ operation: "read_run", run_id: fixture.result.run.run_id }, deps),
    ).toEqual({ ok: false, code: code === "private details" ? "unavailable" : code });
  }
  expect(analyticsHttpStatus("run_expired")).toBe(410);
  expect(analyticsHttpStatus("unavailable")).toBe(503);
});

it("normalizes uppercase UUIDs at read/configuration boundaries", async () => {
  const id = "abcdef01-abcd-4abc-8abc-abcdef012345";
  vi.mocked(readJourneyRun).mockRejectedValueOnce(new Error("not_found"));
  await dispatchAnalytics({ operation: "read_run", run_id: id.toUpperCase() }, deps);
  expect(readJourneyRun).toHaveBeenCalledWith(id, deps);
  vi.mocked(journeyStorageTransaction).mockImplementationOnce(
    async (_deps, action) =>
      action(
        { query: vi.fn() },
        fixture.result.run.organization_id,
        createJourneyTransactionRetention(fixture.result.run.organization_id).registry,
      ) as never,
  );
  vi.mocked(loadJourneyConfiguration).mockRejectedValueOnce(new Error("not_found"));
  await dispatchAnalytics(
    { operation: "read_configuration", funnel_version_id: id.toUpperCase() },
    deps,
  );
  expect(loadJourneyConfiguration).toHaveBeenCalledWith(
    expect.anything(),
    fixture.result.run.organization_id,
    id,
  );
});

it("validates successful episode facts and configuration DTOs", async () => {
  const run = fixture.result.run;
  const factsRequest = { run_id: run.run_id, episode_id: run.run_id, limit: 10, cursor: null };
  const facts = {
    contract_version: "agrelli.journey.episode-facts.v1",
    run_id: run.run_id,
    episode_id: run.run_id,
    fact_set_id: run.inputs.fact_set_id,
    fact_digest: run.inputs.digest,
    result_digest: run.result_digest,
    catalog_version: "agrelli.journey.investigator-fields.v1",
    items: [],
    matched_total: 0,
    next_cursor: null,
    cursor_expires_at: null,
  };
  vi.mocked(readJourneyEpisodeFacts).mockResolvedValueOnce(facts as never);
  expect(
    await dispatchAnalytics({ operation: "episode_facts", request: factsRequest }, deps),
  ).toEqual({ ok: true, value: facts });
  const { ANALYTICS_INVESTIGATOR_CATALOG } = await import("./investigator-contract");
  const { JOURNEY_RETAINED_VERSIONS } = await import("./configuration");
  const { analyticsPageKey } = await import("./contract");
  const config = {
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
  };
  vi.mocked(journeyStorageTransaction).mockResolvedValueOnce(config);
  expect(
    await dispatchAnalytics(
      { operation: "read_configuration", funnel_version_id: run.query.funnel_version_id },
      deps,
    ),
  ).toEqual({ ok: true, value: config });
  vi.mocked(journeyStorageTransaction).mockResolvedValueOnce({ ...config, secret: "private" });
  expect(
    await dispatchAnalytics(
      { operation: "read_configuration", funnel_version_id: run.query.funnel_version_id },
      deps,
    ),
  ).toEqual({ ok: false, code: "unavailable" });
});

it("missing configuration is unavailable without manufacturing defaults", async () => {
  vi.mocked(journeyStorageTransaction).mockRejectedValueOnce(new Error("not_found"));
  expect(
    await dispatchAnalytics(
      {
        operation: "read_configuration",
        funnel_version_id: fixture.result.run.query.funnel_version_id,
      },
      deps,
    ),
  ).toEqual({ ok: false, code: "unavailable" });
});

it("validates catalog requests before IO and preserves its strict paginated DTO", async () => {
  for (const request of [
    { limit: 0, after: null },
    { limit: 51, after: null },
    { limit: 10, after: "invalid" },
    { limit: 10, after: null, organization_id: fixture.result.run.organization_id },
  ]) {
    expect(await dispatchAnalytics({ operation: "list_configurations", request }, deps)).toEqual({
      ok: false,
      code: "invalid_query",
    });
  }
  expect(listJourneyConfigurations).not.toHaveBeenCalled();
  const request = { limit: 1, after: null };
  const item = {
    funnel_version_id: fixture.result.run.query.funnel_version_id,
    connection_id: fixture.result.run.query.connection_id,
    configuration_version: "fixture.v1",
    entry_labels: ["Entrada"],
    target_labels: ["Destino"],
  };
  for (const value of [
    { items: [], next_after: null },
    { items: [item], next_after: item.funnel_version_id },
  ]) {
    vi.mocked(listJourneyConfigurations).mockResolvedValueOnce(value);
    expect(await dispatchAnalytics({ operation: "list_configurations", request }, deps)).toEqual({
      ok: true,
      value,
    });
    expect(listJourneyConfigurations).toHaveBeenLastCalledWith(request, deps);
  }
  vi.mocked(listJourneyConfigurations).mockResolvedValueOnce({
    items: [],
    next_after: null,
    secret: "private",
  } as never);
  expect(await dispatchAnalytics({ operation: "list_configurations", request }, deps)).toEqual({
    ok: false,
    code: "unavailable",
  });
});
it("catalog recusa and internal errors stay safe without successful empty fallback", async () => {
  for (const message of ["forbidden", "unavailable", "provider private details"]) {
    vi.mocked(listJourneyConfigurations).mockRejectedValueOnce(new Error(message));
    expect(
      await dispatchAnalytics(
        { operation: "list_configurations", request: { limit: 10, after: null } },
        deps,
      ),
    ).toEqual({ ok: false, code: message === "forbidden" ? message : "unavailable" });
  }
});
