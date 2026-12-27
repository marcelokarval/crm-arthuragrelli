"use client";
import type { SavedViewM3CorrelatedArtifactEnvelope } from "@/lib/agrelli/journey/saved-views/m3-correlated-artifact-contract";
import type { Translate } from "./types";

/** Cards come only from the server-correlated envelope, never from model prose. */
export function AnalyticsM3Artifacts({ envelope, t }: {
  envelope: SavedViewM3CorrelatedArtifactEnvelope;
  t: Translate;
}) {
  if (envelope.artifacts.length === 0) return null;
  return (
    <section className="mt-4 space-y-3" aria-label={t("Evolução da visão selecionada")}>
      <h3 className="text-sm font-semibold">{t("Evolução da visão selecionada")}</h3>
      {envelope.artifacts.map(({ server_call_id, artifact }) => {
        if (artifact.kind === "proposal") return (
          <article key={server_call_id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            <p className="font-medium">{t("Proposta de alteração · ainda não aplicada")}</p>
            <p className="mt-1 break-words">{artifact.before.definition.name} → {artifact.proposed_definition.name}</p>
            <p className="text-text-muted">{t("Revisão")} {artifact.before.revision} · {t("Campos alterados")}: {artifact.changed_fields.length ? artifact.changed_fields.join(", ") : t("nenhum")}</p>
          </article>
        );
        if (artifact.kind === "changed") return (
          <article key={server_call_id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            <p className="font-medium">{t("Visão alterada e confirmada")}</p>
            <p className="mt-1 break-words">{artifact.diff.before.definition.name} → {artifact.diff.after.definition.name}</p>
            <p className="text-text-muted">{t("Revisão")} {artifact.receipt.base_revision} → {artifact.receipt.revision} · {t("Campos alterados")}: {artifact.diff.changed_fields.join(", ")}</p>
          </article>
        );
        if (artifact.kind === "no_change") return (
          <article key={server_call_id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            <p className="font-medium">{t("Nenhuma alteração necessária")}</p>
            <p className="mt-1 break-words">{artifact.current.definition.name} · {t("Revisão")} {artifact.current.revision}</p>
          </article>
        );
        return (
          <article key={server_call_id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            <p className="font-medium">{t("Alteração indisponível")}</p>
            <p className="text-text-muted">{t(artifact.code)}</p>
          </article>
        );
      })}
    </section>
  );
}
