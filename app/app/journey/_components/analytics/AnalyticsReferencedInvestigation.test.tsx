import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, act } from "@testing-library/react";
import { materializeAnalyticsAnswer } from "@/lib/agent-engine/agent/analytics-contract";
import {
  AnalyticsReferencedInvestigation,
  type ReferencedInvestigationActions,
} from "./AnalyticsReferencedInvestigation";
import { syntheticEvidence, syntheticResult, testId } from "./test-fixture";
afterEach(cleanup);
const a = syntheticResult(),
  b = syntheticResult(testId(51));
const reference = { run_id: b.run.run_id, selection: { kind: "all" as const } };
function value() {
  return {
    reference,
    answer: materializeAnalyticsAnswer(
      {
        turn_id: testId(40),
        context_run_id: a.run.run_id,
        question: "Pergunta",
        response: { status: "answered", blocks: [{ kind: "evidence", ...reference }] },
        run_refs: [a, b].map((r) => ({ run_id: r.run.run_id, result_digest: r.run.result_digest })),
        evidence_refs: [reference],
      },
      new Map([a, b].map((r) => [r.run.run_id, r])),
    ),
    metadata: {
      runs: [a, b].map((r, i) => ({
        run_id: r.run.run_id,
        funnel_version_id: r.run.query.funnel_version_id,
        configuration_version: "synthetic.v1",
        pages: [...r.run.query.entry_pages, ...r.run.query.target_pages].map((page) => ({
          page,
          label: i ? "Alvo B" : "Alvo A",
          label_status: "catalog" as const,
        })),
      })),
    },
  };
}
function actions() {
  return {
    readRun: vi.fn<ReferencedInvestigationActions["readRun"]>(async () => ({ ok: true, value: b })),
    evidence: vi.fn<ReferencedInvestigationActions["evidence"]>(async (request) => ({
      ok: true,
      value: {
        ...syntheticEvidence(b, request.selection),
        next_cursor: request.cursor ? null : "synthetic_cursor",
        cursor_expires_at: request.cursor ? null : b.run.expires_at,
      },
    })),
    facts: vi.fn<ReferencedInvestigationActions["facts"]>(async () => ({
      ok: false,
      code: "unavailable",
    })),
  };
}
const props = (c: ReferencedInvestigationActions) => ({
  value: value(),
  actions: c,
  t: (s: string) => s,
  locale: "pt-BR",
  onBlocked: vi.fn(),
  onReturn: vi.fn(async () => {}),
});
it("reautoriza B e pagina com run/cursor B, mantendo retorno delegado a A", async () => {
  const c = actions(),
    p = props(c);
  render(<AnalyticsReferencedInvestigation {...p} />);
  const next = await screen.findByRole("button", { name: "Próxima página de evidências" });
  expect(c.readRun.mock.calls[0]![0]).toBe(b.run.run_id);
  expect(c.evidence.mock.calls[0]![1]).toEqual(b.run);
  fireEvent.click(next);
  await waitFor(() => expect(c.evidence).toHaveBeenCalledTimes(2));
  expect(c.readRun).toHaveBeenCalledTimes(2);
  expect(c.evidence.mock.calls[1]![0]).toMatchObject({
    run_id: b.run.run_id,
    cursor: "synthetic_cursor",
  });
  fireEvent.click(screen.getByRole("button", { name: new RegExp(testId(20)) }));
  fireEvent.click(screen.getByRole("button", { name: "Abrir fatos retidos do episódio" }));
  await waitFor(() => expect(c.facts).toHaveBeenCalledTimes(1));
  expect(c.facts.mock.calls[0]![0].run_id).toBe(b.run.run_id);
  expect(c.facts.mock.calls[0]![1]).toEqual(b.run);
  fireEvent.click(screen.getByRole("button", { name: "Voltar à análise original" }));
  await waitFor(() => expect(p.onReturn).toHaveBeenCalledTimes(1));
});
it.each(["forbidden", "run_expired"] as const)(
  "read B %s invalida dependência sem buscar evidência",
  async (code) => {
    const c = actions();
    c.readRun.mockResolvedValue({ ok: false, code });
    const p = props(c);
    render(<AnalyticsReferencedInvestigation {...p} />);
    await waitFor(() => expect(p.onBlocked).toHaveBeenCalledWith(code));
    expect(c.evidence).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "Investigator" })).toBeNull();
  },
);
it("não aceita digest alterado nem denied atrasado após troca de adaptador", async () => {
  const c = actions();
  c.readRun.mockResolvedValue({
    ok: true,
    value: { ...b, run: { ...b.run, result_digest: "f".repeat(64) } },
  });
  const p = props(c);
  const view = render(<AnalyticsReferencedInvestigation {...p} />);
  await screen.findByText("Não foi possível carregar a evidência.");
  expect(c.evidence).not.toHaveBeenCalled();
  let resolve!: (value: Awaited<ReturnType<ReferencedInvestigationActions["readRun"]>>) => void;
  const pending = actions();
  pending.readRun.mockImplementation(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  view.rerender(<AnalyticsReferencedInvestigation {...p} actions={pending} />);
  await waitFor(() => expect(pending.readRun).toHaveBeenCalledTimes(1));
  view.rerender(<AnalyticsReferencedInvestigation {...p} actions={actions()} />);
  await act(async () => resolve({ ok: false, code: "forbidden" }));
  await screen.findByRole("region", { name: "Investigator" });
  expect(p.onBlocked).not.toHaveBeenCalled();
});
it("fatos B not_found fecham evidência e proveniência com um único callback", async () => {
  const c = actions();
  c.facts.mockResolvedValue({ ok: false, code: "not_found" });
  const p = props(c);
  render(<AnalyticsReferencedInvestigation {...p} />);
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(testId(20)) }));
  expect(screen.getByText("Proveniência da evidência")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Abrir fatos retidos do episódio" }));
  await waitFor(() => expect(p.onBlocked).toHaveBeenCalledTimes(1));
  expect(p.onBlocked).toHaveBeenCalledWith("run_expired");
  expect(screen.queryByRole("region", { name: "Investigator" })).toBeNull();
  expect(screen.queryByRole("region", { name: "Fatos retidos do episódio" })).toBeNull();
  expect(screen.queryByText("Proveniência da evidência")).toBeNull();
  expect(screen.queryByText("Alvo B")).toBeNull();
  expect(screen.getByText("A evidência não está mais disponível.")).toBeInTheDocument();
  expect(c.facts.mock.calls[0]![1]).toEqual(b.run);
});
