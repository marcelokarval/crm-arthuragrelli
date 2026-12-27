import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { traduzir } from "@/lib/i18n/dicionario";
import type { Idioma } from "@/lib/i18n/idiomas";
import type { Fingerprint360Report } from "@/lib/agrelli/fingerprint/360/report";
import { EXPLORER_GROUPS, explorerFieldLabel } from "./explorer-query";

type Item = Fingerprint360Report["items"][number];
type Observation = Item["dimensions"]["signal"][number];
const states: Record<string, string> = {
  absent: "Não retornado",
  null: "Null explícito",
  available: "Disponível",
  provider_error: "Erro no provedor",
  invalid: "Valor inválido",
  empty_array: "Lista vazia",
  empty_object: "Objeto vazio",
};
const scopes: Record<string, string> = {
  global: "global",
  subscription: "subscription",
  provider: "provider",
  visitor: "visitor",
  ip: "ip",
  linked_id: "linked_id",
};
const rank: Record<string, number> = {
  available: 0,
  provider_error: 1,
  invalid: 2,
  null: 3,
  empty_object: 4,
  empty_array: 5,
  absent: 6,
};

function valueLabel(o: Observation, group: string): string {
  if (o.availability !== "available") return states[o.availability] ?? "Desconhecido";
  if (o.value === undefined) return o.reference ? "Referência protegida" : "Valor não exposto";
  if (o.value === null) return "Null explícito";
  if (typeof o.value === "boolean")
    return group === "signal"
      ? o.value
        ? "Detectado (true)"
        : "Não detectado (false)"
      : o.value
        ? "Sim (true)"
        : "Não (false)";
  if (o.value === "not_detected") return "Não detectado";
  if (o.unit === "milliseconds" && typeof o.value === "number") {
    const date = new Date(o.value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : "Valor inválido";
  }
  return String(o.value);
}

/** Detalhes agrupados evitam ocultar lacunas ou transformar ausência em resultado negativo. */
export function TechnicalProfile({ item, idioma }: { item: Item; idioma: Idioma }) {
  const t = (text: string) => traduzir(text, idioma);
  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-text-muted">
        {t(
          "Os grupos mostram valores disponíveis primeiro. Expanda cada grupo para conferir ausência, erros e aplicabilidade.",
        )}
      </p>
      {Object.entries(item.dimensions).map(([group, values]) => {
        const available = values.filter((o) => o.availability === "available").length;
        const errors = values.filter((o) =>
          ["provider_error", "invalid"].includes(o.availability),
        ).length;
        const ordered = values
          .map((value, i) => ({ value, i }))
          .sort(
            (a, b) =>
              (rank[a.value.availability] ?? 7) - (rank[b.value.availability] ?? 7) ||
              a.value.field.localeCompare(b.value.field) ||
              a.i - b.i,
          );
        return (
          <details
            key={group}
            className="rounded-sm border border-border p-3"
            open={group === "device" && available > 0}
          >
            <summary className="cursor-pointer">
              <span className="font-medium">{t(EXPLORER_GROUPS[group] ?? group)}</span>
              <span className="ml-2 text-sm text-text-muted">
                {available} {t("disponíveis")}
                {" · "}
                {values.length - available} {t("com disponibilidade distinta")}
                {errors > 0 ? ` · ${errors} ${t("erros ou valores inválidos")}` : ""}
              </span>
            </summary>
            {!values.length ? (
              <p className="mt-2 text-sm text-text-muted">{t("Não retornado")}</p>
            ) : (
              <Table aria-label={t(EXPLORER_GROUPS[group] ?? group)} className="mt-3 min-w-[520px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Campo")}</TableHead>
                    <TableHead>{t("Valor / disponibilidade")}</TableHead>
                    <TableHead>{t("Escopo / unidade / janela")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ordered.map(({ value: o, i }) => (
                    <TableRow key={o.field + i}>
                      <TableCell className="max-w-[220px] break-words">
                        <p>{explorerFieldLabel(o.field, t)}</p>
                        <code className="text-xs text-text-muted">{o.field}</code>
                      </TableCell>
                      <TableCell className="max-w-[220px] break-words">
                        <p>{t(valueLabel(o, group))}</p>
                        {o.reference && (
                          <details className="mt-1">
                            <summary className="text-sm">{t("Ver referência protegida")}</summary>
                            <code className="block text-xs break-all">{o.reference}</code>
                            <p className="mt-1 text-xs text-text-muted">
                              {t(
                                "Referência pseudonimizada para comparação técnica; não é identificador original nem pessoa.",
                              )}
                            </p>
                          </details>
                        )}
                      </TableCell>
                      <TableCell className="max-w-[260px] text-sm break-words">
                        {[
                          o.scope ? (scopes[o.scope] ?? o.scope) : undefined,
                          o.unit,
                          o.window_seconds === undefined ? undefined : `${o.window_seconds} s`,
                          o.applicability === "unknown"
                            ? t("Aplicabilidade desconhecida")
                            : undefined,
                          o.trust === "client_declared"
                            ? t("Declarado pelo cliente")
                            : o.trust === "provider_observed"
                              ? t("Observado pelo provedor")
                              : undefined,
                        ]
                          .filter(Boolean)
                          .join(" / ") || t("Não especificado")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </details>
        );
      })}
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        {[
          [t("Caminhos observados"), item.coverage.observed_paths],
          [t("Projetados"), item.coverage.mapped_paths],
          [t("Preservados em acesso restrito"), item.coverage.restricted_paths],
          [t("Caminhos pendentes neste contexto"), item.coverage.pending_paths],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-text-muted">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
