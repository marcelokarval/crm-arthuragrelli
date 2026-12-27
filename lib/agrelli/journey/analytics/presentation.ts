import type { Edge, Node } from "@xyflow/react";
import {
  analyticsPageKey,
  type AnalyticsCounts,
  type AnalyticsEvidenceSelection,
  type AnalyticsPage,
  type AnalyticsResult,
} from "./contract";

/** Rótulos resolvidos pelo catálogo confiável; IDs desconhecidos continuam IDs. */
export type AnalyticsPageLabels = Readonly<Record<string, string>>;
export type AnalyticsNodeData = {
  page: AnalyticsPage | null;
  label: string;
  role: "entry" | "target" | "without_reach";
  counts: AnalyticsCounts;
};
export type AnalyticsFlowNode = Node<AnalyticsNodeData, "analytics">;
export type AnalyticsFlowEdge = Edge<
  | {
      kind: "reach";
      selection: AnalyticsEvidenceSelection;
      maturedReached: number;
      openReached: number;
    }
  | { kind: "without_reach"; selection: null; maturedWithoutReach: number },
  "smoothstep"
>;

export function analyticsPageLabel(page: AnalyticsPage, labels: AnalyticsPageLabels): string {
  return labels[analyticsPageKey(page)] ?? analyticsPageKey(page);
}

/** Projeta contagens integrais recebidas; não forma coortes nem calcula taxas. */
export function toAnalyticsCanvas(result: AnalyticsResult, labels: AnalyticsPageLabels) {
  const target = result.run.query.target_pages[0];
  const targetId = `target:${analyticsPageKey(target)}`;
  const nodes: AnalyticsFlowNode[] = result.entry_segments.map((segment, index) => ({
    id: `entry:${analyticsPageKey(segment.entry_page)}`,
    type: "analytics",
    position: { x: 0, y: index * 200 },
    draggable: false,
    connectable: false,
    deletable: false,
    data: {
      page: segment.entry_page,
      label: analyticsPageLabel(segment.entry_page, labels),
      role: "entry",
      counts: segment.counts,
    },
  }));
  nodes.push({
    id: targetId,
    type: "analytics",
    position: { x: 440, y: Math.max(0, (result.entry_segments.length - 1) * 100) },
    draggable: false,
    connectable: false,
    deletable: false,
    data: {
      page: target,
      label: analyticsPageLabel(target, labels),
      role: "target",
      counts: result.totals,
    },
  });
  const edges: AnalyticsFlowEdge[] = result.relations.map((relation) => ({
    id: relation.relation_id,
    type: "smoothstep",
    source: `entry:${analyticsPageKey(relation.source_page)}`,
    target: targetId,
    animated: false,
    deletable: false,
    label: String(relation.matured_reached),
    data: {
      kind: "reach",
      selection: { kind: "relation", relation_id: relation.relation_id },
      maturedReached: relation.matured_reached,
      openReached: relation.open_reached,
    },
  }));
  const outcomeId = "outcome:matured:not_observed";
  nodes.push({
    id: outcomeId,
    type: "analytics",
    position: { x: 440, y: Math.max(280, result.entry_segments.length * 200) },
    draggable: false,
    connectable: false,
    deletable: false,
    data: { page: null, label: "", role: "without_reach", counts: result.totals },
  });
  // Contribuição por entrada: explicativa, sem inventar seleção page+outcome.
  for (const segment of result.entry_segments)
    edges.push({
      id: `without_reach:${analyticsPageKey(segment.entry_page)}`,
      type: "smoothstep",
      source: `entry:${analyticsPageKey(segment.entry_page)}`,
      target: outcomeId,
      selectable: false,
      focusable: false,
      deletable: false,
      animated: false,
      style: { strokeDasharray: "6 4" },
      label: String(segment.counts.matured_without_observed_reach),
      data: {
        kind: "without_reach",
        selection: null,
        maturedWithoutReach: segment.counts.matured_without_observed_reach,
      },
    });
  return { nodes, edges };
}

export function sameAnalyticsSelection(
  a: AnalyticsEvidenceSelection,
  b: AnalyticsEvidenceSelection,
): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "all":
      return true;
    case "entry_page":
      return b.kind === "entry_page" && analyticsPageKey(a.page) === analyticsPageKey(b.page);
    case "relation":
      return b.kind === "relation" && a.relation_id === b.relation_id;
    case "outcome":
      return (
        b.kind === "outcome" &&
        a.state.maturity === b.state.maturity &&
        a.state.reach === b.state.reach
      );
  }
}
