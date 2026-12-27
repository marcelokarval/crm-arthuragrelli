// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createSourceAdapter } from "@/lib/integrations/core/adapter";
import type { CapabilityTarget } from "@/lib/integrations/core/contracts";
import { createIntegrationTransport, type IntegrationHttpClient } from "@/lib/integrations/core/transport";

const epoch = Date.UTC(2026, 0, 1);
const accountA = {
  organizationId: "org-a", connectionId: "conn-a", provider: "fixture", providerVersion: "1",
  accountId: "account-a", resource: "events", channel: "fixture", direction: "inbound", version: "1",
} as const satisfies CapabilityTarget;
const accountB = { ...accountA, accountId: "account-b", connectionId: "conn-b" };
const policy = { timeoutMs: 5_000, windowMs: 10_000, maxAttemptsPerWindow: 2, maxBodyBytes: 128, maxPages: 3 };

function pageAdapter(target: CapabilityTarget) {
  const map = vi.fn(({ records, next, finished }: {
    records: { id: string }[]; next: string | null; finished: boolean;
  }) => ({ items: records, nextCursor: next, complete: finished }));
  const translate = vi.fn(createSourceAdapter(target, {
    sourceVersion: "fixture-dto-1", translationVersion: "fixture-map-1",
    shape: {
      records: z.array(z.object({ id: z.string() })),
      next: z.string().nullable(),
      finished: z.boolean(),
    },
    map,
  }));
  return { map, translate };
}

function page(id: string, next: string | null = null, finished = next === null) {
  return Response.json({ records: [{ id, ignored: "fixture" }], next, finished });
}

function limited(retryAfter: string, status = 429) {
  return new Response(null, { status, headers: { "Retry-After": retryAfter } });
}

function fixture(
  send: IntegrationHttpClient,
  overrides: Partial<typeof policy> = {},
  timing: { monotonicNow?: () => number; wait?: (ms: number, signal: AbortSignal) => Promise<void> } = {},
) {
  let utcOffset = 0;
  const monotonicNow = timing.monotonicNow ?? (() => Date.now() - epoch);
  const utcNow = () => Date.now() + utcOffset;
  const setUtcNow = (value: number) => { utcOffset = value - Date.now(); };
  const arrivals: { account: string; organization: string; provider: string; at: number; method: string; cursor: string | null }[] = [];
  const client: IntegrationHttpClient = (request, signal) => {
    arrivals.push({ account: request.target.accountId, organization: request.target.organizationId,
      provider: request.target.provider, at: monotonicNow(), method: request.method, cursor: request.cursor });
    return send(request, signal);
  };
  const wait = vi.fn(timing.wait ?? ((ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, ms);
    function cancel() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
  })));
  const transport = createIntegrationTransport({ client, wait, utcNow, monotonicNow, policy: { ...policy, ...overrides } });
  return { transport, arrivals, wait, setUtcNow };
}

function fractionalTiming() {
  let fraction = 0.25;
  return {
    monotonicNow: () => Date.now() - epoch + fraction,
    wait: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, Math.trunc(ms))),
    limitedResponse: () => new Response(new ReadableStream<Uint8Array>({
      cancel() { fraction = 0.75; },
    }), { status: 429, headers: { "Retry-After": "2" } }),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(epoch);
});

afterEach(() => vi.useRealTimers());

