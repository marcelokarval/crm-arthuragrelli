import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useAnalyticsConversation } from "./analytics-conversation";
import type {
  AnalyticsConversationClient,
  AnalyticsConversationHistory,
  AnalyticsConversationResponse,
} from "./analytics-conversation-client";
import { syntheticResult, testId } from "./test-fixture";
afterEach(cleanup);
const a = syntheticResult();
const context = { run: a.run, configurationVersion: "synthetic.v1" };
const empty: AnalyticsConversationHistory = {
  run_id: a.run.run_id,
  context_run_id: a.run.run_id,
  turns: [],
  context_metadata: { runs: [] },
};
function client() {
  return {
    history: vi.fn<AnalyticsConversationClient["history"]>(async () => ({
      ok: true,
      value: empty,
    })),
    issue: vi.fn<AnalyticsConversationClient["issue"]>(async () => ({
      ok: true,
      value: { turn_id: testId(77), context_run_id: a.run.run_id, expires_at: a.run.expires_at },
    })),
    ask: vi.fn<AnalyticsConversationClient["ask"]>(async () => ({
      ok: false,
      code: "provider_failure",
    })),
  };
}
it("history funciona sem provider; retry conserva reserva e pergunta depois de provider failure", async () => {
  const c = client();
  const { result } = renderHook(() => useAnalyticsConversation({ context, client: c }));
  await waitFor(() => expect(result.current.status).toBe("ready"));
  await act(() => result.current.send("Pergunta livre"));
  expect(result.current.history).toEqual(empty);
  expect(result.current.error).toBe("provider_failure");
  await act(() => result.current.retry());
  expect(c.issue).toHaveBeenCalledTimes(1);
  expect(c.ask.mock.calls.map((call) => call.slice(1, 3))).toEqual([
    [testId(77), "Pergunta livre"],
    [testId(77), "Pergunta livre"],
  ]);
  await act(() => result.current.send("Diferente"));
  expect(c.ask).toHaveBeenCalledTimes(2);
});
it("retry mantém a seleção congelada na emissão mesmo após trocar a visão aberta", async () => {
  const c = client();
  const first = { selection: { object_id: testId(81), base_revision: 2 }, name: "Visão A" };
  const second = { selection: { object_id: testId(82), base_revision: 4 }, name: "Visão B" };
  const { result, rerender } = renderHook(
    ({ selectedView }) => useAnalyticsConversation({ context, client: c, selectedView }),
    { initialProps: { selectedView: first } },
  );
  await waitFor(() => expect(result.current.status).toBe("ready"));
  await act(() => result.current.send("Compare as páginas"));
  rerender({ selectedView: second });
  await act(() => result.current.retry());
  expect(c.issue).toHaveBeenCalledOnce();
  expect(c.ask.mock.calls.map((call) => call[4])).toEqual([first.selection, first.selection]);
});
it("issue sem recibo exige recuperação humana e nunca repete emissão automaticamente", async () => {
  const c = client();
  c.issue.mockRejectedValue(new DOMException("aborted", "AbortError"));
  const { result } = renderHook(() => useAnalyticsConversation({ context, client: c }));
  await waitFor(() => expect(result.current.status).toBe("ready"));
  await act(() => result.current.send("Pergunta livre"));
  expect(result.current.status).toBe("uncertain");
  await act(() => result.current.send("Outra pergunta"));
  await act(() => result.current.retry());
  expect(c.issue).toHaveBeenCalledTimes(1);
  expect(c.ask).not.toHaveBeenCalled();
  await act(() => result.current.reload());
  expect(result.current.status).toBe("ready");
  expect(c.issue).toHaveBeenCalledTimes(1);
});
it.each(["forbidden", "run_expired", "conversation_conflict"] as const)(
  "ask %s invalida o estado apropriado",
  async (code) => {
    const c = client();
    c.ask.mockResolvedValue({ ok: false, code });
    const onBlocked = vi.fn();
    const { result } = renderHook(() =>
      useAnalyticsConversation({ context, client: c, onBlocked }),
    );
    await waitFor(() => expect(result.current.status).toBe("ready"));
    await act(() => result.current.send("Pergunta"));
    expect(result.current.status).toBe(code === "conversation_conflict" ? "conflict" : code);
    if (code !== "conversation_conflict") {
      expect(result.current.history).toBeNull();
      expect(onBlocked).toHaveBeenCalledWith(code);
    } else {
      expect(result.current.history).toEqual(empty);
      expect(onBlocked).not.toHaveBeenCalled();
    }
    await act(() => result.current.retry());
    expect(c.ask).toHaveBeenCalledTimes(1);
  },
);
it("namespace novo descarta success e forbidden atrasados do anterior", async () => {
  for (const response of [
    { ok: true as const, value: empty },
    { ok: false as const, code: "forbidden" as const },
  ]) {
    const c = client();
    let resolve!: (value: AnalyticsConversationResponse<AnalyticsConversationHistory>) => void;
    c.history.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const onBlocked = vi.fn();
    const { result, rerender, unmount } = renderHook(
      ({ scope }) => useAnalyticsConversation({ context: scope, client: c, onBlocked }),
      { initialProps: { scope: context } },
    );
    await waitFor(() => expect(c.history).toHaveBeenCalledTimes(1));
    const other = { ...context, run: { ...a.run, organization_id: testId(90) } };
    rerender({ scope: other });
    await act(async () => resolve(response));
    expect(onBlocked).not.toHaveBeenCalled();
    expect(result.current.history?.turns).toEqual([]);
    unmount();
  }
});
