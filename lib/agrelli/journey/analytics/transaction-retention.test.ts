import { expect, it } from "vitest";
import { createJourneyTransactionRetention } from "./transaction-retention";
import { createGoldenFixture } from "./golden-fixture";
it("seals fixed tenant gates, snapshots inputs and rejects altered run receipts", () => {
  const run = structuredClone(createGoldenFixture().result.run);
  const original = structuredClone(run);
  const leases = createJourneyTransactionRetention(run.organization_id);
  leases.registry.retainRun(run);
  leases.registry.retainFactSet({ fact_set_id: run.inputs.fact_set_id, digest: run.inputs.digest });
  run.result_digest = "0".repeat(64);
  const gates = leases.seal();
  expect(gates.map((g) => g.sql)).toEqual([
    "select agrelli_journey.read_retained_inputs_v1($1::uuid,$2::uuid,$3::text) is not null as valid",
    "select agrelli_journey.check_run_live_v1($1::uuid,$2::uuid,$3::uuid,$4::text,$5::text) valid",
  ]);
  expect(gates[0]!.accept!({ rows: [{ valid: true }] })).toBe(true);
  expect(gates[0]!.accept!({ rows: [{ valid: false }] })).toBe(false);
  expect(gates[1]!.accept!({ rows: [{ valid: true }] })).toBe(true);
  expect(gates[1]!.accept!({ rows: [{ valid: false }] })).toBe(false);
  expect(gates[1]!.values?.[4]).toBe(original.result_digest);
  expect(() => leases.registry.retainRun(original)).toThrow("unavailable");
});
it("rejects a run from another organization before registering any gate", () => {
  const run = createGoldenFixture().result.run;
  expect(() => createJourneyTransactionRetention("another").registry.retainRun(run)).toThrow(
    "unavailable",
  );
});
