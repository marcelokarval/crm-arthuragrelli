export interface AgencyTurnKey {
  readonly requestId: string;
  readonly generation: number;
  readonly correlationId: string;
  readonly organizationId: string;
  /** Vínculo opaco do escopo autorizado, incluindo audiência e finalidade. */
  readonly scopeKey: string;
  readonly executorId: string;
  readonly sessionKey: string;
}

export interface AgencyRequest extends AgencyTurnKey {
  readonly ownerRef: string;
}

export interface AgencyAdmission {
  readonly turn: AgencyTurnKey;
  readonly turnId: string;
  readonly receiptId: string;
}

export interface AgencyResult {
  readonly turn: AgencyTurnKey;
  readonly turnId: string;
  readonly admissionReceiptId: string;
  readonly resultId: string;
  readonly kind: "reply_candidate" | "private_help" | "operation_proposal" | "clarification" | "escalation";
  /** Referência imutável à versão do conteúdo, sem incorporar texto ou payload. */
  readonly evidenceRef: string;
}

interface ResultBinding {
  readonly turn: AgencyTurnKey;
  readonly resultId: string;
  readonly resultEvidenceRef: string;
}

/** Decisão já validada e registrada pelo CRM para uma versão exata do resultado. */
export interface AgencyApproval extends ResultBinding {
  readonly approvalId: string;
  readonly approverRef: string;
}

/** Recibo de efeito já confirmado pelo escritor autorizado da rota. */
export interface AgencyDelivery extends ResultBinding {
  readonly approvalId: string | null;
  readonly receiptId: string;
  readonly evidenceRef: string;
}

export interface AgencyProjectionInput {
  readonly current: AgencyRequest;
  readonly previous?: readonly AgencyRequest[];
  readonly admissions?: readonly AgencyAdmission[];
  readonly results?: readonly AgencyResult[];
  readonly approvals?: readonly AgencyApproval[];
  readonly deliveries?: readonly AgencyDelivery[];
}

function isGeneration(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function hasRefs(...values: readonly unknown[]): boolean {
  return values.every((value) => typeof value === "string" && value.trim().length > 0);
}

function sameTurn(expected: AgencyTurnKey, observed: AgencyTurnKey): boolean {
  return isGeneration(expected.generation)
    && hasRefs(expected.requestId, expected.correlationId, expected.organizationId,
      expected.scopeKey, expected.executorId, expected.sessionKey)
    && expected.requestId === observed.requestId
    && expected.generation === observed.generation
    && expected.correlationId === observed.correlationId
    && expected.organizationId === observed.organizationId
    && expected.scopeKey === observed.scopeKey
    && expected.executorId === observed.executorId
    && expected.sessionKey === observed.sessionKey;
}

/** Compara apenas campos projetados, em ordem estável. Replay não cria nova evidência. */
function uniqueEvidence<T extends object>(records: readonly T[]): { value: T | null; conflict: boolean } {
  const first = records[0];
  const signature = JSON.stringify(first);
  const conflict = records.some((record) => JSON.stringify(record) !== signature);
  return { value: conflict ? null : (first ?? null), conflict };
}

function projectTurn(current: AgencyRequest, {
  admissions = [], results = [], approvals = [], deliveries = [],
}: AgencyProjectionInput) {
  const admission = uniqueEvidence(admissions
    .filter(({ turn, receiptId, turnId }) => sameTurn(current, turn) && hasRefs(receiptId, turnId))
    .map(({ receiptId, turnId }) => ({ receiptId, turnId })));
  const result = uniqueEvidence(results
    .filter(({ turn, turnId, admissionReceiptId, resultId, evidenceRef }) => admission.value !== null
      && sameTurn(current, turn) && admission.value.turnId === turnId
      && admission.value.receiptId === admissionReceiptId && hasRefs(resultId, evidenceRef))
    .map(({ resultId, kind, evidenceRef }) => ({ resultId, kind, evidenceRef })));
  const matchesResult = ({ turn, resultId, resultEvidenceRef }: ResultBinding) => result.value !== null
    && sameTurn(current, turn) && result.value.resultId === resultId
    && result.value.evidenceRef === resultEvidenceRef;
  const approval = uniqueEvidence(approvals
    .filter((record) => matchesResult(record) && hasRefs(record.approvalId, record.approverRef))
    .map(({ approvalId, approverRef }) => ({ approvalId, approverRef })));
  const delivery = uniqueEvidence(deliveries
    .filter((receipt) => matchesResult(receipt) && hasRefs(receipt.receiptId, receipt.evidenceRef)
      && (receipt.approvalId === null || (approval.value !== null && approval.value.approvalId === receipt.approvalId)))
    .map(({ receiptId, evidenceRef, approvalId }) => ({ receiptId, evidenceRef, approvalId })));

  let status: "awaiting_admission" | "awaiting_result" | "result_recorded" | "conflict" = "awaiting_admission";
  if (admission.conflict || result.conflict || approval.conflict || delivery.conflict) status = "conflict";
  else if (result.value) status = "result_recorded";
  else if (admission.value) status = "awaiting_result";

  const { requestId, generation, correlationId, organizationId, scopeKey, executorId, sessionKey, ownerRef } = current;
  return {
    request: { requestId, generation, correlationId, organizationId, scopeKey, executorId, sessionKey, ownerRef },
    status,
    admission: admission.value,
    result: result.value,
    approval: approval.value,
    delivery: delivery.value,
  };
}

/** Projeta registros autorizados pelo CRM; não autentica a origem nem despacha turnos. */
export function projectAgency(input: AgencyProjectionInput) {
  const { current, previous = [] } = input;
  const byKey = new Map<string, [AgencyRequest, ...AgencyRequest[]]>();
  for (const request of previous) {
    if (request.organizationId !== current.organizationId
      || request.scopeKey !== current.scopeKey
      || request.correlationId !== current.correlationId
      || !isGeneration(request.generation) || !isGeneration(current.generation)
      || request.generation >= current.generation) continue;

    const key = JSON.stringify([request.requestId, request.generation]);
    const group = byKey.get(key);
    if (group) group.push(request);
    else byKey.set(key, [request]);
  }

  const history: ReturnType<typeof projectTurn>[] = [];
  const historyConflicts: Pick<AgencyTurnKey, "requestId" | "generation">[] = [];
  for (const [request, ...replays] of byKey.values()) {
    if (replays.some((replay) => !sameTurn(request, replay) || request.ownerRef !== replay.ownerRef)) {
      historyConflicts.push({ requestId: request.requestId, generation: request.generation });
    } else {
      history.push(projectTurn(request, input));
    }
  }

  return {
    current: projectTurn(current, input),
    history,
    ...(historyConflicts.length ? { historyConflicts } : {}),
  };
}
