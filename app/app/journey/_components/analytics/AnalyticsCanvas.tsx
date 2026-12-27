"use client";
import { useCallback, useMemo, useState } from "react";
import {
  Background,
  ControlButton,
  Panel,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  useReactFlow,
  useStore,
  type NodeChange,
  type NodeDimensionChange,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  toAnalyticsCanvas,
  type AnalyticsFlowNode,
  type AnalyticsPageLabels,
} from "@/lib/agrelli/journey/analytics/presentation";
import type {
  AnalyticsEvidenceSelection,
  AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";
import { sameAnalyticsSelection } from "@/lib/agrelli/journey/analytics/presentation";
import type { Translate } from "./types";
import { ArrowsOutSimple, Minus, Plus } from "@/lib/ui/icons";

// Controls da versão instalada não encaminha role ao Panel (também conferido
// no upstream). Usamos sua API pública de composição, sem patch da dependência.
function CanvasControls({ t }: { t: Translate }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const minZoomReached = useStore(state => state.transform[2] <= state.minZoom);
  const maxZoomReached = useStore(state => state.transform[2] >= state.maxZoom);
  return (
    <Panel position="bottom-left" className="react-flow__controls vertical" role="group" aria-label={t("Controles do canvas")}>
      <ControlButton className="react-flow__controls-zoomin" title={t("Ampliar")} aria-label={t("Ampliar")} disabled={maxZoomReached} onClick={() => { void zoomIn(); }}>
        <Plus aria-hidden="true" />
      </ControlButton>
      <ControlButton className="react-flow__controls-zoomout" title={t("Reduzir")} aria-label={t("Reduzir")} disabled={minZoomReached} onClick={() => { void zoomOut(); }}>
        <Minus aria-hidden="true" />
      </ControlButton>
      <ControlButton className="react-flow__controls-fitview" title={t("Ajustar à área visível")} aria-label={t("Ajustar à área visível")} onClick={() => { void fitView(); }}>
        <ArrowsOutSimple aria-hidden="true" />
      </ControlButton>
    </Panel>
  );
}

type DisplayNode = AnalyticsFlowNode & {
  data: AnalyticsFlowNode["data"] & { t: Translate; locale: string };
};
function AnalyticsNode({ data }: NodeProps<DisplayNode>) {
  const format = new Intl.NumberFormat(data.locale);
  return (
    <article className="w-64 rounded-lg border border-border-strong bg-surface p-4 text-text">
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <p className="text-sm font-semibold break-all">
        {data.role === "without_reach" ? data.t("Sem avanço observado") : data.label}
      </p>
      <p className="mt-2 text-sm tabular-nums">
        {format.format(
          data.role === "entry"
            ? data.counts.episodes_total
            : data.role === "target"
              ? data.counts.matured_reached
              : data.counts.matured_without_observed_reach,
        )}{" "}
        {data.t(
          data.role === "entry"
            ? "episódios técnicos"
            : data.role === "target"
              ? "alcances maturados"
              : "episódios maturados",
        )}
      </p>
      {data.role === "target" && (
        <p className="mt-1 text-sm tabular-nums">
          {format.format(data.counts.open_reached)} {data.t("alcances em janelas abertas")}
        </p>
      )}
      <p className="mt-1 text-xs text-text-muted">
        {data.t(
          data.role === "entry"
            ? "Página âncora"
            : data.role === "target"
              ? "Página alvo · chegada não é submissão"
              : "Resultado analítico; não é página ou abandono comprovado",
        )}
      </p>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </article>
  );
}
const nodeTypes = { analytics: AnalyticsNode };
export function AnalyticsCanvas({
  result,
  labels,
  t,
  locale,
  select,
  canInvestigate,
  selection,
}: {
  result: AnalyticsResult;
  labels: AnalyticsPageLabels;
  t: Translate;
  locale: string;
  select: (selection: AnalyticsEvidenceSelection) => void;
  canInvestigate: boolean;
  selection: AnalyticsEvidenceSelection | null;
}) {
  const graph = useMemo(() => {
    const mapped = toAnalyticsCanvas(result, labels);
    return {
      ...mapped,
      nodes: mapped.nodes.map((node) => ({
        ...node,
        data: { ...node.data, t, locale },
        selected:
          selection !== null &&
          sameAnalyticsSelection(
            selection,
            node.data.role === "entry" && node.data.page
              ? { kind: "entry_page", page: node.data.page }
              : {
                  kind: "outcome",
                  state: {
                    maturity: "matured",
                    reach: node.data.role === "without_reach" ? "not_observed" : "reached",
                  },
                },
          ),
      })),
      edges: mapped.edges.map((edge) => ({
        ...edge,
        selected:
          selection !== null &&
          edge.data?.selection != null &&
          sameAnalyticsSelection(selection, edge.data.selection),
        label:
          edge.data?.kind === "reach"
            ? `${edge.data.maturedReached} ${t("maturados")} · ${edge.data.openReached} ${t("abertos")}`
            : `${edge.data?.maturedWithoutReach} ${t("sem alcance observado · maturados")}`,
      })),
    };
  }, [result, labels, t, locale, selection]);
  // Só a geometria medida pertence ao canvas; dados e seleção vêm das props atuais.
  const [measuredById, setMeasuredById] = useState<
    Record<string, { width: number; height: number }>
  >({});
  const nodes = useMemo(
    () => graph.nodes.map((node) => {
      const measured = measuredById[node.id];
      return measured ? { ...node, measured } : node;
    }),
    [graph.nodes, measuredById],
  );
  const onNodesChange = useCallback((changes: NodeChange<DisplayNode>[]) => {
    const currentIds = new Set(graph.nodes.map((node) => node.id));
    const dimensions = changes.filter(
      (change): change is NodeDimensionChange =>
        change.type === "dimensions" && currentIds.has(change.id) &&
        change.dimensions !== undefined,
    );
    if (!dimensions.length) return;
    setMeasuredById((previous) => {
      let next = previous;
      for (const change of dimensions) {
        const measured = change.dimensions!;
        const old = next[change.id];
        if (old?.width === measured.width && old?.height === measured.height) continue;
        if (next === previous) next = { ...previous };
        next[change.id] = measured;
      }
      return next;
    });
  }, [graph.nodes]);
  return (
    <div
      className="journey-graph h-[560px] min-h-[480px] w-full rounded-lg border border-border bg-surface"
      data-testid="analytics-canvas"
    >
      <ReactFlow
        nodes={nodes}
        onNodesChange={onNodesChange}
        edges={graph.edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesReconnectable={false}
        elementsSelectable={canInvestigate}
        nodesFocusable={canInvestigate}
        edgesFocusable={canInvestigate}
        deleteKeyCode={null}
        zoomOnDoubleClick={false}
        minZoom={0.1}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        onNodeClick={(_, node) => {
          if (!canInvestigate) return;
          if (node.data.role === "entry" && node.data.page)
            select({ kind: "entry_page", page: node.data.page });
          else
            select({
              kind: "outcome",
              state: {
                maturity: "matured",
                reach: node.data.role === "without_reach" ? "not_observed" : "reached",
              },
            });
        }}
        onEdgeClick={(_, edge) => {
          if (canInvestigate && edge.data?.selection) select(edge.data.selection);
        }}
        aria-label={t("Canvas de alcance eventual entre páginas")}
        ariaLabelConfig={{
          "controls.ariaLabel": t("Controles do canvas"),
          "controls.zoomIn.ariaLabel": t("Ampliar"),
          "controls.zoomOut.ariaLabel": t("Reduzir"),
          "controls.fitView.ariaLabel": t("Ajustar à área visível"),
          "minimap.ariaLabel": t("Minimapa da jornada"),
          "node.a11yDescription.default": t(
            "Selecione um nó para investigar seus episódios. Use os controles para ampliar o canvas.",
          ),
          "node.a11yDescription.keyboardDisabled": t("Canvas somente para leitura."),
          "edge.a11yDescription.default": t(
            "Selecione uma relação de alcance para abrir evidências.",
          ),
        }}
      >
        <Background />
        <MiniMap position="bottom-left" style={{ left: 56 }} pannable zoomable />
        <CanvasControls t={t} />
      </ReactFlow>
    </div>
  );
}
