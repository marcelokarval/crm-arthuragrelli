import { expect, it } from "vitest";
import { filterDraftQuery, queryFilterDrafts, type FilterGroupDraft } from "./filter-editor";
import { syntheticResult } from "./test-fixture";
import type { AnalyticsCampaignOption } from "./types";
const result = syntheticResult();
const query = result.run.query;
const option: AnalyticsCampaignOption = {
  label: "Campanha sintética",
  reference: "c".repeat(64),
  key_version: "hmac.v1",
  namespace: {
    organization_id: result.run.organization_id,
    connection_id: query.connection_id,
    domain: "arrival_campaign",
  },
  provenance: "client_declared",
};

it("preserva false e zero no mesmo grupo e escopos AND distintos", () => {
  const groups: FilterGroupDraft[] = [
    {
      scope: "entry",
      predicates: [
        { field: "signal.vpn", operator: "eq", value: "false" },
        { field: "identity.confidence.score", operator: "gte", value: "0" },
      ],
    },
    { scope: "target", predicates: [{ field: "signal.bot", operator: "state", value: "null" }] },
  ];
  const next = filterDraftQuery(query, groups, [], result.run.organization_id)!;
  expect(next.filters).toEqual([
    {
      scope: "entry",
      correlation: "same_arrival_snapshot",
      predicates: [
        { field: "signal.vpn", operator: "eq", value: false },
        { field: "identity.confidence.score", operator: "gte", value: 0 },
      ],
    },
    {
      scope: "target",
      correlation: "same_arrival_snapshot",
      predicates: [{ field: "signal.bot", operator: "state", value: "null" }],
    },
  ]);
  expect({ ...next, filters: [] }).toEqual({ ...query, filters: [] });
  expect(queryFilterDrafts(next)[0]!.predicates.map((predicate) => predicate.value)).toEqual([
    "false",
    "0",
  ]);
});
it.each([
  "null",
  "absent",
  "provider_error",
  "available",
  "empty_array",
  "empty_object",
  "invalid",
])("disponibilidade %s não vira valor negativo", (value) => {
  const next = filterDraftQuery(
    query,
    [{ scope: "episode_any", predicates: [{ field: "device.device", operator: "state", value }] }],
    [],
    result.run.organization_id,
  );
  expect(next?.filters[0]!.predicates[0]).toEqual({
    field: "device.device",
    operator: "state",
    value,
  });
});
it("campanhas exigem opção do namespace confiável e conservam versão/proveniência", () => {
  const groups: FilterGroupDraft[] = [
    {
      scope: "entry",
      predicates: [
        {
          field: "campaign.reference",
          operator: "eq",
          value: `${option.reference}:${option.key_version}`,
        },
      ],
    },
  ];
  expect(
    filterDraftQuery(query, groups, [option], result.run.organization_id)?.filters[0]!
      .predicates[0],
  ).toEqual({
    field: "campaign.reference",
    operator: "eq",
    value: option.reference,
    key_version: option.key_version,
    provenance: "client_declared",
  });
  expect(filterDraftQuery(query, groups, [], result.run.organization_id)).toBeNull();
  expect(
    filterDraftQuery(
      query,
      groups,
      [{ ...option, namespace: { ...option.namespace, connection_id: "other" } }],
      result.run.organization_id,
    ),
  ).toBeNull();
  expect(filterDraftQuery(query, groups, [option], "other")).toBeNull();
  expect(
    filterDraftQuery(
      query,
      [
        {
          ...groups[0]!,
          predicates: [{ field: "campaign.reference", operator: "eq", value: option.reference }],
        },
      ],
      [option],
      result.run.organization_id,
    ),
  ).toBeNull();
});
it("vazio não vira false/zero; campos e operadores não suportados são rejeitados", () => {
  for (const field of ["signal.vpn", "identity.confidence.score"] as const)
    expect(
      filterDraftQuery(
        query,
        [{ scope: "entry", predicates: [{ field, operator: "eq", value: "" }] }],
        [],
        result.run.organization_id,
      ),
    ).toBeNull();
  expect(
    filterDraftQuery(query, [{ scope: "entry", predicates: [] }], [], result.run.organization_id),
  ).toBeNull();
  expect(
    filterDraftQuery(
      query,
      [
        {
          scope: "entry",
          predicates: [{ field: "device.device", operator: "gte", value: "desktop" }],
        },
      ],
      [],
      result.run.organization_id,
    ),
  ).toBeNull();
  const unsupported = [
    { scope: "entry", predicates: [{ field: "device.os", operator: "eq", value: "ios" }] },
  ] as unknown as FilterGroupDraft[];
  expect(filterDraftQuery(query, unsupported, [], result.run.organization_id)).toBeNull();
});
