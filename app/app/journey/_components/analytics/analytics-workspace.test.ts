import { expect, it } from "vitest";
import {
  journeyConfigurationSchema,
  JOURNEY_RETAINED_VERSIONS,
} from "@/lib/agrelli/journey/analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "@/lib/agrelli/journey/analytics/investigator-contract";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import {
  catalogOptionLabel,
  catalogOptionDisplay,
  configurationPageLabels,
  draftQuery,
  emptyQueryDraft,
  queryBelongsToConfiguration,
  matchesSelectedSavedViewQuery,
  utcCalendarValue,
} from "./analytics-workspace";
import { syntheticResult } from "./test-fixture";
const run = syntheticResult().run;
const config = journeyConfigurationSchema.parse({
  organization_id: run.organization_id,
  connection_id: run.query.connection_id,
  funnel_version_id: run.query.funnel_version_id,
  configuration_version: "synthetic.v1",
  analytic_origin: run.inputs.anchor_replay.partition_origin,
  policy: run.query.policy,
  entry_pages: run.query.entry_pages,
  target_pages: run.query.target_pages,
  known_history_gaps: [],
  retention: { version: "synthetic.v1", run_ttl_ms: 10000, cursor_ttl_ms: 1000 },
  versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "synthetic.v1" },
  labels: [...run.query.entry_pages, ...run.query.target_pages].map((page, index) => ({
    page: analyticsPageKey(page),
    label: index === 0 ? "Entrada sintética" : "Alvo sintético",
  })),
  investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
});
it("seleção compara query estrutural sem perder microssegundos ou ordenar arrays", () => {
  const query = { ...draftQuery(config, draft)!, as_of: "2026-10-03T00:00:00.000001Z" };
  const selected = {
    selection: { object_id: run.run_id, base_revision: 1 },
    definition: { contract_version: "journey.saved-view.v1" as const,
      kind: "saved_view" as const, name: "Selecionada", query },
  };
  expect(matchesSelectedSavedViewQuery(selected, { ...query, policy:
    Object.fromEntries(Object.entries(query.policy).reverse()) as typeof query.policy })).toBe(true);
  expect(matchesSelectedSavedViewQuery(selected, { ...query, as_of: "2026-10-03T00:00:00.000002Z" })).toBe(false);
  expect(matchesSelectedSavedViewQuery(selected, { ...query, filters: [{ scope: "entry",
    correlation: "same_arrival_snapshot", predicates: [{ field: "signal.vpn", operator: "eq", value: true }] }] })).toBe(false);
});
const draft = {
  from: "2026-10-01T00:00",
  to: "2026-10-02T00:00",
  asOf: "2026-10-03T00:00",
  timezone: "America/Bahia",
  knowledgeMode: "as_known" as const,
};
it("começa sem datas, fuso ou modo e não inventa política/janela", () => {
  expect(emptyQueryDraft()).toEqual({
    from: "",
    to: "",
    asOf: "",
    timezone: "",
    knowledgeMode: "",
  });
  expect(draftQuery(config, emptyQueryDraft())).toBeNull();
  const query = draftQuery(config, draft)!;
  expect(query.policy).toEqual(config.policy);
  expect(query.entry_pages).toEqual(config.entry_pages);
  expect(query.target_pages).toEqual(config.target_pages);
  expect(query.cohort.from).toBe("2026-10-01T00:00:00Z");
  expect(query.cohort.timezone).toBe("America/Bahia");
  expect(queryBelongsToConfiguration(query, config)).toBe(true);
  expect(
    queryBelongsToConfiguration(
      { ...query, policy: { ...query.policy, window_ms: 24 * 3600000 } },
      config,
    ),
  ).toBe(false);
});
it.each([
  { ...draft, from: "2025-12-31T00:00" },
  { ...draft, to: draft.from },
  { ...draft, asOf: "2026-09-30T00:00" },
  { ...draft, timezone: "" },
  { ...draft, timezone: "Not/A_Zone" },
  { ...draft, knowledgeMode: "" as const },
  { ...draft, from: "2026-02-30T00:00" },
])("rejeita período/modo/fuso inválido sem execução", (value) => {
  expect(draftQuery(config, value)).toBeNull();
});
it("preserva precisão e usa labels confiáveis em vez de UUIDs como opção", () => {
  expect(utcCalendarValue("2026-10-01T00:00:00.123456")).toBe("2026-10-01T00:00:00.123456Z");
  expect(utcCalendarValue("2026-10-01T00:00:00.1234567")).toBeNull();
  expect(utcCalendarValue("2026-10-01T00:00:00+03:00")).toBeNull();
  expect(
    catalogOptionLabel({
      funnel_version_id: config.funnel_version_id,
      connection_id: config.connection_id,
      configuration_version: config.configuration_version,
      entry_labels: ["Entrada sintética"],
      target_labels: ["Alvo sintético"],
    }),
  ).toBe("Entrada sintética → Alvo sintético · synthetic.v1");
  expect(configurationPageLabels(config)[analyticsPageKey(config.entry_pages[0]!)]).toBe(
    "Entrada sintética",
  );
});

it("distingue configurações com labels e versões idênticos por referências explícitas", () => {
  const first = {
    funnel_version_id: "00000000-0000-4000-8000-000000000001",
    connection_id: "10000000-0000-4000-8000-000000000001",
    configuration_version: "v1",
    entry_labels: ["Entrada"],
    target_labels: ["Alvo"],
  };
  const second = {
    ...first,
    funnel_version_id: "00000000-0000-4000-8000-000000000002",
    connection_id: "10000000-0000-4000-8000-000000000002",
  };
  const peers = [first, second];
  expect(catalogOptionDisplay(first, peers, (value) => value)).not.toBe(
    catalogOptionDisplay(second, peers, (value) => value),
  );
  expect(catalogOptionDisplay(first, peers, (value) => value)).toContain("Conexão:");
  expect(catalogOptionDisplay(first, peers, (value) => value)).toContain("Configuração:");
  expect(catalogOptionDisplay(first, [first], (value) => value)).toBe(catalogOptionLabel(first));
});

it("compatibilidade da visão independe da ordem das chaves, mas recusa time_basis diferente", () => {
  const query = draftQuery(config, draft)!;
  const policy = Object.fromEntries(Object.entries(query.policy).reverse()) as typeof query.policy;
  expect(queryBelongsToConfiguration({ ...query, policy }, config)).toBe(true);
  expect(
    queryBelongsToConfiguration(
      {
        ...query,
        policy: {
          ...query.policy,
          time_basis:
            query.policy.time_basis === "provider_occurred_at"
              ? "client_occurred_at"
              : "provider_occurred_at",
        },
      },
      config,
    ),
  ).toBe(false);
});
