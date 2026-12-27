import { expect, it } from "vitest";
import { projectAgency } from "@/lib/agent-engine/runtimes/contracts";

const vinculoDireto = {
  requestId: "pedido-a",
  generation: 1,
  correlationId: "caso-a",
  organizationId: "org-a",
  scopeKey: "escopo-a",
  executorId: "executor-direto-a",
  sessionKey: "sessao-direta-a",
};

const vinculoHermes = {
  requestId: "pedido-hermes",
  generation: 1,
  correlationId: "caso-hermes",
  organizationId: "org-hermes",
  scopeKey: "escopo-hermes",
  executorId: "executor-hermes-a",
  sessionKey: "sessao-hermes-a",
};

const pedido = { ...vinculoDireto, ownerRef: "responsavel-a" };
const rotas = [
  { rota: "direta", turn: vinculoDireto, receiptId: "recibo-direto", turnId: "turno-direto" },
  { rota: "Hermes", turn: vinculoHermes, receiptId: "recibo-hermes", turnId: "turno-hermes" },
];

it("projeta o pedido já registrado e conserva sua espera sem inferir efeito", () => {
  expect(projectAgency({ current: pedido })).toEqual({
    current: {
      request: pedido,
      status: "awaiting_admission",
      admission: null,
      result: null,
      approval: null,
      delivery: null,
    },
    history: [],
  });
});

it.each(rotas)("AC-AGENCIA-1 ($rota): admissão confirma o pedido e mantém a espera pelo resultado", ({ turn, receiptId, turnId }) => {
  const request = { ...turn, ownerRef: "responsavel-do-turno" };
  const admission = { turn, receiptId, turnId };
  const input = { current: request, admissions: [admission, { ...admission, turn: { ...turn } }] };

  expect(projectAgency(input).current).toEqual({
    request,
    status: "awaiting_result",
    admission: { receiptId, turnId },
    result: null,
    approval: null,
    delivery: null,
  });
});

it.each([
  { requestId: "pedido-alheio" },
  { generation: 2 },
  { correlationId: "outro-caso" },
  { organizationId: "outra-org" },
  { scopeKey: "outro-escopo" },
  { executorId: "executor-hermes-a" },
  { sessionKey: "outra-sessao" },
])("não admite por recibo com vínculo divergente: %j", (difference) => {
  const input = {
    current: pedido,
    admissions: [{ turn: { ...vinculoDireto, ...difference }, receiptId: "recibo", turnId: "turno" }],
  };

  expect(projectAgency(input).current).toMatchObject({ status: "awaiting_admission", admission: null });
});

it("mantém conflito quando dois recibos diferentes declaram a mesma admissão", () => {
  const input = {
    current: pedido,
    admissions: [
      { turn: vinculoDireto, receiptId: "recibo-a", turnId: "turno-a" },
      { turn: vinculoDireto, receiptId: "recibo-b", turnId: "turno-b" },
    ],
  };

  expect(projectAgency(input).current).toMatchObject({ status: "conflict", admission: null });
});

function turnoAdmitido(turn: typeof vinculoDireto, receiptId: string, turnId: string) {
  const request = { ...turn, ownerRef: "responsavel-do-turno" };
  const admission = { turn, receiptId, turnId };
  const result = {
    turn,
    turnId,
    admissionReceiptId: receiptId,
    resultId: `resultado-${turn.requestId}`,
    kind: "reply_candidate" as const,
    evidenceRef: `evidencia-${turn.requestId}`,
  };
  return { request, admission, result };
}

it.each(rotas)("resultado vigente ($rota) é registrado separadamente da aprovação e da entrega", ({ turn, receiptId, turnId }) => {
  const { request, admission, result } = turnoAdmitido({ ...turn, generation: 2 }, receiptId, turnId);
  const input = { current: request, admissions: [admission], results: [result, { ...result }] };

  expect(projectAgency(input).current).toEqual({
    request,
    status: "result_recorded",
    admission: { receiptId, turnId },
    result: {
      resultId: `resultado-${turn.requestId}`,
      kind: "reply_candidate",
      evidenceRef: `evidencia-${turn.requestId}`,
    },
    approval: null,
    delivery: null,
  });
});

it("não trata um resultado como admissão quando a confirmação do turno ainda está ausente", () => {
  const { request, result } = turnoAdmitido(vinculoDireto, "recibo-a", "turno-a");
  const input = { current: request, results: [result] };

  expect(projectAgency(input).current).toMatchObject({ status: "awaiting_admission", admission: null, result: null });
});

it.each([
  { turnId: "outro-turno" },
  { admissionReceiptId: "outro-recibo" },
  { turn: { ...vinculoDireto, sessionKey: "outra-sessao" } },
])("não conclui por resultado sem a admissão exata: %j", (difference) => {
  const { request, admission, result } = turnoAdmitido(vinculoDireto, "recibo-a", "turno-a");
  const input = { current: request, admissions: [admission], results: [{ ...result, ...difference }] };

  expect(projectAgency(input).current).toMatchObject({ status: "awaiting_result", result: null });
});

