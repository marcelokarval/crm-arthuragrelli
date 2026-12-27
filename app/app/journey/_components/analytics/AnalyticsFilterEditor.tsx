"use client";
import { SCOPE_LABELS, FIELD_LABELS, AVAILABILITY_LABELS, scalarLabel } from "./labels";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ANALYTICS_LIMITS, type AnalyticsQuery } from "@/lib/agrelli/journey/analytics/contract";
import {
  FILTER_FIELDS,
  campaignOptionKey,
  filterDraftQuery,
  newPredicateDraft,
  permittedCampaignOptions,
  queryFilterDrafts,
  type FilterGroupDraft,
  type PredicateDraft,
} from "./filter-editor";
import type { AnalyticsCampaignOption, Translate } from "./types";

const control =
  "min-h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus-visible:outline-2 focus-visible:outline-focus lg:min-h-9";
const availability = [
  "available",
  "absent",
  "null",
  "empty_object",
  "empty_array",
  "provider_error",
  "invalid",
] as const;
export function AnalyticsFilterEditor({
  query,
  organizationId,
  options = [],
  t,
  apply,
  busy,
  initialEmpty = false,
}: {
  query: AnalyticsQuery;
  organizationId: string;
  options?: readonly AnalyticsCampaignOption[];
  t: Translate;
  apply?: (query: AnalyticsQuery) => void;
  busy: boolean;
  initialEmpty?: boolean;
}) {
  const [groups, setGroups] = useState<FilterGroupDraft[]>(() =>
    initialEmpty ? [] : queryFilterDrafts(query),
  );
  const permitted = permittedCampaignOptions(options, query, organizationId);
  const nextQuery = filterDraftQuery(query, groups, options, organizationId);
  const disabled = !apply || busy;
  function change(groupIndex: number, predicateIndex: number, patch: Partial<PredicateDraft>) {
    setGroups((current) =>
      current.map((group, index) =>
        index !== groupIndex
          ? group
          : {
              ...group,
              predicates: group.predicates.map((predicate, index) =>
                index !== predicateIndex ? predicate : { ...predicate, ...patch },
              ),
            },
      ),
    );
  }
  return (
    <form
      className="w-full space-y-3 border-t border-border pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && nextQuery) apply?.(nextQuery);
      }}
    >
      <h3 className="font-semibold">{t("Editor de filtros")}</h3>
      <p className="text-sm text-text-muted">
        {t(
          "Rascunho separado do resultado exibido. Todos os grupos usam AND; predicados de um grupo devem corresponder à mesma chegada e snapshot. Grupos distintos de Contexto no episódio podem ter testemunhas diferentes.",
        )}
      </p>
      <p className="text-sm text-text-muted">
        {t(
          "Entrada da coorte seleciona episódios pela entrada; Alcance do alvo condiciona o alcance sem remover a âncora; Contexto no episódio seleciona pelo contexto conhecido no episódio.",
        )}
      </p>
      <p className="text-sm text-text-muted">
        {t(
          "Valores booleanos e zero podem estar disponíveis. Valor nulo, ausência e erro do provedor são estados distintos; não são resultados negativos.",
        )}
      </p>
      {!apply && (
        <p role="status" className="text-sm text-text-muted">
          {t("Aplicação de filtros indisponível nesta análise.")}
        </p>
      )}
      {groups.map((group, groupIndex) => (
        <fieldset
          disabled={disabled}
          key={groupIndex}
          className="min-w-0 space-y-3 rounded-sm border border-border p-3"
        >
          <legend className="px-1">
            {t("Grupo AND")} {groupIndex + 1}
          </legend>
          <label className="block text-sm">
            {t("Escopo")} {groupIndex + 1}
            <select
              aria-label={`${t("Escopo")} ${groupIndex + 1}`}
              className={control}
              value={group.scope}
              onChange={(event) =>
                setGroups((current) =>
                  current.map((value, index) =>
                    index === groupIndex
                      ? { ...value, scope: event.target.value as FilterGroupDraft["scope"] }
                      : value,
                  ),
                )
              }
            >
              {(["entry", "target", "episode_any"] as const).map((scope) => (
                <option key={scope} value={scope}>
                  {t(SCOPE_LABELS[scope])}
                </option>
              ))}
            </select>
          </label>
          {group.predicates.map((predicate, predicateIndex) => {
            const suffix = `${groupIndex + 1}.${predicateIndex + 1}`;
            const values =
              predicate.field === "device.device"
                ? ["iphone", "ipad", "android", "desktop"]
                : predicate.field === "signal.bot"
                  ? ["notdetected", "not_detected", "good", "bad"]
                  : predicate.field === "signal.vpn"
                    ? ["true", "false"]
                    : [];
            return (
              <div key={predicateIndex} className="grid min-w-0 gap-3 md:grid-cols-3">
                <label className="block min-w-0 text-sm">
                  {t("Campo")} {suffix}
                  <select
                    aria-label={`${t("Campo")} ${suffix}`}
                    className={control}
                    value={predicate.field}
                    onChange={(event) =>
                      change(groupIndex, predicateIndex, {
                        field: event.target.value as PredicateDraft["field"],
                        operator: "eq",
                        value: "",
                      })
                    }
                  >
                    {FILTER_FIELDS.map((field) => (
                      <option key={field.field_id} value={field.field_id}>
                        {t(FIELD_LABELS[field.field_id])}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  {t("Operador")} {suffix}
                  <select
                    aria-label={`${t("Operador")} ${suffix}`}
                    className={control}
                    value={predicate.operator}
                    onChange={(event) =>
                      change(groupIndex, predicateIndex, {
                        operator: event.target.value as PredicateDraft["operator"],
                        value: "",
                      })
                    }
                  >
                    <option value="eq">{t("Igual a")}</option>
                    {predicate.field === "identity.confidence.score" && (
                      <>
                        <option value="gte">{t("Maior ou igual")}</option>
                        <option value="lte">{t("Menor ou igual")}</option>
                      </>
                    )}
                    <option value="state">{t("Estado de disponibilidade")}</option>
                  </select>
                </label>
                <label className="block min-w-0 text-sm">
                  {t("Valor")} {suffix}
                  {predicate.operator === "state" ||
                  predicate.field !== "identity.confidence.score" ? (
                    <select
                      aria-label={`${t("Valor")} ${suffix}`}
                      className={control}
                      value={predicate.value}
                      disabled={
                        predicate.field === "campaign.reference" &&
                        predicate.operator !== "state" &&
                        !permitted.length
                      }
                      onChange={(event) =>
                        change(groupIndex, predicateIndex, { value: event.target.value })
                      }
                    >
                      <option value="">{t("Selecione um valor")}</option>
                      {predicate.operator === "state"
                        ? availability.map((value) => (
                            <option key={value} value={value}>
                              {t(AVAILABILITY_LABELS[value])}
                            </option>
                          ))
                        : predicate.field === "campaign.reference"
                          ? permitted.map((option) => (
                              <option
                                key={campaignOptionKey(option)}
                                value={campaignOptionKey(option)}
                              >
                                {option.label} · {option.key_version}
                              </option>
                            ))
                          : values.map((value) => (
                              <option key={value} value={value}>
                                {scalarLabel(predicate.field, value, t)}
                              </option>
                            ))}
                    </select>
                  ) : (
                    <Input
                      aria-label={`${t("Valor")} ${suffix}`}
                      type="number"
                      min={0}
                      max={1}
                      step="any"
                      value={predicate.value}
                      onChange={(event) =>
                        change(groupIndex, predicateIndex, { value: event.target.value })
                      }
                    />
                  )}
                </label>
                {predicate.field === "campaign.reference" && (
                  <p className="text-sm text-text-muted md:col-span-3">
                    {t(
                      permitted.length
                        ? "Campanhas vêm de opções minimizadas do namespace desta conexão; atribuição declarada não prova causalidade."
                        : "Opções de campanha indisponíveis para esta conexão. Referências livres não são aceitas.",
                    )}
                  </p>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setGroups((current) =>
                      current.map((value, index) =>
                        index === groupIndex
                          ? {
                              ...value,
                              predicates: value.predicates.filter(
                                (_, index) => index !== predicateIndex,
                              ),
                            }
                          : value,
                      ),
                    )
                  }
                  aria-label={`${t("Remover predicado")} ${suffix}`}
                >
                  {t("Remover predicado")}
                </Button>
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={group.predicates.length >= ANALYTICS_LIMITS.predicates}
              onClick={() =>
                setGroups((current) =>
                  current.map((value, index) =>
                    index === groupIndex
                      ? { ...value, predicates: [...value.predicates, newPredicateDraft()] }
                      : value,
                  ),
                )
              }
            >
              {t("Adicionar predicado")} {groupIndex + 1}
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-label={`${t("Remover grupo")} ${groupIndex + 1}`}
              onClick={() =>
                setGroups((current) => current.filter((_, index) => index !== groupIndex))
              }
            >
              {t("Remover grupo")}
            </Button>
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={disabled || groups.length >= ANALYTICS_LIMITS.filter_groups}
          onClick={() =>
            setGroups((current) => [
              ...current,
              { scope: "entry", predicates: [newPredicateDraft()] },
            ])
          }
        >
          {t("Adicionar grupo AND")}
        </Button>
        <Button type="submit" disabled={disabled || !nextQuery} aria-busy={busy}>
          {t("Aplicar filtros")}
        </Button>
      </div>
      {!nextQuery && (
        <p role="status" className="text-sm text-text-muted">
          {t(
            "Preencha predicados válidos; grupos vazios e opções de campanha não autorizadas não podem ser aplicados.",
          )}
        </p>
      )}
    </form>
  );
}
