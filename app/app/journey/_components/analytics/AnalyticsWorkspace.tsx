"use client";
import {
  createAnalyticsConversationClient,
  type AnalyticsConversationClient,
} from "./analytics-conversation-client";
import { AnalyticsStandardQuestions } from "./AnalyticsStandardQuestions";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnalyticsSavedViews, SavedViewQuerySummary } from "./AnalyticsSavedViews";
import {
  createAnalyticsSavedViewsClient,
  type AnalyticsSavedViewsClient,
} from "./analytics-saved-views-client";
import type { SavedViewApplicationStatus } from "./AnalyticsSavedViewPermissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JourneyAnalytics } from "./JourneyAnalytics";
import { AnalyticsWorkspaceOverview } from "./AnalyticsWorkspaceOverview";
import { AnalyticsError, AnalyticsStates } from "./AnalyticsStates";
import { createAnalyticsClient, type AnalyticsClient } from "./analytics-client";
import {
  catalogOptionDisplay,
  configurationPageLabels,
  useAnalyticsWorkspace,
} from "./analytics-workspace";
import { KNOWLEDGE_LABELS } from "./labels";
import type { AnalyticsCampaignOption, Translate } from "./types";

type Props = {
  organizationId: string;
  actorId: string;
  t: Translate;
  locale: string;
  client?: AnalyticsClient;
  conversationClient?: AnalyticsConversationClient;
  savedViewsClient?: AnalyticsSavedViewsClient;
  campaignOptions?: readonly AnalyticsCampaignOption[];
};
/** O tenant vem da página autenticada. O cliente não o envia como autoridade. */
export function AnalyticsWorkspace(props: Props) {
  const client = useMemo(() => props.client ?? createAnalyticsClient(), [props.client]);
  const conversationClient = useMemo(
    () => props.conversationClient ?? createAnalyticsConversationClient(),
    [props.conversationClient],
  );
  const savedViewsClient = useMemo(
    () =>
      props.savedViewsClient ??
      createAnalyticsSavedViewsClient({
        organizationId: props.organizationId,
        ownerId: props.actorId,
      }),
    [props.savedViewsClient, props.organizationId, props.actorId],
  );
  return (
    <ScopedWorkspace
      key={JSON.stringify([props.organizationId, props.actorId])}
      {...props}
      client={client}
      conversationClient={conversationClient}
      savedViewsClient={savedViewsClient}
    />
  );
}
const control =
  "min-h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus-visible:outline-2 focus-visible:outline-focus lg:min-h-9";
