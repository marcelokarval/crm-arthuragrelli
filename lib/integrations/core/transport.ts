import type { SourceTranslation } from "./adapter";
import type { CapabilityTarget, ReadPageResult } from "./contracts";

type TransportRequest = { target: CapabilityTarget } & (
  | { method: "GET"; cursor: string | null }
  | { method: "POST"; cursor: null; body: unknown }
);

/** O cliente confiável resolve o destino e faz uma única tentativa, sem redirecionar ou repetir por conta própria. */
export type IntegrationHttpClient = (request: TransportRequest, signal: AbortSignal) => Promise<Response>;

interface TransportOptions {
  client: IntegrationHttpClient;
  /** Tempo decorrido em milissegundos (por exemplo, performance.now). */
  monotonicNow: () => number;
  /** Instante civil UTC em milissegundos (por exemplo, Date.now), só para HTTP-date. */
  utcNow: () => number;
  wait: (ms: number, signal: AbortSignal) => Promise<void>;
  policy: {
    timeoutMs: number;
    windowMs: number;
    maxAttemptsPerWindow: number;
    maxBodyBytes: number;
    maxPages: number;
  };
}

type AdmissionFailure = "deadline_exceeded" | "budget_exhausted" | "rate_limited";
type ResponseFailure = "response_lost" | "http_error" | "body_too_large" | "invalid_body";
type TranslationFailure = "invalid_source_dto" | "translation_failed";
type ReadFailure = AdmissionFailure | ResponseFailure | TranslationFailure |
  "non_progressing_cursor" | "invalid_pagination" | "page_limit";
type ReadResult<Item> = { items: readonly Item[] } & (
  | { complete: true }
  | { complete: false; reason: ReadFailure }
);
type PostResult<Fact> =
  | { status: "not_sent"; reason: AdmissionFailure }
  | { status: "uncertain"; reason: ResponseFailure | TranslationFailure | "deadline_exceeded" | "rate_limited" }
  | { status: "responded"; translation: Extract<SourceTranslation<Fact>, { status: "fact" }> };

type Translate<Fact> = (dto: unknown) => SourceTranslation<Fact>;
type Exchange =
  | { status: "dto"; dto: unknown }
  | { status: "limited"; announced: boolean }
  | { status: "failed"; reason: ResponseFailure | "deadline_exceeded" };

interface AccountWindow {
  attempts: number[];
  retryAt: number;
}

interface Deadline {
  signal: AbortSignal;
  expiresAt: number;
  expired: () => boolean;
}

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// RFC 9110 §5.6.7: IMF-fixdate, RFC 850 e asctime. As três formas são UTC.
const imfDate = /^(?<weekday>[A-Za-z]{3}), (?<day>\d{2}) (?<month>[A-Za-z]{3}) (?<year>\d{4}) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) GMT$/;
const rfc850Date = /^(?<weekday>[A-Za-z]{6,9}), (?<day>\d{2})-(?<month>[A-Za-z]{3})-(?<year>\d{2}) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) GMT$/;
const asctimeDate = /^(?<weekday>[A-Za-z]{3}) (?<month>[A-Za-z]{3}) (?<day>\d{2}| \d) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) (?<year>\d{4})$/;

function parseHttpDate(header: string, receivedUtc: number): number | undefined {
  const fields = (imfDate.exec(header) ?? rfc850Date.exec(header) ?? asctimeDate.exec(header))?.groups;
  if (!fields?.year || !fields.month) return undefined;
  const weekday = weekdays.findIndex((name) => fields.weekday === name || fields.weekday === name.slice(0, 3));
  const month = months.indexOf(fields.month);
  const day = Number(fields.day);
  const hour = Number(fields.hour);
  const minute = Number(fields.minute);
  const second = Number(fields.second);
  if (weekday < 0 || month < 0 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 60) {
    return undefined;
  }

  let year = Number(fields.year);
  if (fields.year.length === 2) {
    const received = new Date(receivedUtc);
    const lastFutureYear = received.getUTCFullYear() + 50;
    year += Math.floor(lastFutureYear / 100) * 100;
    // Compara mês/dia/horário em um ano bissexto comum, inclusive na fronteira dos 50 anos.
    const observedPosition = Date.UTC(2000, received.getUTCMonth(), received.getUTCDate(),
      received.getUTCHours(), received.getUTCMinutes(), received.getUTCSeconds(), received.getUTCMilliseconds());
    const announcedPosition = Date.UTC(2000, month, day, hour, minute, second);
    if (year > lastFutureYear || (year === lastFutureYear && announcedPosition > observedPosition)) year -= 100;
  }

  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  date.setUTCHours(hour, minute, Math.min(second, 59));
  // Date normaliza 30 de fevereiro e aceita anos 00–99 com semântica própria em Date.UTC.
  if (date.getUTCMonth() !== month || date.getUTCDate() !== day || date.getUTCDay() !== weekday) return undefined;
  if (second !== 60) return date.getTime();

  // Um segundo intercalar positivo no fim do mês ocupa a fronteira POSIX seguinte.
  const nextSecond = date.getTime() + 1000;
  if (hour === 23 && minute === 59 && new Date(nextSecond).getUTCDate() === 1) return nextSecond;
  return undefined;
}