describe("BR-HTTP", () => {
  it("AC-HTTP-1 aguarda o prazo de A, deixa B progredir e compartilha o orçamento da janela de A entre chamadas", async () => {
    let callsA = 0;
    const { transport, arrivals, wait } = fixture(async ({ target }) => {
      if (target.accountId === accountB.accountId) return page("b");
      return ++callsA === 1 ? limited("2") : page("a");
    });
    const readA = transport.readPages(accountA, pageAdapter(accountA).translate);
    await vi.advanceTimersByTimeAsync(0);
    expect.soft(await transport.readPages(accountB, pageAdapter(accountB).translate)).toEqual({
      complete: true, items: [{ id: "b" }],
    });
    await vi.advanceTimersByTimeAsync(1_999);
    expect.soft(arrivals.map(({ account, at }) => [account, at])).toEqual([["account-a", 0], ["account-b", 0]]);
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(await readA).toEqual({ complete: true, items: [{ id: "a" }] });
    const alternateConnection = { ...accountA, connectionId: "conn-a-other", providerVersion: "2" };
    expect.soft(await transport.readPages(alternateConnection, pageAdapter(alternateConnection).translate)).toEqual({
      complete: false, items: [], reason: "budget_exhausted",
    });
    expect.soft(wait).toHaveBeenCalledTimes(1);
    expect.soft(arrivals.map(({ account, at }) => [account, at])).toEqual([
      ["account-a", 0], ["account-b", 0], ["account-a", 2_000],
    ]);
    await vi.advanceTimersByTimeAsync(8_000);
    expect(await transport.readPages(accountA, pageAdapter(accountA).translate)).toEqual({
      complete: true, items: [{ id: "a" }],
    });
  });

  it("AC-HTTP-1 mantém a janela anunciada em HTTP-date para a própria conta, inclusive após expirar o primeiro pedido", async () => {
    const sameIdInAnotherOrg = { ...accountA, organizationId: "org-b" };
    const { transport, arrivals, wait } = fixture(async ({ target }) => {
      if (target.organizationId === "org-a" && Date.now() === epoch) {
        return limited("Thu, 01 Jan 2026 00:00:06 GMT", 503);
      }
      return page(target.organizationId);
    });
    expect.soft(await transport.readPages(accountA, pageAdapter(accountA).translate)).toEqual({
      complete: false, items: [], reason: "deadline_exceeded",
    });
    expect.soft(await transport.readPages(sameIdInAnotherOrg, pageAdapter(sameIdInAnotherOrg).translate)).toEqual({
      complete: true, items: [{ id: "org-b" }],
    });
    expect.soft(wait).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2_000);
    const nextRead = transport.readPages(accountA, pageAdapter(accountA).translate);
    await vi.advanceTimersByTimeAsync(3_999);
    expect.soft(arrivals.map(({ organization, at }) => [organization, at])).toEqual([["org-a", 0], ["org-b", 0]]);
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(await nextRead).toEqual({ complete: true, items: [{ id: "org-a" }] });
    expect(arrivals.map(({ organization, at }) => [organization, at])).toEqual([
      ["org-a", 0], ["org-b", 0], ["org-a", 6_000],
    ]);
  });

  it("AC-HTTP-1 encerra no prazo durante o corpo e não traduz nem avança quando o stream atrasa", async () => {
    const { transport, arrivals } = fixture(async () => new Response(body), { timeoutMs: 20 });
    const cancel = vi.fn();
    let streamController: ReadableStreamDefaultController<Uint8Array> | undefined;
    const body = new ReadableStream<Uint8Array>({
      start(controller) { streamController = controller; },
      cancel,
    });
    const { translate, map } = pageAdapter(accountA);
    let result;
    const pending = transport.readPages(accountA, translate).then((value) => { result = value; });
    await vi.advanceTimersByTimeAsync(20);
    expect.soft(result).toEqual({ complete: false, items: [], reason: "deadline_exceeded" });
    expect.soft(cancel).toHaveBeenCalledTimes(1);
    expect.soft(translate).not.toHaveBeenCalled();
    expect.soft(map).not.toHaveBeenCalled();
    expect(arrivals).toHaveLength(1);
    // Fecha também sob a pré-imagem que deixa o corpo pendente após o prazo.
    if (result === undefined) streamController?.close();
    await pending;
  });

  it("AC-HTTP-1 mede bytes do stream antes do adapter mesmo sem tamanho declarado confiável", async () => {
    const text = new TextEncoder().encode('{"records":[{"id":"ação"}],"next":null,"finished":true}');
    const cancel = vi.fn();
    const { transport } = fixture(async ({ target }) => {
      return new Response(new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(text.subarray(0, 21));
          controller.enqueue(text.subarray(21));
          if (target.accountId === accountA.accountId) {
            controller.enqueue(new Uint8Array([32]));
            controller.enqueue(new Uint8Array([32]));
          }
          controller.close();
        },
        cancel,
      }), { headers: { "Content-Length": "1" } });
    }, { maxBodyBytes: text.byteLength });
    const adapterA = pageAdapter(accountA);
    expect.soft(await transport.readPages(accountA, adapterA.translate)).toEqual({
      complete: false, items: [], reason: "body_too_large",
    });
    expect.soft(cancel).toHaveBeenCalledTimes(1);
    expect.soft(adapterA.translate).not.toHaveBeenCalled();
    expect.soft(adapterA.map).not.toHaveBeenCalled();
    const adapterB = pageAdapter(accountB);
    expect(await transport.readPages(accountB, adapterB.translate)).toEqual({
      complete: true, items: [{ id: "ação" }],
    });
    expect(adapterB.translate.mock.results[0]?.value).toMatchObject({
      status: "fact", provenance: { accountId: "account-b", translationVersion: "fixture-map-1" },
    });
  });

  it("AC-HTTP-1 percorre páginas pelo cursor opaco e só confirma o término explícito", async () => {
    const { transport, arrivals } = fixture(async ({ cursor }) => cursor === null ? page("one", "opaque-two") : page("two"));
    const { translate, map } = pageAdapter(accountA);
    expect(await transport.readPages(accountA, translate)).toEqual({
      complete: true, items: [{ id: "one" }, { id: "two" }],
    });
    expect(arrivals.map(({ cursor }) => cursor)).toEqual([null, "opaque-two"]);
    expect(map.mock.calls.map(([dto]) => dto.records)).toEqual([[{ id: "one" }], [{ id: "two" }]]);
  });

  it.each([
    ["cursor repetido", () => page("discard", "opaque-two"), "non_progressing_cursor"],
    ["término contraditório", () => page("discard", "opaque-three", true), "invalid_pagination"],
    ["continuação faltante", () => page("discard", null, false), "invalid_pagination"],
    ["interrupção HTTP", () => new Response(null, { status: 502 }), "http_error"],
    ["DTO inválido", () => Response.json({ records: [], next: null }), "invalid_source_dto"],
  ] as const)("AC-HTTP-1 mantém somente o prefixo confirmado: %s", async (_case, interrupted, reason) => {
    const { transport, arrivals } = fixture(async ({ cursor }) => cursor === null ? page("one", "opaque-two") : interrupted());
    const { translate } = pageAdapter(accountA);
    expect(await transport.readPages(accountA, translate)).toEqual({ complete: false, items: [{ id: "one" }], reason });
    expect(arrivals.map(({ cursor }) => cursor)).toEqual([null, "opaque-two"]);
  });

  it("AC-HTTP-1 limita páginas da coleta independentemente do orçamento disponível", async () => {
    const { transport, arrivals } = fixture(async () => page("one", "opaque-two"), { maxPages: 1 });
    expect(await transport.readPages(accountA, pageAdapter(accountA).translate)).toEqual({
      complete: false, items: [{ id: "one" }], reason: "page_limit",
    });
    expect(arrivals.map(({ cursor }) => cursor)).toEqual([null]);
  });

  it("AC-HTTP-1 detecta ciclo mesmo quando o cursor volta a uma página anterior à atual", async () => {
    const { transport, arrivals } = fixture(async ({ cursor }) => {
      if (cursor === null) return page("one", "cursor-a");
      if (cursor === "cursor-a") return page("two", "cursor-b");
      return page("discard", "cursor-a");
    }, { maxAttemptsPerWindow: 4, maxPages: 4 });
    expect(await transport.readPages(accountA, pageAdapter(accountA).translate)).toEqual({
      complete: false, items: [{ id: "one" }, { id: "two" }], reason: "non_progressing_cursor",
    });
    expect(arrivals.map(({ cursor }) => cursor)).toEqual([null, "cursor-a", "cursor-b"]);
  });

  it("AC-HTTP-1 reserva o orçamento antes do I/O para chamadas concorrentes da mesma conta", async () => {
    let release: () => void = () => {};
    const blocked = new Promise<void>((resolve) => { release = resolve; });
    const { transport, arrivals } = fixture(async ({ target }) => {
      if (target.accountId === accountA.accountId && arrivals.length === 1) await blocked;
      return page(target.accountId);
    }, { maxAttemptsPerWindow: 1 });
    const translateA = pageAdapter(accountA).translate;
    const first = transport.readPages(accountA, translateA);
    expect.soft(await transport.readPages(accountA, translateA)).toEqual({
      complete: false, items: [], reason: "budget_exhausted",
    });
    expect.soft(await transport.readPages(accountB, pageAdapter(accountB).translate)).toEqual({
      complete: true, items: [{ id: "account-b" }],
    });
    release();
    expect(await first).toEqual({ complete: true, items: [{ id: "account-a" }] });
    expect(arrivals.map(({ account }) => account)).toEqual(["account-a", "account-b"]);
  });

  it("AC-HTTP-1 não inventa espera sem Retry-After válido nem repete erro HTTP comum", async () => {
    const { transport, arrivals, wait } = fixture(async ({ target }) => target.accountId === accountA.accountId
      ? limited(" ") : new Response(null, { status: 403 }));
    expect.soft(await transport.readPages(accountA, pageAdapter(accountA).translate)).toEqual({
      complete: false, items: [], reason: "rate_limited",
    });
    expect.soft(await transport.readPages(accountB, pageAdapter(accountB).translate)).toEqual({
      complete: false, items: [], reason: "http_error",
    });
    expect(wait).not.toHaveBeenCalled();
    expect(arrivals).toHaveLength(2);
  });

  it.each([
    ["RFC 850", 429, "Thursday, 01-Jan-26 00:00:02 GMT"],
    ["RFC 850", 503, "Thursday, 01-Jan-26 00:00:02 GMT"],
    ["asctime", 429, "Thu Jan  1 00:00:02 2026"],
    ["asctime", 503, "Thu Jan  1 00:00:02 2026"],
  ] as const)("AC-HTTP-1 R1 data %s em %d bloqueia apenas A até o instante anunciado", async (_format, status, header) => {
    let firstA = true;
    const { transport, arrivals } = fixture(async ({ target }) => {
      if (target.accountId === accountB.accountId) return page("b");
      if (!firstA) return page("a");
      firstA = false;
      return limited(header, status);
    }, { maxAttemptsPerWindow: 3 });
    const translateA = pageAdapter(accountA).translate;
    const readA = transport.readPages(accountA, translateA);
    await vi.advanceTimersByTimeAsync(500);
    const anotherA = transport.readPages(accountA, translateA);
    expect.soft(await transport.readPages(accountB, pageAdapter(accountB).translate)).toEqual({
      complete: true, items: [{ id: "b" }],
    });
    const arrivalTimes = () => arrivals.map(({ account, at }) => [account, at]);
    await vi.advanceTimersByTimeAsync(1_499);
    expect.soft(arrivalTimes()).toEqual([["account-a", 0], ["account-b", 500]]);
    await vi.advanceTimersByTimeAsync(1);
    for (const result of await Promise.all([readA, anotherA])) {
      expect.soft(result).toEqual({ complete: true, items: [{ id: "a" }] });
    }
    expect(arrivalTimes()).toEqual([["account-a", 0], ["account-b", 500], ["account-a", 2_000], ["account-a", 2_000]]);
  });

  it.each([
    ["exatamente 50 anos no futuro", "Wednesday, 01-Jan-76 00:00:00 GMT", "deadline_exceeded"],
    ["mais de 50 anos no futuro", "Thursday, 01-Jan-76 00:00:01 GMT", "complete"],
  ] as const)("AC-HTTP-1 R1 data resolve o ano abreviado em relação ao recebimento: %s", async (_case, header, outcome) => {
    let count = 0;
    const { transport, arrivals, wait } = fixture(async () => ++count === 1 ? limited(header) : page("a"));
    const result = await transport.readPages(accountA, pageAdapter(accountA).translate);
    const completes = outcome === "complete";
    expect.soft(result).toEqual(completes
      ? { complete: true, items: [{ id: "a" }] }
      : { complete: false, items: [], reason: outcome });
    expect.soft(wait).not.toHaveBeenCalled();
    expect(arrivals.map(({ at }) => at)).toEqual(completes ? [0, 0] : [0]);
  });

  it("AC-HTTP-1 R1 data resolve o próximo século sem corte fixo do ano abreviado", async () => {
    let count = 0;
    const { transport, arrivals, setUtcNow } = fixture(async () => ++count === 1
      ? limited("Friday, 01-Jan-00 00:00:01 GMT", 503) : page("a"));
    setUtcNow(Date.UTC(2099, 11, 31, 23, 59, 59));
    const pending = transport.readPages(accountA, pageAdapter(accountA).translate);
    await vi.advanceTimersByTimeAsync(1_999);
    expect.soft(arrivals.map(({ at }) => at)).toEqual([0]);
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(await pending).toEqual({ complete: true, items: [{ id: "a" }] });
    expect(arrivals.map(({ at }) => at)).toEqual([0, 2_000]);
  });

  it("AC-HTTP-1 R1 data representa um segundo intercalar UTC na fronteira POSIX seguinte", async () => {
    let count = 0;
    const { transport, arrivals, setUtcNow } = fixture(async () => ++count === 1
      ? limited("Sat, 31 Dec 2016 23:59:60 GMT") : page("a"));
    setUtcNow(Date.UTC(2016, 11, 31, 23, 59, 59));
    const pending = transport.readPages(accountA, pageAdapter(accountA).translate);
    await vi.advanceTimersByTimeAsync(999);
    expect.soft(arrivals.map(({ at }) => at)).toEqual([0]);
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(await pending).toEqual({ complete: true, items: [{ id: "a" }] });
    expect(arrivals.map(({ at }) => at)).toEqual([0, 1_000]);
  });

  it.each([
    ["ISO fora da gramática", "2026-01-01T00:00:02Z"],
    ["dia da semana divergente", "Fri Jan  1 00:00:02 2026"],
    ["data inexistente", "Monday, 30-Feb-26 00:00:02 GMT"],
    ["hora fora da faixa", "Thu Jan  1 24:00:00 2026"],
    ["segundo intercalar fora da fronteira", "Thu, 01 Jan 2026 00:00:60 GMT"],
    ["espaçamento asctime incorreto", "Thu Jan 1 00:00:02 2026"],
  ])("AC-HTTP-1 R1 data inválida não cria espera: %s", async (_case, header) => {
    let count = 0;
    const { transport, arrivals, wait } = fixture(async () => ++count === 1 ? limited(header) : page("a"));
    const translate = pageAdapter(accountA).translate;
    const rejected = transport.readPages(accountA, translate);
    await vi.advanceTimersByTimeAsync(5_000);
    expect.soft(await rejected).toEqual({ complete: false, items: [], reason: "rate_limited" });
    expect.soft(arrivals.map(({ at }) => at)).toEqual([0]);
    expect.soft(wait).not.toHaveBeenCalled();
  });

  it.each([["avanço", 86_400_000], ["retrocesso", -86_400_000]] as const)(
    "AC-HTTP-1 R1 relógio civil em %s não altera Retry-After em segundos", async (_direction, jump) => {
      let count = 0;
      const { transport, arrivals, setUtcNow } = fixture(async ({ target }) => {
        if (target.accountId === accountB.accountId) return page("b");
        return ++count === 1 ? limited("2") : page("a");
      }, { maxAttemptsPerWindow: 3 });
      const translateA = pageAdapter(accountA).translate;
      const readA = transport.readPages(accountA, translateA);
      await vi.advanceTimersByTimeAsync(500);
      setUtcNow(epoch + 500 + jump);
      const anotherA = transport.readPages(accountA, translateA);
      expect.soft(await transport.readPages(accountB, pageAdapter(accountB).translate)).toEqual({
        complete: true, items: [{ id: "b" }],
      });
      const aTimes = () => arrivals.filter(({ account }) => account === accountA.accountId).map(({ at }) => at);
      await vi.advanceTimersByTimeAsync(1_499);
      expect.soft(aTimes()).toEqual([0]);
      await vi.advanceTimersByTimeAsync(1);
      for (const result of await Promise.all([readA, anotherA])) {
        expect.soft(result).toEqual({ complete: true, items: [{ id: "a" }] });
      }
      expect(aTimes()).toEqual([0, 2_000, 2_000]);
    },
  );

  it("AC-HTTP-1 R1 relógio converte a data absoluta no recebimento e mantém o atraso após correção civil", async () => {
    let count = 0;
    const { transport, arrivals, wait, setUtcNow } = fixture(async ({ target }) => {
      if (target.accountId === accountB.accountId) return page("b");
      if (++count !== 1) return page("a");
      await new Promise<void>((resolve) => setTimeout(resolve, 500));
      return limited("Thu, 01 Jan 2026 00:00:02 GMT", 503);
    });
    const readA = transport.readPages(accountA, pageAdapter(accountA).translate);
    setUtcNow(epoch + 1_000);
    await vi.advanceTimersByTimeAsync(500);
    expect.soft(wait.mock.calls.map(([ms]) => ms)).toEqual([500]);
    setUtcNow(epoch - 86_400_000);
    expect.soft(await transport.readPages(accountB, pageAdapter(accountB).translate)).toEqual({
      complete: true, items: [{ id: "b" }],
    });
    await vi.advanceTimersByTimeAsync(499);
    expect.soft(arrivals.map(({ account, at }) => [account, at])).toEqual([["account-a", 0], ["account-b", 500]]);
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(await readA).toEqual({ complete: true, items: [{ id: "a" }] });
    expect(arrivals.map(({ account, at }) => [account, at])).toEqual([["account-a", 0], ["account-b", 500], ["account-a", 1_000]]);
  });

  it("AC-HTTP-1 R1 relógio civil não apaga tentativas recentes nem retém a janela após o limite", async () => {
    const { transport, arrivals, setUtcNow } = fixture(async () => page("a"), { maxAttemptsPerWindow: 1 });
    const translate = pageAdapter(accountA).translate;
    expect(await transport.readPages(accountA, translate)).toEqual({ complete: true, items: [{ id: "a" }] });
    setUtcNow(epoch + 86_400_000);
    expect.soft(await transport.readPages(accountA, translate)).toEqual({ complete: false, items: [], reason: "budget_exhausted" });
    await vi.advanceTimersByTimeAsync(9_999);
    expect.soft(await transport.readPages(accountA, translate)).toEqual({ complete: false, items: [], reason: "budget_exhausted" });
    setUtcNow(epoch - 86_400_000);
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(await transport.readPages(accountA, translate)).toEqual({ complete: true, items: [{ id: "a" }] });
    expect(arrivals.map(({ at }) => at)).toEqual([0, 10_000]);
  });

  it("AC-HTTP-1 R1 relógio mantém o prazo total da coleta e o prefixo sob saltos civis", async () => {
    const cancel = vi.fn();
    const { transport, arrivals, setUtcNow } = fixture(async ({ cursor }) => {
      await new Promise<void>((resolve) => setTimeout(resolve, cursor === null ? 10 : 15));
      return cursor === null ? page("one", "cursor-two") : new Response(new ReadableStream({ cancel }));
    }, { timeoutMs: 20 });
    const { translate } = pageAdapter(accountA);
    let result;
    const pending = transport.readPages(accountA, translate).then((value) => { result = value; });
    setUtcNow(epoch + 86_400_000);
    await vi.advanceTimersByTimeAsync(10);
    expect.soft(result).toBeUndefined();
    expect.soft(arrivals.map(({ at, cursor }) => [at, cursor])).toEqual([[0, null], [10, "cursor-two"]]);
    setUtcNow(epoch - 86_400_000);
    await vi.advanceTimersByTimeAsync(9);
    expect.soft(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(result).toEqual({ complete: false, items: [{ id: "one" }], reason: "deadline_exceeded" });
    await vi.advanceTimersByTimeAsync(5);
    expect.soft(translate).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
    await pending;
  });

  it("AC-HTTP-1 R1 controle de fornecedor separa a mesma organização, conexão e ID de conta", async () => {
    const otherProvider = { ...accountA, provider: "fixture-other" };
    const { transport, arrivals } = fixture(async ({ target }) => target.provider === accountA.provider
      ? limited("2") : page("other-provider"), { maxAttemptsPerWindow: 1 });
    const limitedA = transport.readPages(accountA, pageAdapter(accountA).translate);
    await vi.advanceTimersByTimeAsync(0);
    let earlyResult;
    const readOther = transport.readPages(otherProvider, pageAdapter(otherProvider).translate).then((value) => { earlyResult = value; });
    await vi.advanceTimersByTimeAsync(0);
    expect.soft(earlyResult).toEqual({ complete: true, items: [{ id: "other-provider" }] });
    expect.soft(arrivals.map(({ provider, at }) => [provider, at])).toEqual([["fixture", 0], ["fixture-other", 0]]);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(await limitedA).toEqual({ complete: false, items: [], reason: "budget_exhausted" });
    await readOther;
  });

  it("AC-HTTP-1 R2 espera o saldo fracionário e retoma A uma vez sem bloquear B", async () => {
    const timing = fractionalTiming();
    let attemptsA = 0;
    const { transport, arrivals, wait } = fixture(async ({ target }) => {
      if (target.accountId === accountB.accountId) return page("b");
      return ++attemptsA === 1 ? timing.limitedResponse() : page("a");
    }, {}, timing);
    const translateA = pageAdapter(accountA).translate;
    const readA = transport.readPages(accountA, translateA);
    await vi.advanceTimersByTimeAsync(0);
    expect.soft(await transport.readPages(accountB, pageAdapter(accountB).translate)).toEqual({
      complete: true, items: [{ id: "b" }],
    });
    const arrivalTimes = () => arrivals.map(({ account, at }) => [account, at]);
    await vi.advanceTimersByTimeAsync(1_999);
    expect.soft(arrivalTimes()).toEqual([["account-a", 0.25], ["account-b", 0.75]]);
    expect.soft(wait.mock.calls.map(([ms]) => ms)).toEqual([1_999.5, 1]);
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(await readA).toEqual({ complete: true, items: [{ id: "a" }] });
    expect.soft(arrivalTimes()).toEqual([["account-a", 0.25], ["account-b", 0.75], ["account-a", 2_000.75]]);
    expect.soft(await transport.readPages(accountA, translateA)).toEqual({ complete: false, items: [], reason: "budget_exhausted" });
    expect(attemptsA).toBe(2);
  });

  it.each([
    [5_000, { complete: true, items: [{ id: "a" }] }, [0.25, 0.25, 4_000.75]],
    [3_000, { complete: false, items: [], reason: "deadline_exceeded" }, [0.25, 0.25]],
  ] as const)("AC-HTTP-1 R2 reavalia a espera atualizada da conta sob prazo de %d ms", async (timeoutMs, expected, times) => {
    const timing = fractionalTiming();
    let reads = 0;
    const { transport, arrivals, wait } = fixture(async ({ method }) => {
      if (method === "POST") {
        await new Promise<void>((resolve) => setTimeout(resolve, 1_000));
        return limited("3", 503);
      }
      return ++reads === 1 ? timing.limitedResponse() : page("a");
    }, { maxAttemptsPerWindow: 3, timeoutMs }, timing);
    const translate = pageAdapter(accountA).translate;
    // Resposta concorrente do mesmo vínculo pode estender a espera do GET em curso.
    const post = transport.post(accountA, { action: "fixture" }, translate);
    const read = transport.readPages(accountA, translate);
    await vi.advanceTimersByTimeAsync(3_999);
    expect.soft(arrivals.map(({ at }) => at)).toEqual([0.25, 0.25]);
    expect.soft(await post).toEqual({ status: "uncertain", reason: "rate_limited" });
    await vi.advanceTimersByTimeAsync(1);
    expect.soft(await read).toEqual(expected);
    expect.soft(arrivals.map(({ at }) => at)).toEqual(times);
    expect(wait.mock.calls.map(([ms]) => ms)).toEqual(timeoutMs === 5_000 ? [1_999.5, 2_001] : [1_999.5]);
  });

  it("AC-HTTP-1 R2 encerra uma espera que resolve sem avanço monotônico", async () => {
    let wakes = 0;
    const { transport, arrivals, wait } = fixture(async () => limited("2"), {}, {
      wait: async () => {
        if (++wakes > 1) throw new Error("fixture: laço sem avanço");
      },
    });
    expect(await transport.readPages(accountA, pageAdapter(accountA).translate)).toEqual({
      complete: false, items: [], reason: "rate_limited",
    });
    expect(wait).toHaveBeenCalledTimes(1);
    expect(arrivals.map(({ at }) => at)).toEqual([0]);
  });

  it("AC-HTTP-2 perde a resposta após efeito sintético e conserva uma única tentativa na conta original", async () => {
    const { transport, arrivals, wait } = fixture(async ({ target, method }) => {
      if (method === "GET") return page("control");
      effects.push(target.accountId);
      throw new Error("fixture-lost-response-private-marker");
    });
    const effects: string[] = [];
    const { translate } = pageAdapter(accountA);
    expect.soft(await transport.post(accountA, { action: "fixture" }, translate)).toEqual({
      status: "uncertain", reason: "response_lost",
    });
    expect.soft(translate).not.toHaveBeenCalled();
    expect.soft(wait).not.toHaveBeenCalled();
    expect.soft(effects).toEqual(["account-a"]);
    expect.soft(arrivals.map(({ account, method }) => [account, method])).toEqual([["account-a", "POST"]]);
    expect(await transport.readPages(accountB, pageAdapter(accountB).translate)).toEqual({
      complete: true, items: [{ id: "control" }],
    });
  });

  it("AC-HTTP-2 um POST respondido traduz uma vez com o mesmo cliente e não presume recibo de negócio", async () => {
    const { transport, arrivals, wait } = fixture(async () => page("posted"));
    const { translate } = pageAdapter(accountA);
    expect(await transport.post(accountA, { action: "fixture" }, translate)).toMatchObject({
      status: "responded", translation: { status: "fact", fact: { items: [{ id: "posted" }] } },
    });
    expect(translate).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
    expect(arrivals.map(({ account, method }) => [account, method])).toEqual([["account-a", "POST"]]);
  });

  it("AC-HTTP-2 um POST fora do orçamento é barrado antes do despacho e não é efeito incerto", async () => {
    const { transport, arrivals, wait } = fixture(async () => page("control"), { maxAttemptsPerWindow: 1 });
    const { translate } = pageAdapter(accountA);
    expect(await transport.readPages(accountA, translate)).toEqual({ complete: true, items: [{ id: "control" }] });
    translate.mockClear();
    expect.soft(await transport.post(accountA, { action: "fixture" }, translate)).toEqual({
      status: "not_sent", reason: "budget_exhausted",
    });
    expect.soft(translate).not.toHaveBeenCalled();
    expect.soft(wait).not.toHaveBeenCalled();
    expect(arrivals.map(({ account, method }) => [account, method])).toEqual([["account-a", "GET"]]);
  });

  it("AC-HTTP-2 o corpo inacessível depois do despacho conserva incerteza sem expor o erro do stream", async () => {
    const response = page("fixture-private-body");
    const reader = response.body?.getReader();
    const { transport, arrivals, wait } = fixture(async () => response);
    const { translate } = pageAdapter(accountA);
    try {
      const outcome = transport.post(accountA, { action: "fixture" }, translate);
      await expect(outcome).resolves.toEqual({ status: "uncertain", reason: "invalid_body" });
      expect(translate).not.toHaveBeenCalled();
      expect(wait).not.toHaveBeenCalled();
      expect(arrivals.map(({ method }) => method)).toEqual(["POST"]);
    } finally {
      reader?.releaseLock();
      await response.body?.cancel();
    }
  });

  it("AC-HTTP-2 se o prazo vence após o despacho, ignora a resposta atrasada e não faz novo POST", async () => {
    const cancel = vi.fn();
    const { transport, arrivals, wait } = fixture(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 80));
      return new Response(new ReadableStream<Uint8Array>({ cancel }));
    }, { timeoutMs: 20 });
    const { translate } = pageAdapter(accountA);
    let result;
    const pending = transport.post(accountA, { action: "fixture" }, translate).then((value) => { result = value; });
    await vi.advanceTimersByTimeAsync(20);
    expect.soft(result).toEqual({ status: "uncertain", reason: "deadline_exceeded" });
    await vi.advanceTimersByTimeAsync(60);
    if (result !== undefined) await pending;
    expect.soft(cancel).toHaveBeenCalledTimes(1);
    expect.soft(translate).not.toHaveBeenCalled();
    expect.soft(wait).not.toHaveBeenCalled();
    expect(arrivals.map(({ method }) => method)).toEqual(["POST"]);
  });
});
