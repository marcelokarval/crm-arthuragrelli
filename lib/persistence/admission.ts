import { performance } from "node:perf_hooks";
import type { DataResult, RequestContext } from "./contracts/database";
import { DataServiceError } from "./contracts/errors";

export type AdmissionClass = "analysis" | "message";
type Refusal = Extract<DataResult, { status: "refused" }>["code"];
type Limit = Readonly<{ running: number; runningPerOrg: number; waiting: number; waitingPerOrg: number }>;
type Rule = Readonly<{ workClass: AdmissionClass; fits: (input: unknown) => boolean }>;

export type AdmissionEvent = Readonly<{
  state: "arrived" | "queued" | "started" | "refused" | "finished";
  requestId: string;
  organizationId: string;
  workClass: AdmissionClass;
  at: number;
  waiting: number;
  oldestWaitingMs: number;
}>;

export type AdmissionOptions = Readonly<{
  catalog: Readonly<Record<string, Rule>>;
  limits: Readonly<Record<AdmissionClass, Limit>>;
  authorize: (operation: string, input: unknown, scope: RequestContext) => boolean;
  now?: () => number;
  observe?: (event: AdmissionEvent) => void;
}>;

type Entry = {
  organizationId: string;
  deadlineMs: number;
  queuedAt: number;
  ready: (reserved: boolean) => void;
};

function lane(limit: Limit) {
  if (![limit.running, limit.runningPerOrg].every((value) => Number.isSafeInteger(value) && value > 0) ||
      ![limit.waiting, limit.waitingPerOrg].every((value) => Number.isSafeInteger(value) && value >= 0)) {
    throw new DataServiceError("invalid_config");
  }
  return { limit: { ...limit }, active: 0, byOrg: new Map<string, number>(), queue: [] as Entry[] };
}

type Lane = ReturnType<typeof lane>;

function hasSlot(lane: Lane, organizationId: string) {
  return lane.active < lane.limit.running && (lane.byOrg.get(organizationId) ?? 0) < lane.limit.runningPerOrg;
}

function reserve(lane: Lane, organizationId: string) {
  lane.active++;
  lane.byOrg.set(organizationId, (lane.byOrg.get(organizationId) ?? 0) + 1);
}

// Componente interno do bind: somente a DataPort fornece a operação validada e o contexto.
export function createAdmission(options: AdmissionOptions) {
  const catalog = new Map(Object.entries(options.catalog).map(([operation, rule]) => [operation, { ...rule }]));
  const lanes = { analysis: lane(options.limits.analysis), message: lane(options.limits.message) };
  const now = options.now ?? Date.now;

  function emit(state: AdmissionEvent["state"], workClass: AdmissionClass, scope: RequestContext) {
    if (!options.observe) return;
    const at = performance.now();
    const queues = Object.values(lanes).map(({ queue }) => queue);
    const oldest = Math.min(at, ...queues.map((queue) => queue[0]?.queuedAt ?? at));
    try {
      options.observe({ state, workClass, requestId: scope.requestId, organizationId: scope.organizationId,
        at, waiting: queues.reduce((count, queue) => count + queue.length, 0), oldestWaitingMs: at - oldest });
    } catch { /* Observação não controla autorização, execução nem liberação de slot. */ }
  }

  function drain(current: Lane) {
    const instant = now();
    for (let index = 0; index < current.queue.length;) {
      const entry = current.queue[index]!;
      if (entry.deadlineMs <= instant) {
        current.queue.splice(index, 1);
        entry.ready(false);
      } else if (hasSlot(current, entry.organizationId)) {
        current.queue.splice(index, 1);
        reserve(current, entry.organizationId);
        entry.ready(true);
      } else index++;
    }
  }

  function access(operation: string, input: unknown, scope: RequestContext): Refusal | undefined {
    if (now() >= scope.deadlineMs) return "unavailable";
    try {
      return options.authorize(operation, input, scope) === true ? undefined : "denied";
    } catch { return "denied"; }
  }

  return {
    async execute(operation: string, input: unknown, context: RequestContext, work: () => Promise<DataResult>): Promise<DataResult> {
      const scope = Object.freeze({ ...context });
      const { organizationId, requestId, deadlineMs } = scope;
      const rule = catalog.get(operation);
      if (!rule) return { status: "refused", code: "invalid", requestId };
      const { workClass } = rule;
      const current = lanes[workClass];
      function refuse(code: Refusal): DataResult {
        emit("refused", workClass, scope);
        return { status: "refused", code, requestId };
      }

      emit("arrived", workClass, scope);
      const rejected = access(operation, input, scope);
      if (rejected) return refuse(rejected);
      if (!rule.fits(input)) return refuse("invalid");

      drain(current);
      if (hasSlot(current, organizationId)) reserve(current, organizationId);
      else {
        const pendingForOrg = current.queue.filter((entry) => entry.organizationId === organizationId).length;
        if (current.queue.length >= current.limit.waiting || pendingForOrg >= current.limit.waitingPerOrg) {
          return refuse("unavailable");
        }
        const gate = Promise.withResolvers<boolean>();
        current.queue.push({ organizationId, deadlineMs, queuedAt: performance.now(), ready: gate.resolve });
        emit("queued", workClass, scope);
        // Só entrega a reserva. A autorização e o trabalho continuam no contexto da própria chamada.
        if (!await gate.promise) return refuse("unavailable");
      }

      let started = false;
      try {
        const refusedAtDispatch = access(operation, input, scope);
        if (refusedAtDispatch) return refuse(refusedAtDispatch);
        started = true;
        emit("started", workClass, scope);
        // O prazo do chamador não participa desta espera: SQL pode continuar ativo.
        return await work();
      } finally {
        current.active--;
        const remaining = current.byOrg.get(organizationId)! - 1;
        if (remaining) current.byOrg.set(organizationId, remaining);
        else current.byOrg.delete(organizationId);
        if (started) emit("finished", workClass, scope);
        drain(current);
      }
    },
  };
}