function ScopedWorkspace({
  organizationId,
  actorId,
  t,
  locale,
  client,
  campaignOptions,
  conversationClient,
  savedViewsClient,
}: Props & { client: AnalyticsClient; savedViewsClient: AnalyticsSavedViewsClient }) {
  const workspace = useAnalyticsWorkspace(organizationId, client, conversationClient, actorId);
  const { catalog, configuration, surface, draft, denyAccess } = workspace;
  const [personalDenied, setPersonalDenied] = useState(false);
  const denied = personalDenied || surface?.status === "denied";
  const [applicationStatus, setApplicationStatus] = useState<SavedViewApplicationStatus>("unknown");
  const closePersonalContext = useCallback(() => {
    setPersonalDenied(true);
    denyAccess();
  }, [denyAccess]);
  // Rotate the read boundary on authorization changes without unmounting recovery state.
  const personalBoundary = useMemo(
    () => ({ client: savedViewsClient, denied }),
    [savedViewsClient, denied],
  );
  const personalAdapter = useMemo(() => ({ ...personalBoundary.client }), [personalBoundary]);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setApplicationStatus("unknown");
      if (denied) return;
      try {
        const response = await savedViewsClient.capabilities(controller.signal);
        if (controller.signal.aborted) return;
        if (response.ok) setApplicationStatus(response.value.application);
        else if (response.code === "forbidden") closePersonalContext();
      } catch {
        /* Unknown capability never establishes availability. */
      }
    });
    return () => controller.abort();
  }, [savedViewsClient, denied, closePersonalContext]);
  const catalogPeers =
    catalog.status === "ready"
      ? [...catalog.value.items, ...(workspace.selected ? [workspace.selected] : [])]
      : [];
  const timezones = useMemo(() => ["UTC", ...Intl.supportedValuesOf("timeZone")], []);
  return (
    <div className="min-w-0 space-y-4" data-journey="workspace">
      {denied && (
        <div className="space-y-3">
          <AnalyticsStates status="denied" t={t} />
          {!personalDenied && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => void workspace.reopenCatalog()}
            >
              {t("Verificar acesso às configurações")}
            </Button>
          )}
        </div>
      )}
      {!denied && (
        <div className="min-w-0 space-y-4">
          <section
            data-journey="configuration-catalog"
            className="space-y-3 rounded-lg border border-border bg-surface p-4"
            aria-label={t("Escolher funil analítico")}
          >
            <h2 className="text-lg font-semibold">{t("Escolher funil analítico")}</h2>
            <p className="text-sm text-text-muted">
              {t(
                "Escolha uma configuração autorizada pelas páginas de entrada e pelo alvo. A escolha será validada novamente no servidor.",
              )}
            </p>
            {catalog.status === "loading" && (
              <p role="status">{t("Carregando configurações analíticas")}</p>
            )}
            {catalog.status === "error" && (
              <>
                <AnalyticsError code={catalog.code} t={t} />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    void workspace.loadCatalog();
                  }}
                >
                  {t("Recarregar configurações")}
                </Button>
              </>
            )}
            {catalog.status === "ready" && (
              <>
                {catalog.value.items.length === 0 && !workspace.selected ? (
                  <p role="status">
                    {t("Nenhuma configuração analítica disponível nesta página do catálogo.")}
                  </p>
                ) : (
                  <label className="block space-y-1 text-sm">
                    {t("Funil analítico")}
                    <select
                      className={control}
                      aria-label={t("Funil analítico")}
                      value={workspace.selected?.funnel_version_id ?? ""}
                      onChange={(event) => {
                        if (event.target.value)
                          void workspace.selectConfiguration(event.target.value);
                      }}
                    >
                      <option value="">{t("Selecione uma configuração")}</option>
                      {workspace.selected &&
                        !catalog.value.items.some(
                          (item) =>
                            item.funnel_version_id === workspace.selected!.funnel_version_id,
                        ) && (
                          <option value={workspace.selected.funnel_version_id}>
                            {catalogOptionDisplay(workspace.selected, catalogPeers, t)}
                          </option>
                        )}
                      {catalog.value.items.map((item) => (
                        <option key={item.funnel_version_id} value={item.funnel_version_id}>
                          {catalogOptionDisplay(item, catalogPeers, t)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      void workspace.loadCatalog();
                    }}
                  >
                    {t("Primeira página de configurações")}
                  </Button>
                  {catalog.value.next_after && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        void workspace.loadCatalog(catalog.value.next_after);
                      }}
                    >
                      {t("Próxima página de configurações")}
                    </Button>
                  )}
                </div>
              </>
            )}
            {configuration.status === "loading" && (
              <p role="status">{t("Validando configuração selecionada")}</p>
            )}
            {configuration.status === "error" && (
              <>
                <AnalyticsError code={configuration.code} t={t} />
                {workspace.selected && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      void workspace.retryConfiguration();
                    }}
                  >
                    {t("Validar configuração novamente")}
                  </Button>
                )}
              </>
            )}
          </section>
          {configuration.status === "ready" && (
            <section
              className="space-y-3 rounded-lg border border-border bg-surface p-4"
              aria-label={t("Período da consulta analítica")}
            >
              <h2 className="text-lg font-semibold">{t("Período da consulta analítica")}</h2>
              <p className="text-sm text-text-muted">
                {t(
                  "Informe datas e horas em UTC. O fuso da coorte é escolhido separadamente; os horários não usam o fuso do dispositivo.",
                )}
              </p>
              <p className="text-sm">
                {t("Origem analítica")}:{" "}
                <time dateTime={configuration.value.analytic_origin}>
                  {configuration.value.analytic_origin}
                </time>{" "}
                · {t("Janela de alcance (ms)")}: {configuration.value.policy.window_ms} ·{" "}
                {t("Política")}: {configuration.value.policy.version}
              </p>
              {workspace.loadedDefinition ? (
                <div className="space-y-3">
                  <h3 className="font-medium">{workspace.loadedDefinition.name}</h3>
                  {workspace.selectedSavedView && (
                    <p>{t("Revisão")}: {workspace.selectedSavedView.selection.base_revision}</p>
                  )}
                  <SavedViewQuerySummary query={workspace.loadedDefinition.query} t={t} />
                  <p className="text-sm text-text-muted">
                    {t(
                      "Definição carregada sem alterar datas ou filtros. Execute quando quiser consultar os resultados.",
                    )}
                  </p>
                  <Button
                    type="button"
                    disabled={surface?.status === "loading"}
                    onClick={() => void workspace.execute().catch(() => {})}
                  >
                    {t("Executar análise")}
                  </Button>
                  <Button type="button" variant="outline" onClick={workspace.prepareNewQuery}>
                    {t("Preparar nova consulta")}
                  </Button>
                </div>
              ) : (
                <form
                  className="space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void workspace.execute().catch(() => {});
                  }}
                >
                  <div className="grid gap-3 md:grid-cols-3">
                    {(
                      [
                        ["from", t("Início da coorte em UTC")],
                        ["to", t("Fim exclusivo da coorte em UTC")],
                        ["asOf", t("Data de conhecimento em UTC")],
                      ] as const
                    ).map(([field, label]) => (
                      <label key={field} className="block space-y-1 text-sm">
                        {label}
                        <Input
                          type="datetime-local"
                          step="0.001"
                          aria-label={label}
                          value={draft[field]}
                          onChange={(event) =>
                            workspace.setDraft((value) => ({
                              ...value,
                              [field]: event.target.value,
                            }))
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="block space-y-1 text-sm">
                      {t("Fuso da coorte")}
                      <select
                        className={control}
                        aria-label={t("Fuso da coorte")}
                        value={draft.timezone}
                        onChange={(event) =>
                          workspace.setDraft((value) => ({
                            ...value,
                            timezone: event.target.value,
                          }))
                        }
                      >
                        <option value="">{t("Selecione um fuso")}</option>
                        {timezones.map((zone) => (
                          <option key={zone} value={zone}>
                            {zone}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1 text-sm">
                      {t("Modo de conhecimento")}
                      <select
                        className={control}
                        aria-label={t("Modo de conhecimento")}
                        value={draft.knowledgeMode}
                        onChange={(event) =>
                          workspace.setDraft((value) => ({
                            ...value,
                            knowledgeMode: event.target.value as typeof value.knowledgeMode,
                          }))
                        }
                      >
                        <option value="">{t("Selecione um modo de conhecimento")}</option>
                        {(["as_known", "corrected"] as const).map((mode) => (
                          <option key={mode} value={mode}>
                            {t(KNOWLEDGE_LABELS[mode])}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {!workspace.query && (
                    <p role="status" className="text-sm text-text-muted">
                      {t(
                        "Preencha um período válido, posterior à origem analítica, e escolha fuso e modo de conhecimento.",
                      )}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={!workspace.query || surface?.status === "loading"}
                  >
                    {t("Executar análise")}
                  </Button>
                </form>
              )}
            </section>
          )}
          {!surface && <AnalyticsWorkspaceOverview t={t} configured={configuration.status === "ready"} />}
          {surface && (
            <JourneyAnalytics
              state={surface}
              pageLabels={
                configuration.status === "ready" ? configurationPageLabels(configuration.value) : {}
              }
              t={t}
              locale={locale}
              actions={workspace.actions}
              campaignOptions={campaignOptions}
            />
          )}
          <AnalyticsStandardQuestions
            catalog={workspace.questions}
            preview={workspace.comparison}
            queryAvailable={Boolean(workspace.query)}
            busy={surface?.status === "loading"}
            pageLabels={
              configuration.status === "ready" ? configurationPageLabels(configuration.value) : {}
            }
            locale={locale}
            t={t}
            reload={workspace.loadQuestions}
            compare={workspace.previewQuestion}
          />
        </div>
      )}
      <div hidden={denied}>
        <AnalyticsSavedViews
          scope={{ organizationId, ownerId: actorId, scopeKey: "journey.analytics.saved-views" }}
          client={personalAdapter}
          t={t}
          queryToSave={
            denied ? null : surface?.status === "ready" ? surface.result.run.query : workspace.query
          }
          applicationStatus={applicationStatus}
          onOpenView={(view) => void workspace.openSavedView(view)}
          onForbidden={closePersonalContext}
        />
      </div>
    </div>
  );
}
