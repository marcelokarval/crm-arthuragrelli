import { describe, expect, it } from "vitest";

import { JOURNEY_READ_MODEL_FIXTURE } from "./fixture";
import { toJourneyReactFlow } from "./react-flow-mapper";

describe("toJourneyReactFlow", () => {
  it("maps the journey domain without importing follow-up semantics", () => {
    const graph = toJourneyReactFlow(JOURNEY_READ_MODEL_FIXTURE);

    expect(graph.nodes).toHaveLength(JOURNEY_READ_MODEL_FIXTURE.nodes.length);
    expect(graph.edges).toHaveLength(JOURNEY_READ_MODEL_FIXTURE.edges.length);
    expect(graph.nodes[0]).toMatchObject({
      id: "landing",
      type: "journey",
      draggable: false,
      connectable: false,
      selectable: false,
      data: { kind: "landing", predicateVersion: "predicate.fixture.v1" },
    });
  });

  it("preserves projection metrics and marks every element read-only", () => {
    const graph = toJourneyReactFlow(JOURNEY_READ_MODEL_FIXTURE);
    const application = graph.nodes.find((node) => node.id === "application")!;
    const edge = graph.edges.find((item) => item.id === "form-application")!;

    expect(application.data.metric).toEqual(JOURNEY_READ_MODEL_FIXTURE.nodes.at(-1)!.metric);
    expect(edge).toMatchObject({
      type: "smoothstep",
      selectable: false,
      deletable: false,
      animated: false,
      label: "27",
      data: {
        traversalCount: 27,
        medianSeconds: 284,
        lateArrivalCount: 1,
        reentryCount: 2,
      },
    });
    expect(graph.nodes.every((node) => node.draggable === false && node.connectable === false)).toBe(true);
  });
});
