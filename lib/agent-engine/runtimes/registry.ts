import { z } from "zod";
import { createSourceAdapter } from "@/lib/integrations/core/adapter";
import type { CapabilityTarget } from "@/lib/integrations/core/contracts";
import { projectAgency, type AgencyRequest, type AgencyTurnKey } from "./contracts";

type Runtime = "native" | "hermes" | "openchamber_opencode" | "openbot";

export interface RuntimeScope {
  readonly organizationId: string;
  readonly agentId: string;
  readonly channel: string;
  readonly domain: string;
  readonly purpose: string;
  readonly agentVersion: string;
}

/** Resolvido no servidor pelo CRM. Texto e metadados externos não compõem este vínculo. */
export interface RuntimeRequest extends RuntimeScope, Omit<AgencyRequest, "executorId" | "organizationId"> {
  readonly yasmimPrivateHelp: "authorized" | "denied" | "not_applicable";
}

interface RuntimeIdentity {
  readonly runtime: Runtime;
  readonly executorId: string;
  readonly serviceIdentity: string;
}

export type RuntimeRule = RuntimeScope & RuntimeIdentity;

type RuntimeOffer = RuntimeScope & AgencyTurnKey;
type ReceiptKey = AgencyTurnKey & Pick<RuntimeScope, "agentVersion">;

export interface RuntimeTransport extends RuntimeIdentity {
  /** Identidade e origem atestadas pelo transporte, fora do DTO de retorno. */
  readonly receiptSource: CapabilityTarget;
  admit(turn: RuntimeOffer, text: string): Promise<unknown>;
  lookup(key: ReceiptKey): Promise<unknown>;
}

type RuntimeReview = { readonly status: "review"; readonly reason: "no_binding" | "conflict" };
type RuntimeSelection = { readonly status: "selected" } & RuntimeIdentity;

export interface RuntimeObligation {
  readonly request: RuntimeRequest;
  readonly decision: RuntimeReview | RuntimeSelection;
}

interface RuntimeLedger {
  /** Registra atomicamente uma vez por organização, pedido e geração; false não autoriza outra oferta. */
  reserve(obligation: RuntimeObligation): Promise<boolean>;
}

interface RuntimeRegistryBindings {
  /** Regras de autoridade equivalente já resolvidas pelo CRM; ordem não define precedência. */
  readonly rules: readonly RuntimeRule[];
  readonly transports: readonly RuntimeTransport[];
  /** Confirma a autoridade atual sobre o vínculo exato; a porta não concede permissões. */
  readonly authorize: (obligation: RuntimeObligation) => Promise<boolean>;
  readonly ledger: RuntimeLedger;
}

const ref = z.string().refine((value) => value.trim().length > 0);
const turnShape = {
  organizationId: ref,
  requestId: ref,
  generation: z.number().int().positive(),
  correlationId: ref,
  scopeKey: ref,
  sessionKey: ref,
};
const requestSchema = z.object({
  ...turnShape,
  agentId: ref,
  channel: ref,
  domain: ref,
  purpose: ref,
  agentVersion: ref,
  ownerRef: ref,
  yasmimPrivateHelp: z.enum(["authorized", "denied", "not_applicable"]),
});
const receivedTurn = z.object({ ...turnShape, executorId: ref });
const receivedResult = z.object({
  turn: receivedTurn,
  turnId: ref,
  admissionReceiptId: ref,
  resultId: ref,
  kind: z.enum(["reply_candidate", "private_help", "operation_proposal", "clarification", "escalation"]),
  evidenceRef: ref,
});
const receiptShape = {
  agentVersion: ref,
  admission: z.object({ turn: receivedTurn, turnId: ref, receiptId: ref }),
  result: z.unknown().optional(),
};

function sameIdentity(left: RuntimeIdentity, right: RuntimeIdentity): boolean {
  return left.runtime === right.runtime && left.executorId === right.executorId
    && left.serviceIdentity === right.serviceIdentity;
}

