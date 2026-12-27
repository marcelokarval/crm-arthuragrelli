import "@/lib/ui/analytic-journey.css";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import Link from "next/link";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { createClient } from "@/lib/supabase/server";
import { traduzir } from "@/lib/i18n/dicionario";
import { fingerprintReportSchema, readFingerprintReport, type FingerprintReport } from "@/lib/agrelli/fingerprint/report";

const signalLabels: Record<string, string> = {
  bot: "Detecção de bot", vpn: "VPN", proxy: "Proxy", incognito: "Modo privado",
  tampering: "Indício de adulteração", privacy_settings: "Configurações de privacidade",
  virtual_machine: "Máquina virtual", high_activity: "Atividade elevada", developer_tools: "Ferramentas de desenvolvimento",
  rare_device: "Dispositivo raro", suspect_score: "Pontuação técnica de suspeita", tor: "Rede Tor",
  email_spam: "Sinal de spam de e-mail", attack_source: "Sinal de origem de ataque",
};
export const dynamic = "force-dynamic";
export default async function FingerprintPage() {
  const user = await requireAuth();
  const org = await resolveActiveOrg(user);
  const t = (text: string) => traduzir(text, user.idioma);
  const to = new Date();
  const from = new Date(to.getTime() - 7 * 86400000);
  let report: FingerprintReport | null = null;
  if (org) {
    try {
      report = fingerprintReportSchema.parse(await readFingerprintReport(await createClient(), org.orgId, {
        from: from.toISOString(), to: to.toISOString(), limit: 50,
      }));
    } catch { /* Falha explícita na superfície, sem expor erro/credenciais. */ }
  }
  return <main data-journey="page" className="flex min-h-full flex-col gap-6 bg-bg p-4 text-text md:p-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0"><h1 className="text-2xl font-bold">{t("Contexto da aquisição")}</h1>
        <p className="text-sm text-text-muted">{t("Eventos técnicos dos últimos sete dias. Identificadores não representam pessoas ou visitas.")}</p>
        <p className="mt-2 text-sm text-text-muted">{t("Esta visão reúne o histórico minimizado. Os dados da nova trilha são consultados no contexto 360.")}</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="secondary" asChild><Link href="/app/journey/fingerprint/explorer">{t("Explorar contexto 360")}</Link></Button><Button variant="secondary" asChild><Link href="/app/journey">{t("Voltar à jornada")}</Link></Button></div>
    </header>
    {!report ? <Card role="alert" className="journey-panel p-6">
      <p>{t("Leitura de aquisição indisponível. Confira a organização ativa e a configuração do banco.")}</p>
      <Button variant="link" asChild><Link href="/app/journey/fingerprint">{t("Atualizar leitura")}</Link></Button>
    </Card> : <>
      <section className="grid gap-4 sm:grid-cols-2" aria-label={t("Resumo da aquisição")}>
        <Card className="journey-metric p-4"><p className="text-sm font-medium text-text-muted">{t("Eventos Fingerprint")}</p><strong className="journey-metric-value mt-2 block text-3xl font-bold tabular-nums">{report.metrics.events}</strong></Card>
        <Card className="journey-metric p-4"><p className="text-sm font-medium text-text-muted">{t("Identificadores técnicos distintos")}</p><strong className="journey-metric-value mt-2 block text-3xl font-bold tabular-nums">{report.metrics.technical_identifiers}</strong></Card>
      </section>
      <p className="text-sm text-text-muted">{t("Atualizado em")} <time dateTime={report.as_of}>{report.as_of}</time></p>
      {report.items_truncated && <p role="status" className="journey-notice rounded-lg border border-border bg-surface p-4 text-sm">{t("Lista limitada aos registros mais recentes. Os totais cobrem todo o período consultado.")}</p>}
      {report.items.length === 0 ? <Card role="status" className="journey-panel p-6">{t("Nenhum evento Fingerprint persistido neste período.")}</Card> :
        <Card className="journey-table overflow-hidden"><Table aria-label={t("Eventos Fingerprint")} className="min-w-[850px] text-left">
          <TableHeader><TableRow>{[t("Horário"), t("Página"), t("Dispositivo"), t("Navegador"), t("Região aproximada"), t("Sinais técnicos")].map(label => <TableHead scope="col" key={label} className="p-3">{label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{report.items.map(item => <TableRow key={item.event_id} className="border-t border-border">
            <TableCell className="p-3"><time dateTime={item.occurred_at}>{item.occurred_at}</time></TableCell>
            <TableCell className="p-3">{item.page?.path ?? t("Desconhecido")}</TableCell>
            <TableCell className="p-3">{item.device?.model ?? t("Desconhecido")}</TableCell>
            <TableCell className="p-3">{item.device?.browser ?? t("Desconhecido")}</TableCell>
            <TableCell className="p-3">{[item.location?.subdivision, item.location?.country].filter(Boolean).join(" / ") || t("Desconhecido")}</TableCell>
            <TableCell className="p-3"><details><summary className="cursor-pointer">{t("Ver sinais")}</summary>
              <ul className="mt-2 space-y-1">{item.signals.map(signal => <li key={signal.code}>
                <span className="font-medium">{t(signalLabels[signal.code] ?? signal.code)}</span>{": "}{signal.state === "available"
                  ? typeof signal.value === "boolean" ? t(signal.value ? "Detectado" : "Não detectado") : typeof signal.value === "number" ? signal.value : t(signal.value === "not_detected" ? "Não detectado" : signal.value === "good" ? "Bot classificado como bom" : signal.value === "bad" ? "Bot classificado como ruim" : "Não retornado")
                  : t(signal.state === "provider_error" ? "Erro no provedor" : signal.state === "invalid" ? "Valor inválido" : "Não retornado")}
              </li>)}</ul>
              <p className="mt-2 text-text-muted">{t("Sinais técnicos não determinam intenção comercial nem identidade humana.")}</p>
            </details></TableCell>
          </TableRow>)}</TableBody>
        </Table></Card>}
    </>}
  </main>;
}