function retryDelayMs(header: string | null, utcNow: () => number): number | undefined {
  if (!header) return undefined;
  if (/^\d+$/.test(header)) return Number(header) * 1000;
  const receivedUtc = utcNow();
  const announcedUtc = parseHttpDate(header, receivedUtc);
  return announcedUtc === undefined ? undefined : Math.max(0, announcedUtc - receivedUtc);
}

function discard(body: Response["body"]) {
  void body?.cancel().catch(() => undefined);
}

async function readDto(response: Response, maxBodyBytes: number, deadline: Deadline): Promise<Exchange> {
  const body = response.body;
  if (body === null) {
    return response.status === 204 ? { status: "dto", dto: null } : { status: "failed", reason: "invalid_body" };
  }
  if (response.bodyUsed || body.locked) return { status: "failed", reason: "invalid_body" };

  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let finished = false;
  function cancel() {
    if (finished) return;
    finished = true;
    void reader.cancel().catch(() => undefined);
  }
  deadline.signal.addEventListener("abort", cancel, { once: true });
  try {
    let bytes = 0;
    let text = "";
    while (!deadline.expired()) {
      const chunk = await reader.read().catch(() => undefined);
      if (deadline.expired()) break;
      if (!chunk) return { status: "failed", reason: "response_lost" };
      if (chunk.done) {
        finished = true;
        const dto: unknown = JSON.parse(text + decoder.decode());
        return { status: "dto", dto };
      }
      bytes += chunk.value.byteLength;
      if (bytes > maxBodyBytes) return { status: "failed", reason: "body_too_large" };
      text += decoder.decode(chunk.value, { stream: true });
    }
    return { status: "failed", reason: "deadline_exceeded" };
  } catch {
    return { status: "failed", reason: "invalid_body" };
  } finally {
    deadline.signal.removeEventListener("abort", cancel);
    cancel();
    reader.releaseLock();
  }
}

function translateDto<Fact>(translate: Translate<Fact>, dto: unknown) {
  try {
    return translate(dto);
  } catch {
    return { status: "failed", reason: "translation_failed" } as const;
  }
}