function selectRuntime(rules: readonly RuntimeRule[], request: RuntimeRequest): RuntimeReview | RuntimeSelection {
  const direct = request.yasmimPrivateHelp === "authorized";
  const matches = rules.filter((rule) => (rule.runtime === "openchamber_opencode") === direct
    && rule.organizationId === request.organizationId
    && rule.agentId === request.agentId
    && rule.channel === request.channel
    && rule.domain === request.domain
    && rule.purpose === request.purpose
    && rule.agentVersion === request.agentVersion);
  const [first] = matches;
  if (!first) return { status: "review", reason: "no_binding" };
  if (matches.some((rule) => !sameIdentity(first, rule))) return { status: "review", reason: "conflict" };

  const { runtime, executorId, serviceIdentity } = first;
  return { status: "selected", runtime, executorId, serviceIdentity };
}

function readEvidence(
  source: CapabilityTarget,
  turn: AgencyRequest & Pick<RuntimeScope, "agentVersion">,
  dto: unknown,
) {
  const translate = createSourceAdapter(source, {
    sourceVersion: source.providerVersion,
    translationVersion: source.version,
    shape: receiptShape,
    map: ({ agentVersion, admission, result }) => ({
      agentVersion, admission, result: receivedResult.safeParse(result).data,
    }),
  });
  const received = translate(dto);
  if (received.status !== "fact" || received.fact.agentVersion !== turn.agentVersion) return null;

  const { admission, result } = received.fact;
  const evidence = projectAgency({ current: turn, admissions: [admission], results: result ? [result] : [] }).current;
  return evidence.admission ? evidence : null;
}

/** Porta interna composta pelo CRM com regras, obrigação e conexões de serviço confiáveis. */
export function createRuntimeRegistry({ rules, transports, authorize, ledger }: RuntimeRegistryBindings) {
  return {
    async dispatch(input: RuntimeRequest, text: string) {
      const parsed = requestSchema.safeParse(input);
      if (!parsed.success || parsed.data.yasmimPrivateHelp === "denied") return { status: "denied" } as const;

      const request = Object.freeze(parsed.data);
      const decision = Object.freeze(selectRuntime(rules, request));
      const obligation = Object.freeze({ request, decision });
      if (!await authorize(obligation)) return { status: "denied" } as const;
      if (!await ledger.reserve(obligation)) return { status: "already_recorded" } as const;
      if (decision.status === "review") return decision;

      const { runtime, executorId } = decision;
      const [transport, duplicate] = transports.filter((connection) => sameIdentity(decision, connection)
        && connection.receiptSource.organizationId === request.organizationId
        && connection.receiptSource.channel === request.channel);
      if (!transport || duplicate) return { status: "unavailable", runtime } as const;
      if (!await authorize(obligation)) return { status: "denied" } as const;

      const { requestId, correlationId, generation, organizationId, scopeKey, sessionKey, agentVersion,
        agentId, channel, domain, purpose, ownerRef } = request;
      const key = Object.freeze({ requestId, correlationId, generation, organizationId, scopeKey,
        sessionKey, agentVersion, executorId });
      const offer = Object.freeze({ ...key, agentId, channel, domain, purpose });
      const turn = { ...key, ownerRef };

      let reply: unknown;
      try {
        reply = await transport.admit(offer, text);
      } catch {
        reply = undefined;
      }
      if (!await authorize(obligation)) return { status: "denied" } as const;

      let evidence = readEvidence(transport.receiptSource, turn, reply);
      if (!evidence) {
        // Sem recibo correlacionado, só a conexão selecionada pode esclarecer o estado.
        try {
          reply = await transport.lookup(key);
        } catch {
          reply = undefined;
        }
        if (!await authorize(obligation)) return { status: "denied" } as const;
        evidence = readEvidence(transport.receiptSource, turn, reply);
      }

      return evidence
        ? { status: "admitted", runtime, evidence } as const
        : { status: "reconciliation_pending", runtime } as const;
    },
  };
}
