import { expect, it, vi } from "vitest";
import { listJourneyConfigurations } from "./configuration-catalog";
vi.mock("./configuration", () => ({
  loadJourneyConfiguration: vi.fn(async () => ({
    connection_id: "00000000-0000-4000-8000-000000000001",
    configuration_version: "v1",
    entry_pages: [{ site_id: "s", page_id: "p", page_version_id: "e" }],
    target_pages: [{ site_id: "s", page_id: "p", page_version_id: "t" }],
    labels: [
      { page: "s/p/e", label: "Entrada" },
      { page: "s/p/t", label: "Alvo" },
    ],
  })),
}));
const org = "00000000-0000-4000-8000-000000000001";
const id = "00000000-0000-4000-8000-000000000002";
const item = {
  funnel_version_id: id,
  connection_id: org,
  configuration_version: "v1",
  entry_labels: ["Entrada"],
  target_labels: ["Alvo"],
};
function fixture(response: unknown = { items: [], next_after: null }) {
  const client = {
    query: vi.fn(async (sql: string, _values?: unknown[]) => ({
      rows: sql.includes("list_configurations_v1") ? [{ result: response }] : [],
    })),
    release: vi.fn(),
  };
  const dependencies = {
    authorize: vi.fn(async (): Promise<{ organization_id: string } | null> => ({
      organization_id: org,
    })),
    connect: vi.fn(async () => client),
  };
  return { client, dependencies };
}
it("distinguishes empty catalog and reauthorizes each request without accepting tenant input", async () => {
  const f = fixture();
  expect(await listJourneyConfigurations({ limit: 1, after: null }, f.dependencies)).toEqual({
    items: [],
    next_after: null,
  });
  await listJourneyConfigurations({ limit: 1, after: id }, f.dependencies);
  // Both requests authorize before checkout and again before the final commit.
  expect(f.dependencies.authorize).toHaveBeenCalledTimes(4);
  expect(f.client.query).toHaveBeenCalledWith(expect.stringContaining("list_configurations_v1"), [
    org,
    1,
    id,
  ]);
  f.dependencies.authorize.mockResolvedValueOnce(null);
  await expect(
    listJourneyConfigurations({ limit: 1, after: null }, f.dependencies),
  ).rejects.toThrow("forbidden");
  expect(f.dependencies.connect).toHaveBeenCalledTimes(2);
});
it("requires explicit bounded request with no defaults or extra authority", async () => {
  for (const input of [
    {},
    { limit: 0, after: null },
    { limit: 51, after: null },
    { limit: 1.5, after: null },
    { limit: 1 },
    { limit: 1, after: "invalid" },
    { limit: 1, after: null, organization_id: org },
  ]) {
    const f = fixture();
    await expect(listJourneyConfigurations(input, f.dependencies)).rejects.toThrow("invalid_query");
    expect(f.dependencies.connect).not.toHaveBeenCalled();
  }
});
it("returns bounded projected labels and validates continuation ordering", async () => {
  const f = fixture({ items: [item], next_after: id });
  expect(await listJourneyConfigurations({ limit: 1, after: null }, f.dependencies)).toEqual({
    items: [item],
    next_after: id,
  });
  for (const response of [
    { items: [item, item], next_after: null },
    { items: [], next_after: id },
    { items: [item], next_after: org },
    { items: [{ ...item, raw: {} }], next_after: null },
  ]) {
    await expect(
      listJourneyConfigurations({ limit: 1, after: null }, fixture(response).dependencies),
    ).rejects.toThrow("unavailable");
  }
  await expect(
    listJourneyConfigurations(
      { limit: 1, after: id },
      fixture({ items: [item], next_after: null }).dependencies,
    ),
  ).rejects.toThrow("unavailable");
});
