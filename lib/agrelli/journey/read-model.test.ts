import { describe, expect, it } from "vitest";

import { JOURNEY_READ_MODEL_FIXTURE } from "./fixture";
import { journeyReadModelSchema } from "./read-model";

describe("journeyReadModelSchema", () => {
  it("accepts the synthetic Phase-1 read model fixture", () => {
    expect(journeyReadModelSchema.parse(JOURNEY_READ_MODEL_FIXTURE)).toEqual(JOURNEY_READ_MODEL_FIXTURE);
  });

  it("rejects an edge whose endpoint is absent", () => {
    const invalid = structuredClone(JOURNEY_READ_MODEL_FIXTURE);
    invalid.edges[0]!.target = "missing-node";

    const result = journeyReadModelSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe("edge endpoint missing from nodes");
  });

  it("rejects duplicate node and edge identifiers", () => {
    const invalid = structuredClone(JOURNEY_READ_MODEL_FIXTURE);
    invalid.nodes.push(structuredClone(invalid.nodes[0]!));
    invalid.edges.push(structuredClone(invalid.edges[0]!));

    const result = journeyReadModelSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toEqual(
        expect.arrayContaining(["duplicate node id", "duplicate edge id"]),
      );
    }
  });

  it("keeps unknown coverage separate from the eligible denominator", () => {
    const landing = JOURNEY_READ_MODEL_FIXTURE.nodes[0]!;
    expect(landing.metric.coverage.unknown).toBeGreaterThan(0);
    expect(landing.metric.denominator_eligible).toBe(landing.metric.coverage.eligible);
    expect(landing.metric.numerator).toBeLessThanOrEqual(landing.metric.denominator_eligible);
  });
});
