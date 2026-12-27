"use client";

import { useState } from "react";
import { JourneyAnalytics } from "@/app/app/journey/_components/analytics/JourneyAnalytics";
import type { AnalyticsActions, AnalyticsSurfaceState } from "@/app/app/journey/_components/analytics/types";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/hooks/i18n/useT";
import {
  analyticsEvidencePageSchema,
  analyticsPageKey,
  analyticsResultSchema,
} from "@/lib/agrelli/journey/analytics/contract";
import { sameAnalyticsSelection } from "@/lib/agrelli/journey/analytics/presentation";
import golden from "@/docs/agrelli/jornada-aquisicao/examples/analytics-golden-v1.json";
import "@/lib/ui/analytic-journey.css";

// DTO publicado pelo owner: validação estrutural, sem recalcular suas métricas.
const result = analyticsResultSchema.parse(golden.result);
const partialResult = analyticsResultSchema.parse({
  ...golden.result,
  coverage: { ...golden.result.coverage, observations: "partial" },
});
const firstPage = analyticsEvidencePageSchema.parse(golden.evidence_examples.relation_first_page);
const nextPage = analyticsEvidencePageSchema.parse(golden.evidence_examples.relation_next_page);
const pageLabels = {
  [analyticsPageKey(result.run.query.entry_pages[0]!)]: "Página A",
  [analyticsPageKey(result.run.query.entry_pages[1]!)]: "Página B",
  [analyticsPageKey(result.run.query.target_pages[0])]: "Página do formulário",
};

// Somente as páginas existentes. Cursor posterior e outras seleções não têm fixture.
const actions: AnalyticsActions = {
  async loadEvidence(request) {
    if (request.run_id !== result.run.run_id || !sameAnalyticsSelection(request.selection, firstPage.selection))
      return { ok: false, code: "unavailable" };
    const page = request.cursor === null
      ? firstPage
      : request.cursor === firstPage.next_cursor ? nextPage : undefined;
    if (!page || page.items.length > request.limit) return { ok: false, code: "unavailable" };
    return { ok: true, value: page };
  },
};

type SpecimenState = "ready" | "partial" | "loading" | "empty" | "error" | "denied" | "run_expired";
const states: { value: SpecimenState; label: string }[] = [
  { value: "ready", label: "Dados sintéticos" },
  { value: "partial", label: "Observação parcial" },
  { value: "loading", label: "Carregando" },
  { value: "empty", label: "Vazio" },
  { value: "error", label: "Erro" },
  { value: "denied", label: "Sem acesso" },
  { value: "run_expired", label: "Análise expirada" },
];

/** Consumidor público do componente real; nenhum adaptador operacional é ligado. */
export function JourneySpecimen() {
  const t = useT();
  const [selectedState, setSelectedState] = useState<SpecimenState>("ready");
  const [width, setWidth] = useState("100%");
  const state: AnalyticsSurfaceState = selectedState === "ready" || selectedState === "partial"
    ? { status: "ready", result: selectedState === "partial" ? partialResult : result }
    : selectedState === "error" ? { status: "error", code: "unavailable" } : { status: selectedState };

  return (
    <section id="jornada" className="review-section review-journey">
      <div className="review-section-heading">
        <div>
          <p className="review-eyebrow">08 / {t("Jornada")}</p>
          <h2>{t("Canvas, contexto e investigação integrados")}</h2>
        </div>
        <Badge variant="info">{t("Dados sintéticos")}</Badge>
      </div>
      <p className="text-sm">{t("Componente real da Jornada · dados sintéticos · sem conexão ao CRM ou IA ativa.")}</p>
      <details className="review-journey-limits mt-2 text-sm text-text-muted">
        <summary>{t("Limites da demonstração")}</summary>
        <p className="mt-2">{t("DTO sintético estático, sem consulta ou persistência. Investigação limitada a duas páginas de evidência de Página A → Página do formulário. Outras seleções e páginas posteriores ficam indisponíveis; fatos detalhados, filtros e atualização não têm adaptador nesta vitrine.")}</p>
        <p className="mt-2">{t("A fixture mantém seu período histórico e janela de 24 h. O estado parcial muda somente a cobertura demonstrativa; os números do DTO permanecem iguais. Datas de expiração são metadados sintéticos, sem serviço de retenção ativo.")}</p>
      </details>
      <div className="my-4 flex flex-wrap items-center gap-4">
        <label className="flex flex-wrap items-center gap-2 text-sm">
          {t("Estado sintético")}
          <select className="min-h-11 max-w-full rounded-sm border border-border-strong bg-surface px-2" value={selectedState} onChange={event => setSelectedState(event.target.value as SpecimenState)}>
            {states.map(item => <option key={item.value} value={item.value}>{t(item.label)}</option>)}
          </select>
        </label>
        <label className="flex flex-wrap items-center gap-2 text-sm">
          {t("Área disponível")}
          <select className="min-h-11 max-w-full rounded-sm border border-border-strong bg-surface px-2" value={width} onChange={event => setWidth(event.target.value)}>
            <option value="100%">{t("Toda a largura")}</option>
            {[360, 768, 1024, 1280].map(value => <option key={value} value={`${value}px`}>{value}px</option>)}
          </select>
        </label>
      </div>
      <div className="review-journey-surface" style={{ width, maxWidth: "100%" }}>
        <JourneyAnalytics state={state} pageLabels={pageLabels} actions={actions} synthetic t={t} locale="pt-BR" />
      </div>
    </section>
  );
}
