import { afterEach, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { materializeAnalyticsAnswer } from "@/lib/agent-engine/agent/analytics-contract";
import { SAVED_VIEW_M3_VERSION } from "@/lib/agrelli/journey/saved-views/m3-selection-contract";
import { SAVED_VIEW_CONTRACT_VERSION } from "@/lib/agrelli/journey/saved-views/contract";
import { AnalyticsConversation } from "./AnalyticsConversation";
import type { AnalyticsConversationClient } from "./analytics-conversation-client";
import { syntheticResult, testId } from "./test-fixture";
afterEach(cleanup);
const a = syntheticResult(),
  b = syntheticResult(testId(51));
function history() {
  const answer = materializeAnalyticsAnswer(
    {
      turn_id: testId(40),
      context_run_id: a.run.run_id,
      question: "Pergunta preservada",
      response: {
        status: "answered",
        blocks: [
          {
            kind: "metric",
            run_id: b.run.run_id,
            path: "entry_segment.counts",
            entry_page: b.run.query.entry_pages[0]!,
            metric: "matured_reached",
          },
          { kind: "interpretation", text: "<b>Hipótese textual</b>" },
        ],
      },
      run_refs: [a, b].map((r) => ({ run_id: r.run.run_id, result_digest: r.run.result_digest })),
      evidence_refs: [],
    },
    new Map([a, b].map((r) => [r.run.run_id, r])),
  );
  return {
    run_id: a.run.run_id,
    context_run_id: a.run.run_id,
    turns: [{ question: "Pergunta preservada", answer }],
    context_metadata: {
      runs: [a, b].map((r, i) => ({
        run_id: r.run.run_id,
        funnel_version_id: r.run.query.funnel_version_id,
        configuration_version: "synthetic.v1",
        pages: [...r.run.query.entry_pages, ...r.run.query.target_pages].map((page) => ({
          page,
          label: i ? "Página histórica B" : "Página original A",
          label_status: "catalog" as const,
        })),
      })),
    },
  };
}
function client() {
  return {
    history: vi.fn<AnalyticsConversationClient["history"]>(async () => ({
      ok: true,
      value: history(),
    })),
    issue: vi.fn<AnalyticsConversationClient["issue"]>(async () => ({
      ok: true,
      value: { turn_id: testId(88), context_run_id: a.run.run_id, expires_at: a.run.expires_at },
    })),
    ask: vi.fn<AnalyticsConversationClient["ask"]>(async () => ({
      ok: false,
      code: "provider_failure",
    })),
  };
}
const props = (c: AnalyticsConversationClient) => ({
  client: c,
  context: { run: a.run, configurationVersion: "synthetic.v1" },
  t: (s: string) => s,
  locale: "pt-BR",
});
it("mostra blocos humanos/labels B e texto React, sem fallback answer.text; provider não apaga história", async () => {
  const c = client();
  const view = render(<AnalyticsConversation {...props(c)} />);
  await screen.findByText("Pergunta preservada");
  expect(screen.getByText("<b>Hipótese textual</b>")).toBeInTheDocument();
  expect(view.container.querySelector("b")).toBeNull();
  expect(screen.getAllByText("Página histórica B").length).toBeGreaterThan(0);
  const input = screen.getByRole("textbox", { name: "Pergunte sobre a análise" });
  expect(input).toHaveAttribute("maxlength", "2000");
  fireEvent.change(input, { target: { value: "Outra pergunta livre?" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  await screen.findByText(
    "A IA está indisponível agora. O histórico autorizado permanece disponível.",
  );
  expect(screen.getByText("Pergunta preservada")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente a mesma pergunta" }));
  await waitFor(() => expect(c.ask).toHaveBeenCalledTimes(2));
  expect(c.issue).toHaveBeenCalledTimes(1);
});
it("troca A→B→A de adapter oculta história imediatamente e descarta forbidden atrasado", async () => {
  const c = client(),
    other = client();
  let resolve!: (value: Awaited<ReturnType<AnalyticsConversationClient["history"]>>) => void;
  other.history.mockImplementation(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  const onBlocked = vi.fn();
  const view = render(<AnalyticsConversation {...props(c)} onBlocked={onBlocked} />);
  await screen.findByText("Pergunta preservada");
  view.rerender(<AnalyticsConversation {...props(other)} onBlocked={onBlocked} />);
  expect(screen.queryByText("Pergunta preservada")).toBeNull();
  await waitFor(() => expect(other.history).toHaveBeenCalledTimes(1));
  view.rerender(<AnalyticsConversation {...props(c)} onBlocked={onBlocked} />);
  await act(async () => resolve({ ok: false, code: "forbidden" }));
  await screen.findByText("Pergunta preservada");
  expect(onBlocked).not.toHaveBeenCalled();
});
it("CAS exige reabrir histórico; não apresenta reenvio nem emite automaticamente", async () => {
  const c = client();
  c.ask.mockResolvedValue({ ok: false, code: "conversation_conflict" });
  render(<AnalyticsConversation {...props(c)} />);
  await screen.findByText("Pergunta preservada");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Pergunta" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  fireEvent.click(await screen.findByRole("button", { name: "Reabrir histórico" }));
  await waitFor(() => expect(c.history).toHaveBeenCalledTimes(2));
  expect(c.issue).toHaveBeenCalledTimes(1);
});
it("turno recolhido mantém a pergunta como summary acessível sem label nativo genérico", async () => {
  const c = client(),
    value = history();
  value.turns.push({
    question: "Pergunta atual",
    answer: { ...value.turns[0]!.answer, turn_id: testId(41) },
  });
  c.history.mockResolvedValue({ ok: true, value });
  const view = render(<AnalyticsConversation {...props(c)} />);
  await screen.findByText("Pergunta preservada");
  const turns = view.container.querySelectorAll("details");
  expect(turns).toHaveLength(2);
  expect(turns[0]).not.toHaveAttribute("open");
  expect(turns[0]!.querySelector("summary")).toHaveTextContent("Pergunta preservada");
  expect(turns[1]).toHaveAttribute("open");
  expect(turns[1]!.querySelector("summary")).toHaveTextContent("Pergunta atual");
});
it("exibe proposta M3 apenas após readback do turno e distingue proposta de alteração aplicada", async () => {
  const c = client();
  const before = history();
  const turnId = testId(88);
  const selection = { object_id: testId(89), base_revision: 1 };
  const definition = {
    contract_version: SAVED_VIEW_CONTRACT_VERSION,
    kind: "saved_view" as const,
    name: "Visão original",
    query: a.run.query,
  };
  const answer = { ...before.turns[0]!.answer, turn_id: turnId };
  const after = { ...before, turns: [...before.turns, { question: "Melhore a visão", answer }] };
  c.history.mockResolvedValueOnce({ ok: true, value: before }).mockResolvedValue({ ok: true, value: after });
  c.ask.mockResolvedValue({
    ok: true,
    value: {
      answer,
      context_metadata: before.context_metadata,
      m3: {
        contract_version: SAVED_VIEW_M3_VERSION,
        context_run_id: a.run.run_id,
        turn_id: turnId,
        selection,
        artifacts: [{
          context_run_id: a.run.run_id,
          turn_id: turnId,
          server_call_id: testId(91),
          tool_slot: 0,
          selection,
          artifact: {
            contract_version: SAVED_VIEW_M3_VERSION,
            kind: "proposal",
            persistence: "transient",
            application: "not_applied",
            selection,
            before: { object_id: selection.object_id, revision: 1, definition },
            proposed_definition: { ...definition, name: "Visão proposta" },
            changed_fields: ["name"],
          },
        }],
      },
    },
  });
  render(<AnalyticsConversation {...props(c)} selectedView={{ selection, name: definition.name }} />);
  await screen.findByText("Pergunta preservada");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Melhore a visão" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  await screen.findByText("Proposta de alteração · ainda não aplicada");
  expect(screen.getByText("Visão original → Visão proposta")).toBeInTheDocument();
  expect(screen.queryByText("Visão alterada e confirmada")).toBeNull();
  expect(c.ask.mock.calls[0]?.[4]).toEqual(selection);
});
