"use client";
import { useT } from "@/lib/i18n/IdiomaProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { useState } from "react";
import type { TechnicalRadarEntry } from "@/lib/agrelli/journey/persisted-read-model";

const filters = [
  { id: "all", label: "Todos" },
  { id: "form", label: "Página do formulário" },
  { id: "multiple", label: "Múltiplas observações" },
  { id: "residual", label: "Rota residual" },
] as const;
type Filter = typeof filters[number]["id"];

export function JourneyRadarClient({ visitors }: { visitors: TechnicalRadarEntry[] }) {
  const t = useT();
  const [filter, setFilter] = useState<Filter>("all");
  const filtered = filter === "all" ? visitors : visitors.filter(visitor => visitor.category === filter);
  return (
    <Card className="journey-radar overflow-hidden" aria-label={t("Radar de contexto técnico")}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
        <div><h2 className="text-lg font-semibold">{t("Radar de contexto técnico")}</h2><p className="mt-1 text-xs text-text-muted">{t("Uma linha por identidade técnica nesta amostra, sem pontuação de intenção ou identificação de pessoa.")}</p></div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("Radar de contexto técnico")}>{filters.map(item => <Button key={item.id} type="button" variant="ghost" onClick={() => setFilter(item.id)} aria-pressed={filter === item.id} className="journey-filter">{t(item.label)} ({item.id === "all" ? visitors.length : visitors.filter(v => v.category === item.id).length})</Button>)}</div>
      </div>
      <Table aria-label={t("Radar de contexto técnico")} className="min-w-[850px] text-left"><TableHeader className="bg-surface-elevated text-text-muted"><TableRow><TableHead scope="col" className="p-3">{t("Contexto técnico")}</TableHead><TableHead scope="col" className="p-3">{t("Páginas observadas")}</TableHead><TableHead scope="col" className="p-3">{t("Atribuição")}</TableHead><TableHead scope="col" className="p-3">{t("Sinais informativos")}</TableHead><TableHead scope="col" className="p-3">{t("Proveniência")}</TableHead></TableRow></TableHeader><TableBody className="divide-y divide-border">
        {filtered.length === 0 ? <TableRow><TableCell colSpan={5} className="p-5 text-text-muted">{t("Nenhuma identidade técnica neste filtro.")}</TableCell></TableRow> : filtered.map(row => <RadarRow key={row.visitorId} row={row} />)}
      </TableBody></Table>
    </Card>
  );
}
function signal(value: boolean | null): string { return value === null ? "desconhecido" : value ? "sim" : "não"; }
function RadarRow({ row }: { row: TechnicalRadarEntry }) {
  const t = useT();
  return <TableRow>
    <TableCell className="p-3 align-top"><strong className="block">{row.deviceLabel}</strong><span className="text-text-muted">{row.geoLabel}</span><span className="block text-xs font-mono text-text-muted">{row.visitorId} {t("· pseudônimo técnico")}</span></TableCell>
    <TableCell className="p-3 align-top"><div className="max-w-[240px] break-words">{row.pages.join(" → ")}</div><div className="mt-1 text-text-muted">{row.category === "form" ? t("Página do formulário observada") : row.category === "residual" ? t("Rota residual observada") : row.category === "multiple" ? t("Múltiplas observações de página") : t("Uma página observada")}</div></TableCell>
    <TableCell className="p-3 align-top"><div>{t("Primeira origem:")} {row.firstSource ?? t("desconhecida")}</div><div>{t("Última origem:")} {row.lastSource ?? t("desconhecida")}</div><div>{t("Campanha:")} {row.campaignStatus}</div><div>{t("Criativo:")} {row.creativeStatus}</div><div>{t("Qualidade:")} {row.attributionQuality}</div></TableCell>
    <TableCell className="p-3 align-top"><div>{t("VPN:")} {t(signal(row.vpn))}</div><div>{t("Bot:")} {row.bot ?? t("desconhecido")}</div><div>{t("Já visto pelo provider:")} {t(signal(row.visitorFound))}</div><div>{t("Replay:")} {t(signal(row.replayed))}</div><div>{t("Confiança:")} {row.confidence === null ? t("desconhecida") : row.confidence.toFixed(2)}</div><span className="text-text-muted">{t("Informativos; não qualificam nem bloqueiam.")}</span></TableCell>
    <TableCell className="p-3 align-top"><time className="tabular-nums" dateTime={row.occurredAt}>{row.occurredAt.slice(0, 19).replace("T", " ")} {t("UTC")}</time><div>{row.enrichmentRevision === null ? t("Fato base") : `Maior revisão no grupo: ${row.enrichmentRevision}`}</div><div>{t("Grupo de ocorrência #")}{row.sourceReference} · {row.sourceSummary}</div><div>{row.enrichmentObservedAt ? `Último patch do grupo: ${row.enrichmentObservedAt.slice(0, 19).replace("T", " ")} UTC` : t("Sem patch datado")}</div></TableCell>
  </TableRow>;
}
