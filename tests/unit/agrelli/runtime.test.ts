import { describe, expect, it } from "vitest";
import {
  createRuntimeRegistry,
  type RuntimeObligation,
  type RuntimeRequest,
  type RuntimeRule,
  type RuntimeScope,
  type RuntimeTransport,
} from "@/lib/agent-engine/runtimes/registry";

const request: RuntimeRequest = {
  requestId: "request-a",
  organizationId: "org-a",
  agentId: "agent-a",
  channel: "inbox",
  domain: "attendance",
  purpose: "help",
  agentVersion: "1",
  correlationId: "correlation-a",
  generation: 1,
  scopeKey: "scope-a",
  sessionKey: "synthetic-session-a",
  ownerRef: "operator-a",
  yasmimPrivateHelp: "not_applicable",
};

const yasmim: RuntimeRequest = {
  ...request,
  agentId: "agent-yasmim-a",
  purpose: "private_help",
  yasmimPrivateHelp: "authorized",
};

const text = "O operador perguntou pela Yasmim no caso sintético.";

type TransportTurn = Parameters<RuntimeTransport["admit"]>[0];
type LookupKey = Parameters<RuntimeTransport["lookup"]>[0];
type Evidence = (turn: LookupKey) => unknown;

function rule(runtime: RuntimeRule["runtime"], scope: RuntimeScope): RuntimeRule {
  const { organizationId, agentId, agentVersion, domain, channel, purpose } = scope;
  return {
    organizationId, agentId, agentVersion, domain, channel, purpose,
    runtime, executorId: `executor-${runtime}`, serviceIdentity: `service-${runtime}`,
  };
}

function evidence(turn: LookupKey) {
  const { requestId, correlationId, generation, organizationId, executorId, sessionKey, scopeKey } = turn;
  return {
    agentVersion: turn.agentVersion,
    admission: {
      turn: { requestId, correlationId, generation, organizationId, executorId, sessionKey, scopeKey },
      receiptId: "receipt-a",
      turnId: "turn-a",
    },
  };
}

function expectedOffer(turn: RuntimeRequest, executorId: string) {
  const { agentId, channel, domain, purpose, agentVersion, organizationId, requestId,
    correlationId, generation, scopeKey, sessionKey } = turn;
  return { agentId, channel, domain, purpose, agentVersion, organizationId, requestId,
    correlationId, generation, scopeKey, sessionKey, executorId };
}

function fixture(
  rules: readonly RuntimeRule[],
  options: {
    unavailable?: RuntimeRule["runtime"];
    otherIdentity?: RuntimeRule["runtime"];
    lostReturn?: RuntimeRule["runtime"];
    revokeAfter?: "reserve" | "admit" | "lookup";
    admit?: Evidence;
    lookup?: Evidence;
  } = {},
) {
  const obligations = new Map<string, RuntimeObligation>();
  const admitted: { runtime: RuntimeRule["runtime"]; turn: TransportTurn; text: string }[] = [];
  const lookups: { runtime: RuntimeRule["runtime"]; turn: LookupKey }[] = [];
  let authorized = true;
  const transports = (["native", "hermes", "openchamber_opencode", "openbot"] as const)
    .filter((runtime) => runtime !== options.unavailable)
    .map((runtime): RuntimeTransport => ({
      runtime,
      executorId: `executor-${runtime}`,
      serviceIdentity: runtime === options.otherIdentity ? "other-service" : `service-${runtime}`,
      receiptSource: {
        organizationId: "org-a",
        connectionId: `connection-${runtime}`,
        provider: runtime,
        providerVersion: "controlled-1",
        accountId: "fixture-account",
        resource: "runtime-receipt",
        channel: "inbox",
        direction: "inbound",
        version: "receipt-1",
      },
      async admit(turn, message) {
        if (!obligations.has(JSON.stringify([turn.organizationId, turn.requestId, turn.generation]))) {
          throw new Error("A fixture recebeu oferta sem obrigação registrada");
        }
        admitted.push({ runtime, turn, text: message });
        if (options.revokeAfter === "admit") authorized = false;
        if (runtime === options.lostReturn) throw new Error("Retorno interrompido no transporte controlado");
        return (options.admit ?? evidence)(turn);
      },
      async lookup(turn) {
        lookups.push({ runtime, turn });
        if (options.revokeAfter === "lookup") authorized = false;
        return (options.lookup ?? evidence)(turn);
      },
    }));
  const bindings = {
    rules,
    transports,
    authorize: async () => authorized,
    ledger: {
      async reserve(obligation: RuntimeObligation) {
        const { organizationId, requestId, generation } = obligation.request;
        const key = JSON.stringify([organizationId, requestId, generation]);
        if (obligations.has(key)) return false;
        obligations.set(key, obligation);
        if (options.revokeAfter === "reserve") authorized = false;
        return true;
      },
    },
  };
  return { registry: createRuntimeRegistry(bindings), admitted, lookups, obligations };
}