/** Composição interna: alvo e adapter provêm do mesmo vínculo já autorizado. */
export function createIntegrationTransport({ client, monotonicNow, utcNow, wait, policy }: TransportOptions) {
  const { timeoutMs, windowMs, maxAttemptsPerWindow, maxBodyBytes, maxPages } = policy;
  if ([timeoutMs, windowMs, maxAttemptsPerWindow, maxBodyBytes, maxPages].some((value) => !Number.isSafeInteger(value) || value < 1) ||
      timeoutMs > 2_147_483_647) {
    throw new RangeError("Os limites de transporte devem ser explícitos e positivos, com prazo suportado pelo temporizador.");
  }

  const windows = new Map<string, AccountWindow>();
  function accountWindow({ organizationId, provider, accountId }: CapabilityTarget) {
    const key = JSON.stringify([organizationId, provider, accountId]);
    let window = windows.get(key);
    if (!window) {
      window = { attempts: [], retryAt: Number.NEGATIVE_INFINITY };
      windows.set(key, window);
    }
    return window;
  }

  function reserveAttempt(window: AccountWindow, at: number) {
    let expiredCount = 0;
    for (const attemptedAt of window.attempts) {
      if (attemptedAt > at - windowMs) break;
      expiredCount++;
    }
    if (expiredCount > 0) window.attempts.splice(0, expiredCount);
    if (window.attempts.length >= maxAttemptsPerWindow) return false;
    // Sem await entre a decisão e a reserva: chamadas concorrentes gastam o mesmo orçamento.
    window.attempts.push(at);
    return true;
  }

  async function withinDeadline<Result>(operation: (deadline: Deadline) => Promise<Result>, onTimeout: () => Result) {
    const controller = new AbortController();
    const expiresAt = monotonicNow() + timeoutMs;
    const deadline = {
      signal: controller.signal,
      expiresAt,
      expired: () => controller.signal.aborted || monotonicNow() >= expiresAt,
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<Result>((resolve) => {
      timer = setTimeout(() => {
        controller.abort();
        resolve(onTimeout());
      }, timeoutMs);
    });
    try {
      return await Promise.race([operation(deadline), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function exchange(request: TransportRequest, window: AccountWindow, deadline: Deadline): Promise<Exchange> {
    let response: Response;
    try {
      response = await client(request, deadline.signal);
    } catch {
      return { status: "failed", reason: deadline.expired() ? "deadline_exceeded" : "response_lost" };
    }
    if (deadline.expired()) {
      discard(response.body);
      return { status: "failed", reason: "deadline_exceeded" };
    }
    if (response.ok) return readDto(response, maxBodyBytes, deadline);

    if (response.status === 429 || response.status === 503) {
      const receivedAt = monotonicNow();
      const delay = retryDelayMs(response.headers.get("retry-after"), utcNow);
      if (delay !== undefined) {
        const retryAt = Math.min(receivedAt + delay, Number.MAX_SAFE_INTEGER);
        window.retryAt = Math.max(window.retryAt, retryAt);
      }
      discard(response.body);
      if (delay !== undefined || response.status === 429) return { status: "limited", announced: delay !== undefined };
    } else {
      discard(response.body);
    }
    return { status: "failed", reason: "http_error" };
  }

  async function readAttempt(target: CapabilityTarget, cursor: string | null, window: AccountWindow, deadline: Deadline) {
    for (;;) {
      const at = monotonicNow();
      if (deadline.expired()) return { status: "failed", reason: "deadline_exceeded" } as const;
      const retryAt = window.retryAt;
      if (retryAt > at) {
        if (retryAt >= deadline.expiresAt) return { status: "failed", reason: "deadline_exceeded" } as const;
        try {
          // Temporizadores podem truncar frações. O saldo submilissegundo ainda deve ceder um tick.
          await wait(Math.max(1, retryAt - at), deadline.signal);
        } catch {
          return { status: "failed", reason: deadline.expired() ? "deadline_exceeded" : "rate_limited" } as const;
        }
        // Sem progresso, repetir a mesma espera pode ocupar o laço. Com progresso,
        // releia o limite da conta e o prazo do pedido antes de reservar a tentativa.
        if (monotonicNow() <= at) return { status: "failed", reason: "rate_limited" } as const;
        continue;
      }
      if (!reserveAttempt(window, at)) return { status: "failed", reason: "budget_exhausted" } as const;

      const response = await exchange({ target, method: "GET", cursor }, window, deadline);
      if (response.status !== "limited") return response;
      if (!response.announced) return { status: "failed", reason: "rate_limited" } as const;
    }
  }

  return {
    readPages<Item>(requestedTarget: CapabilityTarget, translate: Translate<ReadPageResult<Item>>): Promise<ReadResult<Item>> {
      const target = Object.freeze({ ...requestedTarget });
      const window = accountWindow(target);
      const items: Item[] = [];
      const incomplete = (reason: ReadFailure): ReadResult<Item> => ({ complete: false, items, reason });
      return withinDeadline<ReadResult<Item>>(async (deadline) => {
        const seen = new Set<string>();
        let cursor: string | null = null;
        for (let page = 0; page < maxPages; page++) {
          const response = await readAttempt(target, cursor, window, deadline);
          if (deadline.expired()) return incomplete("deadline_exceeded");
          if (response.status === "failed") return incomplete(response.reason);

          const translated = translateDto(translate, response.dto);
          if (deadline.expired()) return incomplete("deadline_exceeded");
          if (translated.status !== "fact") return incomplete(translated.reason);
          const { items: nextItems, nextCursor, complete } = translated.fact;
          if (complete !== (nextCursor === null) || nextCursor === "") return incomplete("invalid_pagination");
          if (nextCursor !== null && seen.has(nextCursor)) return incomplete("non_progressing_cursor");
          for (const item of nextItems) items.push(item);
          if (nextCursor === null) return { complete: true, items };
          seen.add(nextCursor);
          cursor = nextCursor;
        }
        return incomplete("page_limit");
      }, () => incomplete("deadline_exceeded"));
    },

    post<Fact>(requestedTarget: CapabilityTarget, body: unknown, translate: Translate<Fact>): Promise<PostResult<Fact>> {
      const target = Object.freeze({ ...requestedTarget });
      const window = accountWindow(target);
      let dispatched = false;
      const timedOut = (): PostResult<Fact> => ({
        status: dispatched ? "uncertain" : "not_sent",
        reason: "deadline_exceeded",
      });
      return withinDeadline<PostResult<Fact>>(async (deadline) => {
        const at = monotonicNow();
        if (deadline.expired()) return timedOut();
        if (window.retryAt > at) return { status: "not_sent", reason: "rate_limited" };
        if (!reserveAttempt(window, at)) return { status: "not_sent", reason: "budget_exhausted" };

        dispatched = true;
        const response = await exchange({ target, method: "POST", cursor: null, body }, window, deadline);
        if (deadline.expired()) return timedOut();
        if (response.status === "limited") return { status: "uncertain", reason: "rate_limited" };
        if (response.status === "failed") return { status: "uncertain", reason: response.reason };
        const translation = translateDto(translate, response.dto);
        if (deadline.expired()) return timedOut();
        if (translation.status !== "fact") return { status: "uncertain", reason: translation.reason };
        return { status: "responded", translation };
      }, timedOut);
    },
  };
}
