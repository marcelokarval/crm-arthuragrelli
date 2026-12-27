import {
  analyticsEvidenceReferenceSchema,
  analyticsModelResponseSchema,
  resolveAnalyticsMetric,
  type AnalyticsAnswer,
  type AnalyticsEvidenceReference,
} from "@/lib/agent-engine/agent/analytics-contract";
import {
  analyticsPageKey,
  analyticsResultSchema,
  type AnalyticsCounts,
  type AnalyticsResult,
} from "@/lib/agrelli/journey/analytics/contract";
import {
  analyticsPageLabel,
  sameAnalyticsSelection,
  type AnalyticsPageLabels,
} from "@/lib/agrelli/journey/analytics/presentation";
import { BOOLEAN_LABELS, KNOWLEDGE_LABELS, MATURITY_LABELS, REACH_LABELS } from "./labels";
import type { Translate } from "./types";

export const ANSWER_COUNT_LABELS = {
  episodes_total: "Episódios técnicos",
  matured_total: "Episódios maturados",
  matured_reached: "Alcançaram o alvo · maturados",
  matured_without_observed_reach: "Sem alcance observado · maturados",
  matured_indeterminate: "Indeterminados · maturados",
  open_total: "Episódios com janela aberta",
  open_reached: "Janelas abertas · alcançadas",
  open_without_observed_reach: "Janelas abertas · sem alcance observado",
  open_indeterminate: "Janelas abertas · indeterminadas",
  matured_evaluable: "Episódios maturados avaliáveis",
  matured_rate: "Taxa maturada",
} as const satisfies Record<keyof AnalyticsCounts, string>;
const OTHER_LABELS = {
  "elapsed.clock_compatible_n": "Episódios maturados alcançados com relógio compatível",
  "elapsed.p50_ms": "Tempo até o primeiro alcance · p50",
  "elapsed.p90_ms": "Tempo até o primeiro alcance · p90",
  "quality.examined": "Chegadas examinadas · prefixo analítico e sem data",
  "quality.eligible": "Chegadas elegíveis · prefixo analítico e sem data",
  "quality.excluded_distinct": "Chegadas excluídas distintas · prefixo analítico e sem data",
} as const;
const COVERAGE_LABELS = {
  sufficient: "Observação suficiente",
  partial: "Observação parcial",
  unknown: "Cobertura de observação desconhecida",
} as const;
export type AnswerDetail = { label: string; value: string };
export type AnalyticsAnswerLabelsByRun = Readonly<Record<string, AnalyticsPageLabels>>;
type PresentedBlock =
  | { kind: "metric"; label: string; value: string; details: AnswerDetail[] }
  | { kind: "interpretation" | "hypothesis" | "clarification"; label: string; text: string }
  | {
      kind: "evidence";
      label: string;
      reference: AnalyticsEvidenceReference;
      details: AnswerDetail[];
    };
export type PresentedAnalyticsAnswer =
  { available: false } | { available: true; blocks: PresentedBlock[] };

function validSelection(ref: AnalyticsEvidenceReference, result: AnalyticsResult): boolean {
  const selection = ref.selection;
  return (
    selection.kind === "all" ||
    selection.kind === "outcome" ||
    (selection.kind === "entry_page" &&
      result.entry_segments.some(
        (s) => analyticsPageKey(s.entry_page) === analyticsPageKey(selection.page),
      )) ||
    (selection.kind === "relation" &&
      result.relations.some((r) => r.relation_id === selection.relation_id))
  );
}

/** Projeta DTOs já reautorizados pelo servidor. Validação local não concede acesso.
 * Falha de qualquer referência oculta o turno combinado, inclusive sua narrativa. */