it("preserva para revisão um pedido para o qual o CRM não configurou executor", async () => {
  const { registry } = fixture([]);

  expect(await registry.dispatch(request, "pedido sintético")).toMatchObject({
    status: "review",
    reason: "no_binding",
  });
});

describe("AC-RUNTIME-1 — rota Hermes", () => {
  it("só oferece ao executor Hermes vinculado e conserva o recibo de sua geração", async () => {
    const { registry, admitted, lookups, obligations } = fixture([rule("hermes", request)]);

    const result = await registry.dispatch(request, text);

    expect(result).toMatchObject({
      status: "admitted", runtime: "hermes", evidence: {
        status: "awaiting_result",
        admission: { turnId: "turn-a", receiptId: "receipt-a" },
        result: null, approval: null, delivery: null,
      },
    });
    expect(admitted).toEqual([{ runtime: "hermes", turn: expectedOffer(request, "executor-hermes"), text }]);
    expect(lookups).toEqual([]);
    expect([...obligations.values()]).toEqual([{ request, decision: {
      status: "selected", runtime: "hermes", executorId: "executor-hermes", serviceIdentity: "service-hermes",
    } }]);
  });

  it.each([
    ["organizationId", "org-b"], ["agentId", "agent-b"], ["channel", "other-channel"],
    ["domain", "other-domain"], ["purpose", "other-purpose"], ["agentVersion", "2"],
  ])("recusa vínculo Hermes de outra dimensão: %s", async (dimension, value) => {
    const { registry, admitted, lookups } = fixture([rule("hermes", request)]);

    expect(await registry.dispatch({ ...request, [dimension]: value }, text)).toEqual({
      status: "review", reason: "no_binding",
    });
    expect(admitted).toEqual([]);
    expect(lookups).toEqual([]);
  });

  it("não oferece à conexão Hermes cuja identidade de serviço diverge", async () => {
    const { registry, admitted, lookups } = fixture([rule("hermes", request)], { otherIdentity: "hermes" });

    expect(await registry.dispatch(request, text)).toEqual({ status: "unavailable", runtime: "hermes" });
    expect(admitted).toEqual([]);
    expect(lookups).toEqual([]);
  });

  it("oferece turno concorrente da mesma geração uma única vez", async () => {
    const { registry, admitted, lookups } = fixture([rule("hermes", request)]);

    expect(await Promise.all([registry.dispatch(request, text), registry.dispatch(request, text)])).toEqual([
      expect.objectContaining({ status: "admitted", runtime: "hermes" }),
      { status: "already_recorded" },
    ]);
    expect(admitted.map(({ runtime }) => runtime)).toEqual(["hermes"]);
    expect(lookups).toEqual([]);
  });
});

