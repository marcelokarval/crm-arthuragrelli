"use client";
import { useT } from "@/lib/i18n/IdiomaProvider";
import { Background, Controls, ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { PersistedJourneyModel } from "@/lib/agrelli/journey/persisted-read-model";
export function ObservedJourneyGraph({ pages, transitions }: { pages: PersistedJourneyModel["pages"]; transitions: PersistedJourneyModel["transitions"] }) {
  const t = useT();
  const nodes = pages.map((page, index) => ({
    id: page.id,
    position: { x: (index % 3) * 300, y: Math.floor(index / 3) * 150 },
    data: {
      label: (
        <div className="text-left break-words text-sm">
          <strong>{page.path}</strong>
          <p>{page.observations} {t("observações de página")}</p>
        </div>
      ),
    },
    style: {
      width: 250,
      background: "var(--color-surface, var(--surface))",
      color: "var(--color-text, var(--text))",
      borderColor: "var(--color-border, var(--border))",
    },
  }));
  const edges = transitions.map((edge) => ({
    ...edge,
    label: String(edge.count),
    animated: false,
  }));
  return (
    <div
      className="journey-graph h-[480px] min-h-[480px] w-full shrink-0 rounded-lg border border-border bg-surface"
      data-testid="journey-read-only-graph"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        zoomOnDoubleClick={false}
        fitView
        aria-label={t("Páginas e transições observadas, somente leitura")}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
