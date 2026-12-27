"use client";
import { useT } from "@/lib/i18n/IdiomaProvider";

import { memo, useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { Badge } from "@/components/ui/badge";
import {
  toJourneyReactFlow,
  type JourneyFlowNode,
} from "@/lib/agrelli/journey/react-flow-mapper";
import type { JourneyReadModel } from "@/lib/agrelli/journey/read-model";

const KIND_LABELS: Record<JourneyFlowNode["data"]["kind"], string> = {
  landing: "Landing",
  page: "Página",
  video: "Vídeo",
  cta: "CTA",
  form: "Formulário",
  application: "Application",
};

const formatPercent = (numerator: number, denominator: number) =>
  denominator === 0 ? "—" : new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 }).format(numerator / denominator);

const JourneyNodeCard = memo(function JourneyNodeCard({ data }: NodeProps<JourneyFlowNode>) {
  const t = useT();
  const metric = data.metric;
  return (
    <article className="w-60 rounded-md border border-border bg-surface p-4 text-left">
      <Handle type="target" position={Position.Left} isConnectable={false} className="opacity-60" />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-text">{data.label}</p>
          <p className="mt-1 text-xs text-text-muted">{t("Grão:")} {metric.grain}</p>
        </div>
        <Badge variant={data.kind === "application" ? "success" : "neutral"}>{t(KIND_LABELS[data.kind])}</Badge>
      </div>
      <div className="mt-4 border-t border-border pt-3">
        <p className="font-mono text-xl font-semibold text-text">{metric.numerator}</p>
        <p className="text-xs text-text-muted">
          {formatPercent(metric.numerator, metric.denominator_eligible)} {t("de")} {metric.denominator_eligible} {t("elegíveis")}
        </p>
        <p className="mt-2 text-xs text-text-muted">
          {t("Cobertura:")} {metric.coverage.observed} {t("observados ·")} {metric.coverage.unknown} {t("desconhecidos ·")} {metric.coverage.excluded} {t("excluídos")}
        </p>
      </div>
      <Handle type="source" position={Position.Right} isConnectable={false} className="opacity-60" />
    </article>
  );
});

const NODE_TYPES = { journey: JourneyNodeCard };

export function JourneyGraph({ model }: { model: JourneyReadModel }) {
  const t = useT();
  const graph = useMemo(() => toJourneyReactFlow(model), [model]);

  return (
    <div className="journey-graph h-[560px] min-h-[480px] w-full overflow-hidden rounded-lg border border-border bg-surface" data-testid="journey-read-only-graph">
      <ReactFlow
        nodes={graph.nodes}
        edges={graph.edges}
        nodeTypes={NODE_TYPES}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag
        zoomOnDoubleClick={false}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        proOptions={{ hideAttribution: true }}
        aria-label={t("Funil de jornada somente para leitura")}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
