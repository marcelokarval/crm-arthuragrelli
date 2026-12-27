import { beforeEach, expect, it, vi } from "vitest";
import { createGoldenFixture } from "./golden-fixture";
import { analyticsPageKey } from "./contract";
import { JOURNEY_RETAINED_VERSIONS } from "./configuration";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "./investigator-contract";
import { readJourneyEvidence, readJourneyEpisodeFacts } from "./evidence-store";
import {
  queryJourneyEvidencePageInTransaction,
  queryJourneyEpisodeFactsInTransaction,
} from "./evidence-query";
import { createJourneyCursorInTransaction, readJourneyCursorInTransaction } from "./cursor-store";
vi.mock("./evidence-query", () => ({
  queryJourneyEvidencePageInTransaction: vi.fn(),
  queryJourneyEpisodeFactsInTransaction: vi.fn(),
}));
vi.mock("./cursor-store", async (original) => ({
  ...(await original<object>()),
  createJourneyCursorInTransaction: vi.fn(),
  readJourneyCursorInTransaction: vi.fn(),
}));
const fixture = createGoldenFixture();
const versions = { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture.v1" };
const result = { ...fixture.result, run: { ...fixture.result.run, versions } };
const run = result.run;
const configuration = {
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
  versions,
  labels: [...run.query.entry_pages, ...run.query.target_pages].map((page) => ({
    page: analyticsPageKey(page),
    label: "Synthetic",
  })),
  investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
};
function dependencies() {
  const client = {
    query: vi.fn(async (sql: string, _values?: unknown[]) => ({
      rows: sql.includes("read_run_context")
        ? [{ result: { result, configuration } }]
        : sql.includes("check_run_live_v1")
          ? [{ valid: true }]
          : [],
    })),
    release: vi.fn(),
  };
  const deps = {
    authorize: vi.fn(async (): Promise<{ organization_id: string } | null> => ({
      organization_id: run.organization_id,
    })),
    connect: vi.fn(async () => client),
  };
  return { client, deps };
}
const request = {
  run_id: run.run_id,
  selection: { kind: "all" as const },
  limit: 20,
  cursor: null,
};
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(queryJourneyEvidencePageInTransaction).mockResolvedValue({
    items: [],
    matched_total: 0,
    next_key: null,
  });
  vi.mocked(queryJourneyEpisodeFactsInTransaction).mockResolvedValue({
    items: [],
    matched_total: 0,
    next_key: null,
  });
});
it("uses one RR and final TTL gate for the empty last page; releases exactly once", async () => {
  const d = dependencies();
  const page = await readJourneyEvidence(request, d.deps);
  expect(page.matched_total).toBe(0);
  expect(page.next_cursor).toBeNull();
  expect(
    d.client.query.mock.calls.map((c) => c[0]).filter((sql) => !sql.includes("set_config")),
  ).toEqual([
    "begin isolation level repeatable read",
    "set local role agrelli_worker",
    "select agrelli_journey.read_run_context_v1($1::uuid,$2::uuid) result",
    "select agrelli_journey.check_run_live_v1($1::uuid,$2::uuid,$3::uuid,$4::text,$5::text) valid",
    "commit",
  ]);
  expect(d.client.release).toHaveBeenCalledOnce();
  expect(queryJourneyEvidencePageInTransaction).toHaveBeenCalledWith(
    expect.objectContaining({ query: expect.any(Function) }),
    { organization_id: run.organization_id, run: result, configuration },
    { selection: request.selection, limit: 20, lastKey: null },
  );
  expect(createJourneyCursorInTransaction).not.toHaveBeenCalled();
});
it("expiry during the long query rolls back even without a next cursor", async () => {
  const d = dependencies();
  d.client.query.mockImplementation(async (sql) => {
    if (sql.includes("check_run_live_v1")) throw new Error("run_expired");
    return {
      rows: sql.includes("read_run_context") ? [{ result: { result, configuration } }] : [],
    };
  });
  await expect(readJourneyEvidence(request, d.deps)).rejects.toThrow("run_expired");
  expect(d.client.query).toHaveBeenLastCalledWith("rollback");
  expect(d.client.release).toHaveBeenCalledOnce();
});
it("binds cursor to all run identities, selection, view and limit on the same client", async () => {
  const d = dependencies();
  const key = ["2026-01-01T00:00:00.000000Z", run.run_id];
  vi.mocked(readJourneyCursorInTransaction).mockResolvedValueOnce({
    last_key: key,
    expires_at: run.expires_at,
  });
  vi.mocked(queryJourneyEvidencePageInTransaction).mockResolvedValueOnce({
    items: [],
    matched_total: 100,
    next_key: key,
  });
  vi.mocked(createJourneyCursorInTransaction).mockResolvedValueOnce({
    cursor: "next-handle",
    expires_at: run.expires_at,
  });
  await readJourneyEvidence({ ...request, cursor: "a".repeat(43) }, d.deps);
  const binding = vi.mocked(readJourneyCursorInTransaction).mock.calls[0]![3];
  expect(binding).toMatchObject({
    run_id: run.run_id,
    fact_set_id: run.inputs.fact_set_id,
    fact_digest: run.inputs.digest,
    result_digest: run.result_digest,
    view: "episodes",
    episode_id: null,
    ordering_version: "journey.keyset.v1",
    limit: 20,
  });
  expect(binding.selection_digest).toMatch(/^[a-f0-9]{64}$/);
  expect(createJourneyCursorInTransaction).toHaveBeenCalledWith(
    expect.objectContaining({ query: expect.any(Function) }),
    run.organization_id,
    binding,
    key,
    expect.objectContaining({ retainCursor: expect.any(Function) }),
  );
  expect(d.client.query).toHaveBeenLastCalledWith("commit", undefined);
});
it("invalid cursor stops factual query and releases; revocation stops storage", async () => {
  const d = dependencies();
  vi.mocked(readJourneyCursorInTransaction).mockRejectedValueOnce(new Error("invalid_cursor"));
  await expect(readJourneyEvidence({ ...request, cursor: "a".repeat(43) }, d.deps)).rejects.toThrow(
    "invalid_cursor",
  );
  expect(queryJourneyEvidencePageInTransaction).not.toHaveBeenCalled();
  d.deps.authorize.mockResolvedValueOnce(null);
  d.deps.connect.mockClear();
  await expect(readJourneyEvidence(request, d.deps)).rejects.toThrow("forbidden");
  expect(d.deps.connect).not.toHaveBeenCalled();
});
it("rejects cross-tenant run before querying facts", async () => {
  const d = dependencies();
  d.deps.authorize.mockResolvedValueOnce({ organization_id: run.run_id });
  await expect(readJourneyEvidence(request, d.deps)).rejects.toThrow("not_found");
  expect(queryJourneyEvidencePageInTransaction).not.toHaveBeenCalled();
});
it("episode facts carry retained digests, separate view/episode binding and final gate", async () => {
  const d = dependencies();
  const facts = await readJourneyEpisodeFacts(
    { run_id: run.run_id, episode_id: run.run_id, limit: 10, cursor: null },
    d.deps,
  );
  expect(facts).toMatchObject({
    fact_set_id: run.inputs.fact_set_id,
    fact_digest: run.inputs.digest,
    result_digest: run.result_digest,
    matched_total: 0,
  });
  expect(d.client.query.mock.calls.at(-2)?.[0]).toContain("check_run_live_v1");
  expect(queryJourneyEpisodeFactsInTransaction).toHaveBeenCalledWith(
    expect.objectContaining({ query: expect.any(Function) }),
    expect.anything(),
    {
      episode_id: run.run_id,
      limit: 10,
      lastKey: null,
    },
  );
});
