// @vitest-environment node
import { describe, expect, it } from "vitest";
import { extractFingerprint360 } from "../../lib/agrelli/fingerprint/360/extract";
import {
  nextPerformancePilot, performanceCohort, performanceDeliveries, performanceIdentityCounts,
  performanceIngressInput, performanceManifest, performanceSummary,
  referencePerformanceEpisodes, type PerformanceOptions,
} from "./agrelli-journey-performance";

const options: PerformanceOptions = {
  seed: "unit", arrivals: 100, identities: 10, distribution: "uniform", revisionEvery: 3, replayEvery: 5,
};
describe("T07 synthetic source fixture", () => {
  it("reproduces input exactly and preserves denominator despite revisions/replays", () => {
    const deliveries = [...performanceDeliveries(options)];
    expect([...performanceDeliveries(options)]).toEqual(deliveries);
    const manifest = performanceManifest(options);
    expect(manifest).toMatchObject({ distinct_arrivals: 100, distinct_source_events: 30, intended_snapshots: 40, deliveries: 46 });
    expect(new Set(deliveries.flatMap(d => d.arrivals.map(a => a.occurrenceId))).size).toBe(100);
    expect(new Set(deliveries.map(d => d.event)).size).toBe(30);
    expect(new Set(deliveries.map(d => `${d.event}/${d.revision}`)).size).toBe(40);
    expect(deliveries).toHaveLength(manifest.deliveries);
    const original = deliveries.filter(d => !d.replay && d.revision === 0);
    expect(referencePerformanceEpisodes(deliveries)).toEqual(referencePerformanceEpisodes(original));
  });
  it("declares exact hot/cold cardinality without materializing 250k records", () => {
    const large = { ...options, distribution: "skew" as const, arrivals: 250_000, identities: 1000 };
    const counts = performanceIdentityCounts(large);
    expect(counts.slice(0, 10).reduce((a, b) => a + b, 0)).toBe(125_000);
    expect(counts.slice(10).reduce((a, b) => a + b, 0)).toBe(125_000);
    expect(performanceManifest(large).largest_partition_arrivals).toBe(12_500);
    expect(performanceManifest({ ...options, arrivals: 250_000, identities: 250_000 }).distinct_source_events).toBe(250_000);
  });
  it("replay repeats delivery/body, revision changes body but preserves occurrences", () => {
    const [first, replay, revised] = [...performanceDeliveries({ ...options, arrivals: 4, identities: 1, replayEvery: 1, revisionEvery: 1 })];
    expect({ ...replay, replay: false }).toEqual(first);
    expect(revised!.event).toBe(first!.event);
    expect(revised!.body).not.toBe(first!.body);
    expect(revised!.arrivals).toEqual(first!.arrivals);
    expect(revised!.deliveryId).not.toBe(first!.deliveryId);
  });
  it("generates return A B A target and matches an independent resolved-path oracle", () => {
    const d = [...performanceDeliveries({ ...options, arrivals: 4, identities: 1, replayEvery: 0, revisionEvery: 0 })];
    expect(d[0]!.arrivals.map(a => a.page)).toEqual(["A", "B", "A", "target"]);
    expect(referencePerformanceEpisodes(d)).toEqual([{
      identity: 0, anchor: d[0]!.arrivals[0]!.occurrenceId,
      started_at: "2025-01-01T00:00:00.000Z", reached: true, members: 4,
    }]);
  });
  it("18h chain with 24h windows propagates a -12h arrival beyond one window", () => {
    const d = [...performanceDeliveries({ ...options, arrivals: 5, identities: 1, distribution: "long_chain", revisionEvery: 0, replayEvery: 0 })];
    const hours = (input: typeof d) => referencePerformanceEpisodes(input).map(e => (Date.parse(e.started_at) - Date.parse("2000-01-01T00:00:00Z")) / 3_600_000);
    expect(hours(d)).toEqual([0, 36, 72]);
    const late = { ...d[0]!, event: "late", arrivals: [{ occurrenceId: "late", occurredAt: "1999-12-31T12:00:00.000Z", page: "A" as const }] };
    expect(hours([...d, late])).toEqual([-12, 18, 54]);
  });
  it("feeds real extractor with five observed fields and separate contextual attribution", () => {
    const d = performanceDeliveries(options).next().value!;
    const extraction = extractFingerprint360(JSON.parse(d.body), { reference: () => "a".repeat(64) });
    const fields = [extraction.device, extraction.signals, extraction.identity]
      .flatMap(group => Object.values(group).flat()).filter(o => o.availability === "available").map(o => o.field);
    for (const field of ["device", "os", "bot", "vpn", "confidence.score"]) expect(fields).toContain(field);
    const input = performanceIngressInput(d, {
      organizationId: "00000000-0000-4000-8000-000000000001", connectionId: "00000000-0000-4000-8000-000000000002",
      encryptionKey: new Uint8Array(32).fill(1), encryptionKeyVersion: "synthetic.v1",
      identifierKey: new Uint8Array(32).fill(2), identifierKeyVersion: "synthetic.v1",
    }, "00000000-0000-4000-8000-000000000003");
    expect(input.body).toEqual(Buffer.from(d.body));
    expect(input.arrivals?.[0]?.attribution).toEqual({ source: "meta", medium: "paid", campaignId: "t07-campaign-0" });
    expect(input.arrivals?.[3]?.pageSource?.route).toBe("/aplicacao-form-v2");
  });
  it("rejects malformed sizes and chain sizes that could create future observations", () => {
    for (const arrivals of [0, -1, 0.5, NaN, 250_001]) expect(() => performanceManifest({ ...options, arrivals })).toThrow();
    expect(() => performanceManifest({ ...options, seed: "../bad" })).toThrow("invalid_seed");
    expect(() => performanceManifest({ ...options, distribution: "long_chain", identities: 1, arrivals: 10_001 })).toThrow("long_chain_bounds");
    expect(() => performanceManifest({ ...options, distribution: "skew", identities: 1 })).toThrow("skew_needs_two_identities");
  });
  it("keeps long-chain cohorts within 366 days without shortening the replay prefix", () => {
    for (const arrivals of [100, 500, 1000, 10_000]) {
      const cohort = performanceCohort({ ...options, distribution: "long_chain", identities: 1, arrivals });
      expect(Date.parse(cohort.to) - Date.parse(cohort.from)).toBeLessThanOrEqual(366 * 86_400_000);
      expect(Date.parse(cohort.to)).toBeGreaterThan(Date.parse(cohort.from));
    }
    expect(performanceCohort({ ...options, distribution: "long_chain", identities: 1, arrivals: 1000 }).from).not.toBe("2000-01-01T00:00:00.000Z");
  });
});
describe("T07 measurement accounting", () => {
  it("keeps censored timeouts visible and refuses success-only acceptance", () => {
    const samples = [{ elapsed_ms: 10, status: "ok" as const }, { elapsed_ms: 30_005, status: "timeout" as const }];
    expect(performanceSummary(samples)).toEqual({ attempts: 2, successes: 1, timeouts: 1, errors: 0,
      success_only_p95_ms: 10, acceptance_p95_ms: null, eligible_for_latency_acceptance: false });
    expect(nextPerformancePilot(100, samples)).toBeNull();
  });
  it("uses nearest rank and stops pilot before blindly escalating slow/failing queries", () => {
    const samples = Array.from({ length: 100 }, (_, i) => ({ elapsed_ms: i + 1, status: "ok" as const }));
    expect(performanceSummary(samples).acceptance_p95_ms).toBe(95);
    expect(nextPerformancePilot(100, samples)).toBe(500);
    expect(nextPerformancePilot(500, samples)).toBe(1000);
    expect(nextPerformancePilot(1000, samples)).toBeNull();
    expect(nextPerformancePilot(100, [{ elapsed_ms: 2001, status: "ok" }])).toBeNull();
    expect(nextPerformancePilot(100, [{ elapsed_ms: 1, status: "error" }])).toBeNull();
    expect(() => performanceSummary([])).toThrow("invalid_samples");
    expect(() => performanceSummary([{ elapsed_ms: NaN, status: "ok" }])).toThrow("invalid_samples");
  });
});