it("não escolhe um vencedor quando o mesmo resultado reaparece com conteúdo diferente", () => {
  const { request, admission, result } = turnoAdmitido(vinculoDireto, "recibo-a", "turno-a");
  const input = {
    current: request,
    admissions: [admission],
    results: [result, { ...result, evidenceRef: "evidencia-conflitante" }],
  };

  expect(projectAgency(input).current).toMatchObject({
    status: "conflict",
    admission: { receiptId: "recibo-a", turnId: "turno-a" },
    result: null,
  });
});

it.each(rotas)("AC-AGENCIA-2 ($rota): conclusão tardia permanece no pedido de origem sem substituir o vigente", ({ turn, receiptId, turnId }) => {
  const antigo = turnoAdmitido(turn, `${receiptId}-g1`, `${turnId}-g1`);
  const vigente = turnoAdmitido({ ...turn, requestId: `${turn.requestId}-g2`, generation: 2 }, `${receiptId}-g2`, `${turnId}-g2`);
  const base = {
    current: vigente.request,
    previous: [antigo.request, { ...antigo.request }],
    admissions: [antigo.admission, vigente.admission],
  };

  const antes = projectAgency({ ...base, results: [vigente.result] });
  const completado = { ...base, results: [vigente.result, antigo.result, { ...antigo.result }] };
  const depois = projectAgency(completado);

  expect(antes.current).toMatchObject({
    request: { requestId: vigente.request.requestId, generation: 2 },
    status: "result_recorded",
    result: { resultId: `resultado-${turn.requestId}-g2` },
  });
  expect(depois.current).toEqual({ ...antes.current, approval: null, delivery: null });
  expect(depois.history).toEqual([{
    request: antigo.request,
    status: "result_recorded",
    admission: { receiptId: `${receiptId}-g1`, turnId: `${turnId}-g1` },
    result: {
      resultId: `resultado-${turn.requestId}`,
      kind: "reply_candidate",
      evidenceRef: `evidencia-${turn.requestId}`,
    },
    approval: null,
    delivery: null,
  }]);
  expect(antes.history).toMatchObject([{ status: "awaiting_result", result: null }]);
  expect(projectAgency({ ...completado, results: [...completado.results].reverse() })).toEqual(depois);

  const soAntigo = { ...base, results: [antigo.result] };
  expect(projectAgency(soAntigo).current).toMatchObject({
    status: "awaiting_result", result: null, approval: null, delivery: null,
  });
});

it.each([
  { organizationId: "org-vizinha" },
  { scopeKey: "outro-escopo" },
  { correlationId: "outro-caso" },
  { generation: 2 },
  { generation: 3 },
])("não inclui geração de outro escopo, nem vigente/futura, no histórico: %j", (difference) => {
  const antigo = turnoAdmitido({ ...vinculoDireto, ...difference }, "recibo-a", "turno-a");
  const input = {
    current: { ...pedido, requestId: "pedido-a-g2", generation: 2 },
    previous: [antigo.request],
    admissions: [antigo.admission],
    results: [antigo.result],
  };

  expect(projectAgency(input)).toMatchObject({ current: { result: null }, history: [] });
});

it("não escolhe executor quando o mesmo pedido histórico reaparece com outro vínculo", () => {
  const antigo = turnoAdmitido(vinculoDireto, "recibo-a", "turno-a");
  const input = {
    current: { ...pedido, requestId: "pedido-a-g2", generation: 2 },
    previous: [antigo.request, { ...antigo.request, executorId: "executor-divergente" }],
    admissions: [antigo.admission],
    results: [antigo.result],
  };

  expect(projectAgency(input)).toMatchObject({
    current: { status: "awaiting_admission", result: null },
    history: [],
    historyConflicts: [{ requestId: "pedido-a", generation: 1 }],
  });
});

it.each(rotas)("AC-AGENCIA-2 ($rota): aprovação antiga não migra nem produz entrega", ({ turn, receiptId, turnId }) => {
  const antigo = turnoAdmitido(turn, `${receiptId}-g1`, `${turnId}-g1`);
  const vigente = turnoAdmitido({ ...turn, generation: 2 }, `${receiptId}-g2`, `${turnId}-g2`);
  // Até o ID e a referência do resultado podem coincidir: a geração ainda deve separar decisões.
  const approval = {
    turn,
    resultId: antigo.result.resultId,
    resultEvidenceRef: antigo.result.evidenceRef,
    approvalId: "aprovacao-g1",
    approverRef: "operador-g1",
  };
  const input = {
    current: vigente.request,
    previous: [antigo.request],
    admissions: [antigo.admission, vigente.admission],
    results: [vigente.result, antigo.result],
    approvals: [approval],
  };

  expect(projectAgency(input)).toMatchObject({
    current: { request: { generation: 2 }, status: "result_recorded", approval: null, delivery: null },
    history: [{
      request: { generation: 1 },
      approval: { approvalId: "aprovacao-g1", approverRef: "operador-g1" },
      delivery: null,
    }],
  });
});