export function presentAnalyticsAnswer(
  answer: AnalyticsAnswer,
  labels: AnalyticsPageLabels,
  locale: string,
  t: Translate,
  labelsByRun?: AnalyticsAnswerLabelsByRun,
): PresentedAnalyticsAnswer {
  try {
    if (answer.run_id !== answer.context_run_id) return { available: false };
    // O valor materializado é conferido separadamente; o modelo só pode referenciar.
    analyticsModelResponseSchema.parse({
      status: answer.status,
      blocks: answer.blocks.map((b) => {
        if (b.kind !== "metric") return b;
        const { value: _value, ...reference } = b;
        return reference;
      }),
    });
    const results = answer.cited_results.map((r) => analyticsResultSchema.parse(r));
    const byId = new Map(results.map((r) => [r.run.run_id, r]));
    const context = byId.get(answer.context_run_id);
    if (
      !context ||
      byId.size !== results.length ||
      results.some((r) => r.run.organization_id !== context.run.organization_id)
    )
      return { available: false };
    const refs = answer.evidence_refs.map((r) => analyticsEvidenceReferenceSchema.parse(r));
    if (
      refs.some((ref) => {
        const result = byId.get(ref.run_id);
        return !result || !validSelection(ref, result);
      })
    )
      return { available: false };
    const number = new Intl.NumberFormat(locale);
    const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
    const labelsForRun = (runId: string): AnalyticsPageLabels => {
      if (labelsByRun === undefined) return labels;
      if (!Object.hasOwn(labelsByRun, runId) || !labelsByRun[runId])
        throw new Error("reference_unavailable");
      return labelsByRun[runId];
    };
    const provenance = (
      result: AnalyticsResult,
      runLabels: AnalyticsPageLabels,
    ): AnswerDetail[] => [
      { label: t("Execução citada"), value: result.run.run_id },
      {
        label: t("Período de entrada da coorte"),
        value: `${result.run.query.cohort.from} → ${result.run.query.cohort.to}`,
      },
      { label: t("Fuso horário"), value: result.run.query.cohort.timezone },
      { label: t("Corte de conhecimento"), value: result.run.query.as_of },
      {
        label: t("Modo de conhecimento"),
        value: t(KNOWLEDGE_LABELS[result.run.query.knowledge_mode]),
      },
      {
        label: t("Janela de alcance (ms)"),
        value: number.format(result.run.query.policy.window_ms),
      },
      { label: t("Versão da política"), value: result.run.query.policy.version },
      {
        label: t("Base temporal"),
        value: t(
          result.run.query.policy.time_basis === "provider_occurred_at"
            ? "Horário de ocorrência do provedor"
            : "Horário de ocorrência do cliente",
        ),
      },
      {
        label: t("Página alvo"),
        value: analyticsPageLabel(result.run.query.target_pages[0], runLabels),
      },
      {
        label: t("Cobertura da observação"),
        value: t(COVERAGE_LABELS[result.coverage.observations]),
      },
      { label: t("Dados disponíveis até"), value: result.run.data_through ?? t("Indisponível") },
    ];
    const blocks: PresentedBlock[] = answer.blocks.map((block) => {
      if (block.kind !== "metric" && block.kind !== "evidence") {
        const label = {
          interpretation: "Interpretação não verificada",
          hypothesis: "Hipótese não verificada",
          clarification: "Esclarecimento",
        }[block.kind];
        return { kind: block.kind, label: t(label), text: block.text };
      }
      const result = byId.get(block.run_id);
      if (!result) throw new Error("reference_unavailable");
      const runLabels = labelsForRun(block.run_id);
      const details = provenance(result, runLabels);
      if (block.kind === "evidence") {
        const reference = analyticsEvidenceReferenceSchema.parse({
          run_id: block.run_id,
          selection: block.selection,
        });
        if (
          !validSelection(reference, result) ||
          !refs.some(
            (r) =>
              r.run_id === reference.run_id &&
              sameAnalyticsSelection(r.selection, reference.selection),
          )
        )
          throw new Error("reference_unavailable");
        if (block.selection.kind === "entry_page")
          details.push({
            label: t("Página de entrada"),
            value: analyticsPageLabel(block.selection.page, runLabels),
          });
        if (block.selection.kind === "outcome")
          details.push({
            label: t("Seleção de evidências"),
            value: `${t(MATURITY_LABELS[block.selection.state.maturity])} · ${t(REACH_LABELS[block.selection.state.reach])}`,
          });
        if (block.selection.kind === "relation") {
          const id = block.selection.relation_id;
          const selected = result.relations.find((r) => r.relation_id === id)!;
          details.push({
            label: t("Páginas da relação observada"),
            value: `${analyticsPageLabel(selected.source_page, runLabels)} → ${analyticsPageLabel(selected.target_page, runLabels)}`,
          });
        }
        if (block.selection.kind === "all")
          details.push({ label: t("Seleção de evidências"), value: t("Todos os episódios") });
        return { kind: "evidence", label: t("Abrir evidências citadas"), reference, details };
      }
      const resolved = resolveAnalyticsMetric(
        block.path === "entry_segment.counts"
          ? {
              kind: "metric",
              run_id: block.run_id,
              path: block.path,
              entry_page: block.entry_page,
              metric: block.metric,
            }
          : { kind: "metric", run_id: block.run_id, path: block.path },
        result,
      );
      if (block.value !== resolved) throw new Error("reference_unavailable");
      const entryKey =
        block.path === "entry_segment.counts" ? analyticsPageKey(block.entry_page) : null;
      const segment =
        block.path === "entry_segment.counts"
          ? result.entry_segments.find((s) => analyticsPageKey(s.entry_page) === entryKey)!
          : null;
      const counts = segment?.counts ?? result.totals;
      if (segment)
        details.push({
          label: t("Página de entrada"),
          value: analyticsPageLabel(segment.entry_page, runLabels),
        });
      const countKey =
        block.path === "entry_segment.counts"
          ? block.metric
          : block.path.startsWith("totals.")
            ? (block.path.slice(7) as keyof AnalyticsCounts)
            : null;
      const rate = countKey === "matured_rate";
      const elapsed = block.path.startsWith("elapsed.");
      const quality = block.path.startsWith("quality.");
      const label = countKey
        ? ANSWER_COUNT_LABELS[countKey]
        : OTHER_LABELS[block.path as keyof typeof OTHER_LABELS];
      details.push({
        label: t("Unidade"),
        value: t(
          rate
            ? "Proporção de episódios maturados avaliáveis"
            : block.path === "elapsed.p50_ms" || block.path === "elapsed.p90_ms"
              ? "Milissegundos (ms)"
              : quality
                ? "Chegadas"
                : "Episódios técnicos",
        ),
      });
      if (rate) {
        details.push({
          label: t("Alcançaram o alvo / episódios maturados avaliáveis"),
          value: `${number.format(counts.matured_reached)} / ${number.format(counts.matured_evaluable)}`,
        });
        details.push({
          label: t("Limite da taxa"),
          value: t(
            "Indeterminados e janelas abertas ficam fora desta taxa. Sem alcance observado não prova abandono.",
          ),
        });
      }
      if (elapsed)
        details.push({
          label: t("Episódios maturados alcançados com relógio compatível"),
          value: number.format(result.elapsed.clock_compatible_n),
        });
      if (quality) {
        details.push({
          label: t("Chegadas examinadas · prefixo analítico e sem data"),
          value: number.format(result.quality.examined),
        });
        details.push({
          label: t("Origem inclusiva do prefixo"),
          value: result.quality.bounds.occurred_from,
        });
        details.push({
          label: t("Corte de conhecimento da qualidade"),
          value: result.quality.bounds.known_at,
        });
        details.push({
          label: t("Inclui chegadas sem data"),
          value: t(
            BOOLEAN_LABELS[String(result.quality.bounds.includes_undated) as "true" | "false"],
          ),
        });
        details.push({
          label: t("Escopo da qualidade"),
          value: t(
            "Qualidade tem grão de chegada; não somar motivos sobrepostos nem somar chegadas a episódios.",
          ),
        });
        details.push({
          label: t("Limite da população de qualidade"),
          value: t(
            "Inclui chegadas sem data de ocorrência; não há limite superior de ocorrência declarado nesta população. Motivos podem se sobrepor.",
          ),
        });
      }
      return {
        kind: "metric",
        label: t(label),
        value:
          resolved === null
            ? t("Indisponível")
            : rate
              ? percent.format(resolved)
              : number.format(resolved),
        details,
      };
    });
    return { available: true, blocks };
  } catch {
    return { available: false };
  }
}
