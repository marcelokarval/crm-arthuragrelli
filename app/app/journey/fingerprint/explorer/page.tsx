import "@/lib/ui/analytic-journey.css";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { createClient } from "@/lib/supabase/server";
import { traduzir } from "@/lib/i18n/dicionario";
import {
  fingerprint360ReportSchema,
  readFingerprint360Report,
  type Fingerprint360Report,
} from "@/lib/agrelli/fingerprint/360/report";

import { ExplorerFilters } from "./_components/ExplorerFilters";
import { explorerQueryParams } from "./_components/explorer-query";
import { TechnicalProfile } from "./_components/TechnicalProfile";

export const dynamic = "force-dynamic";
const path = "/app/journey/fingerprint/explorer";
type Params = Record<string, string | string[] | undefined>;

export default async function FingerprintExplorerPage({
  searchParams,
}: {
  searchParams?: Promise<Params>;
}) {
  const user = await requireAuth();
  const org = await resolveActiveOrg(user);
  const t = (text: string) => traduzir(text, user.idioma);
  const params = (await searchParams) ?? {};
  const to = new Date();
  const defaults = {
    from: new Date(to.getTime() - 7 * 86400000).toISOString(),
    to: to.toISOString(),
  };
  const { scalarParams, query, drafts } = explorerQueryParams(params, defaults);
  let report: Fingerprint360Report | null = null;
  if (org && query.success) {
    try {
      report = fingerprint360ReportSchema.parse(
        await readFingerprint360Report(await createClient(), org.orgId, query.data),
      );
    } catch {
      /* Erro visível sem payload ou detalhes internos. */
    }
  }
  const next = new URLSearchParams(scalarParams);
  if (query.success) {
    next.set("from", query.data.from);
    next.set("to", query.data.to);
    next.set("time_basis", query.data.time_basis);
    next.set("grain", query.data.grain);
  }
  if (report?.next_offset !== null && report?.next_offset !== undefined)
    next.set("offset", String(report.next_offset));
  const totalLabel = report?.grain === "arrival" ? "Chegadas demonstradas" : "Eventos Fingerprint";
  const pageHref = (offset: number) => {
    const target = new URLSearchParams(next);
    target.set("offset", String(offset));
    return `${path}?${target.toString()}`;
  };
  const retryHref = pageHref(query.success ? query.data.offset : 0);
  const control =
    "min-h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-text outline-hidden focus-visible:ring-2 focus-visible:ring-focus lg:min-h-9";
  return (
    <main data-journey="page" className="flex min-h-full flex-col gap-6 bg-bg p-4 text-text md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("Contexto técnico 360")}</h1>
          <p className="text-sm text-text-muted">
            {t(
              "Explore fatos recebidos, chegadas demonstradas e lacunas da extração. Identidade técnica não é pessoa.",
            )}
          </p>
        </div>
        <Button variant="secondary" asChild>
          <Link href="/app/journey/fingerprint">{t("Voltar à aquisição")}</Link>
        </Button>
      </header>
      {report && query.success && (
        <section
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-label={t("Totais completos do recorte")}
        >
          {[
            [totalLabel, report.metrics.total],
            [t("Identificadores técnicos distintos"), report.metrics.technical_identifiers],
            [t("Sem identificador técnico"), report.metrics.without_identity],
            [t("Sem horário de ocorrência"), report.metrics.unknown_time],
          ].map(([label, value]) => (
            <Card key={label} className="journey-metric p-4">
              <p className="text-sm text-text-muted">{t(String(label))}</p>
              <strong className="journey-metric-value mt-2 block text-3xl tabular-nums">
                {value}
              </strong>
            </Card>
          ))}
        </section>
      )}
      <Card className="journey-panel p-4">
        <form
          key={JSON.stringify(Object.entries(scalarParams).sort(([a], [b]) => a.localeCompare(b)))}
          action={path}
          method="get"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-label={t("Filtros do contexto técnico")}
        >
          <label className="block space-y-1 text-sm">
            {t("Unidade")}
            <select
              name="grain"
              defaultValue={scalarParams.grain || "fingerprint_event"}
              className={control}
            >
              <option value="fingerprint_event">{t("Evento Fingerprint")}</option>
              <option value="arrival">{t("Chegada demonstrada")}</option>
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            {t("Relógio da janela")}
            <select
              name="time_basis"
              defaultValue={scalarParams.time_basis || "received"}
              className={control}
            >
              <option value="received">{t("Recebimento")}</option>
              <option value="occurred">{t("Ocorrência")}</option>
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            {t("De (ISO UTC)")}
            <Input name="from" required defaultValue={scalarParams.from || defaults.from} />
          </label>
          <label className="block space-y-1 text-sm">
            {t("Até, exclusivo (ISO UTC)")}
            <Input name="to" required defaultValue={scalarParams.to || defaults.to} />
          </label>
          <ExplorerFilters initial={drafts} idioma={user.idioma} />
          <div className="col-span-full flex flex-wrap items-end gap-4">
            <label className="block w-40 space-y-1 text-sm">
              {t("Itens por página")}
              <Input
                name="limit"
                type="number"
                min={1}
                max={100}
                defaultValue={scalarParams.limit || "25"}
              />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" className="min-w-28 whitespace-nowrap">
                {t("Consultar")}
              </Button>
              <Button variant="link" asChild className="whitespace-nowrap">
                <Link href={path}>{t("Limpar filtros")}</Link>
              </Button>
            </div>
          </div>
        </form>
      </Card>
      {!query.success ? (
        <Card role="alert" className="journey-panel p-6">
          {t("Filtros ou período inválidos. Revise a janela, o campo e o tipo do valor.")}
          <p className="mt-2 text-sm">
            {t(
              "Selecione um campo do catálogo e use somente as comparações disponíveis para seu tipo.",
            )}
          </p>
        </Card>
      ) : !org ? (
        <Card role="alert" className="journey-panel p-6">
          {t("Sem organização ativa. Escolha uma organização para consultar o contexto técnico.")}
        </Card>
      ) : !report ? (
        <Card role="alert" className="journey-panel p-6">
          <p>
            {t("Leitura 360 indisponível. Confira a organização ativa e a configuração do banco.")}
          </p>
          <Button asChild variant="link">
            <Link href={retryHref}>{t("Atualizar leitura")}</Link>
          </Button>
        </Card>
      ) : (
        <>
          <Card className="journey-panel p-4">
            <h2 className="font-semibold">{t("Cobertura da extração no recorte completo")}</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-4">
              {[
                [t("Caminhos observados"), report.coverage.observed_paths],
                [t("Projetados"), report.coverage.mapped_paths],
                [t("Preservados em acesso restrito"), report.coverage.restricted_paths],
                [t("Pendentes de interpretação"), report.coverage.pending_paths],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-text-muted">{t(String(label))}</dt>
                  <dd className="text-xl tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-text-muted">
              {t(
                "Contagem de ocorrências de caminhos, não de atributos únicos. Pendências impedem afirmar cobertura semântica completa. Preservação restrita não significa exposição desses valores.",
              )}
            </p>
          </Card>
          <p className="text-sm text-text-muted">
            {t("Atualizado em")} <time dateTime={report.as_of}>{report.as_of}</time>
            {" · "}
            {t("Totais cobrem todo o recorte filtrado; a lista é paginada.")}
          </p>
          {report.projection_mode === "live" && (
            <p className="text-sm text-text-muted">
              {t("Consulta aos fatos atuais; contexto selecionado pela última revisão aceita.")}
            </p>
          )}
          {report.limitations.includes("ingress_authentication_not_verified") && (
            <p className="text-sm text-text-muted">
              {t("Origem importada; autenticação do transporte não comprovada nesta trilha local.")}
            </p>
          )}
          {report.daily_summary && (
            <Card className="journey-panel p-4">
              <h2 className="font-semibold">{t("Resumo diário publicado")}</h2>
              <p className="mt-2 text-sm text-text-muted">
                {t(
                  "Dias completos em UTC pelo recebimento, sem filtros de segmento. O resumo diário tem um recorte diferente dos totais acima.",
                )}
              </p>
              {report.daily_summary.state === "not_refreshed" ? (
                <p role="status" className="mt-3 text-sm">
                  {t(
                    "Resumo diário ainda não publicado. A consulta aos fatos atuais continua disponível.",
                  )}
                </p>
              ) : (
                <>
                  <p className="mt-3 text-sm">
                    {t("Publicado em")}:{" "}
                    <time dateTime={report.daily_summary.generation.published_at}>
                      {report.daily_summary.generation.published_at}
                    </time>
                    {" · "}
                    {t("Dados recebidos até")}:{" "}
                    {report.daily_summary.generation.source_watermark || t("Desconhecido")}
                  </p>
                  <Table className="mt-3" aria-label={t("Eventos por dia UTC")}>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("Dia UTC")}</TableHead>
                        <TableHead>{t("Eventos Fingerprint")}</TableHead>
                        <TableHead>{t("Sem identificador técnico")}</TableHead>
                        <TableHead>{t("Sem horário de ocorrência")}</TableHead>
                        <TableHead>{t("Pendentes de interpretação")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.daily_summary.events.map((d) => (
                        <TableRow key={d.day}>
                          <TableCell>{d.day}</TableCell>
                          <TableCell>{d.event_rows}</TableCell>
                          <TableCell>{d.without_identity}</TableCell>
                          <TableCell>{d.unknown_time}</TableCell>
                          <TableCell>{d.pending_paths}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <Table className="mt-3" aria-label={t("Chegadas por dia UTC")}>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("Dia UTC")}</TableHead>
                        <TableHead>{t("Chegadas demonstradas")}</TableHead>
                        <TableHead>{t("Sem identificador técnico")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.daily_summary.arrivals.map((d) => (
                        <TableRow key={d.day}>
                          <TableCell>{d.day}</TableCell>
                          <TableCell>{d.arrival_rows}</TableCell>
                          <TableCell>{d.without_identity}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              )}
            </Card>
          )}
          {report.items_truncated && (
            <p role="status" className="journey-notice rounded-lg border border-border p-4 text-sm">
              {t(
                "Lista limitada. Totais e cobertura completos permanecem independentes desta página.",
              )}
            </p>
          )}
          {report.items.length === 0 && report.metrics.total > 0 ? (
            <Card role="status" className="journey-panel p-6">
              <p>
                {t(
                  "Não há registros nesta página. Os totais indicam dados em outras páginas do recorte.",
                )}
              </p>
              <Button asChild variant="link">
                <Link href={pageHref(0)}>{t("Primeira página")}</Link>
              </Button>
            </Card>
          ) : report.items.length === 0 ? (
            <Card role="status" className="journey-panel p-6">
              {t(
                report.grain === "arrival"
                  ? "Nenhuma chegada demonstrada neste recorte. Eventos sem evidência de chegada continuam no grão Evento Fingerprint."
                  : "Nenhum evento Fingerprint neste recorte.",
              )}
            </Card>
          ) : (
            <section aria-label={t("Perfis técnicos do recorte")} className="space-y-4">
              {report.items.map((item) => {
                const device = item.dimensions.device
                  .filter(
                    (o) =>
                      ["device", "os", "browser_name"].includes(o.field) &&
                      o.availability === "available" &&
                      o.value !== undefined,
                  )
                  .map((o) => String(o.value))
                  .join(" · ");
                return (
                  <Card key={item.id} className="journey-panel p-4">
                    <div className="flex flex-wrap justify-between gap-2">
                      <h2 className="font-semibold">
                        {device || t("Contexto técnico não retornado")}
                      </h2>
                      <span className="text-sm text-text-muted">
                        {item.visitor_reference
                          ? t("Identificador técnico") + " #" + item.visitor_reference.slice(0, 10)
                          : t("Identificação técnica desconhecida")}
                      </span>
                    </div>
                    <p className="mt-2 text-sm">
                      {t("Página")}: {item.page_path || t("Desconhecida")}
                      {" · "}
                      {t("Ocorrência")}:{" "}
                      {item.occurred_at ? (
                        <time dateTime={item.occurred_at}>{item.occurred_at}</time>
                      ) : (
                        t("Desconhecida")
                      )}
                      {" · "}
                      {t("Recebido em")}:{" "}
                      <time dateTime={item.received_at}>{item.received_at}</time>
                    </p>
                    <p className="mt-2 text-sm text-text-muted">
                      {t(
                        "Perfil técnico; vínculo humano não consultado. Geografia aproximada não comprova residência. Sinais não determinam intenção comercial.",
                      )}
                    </p>
                    <details className="mt-4">
                      <summary className="cursor-pointer font-medium">
                        {t("Abrir evidências técnicas e disponibilidade")}
                      </summary>
                      <TechnicalProfile item={item} idioma={user.idioma} />
                    </details>
                  </Card>
                );
              })}
            </section>
          )}
          <nav
            aria-label={t("Paginação do contexto técnico")}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-sm text-text-muted">
              {t("Registros nesta página")}: {report.items.length}
              {" · "}
              {t("Posição no recorte")}: {query.data.offset}
              {" · "}
              {t("Total")}: {report.metrics.total}
            </p>
            <div className="flex flex-wrap gap-2">
              {query.data.offset > 0 && (
                <>
                  <Button asChild variant="secondary">
                    <Link href={pageHref(0)}>{t("Primeira página")}</Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href={pageHref(Math.max(0, query.data.offset - query.data.limit))}>
                      {t("Página anterior")}
                    </Link>
                  </Button>
                </>
              )}
              {report.next_offset !== null && report.next_offset <= 10000 && (
                <Button asChild variant="secondary">
                  <Link href={pageHref(report.next_offset)}>{t("Próxima página")}</Link>
                </Button>
              )}
            </div>
          </nav>
          {report.next_offset !== null && report.next_offset > 10000 && (
            <p role="status" className="text-sm text-text-muted">
              {t(
                "Limite de paginação alcançado. Reduza a janela ou acrescente filtros para explorar os demais registros.",
              )}
            </p>
          )}
        </>
      )}
      {report &&
        (report.identity_resolution_mode === "current_knowledge" ||
          report.limitations.includes("identity_current_knowledge")) && (
          <p className="text-sm text-text-muted">
            {t(
              "O perfil técnico usa o conhecimento atual do identificador. Não representa identidade humana nem o estado de identificação conhecido na época do evento.",
            )}
          </p>
        )}
    </main>
  );
}
