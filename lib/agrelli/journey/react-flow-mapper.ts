import type { Edge, Node } from "@xyflow/react";

import type { JourneyNode, JourneyReadModel } from "./read-model";

export type JourneyFlowNodeData = {
  label: string;
  kind: JourneyNode["kind"];
  predicateVersion: string;
  metric: JourneyNode["metric"];
};

export type JourneyFlowEdgeData = {
  traversalCount: number;
  medianSeconds: number | null;
  lateArrivalCount: number;
  reentryCount: number;
};

export type JourneyFlowNode = Node<JourneyFlowNodeData, "journey">;
export type JourneyFlowEdge = Edge<JourneyFlowEdgeData, "smoothstep">;

export function toJourneyReactFlow(model: JourneyReadModel): {
  nodes: JourneyFlowNode[];
  edges: JourneyFlowEdge[];
} {
  return {
    nodes: model.nodes.map((node) => ({
      id: node.id,
      type: "journey",
      position: { ...node.position },
      draggable: false,
      selectable: false,
      connectable: false,
      deletable: false,
      data: {
        label: node.label,
        kind: node.kind,
        predicateVersion: node.predicate_version,
        metric: node.metric,
      },
    })),
    edges: model.edges.map((edge) => ({
      id: edge.id,
      type: "smoothstep",
      source: edge.source,
      target: edge.target,
      selectable: false,
      deletable: false,
      animated: false,
      label: String(edge.traversal_count),
      data: {
        traversalCount: edge.traversal_count,
        medianSeconds: edge.median_seconds,
        lateArrivalCount: edge.late_arrival_count,
        reentryCount: edge.reentry_count,
      },
    })),
  };
}
