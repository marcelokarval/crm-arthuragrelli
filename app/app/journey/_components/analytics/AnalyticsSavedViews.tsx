"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AnalyticsQuery } from "@/lib/agrelli/journey/analytics/contract";
import {
  SAVED_VIEW_NAME_LIMIT,
  type SavedView,
  type SavedViewDefinition,
} from "@/lib/agrelli/journey/saved-views/contract";
import type { SavedViewMutation } from "@/lib/agrelli/journey/saved-views/store-contract";
import type { Translate } from "./types";
import type { AnalyticsSavedViewsClient } from "./analytics-saved-views-client";
import type { savedViewM3HistoryPageSchema } from "@/lib/agrelli/journey/saved-views/m3-artifact-contract";
import type { z } from "zod";
import {
  AnalyticsSavedViewPermissions,
  type SavedViewApplicationStatus,
} from "./AnalyticsSavedViewPermissions";
import {
  useAnalyticsSavedViews,
  savedViewsScopeIdentity,
  type SavedViewsAdapter,
  type SavedViewsScope,
  type SavedViewOperation,
} from "./analytics-saved-views";
type Props = {
  scope: SavedViewsScope;
  client: SavedViewsAdapter & { m3History?: AnalyticsSavedViewsClient["m3History"] };
  t: Translate;
  queryToSave: AnalyticsQuery | null;
  applicationStatus: SavedViewApplicationStatus;
  onOpenDefinition?: (definition: SavedViewDefinition) => void;
  onOpenView?: (view: SavedView) => void;
  onForbidden?: () => void;
};
export function AnalyticsSavedViews(props: Props) {
  return <ScopedSavedViews key={savedViewsScopeIdentity(props.scope)} {...props} />;
}
function ScopedSavedViews(props: Props) {
  const [denied, setDenied] = useState(false);
  if (denied)
    return (
      <section aria-label={props.t("Visões pessoais")}>
        <p role="alert">{props.t("Você não tem acesso às visões pessoais neste contexto.")}</p>
      </section>
    );
  return (
    <SavedViews
      {...props}
      onForbidden={() => {
        setDenied(true);
        props.onForbidden?.();
      }}
    />
  );
}
export function SavedViewQuerySummary({ query, t }: { query: AnalyticsQuery; t: Translate }) {
  return (
    <dl className="space-y-1 text-sm break-words">
      <div>
        <dt className="inline font-medium">{t("Período")}: </dt>
        <dd className="inline">
          {query.cohort.from} — {query.cohort.to}
        </dd>
      </div>
      <div>
        <dt className="inline font-medium">{t("Fuso horário")}: </dt>
        <dd className="inline">{query.cohort.timezone}</dd>
      </div>
      <div>
        <dt className="inline font-medium">{t("Conhecimento até")}: </dt>
        <dd className="inline">{query.as_of}</dd>
      </div>
      <div>
        <dt className="inline font-medium">{t("Filtros")}: </dt>
        <dd className="inline">{query.filters.length}</dd>
      </div>
    </dl>
  );
}
function SavedViews({
  scope,
  client,
  t,
  queryToSave,
  applicationStatus,
  onOpenDefinition,
  onOpenView,
  onForbidden,
}: Props) {
  const data = useAnalyticsSavedViews(scope, client, onForbidden);
  const nameId = useId();
  const [name, setName] = useState("");
  const [deletion, setDeletion] = useState<SavedView | null>(null);
  const [discard, setDiscard] = useState<SavedViewOperation | null>(null);
  const busy = data.mutation.status === "busy";
  const unresolved =
    data.mutation.status === "uncertain_issue" || data.mutation.status === "recoverable";
  const blocked = data.denied || busy;
  const detail = data.detail.status === "ready" ? data.detail.value : null;
  const target = data.mutation.operation;
  const actionLabel = (action: SavedViewMutation["action"]) =>
    t(
      (
        {
          create: "Salvar visão",
          grant: "Conceder permissão",
          revoke: "Revogar permissão",
          delete: "Excluir visão",
        } as const
      )[action],
    );
  async function open(id: string) {
    setDeletion(null);
    setDiscard(null);
    const view = await data.openView(id);
    if (view) {
      if (onOpenView) onOpenView(view);
      else onOpenDefinition?.(view.definition);
    }
  }
  return (
    <section
      className="min-w-0 space-y-4 rounded-lg border border-border bg-surface p-4"
      aria-label={t("Visões pessoais")}
      aria-busy={busy}
    >
      <h2 className="text-base font-semibold">{t("Visões pessoais")}</h2>
      {data.denied ? (
        <p role="alert">{t("Você não tem acesso às visões pessoais neste contexto.")}</p>
      ) : (
        <>
          <p className="text-sm text-text-muted">
            {t(
              "Salvar guarda a definição da análise. Abrir uma visão não executa a análise nem renova suas datas.",
            )}
          </p>
          <div className="space-y-2">
            <label htmlFor={nameId} className="block text-sm">
              {t("Nome da visão")}
            </label>
            <Input
              id={nameId}
              maxLength={SAVED_VIEW_NAME_LIMIT}
              value={name}
              disabled={blocked || unresolved}
              onChange={(event) => setName(event.target.value)}
            />
            {queryToSave && <SavedViewQuerySummary query={queryToSave} t={t} />}
            <Button
              type="button"
              disabled={blocked || unresolved || !queryToSave || !name.trim()}
              onClick={() => {
                if (queryToSave)
                  void data.mutate({
                    action: "create",
                    definition: {
                      contract_version: "journey.saved-view.v1",
                      kind: "saved_view",
                      name,
                      query: queryToSave,
                    },
                  });
              }}
            >
              {t("Salvar visão")}
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={blocked || data.views.status === "loading"}
            onClick={() => void data.loadViews()}
          >
            {t("Consultar visões")}
          </Button>
          {data.views.status === "error" && (
            <p role="alert">{t("Não foi possível consultar as visões.")}</p>
          )}
          {data.views.status === "ready" && (
            <>
              {data.views.value.items.length === 0 && <p>{t("Nenhuma visão encontrada.")}</p>}
              <ul className="space-y-2">
                {data.views.value.items.map((view) => (
                  <li key={view.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>{view.definition.name}</span>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={blocked}
                      onClick={() => void open(view.id)}
                    >
                      {t("Abrir definição")}
                    </Button>
                  </li>
                ))}
              </ul>
              {data.views.value.next_after && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={blocked}
                  onClick={() =>
                    void data.loadViews(
                      data.views.status === "ready" ? data.views.value.next_after : null,
                    )
                  }
                >
                  {t("Próximas visões")}
                </Button>
              )}
            </>
          )}
          {data.detail.status === "error" && (
            <p role="alert">{t("A visão não está disponível. Consulte a lista novamente.")}</p>
          )}
          {detail && (
            <div className="space-y-4 rounded-lg border border-border p-3">
              <h3 className="font-medium">
                {detail.definition.name} · {t("Versão")} {detail.revision}
              </h3>
              <SavedViewQuerySummary query={detail.definition.query} t={t} />
              <AnalyticsSavedViewPermissions
                view={detail}
                grants={data.grants}
                applicationStatus={applicationStatus}
                disabled={blocked || unresolved}
                t={t}
                onLoad={(after) => void data.loadGrants(detail.id, after)}
                onGrant={(grant) =>
                  void data.mutate({
                    action: "grant",
                    object_id: detail.id,
                    base_revision: detail.revision,
                    grant,
                  })
                }
                onRevoke={(grant) =>
                  void data.mutate({
                    action: "revoke",
                    object_id: detail.id,
                    base_revision: detail.revision,
                    grant_id: grant.grant_id,
                  })
                }
              />
              {client.m3History && <CommittedM3History key={`${detail.id}:${detail.revision}`} view={detail} client={client.m3History} t={t} onForbidden={onForbidden} />}
              <Button
                type="button"
                variant="outline"
                disabled={blocked || unresolved}
                onClick={() => setDeletion(detail)}
              >
                {t("Excluir visão")}
              </Button>
            </div>
          )}
          {deletion && detail?.id === deletion.id && detail.revision === deletion.revision && (
            <div
              role="group"
              aria-label={t("Confirmar exclusão")}
              className="space-y-2 rounded-lg border border-border p-3"
            >
              <p>
                {t("Excluir esta visão e suas permissões?")} {deletion.definition.name} ·{" "}
                {t("Versão")} {deletion.revision}
              </p>
              <Button
                type="button"
                disabled={blocked || unresolved}
                onClick={() => {
                  void data.mutate({
                    action: "delete",
                    object_id: deletion.id,
                    base_revision: deletion.revision,
                  });
                  setDeletion(null);
                }}
              >
                {t("Confirmar exclusão")}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setDeletion(null)}>
                {t("Cancelar")}
              </Button>
            </div>
          )}
          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              disabled={blocked || data.pending.status === "loading"}
              onClick={() => void data.loadPending()}
            >
              {t("Consultar operações pendentes")}
            </Button>
            {data.pending.status === "error" && (
              <p role="alert">{t("Não foi possível consultar as operações pendentes.")}</p>
            )}
            {data.pending.status === "ready" && (
              <>
                {data.pending.value.items.length === 0 && (
                  <p>{t("Nenhuma operação pendente encontrada.")}</p>
                )}
                <ul className="space-y-2">
                  {data.pending.value.items.map((operation) => (
                    <li
                      key={operation.operation_id}
                      className="space-y-1 rounded-lg border border-border p-3"
                    >
                      <p>
                        {actionLabel(operation.content.action)}
                        {operation.content.action === "create"
                          ? ` · ${operation.content.definition.name}`
                          : ""}
                      </p>
                      <details>
                        <summary>{t("Referência da operação")}</summary>
                        <code>{operation.operation_id}</code>
                      </details>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={blocked}
                        onClick={() => void data.recover(operation.operation_id)}
                      >
                        {t("Rever operação")}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={blocked}
                        onClick={() => setDiscard(operation)}
                      >
                        {t("Descartar operação")}
                      </Button>
                    </li>
                  ))}
                </ul>
                {data.pending.value.next_after && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={blocked}
                    onClick={() =>
                      void data.loadPending(
                        data.pending.status === "ready" ? data.pending.value.next_after : null,
                      )
                    }
                  >
                    {t("Próximas operações")}
                  </Button>
                )}
              </>
            )}
            {discard && (
              <div role="group" aria-label={t("Confirmar descarte")} className="space-y-2">
                <p>
                  {actionLabel(discard.content.action)}
                  {discard.content.action === "create"
                    ? ` · ${discard.content.definition.name}`
                    : ""}
                </p>
                <p>
                  {t("Referência da operação")}: <code>{discard.operation_id}</code>
                </p>
                <Button
                  type="button"
                  disabled={blocked}
                  onClick={() => {
                    void data.discard(discard);
                    setDiscard(null);
                  }}
                >
                  {t("Confirmar descarte")}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setDiscard(null)}>
                  {t("Cancelar")}
                </Button>
              </div>
            )}
          </div>
          {data.mutation.status === "uncertain_issue" && (
            <p role="alert">
              {t(
                "Não foi possível confirmar a reserva. Consulte as operações pendentes antes de continuar.",
              )}
            </p>
          )}
          {data.mutation.status === "recoverable" && (
            <div className="space-y-2" role="status">
              <p>
                {t(
                  "A operação ainda precisa de confirmação. Reveja seu estado antes de continuar.",
                )}
              </p>
              {target && (
                <>
                  <p>{actionLabel(target.content.action)}</p>
                  {target.content.action === "revoke" && (
                    <p>
                      {t("Referência da permissão")}: <code>{target.content.grant_id}</code>
                    </p>
                  )}
                  {target.content.action !== "create" &&
                    detail?.id === target.content.object_id && (
                      <p>
                        {detail.definition.name} · {t("Versão")} {target.content.base_revision}
                      </p>
                    )}
                  {target.content.action === "create" && (
                    <>
                      <p>{target.content.definition.name}</p>
                      <SavedViewQuerySummary query={target.content.definition.query} t={t} />
                    </>
                  )}
                  {target.content.action === "grant" && (
                    <p>
                      {target.content.grant.operations
                        .map((operation) =>
                          t(operation === "update" ? "Atualizar visão" : "Reverter visão"),
                        )
                        .join(", ")}{" "}
                      · {target.content.grant.valid_from} — {target.content.grant.valid_until} ·{" "}
                      {t("Máximo de aplicações")}: {target.content.grant.max_applications}
                    </p>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void data.recover(target.operation_id)}
                  >
                    {t("Rever operação")}
                  </Button>
                  {target.state === "pending" &&
                    (target.content.action === "create" ||
                      (detail?.id === target.content.object_id &&
                        detail.revision === target.content.base_revision)) && (
                      <Button type="button" onClick={() => void data.resume()}>
                        {t("Confirmar retomada")}
                      </Button>
                    )}
                </>
              )}
            </div>
          )}
          {data.mutation.error && (
            <p role="alert">
              {t(
                (
                  {
                    forbidden: "Você não tem acesso às visões pessoais neste contexto.",
                    not_found: "A visão ou operação não está disponível.",
                    invalid_query: "A definição ou permissão é inválida.",
                    unavailable: "Não foi possível confirmar o resultado agora.",
                    operation_conflict: "A operação mudou. Consulte seu estado novamente.",
                    version_conflict: "A visão mudou. Abra a definição novamente.",
                    limit_exceeded: "O limite permitido pelo servidor foi atingido.",
                    grant_expired: "A permissão expirou.",
                  } as const
                )[data.mutation.error],
              )}
            </p>
          )}
          {data.mutation.status === "confirmed" && (
            <p role="status">{t("Operação confirmada por nova consulta.")}</p>
          )}
          {data.mutation.status === "discarded" && (
            <p role="status">{t("Descarte confirmado por nova consulta.")}</p>
          )}
        </>
      )}
    </section>
  );
}
function CommittedM3History({ view, client, t, onForbidden }: {
  view: SavedView;
  client: AnalyticsSavedViewsClient["m3History"];
  t: Translate;
  onForbidden?: () => void;
}) {
  const [page, setPage] = useState<z.infer<typeof savedViewM3HistoryPageSchema> | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  async function load(after: number | null) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setPage(null);
    setStatus("loading");
    try {
      const response = await client(view.id, after, controller.signal);
      if (controller.signal.aborted) return;
      if (!response.ok) {
        if (response.code === "forbidden") {
          onForbidden?.();
          return;
        }
        setStatus("error");
        return;
      }
      if (response.value.view !== "committed" || response.value.object_id !== view.id) throw new Error("unavailable");
      setPage(response.value);
      setStatus("idle");
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    }
  }
  return <section className="space-y-2" aria-label={t("Histórico de alterações da IA")}>
    <Button type="button" variant="outline" disabled={status === "loading"} onClick={() => void load(null)}>{t("Consultar alterações da IA")}</Button>
    {status === "error" && <p role="alert">{t("Não foi possível consultar o histórico de alterações.")}</p>}
    {page?.view === "committed" && <>
      {page.items.length === 0 && <p className="text-sm text-text-muted">{t("Nenhuma alteração confirmada pela IA.")}</p>}
      <ol className="space-y-2 text-sm">{page.items.map((item) => <li key={item.receipt.operation_id} className="rounded-lg border border-border p-2">
        <strong>{item.diff.before.definition.name} → {item.diff.after.definition.name}</strong>
        <p>{t("Revisão")} {item.receipt.base_revision} → {item.receipt.revision} · {t("Campos alterados")}: {item.diff.changed_fields.join(", ")}</p>
      </li>)}</ol>
      {page.next_after_revision !== null && <Button type="button" variant="outline" disabled={status === "loading"} onClick={() => void load(page.next_after_revision)}>{t("Próximas alterações")}</Button>}
    </>}
  </section>;
}