describe("AC-RUNTIME-2 — conflito de regras", () => {
  it.each([false, true])("preserva o pedido para revisão sem despacho (ordem inversa: %s)", async (reverse) => {
    const rules = [rule("hermes", request), rule("native", request)];
    const { registry, admitted, lookups, obligations } = fixture(reverse ? rules.reverse() : rules);

    expect(await registry.dispatch(request, text)).toEqual({ status: "review", reason: "conflict" });
    expect([...obligations.values()]).toEqual([{ request, decision: { status: "review", reason: "conflict" } }]);
    expect(admitted).toEqual([]);
    expect(lookups).toEqual([]);
  });

  it("trata dois registros do mesmo vínculo como um único executor", async () => {
    const { registry, admitted } = fixture([rule("hermes", request), rule("hermes", request)]);

    expect(await registry.dispatch(request, text)).toMatchObject({ status: "admitted", runtime: "hermes" });
    expect(admitted.map(({ runtime }) => runtime)).toEqual(["hermes"]);
  });
});

describe("AC-RUNTIME-3 — ajuda privada de Yasmim", () => {
  const rules = (["hermes", "native", "openbot", "openchamber_opencode"] as const)
    .map((runtime) => rule(runtime, yasmim));

  it("oferece somente à rota direta a ajuda autorizada pelo CRM", async () => {
    const { registry, admitted, lookups } = fixture(rules);

    expect(await registry.dispatch(yasmim, text)).toMatchObject({ status: "admitted", runtime: "openchamber_opencode" });
    expect(admitted).toEqual([{
      runtime: "openchamber_opencode", turn: expectedOffer(yasmim, "executor-openchamber_opencode"), text,
    }]);
    expect(lookups).toEqual([]);
  });

  it("suspende a seleção direta indisponível sem oferecer o turno aos demais", async () => {
    const { registry, admitted, lookups } = fixture(rules, { unavailable: "openchamber_opencode" });

    expect(await registry.dispatch(yasmim, text)).toEqual({ status: "unavailable", runtime: "openchamber_opencode" });
    expect(admitted).toEqual([]);
    expect(lookups).toEqual([]);
  });

  it("mantém para revisão a ajuda elegível sem regra direta, mesmo se houver rota Hermes", async () => {
    const { registry, admitted, lookups } = fixture([rule("hermes", yasmim)]);

    expect(await registry.dispatch(yasmim, text)).toEqual({ status: "review", reason: "no_binding" });
    expect(admitted).toEqual([]);
    expect(lookups).toEqual([]);
  });

  it("não encaminha a ajuda privada recusada pelo CRM", async () => {
    const { registry, admitted, lookups } = fixture(rules);

    expect(await registry.dispatch({ ...yasmim, yasmimPrivateHelp: "denied" }, text)).toEqual({ status: "denied" });
    expect(admitted).toEqual([]);
    expect(lookups).toEqual([]);
  });

  it("reconsulta só o vínculo original quando perde o retorno, sem reofertar ou transportar o texto", async () => {
    const { registry, admitted, lookups } = fixture(rules, {
      lostReturn: "openchamber_opencode",
      lookup: (turn) => {
        const found = evidence(turn);
        return {
          ...found,
          result: {
            turn: found.admission.turn, turnId: "turn-a", admissionReceiptId: "receipt-a",
            resultId: "result-a", kind: "private_help", evidenceRef: "evidence-a",
          },
          providerDetail: "não pertence à projeção",
        };
      },
    });

    const result = await registry.dispatch(yasmim, text);

    expect(result).toMatchObject({ status: "admitted", runtime: "openchamber_opencode", evidence: {
      status: "result_recorded",
      result: { resultId: "result-a", kind: "private_help", evidenceRef: "evidence-a" },
      delivery: null,
    } });
    expect(result).not.toHaveProperty("providerDetail");
    expect(admitted.map(({ runtime }) => runtime)).toEqual(["openchamber_opencode"]);
    expect(lookups).toEqual([{
      runtime: "openchamber_opencode", turn: {
        requestId: "request-a", generation: 1, correlationId: "correlation-a", organizationId: "org-a",
        scopeKey: "scope-a", sessionKey: "synthetic-session-a", executorId: "executor-openchamber_opencode",
        agentVersion: "1",
      },
    }]);
    expect(await registry.dispatch(yasmim, text)).toEqual({ status: "already_recorded" });
    expect(admitted).toHaveLength(1);
    expect(lookups).toHaveLength(1);
  });

  it.each([
    ["generation", 2], ["correlationId", "other-correlation"], ["requestId", "other-request"],
    ["sessionKey", "other-session"], ["executorId", "executor-hermes"],
    ["organizationId", "org-b"], ["scopeKey", "other-scope"],
  ])("não confirma a admissão quando a reconsulta diverge em %s", async (dimension, value) => {
    const { registry, admitted, lookups } = fixture(rules, {
      lostReturn: "openchamber_opencode",
      lookup: (turn) => {
        const found = evidence(turn);
        return { ...found, admission: { ...found.admission, turn: { ...found.admission.turn, [dimension]: value } } };
      },
    });

    expect(await registry.dispatch(yasmim, text)).toEqual({
      status: "reconciliation_pending", runtime: "openchamber_opencode",
    });
    expect(admitted.map(({ runtime }) => runtime)).toEqual(["openchamber_opencode"]);
    expect(lookups.map(({ runtime }) => runtime)).toEqual(["openchamber_opencode"]);
  });

  it("não confirma a admissão com outra versão do agente", async () => {
    const { registry, admitted, lookups } = fixture(rules, {
      lostReturn: "openchamber_opencode", lookup: (turn) => ({ ...evidence(turn), agentVersion: "2" }),
    });

    expect(await registry.dispatch(yasmim, text)).toEqual({
      status: "reconciliation_pending", runtime: "openchamber_opencode",
    });
    expect(admitted.map(({ runtime }) => runtime)).toEqual(["openchamber_opencode"]);
    expect(lookups.map(({ runtime }) => runtime)).toEqual(["openchamber_opencode"]);
  });

  it("trata retorno malformado como incerto e consulta somente a mesma conexão", async () => {
    const { registry, admitted, lookups } = fixture(rules, {
      admit: () => ({ agentVersion: "1", turnId: "turn-a" }),
    });

    expect(await registry.dispatch(yasmim, text)).toMatchObject({
      status: "admitted", runtime: "openchamber_opencode",
      evidence: { admission: { turnId: "turn-a", receiptId: "receipt-a" }, result: null },
    });
    expect(admitted.map(({ runtime }) => runtime)).toEqual(["openchamber_opencode"]);
    expect(lookups.map(({ runtime }) => runtime)).toEqual(["openchamber_opencode"]);
  });

  it.each([
    ["reserve", false, false], ["admit", true, false], ["lookup", true, true],
  ] as const)("respeita a revogação da autoridade do CRM após %s", async (revokeAfter, offered, queried) => {
    const { registry, admitted, lookups, obligations } = fixture(rules, {
      revokeAfter, lostReturn: "openchamber_opencode",
    });

    expect(await registry.dispatch(yasmim, text)).toEqual({ status: "denied" });
    expect(admitted.map(({ runtime }) => runtime)).toEqual(offered ? ["openchamber_opencode"] : []);
    expect(lookups.map(({ runtime }) => runtime)).toEqual(queried ? ["openchamber_opencode"] : []);
    expect(obligations.size).toBe(1);
  });
});

describe("AC-RUNTIME-4 — menção fora da ajuda privada", () => {
  it.each([
    ["native", { agentId: "agent-other" }], ["hermes", { agentId: "agent-other" }],
    ["native", { purpose: "administration" }], ["hermes", { purpose: "administration" }],
  ] as const)("mantém %s para o escopo original apesar da menção (%j)", async (runtime, variation) => {
    const other: RuntimeRequest = { ...yasmim, ...variation, yasmimPrivateHelp: "not_applicable" };
    const { registry, admitted, lookups } = fixture([rule(runtime, other), rule("openchamber_opencode", yasmim)]);

    expect(await registry.dispatch(other, text)).toMatchObject({ status: "admitted", runtime });
    expect(admitted).toEqual([{ runtime, turn: expectedOffer(other, `executor-${runtime}`), text }]);
    expect(lookups).toEqual([]);
  });
});
