"use client";
import { useId, useState } from "react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SavedView } from "@/lib/agrelli/journey/saved-views/contract";
import { savedViewGrantInputSchema } from "@/lib/agrelli/journey/saved-views/store-contract";
import type { Translate } from "./types";
import type { SavedViewGrantsPage, SavedViewReadState } from "./analytics-saved-views";
export type SavedViewGrantInput = z.infer<typeof savedViewGrantInputSchema>;
/** Supplied by the server integration; grant state cannot establish availability. */
export type SavedViewApplicationStatus = "unavailable" | "available" | "unknown";
type Grant = SavedViewGrantsPage["items"][number];
type Props = {
  view: SavedView;
  grants: SavedViewReadState<SavedViewGrantsPage>;
  applicationStatus: SavedViewApplicationStatus;
  disabled: boolean;
  t: Translate;
  onLoad: (after?: string | null) => void;
  onGrant: (grant: SavedViewGrantInput) => void;
  onRevoke: (grant: Grant) => void;
};
export function AnalyticsSavedViewPermissions(props: Props) {
  return <PermissionsForm key={`${props.view.id}:${props.view.revision}`} {...props} />;
}
function PermissionsForm({
  view,
  grants,
  applicationStatus,
  disabled,
  t,
  onLoad,
  onGrant,
  onRevoke,
}: Props) {
  const prefix = useId();
  const [operations, setOperations] = useState<Array<"update" | "revert">>([]);
  const [validFrom, setValidFrom] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [quota, setQuota] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [review, setReview] = useState<SavedViewGrantInput | null>(null);
  const [revoke, setRevoke] = useState<Grant | null>(null);
  const changed = () => {
    setReview(null);
    setInvalid(false);
  };
  const operationLabel = (operation: "update" | "revert") =>
    t(operation === "update" ? "Atualizar visão" : "Reverter visão");
  function prepare() {
    const parsed = savedViewGrantInputSchema.safeParse({
      operations,
      valid_from: validFrom,
      valid_until: validUntil,
      max_applications: quota.trim() ? Number(quota) : undefined,
    });
    setInvalid(!parsed.success);
    setReview(parsed.success ? parsed.data : null);
  }
  return (
    <section className="space-y-3" aria-label={t("Permissões da visão")}>
      <h3 className="font-medium">{t("Permissões da visão")}</h3>
      <p className="text-sm text-text-muted">
        {t(
          applicationStatus === "available"
            ? "Disponibilidade da IA confirmada pelo servidor."
            : applicationStatus === "unavailable"
              ? "Aplicação por IA indisponível. Uma permissão vigente não habilita esse recurso."
              : "Disponibilidade da IA ainda não confirmada.",
        )}
      </p>
      <fieldset disabled={disabled} className="space-y-3">
        <legend className="text-sm">
          {t("Escolha operações, validade e limite para esta visão.")}
        </legend>
        {(["update", "revert"] as const).map((operation) => (
          <label className="flex items-center gap-2 text-sm" key={operation}>
            <input
              type="checkbox"
              checked={operations.includes(operation)}
              onChange={(event) => {
                changed();
                setOperations(
                  event.target.checked
                    ? [...operations, operation]
                    : operations.filter((item) => item !== operation),
                );
              }}
            />
            {operationLabel(operation)}
          </label>
        ))}
        <label className="block text-sm" htmlFor={`${prefix}-from`}>
          {t("Válida a partir de")}
        </label>
        <Input
          id={`${prefix}-from`}
          value={validFrom}
          onChange={(event) => {
            changed();
            setValidFrom(event.target.value);
          }}
        />
        <label className="block text-sm" htmlFor={`${prefix}-until`}>
          {t("Válida até")}
        </label>
        <Input
          id={`${prefix}-until`}
          value={validUntil}
          onChange={(event) => {
            changed();
            setValidUntil(event.target.value);
          }}
        />
        <p className="text-sm text-text-muted">
          {t("Informe datas absolutas em UTC, incluindo os microssegundos quando necessários.")}
        </p>
        <label className="block text-sm" htmlFor={`${prefix}-quota`}>
          {t("Máximo de aplicações")}
        </label>
        <Input
          id={`${prefix}-quota`}
          inputMode="numeric"
          value={quota}
          onChange={(event) => {
            changed();
            setQuota(event.target.value);
          }}
        />
        {invalid && <p role="alert">{t("Preencha operações, validade e limite válidos.")}</p>}
        <Button type="button" variant="outline" onClick={prepare}>
          {t("Revisar permissão")}
        </Button>
      </fieldset>
      {review && (
        <div
          className="space-y-2 rounded-lg border border-border p-3"
          role="group"
          aria-label={t("Confirmar permissão")}
        >
          <p>
            {view.definition.name} · {t("Versão")} {view.revision}
          </p>
          <p>{review.operations.map(operationLabel).join(", ")}</p>
          <p>
            {review.valid_from} — {review.valid_until}
          </p>
          <p>
            {t("Máximo de aplicações")}: {review.max_applications}
          </p>
          <Button
            type="button"
            disabled={disabled}
            onClick={() => {
              onGrant(review);
              setReview(null);
            }}
          >
            {t("Confirmar permissão")}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setReview(null)}>
            {t("Cancelar")}
          </Button>
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={disabled || grants.status === "loading"}
        onClick={() => onLoad()}
      >
        {t("Consultar permissões")}
      </Button>
      {grants.status === "error" && (
        <p role="alert">{t("Não foi possível consultar as permissões.")}</p>
      )}
      {grants.status === "ready" && (
        <>
          {grants.value.items.length === 0 && (
            <p className="text-sm">{t("Nenhuma permissão encontrada.")}</p>
          )}
          <ul className="space-y-3">
            {grants.value.items.map((grant) => (
              <li key={grant.grant_id} className="rounded-lg border border-border p-3 text-sm">
                <p>
                  {grant.operations.map(operationLabel).join(", ")} ·{" "}
                  {t(
                    (
                      {
                        upcoming: "Ainda não vigente",
                        active: "Vigente",
                        expired: "Expirada",
                        revoked: "Revogada",
                      } as const
                    )[grant.state],
                  )}
                </p>
                <p>
                  {grant.valid_from} — {grant.valid_until}
                </p>
                <p>
                  {t("Máximo de aplicações")}: {grant.max_applications} ·{" "}
                  {t("Aplicações utilizadas")}: {grant.consumed}
                </p>
                {grant.state !== "revoked" && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => setRevoke(grant)}
                  >
                    {t("Revogar permissão")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {grants.value.next_after && (
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={() => onLoad(grants.value.next_after)}
            >
              {t("Próximas permissões")}
            </Button>
          )}
        </>
      )}
      {revoke && (
        <div
          role="group"
          aria-label={t("Confirmar revogação")}
          className="space-y-2 rounded-lg border border-border p-3"
        >
          <p>
            {view.definition.name} · {t("Versão")} {view.revision}
          </p>
          <p>
            {revoke.operations.map(operationLabel).join(", ")} · {revoke.valid_from} —{" "}
            {revoke.valid_until}
          </p>
          <Button
            type="button"
            disabled={disabled}
            onClick={() => {
              onRevoke(revoke);
              setRevoke(null);
            }}
          >
            {t("Confirmar revogação")}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setRevoke(null)}>
            {t("Cancelar")}
          </Button>
        </div>
      )}
    </section>
  );
}
