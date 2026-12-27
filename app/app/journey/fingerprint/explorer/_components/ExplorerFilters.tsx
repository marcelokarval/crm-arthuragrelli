"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { traduzir } from "@/lib/i18n/dicionario";
import type { Idioma } from "@/lib/i18n/idiomas";
import {
  EXPLORER_CHOICES,
  EXPLORER_FIELDS,
  EXPLORER_GROUPS,
  explorerFieldLabel,
  filterParam,
  MAX_EXPLORER_FILTERS,
  numericField,
  referenceField,
  type FilterDraft,
} from "./explorer-query";

const states: Record<string, string> = {
  absent: "Não retornado",
  null: "Null explícito",
  available: "Disponível",
  empty_object: "Objeto vazio",
  empty_array: "Lista vazia",
  provider_error: "Erro no provedor",
  invalid: "Valor inválido",
};
const control =
  "min-h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-text outline-hidden focus-visible:ring-2 focus-visible:ring-focus lg:min-h-9";

/** A interação apenas monta filtros tipados; o formulário GET continua a fronteira da consulta. */
type ExplorerFiltersProps = { initial: FilterDraft[]; idioma: Idioma };

export function ExplorerFilters(props: ExplorerFiltersProps) {
  // Uma nova consulta substitui o rascunho; rerenders da mesma consulta preservam a edição.
  return <EditableExplorerFilters key={JSON.stringify(props.initial)} {...props} />;
}

