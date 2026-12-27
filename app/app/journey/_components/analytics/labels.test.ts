import { expect, it, vi } from "vitest";
import {
  analyticsAvailabilitySchema,
  analyticsQualityReasonSchema,
} from "@/lib/agrelli/journey/analytics/contract";
import {
  APPLICABILITY_LABELS,
  AVAILABILITY_LABELS,
  BOOLEAN_LABELS,
  BOT_LABELS,
  DEVICE_LABELS,
  FIELD_LABELS,
  KNOWLEDGE_LABELS,
  LINEAGE_LABELS,
  MATURITY_LABELS,
  OPERATOR_LABELS,
  OS_LABELS,
  PAGE_STATUS_LABELS,
  REACH_LABELS,
  REASON_LABELS,
  SCOPE_LABELS,
  SOURCE_LABELS,
  WITHHELD_LABELS,
  scalarLabel,
} from "./labels";
it("cobre os enums canônicos com frases humanas e disponibilidade independente", () => {
  expect(Object.keys(REASON_LABELS)).toEqual(analyticsQualityReasonSchema.options);
  expect(Object.keys(AVAILABILITY_LABELS)).toEqual(analyticsAvailabilitySchema.options);
  for (const map of [
    REASON_LABELS,
    SCOPE_LABELS,
    FIELD_LABELS,
    OPERATOR_LABELS,
    MATURITY_LABELS,
    REACH_LABELS,
    PAGE_STATUS_LABELS,
    LINEAGE_LABELS,
    AVAILABILITY_LABELS,
    APPLICABILITY_LABELS,
    WITHHELD_LABELS,
    KNOWLEDGE_LABELS,
    SOURCE_LABELS,
    DEVICE_LABELS,
    BOT_LABELS,
    OS_LABELS,
    BOOLEAN_LABELS,
  ]) {
    for (const [code, label] of Object.entries(map)) expect(label).not.toBe(code);
  }
  expect(AVAILABILITY_LABELS.available).toBe("Disponível na origem");
  expect(WITHHELD_LABELS.restricted_value).toBe("Valor restrito");
  expect(new Set(Object.values(AVAILABILITY_LABELS)).size).toBe(7);
});
it("traduz enums, preserva zero/referência e não envia códigos ou dados para t", () => {
  const t = vi.fn((key: string) => `traduzido:${key}`);
  expect(scalarLabel("signal.vpn", false, t)).toBe("traduzido:Não");
  expect(scalarLabel("signal.vpn", "true", t)).toBe("traduzido:Sim");
  expect(scalarLabel("signal.bot", "not_detected", t)).toBe("traduzido:Bot não detectado");
  expect(scalarLabel("device.device", "desktop", t)).toBe("traduzido:Computador");
  expect(scalarLabel("device.os", "mac os x", t)).toBe("traduzido:Mac OS X");
  expect(scalarLabel("identity.confidence.score", 0, t)).toBe("0");
  expect(scalarLabel("campaign.reference", "e".repeat(64), t)).toBe("e".repeat(64));
  expect(t.mock.calls.map(([key]) => key)).toEqual([
    "Não",
    "Sim",
    "Bot não detectado",
    "Computador",
    "Mac OS X",
  ]);
});
