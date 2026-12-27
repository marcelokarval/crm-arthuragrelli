import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import type { Node, NodeChange } from "@xyflow/react";
import { analyticsPageKey } from "@/lib/agrelli/journey/analytics/contract";
import { AnalyticsCanvas } from "./AnalyticsCanvas";
import { syntheticResult } from "./test-fixture";

type FlowProps = {
  nodes: Node[];
  onNodesChange: (changes: NodeChange[]) => void;
  onNodeClick: (event: unknown, node: Node) => void;
};
const flow = vi.hoisted(() => ({ current: null as FlowProps | null }));
vi.mock("@xyflow/react", () => ({
  ReactFlow: (props: FlowProps) => { flow.current = props; return null; },
  Background: () => null,
  Controls: () => null,
  Handle: () => null,
  MiniMap: () => null,
  Position: { Left: "left", Right: "right" },
}));
afterEach(() => { cleanup(); flow.current = null; });
const t = (value: string) => value;
function current() {
  if (!flow.current) throw new Error("Canvas não montado");
  return flow.current;
}
function props() {
  return { result: syntheticResult(), labels: {}, t, locale: "pt-BR",
    selection: null, canInvestigate: true, select: vi.fn() };
}

it("devolve dimensões medidas sem aceitar alterações locais de seleção/posição", () => {
  render(<AnalyticsCanvas {...props()} />);
  const node = current().nodes[0]!;
  act(() => current().onNodesChange([
    { type: "dimensions", id: node.id, dimensions: { width: 256, height: 173 }, setAttributes: true },
    { type: "position", id: node.id, position: { x: 999, y: 999 } },
    { type: "select", id: node.id, selected: true },
    { type: "remove", id: node.id },
  ]));
  const measured = current().nodes.find((value) => value.id === node.id)!;
  expect(measured.measured).toEqual({ width: 256, height: 173 });
  expect(measured.position).toEqual(node.position);
  expect(measured.selected).toBe(false);
  expect(measured.width).toBeUndefined();
  expect(measured.height).toBeUndefined();
  const stableNodes = current().nodes;
  act(() => current().onNodesChange([
    { type: "dimensions", id: node.id, dimensions: { width: 256, height: 173 } },
  ]));
  expect(current().nodes).toBe(stableNodes);
});

it("medidas não congelam resultado, rótulos, idioma, seleção nem callback", () => {
  const initial = props();
  const view = render(<AnalyticsCanvas {...initial} />);
  const entry = current().nodes[0]!;
  act(() => current().onNodesChange([
    { type: "dimensions", id: entry.id, dimensions: { width: 256, height: 160 } },
  ]));
  const source = initial.result.entry_segments[0]!;
  const updated = {
    ...initial.result,
    entry_segments: [{ ...source, counts: { ...source.counts, episodes_total: 27 } }],
  };
  const translate = (value: string) => `es:${value}`;
  const select = vi.fn();
  const selection = { kind: "entry_page" as const, page: source.entry_page };
  view.rerender(<AnalyticsCanvas {...initial} result={updated}
    labels={{ [analyticsPageKey(source.entry_page)]: "Página atual" }}
    t={translate} locale="es" selection={selection} select={select} />);
  const fresh = current().nodes.find((node) => node.id === entry.id)!;
  expect(fresh.measured).toEqual({ width: 256, height: 160 });
  expect(fresh.selected).toBe(true);
  expect(fresh.data).toMatchObject({ label: "Página atual", locale: "es", t: translate,
    counts: { episodes_total: 27 } });
  act(() => current().onNodeClick(null, fresh));
  expect(select).toHaveBeenCalledWith(selection);
  expect(initial.select).not.toHaveBeenCalled();
  act(() => current().onNodesChange([
    { type: "dimensions", id: entry.id, dimensions: { width: 256, height: 219 } },
  ]));
  expect(current().nodes.find((node) => node.id === entry.id)!.measured)
    .toEqual({ width: 256, height: 219 });
  view.rerender(<AnalyticsCanvas {...initial}
    result={{ ...initial.result, entry_segments: [], relations: [] }} />);
  act(() => current().onNodesChange([
    { type: "dimensions", id: entry.id, dimensions: { width: 256, height: 999 } },
  ]));
  expect(current().nodes.some((node) => node.id === entry.id)).toBe(false);
});