function EditableExplorerFilters({ initial, idioma }: ExplorerFiltersProps) {
  const t = (text: string) => traduzir(text, idioma);
  const [rows, setRows] = useState(
    initial.length ? initial : [{ field: "", operator: "eq", value: "" }],
  );
  const [search, setSearch] = useState("");
  const hasArrayFilter = rows.some((row) => row.field.includes("[]"));
  const arrayWarning = t(
    "Filtros pertencem ao mesmo snapshot, mas podem corresponder a elementos diferentes de um array. Não conclua que duas condições descrevem a mesma subdivisão ou observação repetida.",
  );
  const update = (index: number, patch: Partial<FilterDraft>) =>
    setRows((current) => current.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  return (
    <fieldset className="col-span-full min-w-0 space-y-4 rounded-lg border border-border p-4">
      <legend className="px-1 font-semibold">{t("Filtros de dimensões")}</legend>
      <details className="text-sm text-text-muted">
        <summary className="cursor-pointer font-medium text-text">
          {t("Como combinar filtros")}
        </summary>
        <div className="mt-2 space-y-2">
          <p>
            {t(
              "Todos os filtros devem corresponder ao mesmo contexto. Até dez condições podem ser combinadas.",
            )}
          </p>
          {!hasArrayFilter && <p>{arrayWarning}</p>}
          <p>
            {t(
              "Janela máxima de 31 dias. Recebimento inclui fatos cujo horário de ocorrência é desconhecido. Códigos e rótulos usam o catálogo técnico, por exemplo BR, chrome, ios.",
            )}
          </p>
          <p>
            {t(
              "Estado de disponibilidade: absent, null, available, empty_object, empty_array, provider_error ou invalid. False e zero são valores disponíveis, não ausência.",
            )}
          </p>
        </div>
      </details>
      {hasArrayFilter && <p className="text-sm text-text-muted">{arrayWarning}</p>}
      <label className="block space-y-1 text-sm">
        {t("Buscar campo no catálogo")}
        <Input value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-lg" />
      </label>
      {rows.map((row, index) => {
        const selected = EXPLORER_FIELDS.find((f) => f.id === row.field);
        const choices = selected && EXPLORER_CHOICES[selected.policy];
        return (
          <div
            key={index}
            data-filter-row
            className="grid min-w-0 gap-3 rounded-sm border border-border p-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
          >
            <label className="block min-w-0 space-y-1 text-sm">
              {t("Campo")}
              <select
                aria-label={`${t("Campo")} ${index + 1}`}
                name={filterParam("field", index)}
                value={row.field}
                onChange={(e) =>
                  update(index, { field: e.target.value, operator: "eq", value: "" })
                }
                className={control}
              >
                <option value="">{t("Sem filtro de dimensão")}</option>
                {Object.entries(EXPLORER_GROUPS).map(([group, label]) => (
                  <optgroup key={group} label={t(label)}>
                    {EXPLORER_FIELDS.filter(
                      (f) =>
                        f.dimension === group &&
                        (f.id === row.field ||
                          `${f.id} ${t(label)} ${explorerFieldLabel(f.field, t)}`
                            .toLocaleLowerCase()
                            .includes(search.toLocaleLowerCase())),
                    ).map((f) => (
                      <option key={f.id} value={f.id}>
                        {explorerFieldLabel(f.field, t)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              {t("Comparação")}
              <select
                aria-label={`${t("Comparação")} ${index + 1}`}
                name={filterParam("operator", index)}
                value={row.operator}
                onChange={(e) => update(index, { operator: e.target.value, value: "" })}
                disabled={!selected}
                className={control}
              >
                <option value="eq">{t("Igual a")}</option>
                <option value="exists">{t("Disponível, incluindo false/zero")}</option>
                <option value="state">{t("Estado de disponibilidade")}</option>
                {numericField(selected) && (
                  <>
                    <option value="gte">{t("Número maior ou igual")}</option>
                    <option value="lte">{t("Número menor ou igual")}</option>
                  </>
                )}
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              {t("Valor")}
              <span className="block">
                {row.operator === "exists" ? (
                  <span className="flex min-h-11 items-center text-sm text-text-muted">
                    {t("Não requer valor")}
                  </span>
                ) : row.operator === "state" || selected?.policy === "boolean" || choices ? (
                  <select
                    aria-label={`${t("Valor")} ${index + 1}`}
                    name={filterParam("value", index)}
                    value={row.value}
                    onChange={(e) => update(index, { value: e.target.value })}
                    required={Boolean(selected)}
                    disabled={!selected}
                    className={control}
                  >
                    <option value="">{t("Selecione um valor")}</option>
                    {row.operator === "state" ? (
                      Object.entries(states).map(([value, label]) => (
                        <option key={value} value={value}>
                          {t(label)} ({value})
                        </option>
                      ))
                    ) : selected?.policy === "boolean" ? (
                      <>
                        <option value="true">{t("Detectado (true)")}</option>
                        <option value="false">{t("Não detectado (false)")}</option>
                      </>
                    ) : (
                      choices?.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))
                    )}
                  </select>
                ) : (
                  <Input
                    aria-label={`${t("Valor")} ${index + 1}`}
                    name={filterParam("value", index)}
                    value={row.value}
                    onChange={(e) => update(index, { value: e.target.value })}
                    type={numericField(selected) ? "number" : "text"}
                    step="any"
                    maxLength={128}
                    pattern={referenceField(selected) ? "[a-f0-9]{64}" : undefined}
                    required={Boolean(selected)}
                    disabled={!selected}
                  />
                )}
              </span>
            </label>
            <Button
              variant="ghost"
              type="button"
              className="self-end"
              aria-label={`${t("Remover filtro")} ${index + 1}`}
              onClick={() =>
                setRows((current) =>
                  current.length === 1
                    ? [{ field: "", operator: "eq", value: "" }]
                    : current.filter((_, i) => i !== index),
                )
              }
            >
              {t("Remover")}
            </Button>
            {selected && (
              <p className="text-sm text-text-muted md:col-span-full">
                {t(EXPLORER_GROUPS[selected.dimension] ?? selected.dimension)}
                {" · "}
                <span>{explorerFieldLabel(selected.field, t)}</span>
                {referenceField(selected)
                  ? ` · ${t("Use somente referência protegida HMAC de 64 caracteres, nunca o valor original.")}`
                  : selected.policy === "clock"
                    ? ` · ${t("Relógio: ISO UTC ou milissegundos, conforme a evidência observada.")}`
                    : numericField(selected)
                      ? ` · ${t("Valor numérico; unidade e escopo são apresentados nas evidências.")}`
                      : ""}
              </p>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={rows.length >= MAX_EXPLORER_FILTERS}
          onClick={() =>
            setRows((current) => [...current, { field: "", operator: "eq", value: "" }])
          }
        >
          {t("Adicionar filtro")}
        </Button>
        <span className="text-sm text-text-muted">
          {EXPLORER_FIELDS.length}{" "}
          {t(
            "campos semânticos consultáveis. Caminhos v3/v4 equivalentes compartilham o mesmo campo.",
          )}
        </span>
      </div>
    </fieldset>
  );
}
