"use client";
import {
  PAGE_STATUS_LABELS,
  LINEAGE_LABELS,
  AVAILABILITY_LABELS,
  WITHHELD_LABELS,
  FIELD_LABELS,
  APPLICABILITY_LABELS,
  SOURCE_LABELS,
  scalarLabel,
} from "./labels";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import {
  analyticsEpisodeFactsResponseSchema,
  type AnalyticsEpisodeFactsItem,
  type AnalyticsEpisodeFactsResponse,
} from "@/lib/agrelli/journey/analytics/investigator-contract";
import type {
  AnalyticsEvidenceItem,
  AnalyticsErrorCode,
  AnalyticsRun,
} from "@/lib/agrelli/journey/analytics/contract";
import {
  analyticsPageLabel,
  type AnalyticsPageLabels,
} from "@/lib/agrelli/journey/analytics/presentation";
import { AnalyticsError } from "./AnalyticsStates";
import type { AnalyticsActions, Translate } from "./types";

type FactsState =
  | { status: "idle" | "loading" }
  | { status: "ready"; page: AnalyticsEpisodeFactsResponse }
  | { status: "error"; code: AnalyticsErrorCode };
export function AnalyticsEpisodeFacts(props: ComponentProps<typeof AuthorizedEpisodeFacts>) {
  const [adapter, setAdapter] = useState({ loader: props.load, generation: 0 });
  if (adapter.loader !== props.load)
    setAdapter({ loader: props.load, generation: adapter.generation + 1 });
  return (
    <AuthorizedEpisodeFacts
      key={`${props.run.organization_id}:${props.run.query.connection_id}:${props.run.run_id}:${props.run.result_digest}:${props.run.inputs.fact_set_id}:${props.run.inputs.digest}:${props.episode.episode_id}:${adapter.generation}`}
      {...props}
    />
  );
}
function AuthorizedEpisodeFacts({
  run,
  episode,
  labels,
  t,
  load,
  onBlocked,
}: {
  run: AnalyticsRun;
  episode: AnalyticsEvidenceItem;
  labels: AnalyticsPageLabels;
  t: Translate;
  load?: AnalyticsActions["loadEpisodeFacts"];
  onBlocked?: (code: "forbidden" | "run_expired") => void;
}) {
  const [state, setState] = useState<FactsState>({ status: "idle" });
  const version = useRef(0);
  const live = useRef({ valid: true });
  useEffect(() => {
    const token = { valid: true };
    live.current = token;
    return () => {
      token.valid = false;
    };
  }, [load]);
  // Mudança de capability oculta uma página previamente lida até nova reautorização.
  const [loadedBy, setLoadedBy] = useState<AnalyticsActions["loadEpisodeFacts"]>();
  const visible = loadedBy === load && state.status === "ready" ? state.page : null;
  async function read(cursor: string | null = null) {
    if (!load) return;
    const request = ++version.current;
    const token = live.current;
    setState({ status: "loading" });
    try {
      const response = await load({
        run_id: run.run_id,
        episode_id: episode.episode_id,
        limit: 25,
        cursor,
      });
      if (!token.valid || request !== version.current) return;
      if (!response.ok) {
        setState({ status: "error", code: response.code });
        if (response.code === "forbidden" || response.code === "run_expired")
          onBlocked?.(response.code);
        return;
      }
      const parsed = analyticsEpisodeFactsResponseSchema.safeParse(response.value);
      if (
        !parsed.success ||
        parsed.data.run_id !== run.run_id ||
        parsed.data.episode_id !== episode.episode_id ||
        parsed.data.fact_set_id !== run.inputs.fact_set_id ||
        parsed.data.fact_digest !== run.inputs.digest ||
        parsed.data.result_digest !== run.result_digest ||
        parsed.data.items.some(
          (item) =>
            item.kind === "observation" &&
            item.field_id === "campaign.reference" &&
            item.data.availability === "available" &&
            "reference" in item.data &&
            (item.data.namespace.organization_id !== run.organization_id ||
              item.data.namespace.connection_id !== run.query.connection_id),
        )
      ) {
        setState({ status: "error", code: "unavailable" });
        return;
      }
      setLoadedBy(() => load);
      setState({ status: "ready", page: parsed.data });
    } catch {
      if (token.valid && request === version.current)
        setState({ status: "error", code: "unavailable" });
    }
  }
  return (
    <section
      className="mt-4 space-y-3 border-t border-border pt-4"
      aria-label={t("Fatos retidos do episódio")}
      aria-busy={state.status === "loading"}
    >
      <h4 className="font-semibold">{t("Fatos retidos do episódio")}</h4>
      <p className="text-sm text-text-muted">
        {t(
          "Leitura do conjunto factual retido deste run. As referências da lista de episódios são testemunhas mínimas; não representam todos os fatos. Paginação de fatos é independente da lista de episódios.",
        )}
      </p>
      {!load && (
        <p role="status" className="text-sm text-text-muted">
          {t("Leitura de fatos retidos indisponível nesta análise.")}
        </p>
      )}
      <Button
        type="button"
        variant="secondary"
        disabled={!load || state.status === "loading"}
        onClick={() => {
          void read();
        }}
      >
        {t("Abrir fatos retidos do episódio")}
      </Button>
      {state.status === "loading" && (
        <p role="status" className="text-sm">
          {t("Carregando fatos retidos")}
        </p>
      )}
      {state.status === "error" && <AnalyticsError code={state.code} t={t} />}
      {visible && (
        <>
          <p className="text-sm tabular-nums">
            {t("Fatos correspondentes")}: {visible.matched_total} ·{" "}
            {t("Itens de fatos nesta página")}: {visible.items.length}
          </p>
          <p className="font-mono text-xs break-all text-text-muted">
            {t("Conjunto factual")}: {visible.fact_set_id} · {t("Digest factual")}:{" "}
            {visible.fact_digest}
          </p>
          {visible.items.length === 0 ? (
            <p role="status" className="text-sm">
              {t("Nenhum fato nesta página.")}
            </p>
          ) : (
            <ul className="space-y-3">
              {visible.items.map((item) => (
                <li key={item.item_id} className="min-w-0 rounded-sm border border-border p-3">
                  <EpisodeFact item={item} labels={labels} t={t} />
                </li>
              ))}
            </ul>
          )}
          {visible.next_cursor && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                void read(visible.next_cursor);
              }}
            >
              {t("Próxima página de fatos")}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

function EpisodeFact({
  item,
  labels,
  t,
}: {
  item: AnalyticsEpisodeFactsItem;
  labels: AnalyticsPageLabels;
  t: Translate;
}) {
  if (item.kind === "association")
    return (
      <dl className="space-y-2 text-sm">
        <div>
          <dt>{t("Associação de chegada")}</dt>
          <dd className="font-mono text-xs break-all">{item.arrival_id}</dd>
        </div>
        <div>
          <dt>{t("Ocorrência")}</dt>
          <dd>
            {item.occurred_at === null ? (
              t("Horário ausente")
            ) : (
              <time dateTime={item.occurred_at}>{item.occurred_at}</time>
            )}
          </dd>
        </div>
        <div>
          <dt>{t("Contexto de página")}</dt>
          <dd>
            {item.context.state === "missing"
              ? t("Contexto ausente")
              : item.context.page
                ? analyticsPageLabel(item.context.page, labels)
                : t(PAGE_STATUS_LABELS[item.context.page_status])}
          </dd>
        </div>
        <div>
          <dt>{t("Linhagem")}</dt>
          <dd>{t(LINEAGE_LABELS[item.lineage.state])}</dd>
        </div>
        <div>
          <dt>{t("Identificador da associação")}</dt>
          <dd className="font-mono text-xs break-all">{item.item_id}</dd>
        </div>
      </dl>
    );
  const data = item.data;
  let value: string;
  if (data.availability !== "available") value = t(AVAILABILITY_LABELS[data.availability]);
  else if ("projection" in data)
    value = `${t("Disponível na origem · valor não exibido")}: ${t(WITHHELD_LABELS[data.reason])}`;
  else if ("reference" in data)
    value = `${data.reference} · ${data.key_version} · ${t("Atribuição declarada pelo cliente")}`;
  else value = scalarLabel(item.field_id, data.value, t);
  return (
    <dl className="space-y-2 text-sm">
      <div>
        <dt className="font-semibold">{t(FIELD_LABELS[item.field_id])}</dt>
        <dd className="break-all">{value}</dd>
      </div>
      <div>
        <dt>{t("Disponibilidade / aplicabilidade")}</dt>
        <dd>
          {t(AVAILABILITY_LABELS[data.availability])} /{" "}
          {t(APPLICABILITY_LABELS[item.applicability])}
        </dd>
      </div>
      <div>
        <dt>{t("Associação referenciada")}</dt>
        <dd className="font-mono text-xs break-all">{item.association_id}</dd>
      </div>
      <div>
        <dt>{t("Fonte / caminho de catálogo")}</dt>
        <dd className="break-all">
          {t(SOURCE_LABELS[item.source_format])} · {item.catalog_path}
        </dd>
      </div>
      <div>
        <dt>{t("Snapshot / revisão de contexto")}</dt>
        <dd className="font-mono text-xs break-all">
          {item.snapshot_id ?? t("Ausente")} / {item.context_revision_id ?? t("Ausente")}
        </dd>
      </div>
    </dl>
  );
}