it("exibe uma entrega observada só com recibo próprio, ligado à versão exata e à aprovação referenciada", () => {
  const { request, admission, result } = turnoAdmitido(vinculoHermes, "admissao-h", "turno-h");
  const approval = {
    turn: result.turn,
    resultId: result.resultId,
    resultEvidenceRef: result.evidenceRef,
    approvalId: "aprovacao-h",
    approverRef: "operador-h",
  };
  const delivery = {
    turn: result.turn,
    resultId: result.resultId,
    resultEvidenceRef: result.evidenceRef,
    approvalId: "aprovacao-h",
    receiptId: "entrega-h",
    evidenceRef: "evidencia-da-entrega-h",
  };
  const base = { current: request, admissions: [admission], results: [result] };

  expect(projectAgency({ ...base, approvals: [approval] }).current).toMatchObject({
    approval: { approvalId: "aprovacao-h", approverRef: "operador-h" }, delivery: null,
  });
  expect(projectAgency({ ...base, deliveries: [delivery] }).current).toMatchObject({
    approval: null, delivery: null,
  });
  expect(projectAgency({ ...base, approvals: [approval], deliveries: [delivery, { ...delivery }] }).current).toMatchObject({
    approval: { approvalId: "aprovacao-h", approverRef: "operador-h" },
    delivery: { receiptId: "entrega-h", evidenceRef: "evidencia-da-entrega-h", approvalId: "aprovacao-h" },
  });

  const revisaoDiferente = { ...result, evidenceRef: "resultado-revisado" };
  expect(projectAgency({ ...base, results: [revisaoDiferente], approvals: [approval], deliveries: [delivery] }).current).toMatchObject({
    result: { evidenceRef: "resultado-revisado" }, approval: null, delivery: null,
  });
});

it("registra recibo confirmado sem inferir aprovação quando nenhuma foi referenciada", () => {
  const { request, admission, result } = turnoAdmitido(vinculoHermes, "admissao-h", "turno-h");
  const input = {
    current: request,
    admissions: [admission],
    results: [result],
    deliveries: [{
      turn: result.turn,
      resultId: result.resultId,
      resultEvidenceRef: result.evidenceRef,
      approvalId: null,
      receiptId: "entrega-h",
      evidenceRef: "evidencia-da-entrega-h",
    }],
  };

  expect(projectAgency(input).current).toMatchObject({
    approval: null,
    delivery: { receiptId: "entrega-h", evidenceRef: "evidencia-da-entrega-h", approvalId: null },
  });
});

it("a projeção devolve somente os campos do pedido, sem propagar conteúdo bruto", () => {
  const current = { ...pedido, rawPayload: "marcador-sintetico-fora-do-contrato" };

  expect(projectAgency({ current }).current.request).toEqual(pedido);
});

it("um identificador vazio não comprova admissão, resultado, aprovação ou entrega", () => {
  const { request, admission, result } = turnoAdmitido(vinculoDireto, "recibo-a", "turno-a");
  const approval = {
    turn: result.turn,
    resultId: result.resultId,
    resultEvidenceRef: result.evidenceRef,
    approvalId: " ",
    approverRef: "operador-a",
  };
  const delivery = {
    turn: result.turn,
    resultId: result.resultId,
    resultEvidenceRef: result.evidenceRef,
    approvalId: null,
    receiptId: " ",
    evidenceRef: "evidencia-entrega-a",
  };

  expect.soft(projectAgency({ current: request, admissions: [{ ...admission, receiptId: " " }] }).current)
    .toMatchObject({ status: "awaiting_admission", admission: null });
  expect.soft(projectAgency({ current: request, admissions: [admission], results: [{ ...result, evidenceRef: " " }] }).current)
    .toMatchObject({ status: "awaiting_result", result: null });
  expect.soft(projectAgency({ current: request, admissions: [admission], results: [result], approvals: [approval], deliveries: [delivery] }).current)
    .toMatchObject({ status: "result_recorded", approval: null, delivery: null });
});

it("uma geração inválida não comprova admissão nem entra no histórico", () => {
  const { request, admission, result } = turnoAdmitido({ ...vinculoDireto, generation: 0 }, "recibo-zero", "turno-zero");
  const invalidos = { admissions: [admission], results: [result] };
  const current = { ...pedido, generation: 2 };

  expect.soft(projectAgency({ current, previous: [request], ...invalidos }).history).toEqual([]);
  expect.soft(projectAgency({ current: request, ...invalidos }).current).toMatchObject({
    status: "awaiting_admission", admission: null, result: null,
  });
});
