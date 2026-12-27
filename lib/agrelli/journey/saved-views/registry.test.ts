// @vitest-environment node
import { expect, it } from "vitest";
import { ANALYTICS_CONTRACT_VERSION } from "../analytics/contract";
import { JOURNEY_RETAINED_VERSIONS } from "../analytics/configuration-contract";
import { SAVED_VIEW_CONTRACT_VERSION } from "./contract";
import {
  journeyAssistantRegistry,
  validateJourneyAssistantCompatibility,
  resolveSavedViewApplicationManifest,
  JOURNEY_ASSISTANT_EXECUTOR,
  JOURNEY_ASSISTANT_EXECUTOR_VERSION,
} from "./registry";
const fixture = () => ({
  executor: JOURNEY_ASSISTANT_EXECUTOR,
  executor_version: JOURNEY_ASSISTANT_EXECUTOR_VERSION,
  saved_view_contract: SAVED_VIEW_CONTRACT_VERSION,
  analytics_contract: ANALYTICS_CONTRACT_VERSION,
  versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture.v1" },
});
it("registro servidor fixo é compatibilidade apenas; manifesto efetivo ausente", () => {
  expect(Object.isFrozen(journeyAssistantRegistry())).toBe(true);
  expect(Object.isFrozen(journeyAssistantRegistry().versions)).toBe(true);
  expect(validateJourneyAssistantCompatibility(fixture())).toEqual({
    ok: true,
    compatibility: "validated",
    promotion: "unavailable",
    grant: "not_evaluated",
  });
  expect(resolveSavedViewApplicationManifest()).toBeNull();
});
it("rejeita executor/DSL/motor/catálogo divergentes e promoção/grant no input", () => {
  for (const key of [
    "executor",
    "executor_version",
    "saved_view_contract",
    "analytics_contract",
    "promotion",
    "grant",
  ])
    expect(validateJourneyAssistantCompatibility({ ...fixture(), [key]: "arbitrário" })).toEqual({
      ok: false,
      code: "incompatible_registry",
    });
  for (const key of Object.keys(JOURNEY_RETAINED_VERSIONS))
    expect(
      validateJourneyAssistantCompatibility({
        ...fixture(),
        versions: { ...fixture().versions, [key]: "unknown.v1" },
      }).ok,
    ).toBe(false);
});
it("retention precisa de versão explícita sem impor duração de negócio", () => {
  expect(
    validateJourneyAssistantCompatibility({
      ...fixture(),
      versions: { ...fixture().versions, retention: undefined },
    }).ok,
  ).toBe(false);
  expect(
    validateJourneyAssistantCompatibility({
      ...fixture(),
      versions: { ...fixture().versions, retention: "tenant-policy.v2" },
    }).ok,
  ).toBe(true);
  expect(resolveSavedViewApplicationManifest()).toBeNull();
});
