// @vitest-environment node
import { expect, it } from "vitest";
import { FINGERPRINT_360_CATALOG } from "@/lib/agrelli/fingerprint/360/catalog";
import { EXPLORER_FIELDS, FIELD_LABEL_PARTS, explorerQueryParams } from "./explorer-query";
const window = { from: "2026-10-01T00:00:00Z", to: "2026-10-02T00:00:00Z" };
it("todo caminho catalogado tem campo consultável e todos os rótulos semânticos estão mapeados", () => {
  const aliases: Record<string, string> = {
    signals: "signal",
    providerSeen: "provider_seen",
    contextClaims: "context_claim",
    identifierClaims: "identifier_claim",
  };
  const ids = new Set(EXPLORER_FIELDS.map((f) => f.id));
  expect(EXPLORER_FIELDS.length).toBeGreaterThan(100);
  expect(ids.size).toBe(EXPLORER_FIELDS.length);
  for (const f of FINGERPRINT_360_CATALOG)
    expect(ids.has(`${aliases[f.group] ?? f.group}:${f.field}`)).toBe(true);
  for (const f of EXPLORER_FIELDS) {
    for (const part of f.field.split("."))
      expect(part === "v4" || part === "v6" || Boolean(FIELD_LABEL_PARTS[part]), f.id).toBe(true);
    const parsed = explorerQueryParams({ filter_field: f.id, filter_operator: "exists" }, window);
    expect(parsed.query.success, f.id).toBe(true);
  }
});
it("combina filtros booleanos, numéricos e estado sem converter false/zero/ausência", () => {
  const result = explorerQueryParams(
    {
      filter_field: "signal:vpn",
      filter_value: "false",
      filter_field_1: "signal:suspect_score",
      filter_operator_1: "gte",
      filter_value_1: "0",
      filter_field_2: "network:v6.address",
      filter_operator_2: "state",
      filter_value_2: "absent",
    },
    window,
  );
  expect(result.query.success && result.query.data.filters).toEqual([
    { dimension: "signal", field: "vpn", operator: "eq", value: false },
    { dimension: "signal", field: "suspect_score", operator: "gte", value: 0 },
    { dimension: "network", field: "v6.address", operator: "state", value: "absent" },
  ]);
});
it("códigos inéditos, repetição de parâmetro, excesso de filtros e referências originais não consultam", () => {
  for (const params of [
    { organization_id: "other" },
    { filter_field: ["signal:vpn", "signal:proxy"] },
    { filter_field_10: "signal:vpn" },
    { filter_field: "device:missing" },
    { filter_field: "network:v4.address", filter_value: "192.0.2.1" },
    { filter_field: "device:browser_name", filter_operator: "gte", filter_value: "1" },
  ])
    expect(explorerQueryParams(params, window).query.success).toBe(false);
  expect(
    explorerQueryParams(
      { filter_field: "network:v4.address", filter_value: "a".repeat(64) },
      window,
    ).query.success,
  ).toBe(true);
});
